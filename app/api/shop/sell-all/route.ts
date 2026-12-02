import { z } from "zod";
import { db } from "@/lib/db";
import { GameError, handleRouteError, jsonOk, parseJson, requireApiUser } from "@/lib/api";
import { dynamicPrice, registerSupply } from "@/lib/economy";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const schema = z.object({
  tipos: z.array(z.enum(["PEIXE", "TESOURO", "MATERIAL"])).min(1).default(["PEIXE"]),
});

/** Vende de uma vez todo o estoque dos tipos escolhidos (usado na cena/lojinha). */
export async function POST(request: Request) {
  try {
    const guard = await requireApiUser();
    if (guard.response) return guard.response;
    const user = guard.user;

    const parsed = await parseJson(request, schema);
    if (parsed.response) return parsed.response;
    const tipos = parsed.data.tipos;

    const inventory = await db.inventory.findMany({
      where: { userId: user.id, quantidade: { gt: 0 }, item: { tipo: { in: tipos } } },
      include: { item: { include: { marketPrice: true } } },
    });

    const vendas = inventory.map((entry) => {
      const preco = entry.item.marketPrice
        ? dynamicPrice(entry.item.precoBase, entry.item.marketPrice.oferta24h, entry.item.marketPrice.demanda24h)
        : entry.item.precoBase;
      return {
        itemId: entry.itemId,
        nome: entry.item.nome,
        quantidade: entry.quantidade,
        precoUnitario: preco,
        total: preco * entry.quantidade,
      };
    });

    const total = vendas.reduce((sum, venda) => sum + venda.total, 0);
    const quantidade = vendas.reduce((sum, venda) => sum + venda.quantidade, 0);
    if (quantidade === 0) throw new GameError("Não há nada para vender na mochila.", 422);

    const resultado = await db.$transaction(async (tx) => {
      for (const venda of vendas) {
        await tx.inventory.delete({ where: { userId_itemId: { userId: user.id, itemId: venda.itemId } } });
        await registerSupply(tx, venda.itemId, venda.quantidade);
      }
      return tx.user.update({
        where: { id: user.id },
        data: { conchas: { increment: total }, lastSeenAt: new Date() },
        select: { conchas: true },
      });
    });

    return jsonOk({
      ...resultado,
      total,
      quantidade,
      itens: vendas.length,
      vendas,
      mensagem: `${quantidade} item(ns) vendido(s) por ${total} conchas.`,
    });
  } catch (error) {
    return handleRouteError(error);
  }
}
