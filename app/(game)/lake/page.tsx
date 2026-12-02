import { redirect } from "next/navigation";
import { db } from "@/lib/db";
import { getSessionUser } from "@/lib/auth";
import { LakeClient } from "@/components/game/LakeClient";
import { getCharacter } from "@/lib/characters";
import { parseAfkPlan } from "@/lib/afkPlan";
import { COOKED_ITEM_ID } from "@/lib/cooking";
import { vitalsFrom } from "@/lib/vitals";
import type { AfkReportView } from "@/components/game/AfkPlanner";
import {
  nextHouseUpgrade,
  HOUSE_LEVELS,
  getRod,
  progressoDaSessao,
  rodSlots,
} from "@/lib/fishing";

export const dynamic = "force-dynamic";
export const metadata = { title: "Meu Lago" };

export default async function LakePage() {
  const user = await getSessionUser();
  if (!user) redirect("/sign-in");

  const house = user.house ?? (await db.house.create({ data: { userId: user.id } }));
  const character = getCharacter(user.characterId);

  const [inventory, sessions, visits24h, visitantes, conquistas, lagoAberto] = await Promise.all([
    db.inventory.findMany({
      where: { userId: user.id, quantidade: { gt: 0 } },
      include: { item: true },
    }),
    db.fishingSession.findMany({
      where: { userId: user.id, isActive: true },
      include: { lake: true },
      orderBy: { startedAt: "asc" },
    }),
    db.visit.count({
      where: { visitedId: user.id, createdAt: { gte: new Date(Date.now() - 24 * 3600 * 1000) } },
    }),
    db.visit.findMany({
      where: { visitedId: user.id },
      orderBy: { createdAt: "desc" },
      take: 5,
      include: { visitor: { select: { nick: true } } },
    }),
    db.userAchievement.findMany({
      where: { userId: user.id },
      orderBy: { unlockedAt: "desc" },
      take: 5,
      include: { achievement: { select: { nome: true, descricao: true } } },
    }),
    db.collectiveLake.findFirst({
      where: { status: "ABERTO" },
      orderBy: { createdAt: "desc" },
      include: { _count: { select: { members: true } } },
    }),
  ]);

  const ownedRods = inventory.filter((entry) => entry.item.tipo === "VARA").map((entry) => entry.itemId);
  const rods = [
    "vara-bambu",
    ...ownedRods.filter((id) => id !== "vara-bambu"),
  ].map((id) => {
    const rod = getRod(id);
    return {
      id: rod.id,
      nome: rod.nome,
      segundos: Math.max(5, Math.round(rod.segundosPorPesca / character.modificadores.velocidade)),
      descricao: rod.descricao,
      owned: true,
    };
  });

  const baits = inventory
    .filter((entry) => entry.item.tipo === "ISCA")
    .map((entry) => ({ id: entry.itemId, nome: entry.item.nome, quantidade: entry.quantidade }));

  const upgrade = nextHouseUpgrade(house.levelCasa);
  const materiais = (upgrade?.custoMateriais ?? []).map((material) => {
    const owned = inventory.find((entry) => entry.itemId === material.itemId);
    return {
      itemId: material.itemId,
      nome:
        owned?.item.nome ??
        material.itemId
          .replace("material-", "")
          .replace(/^\w/, (c) => c.toUpperCase()),
      qtd: material.qtd,
      possui: owned?.quantidade ?? 0,
    };
  });

  const casaAtual = HOUSE_LEVELS.find((level) => level.level === house.levelCasa) ?? HOUSE_LEVELS[0];
  const vitals = vitalsFrom(user);
  const crus = inventory
    .filter((entry) => entry.item.tipo === "PEIXE")
    .reduce((sum, entry) => sum + entry.quantidade, 0);
  const assados = inventory.find((entry) => entry.itemId === COOKED_ITEM_ID)?.quantidade ?? 0;

  return (
    <LakeClient
      nick={user.nick}
      characterId={character.id}
      characterName={character.nome}
      characterResumo={character.resumo}
      skinId={user.skinId}
      bioma={house.bioma}
      levelCasa={house.levelCasa}
      levelLago={house.levelLago}
      conchas={user.conchas}
      perolas={user.perolas}
      level={user.level}
      xp={user.xp}
      slots={rodSlots(house.levelCasa)}
      rods={rods}
      baits={baits}
      sessions={sessions.map((session) => {
        const rod = getRod(session.varaId);
        const segundosPorPesca = Math.max(
          5,
          Math.round(rod.segundosPorPesca / character.modificadores.velocidade),
        );
        // valida no servidor que a sessão está coerente (progresso recalculado no backend)
        progressoDaSessao(session.startedAt, segundosPorPesca);
        return {
          id: session.id,
          local: session.local,
          varaId: session.varaId,
          varaNome: rod.nome,
          startedAt: session.startedAt.toISOString(),
          segundosPorPesca,
          lakeNome: session.lake?.nome ?? null,
        };
      })}
      visits24h={visits24h}
      visitantes={visitantes.map((visit) => ({ nick: visit.visitor.nick, quando: visit.createdAt.toISOString() }))}
      proximoUpgrade={
        upgrade
          ? {
              nivel: upgrade.level,
              nome: upgrade.nome,
              beneficio: upgrade.beneficio,
              custoConchas: upgrade.custoConchas,
              custoPerolas: upgrade.custoPerolas,
              materiais,
            }
          : null
      }
      casaAtual={{ nome: casaAtual.nome, beneficio: casaAtual.beneficio }}
      lakeAberto={
        lagoAberto
          ? {
              id: lagoAberto.id,
              nome: lagoAberto.nome,
              membros: lagoAberto._count.members,
              vagasMax: lagoAberto.vagasMax,
            }
          : null
      }
      conquistas={conquistas.map((entry) => ({
        nome: entry.achievement.nome,
        descricao: entry.achievement.descricao,
      }))}
      hunger={vitals.hunger}
      health={vitals.health}
      crus={crus}
      assados={assados}
      afkPlan={parseAfkPlan(user.afkPlan)}
      afkReport={(user.lastAfkReport as unknown as AfkReportView | null) ?? null}
    />
  );
}
