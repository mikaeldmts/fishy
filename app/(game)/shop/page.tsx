import Link from "next/link";
import { redirect } from "next/navigation";
import { db } from "@/lib/db";
import { getSessionUser } from "@/lib/auth";
import { Badge } from "@/components/ui/Badge";
import { Card } from "@/components/ui/Card";
import { BuyButton } from "@/components/game/Actions";
import { BIOMES, BIOME_CHANGE_COST, CHARACTERS, CHARACTER_LIST, SKINS } from "@/lib/characters";
import { HOUSE_LEVELS, getRod, nextHouseUpgrade } from "@/lib/fishing";
import { maybeRefreshPrices } from "@/lib/economy";
import { formatNumber } from "@/lib/utils";

export const dynamic = "force-dynamic";
export const metadata = { title: "Loja" };

const grupos = [
  { tipo: "VARA", titulo: "Varas (velocidade, nunca sorte)" },
  { tipo: "ISCA", titulo: "Iscas (buff temporário)" },
  { tipo: "DECORACAO", titulo: "Decorações da casa" },
] as const;

export default async function ShopPage() {
  const user = await getSessionUser();
  if (!user) redirect("/sign-in");

  await maybeRefreshPrices();

  const [items, inventory] = await Promise.all([
    db.item.findMany({
      where: { isActive: true, tipo: { in: ["VARA", "ISCA", "DECORACAO"] } },
      include: { marketPrice: true },
      orderBy: { precoBase: "asc" },
    }),
    db.inventory.findMany({ where: { userId: user.id }, select: { itemId: true, quantidade: true } }),
  ]);

  const owned = new Map(inventory.map((entry) => [entry.itemId, entry.quantidade]));
  const house = user.house;
  const proximo = nextHouseUpgrade(house?.levelCasa ?? 1);

  return (
    <div className="space-y-5">
      <header className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-3xl">Loja do Velho Pescador</h1>
          <p className="mt-1 max-w-2xl text-sm text-ink/65">
            Tudo aqui é pago com Conchas do jogo. Pérolas não são vendidas — só conquistas, eventos e o lago
            coletivo pagam essa moeda. Skins são apenas estéticas.
          </p>
        </div>
        <div className="flex gap-2">
          <span className="pixel-chip border-gold-400/60 bg-gold-300/20">🐚 {formatNumber(user.conchas)}</span>
          <span className="pixel-chip border-rune-400/60 bg-rune-300/20">💎 {formatNumber(user.perolas)}</span>
        </div>
      </header>

      {grupos.map((grupo) => {
        const lista = items.filter((item) => item.tipo === grupo.tipo);
        if (lista.length === 0) return null;
        return (
          <Card key={grupo.tipo} title={grupo.titulo}>
            <ul className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
              {lista.map((item) => {
                const preco = item.marketPrice?.precoAtual ?? item.precoBase;
                const quantidade = owned.get(item.id) ?? 0;
                const jaTemVara = item.tipo === "VARA" && quantidade > 0;
                return (
                  <li key={item.id} className="flex flex-col rounded-pixel border-2 border-ink/15 bg-white/70 p-3">
                    <div className="flex items-start gap-2">
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img
                        src={item.spriteUrl ?? "/sprites/rod.svg"}
                        alt=""
                        className="image-pixel h-10 w-10 shrink-0"
                      />
                      <div className="min-w-0 flex-1">
                        <p className="truncate font-display text-sm">{item.nome}</p>
                        <p className="text-[11px] leading-snug text-ink/60">{item.descricao}</p>
                      </div>
                    </div>
                    <div className="mt-2 flex items-center justify-between gap-2">
                      <Badge rarity={item.raridade}>{item.raridade}</Badge>
                      <span className="font-display text-xs text-gold-600">
                        {preco === 0 ? "grátis" : `${formatNumber(preco)} 🐚`}
                      </span>
                    </div>
                    <div className="mt-auto flex items-end justify-between gap-2">
                      <span className="text-[10px] uppercase tracking-widest text-ink/40">
                        {quantidade > 0 ? `você tem ${quantidade}` : "não possui"}
                      </span>
                      <BuyButton
                        type="item"
                        id={item.id}
                        label={jaTemVara ? "Já tem" : "Comprar"}
                        disabled={jaTemVara}
                      />
                    </div>
                  </li>
                );
              })}
            </ul>
          </Card>
        );
      })}

      <Card title="Skins (100% estética)" subtitle="Partículas e cores diferentes no Phaser — zero vantagem">
        <ul className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
          {SKINS.map((skin) => {
            const desbloqueada = skin.custoConchas === 0 || user.unlockedSkins.includes(skin.id);
            const equipada = user.skinId === skin.id;
            return (
              <li key={skin.id} className="rounded-pixel border-2 border-ink/15 bg-white/70 p-3">
                <div className="flex items-start justify-between gap-2">
                  <p className="font-display text-sm">{skin.nome}</p>
                  <Badge tone={equipada ? "leaf" : "neutral"}>
                    {equipada ? "equipada" : desbloqueada ? "liberada" : `${formatNumber(skin.custoConchas)} 🐚`}
                  </Badge>
                </div>
                <p className="mt-1 text-[11px] text-ink/60">{skin.descricao}</p>
                <p className="mt-1 text-[10px] uppercase tracking-widest text-ink/40">
                  partículas: {skin.particulas} · sem bônus
                </p>
                <BuyButton
                  type="skin"
                  id={skin.id}
                  label={equipada ? "Em uso" : desbloqueada ? "Equipar" : "Comprar"}
                  variant={equipada ? "ghost" : "gold"}
                  disabled={equipada}
                />
              </li>
            );
          })}
        </ul>
      </Card>

      <Card title="Personagens" subtitle="Laterais: cada um troca algo por outra coisa">
        <ul className="grid gap-2 sm:grid-cols-2">
          {CHARACTER_LIST.map((character) => {
            const desbloqueado = character.id === "lira" || user.unlockedCharacters.includes(character.id);
            const equipado = user.characterId === character.id;
            return (
              <li key={character.id} className="rounded-pixel border-2 border-ink/15 bg-white/70 p-3">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <p className="font-display text-base">{character.nome}</p>
                    <p className="text-[10px] uppercase tracking-widest text-ink/45">{character.titulo}</p>
                  </div>
                  <Badge tone={equipado ? "leaf" : desbloqueado ? "water" : "gold"}>
                    {equipado ? "equipado" : desbloqueado ? "liberado" : `${formatNumber(character.custoConchas)} 🐚`}
                  </Badge>
                </div>
                <p className="mt-1 text-xs text-ink/65">{character.descricao}</p>
                <p className="mt-1 text-[11px] text-ink/50">{character.resumo} · {character.tradeoff}</p>
                <BuyButton
                  type="character"
                  id={character.id}
                  label={equipado ? "Em uso" : desbloqueado ? "Equipar" : "Desbloquear"}
                  variant={equipado ? "ghost" : "gold"}
                  disabled={equipado}
                />
              </li>
            );
          })}
        </ul>
      </Card>

      <Card title="Biomas do lago" subtitle={`Liberado no Chalé (nível 3) · troca custa ${formatNumber(BIOME_CHANGE_COST)} Conchas`}>
        <ul className="grid gap-2 sm:grid-cols-3">
          {BIOMES.map((biome) => {
            const atual = house?.bioma === biome.id;
            const liberado = (house?.levelCasa ?? 1) >= 3;
            return (
              <li key={biome.id} className="rounded-pixel border-2 border-ink/15 bg-white/70 p-3">
                <div className="flex items-center justify-between gap-2">
                  <p className="font-display text-sm">{biome.nome}</p>
                  {atual && <Badge tone="leaf">atual</Badge>}
                </div>
                <p className="mt-1 text-[11px] text-ink/60">{biome.descricao}</p>
                <p className="mt-1 text-[10px] uppercase tracking-widest text-ink/40">
                  exclusivos: {biome.exclusivos.join(", ")}
                </p>
                <BuyButton
                  type="biome"
                  id={biome.id}
                  label={atual ? "Pescando aqui" : liberado ? "Trocar" : "Requer nível 3"}
                  variant={atual ? "ghost" : "water"}
                  disabled={atual || !liberado}
                />
              </li>
            );
          })}
        </ul>
      </Card>

      <Card title="Sua casa" subtitle={HOUSE_LEVELS.find((level) => level.level === (house?.levelCasa ?? 1))?.nome}>
        <p className="text-sm text-ink/70">
          Melhorias de casa ficam na página do lago: {proximo ? `${proximo.nome} por ${formatNumber(proximo.custoConchas)} Conchas + materiais` : "você já tem o Santuário Lendário"}.
        </p>
        <div className="mt-2 flex flex-wrap gap-2">
          <Link href="/lake" className="pixel-btn pixel-btn-water pixel-btn-sm">
            Ir para o meu lago
          </Link>
          <Link href="/inventory" className="pixel-btn pixel-btn-ghost pixel-btn-sm">
            Vender peixes
          </Link>
          <span className="pixel-chip">
            Vara equipada: {getRod(user.equippedRodId).nome}
          </span>
          {user.characterId && CHARACTERS[user.characterId as keyof typeof CHARACTERS] && (
            <span className="pixel-chip">Personagem: {CHARACTERS[user.characterId as keyof typeof CHARACTERS].nome}</span>
          )}
        </div>
      </Card>
    </div>
  );
}
