"use client";

import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { Avatar } from "./Avatar";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { characterArt } from "@/lib/characterArt";
import {
  RARITY_WEIGHT,
  SKIN_CATEGORIES,
  type SkinCategory,
  type SkinDef,
  type SkinRarity,
} from "@/lib/characters";
import { cn, formatNumber } from "@/lib/utils";
import {
  CartIcon,
  ChestIcon,
  FishIcon,
  GemIcon,
  RodIcon,
  ShellIcon,
  SparkIcon,
  UserIcon,
  WavesIcon,
} from "@/components/ui/icons";

export interface ShopItemView {
  id: string;
  nome: string;
  descricao: string;
  tipo: string;
  raridade: string;
  preco: number;
  spriteUrl: string | null;
  quantidade: number;
}

export interface ShopCharacterView {
  id: string;
  nome: string;
  titulo: string;
  vibe: string;
  descricao: string;
  resumo: string;
  tradeoff: string;
  custo: number;
  cor: string;
  desbloqueado: boolean;
  equipado: boolean;
}

export interface ShopSkinView extends SkinDef {
  desbloqueada: boolean;
  equipada: boolean;
}

export interface ShopBiomeView {
  id: string;
  nome: string;
  descricao: string;
  custo: number;
  atual: boolean;
  liberado: boolean;
  cor: string;
  corAgua: string;
  exclusivos: readonly string[];
}

export interface ShopCatalogProps {
  conchas: number;
  perolas: number;
  characterId: string;
  skinId: string;
  levelCasa: number;
  items: ShopItemView[];
  characters: ShopCharacterView[];
  skins: ShopSkinView[];
  biomas: ShopBiomeView[];
  compact?: boolean;
  onChanged?: () => void;
}

type Aba = "SKIN" | "PERSONAGEM" | "VARA" | "ISCA" | "DECORACAO" | "BIOMA";

const abas: { id: Aba; label: string; Icon: typeof SparkIcon }[] = [
  { id: "SKIN", label: "Skins", Icon: SparkIcon },
  { id: "PERSONAGEM", label: "Avatares", Icon: UserIcon },
  { id: "VARA", label: "Varas", Icon: RodIcon },
  { id: "ISCA", label: "Iscas", Icon: FishIcon },
  { id: "DECORACAO", label: "Decoração", Icon: ChestIcon },
  { id: "BIOMA", label: "Biomas", Icon: WavesIcon },
];

const raridades: (SkinRarity | "TODAS")[] = ["TODAS", "COMUM", "RARO", "EPICO", "LENDARIO", "MITICO"];

const raridadeLabel: Record<string, string> = {
  TODAS: "Todas",
  COMUM: "Comum",
  RARO: "Raro",
  EPICO: "Épico",
  LENDARIO: "Lendário",
  MITICO: "Mítico",
};

