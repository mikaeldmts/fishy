import type { CollectiveLake } from "@prisma/client";
import { db } from "./db";
import { GameError } from "./api";
import { collectiveBonus } from "./fishing";
import { RARITY_WEIGHT } from "./loot";
import { generateCached, fallbackEventText } from "./groq";

/**
 * Lago Coletivo — 50 vagas, fantasmas dos outros jogadores, buffs por
 * quantidade de membros e prêmios em Pérolas no encerramento.
 * Nada aqui é confiado ao cliente: toda contagem vem do banco.
 */

export const PONTOS_DA_BEIRA = 50;

export async function getOpenLake(): Promise<(CollectiveLake & { membros: number }) | null> {
  const lake = await db.collectiveLake.findFirst({
    where: { status: "ABERTO" },
    orderBy: { createdAt: "desc" },
  });
  if (!lake) return null;
  const membros = await db.collectiveMember.count({ where: { lakeId: lake.id } });
  return { ...lake, membros };
}

export async function lakeDetails(lakeId: string) {
  const lake = await db.collectiveLake.findUnique({
    where: { id: lakeId },
    include: {
      members: {
        include: {
          user: {
            select: {
              id: true,
              nick: true,
              avatarUrl: true,
              characterId: true,
              skinId: true,
              level: true,
              sessions: {
                where: { isActive: true, local: "COLETIVO" },
                select: { startedAt: true, varaId: true },
                take: 1,
              },
            },
          },
        },
        orderBy: { contribuicao: "desc" },
      },
    },
  });
  if (!lake) return null;

  const bonus = collectiveBonus(lake.members.length);
  const vagasLivres = Math.max(0, lake.vagasMax - lake.members.length);

  return {
    lake,
    bonus,
    vagasLivres,
    membros: lake.members.map((m) => ({
      userId: m.user.id,
      nick: m.user.nick,
      avatarUrl: m.user.avatarUrl,
      characterId: m.user.characterId,
      skinId: m.user.skinId,
      level: m.user.level,
      contribuicao: m.contribuicao,
      spot: m.spot,
      pescando: m.user.sessions.length > 0,
      startedAt: m.user.sessions[0]?.startedAt ?? null,
    })),
  };
}

export async function joinLake(userId: string, lakeId?: string) {
  const lake = lakeId
    ? await db.collectiveLake.findUnique({ where: { id: lakeId } })
    : await db.collectiveLake.findFirst({ where: { status: "ABERTO" }, orderBy: { createdAt: "desc" } });

  if (!lake) throw new GameError("Nenhum lago coletivo aberto agora.", 404);
  if (lake.status !== "ABERTO") throw new GameError("Este lago já foi fechado.", 409);
  if (lake.endsAt && lake.endsAt.getTime() < Date.now()) {
    throw new GameError("O lago coletivo já encerrou.", 409);
  }

  const existing = await db.collectiveMember.findUnique({
    where: { lakeId_userId: { lakeId: lake.id, userId } },
  });
  if (existing) return { lakeId: lake.id, already: true };

  const membros = await db.collectiveMember.findMany({ where: { lakeId: lake.id }, select: { spot: true } });
  if (membros.length >= lake.vagasMax) throw new GameError("O lago está lotado (50 vagas).", 409);

  const ocupados = new Set(membros.map((m) => m.spot));
  const livres: number[] = [];
  for (let i = 1; i <= lake.vagasMax; i++) if (!ocupados.has(i)) livres.push(i);
  const spot = livres[Math.floor(Math.random() * livres.length)] ?? membros.length + 1;

  const member = await db.collectiveMember.create({
    data: { lakeId: lake.id, userId, spot },
  });

  // texto do evento gerado por IA (cacheado; nunca quebra o jogo)
  const evento = await generateCached({
    chave: `lago:${lake.id}:boas-vindas:${Math.floor(membros.length / 5) * 5}`,
    tipo: "evento",
    modelo: "rapido",
    prompt: `Escreva um aviso curto de evento para o lago coletivo "${lake.nome}" (bioma ${lake.bioma}) com ${membros.length + 1} pescadores. Tom aconchegante e misterioso, uma frase.`,
    fallback: fallbackEventText(lake.nome, membros.length + 1),
  });

  return { lakeId: lake.id, spot: member.spot, already: false, evento: evento.texto };
}

export async function leaveLake(userId: string, lakeId: string) {
  const member = await db.collectiveMember.findUnique({
    where: { lakeId_userId: { lakeId, userId } },
  });
  if (!member) throw new GameError("Você não está neste lago.", 404);

  await db.fishingSession.updateMany({
    where: { userId, lakeId, isActive: true },
    data: { isActive: false, collectedAt: new Date() },
  });
  await db.collectiveMember.delete({ where: { id: member.id } });
  return { left: true };
}

