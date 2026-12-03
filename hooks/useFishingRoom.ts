"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import {
  get,
  limitToLast,
  onDisconnect,
  onValue,
  push,
  query,
  ref,
  remove,
  set,
  update,
} from "firebase/database";
import { rtdb } from "@/lib/firebase";
import { directionBetween, type PlayerAction } from "@/lib/room";

export const ROOM_ID = "lake";

/** Quantas mensagens ficam guardadas no banco da sala. */
const MAX_CHAT_MESSAGES = 80;

export type RoomPlayer = {
  id: string;
  name: string;
  x: number;
  y: number;
  dir: number;
  action: PlayerAction;
  figure: string;
};

export type ChatMessage = {
  id: string;
  playerId: string;
  name: string;
  text: string;
  timestamp: number;
};

export type RoomStatus = "offline" | "connecting" | "online";

type EnterOptions = {
  roomId?: string;
  playerId: string;
  name: string;
  figure: string;
  x: number;
  y: number;
  dir?: number;
};

const ACTIONS: PlayerAction[] = ["idle", "walk", "fish", "sit", "afk"];

const clamp = (value: number, min: number, max: number) => Math.min(max, Math.max(min, value));

export function normalizeAction(value: unknown): PlayerAction {
  return ACTIONS.includes(value as PlayerAction) ? (value as PlayerAction) : "idle";
}

function sanitizeName(value: string): string {
  return value.replace(/[\u0000-\u001f\u007f]/g, " ").trim().slice(0, 24) || "anônimo";
}

function sanitizeText(value: string): string {
  return value.replace(/[\u0000-\u001f\u007f]/g, " ").trim().slice(0, 140);
}

type RawPlayer = {
  name?: unknown;
  x?: unknown;
  y?: unknown;
  dir?: unknown;
  action?: unknown;
  figure?: unknown;
};

type RawChat = { playerId?: unknown; name?: unknown; text?: unknown; timestamp?: unknown };

/**
 * Sala multiplayer no Firebase Realtime Database.
 * Grava somente no clique (destino) e nas trocas de ação — cada cliente interpola
 * o caminho A* localmente, sem flooding de escritas.
 */
