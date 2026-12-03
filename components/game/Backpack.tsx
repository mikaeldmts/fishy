"use client";

import { useMemo, useState } from "react";
import { itemFor, RARITY_COLOR, RARITY_LABEL, type Rarity } from "@/lib/items";
import ItemIcon from "./ItemIcon";

export type BackpackFish = {
  id: number | string;
  itemKey: string;
  fishName: string;
  size: number;
  color: string;
  rarity: string;
  value: number;
  caughtAt: string;
  source: string;
};

type FilterId = "all" | "fish" | Rarity;

const FILTERS: { id: FilterId; label: string }[] = [
  { id: "all", label: "Tudo" },
  { id: "fish", label: "Peixes" },
  { id: "rare", label: "Raros" },
  { id: "treasure", label: "Tesouros" },
  { id: "legendary", label: "Lendários" },
];

export default function Backpack({
  fish,
  caught,
  pearls,
  onClose,
  onOpenMarket,
}: {
  fish: BackpackFish[];
  caught: number;
  pearls: number;
  onClose: () => void;
  onOpenMarket: () => void;
}) {
  const [filter, setFilter] = useState<FilterId>("all");

  const species = useMemo(() => new Set(fish.map((entry) => entry.itemKey)).size, [fish]);
  const visible = useMemo(() => {
    if (filter === "all") return fish;
    if (filter === "fish") return fish.filter((entry) => itemFor(entry.itemKey).kind === "fish");
    return fish.filter((entry) => entry.rarity === filter);
  }, [filter, fish]);

  return (
    <div className="hb-backdrop" onClick={onClose} role="presentation">
      <div
        className="hb-modal hb-backpack"
        role="dialog"
        aria-modal="true"
        aria-label="Coleção de pesca"
        onClick={(event) => event.stopPropagation()}
      >
        <header className="hb-modal-head">
          <h2>Sua coleção</h2>
          <button type="button" className="hb-close" onClick={onClose} aria-label="Fechar">
            ×
          </button>
        </header>

        <div className="hb-stats">
          <div className="hb-stat">
            <span>Espécies</span>
            <strong>📖 {species}</strong>
          </div>
          <div className="hb-stat">
            <span>Pescados</span>
            <strong>🐟 {caught}</strong>
          </div>
          <div className="hb-stat">
            <span>No balde</span>
            <strong>{fish.length}</strong>
          </div>
          <div className="hb-stat">
            <span>Pérolas</span>
            <strong>◍ {pearls}</strong>
          </div>
        </div>

        <div className="hb-tabs hb-backpack-tabs">
          {FILTERS.map((entry) => (
            <button
              key={entry.id}
              type="button"
              className={filter === entry.id ? "hb-tab is-on" : "hb-tab"}
              onClick={() => setFilter(entry.id)}
            >
              {entry.label}
            </button>
          ))}
        </div>

        {visible.length === 0 ? (
          <p className="hb-empty">
            Nada aqui ainda. Clique na água do lago, espere o bote e puxe a linha — ou ligue o AFK e vá viver.
          </p>
        ) : (
          <ul className="hb-fish-list">
            {visible.map((entry) => {
              const item = itemFor(entry.itemKey);
              return (
                <li key={entry.id} className="hb-fish">
                  <span className="hb-fish-art">
                    <ItemIcon shape={item.shape} palette={item.palette} size={34} />
                  </span>
                  <span className="hb-fish-name">
                    <b>{item.name}</b>
                    <em style={{ color: RARITY_COLOR[item.rarity] }}>{RARITY_LABEL[item.rarity]}</em>
                  </span>
                  <span className="hb-fish-size">{entry.size > 0 ? `${entry.size} cm` : "—"}</span>
                  <span className="hb-fish-date">{entry.source === "afk" ? "AFK" : "manual"}</span>
                  <span className="hb-fish-price">🐚 {entry.value}</span>
                </li>
              );
            })}
          </ul>
        )}

        <footer className="hb-modal-foot">
          <span className="hb-muted">Tudo salvo no banco Neon.</span>
          <div className="hb-foot-actions">
            <button type="button" className="hb-btn" onClick={onClose}>
              Fechar
            </button>
            <button type="button" className="hb-btn hb-btn-primary" onClick={onOpenMarket}>
              Vender no mercado
            </button>
          </div>
        </footer>
      </div>
    </div>
  );
}
