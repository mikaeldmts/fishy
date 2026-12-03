"use client";

import { useCallback, useEffect, useState } from "react";
import { RARITY_COLOR } from "@/lib/items";
import type { AchievementView, Player } from "@/lib/player";

type NpcData = {
  player?: Player;
  tip?: { text: string; mood: string };
  hot?: { key: string; name: string; multiplier: number }[];
  cold?: { key: string; name: string; multiplier: number } | null;
};

export default function Fisherman({
  onClose,
  onPlayer,
  onToast,
  onPearls,
}: {
  onClose: () => void;
  onPlayer: (player: Player) => void;
  onToast: (text: string, tone?: string) => void;
  onPearls?: (board: AchievementView[]) => void;
}) {
  const [data, setData] = useState<NpcData | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  void onPearls;

  const load = useCallback(async () => {
    try {
      const response = await fetch("/api/npc");
      if (!response.ok) return;
      const next = (await response.json()) as NpcData;
      setData(next);
      if (next.player) onPlayer(next.player);
    } catch {
      setError("O Velho Pescador está dormindo. Tente de novo.");
    }
  }, [onPlayer]);

  useEffect(() => {
    void load();
  }, [load]);

  const claim = async () => {
    if (busy) return;
    setBusy(true);
    setError(null);
    try {
      const response = await fetch("/api/npc", { method: "POST" });
      const result = (await response.json()) as { player?: Player; message?: string; error?: string };
      if (!response.ok || result.error) {
        setError(result.error ?? "Ainda não.");
        return;
      }
      if (result.player) onPlayer(result.player);
      onToast(result.message ?? "+pérolas!", "pearl");
      await load();
    } finally {
      setBusy(false);
    }
  };

  const mission = data?.player?.mission ?? null;
  const ready = mission ? mission.progress >= mission.target && !mission.claimed : false;

  return (
    <div className="hb-backdrop" onClick={onClose} role="presentation">
      <div
        className="hb-modal hb-fisherman"
        role="dialog"
        aria-modal="true"
        aria-label="Velho Pescador"
        onClick={(event) => event.stopPropagation()}
      >
        <header className="hb-modal-head">
          <h2>Velho Pescador</h2>
          <button type="button" className="hb-close" onClick={onClose} aria-label="Fechar">
            ×
          </button>
        </header>

        <div className="hb-fisherman-body">
          <div className="hb-fisherman-portrait" aria-hidden>
            <svg viewBox="0 0 24 30" width="110" height="140" shapeRendering="crispEdges">
              <rect x="8" y="2" width="9" height="3" fill="#cfc8ba" />
              <rect x="7" y="5" width="11" height="7" fill="#e0b48a" />
              <rect x="7" y="7" width="11" height="3" fill="#f4f1e6" />
              <rect x="16" y="6" width="2" height="2" fill="#2b3a44" />
              <rect x="7" y="12" width="11" height="8" fill="#40606e" />
              <rect x="5" y="20" width="15" height="3" fill="#33505c" />
              <rect x="6" y="23" width="5" height="6" fill="#2c3d47" />
              <rect x="14" y="23" width="5" height="6" fill="#2c3d47" />
              <rect x="19" y="4" width="4" height="2" fill="#f2c14e" />
              <rect x="4" y="14" width="2" height="9" fill="#8a6a45" />
            </svg>
          </div>

          <div className="hb-fisherman-talk">
            <p className="hb-fisherman-line">
              {data?.tip?.text ?? "Sente-se. O lago não tem pressa e eu tenho histórias."}
            </p>

            <div className="hb-fisherman-market">
              <h4>O que o píer comenta</h4>
              <ul>
                {(data?.hot ?? []).map((entry) => (
                  <li key={entry.key}>
                    <span style={{ color: RARITY_COLOR.rare }}>▲ em alta</span>
                    <b>{entry.name}</b>
                    <i>x{entry.multiplier.toFixed(2)}</i>
                  </li>
                ))}
                {data?.cold ? (
                  <li>
                    <span style={{ color: "#ff8a7a" }}>▼ em baixa</span>
                    <b>{data.cold.name}</b>
                    <i>x{data.cold.multiplier.toFixed(2)}</i>
                  </li>
                ) : null}
              </ul>
            </div>

            {mission ? (
              <div className="hb-mission">
                <header>
                  <strong>Missão do dia · {mission.title}</strong>
                  <em>◍ {mission.pearls}</em>
                </header>
                <p>{mission.description}</p>
                <div className="hb-progress">
                  <i style={{ width: `${Math.min(100, (mission.progress / mission.target) * 100)}%` }} />
                </div>
                <footer>
                  <span>
                    {Math.min(mission.progress, mission.target)} / {mission.target}
                  </span>
                  <button
                    type="button"
                    className="hb-btn hb-btn-small hb-btn-primary"
                    disabled={!ready || busy || mission.claimed}
                    onClick={() => void claim()}
                  >
                    {mission.claimed ? "Coletada" : ready ? "Receber pérolas" : "Em andamento"}
                  </button>
                </footer>
              </div>
            ) : null}

            {error ? <p className="hb-error">{error}</p> : null}

            <p className="hb-fisherman-quote">
              “Peixe não tem dono. Só tem hora certa. Deixe a linha e volte depois.”
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
