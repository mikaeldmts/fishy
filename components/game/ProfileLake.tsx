"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { ghostTile, project } from "@/lib/room";
import type { RoomActor } from "./IsoRoom";
import IsoRoom from "./IsoRoom";

/**
 * O lago do amigo visitado. Mesmo offline, o avatar aparece como fantasminha
 * pescando na margem — é o mesmo motor isométrico do jogo.
 */
export default function ProfileLake({
  host,
  isMe,
}: {
  host: { id: number; name: string; figure: string; biome: string; lakeLevel: number; houseLevel: number; afk: boolean };
  isMe: boolean;
}) {
  const [time, setTime] = useState(0);
  const [likes, setLikes] = useState(0);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<string | null>(null);

  useEffect(() => {
    const interval = setInterval(() => setTime((value) => value + 120), 120);
    return () => clearInterval(interval);
  }, []);

  useEffect(() => {
    if (!isMe) {
      void fetch("/api/social", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ action: "visit", username: host.name }),
      }).catch(() => {});
    }
  }, [host.name, isMe]);

  const act = useCallback(
    async (action: "like" | "gift") => {
      if (busy) return;
      setBusy(true);
      setMessage(null);
      try {
        const response = await fetch("/api/social", {
          method: "POST",
          headers: { "content-type": "application/json" },
          body: JSON.stringify({ action, username: host.name }),
        });
        const result = (await response.json()) as { likes?: number; error?: string };
        if (!response.ok || result.error) {
          setMessage(result.error ?? "Não foi possível agora.");
          return;
        }
        if (typeof result.likes === "number") setLikes(result.likes);
        setMessage(action === "like" ? "Like enviado 💜" : "Presente entregue: +40 conchas 🐚");
      } finally {
        setBusy(false);
      }
    },
    [busy, host.name],
  );

  const actors = useMemo<RoomActor[]>(() => {
    const tile = ghostTile(host.id);
    const point = project(tile.x, tile.y);
    return [
      {
        id: `host-${host.id}`,
        name: host.name,
        figure: host.figure,
        tile,
        sx: point.sx,
        sy: point.sy,
        depth: tile.x + tile.y + 0.05,
        dir: 4,
        action: "crr",
        afk: true,
        isMe: false,
        ghost: !host.afk,
        bubbles: [{ key: "b1", text: host.afk ? "zZ… pescando" : "volto já, a linha está na água" }],
      },
    ];
  }, [host]);

  return (
    <div className="hb-profile-lake">
      <IsoRoom
        actors={actors}
        time={time}
        biome={host.biome}
        lakeLevel={host.lakeLevel}
        houseLevel={host.houseLevel}
        showFloor
      />
      {!isMe ? (
        <div className="hb-profile-actions">
          <button type="button" className="hb-btn hb-btn-primary" disabled={busy} onClick={() => void act("like")}>
            💜 Deixar like
          </button>
          <button type="button" className="hb-btn" disabled={busy} onClick={() => void act("gift")}>
            🎁 Presente (🐚 40)
          </button>
          {likes > 0 ? <span className="hb-muted">{likes} likes neste lago</span> : null}
          {message ? <span className="hb-muted">{message}</span> : null}
        </div>
      ) : (
        <p className="hb-muted hb-profile-own">Este é o seu lago. Compartilhe o link para receber visitas.</p>
      )}
    </div>
  );
}
