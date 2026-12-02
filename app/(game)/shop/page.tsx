import Link from "next/link";
import { redirect } from "next/navigation";
import { db } from "@/lib/db";
import { getSessionUser } from "@/lib/auth";
import { Badge } from "@/components/ui/Badge";
import { Card } from "@/components/ui/Card";
import { BuyButton } from "@/components/game/Actions";
import { Avatar } from "@/components/game/Avatar";
import { BIOMES, BIOME_CHANGE_COST, CHARACTERS, CHARACTER_LIST, SKINS } from "@/lib/characters";
import { HOUSE_LEVELS, getRod, nextHouseUpgrade } from "@/lib/fishing";
import { maybeRefreshPrices } from "@/lib/economy";
import { formatNumber } from "@/lib/utils";
import {
  CartIcon,
  FishIcon,
  GemIcon,
  RodIcon,
  ShellIcon,
  SparkIcon,
  UserIcon,
  WavesIcon,
} from "@/components/ui/icons";

export const dynamic = "force-dynamic";
export const metadata = { title: "Loja" };

const grupos = [
  { tipo: "VARA", titulo: "Varas", eyebrow: "Velocidade, nunca sorte", Icon: RodIcon },
  { tipo: "ISCA", titulo: "Iscas", eyebrow: "Buff de uma pescaria", Icon: FishIcon },
  { tipo: "DECORACAO", titulo: "Decorações", eyebrow: "Para a casinha", Icon: SparkIcon },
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
    <div className="space-y-4">
      <header className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <p className="eyebrow text-water-100/65">Loja do Velho Pescador</p>
          <h1 className="text-2xl leading-tight text-cream sm:text-3xl">Equipar, decorar e navegar</h1>
          <p className="max-w-2xl text-xs leading-relaxed text-water-100/70">
            Tudo é pago com Conchas do jogo. Pérolas não são vendidas — só conquistas, eventos e o lago
            coletivo pagam essa moeda. Skins são apenas estéticas.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <span className="pixel-chip border-gold-500/60 bg-gold-300/25">
            <ShellIcon size={13} /> {formatNumber(user.conchas)}
          </span>
          <span className="pixel-chip border-rune-500/50 bg-rune-300/25">
            <GemIcon size={13} /> {formatNumber(user.perolas)}
          </span>
          <Link href="/lake" className="pixel-btn pixel-btn-gold pixel-btn-sm">
            <FishIcon size={13} /> Meu lago
          </Link>
        </div>
      </header>

      {grupos.map((grupo) => {
        const lista = items.filter((item) => item.tipo === grupo.tipo);
        if (lista.length === 0) return null;
        return (
          <Card
            key={grupo.tipo}
            title={grupo.titulo}
            eyebrow={grupo.eyebrow}
            icon={<grupo.Icon size={16} />}
            action={<Badge tone="neutral">{lista.length}</Badge>}
          >
            <ul className="grid gap-2.5 sm:grid-cols-2 xl:grid-cols-3">
              {lista.map((item) => {
                const preco = item.marketPrice?.precoAtual ?? item.precoBase;
                const quantidade = owned.get(item.id) ?? 0;
                const jaTemVara = item.tipo === "VARA" && quantidade > 0;
                return (
                  <li key={item.id} className={`tile rarity-${item.raridade} flex gap-2.5 p-2.5`}>
                    <span className="tile-sprite h-12 w-12" data-rarity={item.raridade}>
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img
                        src={item.spriteUrl ?? "/sprites/rod.svg"}
                        alt=""
                        className="image-pixel h-9 w-9"
                      />
                    </span>
                    <div className="flex min-w-0 flex-1 flex-col">
                      <div className="flex items-start justify-between gap-2">
                        <p className="truncate font-display text-[13px] leading-tight text-ink">{item.nome}</p>
                        <span className="inline-flex items-center gap-1 whitespace-nowrap font-display text-[11px] text-gold-600">
                          <ShellIcon size={11} /> {preco === 0 ? "grátis" : formatNumber(preco)}
                        </span>
                      </div>
                      <p className="mt-0.5 line-clamp-2 text-[11px] leading-snug text-ink/60">{item.descricao}</p>
                      <div className="mt-1.5 flex flex-wrap items-center gap-1.5">
                        <Badge rarity={item.raridade}>{item.raridade}</Badge>
                        <span className="text-[10px] uppercase tracking-[0.1em] text-ink/40">
                          {quantidade > 0 ? `tem ${quantidade}` : "não possui"}
                        </span>
                        <div className="ml-auto">
                          <BuyButton
                            type="item"
                            id={item.id}
                            label={jaTemVara ? "Já tem" : "Comprar"}
                            disabled={jaTemVara}
                          />
                        </div>
                      </div>
                    </div>
                  </li>
                );
              })}
            </ul>
          </Card>
        );
      })}

      <Card
        title="Skins"
        eyebrow="100% estética · zero vantagem"
        icon={<SparkIcon size={16} />}
        action={<Badge tone="water">{SKINS.length}</Badge>}
      >
        <ul className="grid gap-2.5 sm:grid-cols-2 xl:grid-cols-3">
          {SKINS.map((skin) => {
            const desbloqueada = skin.custoConchas === 0 || user.unlockedSkins.includes(skin.id);
            const equipada = user.skinId === skin.id;
            return (
              <li key={skin.id} className="tile flex flex-col p-2.5">
                <div className="mb-2 flex items-center gap-2.5">
                  <Avatar characterId={user.characterId} skinId={skin.id} size={48} />
                  <div className="min-w-0 flex-1">
                    <p className="truncate font-display text-[13px] text-ink">{skin.nome}</p>
                    <p className="text-[10px] uppercase tracking-[0.12em] text-ink/40">skin do personagem</p>
                  </div>
                  <Badge tone={equipada ? "leaf" : desbloqueada ? "water" : "gold"}>
                    {equipada ? "em uso" : desbloqueada ? "liberada" : `${formatNumber(skin.custoConchas)}`}
                  </Badge>
                </div>
                <p className="mt-1 text-[11px] leading-snug text-ink/60">{skin.descricao}</p>
                <p className="mt-1 text-[9px] uppercase tracking-[0.14em] text-ink/35">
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

      <Card
        title="Personagens"
        eyebrow="Cada um troca algo por outra coisa"
        icon={<UserIcon size={16} />}
        action={<Badge tone="neutral">{CHARACTER_LIST.length}</Badge>}
      >
        <ul className="grid gap-2.5 sm:grid-cols-2">
          {CHARACTER_LIST.map((character) => {
            const desbloqueado = character.id === "lira" || user.unlockedCharacters.includes(character.id);
            const equipado = user.characterId === character.id;
            return (
              <li key={character.id} className="tile flex gap-2.5 p-2.5">
                <Avatar characterId={character.id} skinId={user.skinId} size={44} />
                <div className="min-w-0 flex-1">
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <p className="truncate font-display text-[13px] text-ink">{character.nome}</p>
                      <p className="text-[9px] uppercase tracking-[0.14em] text-ink/40">{character.titulo}</p>
                    </div>
                    <Badge tone={equipado ? "leaf" : desbloqueado ? "water" : "gold"}>
                      {equipado
                        ? "equipado"
                        : desbloqueado
                          ? "liberado"
                          : `${formatNumber(character.custoConchas)}`}
                    </Badge>
                  </div>
                  <p className="mt-1 text-[11px] leading-snug text-ink/65">{character.resumo}</p>
                  <p className="mt-0.5 text-[10px] leading-snug text-ink/45">{character.tradeoff}</p>
                  <BuyButton
                    type="character"
                    id={character.id}
                    label={equipado ? "Em uso" : desbloqueado ? "Equipar" : "Desbloquear"}
                    variant={equipado ? "ghost" : "gold"}
                    disabled={equipado}
                  />
                </div>
              </li>
            );
          })}
        </ul>
      </Card>

      <Card
        title="Biomas do lago"
        eyebrow={`Liberado no Chalé (nível 3) · troca custa ${formatNumber(BIOME_CHANGE_COST)}`}
        icon={<WavesIcon size={16} />}
      >
        <ul className="grid gap-2.5 sm:grid-cols-3">
          {BIOMES.map((biome) => {
            const atual = house?.bioma === biome.id;
            const liberado = (house?.levelCasa ?? 1) >= 3;
            return (
              <li key={biome.id} className="tile p-2.5">
                <div className="flex items-center justify-between gap-2">
                  <p className="font-display text-[13px] text-ink">{biome.nome}</p>
                  <span
                    className="h-4 w-4 rounded-sm border-2 border-ink/70"
                    style={{ background: `linear-gradient(180deg, ${biome.cor}, ${biome.corAgua})` }}
                    aria-hidden
                  />
                </div>
                <p className="mt-1 text-[11px] leading-snug text-ink/60">{biome.descricao}</p>
                <p className="mt-1 text-[9px] uppercase tracking-[0.12em] text-ink/35">
                  exclusivos: {biome.exclusivos.join(", ")}
                </p>
                {atual && (
                  <p className="mt-1">
                    <Badge tone="leaf">pescando aqui</Badge>
                  </p>
                )}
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

      <Card title="Sua casa" eyebrow={HOUSE_LEVELS.find((level) => level.level === (house?.levelCasa ?? 1))?.nome} icon={<CartIcon size={16} />}>
        <p className="text-sm text-ink/70">
          Melhorias de casa ficam na página do lago:{" "}
          {proximo
            ? `${proximo.nome} por ${formatNumber(proximo.custoConchas)} Conchas + materiais`
            : "você já tem o Santuário Lendário"}
          .
        </p>
        <div className="mt-2 flex flex-wrap gap-2">
          <Link href="/lake" className="pixel-btn pixel-btn-water pixel-btn-sm">
            Ir para o meu lago
          </Link>
          <Link href="/inventory" className="pixel-btn pixel-btn-ghost pixel-btn-sm">
            Vender peixes
          </Link>
          <span className="pixel-chip">
            <RodIcon size={12} /> {getRod(user.equippedRodId).nome}
          </span>
          {user.characterId && CHARACTERS[user.characterId as keyof typeof CHARACTERS] && (
            <span className="pixel-chip">
              <UserIcon size={12} /> {CHARACTERS[user.characterId as keyof typeof CHARACTERS].nome}
            </span>
          )}
        </div>
      </Card>
    </div>
  );
}
