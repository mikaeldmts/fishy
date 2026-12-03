"use client";

import { itemFor, RARITY_COLOR, RARITY_LABEL } from "@/lib/items";
import type { AfkDigest } from "@/lib/player";
import ItemIcon from "./ItemIcon";

export default function AfkDigestModal({
  digest,
  onCollect,
  onClose,
}: {
  digest: AfkDigest;
  onCollect: () => void;
  onClose: () => void;
}) {
  const since = digest.since ? new Date(digest.since) : null;
  const hours = since ? Math.max(0, (Date.now() - since.getTime()) / 3_600_000) : 0;
  const away = hours >= 24 ? `${Math.floor(hours / 24)} dia(s)` : hours >= 1 ? `${Math.round(hours)} hora(s)` : "pouco tempo";

  return (
    <div className="hb-backdrop" onClick={onClose} role="presentation">
      <div
        className="hb-modal hb-digest"
        role="dialog"
        aria-modal="true"
        aria-label="Enquanto você esteve fora"
        onClick={(event) => event.stopPropagation()}
      >
        <header className="hb-modal-head">
          <h2>Enquanto você esteve fora</h2>
          <button type="button" className="hb-close" onClick={onClose} aria-label="Fechar">
            ×
          </button>
        </header>

        <div className="hb-digest-body">
          <p className="hb-digest-lead">
            Sua linha ficou <b>{away}</b> na água e trouxe <b>{digest.catches} peixes</b>.
          </p>

          <div className="hb-digest-stats">
            <div>
              <span>Peixes</span>
              <strong>🐟 {digest.catches}</strong>
            </div>
            <div>
              <span>Conchas</span>
              <strong>🐚 {digest.coins}</strong>
            </div>
            <div>
              <span>Raros</span>
              <strong>✦ {digest.rare}</strong>
            </div>
            <div>
              <span>Tesouros</span>
              <strong>🗝️ {digest.treasure}</strong>
            </div>
          </div>

          {digest.best ? (
            <p className="hb-digest-best">
              Maior captura: <b>{digest.best.name}</b> de {digest.best.size} cm
              {digest.legendary > 0 ? ` · ${digest.legendary} lendário(s)!` : ""}
            </p>
          ) : null}

          {digest.top?.length ? (
            <ul className="hb-digest-list">
              {digest.top.map((entry) => {
                const item = itemFor(entry.itemKey);
                return (
                  <li key={`${entry.itemKey}-${entry.size}-${entry.value}`}>
                    <ItemIcon shape={item.shape} palette={item.palette} size={30} />
                    <span>
                      <b>{entry.name}</b>
                      <em style={{ color: RARITY_COLOR[item.rarity] }}>{RARITY_LABEL[item.rarity]}</em>
                    </span>
                    <i>🐚 {entry.value}</i>
                  </li>
                );
              })}
            </ul>
          ) : null}

          <p className="hb-muted hb-digest-note">
            Tudo já está no seu saldo e na coleção. Coletar apenas fecha o resumo.
          </p>
        </div>

        <footer className="hb-modal-foot">
          <span className="hb-muted">Pesca offline calculada pelo servidor.</span>
          <div className="hb-foot-actions">
            <button type="button" className="hb-btn" onClick={onClose}>
              Depois
            </button>
            <button type="button" className="hb-btn hb-btn-primary" onClick={onCollect}>
              Coletar tudo
            </button>
          </div>
        </footer>
      </div>
    </div>
  );
}
