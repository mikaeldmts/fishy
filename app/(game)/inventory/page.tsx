import { redirect } from "next/navigation";
import { db } from "@/lib/db";
import { getSessionUser } from "@/lib/auth";
import { InventoryClient } from "@/components/game/InventoryClient";
import { dynamicPrice, maybeRefreshPrices } from "@/lib/economy";

export const dynamic = "force-dynamic";
export const metadata = { title: "Inventário" };

export default async function InventoryPage() {
  const user = await getSessionUser();
  if (!user) redirect("/sign-in");

  await maybeRefreshPrices();

  const inventory = await db.inventory.findMany({
    where: { userId: user.id, quantidade: { gt: 0 } },
    include: { item: { include: { marketPrice: true } } },
    orderBy: { item: { precoBase: "desc" } },
  });

  const items = inventory.map((entry) => {
    const price = entry.item.marketPrice;
    return {
      itemId: entry.itemId,
      nome: entry.item.nome,
      descricao: entry.item.descricao,
      raridade: entry.item.raridade,
      tipo: entry.item.tipo,
      quantidade: entry.quantidade,
      precoAtual: price
        ? dynamicPrice(entry.item.precoBase, price.oferta24h, price.demanda24h)
        : entry.item.precoBase,
      spriteUrl: entry.item.spriteUrl,
    };
  });

  return (
    <InventoryClient initialItems={items} conchasIniciais={user.conchas} perolas={user.perolas} />
  );
}
