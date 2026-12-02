import { z } from "zod";
import { db } from "@/lib/db";
import { GameError, parseJson, requireApiUser, handleRouteError, jsonOk } from "@/lib/api";
import { getCharacter } from "@/lib/characters";
import { getRod, progressoDaSessao, rodSlots, tentativasAcumuladas } from "@/lib/fishing";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const schema = z.object({
  local: z.enum(["PROPRIO", "COLETIVO"]),
  varaId: z.string().min(1).max(64),
  lakeId: z.string().min(1).max(64).optional(),
  baitId: z.string().min(1).max(64).nullable().optional(),
});

export async function POST(request: Request) {
  try {
    const guard = await requireApiUser();
    if (guard.response) return guard.response;
    const user = guard.user;

    const parsed = await parseJson(request, schema);
    if (parsed.response) return parsed.response;
    const { local, varaId, baitId } = parsed.data;

    const rod = getRod(varaId);
    if (rod.id !== varaId) throw new GameError("Vara desconhecida.", 422);

    const house = user.house ?? (await db.house.create({ data: { userId: user.id } }));
    const character = getCharacter(user.characterId);
    const segundosPorPesca = Math.max(5, Math.round(rod.segundosPorPesca / character.modificadores.velocidade));

    // vara de bambu é gratuita; as outras precisam estar no inventário
    if (varaId !== "vara-bambu") {
      const owned = await db.inventory.findUnique({
        where: { userId_itemId: { userId: user.id, itemId: varaId } },
      });
      if (!owned || owned.quantidade < 1) throw new GameError("Você não possui essa vara.", 403);
    }

    // isca: precisa existir no inventário e é consumida no início
    let bait: string | null = null;
    if (baitId) {
      const baitItem = await db.item.findUnique({ where: { id: baitId } });
      if (!baitItem || baitItem.tipo !== "ISCA" || !baitItem.isActive) {
        throw new GameError("Isca inválida.", 422);
      }
      const ownedBait = await db.inventory.findUnique({
        where: { userId_itemId: { userId: user.id, itemId: baitId } },
      });
      if (!ownedBait || ownedBait.quantidade < 1) throw new GameError("Você não tem essa isca.", 403);
      bait = baitId;
    }

    const active = await db.fishingSession.findMany({
      where: { userId: user.id, isActive: true },
      orderBy: { startedAt: "asc" },
    });

    if (active.some((s) => s.varaId === varaId && s.local === local)) {
      throw new GameError("Essa vara já está na água. Colete antes de arremessar de novo.", 409);
    }

    const slots = rodSlots(house.levelCasa);
    const slotsDoLocal = active.filter((s) => s.local === local).length;
    // Dio Mago pode manter uma vara extra no lago coletivo, mesmo com os slots ocupados.
    const bonusDio = character.modificadores.doisLocais && local === "COLETIVO" ? 1 : 0;
    const limiteDoLocal = slots + bonusDio;

    if (slotsDoLocal >= limiteDoLocal) {
      throw new GameError(
        `Sua casa permite ${slots} ${slots === 1 ? "vara" : "varas"} por local. Colete ou melhore a casa.`,
        409,
      );
    }

    // personagens sem "dois locais" pescam em um lugar por vez
    if (!character.modificadores.doisLocais && active.some((s) => s.local !== local)) {
      throw new GameError(
        "Só uma água por vez. Colete sua sessão atual ou escolha um personagem que pesque em dois locais (Dio Mago).",
        409,
      );
    }

    let lakeId: string | null = null;
    if (local === "COLETIVO") {
      const lake = parsed.data.lakeId
        ? await db.collectiveLake.findUnique({ where: { id: parsed.data.lakeId } })
        : await db.collectiveLake.findFirst({ where: { status: "ABERTO" }, orderBy: { createdAt: "desc" } });

      if (!lake) throw new GameError("Nenhum lago coletivo aberto agora.", 404);
      if (lake.status !== "ABERTO") throw new GameError("Este lago está fechado.", 409);
      if (lake.endsAt && lake.endsAt.getTime() < Date.now()) throw new GameError("O lago já encerrou.", 409);

      const member = await db.collectiveMember.findUnique({
        where: { lakeId_userId: { lakeId: lake.id, userId: user.id } },
      });
      if (!member) throw new GameError("Entre no lago coletivo antes de pescar nele.", 403);
      lakeId = lake.id;
    }

    const session = await db.$transaction(async (tx) => {
      if (bait) {
        const inv = await tx.inventory.findUnique({
          where: { userId_itemId: { userId: user.id, itemId: bait } },
        });
        if (!inv || inv.quantidade < 1) throw new GameError("Isca esgotada.", 409);
        await tx.inventory.update({
          where: { userId_itemId: { userId: user.id, itemId: bait } },
          data: { quantidade: { decrement: 1 } },
        });
      }
      return tx.fishingSession.create({
        data: {
          userId: user.id,
          local,
          lakeId,
          varaId,
          baitId: bait,
          startedAt: new Date(),
        },
      });
    });

    const progresso = progressoDaSessao(session.startedAt, segundosPorPesca);

    return jsonOk({
      session: {
        id: session.id,
        local: session.local,
        lakeId: session.lakeId,
        varaId: session.varaId,
        baitId: session.baitId,
        startedAt: session.startedAt.toISOString(),
      },
      segundosPorPesca,
      tentativas: tentativasAcumuladas(session.startedAt, segundosPorPesca),
      proximoEm: progresso.proximoEm,
      slots,
    });
  } catch (error) {
    return handleRouteError(error);
  }
}
