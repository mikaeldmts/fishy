"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import {
  BITE_MAX_MS,
  BITE_MIN_MS,
  BITE_WINDOW_MS,
  STEP_MS,
  directionBetween,
  findPath,
  isSeat,
  isWalkable,
  isWater,
  nearestShore,
  project,
  spawnTile,
  type PlayerAction,
  type Tile,
} from "@/lib/room";
import type { AvatarAction } from "@/lib/habbo/avatar";
import { useFishingRoom } from "@/hooks/useFishingRoom";
import IsoRoom, { type RoomActor } from "./IsoRoom";
import { HabboAvatar } from "./HabboAvatar";
import Wardrobe from "./Wardrobe";
import Backpack, { type BackpackFish } from "./Backpack";

type Me = {
  id: number;
  username: string;
  figure: string;
  coins: number;
  fishCaught: number;
  bestFish: string | null;
  afkFishing: boolean;
};

type PeerMotion = {
  tile: Tile;
  path: Tile[];
  startedAt: number;
  dir: number;
  action: PlayerAction;
  name: string;
  figure: string;
};

type Bubble = { key: string; playerId: string; text: string; at: number };
type ChatEntry = { key: number; who: string; text: string; system?: boolean };
type Phase = "idle" | "waiting" | "bite";

const DEFAULT_HINT = "Clique no chão para andar · na água para pescar · Enter abre o chat";
const BUBBLE_MS = 9000;

function walkPosition(path: Tile[], ageMs: number) {
  if (path.length === 0) return { x: 0, y: 0, walking: false };
  if (path.length === 1) return { x: path[0].x, y: path[0].y, walking: false };

  const steps = path.length - 1;
  const index = Math.floor(Math.max(0, ageMs) / STEP_MS);
  if (index >= steps) {
    const last = path[path.length - 1];
    return { x: last.x, y: last.y, walking: false };
  }
  const t = (Math.max(0, ageMs) % STEP_MS) / STEP_MS;
  const a = path[index];
  const b = path[index + 1];
  return {
    x: a.x + (b.x - a.x) * t,
    y: a.y + (b.y - a.y) * t,
    walking: true,
  };
}

function actionToAvatar(action: PlayerAction): AvatarAction {
  if (action === "walk") return "wlk";
  if (action === "sit") return "sit";
  if (action === "fish" || action === "afk") return "crr";
  return "std";
}

function waterNear(tile: Tile, radius = 3): Tile | null {
  let best: Tile | null = null;
  let bestDistance = Infinity;
  for (let dx = -radius; dx <= radius; dx++) {
    for (let dy = -radius; dy <= radius; dy++) {
      if (!isWater(tile.x + dx, tile.y + dy)) continue;
      const distance = Math.abs(dx) + Math.abs(dy);
      if (distance < bestDistance) {
        bestDistance = distance;
        best = { x: tile.x + dx, y: tile.y + dy };
      }
    }
  }
  return best;
}

