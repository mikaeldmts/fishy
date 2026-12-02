import { z } from "zod";
import { db } from "@/lib/db";
import { GameError, handleRouteError, jsonOk, parseJson, requireApiUser } from "@/lib/api";
import { eatFood, cookFish, COOK_BATCH_MAX, COOKED_ITEM_ID } from "@/lib/cooking";
import { vitalsFrom } from "@/lib/vitals";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const schema = z.object({
  action: z.enum(["cook", "eat"]),
  quantidade: z.number().int().min(1).max(COOK_BATCH_MAX).optional(),
});

async function foodCounts(userId: string) {
  const [cru, assado] = await Promise.all([
    db.inventory.aggregate({
      where: { userId, quantidade: { gt: 0 }, item: { tipo: "PEIXE" } },
      _sum: { quantidade: true },
    }),
    db.inventory.findUnique({
      where: { userId_itemId: { userId, itemId: COOKED_ITEM_ID } },
      select: { quantidade: true },
    }),
  ]);
  return { crus: cru._sum.quantidade ?? 0, assados: assado?.quantidade ?? 0 };
}

export async function POST(request: Request) {
  try {
    const guard = await requireApiUser();
    if (guard.response) return guard.response;
    const user = guard.user;

    const parsed = await parseJson(request, schema);
    if (parsed.response) return parsed.response;
    const { action, quantidade } = parsed.data;

    if (action === "cook") {
      const result = await cookFish(user.id, quantidade ?? 6);
      const counts = await foodCounts(user.id);
      return jsonOk({
        ...result,
        ...counts,
        mensagem: `${result.cozidos} peixe(s) assado(s) na fornalha.`,
      });
    }

    const result = await eatFood(user.id);
    const counts = await foodCounts(user.id);
    const fresh = await db.user.findUniqueOrThrow({ where: { id: user.id } });
    return jsonOk({
      ...result,
      ...counts,
      vitals: vitalsFrom(fresh),
      mensagem:
        result.tipo === "assado"
          ? `Comeu ${result.nome}: +${result.ganhoFome} fome, +${result.ganhoVida} vida.`
          : `Comeu ${result.nome} cru: +${result.ganhoFome} fome, ${result.ganhoVida} vida. A fornalha agradece se você assar antes.`,
    });
  } catch (error) {
    if (error instanceof Error && error.message.startsWith("O catálogo")) {
      return handleRouteError(new GameError(error.message, 503));
    }
    return handleRouteError(error);
  }
}
