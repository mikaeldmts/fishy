import Link from "next/link";
import { redirect } from "next/navigation";
import { db } from "@/lib/db";
import { getSessionUser } from "@/lib/auth";
import { Badge } from "@/components/ui/Badge";
import { Card } from "@/components/ui/Card";
import { SellButtons } from "@/components/game/Actions";
import { dynamicPrice, maybeRefreshPrices } from "@/lib/economy";
import { formatNumber } from "@/lib/utils";
import { BagIcon, FishIcon, GemIcon, ShellIcon, ChestIcon, RodIcon } from "@/components/ui/icons";

export const dynamic = "force-dynamic";
export const metadata = { title: "Inventário" };

const grupos = [
  { titulo: "Peixes", tipos: ["PEIXE"], vende: true, Icon: FishIcon },
  { titulo: "Tesouros", tipos: ["TESOURO"], vende: true, Icon: ChestIcon },
  { titulo: "Materiais de construção", tipos: ["MATERIAL"], vende: true, Icon: RodIcon },
  { titulo: "Equipamentos e cosméticos", tipos: ["VARA", "ISCA", "SKIN", "DECORACAO"], vende: false, Icon: BagIcon },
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

  const totalItens = items.reduce((sum, entry) => sum + entry.quantidade, 0);

  return (
    <div className="space-y-4">
      <header className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <p className="eyebrow text-water-100/65">Sua produção</p>
          <h1 className="text-2xl leading-tight text-cream sm:text-3xl">Mochila de pesca</h1>
          <p className="max-w-xl text-xs leading-relaxed text-water-100/70">
            O preço é dinâmico: muita oferta derruba o valor, demanda alta sobe. Venda no momento certo.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <span className="pixel-chip">
            <FishIcon size={13} /> {formatNumber(totalItens)} itens
          </span>
          <span className="pixel-chip border-gold-500/60 bg-gold-300/25">
            <ShellIcon size={13} /> {formatNumber(user.conchas)}
          </span>
          <span className="pixel-chip border-rune-500/50 bg-rune-300/25">
            <GemIcon size={13} /> {formatNumber(user.perolas)}
          </span>
          <span className="pixel-chip">
            <ShellIcon size={13} /> {formatNumber(valorTotal)} vendável
          </span>
        </div>
      </header>

      {items.length === 0 && (
        <Card title="Mochila vazia" eyebrow="Nada pescado ainda" icon={<BagIcon size={16} />}>
          <p className="text-sm text-ink/70">Deixe uma vara na água e volte em alguns minutos.</p>
          <Link href="/lake" className="pixel-btn pixel-btn-gold pixel-btn-sm mt-3 inline-flex">
            <FishIcon size={13} /> Pescar agora
          </Link>
        </Card>
      )}

      {grupos.map((grupo) => {
        const lista = items.filter((entry) => grupo.tipos.includes(entry.item.tipo));
        if (lista.length === 0) return null;
        return (
          <Card
            key={grupo.titulo}
            title={grupo.titulo}
            eyebrow={`${lista.length} ${lista.length === 1 ? "tipo" : "tipos"}`}
            icon={<grupo.Icon size={16} />}
            action={
              <Badge tone="neutral">
                <BagIcon size={11} /> {formatNumber(lista.reduce((sum, e) => sum + e.quantidade, 0))}
              </Badge>
            }
          >
            <ul className="grid gap-2.5 sm:grid-cols-2 xl:grid-cols-3">
              {lista.map((entry) => (
                <li
                  key={entry.itemId}
                  className={`tile rarity-${entry.item.raridade} flex gap-2.5 p-2.5`}
                >
                  <span className="tile-sprite h-12 w-12" data-rarity={entry.item.raridade}>
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={entry.item.spriteUrl ?? "/sprites/fish.svg"}
                      alt=""
                      className="image-pixel h-9 w-9"
                    />
                  </span>
                  <div className="min-w-0 flex-1">
                    <div className="flex items-start justify-between gap-2">
                      <p className="truncate font-display text-[13px] leading-tight text-ink">
                        {entry.item.nome}
                      </p>
                      <span className="rounded-md border border-white/10 bg-white/[0.06] px-1.5 font-display text-[10px] text-ink/60">
                        x{entry.quantidade}
                      </span>
                    </div>
                    <div className="mt-1 flex flex-wrap items-center gap-1.5">
                      <Badge rarity={entry.item.raridade}>{entry.item.raridade}</Badge>
                      <span className="inline-flex items-center gap-1 text-[11px] text-ink/55">
                        <ShellIcon size={11} /> {formatNumber(entry.precoAtual)} un.
                      </span>
                    </div>
                    {grupo.vende ? (
                      <SellButtons itemId={entry.itemId} quantidade={entry.quantidade} />
                    ) : (
                      <p className="mt-1.5 text-[9px] uppercase tracking-[0.14em] text-ink/35">não vendável</p>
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
