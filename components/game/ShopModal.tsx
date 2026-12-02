"use client";

import { useCallback, useEffect, useState } from "react";
import { Modal } from "@/components/ui/Modal";
import { Button } from "@/components/ui/Button";
import { Badge } from "@/components/ui/Badge";
import { Avatar } from "./Avatar";
import { formatNumber } from "@/lib/utils";
import { CartIcon, GemIcon, ShellIcon } from "@/components/ui/icons";

interface ShopItem {
  id: string;
  nome: string;
  descricao: string;
  tipo: string;
  raridade: string;
  preco: number;
  spriteUrl: string | null;
  quantidade: number;
}

interface ShopCharacter {
  id: string;
  nome: string;
  resumo: string;
  tradeoff: string;
  custo: number;
  desbloqueado: boolean;
  equipado: boolean;
}

interface ShopSkin {
  id: string;
  nome: string;
  descricao: string;
  custoConchas: number;
  desbloqueada: boolean;
  equipada: boolean;
  particulas: string;
}

interface ShopBiome {
  id: string;
  nome: string;
  descricao: string;
  custo: number;
  atual: boolean;
  liberado: boolean;
}

interface ShopData {
  conchas: number;
  perolas: number;
  items: ShopItem[];
  characters: ShopCharacter[];
  skins: ShopSkin[];
  biomas: ShopBiome[];
}

const abas = [
  { id: "VARA", label: "Varas" },
  { id: "ISCA", label: "Iscas" },
  { id: "SKIN", label: "Skins" },
  { id: "DECORACAO", label: "Decorações" },
  { id: "PERSONAGEM", label: "Personagens" },
  { id: "BIOMA", label: "Biomas" },
];

