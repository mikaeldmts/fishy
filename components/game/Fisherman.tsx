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
            <svg viewBox="0 0 40 46" width="120" height="138" shapeRendering="crispEdges">
              {/* vara, linha e boia */}
              <rect x="35.4" y="3" width="1.6" height="36" fill="#a9743f" />
              <rect x="35.4" y="3" width="0.7" height="36" fill="#c9a06a" />
              <path d="M37 4 q6 9 2 19" stroke="#e8f3f8" strokeWidth="0.9" fill="none" />
              <circle cx="38.6" cy="25.4" r="1.3" fill="#f2705f" stroke="#7d2222" strokeWidth="0.5" />

              {/* balde de iscas */}
              <path d="M1.4 39.6 h9.2 l-1.3 6.4 H2.7 Z" fill="#9fb4c2" stroke="#3d5460" strokeWidth="0.9" />
              <rect x="1.4" y="39.6" width="9.2" height="1.6" fill="#c9d9e2" />
              <path d="M3.2 39.6 q2.8 -4 5.6 0" stroke="#5b6e7d" strokeWidth="0.9" fill="none" />
              <ellipse cx="6" cy="43" rx="2.6" ry="1.1" fill="#7f95a2" opacity="0.5" />

              {/* corpo: camisa xadrez + suspensórios */}
              <rect x="6" y="30" width="28" height="16" fill="#3f6d78" />
              <g stroke="#2f5560" strokeWidth="0.9" opacity="0.85">
                <line x1="10" y1="30" x2="10" y2="46" />
                <line x1="15" y1="30" x2="15" y2="46" />
                <line x1="20" y1="30" x2="20" y2="46" />
                <line x1="25" y1="30" x2="25" y2="46" />
                <line x1="30" y1="30" x2="30" y2="46" />
                <line x1="6" y1="34.4" x2="34" y2="34.4" />
                <line x1="6" y1="39" x2="34" y2="39" />
                <line x1="6" y1="43.4" x2="34" y2="43.4" />
              </g>
              <rect x="13" y="30" width="14" height="16" fill="#33505c" />
              <rect x="13" y="30" width="14" height="2" fill="#3c5d6a" />
              <rect x="12.4" y="26" width="3" height="7" fill="#33505c" />
              <rect x="24.6" y="26" width="3" height="7" fill="#33505c" />
              <circle cx="13.9" cy="38" r="1.2" fill="#ffcf5c" stroke="#8a5c00" strokeWidth="0.5" />
              <circle cx="26.1" cy="38" r="1.2" fill="#ffcf5c" stroke="#8a5c00" strokeWidth="0.5" />
              <rect x="2" y="31" width="5" height="12" fill="#3f6d78" stroke="#2f5560" strokeWidth="0.6" />
              <rect x="33" y="31" width="5" height="12" fill="#3f6d78" stroke="#2f5560" strokeWidth="0.6" />
              <rect x="2" y="42" width="5" height="3.4" fill="#e6bd93" />
              <rect x="33" y="42" width="5" height="3.4" fill="#e6bd93" />

              {/* pescoço e cabeça */}
              <rect x="16" y="24" width="8" height="6" fill="#d9a67c" />
              <rect x="6" y="15" width="3" height="6" fill="#d9a67c" />
              <rect x="31" y="15" width="3" height="6" fill="#d9a67c" />
              <rect x="9" y="11" width="22" height="14" fill="#e6bd93" />
              <rect x="9" y="21" width="22" height="4" fill="#dfb289" />
              <rect x="11" y="14" width="7" height="2" fill="#d8d2c4" />
              <rect x="22" y="14" width="7" height="2" fill="#d8d2c4" />
              <rect x="13" y="17" width="4" height="3.2" fill="#2b3a44" />
              <rect x="23" y="17" width="4" height="3.2" fill="#2b3a44" />
              <rect x="13.4" y="17.4" width="1.2" height="1.2" fill="#eaf4ff" />
              <rect x="23.4" y="17.4" width="1.2" height="1.2" fill="#eaf4ff" />
              <path d="M12 16 h5" stroke="#b9855f" strokeWidth="0.6" />
              <path d="M23 16 h5" stroke="#b9855f" strokeWidth="0.6" />
              <rect x="18" y="18" width="4" height="6" fill="#d9a67c" />
              <rect x="18.6" y="22.6" width="2.8" height="1.2" fill="#b9855f" />

              {/* barba, bigode e sobrancelhas grossas */}
              <path d="M8 22 h24 v8 q-12 8.4 -24 0 Z" fill="#efeee6" />
              <path d="M8 22 h24 v2 q-12 3 -24 0 Z" fill="#fbfaf4" />
              <g stroke="#dcdad0" strokeWidth="0.7" opacity="0.9">
                <path d="M12 26 q1 5 2 7" fill="none" />
                <path d="M20 27 q0 5 0 7" fill="none" />
                <path d="M28 26 q-1 5 -2 7" fill="none" />
              </g>
              <rect x="12" y="21" width="16" height="3" fill="#fbfaf4" />
              <rect x="12" y="23.4" width="16" height="0.9" fill="#dcdad0" />

              {/* chapéu de palha */}
              <rect x="3" y="8" width="34" height="3.4" fill="#e8c27a" stroke="#5b3f1c" strokeWidth="1" />
              <rect x="3" y="10.2" width="34" height="1.2" fill="#c9a05c" />
              <rect x="11" y="1" width="18" height="7.4" fill="#d9b268" stroke="#5b3f1c" strokeWidth="1" />
              <rect x="11" y="1" width="18" height="1.6" fill="#e8c27a" />
              <rect x="11" y="5.8" width="18" height="2.2" fill="#8a4a2b" />
              <rect x="27.6" y="6" width="1.4" height="1.8" fill="#ffcf5c" />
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
