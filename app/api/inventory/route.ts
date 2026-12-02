import { db } from "@/lib/db";
import { handleRouteError, jsonOk, requireApiUser } from "@/lib/api";
import { dynamicPrice, maybeRefreshPrices } from "@/lib/economy";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const guard = await requireApiUser();
    if (guard.response) return guard.response;
    const user = guard.user;

    await maybeRefreshPrices();

    const inventory = await db.inventory.findMany({
      where: { userId: user.id, quantidade: { gt: 0 } },
      include: { item: { include: { marketPrice: true } } },
      orderBy: { item: { precoBase: "desc" } },
    });

    const items = inventory.map((entry) => {
      const price = entry.item.marketPrice;
      const precoAtual = price
        ? dynamicPrice(entry.item.precoBase, price.oferta24h, price.demanda24h)
        : entry.item.precoBase;
      return {
        itemId: entry.itemId,
        nome: entry.item.nome,
        descricao: entry.item.descricao,
        raridade: entry.item.raridade,
        tipo: entry.item.tipo,
        quantidade: entry.quantidade,
        precoBase: entry.item.precoBase,
        precoAtual,
        spriteUrl: entry.item.spriteUrl,
        bioma: entry.item.bioma,
        vendavel: ["PEIXE", "TESOURO", "MATERIAL"].includes(entry.item.tipo),
      };
    });

    return jsonOk({
      conchas: user.conchas,
      perolas: user.perolas,
      items,
      valorTotal: items.filter((i) => i.vendavel).reduce((sum, i) => sum + i.precoAtual * i.quantidade, 0),
      totalItens: items.reduce((sum, i) => sum + i.quantidade, 0),
    });
  } catch (error) {
    return handleRouteError(error);
  }
}