export function ShopModal({
  open,
  onClose,
  onChanged,
}: {
  open: boolean;
  onClose: () => void;
  onChanged?: () => void;
}) {
  const [data, setData] = useState<ShopData | null>(null);
  const [aba, setAba] = useState("VARA");
  const [loading, setLoading] = useState(false);
  const [busy, setBusy] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const response = await fetch("/api/shop", { cache: "no-store" });
      const json = await response.json();
      if (json.ok) setData(json);
    } catch {
      setToast("Não foi possível abrir a loja.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (open) void load();
  }, [open, load]);

  const comprar = async (type: "item" | "character" | "skin" | "biome", id: string) => {
    setBusy(id);
    try {
      const response = await fetch("/api/shop/buy", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ type, id }),
      });
      const json = await response.json();
      setToast(json.ok ? json.mensagem : json.error ?? "Falha na compra.");
      if (json.ok) {
        await load();
        onChanged?.();
      }
    } catch {
      setToast("Falha de conexão.");
    } finally {
      setBusy(null);
    }
  };

  const itens = data?.items.filter((item) => item.tipo === aba) ?? [];

  return (
    <Modal open={open} onClose={onClose} title="Loja do Velho Pescador" eyebrow="Acesso rápido" size="lg">
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
        <div className="no-scrollbar -mx-1 flex gap-1.5 overflow-x-auto px-1">
          {abas.map((item) => (
            <button
              key={item.id}
              onClick={() => setAba(item.id)}
              className={`pixel-btn pixel-btn-sm shrink-0 ${aba === item.id ? "pixel-btn-water" : "pixel-btn-ghost"}`}
            >
              {item.label}
            </button>
          ))}
        </div>
        <div className="flex items-center gap-2">
          <span className="pixel-chip">
            <ShellIcon size={12} /> {formatNumber(data?.conchas ?? 0)}
          </span>
          <span className="pixel-chip border-rune-500/50 bg-rune-300/25">
            <GemIcon size={12} /> {formatNumber(data?.perolas ?? 0)}
          </span>
        </div>
      </div>

      {toast && (
        <p role="status" className="mb-3 rounded-md border-2 border-water-600/40 bg-water-100/70 px-3 py-2 text-sm text-ink/80">
          {toast}
        </p>
      )}

      {loading && !data ? (
        <p className="py-10 text-center text-sm text-ink/60">Abrindo a loja…</p>
      ) : aba === "PERSONAGEM" ? (
        <ul className="grid gap-2.5 sm:grid-cols-2">
          {data?.characters.map((character) => (
            <li key={character.id} className="tile flex gap-2.5 p-2.5">
              <Avatar characterId={character.id} size={42} />
              <div className="min-w-0 flex-1">
                <div className="flex items-start justify-between gap-2">
                  <p className="truncate font-display text-[13px] text-ink">{character.nome}</p>
                  <Badge tone={character.equipado ? "leaf" : "gold"}>
                    {character.equipado
                      ? "equipado"
                      : character.desbloqueado
                        ? "liberado"
                        : `${formatNumber(character.custo)}`}
                  </Badge>
                </div>
                <p className="mt-0.5 text-[11px] leading-snug text-ink/65">{character.resumo}</p>
                <p className="text-[10px] leading-snug text-ink/45">{character.tradeoff}</p>
                <Button
                  size="sm"
                  variant={character.equipado ? "ghost" : "gold"}
                  className="mt-1.5"
                  disabled={character.equipado}
                  loading={busy === character.id}
                  onClick={() => comprar("character", character.id)}
                >
                  {character.equipado ? "Em uso" : character.desbloqueado ? "Equipar" : "Desbloquear"}
                </Button>
              </div>
            </li>
          ))}
        </ul>
      ) : aba === "BIOMA" ? (
        <ul className="grid gap-2.5 sm:grid-cols-2">
          {data?.biomas.map((biome) => (
            <li key={biome.id} className="tile p-2.5">
              <div className="flex flex-wrap items-start justify-between gap-2">
                <div>
                  <p className="font-display text-[13px] text-ink">{biome.nome}</p>
                  <p className="text-[11px] leading-snug text-ink/65">{biome.descricao}</p>
                </div>
                <Badge tone={biome.atual ? "leaf" : "water"}>
                  {biome.atual ? "atual" : `${formatNumber(biome.custo)}`}
                </Badge>
              </div>
              <Button
                size="sm"
                variant={biome.atual ? "ghost" : "water"}
                className="mt-1.5"
                disabled={biome.atual || !biome.liberado}
                loading={busy === biome.id}
                onClick={() => comprar("biome", biome.id)}
              >
                {biome.atual ? "Pescando aqui" : biome.liberado ? "Trocar bioma" : "Requer Chalé (nível 3)"}
              </Button>
            </li>
          ))}
        </ul>
      ) : aba === "SKIN" ? (
        <ul className="grid gap-2.5 sm:grid-cols-2">
          {data?.skins.map((skin) => (
            <li key={skin.id} className="tile p-2.5">
              <div className="flex items-start justify-between gap-2">
                <p className="font-display text-[13px] text-ink">{skin.nome}</p>
                <Badge tone={skin.equipada ? "leaf" : "neutral"}>
                  {skin.equipada ? "equipada" : skin.desbloqueada ? "liberada" : `${formatNumber(skin.custoConchas)}`}
                </Badge>
              </div>
              <p className="mt-1 text-[11px] leading-snug text-ink/65">{skin.descricao}</p>
              <p className="mt-1 text-[9px] uppercase tracking-[0.14em] text-ink/35">
                partículas: {skin.particulas} · sem bônus de pesca
              </p>
              <Button
                size="sm"
                variant={skin.equipada ? "ghost" : "gold"}
                className="mt-1.5"
                disabled={skin.equipada}
                loading={busy === skin.id}
                onClick={() => comprar("skin", skin.id)}
              >
                {skin.equipada ? "Em uso" : skin.desbloqueada ? "Equipar" : "Comprar"}
              </Button>
            </li>
          ))}
        </ul>
      ) : (
        <ul className="grid gap-2.5 sm:grid-cols-2">
          {itens.length === 0 && (
            <li className="py-6 text-center text-sm text-ink/60">Nada nesta prateleira.</li>
          )}
          {itens.map((item) => (
            <li key={item.id} className={`tile rarity-${item.raridade} flex gap-2.5 p-2.5`}>
              <span className="tile-sprite h-12 w-12" data-rarity={item.raridade}>
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={item.spriteUrl ?? "/sprites/rod.svg"} alt="" className="image-pixel h-9 w-9" />
              </span>
              <div className="min-w-0 flex-1">
                <div className="flex items-start justify-between gap-2">
                  <p className="truncate font-display text-[13px] leading-tight text-ink">{item.nome}</p>
                  <span className="inline-flex items-center gap-1 whitespace-nowrap font-display text-[11px] text-gold-600">
                    <ShellIcon size={11} /> {item.preco === 0 ? "grátis" : formatNumber(item.preco)}
                  </span>
                </div>
                <p className="mt-0.5 line-clamp-2 text-[11px] leading-snug text-ink/60">{item.descricao}</p>
                <div className="mt-1.5 flex items-center gap-1.5">
                  <Badge rarity={item.raridade}>{item.raridade}</Badge>
                  {item.quantidade > 0 && (
                    <span className="text-[10px] text-ink/45">tem {item.quantidade}</span>
                  )}
                  <Button
                    size="sm"
                    variant="gold"
                    className="ml-auto"
                    loading={busy === item.id}
                    onClick={() => comprar("item", item.id)}
                    icon={<CartIcon size={11} />}
                  >
                    {item.tipo === "VARA" && item.quantidade > 0 ? "Já tem" : "Comprar"}
                  </Button>
                </div>
              </div>
            </li>
          ))}
        </ul>
      )}

      <p className="mt-4 text-[11px] leading-relaxed text-ink/45">
        Varas mudam a velocidade da pesca, nunca a sorte. Skins são puramente estéticas. Pérolas não são
        vendidas — vêm de conquistas, eventos e do lago coletivo.
      </p>
    </Modal>
  );
}