export function useFishingRoom(options: EnterOptions) {
  const roomId = options.roomId ?? ROOM_ID;
  const [players, setPlayers] = useState<Record<string, RoomPlayer>>({});
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [status, setStatus] = useState<RoomStatus>(rtdb ? "connecting" : "offline");

  // Mantém os dados de entrada atuais sem reiniciar a conexão a cada render.
  const seed = useRef(options);
  seed.current = options;

  // Último estado enviado: reconectar não devolve o avatar ao ponto de partida.
  const live = useRef({
    x: Math.trunc(options.x),
    y: Math.trunc(options.y),
    dir: clamp(Math.trunc(options.dir ?? 4), 0, 7),
    action: "idle" as PlayerAction,
  });

  useEffect(() => {
    if (!rtdb) {
      setStatus("offline");
      return;
    }

    const database = rtdb;
    const meRef = ref(database, `rooms/${roomId}/players/${options.playerId}`);
    const playersRef = ref(database, `rooms/${roomId}/players`);
    const chatRef = query(ref(database, `rooms/${roomId}/chat`), limitToLast(60));
    const connectedRef = ref(database, ".info/connected");

    let cancelled = false;
    let disconnect: ReturnType<typeof onDisconnect> | null = null;

    const enter = () => {
      const current = seed.current;
      const state = live.current;
      void set(meRef, {
        x: state.x,
        y: state.y,
        name: sanitizeName(current.name),
        dir: state.dir,
        action: state.action,
        figure: String(current.figure),
      }).catch(() => {});

      disconnect = onDisconnect(meRef);
      void disconnect.remove().catch(() => {});
    };

    const unsubscribeConnection = onValue(connectedRef, (snapshot) => {
      if (cancelled) return;
      if (snapshot.val() === true) {
        enter();
        setStatus("online");
      } else {
        setStatus("connecting");
      }
    });

    const unsubscribePlayers = onValue(playersRef, (snapshot) => {
      if (cancelled) return;
      const raw = (snapshot.val() ?? {}) as Record<string, RawPlayer>;
      const next: Record<string, RoomPlayer> = {};
      for (const [id, value] of Object.entries(raw)) {
        if (!value || typeof value !== "object") continue;
        next[id] = {
          id,
          name: typeof value.name === "string" ? value.name : "anônimo",
          x: Number(value.x),
          y: Number(value.y),
          dir: clamp(Number(value.dir) || 4, 0, 7),
          action: normalizeAction(value.action),
          figure: typeof value.figure === "string" ? value.figure : "",
        };
      }
      setPlayers(next);
    });

    const unsubscribeChat = onValue(chatRef, (snapshot) => {
      if (cancelled) return;
      const raw = (snapshot.val() ?? {}) as Record<string, RawChat>;
      const list: ChatMessage[] = [];
      for (const [id, value] of Object.entries(raw)) {
        if (!value || typeof value !== "object" || typeof value.text !== "string") continue;
        list.push({
          id,
          playerId: String(value.playerId ?? ""),
          name: typeof value.name === "string" ? value.name : "anônimo",
          text: value.text,
          timestamp: Number(value.timestamp) || 0,
        });
      }
      list.sort((a, b) => a.timestamp - b.timestamp);
      setMessages(list.slice(-60));
    });

    return () => {
      cancelled = true;
      unsubscribeConnection();
      unsubscribePlayers();
      unsubscribeChat();
      void disconnect?.cancel().catch(() => {});
      void remove(meRef).catch(() => {});
    };
  }, [roomId, options.playerId]);

  const path = `rooms/${roomId}/players/${options.playerId}`;

  const moveTo = useCallback(
    (x: number, y: number) => {
      if (!rtdb) return;
      const tx = Math.trunc(x);
      const ty = Math.trunc(y);
      const dir = directionBetween({ x: live.current.x, y: live.current.y }, { x: tx, y: ty });
      live.current = { x: tx, y: ty, dir, action: "walk" };
      void update(ref(rtdb, path), {
        x: tx,
        y: ty,
        dir,
        action: "walk" satisfies PlayerAction,
      }).catch(() => {});
    },
    [path],
  );

  const setAction = useCallback(
    (action: PlayerAction, patch?: { dir?: number; x?: number; y?: number }) => {
      if (!rtdb) return;
      const payload: Record<string, unknown> = { action };
      if (typeof patch?.dir === "number") payload.dir = clamp(Math.trunc(patch.dir), 0, 7);
      if (typeof patch?.x === "number") payload.x = Math.trunc(patch.x);
      if (typeof patch?.y === "number") payload.y = Math.trunc(patch.y);
      live.current = {
        x: typeof payload.x === "number" ? payload.x : live.current.x,
        y: typeof payload.y === "number" ? payload.y : live.current.y,
        dir: typeof payload.dir === "number" ? payload.dir : live.current.dir,
        action,
      };
      void update(ref(rtdb, path), payload).catch(() => {});
    },
    [path],
  );

  const setDirection = useCallback(
    (dir: number) => {
      if (!rtdb) return;
      const next = clamp(Math.trunc(dir), 0, 7);
      live.current = { ...live.current, dir: next };
      void update(ref(rtdb, path), { dir: next }).catch(() => {});
    },
    [path],
  );

  const setFigure = useCallback(
    (figure: string) => {
      if (!rtdb) return;
      void update(ref(rtdb, path), { figure: String(figure) }).catch(() => {});
    },
    [path],
  );

  const sendMessage = useCallback(
    (text: string) => {
      const database = rtdb;
      if (!database) return false;
      const clean = sanitizeText(text);
      if (!clean) return false;
      const chatPath = `rooms/${roomId}/chat`;
      void push(ref(database, chatPath), {
        playerId: options.playerId,
        name: sanitizeName(options.name),
        text: clean,
        timestamp: Date.now(),
      })
        .then(() =>
          // mantém o histórico curto: o banco não cresce para sempre
          get(query(ref(database, chatPath), limitToLast(MAX_CHAT_MESSAGES + 20))),
        )
        .then((snapshot) => {
          const raw = (snapshot.val() ?? {}) as Record<string, unknown>;
          const keys = Object.keys(raw);
          if (keys.length <= MAX_CHAT_MESSAGES) return;
          for (const stale of keys.slice(0, keys.length - MAX_CHAT_MESSAGES)) {
            void remove(ref(database, `${chatPath}/${stale}`)).catch(() => {});
          }
        })
        .catch(() => {});
      return true;
    },
    [options.name, options.playerId, roomId],
  );

  return {
    status,
    players,
    messages,
    moveTo,
    setAction,
    setDirection,
    setFigure,
    sendMessage,
    playerId: options.playerId,
  };
}
