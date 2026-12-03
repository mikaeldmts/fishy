"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import {
  BAITS,
  BIOMES,
  RARITY_COLOR,
  RARITY_LABEL,
  RODS,
  baitOf,
  biomeOf,
  itemFor,
  rodOf,
  type Rarity,
} from "@/lib/items";
import { LAKE_UPGRADES, lakeUpgrade } from "@/lib/progress";
import type { Player } from "@/lib/player";
import ItemIcon from "./ItemIcon";

type MarketItem = {
  id: number;
  itemKey: string;
  name: string;
  shape: ReturnType<typeof itemFor>["shape"];
  palette: [string, string, string, string];
  rarity: Rarity;
  size: number;
  multiplier: number;
  sellPrice: number;
  caughtAt: string;
};

type MarketData = { inventory: MarketItem[]; market: Record<string, { multiplier: number }> };

const TABS = [
  { id: "market", label: "Mercado" },
  { id: "gear", label: "Equipamento" },
  { id: "lake", label: "Lago" },
] as const;

type TabId = (typeof TABS)[number]["id"];

export default function Shop({
  player,
  onClose,
  onPlayer,
  onSalvage,
  onToast,
}: {
  player: Player;
  onClose: () => void;
  onPlayer: (player: Player) => void;
  onSalvage?: (count: number) => void;
  onToast: (text: string, tone?: string) => void;
}) {
  const [tab, setTab] = useState<TabId>("market");
  const [data, setData] = useState<MarketData | null>(null);
  const [selected, setSelected] = useState<Set<number>>(new Set());
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    try {
      const response = await fetch("/api/market");
      if (!response.ok) return;
      setData((await response.json()) as MarketData);
    } catch {
      setError("Não consegui falar com o mercado.");
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  const inventory = data?.inventory ?? [];
  const selectedTotal = useMemo(
    () =>
      inventory
        .filter((entry) => selected.has(entry.id))
        .reduce((sum, entry) => sum + entry.sellPrice, 0),
    [inventory, selected],
  );

  const toggle = (id: number) => {
    setSelected((current) => {
      const next = new Set(current);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  const sell = async (all: boolean) => {
    if (busy) return;
    setBusy(true);
    setError(null);
    try {
      const response = await fetch("/api/market", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify(all ? { all: true } : { ids: [...selected] }),
      });
      const result = (await response.json()) as {
        sold?: number;
        total?: number;
        player?: Player;
        error?: string;
      };
      if (!response.ok || result.error) {
        setError(result.error ?? "Não foi possível vender.");
        return;
      }
      if (result.player) onPlayer(result.player);
      onSalvage?.(result.sold ?? 0);
      onToast(`+🐚 ${result.total ?? 0} · ${result.sold} item(ns) vendido(s)`, "coin");
      setSelected(new Set());
      await load();
    } finally {
      setBusy(false);
    }
  };

  const buy = async (kind: string, key: string) => {
    if (busy) return;
    setBusy(true);
    setError(null);
    try {
      const response = await fetch("/api/shop", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ kind, key }),
      });
      const result = (await response.json()) as { player?: Player; message?: string; error?: string };
      if (!response.ok || result.error) {
        setError(result.error ?? "Compra recusada.");
        return;
      }
      if (result.player) onPlayer(result.player);
      onToast(result.message ?? "Compra concluída!", "coin");
    } finally {
      setBusy(false);
    }
  };

  const nextUpgrade = LAKE_UPGRADES.find((upgrade) => upgrade.level === player.lakeLevel + 1);

  return (
    <div className="hb-backdrop" onClick={onClose} role="presentation">
      <div
        className="hb-modal hb-shop"
        role="dialog"
        aria-modal="true"
        aria-label="Mercado do lago"
        onClick={(event) => event.stopPropagation()}
      >
        <header className="hb-modal-head">
          <h2>Mercado do píer</h2>
          <div className="hb-shop-wallet">
            <span>🐚 {player.coins}</span>
            <span>◍ {player.pearls}</span>
          </div>
          <button type="button" className="hb-close" onClick={onClose} aria-label="Fechar">
            ×
          </button>
        </header>

        <div className="hb-tabs hb-shop-tabs">
          {TABS.map((entry) => (
            <button
              key={entry.id}
              type="button"
              className={tab === entry.id ? "hb-tab is-on" : "hb-tab"}
              onClick={() => setTab(entry.id)}
            >
              {entry.label}
            </button>
          ))}
        </div>

        {error ? <p className="hb-error hb-shop-error">{error}</p> : null}

        {tab === "market" ? (
          <div className="hb-shop-body">
            {inventory.length === 0 ? (
              <p className="hb-empty">
                Nada no balde ainda. Pesque um pouco (ou ligue o AFK) e volte para vender.
              </p>
            ) : (
              <>
                <div className="hb-market-head">
                  <span>Oferta e demanda mudam o preço em tempo real.</span>
                  <button
                    type="button"
                    className="hb-btn hb-btn-small"
                    onClick={() => setSelected(new Set(inventory.map((entry) => entry.id)))}
                  >
                    Selecionar tudo
                  </button>
                </div>
                <ul className="hb-market-list">
                  {inventory.map((entry) => (
                    <li
                      key={entry.id}
                      className={selected.has(entry.id) ? "hb-market-row is-on" : "hb-market-row"}
                      onClick={() => toggle(entry.id)}
                    >
                      <span className="hb-market-check" aria-hidden>
                        {selected.has(entry.id) ? "✓" : ""}
                      </span>
                      <span className="hb-market-art">
                        <ItemIcon shape={entry.shape} palette={entry.palette} size={34} />
                      </span>
                      <span className="hb-market-name">
                        <b>{entry.name}</b>
                        <em style={{ color: RARITY_COLOR[entry.rarity] }}>
                          {RARITY_LABEL[entry.rarity]}
                          {entry.size > 0 ? ` · ${entry.size} cm` : ""}
                        </em>
                      </span>
                      <span className="hb-market-trend">
                        <i className={entry.multiplier >= 1 ? "is-up" : "is-down"}>
                          {entry.multiplier >= 1 ? "▲" : "▼"} x{entry.multiplier.toFixed(2)}
                        </i>
                      </span>
                      <span className="hb-market-price">🐚 {entry.sellPrice}</span>
                    </li>
                  ))}
                </ul>
              </>
            )}

            <footer className="hb-modal-foot">
              <span className="hb-muted">
                {selected.size} selecionado(s) · 🐚 {selectedTotal}
              </span>
              <div className="hb-foot-actions">
                <button
                  type="button"
                  className="hb-btn"
                  disabled={busy || selected.size === 0}
                  onClick={() => void sell(false)}
                >
                  Vender selecionados
                </button>
                <button
                  type="button"
                  className="hb-btn hb-btn-primary"
                  disabled={busy || inventory.length === 0}
                  onClick={() => void sell(true)}
                >
                  Vender tudo
                </button>
              </div>
            </footer>
          </div>
        ) : null}

        {tab === "gear" ? (
          <div className="hb-shop-body">
            <h4 className="hb-panel-title">Varas</h4>
            <ul className="hb-gear-list">
              {RODS.map((entry) => {
                const active = player.rod === entry.id;
                const owned = active || player.owned.includes(entry.id) || (entry.price === 0 && !entry.pearls);
                return (
                  <li key={entry.id} className={active ? "hb-gear is-on" : "hb-gear"}>
                    <div>
                      <b>{entry.name}</b>
                      <p>{entry.description}</p>
                      <small>{entry.interval / 1000}s por fisgada · XP x{entry.xp}</small>
                    </div>
                    <button
                      type="button"
                      className={active ? "hb-btn hb-btn-small" : "hb-btn hb-btn-small hb-btn-primary"}
                      disabled={busy || active}
                      onClick={() => void buy(owned && !active ? "equip" : "rod", entry.id)}
                    >
                      {active
                        ? "Equipada"
                        : owned
                          ? "Equipar"
                          : `${entry.pearls ? `◍ ${entry.pearls}` : `🐚 ${entry.price}`}`}
                    </button>
                  </li>
                );
              })}
            </ul>

            <h4 className="hb-panel-title">Iscas</h4>
            <ul className="hb-gear-list">
              {BAITS.map((entry) => {
                const active = player.bait === entry.id;
                return (
                  <li key={entry.id} className={active ? "hb-gear is-on" : "hb-gear"}>
                    <div>
                      <b>{entry.name}</b>
                      <p>{entry.description}</p>
                    </div>
                    <button
                      type="button"
                      className={active ? "hb-btn hb-btn-small" : "hb-btn hb-btn-small hb-btn-primary"}
                      disabled={busy || active || entry.id === "none"}
                      onClick={() => void buy("bait", entry.id)}
                    >
                      {active ? "Equipada" : entry.id === "none" ? "Grátis" : `${entry.pearls ? `◍ ${entry.pearls}` : `🐚 ${entry.price}`}`}
                    </button>
                  </li>
                );
              })}
            </ul>
            <p className="hb-muted hb-gear-note">
              Vara e isca equipadas: <b>{rodOf(player.rod).name}</b> + <b>{baitOf(player.bait).name}</b>
            </p>
          </div>
        ) : null}

        {tab === "lake" ? (
          <div className="hb-shop-body">
            <div className="hb-upgrade-card">
              <div>
                <h4>{lakeUpgrade(player.lakeLevel).name}</h4>
                <p>{lakeUpgrade(player.lakeLevel).description}</p>
                <small>
                  Bônus atual: {lakeUpgrade(player.lakeLevel).bonus} · {lakeUpgrade(player.lakeLevel).lines} linha(s)
                </small>
              </div>
              {nextUpgrade ? (
                <button
                  type="button"
                  className="hb-btn hb-btn-primary"
                  disabled={busy}
                  onClick={() => void buy("lake", String(nextUpgrade.level))}
                >
                  {nextUpgrade.name} · {nextUpgrade.pearls ? `◍ ${nextUpgrade.pearls}` : `🐚 ${nextUpgrade.price}`}
                </button>
              ) : (
                <span className="hb-badge">Santuário Lendário</span>
              )}
            </div>

            <h4 className="hb-panel-title">Biomas</h4>
            <ul className="hb-biome-list">
              {BIOMES.map((entry) => {
                const active = player.biome === entry.id;
                const locked = player.lakeLevel < entry.lakeLevel;
                return (
                  <li key={entry.id} className={active ? "hb-biome is-on" : "hb-biome"}>
                    <span
                      className="hb-biome-swatch"
                      style={{ background: `linear-gradient(135deg, ${entry.water[0]}, ${entry.ground[0]})` }}
                      aria-hidden
                    />
                    <div>
                      <b>{entry.name}</b>
                      <p>{entry.description}</p>
                      <small>
                        {locked ? `Requer lago nível ${entry.lakeLevel}` : `Bônus de espécies exclusivas`}
                      </small>
                    </div>
                    <button
                      type="button"
                      className={active ? "hb-btn hb-btn-small" : "hb-btn hb-btn-small hb-btn-primary"}
                      disabled={busy || active || locked}
                      onClick={() => void buy("biome", entry.id)}
                    >
                      {active ? "Ativo" : entry.id === "forest" ? "Lar" : `${entry.pearls ? `◍ ${entry.pearls}` : `🐚 ${entry.price}`}`}
                    </button>
                  </li>
                );
              })}
            </ul>
            <p className="hb-muted hb-gear-note">
              Bioma atual: <b>{biomeOf(player.biome).name}</b>. Nada aqui dá vantagem por dinheiro real — só tempo de
              jogo.
            </p>
          </div>
        ) : null}
      </div>
    </div>
  );
}
