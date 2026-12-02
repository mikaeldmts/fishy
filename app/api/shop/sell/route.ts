import { z } from "zod";
import { db } from "@/lib/db";
import { GameError, handleRouteError, jsonOk, parseJson, requireApiUser } from "@/lib/api";
import { dynamicPrice, registerSupply } from "@/lib/economy";
import { unlockAchievement, evaluateAchievements } from "@/lib/achievements";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const schema = z.object({
  itemId: z.string().min(1).max(64),
  quantidade: z.number().int().min(1).max(999),
});

/** 10x o preço base de um peixe comum (~25 Conchas) = 250 Conchas por unidade. */
const DEZ_X_PEIXE_COMUM = 250;

export async function POST(request: Request) {
  try {
    const guard = await requireApiUser();
    if (guard.response) return guard.response;
    const user = guard.user;

    const parsed = await parseJson(request, schema);
    if (parsed.response) return parsed.response;
    const { itemId, quantidade } = parsed.data;

    const item = await db.item.findUnique({ where: { id: itemId }, include: { marketPrice: true } });
    if (!item) throw new GameError("Item não encontrado.", 404);
    if (!["PEIXE", "TESOURO", "MATERIAL"].includes(item.tipo)) {
      throw new GameError("Só peixes, tesouros e materiais podem ser vendidos.", 422);
    }

    const inv = await db.inventory.findUnique({
      where: { userId_itemId: { userId: user.id, itemId } },
    });
    if (!inv || inv.quantidade < quantidade) throw new GameError("Quantidade insuficiente no inventário.", 422);

    const precoUnitario = item.marketPrice
      ? dynamicPrice(item.precoBase, item.marketPrice.oferta24h, item.marketPrice.demanda24h)
      : item.precoBase;
    const total = precoUnitario * quantidade;

    const result = await db.$transaction(async (tx) => {
      await tx.inventory.update({
        where: { userId_itemId: { userId: user.id, itemId } },
        data: { quantidade: { decrement: quantidade } },
      });
      await tx.user.update({
        where: { id: user.id },
        data: { conchas: { increment: total } },
      });
      // vender ao mercado aumenta a oferta -> preço tende a cair
      await registerSupply(tx, item.id, quantidade);
      return tx.user.findUniqueOrThrow({ where: { id: user.id }, select: { conchas: true } });
    });

    const conquistas = [];
    if (item.tipo === "PEIXE" && precoUnitario >= DEZ_X_PEIXE_COMUM) {
      const unlocked = await unlockAchievement(user.id, "venda-10x");
      if (unlocked) conquistas.push(unlocked);
    }
    conquistas.push(...(await evaluateAchievements(user.id)));

    return jsonOk({
      itemId,
      item: item.nome,
      quantidade,
      precoUnitario,
      total,
      conchas: result.conchas,
      conquistas,
      mensagem: `${quantidade}x ${item.nome} vendido(s) por ${total} Conchas.`,
    });
  } catch (error) {
    return handleRouteError(error);
  }
}
