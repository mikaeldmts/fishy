import Link from "next/link";
import { redirect } from "next/navigation";
import { db } from "@/lib/db";
import { getSessionUser } from "@/lib/auth";
import { Badge } from "@/components/ui/Badge";
import { Card } from "@/components/ui/Card";
import { SellButtons } from "@/components/game/Actions";
import { dynamicPrice, maybeRefreshPrices } from "@/lib/economy";
import { formatNumber } from "@/lib/utils";

export const dynamic = "force-dynamic";
export const metadata = { title: "Inventário" };

const grupos = [
  { titulo: "Peixes", tipos: ["PEIXE"], vende: true },
  { titulo: "Tesouros", tipos: ["TESOURO"], vende: true },
  { titulo: "Materiais de construção", tipos: ["MATERIAL"], vende: true },
  { titulo: "Equipamentos e cosméticos", tipos: ["VARA", "ISCA", "SKIN", "DECORACAO"], vende: false },
];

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
      ...entry,
      precoAtual: price
        ? dynamicPrice(entry.item.precoBase, price.oferta24h, price.demanda24h)
        : entry.item.precoBase,
    };
  });

  const valorTotal = items
    .filter((entry) => ["PEIXE", "TESOURO", "MATERIAL"].includes(entry.item.tipo))
    .reduce((sum, entry) => sum + entry.precoAtual * entry.quantidade, 0);

  return (
    <div className="space-y-5">
      <header className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-3xl">Mochila de pesca</h1>
          <p className="mt-1 text-sm text-ink/65">
            Vender usa o preço dinâmico do mercado: muita oferta derruba o valor, demanda alta sobe.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <span className="pixel-chip border-gold-400/60 bg-gold-300/20">🐚 {formatNumber(user.conchas)}</span>
          <span className="pixel-chip border-rune-400/60 bg-rune-300/20">💎 {formatNumber(user.perolas)}</span>
          <span className="pixel-chip">vendável: {formatNumber(valorTotal)} 🐚</span>
        </div>
      </header>

      {items.length === 0 && (
        <Card title="Mochila vazia">
          <p className="text-sm text-ink/70">Deixe uma vara na água e volte em alguns minutos.</p>
          <Link href="/lake" className="pixel-btn pixel-btn-gold pixel-btn-sm mt-3 inline-flex">
            Pescar agora
          </Link>
        </Card>
      )}

      {grupos.map((grupo) => {
        const lista = items.filter((entry) => grupo.tipos.includes(entry.item.tipo));
        if (lista.length === 0) return null;
        return (
          <Card key={grupo.titulo} title={grupo.titulo} subtitle={`${lista.length} tipos`}>
            <ul className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
              {lista.map((entry) => (
                <li key={entry.itemId} className="flex gap-3 rounded-pixel border-2 border-ink/15 bg-white/70 p-3">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={entry.item.spriteUrl ?? "/sprites/fish.svg"}
                    alt=""
                    className="image-pixel h-11 w-11 shrink-0"
                  />
                  <div className="min-w-0 flex-1">
                    <div className="flex items-start justify-between gap-2">
                      <p className="truncate font-display text-sm">{entry.item.nome}</p>
                      <span className="font-display text-xs text-ink/50">x{entry.quantidade}</span>
                    </div>
                    <div className="mt-1 flex flex-wrap items-center gap-1.5">
                      <Badge rarity={entry.item.raridade}>{entry.item.raridade}</Badge>
                      <span className="text-[11px] text-ink/55">🐚 {formatNumber(entry.precoAtual)} un.</span>
                    </div>
                    {grupo.vende ? (
                      <SellButtons itemId={entry.itemId} quantidade={entry.quantidade} />
                    ) : (
                      <p className="mt-1 text-[10px] uppercase tracking-widest text-ink/40">não vendável</p>
                    )}
                  </div>
                </li>
              ))}
            </ul>
          </Card>
        );
      })}
    </div>
  );
}