export default function Game({ me, backpack: initialBackpack }: { me: Me; backpack: BackpackFish[] }) {
  const router = useRouter();
  const myId = String(me.id);
  const spawn = useMemo(() => spawnTile(me.id), [me.id]);

  const room = useFishingRoom({
    playerId: myId,
    name: me.username,
    figure: me.figure,
    x: spawn.x,
    y: spawn.y,
    dir: 4,
  });

  const [figure, setFigure] = useState(me.figure);
  const [coins, setCoins] = useState(me.coins);
  const [fishCount, setFishCount] = useState(me.fishCaught);
  const [backpack, setBackpack] = useState<BackpackFish[]>(initialBackpack);
  const [afk, setAfk] = useState(me.afkFishing);
  const [modal, setModal] = useState<"none" | "wardrobe" | "backpack">("none");
  const [chatText, setChatText] = useState("");
  const [hint, setHint] = useState(DEFAULT_HINT);
  const [phase, setPhase] = useState<Phase>("idle");
  const [toast, setToast] = useState<{ id: number; text: string } | null>(null);
  const [bubbles, setBubbles] = useState<Bubble[]>([]);
  const [chatLog, setChatLog] = useState<ChatEntry[]>([]);
  const [, setTick] = useState(0);

  const tileRef = useRef<Tile>(spawn);
  const routeRef = useRef<{ path: Tile[]; startedAt: number; onArrive?: () => void } | null>(null);
  const dirRef = useRef(4);
  const actionRef = useRef<AvatarAction>("std");
  const phaseRef = useRef<Phase>("idle");
  const timeRef = useRef(0);
  const peersRef = useRef<Map<string, PeerMotion>>(new Map());
  const seenChatRef = useRef<Set<string>>(new Set());
  const firstChatRef = useRef(true);
  const logKeyRef = useRef(1);
  const biteTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const escapeTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const hintTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const toastTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const chatInputRef = useRef<HTMLInputElement>(null);
  const chatLogRef = useRef<HTMLDivElement>(null);
  const afkRef = useRef(me.afkFishing);

  const goPhase = useCallback((next: Phase) => {
    phaseRef.current = next;
    setPhase(next);
  }, []);

  const appendChat = useCallback((who: string, text: string, system = false) => {
    setChatLog((log) => [...log.slice(-80), { key: logKeyRef.current++, who, text, system }]);
  }, []);

  const pushBubble = useCallback((playerId: string, text: string) => {
    setBubbles((list) =>
      [...list.slice(-14), { key: `${playerId}-${Date.now()}-${Math.random()}`, playerId, text, at: Date.now() }].slice(-24),
    );
  }, []);

  const showHint = useCallback((text: string, resetAfter = 5200) => {
    setHint(text);
    if (hintTimerRef.current) clearTimeout(hintTimerRef.current);
    hintTimerRef.current = resetAfter > 0 ? setTimeout(() => setHint(DEFAULT_HINT), resetAfter) : null;
  }, []);

  const showToast = useCallback((text: string) => {
    setToast({ id: Date.now(), text });
    if (toastTimerRef.current) clearTimeout(toastTimerRef.current);
    toastTimerRef.current = setTimeout(() => setToast(null), 3400);
  }, []);

  const clearFishTimers = useCallback(() => {
    if (biteTimerRef.current) {
      clearTimeout(biteTimerRef.current);
      biteTimerRef.current = null;
    }
    if (escapeTimerRef.current) {
      clearTimeout(escapeTimerRef.current);
      escapeTimerRef.current = null;
    }
  }, []);

  const stopFishing = useCallback(
    (bubbleText?: string, silent = false) => {
      clearFishTimers();
      goPhase("idle");
      actionRef.current = "std";
      if (!silent) {
        room.setAction("idle", { dir: dirRef.current, x: tileRef.current.x, y: tileRef.current.y });
      }
      if (bubbleText) pushBubble(myId, bubbleText);
    },
    [clearFishTimers, goPhase, myId, pushBubble, room],
  );

  const beginCast = useCallback(
    (shore: Tile, face: number) => {
      clearFishTimers();
      dirRef.current = face;
      actionRef.current = "crr";
      afkRef.current = false;
      goPhase("waiting");
      room.setAction("fish", { dir: face, x: shore.x, y: shore.y });
      showHint("Linha na água… espera o bote.", 0);

      const wait = BITE_MIN_MS + Math.random() * (BITE_MAX_MS - BITE_MIN_MS);
      biteTimerRef.current = setTimeout(() => {
        if (phaseRef.current !== "waiting") return;
        goPhase("bite");
        showHint("PUXE! Clique na tela agora!", 0);
        escapeTimerRef.current = setTimeout(() => {
          if (phaseRef.current !== "bite") return;
          stopFishing("Escapou…");
          showHint("Essa escapou. Jogue a linha de novo.");
        }, BITE_WINDOW_MS);
      }, wait);
    },
    [clearFishTimers, goPhase, room, showHint, stopFishing],
  );

  const walkTo = useCallback(
    (target: Tile, onArrive?: () => void) => {
      const from = tileRef.current;
      if (from.x === target.x && from.y === target.y) {
        onArrive?.();
        return true;
      }
      const path = findPath(from, target);
      if (!path.length) return false;

      clearFishTimers();
      goPhase("idle");
      routeRef.current = { path: [from, ...path], startedAt: performance.now(), onArrive };
      actionRef.current = "wlk";
      afkRef.current = false;
      room.moveTo(target.x, target.y);
      return true;
    },
    [clearFishTimers, goPhase, room],
  );

  const catchFish = useCallback(async () => {
    if (phaseRef.current !== "bite") return;

    const shore = tileRef.current;
    clearFishTimers();
    goPhase("idle");
    actionRef.current = "std";
    room.setAction("idle", { dir: dirRef.current, x: shore.x, y: shore.y });

    try {
      const response = await fetch("/api/fish/catch", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ x: shore.x, y: shore.y }),
      });
      if (response.status === 401) {
        router.replace("/login");
        return;
      }
      const data = (await response.json().catch(() => ({}))) as {
        fish?: string;
        size?: number;
        color?: string;
        rare?: boolean;
        coins?: number;
        fishCaught?: number;
        error?: string;
      };
      if (!data.fish || typeof data.size !== "number") {
        showHint(data.error ?? "A linha voltou vazia.");
        return;
      }

      const message = `Peguei um ${data.fish} de ${data.size} cm!`;
      pushBubble(myId, message);
      appendChat(me.username, message);
      showToast(`${data.fish} · ${data.size} cm · +${data.coins ?? 0} moedas`);

      if (typeof data.coins === "number") setCoins(data.coins);
      if (typeof data.fishCaught === "number") setFishCount(data.fishCaught);
      setBackpack((list) =>
        [
          {
            id: `local-${Date.now()}`,
            fishName: data.fish as string,
            size: data.size as number,
            color: data.color ?? "#8f9aa5",
            caughtAt: new Date().toISOString(),
          },
          ...list,
        ].slice(0, 40),
      );

      if (data.rare) {
        const announcement = `🎣 Fisguei um ${data.fish} RARO de ${data.size} cm!`;
        room.sendMessage(announcement);
        appendChat("", `${me.username} fisgou um ${data.fish} raro de ${data.size} cm!`, true);
        showHint("Peixe raro! Todo o lago viu.", 6000);
      } else {
        showHint("Boa! Jogue a linha de novo quando quiser.");
      }
    } catch {
      showHint("Sem conexão para fisgar o peixe.");
    }
  }, [appendChat, clearFishTimers, goPhase, me.username, myId, pushBubble, room, router, showHint, showToast]);

  const startFishing = useCallback(
    (water: Tile) => {
      clearFishTimers();
      goPhase("idle");
      const shore = nearestShore(tileRef.current, water);
      if (!shore) {
        showHint("Chegue mais perto da água para pescar.");
        return;
      }
      const face = directionBetween(shore, water);
      if (shore.x === tileRef.current.x && shore.y === tileRef.current.y) {
        beginCast(shore, face);
        return;
      }
      if (!walkTo(shore, () => beginCast(shore, face))) {
        showHint("Não achei caminho até a margem.");
        return;
      }
      showHint("Indo até a margem…");
    },
    [beginCast, clearFishTimers, goPhase, showHint, walkTo],
  );

  const sitDown = useCallback(
    (seat: Tile) => {
      clearFishTimers();
      goPhase("idle");
      const face = directionBetween(seat, { x: seat.x - 1, y: seat.y - 1 });
      dirRef.current = face;
      actionRef.current = "sit";
      afkRef.current = false;
      room.setAction("sit", { dir: face, x: seat.x, y: seat.y });
      showHint("Sentado no banco. Clique no chão para levantar.");
    },
    [clearFishTimers, goPhase, room, showHint],
  );

  const handleTileClick = useCallback(
    (x: number, y: number) => {
      if (phaseRef.current === "bite") {
        void catchFish();
        return;
      }
      if (isWater(x, y)) {
        stopFishing(undefined, true);
        startFishing({ x, y });
        return;
      }
      if (!isWalkable(x, y)) return;
      if (phaseRef.current !== "idle") stopFishing(undefined, true);
      if (isSeat(x, y)) {
        walkTo({ x, y }, () => sitDown({ x, y }));
        return;
      }
      actionRef.current = "std";
      walkTo({ x, y });
    },
    [catchFish, sitDown, startFishing, stopFishing, walkTo],
  );

  const fishButton = useCallback(() => {
    if (phaseRef.current === "bite") {
      void catchFish();
      return;
    }
    if (phaseRef.current === "waiting") {
      stopFishing("Recolhi a linha.");
      showHint(DEFAULT_HINT);
      return;
    }
    const water = waterNear(tileRef.current, 4);
    if (!water) {
      showHint("Não tem água por aqui. Vá até a margem do lago.");
      return;
    }
    startFishing(water);
  }, [catchFish, showHint, startFishing, stopFishing]);

  const sendChat = useCallback(
    (event: React.FormEvent) => {
      event.preventDefault();
      const text = chatText.trim();
      if (!text) return;
      if (room.sendMessage(text)) {
        pushBubble(myId, text);
        appendChat(me.username, text);
      } else {
        showHint("Chat indisponível: configure o Firebase.");
      }
      setChatText("");
    },
    [appendChat, chatText, me.username, myId, pushBubble, room, showHint],
  );

  const toggleAfk = useCallback(async () => {
    const next = !afk;
    try {
      const response = await fetch("/api/afk/toggle", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ enabled: next }),
      });
      if (!response.ok) {
        showHint("Não foi possível mudar a pesca AFK.");
        return;
      }
      clearFishTimers();
      goPhase("idle");
      setAfk(next);
      afkRef.current = next;
      if (next) {
        actionRef.current = "crr";
        room.setAction("afk", { dir: dirRef.current, x: tileRef.current.x, y: tileRef.current.y });
        showHint("Pesca AFK ligada: você continua pescando mesmo fora da sala.", 0);
      } else {
        actionRef.current = "std";
        room.setAction("idle", { dir: dirRef.current, x: tileRef.current.x, y: tileRef.current.y });
        showHint("Pesca AFK desligada.");
      }
    } catch {
      showHint("Não foi possível mudar a pesca AFK.");
    }
  }, [afk, clearFishTimers, goPhase, room, showHint]);

  const saveFigure = useCallback(
    async (next: string) => {
      setFigure(next);
      room.setFigure(next);
      setModal("none");
      showToast("Visual atualizado!");
      showHint("Novo visual salvo no seu cadastro.");
    },
    [room, showHint, showToast],
  );

  const logout = useCallback(async () => {
    try {
      await fetch("/api/auth/logout", { method: "POST" });
    } finally {
      router.replace("/login");
      router.refresh();
    }
  }, [router]);

  // loop de animação (posições + frames dos avatares)
  useEffect(() => {
    let raf = 0;
    let last = 0;
    const loop = (time: number) => {
      raf = requestAnimationFrame(loop);
      if (time - last < 50) return;
      last = time;
      timeRef.current = time;

      const route = routeRef.current;
      if (route) {
        const index = Math.floor((time - route.startedAt) / STEP_MS);
        const steps = route.path.length - 1;
        if (index >= steps) {
          tileRef.current = route.path[route.path.length - 1];
          routeRef.current = null;
          if (actionRef.current === "wlk") actionRef.current = "std";
          route.onArrive?.();
        } else if (index >= 0) {
          dirRef.current = directionBetween(route.path[index], route.path[index + 1]);
        }
      }

      for (const motion of peersRef.current.values()) {
        if (!motion.path.length) continue;
        const index = Math.floor((time - motion.startedAt) / STEP_MS);
        const steps = motion.path.length - 1;
        if (index >= steps) {
          motion.tile = motion.path[motion.path.length - 1];
          motion.path = [];
        } else if (index >= 0) {
          motion.dir = directionBetween(motion.path[index], motion.path[index + 1]);
        }
      }

      setTick((value) => (value + 1) % 1_000_000);
    };
    raf = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(raf);
  }, []);

  // sincroniza jogadores do Firebase com o pathfinding local
  useEffect(() => {
    const now = performance.now();
    const seen = new Set<string>();

    for (const player of Object.values(room.players)) {
      if (player.id === myId) continue;
      if (!Number.isFinite(player.x) || !Number.isFinite(player.y)) continue;
      seen.add(player.id);
      const target = { x: Math.trunc(player.x), y: Math.trunc(player.y) };
      const existing = peersRef.current.get(player.id);

      if (!existing) {
        peersRef.current.set(player.id, {
          tile: target,
          path: [],
          startedAt: now,
          dir: player.dir,
          action: player.action,
          name: player.name,
          figure: player.figure,
        });
        continue;
      }

      existing.name = player.name;
      existing.figure = player.figure;
      existing.action = player.action;

      if (existing.tile.x !== target.x || existing.tile.y !== target.y) {
        if (!existing.path.length) {
          const path = findPath(existing.tile, target);
          if (path.length) {
            existing.path = path;
            existing.startedAt = now;
          } else {
            existing.tile = target;
          }
        }
      }
      if (!existing.path.length) existing.dir = player.dir;
    }

    for (const id of [...peersRef.current.keys()]) {
      if (!seen.has(id)) peersRef.current.delete(id);
    }
  }, [room.players, myId]);

  // chat: histórico inicial e mensagens novas viram balões
  useEffect(() => {
    if (firstChatRef.current) {
      firstChatRef.current = false;
      if (room.messages.length) {
        for (const message of room.messages) seenChatRef.current.add(message.id);
        setChatLog(
          room.messages.map((message) => ({
            key: logKeyRef.current++,
            who: message.name,
            text: message.text,
          })),
        );
      }
      return;
    }

    for (const message of room.messages) {
      if (seenChatRef.current.has(message.id)) continue;
      seenChatRef.current.add(message.id);
      appendChat(message.name, message.text);
      if (message.playerId !== myId) pushBubble(message.playerId, message.text);
    }
  }, [appendChat, myId, pushBubble, room.messages]);

  // limpa balões antigos
  useEffect(() => {
    const interval = setInterval(() => {
      setBubbles((list) => list.filter((bubble) => Date.now() - bubble.at < BUBBLE_MS));
    }, 4000);
    return () => clearInterval(interval);
  }, []);

  // atalhos
  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.target instanceof HTMLInputElement) return;
      if (event.key === "Enter") {
        event.preventDefault();
        chatInputRef.current?.focus();
      }
      if (event.key === " " && phaseRef.current === "bite") {
        event.preventDefault();
        void catchFish();
      }
      if (event.key === "Escape") setModal("none");
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [catchFish]);

  useEffect(() => {
    return () => {
      clearFishTimers();
      if (hintTimerRef.current) clearTimeout(hintTimerRef.current);
      if (toastTimerRef.current) clearTimeout(toastTimerRef.current);
    };
  }, [clearFishTimers]);

  useEffect(() => {
    const element = chatLogRef.current;
    if (element) element.scrollTop = element.scrollHeight;
  }, [chatLog]);

  // começa em 0 dos dois lados (SSR e cliente) para não divergir na hidratação
  const now = timeRef.current;
  const online = Math.max(1, Object.keys(room.players).length);

  const activeBubbles = useCallback(
    (playerId: string) =>
      bubbles
        .filter((bubble) => bubble.playerId === playerId && Date.now() - bubble.at < BUBBLE_MS)
        .slice(-2)
        .map((bubble) => ({ key: bubble.key, text: bubble.text })),
    [bubbles],
  );

  const localRoute = routeRef.current;
  const localPos = localRoute
    ? walkPosition(localRoute.path, now - localRoute.startedAt)
    : { x: tileRef.current.x, y: tileRef.current.y, walking: false };
  const localPoint = project(localPos.x, localPos.y);

  const actors: RoomActor[] = [
    {
      id: myId,
      name: me.username,
      figure,
      tile: tileRef.current,
      sx: localPoint.sx,
      sy: localPoint.sy,
      depth: localPos.x + localPos.y + 0.06,
      dir: dirRef.current,
      action: localRoute ? "wlk" : actionRef.current,
      afk,
      isMe: true,
      bubbles: activeBubbles(myId),
    },
  ];

  for (const [id, motion] of peersRef.current) {
    const position = motion.path.length
      ? walkPosition(motion.path, now - motion.startedAt)
      : { x: motion.tile.x, y: motion.tile.y, walking: false };
    const point = project(position.x, position.y);
    actors.push({
      id,
      name: motion.name,
      figure: motion.figure,
      tile: motion.tile,
      sx: point.sx,
      sy: point.sy,
      depth: position.x + position.y,
      dir: motion.dir,
      action: motion.path.length ? "wlk" : actionToAvatar(motion.action),
      afk: motion.action === "afk",
      isMe: false,
      bubbles: activeBubbles(id),
    });
  }

  return (
    <div className="hb-game">
      <header className="hb-topbar">
        <div className="hb-brand">
          <span aria-hidden>🐟</span> FISHY
        </div>
        <div className="hb-room-title">
          <strong>Lago dos Pinheiros</strong>
          <em>pescaria · {online} no lago</em>
        </div>
        <div className="hb-topbar-spacer" />
        <div className="hb-coins" title="Moedas">
          🪙 {coins}
        </div>
        <div className="hb-user">
          <span className="hb-user-head">
            <HabboAvatar figure={figure} headOnly />
          </span>
          <span className="hb-user-text">
            <strong>{me.username}</strong>
            <em>🐟 {fishCount}</em>
          </span>
        </div>
        <button type="button" className="hb-btn hb-btn-ghost" onClick={logout}>
          Sair
        </button>
      </header>

      {room.status === "offline" ? (
        <div className="hb-offline">
          Multiplayer offline: configure as 7 variáveis <code>FIREBASE_*</code> na Vercel para ver outros jogadores.
          A pesca e o progresso continuam salvos no Neon.
        </div>
      ) : null}

      <main className="hb-main">
        <section className="hb-room-wrap">
          <IsoRoom actors={actors} onTileClick={handleTileClick} time={now} />

          <div className={phase === "bite" ? "hb-hint is-bite" : "hb-hint"}>{hint}</div>

          {phase === "bite" ? (
            <button type="button" className="hb-bite" onClick={() => void catchFish()}>
              PUXE!
            </button>
          ) : null}

          {toast ? (
            <div className="hb-toast" key={toast.id}>
              {toast.text}
            </div>
          ) : null}
        </section>

        <aside className="hb-side">
          <div className="hb-panel">
            <header className="hb-panel-head">
              <span>No lago</span>
              <b>{online}</b>
            </header>
            <ul className="hb-player-list">
              <li>
                <span className="hb-player-head">
                  <HabboAvatar figure={figure} headOnly />
                </span>
                <span className="hb-player-name">
                  {me.username} <i>você</i>
                </span>
                <span className="hb-player-fish">🐟 {fishCount}</span>
              </li>
              {Array.from(peersRef.current.entries()).map(([id, motion]) => (
                <li key={id}>
                  <span className="hb-player-head">
                    <HabboAvatar figure={motion.figure} headOnly />
                  </span>
                  <span className="hb-player-name">{motion.name || "anônimo"}</span>
                  {motion.action === "afk" ? <span className="hb-badge">AFK</span> : null}
                </li>
              ))}
            </ul>
          </div>

          <div className="hb-panel hb-chat-panel">
            <header className="hb-panel-head">
              <span>Chat do lago</span>
              <b>ao vivo</b>
            </header>
            <div className="hb-chat-log" ref={chatLogRef}>
              {chatLog.length === 0 ? (
                <p className="hb-chat-empty">Diga oi para quem está pescando.</p>
              ) : (
                chatLog.map((entry) => (
                  <p key={entry.key} className={entry.system ? "hb-chat-line is-system" : "hb-chat-line"}>
                    {entry.system ? entry.text : <><b>{entry.who}</b> {entry.text}</>}
                  </p>
                ))
              )}
            </div>
          </div>
        </aside>
      </main>

      <footer className="hb-bar">
        <form className="hb-chat-form" onSubmit={sendChat}>
          <input
            ref={chatInputRef}
            className="hb-chat-input"
            value={chatText}
            onChange={(event) => setChatText(event.target.value)}
            maxLength={140}
            placeholder="Fale no lago…"
            aria-label="Mensagem do chat"
          />
          <button type="submit" className="hb-btn hb-btn-primary">
            Falar
          </button>
        </form>

        <div className="hb-tools">
          <button type="button" className="hb-tool" onClick={() => setModal("wardrobe")}>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src="/bobba/ui/avatar_editor/ae_tabs_head.png" alt="" />
            <span>Visual</span>
          </button>
          <button type="button" className="hb-tool" onClick={() => setModal("backpack")}>
            <span className="hb-tool-emoji" aria-hidden>
              🎒
            </span>
            <span>Mochila</span>
          </button>
          <button type="button" className={afk ? "hb-tool is-on" : "hb-tool"} onClick={toggleAfk}>
            <span className="hb-tool-emoji" aria-hidden>
              💤
            </span>
            <span>AFK</span>
          </button>
          <button
            type="button"
            className={phase === "bite" ? "hb-tool hb-tool-fish is-bite" : "hb-tool hb-tool-fish"}
            onClick={fishButton}
          >
            <span className="hb-tool-emoji" aria-hidden>
              🎣
            </span>
            <span>{phase === "bite" ? "Puxar!" : phase === "waiting" ? "Recolher" : "Pescar"}</span>
          </button>
        </div>
      </footer>

      {modal === "wardrobe" ? (
        <Wardrobe figure={figure} onClose={() => setModal("none")} onSaved={saveFigure} />
      ) : null}

      {modal === "backpack" ? (
        <Backpack coins={coins} fish={backpack} caught={fishCount} onClose={() => setModal("none")} />
      ) : null}
    </div>
  );
}
