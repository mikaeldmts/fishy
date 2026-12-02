import { z } from "zod";
import { db } from "@/lib/db";
import { GameError, handleRouteError, jsonOk, parseJson, requireApiUser } from "@/lib/api";
import { getCharacter, getSkin } from "@/lib/characters";
import { getRod, progressoDaSessao } from "@/lib/fishing";
import { evaluateAchievements } from "@/lib/achievements";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const schema = z.object({
  presente: z.string().min(1).max(64).nullable().optional(),
});

function startOfToday(): Date {
  const d = new Date();
  d.setHours(0, 0, 0, 0);
  return d;
}

/**
 * Fantasma offline: o backend devolve o estado atual do jogador visitado.
 * O Phaser renderiza o boneco pescando em loop — sem WebSocket.
 */
export async function GET(_request: Request, context: { params: Promise<{ nick: string }> }) {
  try {
    const guard = await requireApiUser();
    if (guard.response) return guard.response;
    const visitor = guard.user;
    const { nick } = await context.params;

    const target = await db.user.findUnique({
      where: { nick },
      include: {
        house: true,
        sessions: { where: { isActive: true }, orderBy: { startedAt: "asc" }, take: 1 },
      },
    });
    if (!target) throw new GameError("Pescador não encontrado.", 404);
    if (target.isBanned) throw new GameError("Este lago está interditado.", 403);

    const character = getCharacter(target.characterId);
    const skin = getSkin(target.skinId);
    const rod = getRod(target.sessions[0]?.varaId ?? target.equippedRodId);
    const segundosPorPesca = Math.max(5, Math.round(rod.segundosPorPesca / character.modificadores.velocidade));

    const [visitas, visitasHoje, ultimasCapturas, totalVisitas] = await Promise.all([
      db.visit.findMany({
        where: { visitedId: target.id },
        orderBy: { createdAt: "desc" },
        take: 10,
        include: { visitor: { select: { nick: true } } },
      }),
      db.visit.findFirst({
        where: { visitorId: visitor.id, visitedId: target.id, createdAt: { gte: startOfToday() } },
      }),
      db.catchLog.findMany({
        where: { userId: target.id },
        orderBy: { createdAt: "desc" },
        take: 3,
        include: { item: { select: { nome: true, raridade: true } } },
      }),
      db.visit.count({ where: { visitedId: target.id } }),
    ]);

    const progresso = target.sessions[0]
      ? progressoDaSessao(target.sessions[0].startedAt, segundosPorPesca)
      : null;

    return jsonOk({
      jogador: {
        nick: target.nick,
        avatarUrl: target.avatarUrl,
        level: target.level,
        characterId: character.id,
        characterNome: character.nome,
        skinId: skin.id,
        skinParticulas: skin.particulas,
        skinCor: skin.corParticula,
        house: {
          levelCasa: target.house?.levelCasa ?? 1,
          levelLago: target.house?.levelLago ?? 1,
          bioma: target.house?.bioma ?? "Floresta",
          decoracoes: target.house?.decoracoes ?? [],
        },
      },
      fantasma: {
        pescando: Boolean(target.sessions[0]),
        startedAt: target.sessions[0]?.startedAt.toISOString() ?? null,
        varaId: rod.id,
        varaNome: rod.nome,
        segundosPorPesca,
        tentativas: progresso?.tentativas ?? 0,
        proximoEm: progresso?.proximoEm ?? segundosPorPesca,
      },
      visitas: totalVisitas,
      visitantesRecentes: visitas.map((v) => ({ nick: v.visitor.nick, quando: v.createdAt.toISOString() })),
      jaVisitouHoje: Boolean(visitasHoje),
      ultimasCapturas: ultimasCapturas.map((c) => ({
        nome: c.item.nome,
        raridade: c.item.raridade,
        quando: c.createdAt.toISOString(),
      })),
      podeDarPresente: (target.house?.levelCasa ?? 1) >= 3,
    });
  } catch (error) {
    return handleRouteError(error);
  }
}

/** Visita: like + presente (1 isca por dia por lago). */
export async function POST(request: Request, context: { params: Promise<{ nick: string }> }) {
  try {
    const guard = await requireApiUser();
    if (guard.response) return guard.response;
    const visitor = guard.user;
    const { nick } = await context.params;

    const parsed = await parseJson(request, schema);
    if (parsed.response) return parsed.response;
    const presente = parsed.data.presente ?? null;

    const target = await db.user.findUnique({ where: { nick }, include: { house: true } });
    if (!target) throw new GameError("Pescador não encontrado.", 404);
    if (target.id === visitor.id) throw new GameError("Visitar o próprio lago não conta como visita.", 422);
    if (target.isBanned) throw new GameError("Este lago está interditado.", 403);

    const jaVisitou = await db.visit.findFirst({
      where: { visitorId: visitor.id, visitedId: target.id, createdAt: { gte: startOfToday() } },
    });
    if (jaVisitou) throw new GameError("Você já visitou este lago hoje.", 429);

    let presenteEntregue: string | null = null;
    if (presente) {
      if ((target.house?.levelCasa ?? 1) < 3) {
        throw new GameError("O dono ainda não tem Chalé (nível 3) para receber presentes.", 403);
      }
      const bait = await db.item.findUnique({ where: { id: presente } });
      if (!bait || bait.tipo !== "ISCA") throw new GameError("Só iscas podem ser presenteadas.", 422);
      const owned = await db.inventory.findUnique({
        where: { userId_itemId: { userId: visitor.id, itemId: presente } },
      });
      if (!owned || owned.quantidade < 1) throw new GameError("Você não tem essa isca.", 422);

      await db.$transaction([
        db.inventory.update({
          where: { userId_itemId: { userId: visitor.id, itemId: presente } },
          data: { quantidade: { decrement: 1 } },
        }),
        db.inventory.upsert({
          where: { userId_itemId: { userId: target.id, itemId: presente } },
          update: { quantidade: { increment: 1 } },
          create: { userId: target.id, itemId: presente, quantidade: 1 },
        }),
      ]);
      presenteEntregue = bait.nome;
    }

    await db.visit.create({
      data: { visitorId: visitor.id, visitedId: target.id, presente: presenteEntregue },
    });

    const conquistas = await evaluateAchievements(visitor.id);

    return jsonOk({
      visitou: true,
      presente: presenteEntregue,
      conquistas,
      mensagem: presenteEntregue
        ? `Você deixou ${presenteEntregue} no deck de ${target.nick}.`
        : `Você deu um like no lago de ${target.nick}.`,
    });
  } catch (error) {
    return handleRouteError(error);
  }
}