/** Doar peixe ao Caldeirão: vira contribuição e alimenta o buff do lago. */
export async function contributeToCauldron(userId: string, lakeId: string, itemId: string, quantidade: number) {
  if (quantidade < 1 || quantidade > 500) throw new GameError("Quantidade inválida.", 422);

  const member = await db.collectiveMember.findUnique({
    where: { lakeId_userId: { lakeId, userId } },
  });
  if (!member) throw new GameError("Entre no lago antes de contribuir.", 403);

  const inv = await db.inventory.findUnique({
    where: { userId_itemId: { userId, itemId } },
    include: { item: true },
  });
  if (!inv || inv.quantidade < quantidade) throw new GameError("Você não tem essa quantidade no inventário.", 422);
  if (inv.item.tipo !== "PEIXE" && inv.item.tipo !== "MATERIAL") {
    throw new GameError("Só peixes e materiais vão para o Caldeirão.", 422);
  }

  const pontos = RARITY_WEIGHT[inv.item.raridade] + 1;
  const total = pontos * quantidade;

  await db.$transaction([
    db.inventory.update({
      where: { userId_itemId: { userId, itemId } },
      data: { quantidade: { decrement: quantidade } },
    }),
    db.collectiveMember.update({
      where: { id: member.id },
      data: { contribuicao: { increment: total } },
    }),
  ]);

  return { contribuicao: total, total: member.contribuicao + total };
}

/** Força um evento (admin) — Cardume Dourado, Boss ou buff de raridade. */
export async function forceEvent(lakeId: string, evento: "cardume" | "boss" | "raro" | "limpar") {
  const lake = await db.collectiveLake.findUnique({ where: { id: lakeId } });
  if (!lake) throw new GameError("Lago não encontrado.", 404);

  const map: Record<string, { buffAtual: string | null; bossAtivo: boolean }> = {
    cardume: { buffAtual: "Cardume Dourado — 2x recompensa por 1h", bossAtivo: false },
    boss: { buffAtual: "Kraken Bebê à vista!", bossAtivo: true },
    raro: { buffAtual: "+10% Raro por 1h", bossAtivo: false },
    limpar: { buffAtual: null, bossAtivo: false },
  };

  const data = map[evento];
  const updated = await db.collectiveLake.update({ where: { id: lakeId }, data });

  let texto: string | undefined;
  if (evento !== "limpar") {
    const evento_texto = await generateCached({
      chave: `lago:${lakeId}:evento:${evento}`,
      tipo: "evento",
      modelo: "criativo",
      prompt: `Narre em uma frase (máx 35 palavras) o evento "${data.buffAtual}" acontecendo no lago coletivo "${lake.nome}". Clima de tempestade misteriosa, mas acolhedor.`,
      fallback: fallbackEventText(lake.nome, 15),
    });
    texto = evento_texto.texto;
  }

  return { lake: updated, texto };
}

/** Encerra o lago e distribui Pérolas por contribuição. */
export async function closeLake(lakeId: string) {
  const lake = await db.collectiveLake.findUnique({
    where: { id: lakeId },
    include: { members: { orderBy: { contribuicao: "desc" } } },
  });
  if (!lake) throw new GameError("Lago não encontrado.", 404);
  if (lake.status === "ENCERRADO") throw new GameError("Este lago já foi encerrado.", 409);

  const premios = [25, 15, 10];
  const distribuicao: { nick?: string; userId: string; perolas: number }[] = [];

  for (let i = 0; i < lake.members.length; i++) {
    const member = lake.members[i];
    let perolas = premios[i] ?? 3;
    if (lake.members.length >= 50) perolas += 2; // Baú Coletivo
    distribuicao.push({ userId: member.userId, perolas });
  }

  await db.$transaction([
    ...distribuicao.map((d) =>
      db.user.update({ where: { id: d.userId }, data: { perolas: { increment: d.perolas } } }),
    ),
    db.fishingSession.updateMany({
      where: { lakeId, isActive: true },
      data: { isActive: false, collectedAt: new Date() },
    }),
    db.collectiveLake.update({
      where: { id: lakeId },
      data: { status: "ENCERRADO", bossAtivo: false, buffAtual: null, endsAt: new Date() },
    }),
  ]);

  return { encerrado: true, membros: lake.members.length, distribuicao };
}

export async function createLake(input: { nome: string; bioma: string; horas?: number; buffAtual?: string | null }) {
  const horas = Math.min(168, Math.max(1, input.horas ?? 48));
  return db.collectiveLake.create({
    data: {
      nome: input.nome,
      bioma: input.bioma,
      buffAtual: input.buffAtual ?? null,
      endsAt: new Date(Date.now() + horas * 3600 * 1000),
    },
  });
}