export function ShopCatalog({
  conchas,
  perolas,
  characterId,
  skinId,
  levelCasa,
  items,
  characters,
  skins,
  biomas,
  compact = false,
  onChanged,
}: ShopCatalogProps) {
  const router = useRouter();
  const [aba, setAba] = useState<Aba>("SKIN");
  const [busca, setBusca] = useState("");
  const [raridade, setRaridade] = useState<SkinRarity | "TODAS">("TODAS");
  const [categoria, setCategoria] = useState<SkinCategory | "TODAS">("TODAS");
  const [saldo, setSaldo] = useState(conchas);
  const [perolasSaldo] = useState(perolas);
  const [busy, setBusy] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);

  const equipada = skins.find((skin) => skin.equipada) ?? skins[0];
  const personagem = characters.find((c) => c.equipado) ?? characters[0];
  const desbloqueadas = skins.filter((skin) => skin.desbloqueada).length;

  const skinsFiltradas = useMemo(() => {
    const termo = busca.trim().toLowerCase();
    return skins
      .filter((skin) => (raridade === "TODAS" ? true : skin.raridade === raridade))
      .filter((skin) => (categoria === "TODAS" ? true : skin.categoria === categoria))
      .filter((skin) =>
        termo ? `${skin.nome} ${skin.descricao} ${skin.categoria}`.toLowerCase().includes(termo) : true,
      )
      .sort((a, b) => RARITY_WEIGHT[a.raridade] - RARITY_WEIGHT[b.raridade] || a.custoConchas - b.custoConchas);
  }, [skins, raridade, categoria, busca]);

  const itens = items.filter((item) => item.tipo === aba);

  const comprar = async (type: "item" | "character" | "skin" | "biome", id: string) => {
    setBusy(id);
    setToast(null);
    try {
      const response = await fetch("/api/shop/buy", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ type, id }),
      });
      const json = await response.json();
      setToast(json.ok ? json.mensagem : json.error ?? "Falha na compra.");
      if (json.ok) {
        if (typeof json.conchas === "number") setSaldo(json.conchas);
        onChanged?.();
        router.refresh();
      }
    } catch {
      setToast("Falha de conexão.");
    } finally {
      setBusy(null);
    }
  };

  const corpo = (
    <div className="space-y-4">
      {/* resumo da conta */}
      <div className="panel flex flex-wrap items-center justify-between gap-3 p-3">
        <div className="flex items-center gap-3">
          <Avatar characterId={characterId} skinId={skinId} size={52} />
          <div>
            <p className="eyebrow">Ficha de estilo</p>
            <p className="font-display text-base leading-tight text-ink">
              {personagem?.nome} <span className="text-ink/40">·</span> {equipada?.nome}
            </p>
            <p className="text-[11px] text-ink/50">
              {desbloqueadas}/{skins.length} skins na coleção · {personagem?.vibe}
            </p>
          </div>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <span className="pixel-chip border-gold-400/50 bg-gold-300/15 text-gold-300">
            <ShellIcon size={13} /> {formatNumber(saldo)}
          </span>
          <span className="pixel-chip border-rune-400/40 bg-rune-300/10 text-rune-300">
            <GemIcon size={13} /> {formatNumber(perolasSaldo)}
          </span>
        </div>
      </div>

      {/* abas */}
      <div className="no-scrollbar -mx-1 flex gap-1.5 overflow-x-auto px-1 pb-1">
        {abas.map(({ id, label, Icon }) => (
          <button
            key={id}
            onClick={() => setAba(id)}
            className={cn(
              "inline-flex shrink-0 items-center gap-1.5 rounded-full border px-3.5 py-2 font-display text-[12px] transition",
              aba === id
                ? "border-water-400/50 bg-water-500/20 text-white shadow-[0_0_20px_-8px_#a78bfa]"
                : "border-white/10 bg-white/[0.03] text-ink/60 hover:border-white/20 hover:text-ink",
            )}
            aria-pressed={aba === id}
          >
            <Icon size={13} /> {label}
          </button>
        ))}
      </div>

      {toast && (
        <p
          role="status"
          className="animate-pop rounded-xl border border-water-400/30 bg-water-500/10 px-3 py-2 text-sm text-ink/85"
        >
          {toast}
        </p>
      )}

      {/* ---------------------------------------------------------------- */}
      {aba === "SKIN" && (
        <section className="space-y-3">
          <div className="panel space-y-3 p-3">
            <div className="flex flex-wrap items-end justify-between gap-2">
              <div>
                <p className="eyebrow">Coleção de skins</p>
                <h2 className="font-display text-xl leading-tight text-ink">Vista seu avatar de ponta a ponta</h2>
                <p className="text-[11px] text-ink/50">
                  {skinsFiltradas.length} looks · todas 100% estéticas, nenhuma vantagem de pesca.
                </p>
              </div>
              <div className="flex items-center gap-1.5">
                <Badge tone="water">{SKIN_CATEGORIES.length} estilos</Badge>
                <Badge tone="gold">{skins.filter((s) => s.raridade === "MITICO").length} míticas</Badge>
              </div>
            </div>

            <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
              <input
                value={busca}
                onChange={(event) => setBusca(event.target.value)}
                placeholder="Procurar skin, cor ou vibe…"
                className="pixel-input"
                aria-label="Procurar skin"
              />
              <div className="no-scrollbar flex gap-1 overflow-x-auto">
                {raridades.map((r) => (
                  <button
                    key={r}
                    onClick={() => setRaridade(r)}
                    className={cn(
                      "shrink-0 rounded-full border px-2.5 py-1 font-display text-[10px] uppercase tracking-[0.12em] transition",
                      raridade === r
                        ? "border-water-400/50 bg-water-500/20 text-white"
                        : "border-white/10 text-ink/50 hover:text-ink",
                      r === "COMUM" && raridade === r && "border-stone-500/60 bg-stone-500/20",
                      r === "RARO" && raridade === r && "border-sky-400/50 bg-sky-400/15 text-sky-300",
                      r === "EPICO" && raridade === r && "border-rune-400/50 bg-rune-500/20 text-rune-300",
                      r === "LENDARIO" && raridade === r && "border-gold-400/50 bg-gold-400/15 text-gold-300",
                      r === "MITICO" && raridade === r && "border-blush-400/50 bg-blush-500/15 text-blush-300",
                    )}
                  >
                    {raridadeLabel[r]}
                  </button>
                ))}
              </div>
            </div>
            <div className="no-scrollbar flex gap-1 overflow-x-auto">
              {(["TODAS", ...SKIN_CATEGORIES] as const).map((cat) => (
                <button
                  key={cat}
                  onClick={() => setCategoria(cat)}
                  className={cn(
                    "shrink-0 rounded-full border px-2.5 py-1 text-[10px] uppercase tracking-[0.14em] transition",
                    categoria === cat
                      ? "border-white/25 bg-white/10 text-white"
                      : "border-transparent text-ink/40 hover:text-ink/70",
                  )}
                >
                  {cat === "TODAS" ? "Todas as categorias" : cat}
                </button>
              ))}
            </div>
          </div>

          <ul className={cn("grid gap-3 sm:grid-cols-2", !compact && "lg:grid-cols-3 xl:grid-cols-4")}>
            {skinsFiltradas.map((skin) => (
              <li key={skin.id} className={`tile rarity-${skin.raridade} flex flex-col p-3`}>
                <div
                  className="relative mb-2.5 grid h-32 place-items-center overflow-hidden rounded-xl border border-white/10"
                  style={{
                    background: `radial-gradient(circle at 50% 30%, ${skin.corAura}33, transparent 68%), linear-gradient(180deg, rgba(255,255,255,.04), rgba(5,4,9,.6))`,
                  }}
                >
                  <span className="absolute left-2 top-2">
                    <Badge rarity={skin.raridade}>{raridadeLabel[skin.raridade]}</Badge>
                  </span>
                  {skin.equipada && (
                    <span className="absolute right-2 top-2">
                      <Badge tone="leaf">em uso</Badge>
                    </span>
                  )}
                  <Avatar characterId={characterId} skinId={skin.id} size={92} ring={false} />
                  <span className="absolute bottom-1.5 right-2 text-[9px] uppercase tracking-[0.2em] text-ink/35">
                    {skin.categoria}
                  </span>
                </div>
                <div className="flex items-start justify-between gap-2">
                  <p className="font-display text-[15px] leading-tight text-ink">{skin.nome}</p>
                  <span className="whitespace-nowrap font-display text-[11px] text-gold-300">
                    {skin.desbloqueada ? "—" : formatNumber(skin.custoConchas)}
                  </span>
                </div>
                <p className="mt-1 line-clamp-2 min-h-[30px] text-[11px] leading-snug text-ink/55">
                  {skin.descricao}
                </p>
                <div className="mt-2 flex items-center gap-1.5 text-[9px] uppercase tracking-[0.1em] text-ink/35">
                  <SparkIcon size={10} /> {skin.particulas === "none" ? "sem partículas" : skin.particulas}
                </div>
                <Button
                  size="sm"
                  variant={skin.equipada ? "ghost" : skin.desbloqueada ? "water" : "gold"}
                  className="mt-2.5 w-full"
                  disabled={skin.equipada || (!skin.desbloqueada && saldo < skin.custoConchas)}
                  loading={busy === skin.id}
                  onClick={() => comprar("skin", skin.id)}
                >
                  {skin.equipada
                    ? "Em uso"
                    : skin.desbloqueada
                      ? "Equipar"
                      : saldo < skin.custoConchas
                        ? `Faltam ${formatNumber(skin.custoConchas - saldo)}`
                        : "Desbloquear"}
                </Button>
              </li>
            ))}
            {skinsFiltradas.length === 0 && (
              <li className="panel col-span-full p-8 text-center text-sm text-ink/55">
                Nenhuma skin com esse filtro. Tenta outro nome?
              </li>
            )}
          </ul>
        </section>
      )}

      {/* ---------------------------------------------------------------- */}
      {aba === "PERSONAGEM" && (
        <section className="space-y-3">
          <div className="panel p-3">
            <p className="eyebrow">Elenco</p>
            <h2 className="font-display text-xl leading-tight text-ink">Cada avatar, um jeitinho de pescar</h2>
            <p className="text-[11px] text-ink/50">
              Todos laterais: trocam uma coisa por outra, nenhum é estritamente melhor. A skin equipada vale para
              todos.
            </p>
          </div>
          <ul className={cn("grid gap-3 sm:grid-cols-2", !compact && "xl:grid-cols-4")}>
            {characters.map((character) => (
              <li
                key={character.id}
                className={cn(
                  "tile flex flex-col p-3",
                  character.equipado && "border-water-400/40",
                )}
                style={{ ["--rarity" as string]: character.cor }}
              >
                <div
                  className="relative mb-2.5 grid h-40 place-items-center overflow-hidden rounded-xl border border-white/10"
                  style={{
                    background: `radial-gradient(circle at 50% 22%, ${character.cor}44, transparent 70%), linear-gradient(180deg, rgba(255,255,255,.05), rgba(5,4,9,.65))`,
                  }}
                >
                  <div
                    className="h-36 w-36 [&>svg]:h-full [&>svg]:w-full"
                    style={{ imageRendering: "pixelated" }}
                    dangerouslySetInnerHTML={{
                      __html: characterArt(character.id, skinId, { frame: "full" }),
                    }}
                  />
                  {character.equipado && (
                    <span className="absolute right-2 top-2">
                      <Badge tone="leaf">equipado</Badge>
                    </span>
                  )}
                  <span className="absolute bottom-1.5 left-2 text-[9px] uppercase tracking-[0.18em] text-ink/35">
                    {character.vibe}
                  </span>
                </div>
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <p className="font-display text-[15px] leading-tight text-ink">{character.nome}</p>
                    <p className="text-[10px] uppercase tracking-[0.12em] text-ink/40">{character.titulo}</p>
                  </div>
                  <span className="whitespace-nowrap font-display text-[11px] text-gold-300">
                    {character.desbloqueado ? "—" : formatNumber(character.custo)}
                  </span>
                </div>
                <p className="mt-1 line-clamp-2 min-h-[30px] text-[11px] leading-snug text-ink/55">
                  {character.descricao}
                </p>
                <div className="mt-2 rounded-lg border border-white/10 bg-white/[0.03] px-2 py-1.5">
                  <p className="text-[10px] leading-snug text-mint-300">{character.resumo}</p>
                  <p className="mt-0.5 text-[10px] leading-snug text-ink/40">{character.tradeoff}</p>
                </div>
                <Button
                  size="sm"
                  variant={character.equipado ? "ghost" : character.desbloqueado ? "water" : "gold"}
                  className="mt-2.5 w-full"
                  disabled={character.equipado || (!character.desbloqueado && saldo < character.custo)}
                  loading={busy === character.id}
                  onClick={() => comprar("character", character.id)}
                >
                  {character.equipado
                    ? "Em uso"
                    : character.desbloqueado
                      ? "Equipar"
                      : saldo < character.custo
                        ? `Faltam ${formatNumber(character.custo - saldo)}`
                        : "Desbloquear"}
                </Button>
              </li>
            ))}
          </ul>
        </section>
      )}

      {/* ---------------------------------------------------------------- */}
      {(aba === "VARA" || aba === "ISCA" || aba === "DECORACAO") && (
        <section className="space-y-3">
          <div className="panel p-3">
            <p className="eyebrow">
              {aba === "VARA" ? "Velocidade" : aba === "ISCA" ? "Buff de uma pescaria" : "Para a casinha"}
            </p>
            <h2 className="font-display text-xl leading-tight text-ink">
              {aba === "VARA" ? "Varas mais rápidas" : aba === "ISCA" ? "Iscas que ajudam a sorte" : "Decorações do deck"}
            </h2>
            <p className="text-[11px] text-ink/50">
              {aba === "VARA"
                ? "Mudam o tempo por tentativa, nunca a qualidade do loot."
                : aba === "ISCA"
                  ? "Consumidas no arremesso, com bônus temporário."
                  : "Enfeites permanentes para deixar o lago com a sua cara."}
            </p>
          </div>
          <ul className={cn("grid gap-2.5 sm:grid-cols-2", !compact && "xl:grid-cols-3")}>
            {itens.map((item) => (
              <li key={item.id} className={`tile rarity-${item.raridade} flex gap-2.5 p-3`}>
                <span className="tile-sprite h-14 w-14" data-rarity={item.raridade}>
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={item.spriteUrl ?? "/sprites/rod.svg"} alt="" className="image-pixel h-10 w-10" />
                </span>
                <div className="flex min-w-0 flex-1 flex-col">
                  <div className="flex items-start justify-between gap-2">
                    <p className="truncate font-display text-[13px] leading-tight text-ink">{item.nome}</p>
                    <span className="inline-flex items-center gap-1 whitespace-nowrap font-display text-[11px] text-gold-300">
                      <ShellIcon size={11} /> {item.preco === 0 ? "grátis" : formatNumber(item.preco)}
                    </span>
                  </div>
                  <p className="mt-0.5 line-clamp-2 text-[11px] leading-snug text-ink/55">{item.descricao}</p>
                  <div className="mt-auto flex items-center gap-1.5 pt-1.5">
                    <Badge rarity={item.raridade}>{item.raridade}</Badge>
                    <span className="text-[10px] text-ink/40">
                      {item.quantidade > 0 ? `tem ${item.quantidade}` : "não possui"}
                    </span>
                    <div className="ml-auto">
                      <Button
                        size="sm"
                        variant="gold"
                        loading={busy === item.id}
                        disabled={item.tipo === "VARA" && item.quantidade > 0}
                        onClick={() => comprar("item", item.id)}
                        icon={<CartIcon size={11} />}
                      >
                        {item.tipo === "VARA" && item.quantidade > 0 ? "Já tem" : "Comprar"}
                      </Button>
                    </div>
                  </div>
                </div>
              </li>
            ))}
            {itens.length === 0 && (
              <li className="panel col-span-full p-8 text-center text-sm text-ink/55">Nada nesta prateleira.</li>
            )}
          </ul>
        </section>
      )}

      {/* ---------------------------------------------------------------- */}
      {aba === "BIOMA" && (
        <section className="space-y-3">
          <div className="panel p-3">
            <p className="eyebrow">Cenários</p>
            <h2 className="font-display text-xl leading-tight text-ink">Troque a água do seu lago</h2>
            <p className="text-[11px] text-ink/50">
              Liberado no Chalé (casa nível 3). Cada bioma chama peixes exclusivos para a rede.
            </p>
          </div>
          <ul className="grid gap-3 sm:grid-cols-3">
            {biomas.map((biome) => (
              <li key={biome.id} className="tile flex flex-col overflow-hidden">
                <div
                  className="relative h-24"
                  style={{
                    background: `linear-gradient(180deg, ${biome.cor}66, ${biome.corAgua})`,
                  }}
                >
                  <div className="absolute inset-x-0 bottom-0 h-10 bg-[repeating-linear-gradient(90deg,rgba(255,255,255,.25)_0_12px,transparent_12px_24px)] opacity-40" />
                  <div className="absolute inset-0 bg-gradient-to-t from-[#050409] via-transparent to-transparent" />
                  {biome.atual && (
                    <span className="absolute right-2 top-2">
                      <Badge tone="leaf">pescando aqui</Badge>
                    </span>
                  )}
                </div>
                <div className="flex flex-1 flex-col p-3">
                  <p className="font-display text-[15px] text-ink">{biome.nome}</p>
                  <p className="mt-0.5 text-[11px] leading-snug text-ink/55">{biome.descricao}</p>
                  <p className="mt-1.5 text-[9px] uppercase tracking-[0.1em] text-ink/35">
                    {biome.exclusivos.join(" · ")}
                  </p>
                  <div className="mt-auto pt-2.5">
                    <Button
                      size="sm"
                      variant={biome.atual ? "ghost" : "water"}
                      className="w-full"
                      disabled={biome.atual || !biome.liberado}
                      loading={busy === biome.id}
                      onClick={() => comprar("biome", biome.id)}
                    >
                      {biome.atual
                        ? "Pescando aqui"
                        : biome.liberado
                          ? `Trocar · ${formatNumber(biome.custo)}`
                          : `Requer casa nível 3 (você: ${levelCasa})`}
                    </Button>
                  </div>
                </div>
              </li>
            ))}
          </ul>
        </section>
      )}

      <p className="rounded-xl border border-white/10 bg-white/[0.02] px-3 py-2.5 text-[11px] leading-relaxed text-ink/45">
        <strong className="text-ink/70">Nada de pay-to-win:</strong> skins e avatares são só estilo. Varas mudam
        velocidade, iscas mudam uma sessão e Pérolas nunca são vendidas — vêm de conquistas, eventos e do lago
        coletivo.
      </p>
    </div>
  );

  if (compact) return corpo;

  return (
    <div className="space-y-4">
      <header className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <p className="eyebrow">Loja do Velho Pescador</p>
          <h1 className="text-2xl leading-tight text-ink sm:text-3xl">Estilo, varas e um lago novo</h1>
          <p className="max-w-2xl text-xs leading-relaxed text-ink/55">
            Tudo pago com Conchas do jogo. A coleção tem {skins.length} skins, {characters.length} avatares e
            biomas exclusivos — nada disso acelera a pesca.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <span className="pixel-chip border-gold-400/50 bg-gold-300/15 text-gold-300">
            <ShellIcon size={13} /> {formatNumber(saldo)}
          </span>
          <span className="pixel-chip border-rune-400/40 bg-rune-300/10 text-rune-300">
            <GemIcon size={13} /> {formatNumber(perolasSaldo)}
          </span>
          <a href="/lake" className="pixel-btn pixel-btn-gold pixel-btn-sm">
            <FishIcon size={13} /> Meu lago
          </a>
        </div>
      </header>
      {corpo}
    </div>
  );
}
