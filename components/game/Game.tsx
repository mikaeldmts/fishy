"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import {
  BITE_MAX_MS,
  BITE_MIN_MS,
  BITE_WINDOW_MS,
  STEP_MS,
  findPath,
  isWater,
  isWalkable,
  nearestShore,
  project,
  spawnTile,
  type LookLike,
  type PlayerState,
  type Tile,
} from "@/lib/room";
import RoomStatic from "./RoomStatic";
import Entities, { type ActorView } from "./Entities";
import { FURNITURE, FurnitureItem } from "./Furniture";
import { AvatarHead } from "./AvatarSprite";
import { normalizeLook } from "@/lib/avatar";

type Me = {
  id: number;
  username: string;
  look: LookLike;
  fishCaught: number;
  bestFish: string | null;
  afkFishing: boolean;
};

type Peer = {
  id: number;
  username: string;
  look: LookLike;
  x: number;
  y: number;
  path: Tile[];
  pathAgeMs: number;
  dir: number;
  state: PlayerState;
  fishAgeMs: number | null;
  chat: string | null;
  chatAgeMs: number | null;
  chatAt: number | null;
  fishCaught: number;
  receivedAt: number;
};

type ChatEntry = { key: number; who: string; text: string; system?: boolean };

const DEFAULT_HINT = "Clique no chão para andar · na água para pescar";
const BUBBLE_MS = 9000;

function walkPosition(path: Tile[], ageMs: number) {
  if (path.length === 0) return { x: 0, y: 0, walking: false, flip: false };
  if (path.length === 1) return { x: path[0].x, y: path[0].y, walking: false, flip: false };

  const steps = path.length - 1;
  const index = Math.floor(Math.max(0, ageMs) / STEP_MS);
  if (index >= steps) {
    const last = path[path.length - 1];
    return { x: last.x, y: last.y, walking: false, flip: false };
  }
  const t = (Math.max(0, ageMs) % STEP_MS) / STEP_MS;
  const a = path[index];
  const b = path[index + 1];
  return {
    x: a.x + (b.x - a.x) * t,
    y: a.y + (b.y - a.y) * t,
    walking: true,
    flip: project(b.x, b.y).sx < project(a.x, a.y).sx,
  };
}

function waterNear(tile: Tile, radius = 3): Tile | null {
  let best: Tile | null = null;
  let bestDistance = Infinity;
  for (let dx = -radius; dx <= radius; dx++) {
    for (let dy = -radius; dy <= radius; dy++) {
      const x = tile.x + dx;
      const y = tile.y + dy;
      if (!isWater(x, y)) continue;
      const distance = Math.abs(dx) + Math.abs(dy);
      if (distance < bestDistance) {
        bestDistance = distance;
        best = { x, y };
      }
    }
  }
  return best;
}

function parsePath(value: unknown): Tile[] {
  if (Array.isArray(value)) {
    return value.filter(
      (entry): entry is Tile =>
        !!entry &&
        typeof entry === "object" &&
        Number.isInteger((entry as Tile).x) &&
        Number.isInteger((entry as Tile).y),
    );
  }
  if (typeof value === "string") {
    try {
      return parsePath(JSON.parse(value));
    } catch {
      return [];
    }
  }
  return [];
}

export default function Game({ me }: { me: Me }) {
  const router = useRouter();
  const [, setFrame] = useState(0);
  const [peers, setPeers] = useState<Peer[]>([]);
  const [chatText, setChatText] = useState("");
  const [myFish, setMyFish] = useState(me.fishCaught);
  const [afk, setAfk] = useState(me.afkFishing);
  const afkRef = useRef(me.afkFishing);
  const [hint, setHint] = useState(DEFAULT_HINT);
  const [bite, setBite] = useState(false);
  const [fishing, setFishing] = useState(false);
  const [toast, setToast] = useState<{ id: number; text: string } | null>(null);
  const [connecting, setConnecting] = useState(true);
  const [chatLog, setChatLog] = useState<ChatEntry[]>([
    {
      key: 1,
      who: "",
      text: "Você entrou no Lago dos Pinheiros. Clique no chão para andar e na água para jogar a linha.",
      system: true,
    },
  ]);

  const posRef = useRef<Tile>(spawnTile(me.id));
  const routeRef = useRef<{ path: Tile[]; startedAt: number } | null>(null);
  const stateRef = useRef<PlayerState>("idle");
  const fishAtRef = useRef<number | null>(null);
  const dirRef = useRef(4);
  const pendingChatRef = useRef<string | null>(null);
  const myBubbleRef = useRef<{ text: string; at: number } | null>(null);
  const biteRef = useRef(false);
  const pendingFishRef = useRef<Tile | null>(null);
  const biteTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const escapeTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const hintTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const toastTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const chatInputRef = useRef<HTMLInputElement>(null);
  const chatLogRef = useRef<HTMLDivElement>(null);
  const knownPeersRef = useRef<Map<number, string>>(new Map());
  const seenChatRef = useRef<Map<string, boolean>>(new Map());
  const logKeyRef = useRef(2);

  const appendChat = useCallback((who: string, text: string, system = false) => {
    setChatLog((log) => [...log.slice(-70), { key: logKeyRef.current++, who, text, system }]);
  }, []);

  const showHint = useCallback((text: string, resetAfter = 5000) => {
    setHint(text);
    if (hintTimerRef.current) clearTimeout(hintTimerRef.current);
    hintTimerRef.current = resetAfter > 0 ? setTimeout(() => setHint(DEFAULT_HINT), resetAfter) : null;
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
    (bubble?: string) => {
      clearFishTimers();
      biteRef.current = false;
      stateRef.current = "idle";
      fishAtRef.current = null;
      setBite(false);
      setFishing(false);
      if (bubble) myBubbleRef.current = { text: bubble, at: Date.now() };
    },
    [clearFishTimers],
  );

  const castLine = useCallback(() => {
    clearFishTimers();
    stateRef.current = "fish";
    fishAtRef.current = Date.now();
    biteRef.current = false;
    setBite(false);
    setFishing(true);
    showHint("Linha na água... espera o bote.", 0);

    const wait = BITE_MIN_MS + Math.random() * (BITE_MAX_MS - BITE_MIN_MS);
    biteTimerRef.current = setTimeout(() => {
      if (stateRef.current !== "fish") return;
      biteRef.current = true;
      setBite(true);
      showHint("PUXE! Clique na tela agora!", 0);
      escapeTimerRef.current = setTimeout(() => {
        if (!biteRef.current) return;
        stopFishing("Escapou...");
        showHint("Essa escapou. Jogue a linha de novo.");
      }, BITE_WINDOW_MS);
    }, wait);
  }, [clearFishTimers, showHint, stopFishing]);

  const catchFish = useCallback(async () => {
    if (!biteRef.current) return;
    biteRef.current = false;
    clearFishTimers();
    stateRef.current = "idle";
    fishAtRef.current = null;
    setBite(false);
    setFishing(false);

    try {
      const response = await fetch("/api/fish/catch", { method: "POST" });
      if (response.status === 401) {
        router.replace("/login");
        return;
      }
      const data = (await response.json().catch(() => ({}))) as {
        fish?: string;
        size?: number;
        color?: string;
        fishCaught?: number;
        error?: string;
      };
      if (!data.fish) {
        stopFishing();
        showHint(data.error ?? "A linha voltou vazia.");
        return;
      }
      const message = `Peguei um ${data.fish} de ${data.size} cm!`;
      myBubbleRef.current = { text: message, at: Date.now() };
      pendingChatRef.current = message;
      appendChat(me.username, message);
      if (typeof data.fishCaught === "number") setMyFish(data.fishCaught);
      setToast({ id: Date.now(), text: `${data.fish} · ${data.size} cm` });
      if (toastTimerRef.current) clearTimeout(toastTimerRef.current);
      toastTimerRef.current = setTimeout(() => setToast(null), 3200);
      showHint("Boa! Jogue a linha de novo quando quiser.");
    } catch {
      stopFishing();
      showHint("Sem conexão para fisgar o peixe.");
    }
  }, [appendChat, clearFishTimers, me.username, router, showHint, stopFishing]);

  const walkTo = useCallback((target: Tile) => {
    const steps = findPath(posRef.current, target);
    if (!steps.length) return false;
    routeRef.current = { path: [posRef.current, ...steps], startedAt: performance.now() };
    stateRef.current = "walk";
    return true;
  }, []);

  const startFishing = useCallback(
    (water: Tile) => {
      stopFishing();
      const shore = nearestShore(posRef.current, water);
      if (!shore) {
        showHint("Chegue mais perto da água para pescar.");
        return;
      }
      if (shore.x === posRef.current.x && shore.y === posRef.current.y) {
        castLine();
        return;
      }
      if (!walkTo(shore)) {
        showHint("Não achei caminho até a margem.");
        return;
      }
      pendingFishRef.current = water;
      showHint("Indo até a margem...");
    },
    [castLine, showHint, stopFishing, walkTo],
  );

  const handleTileClick = useCallback(
    (x: number, y: number) => {
      if (biteRef.current) {
        void catchFish();
        return;
      }
      if (isWater(x, y)) {
        startFishing({ x, y });
        return;
      }
      if (!isWalkable(x, y)) return;
      pendingFishRef.current = null;
      if (stateRef.current !== "idle") stopFishing();
      walkTo({ x, y });
    },
    [catchFish, startFishing, stopFishing, walkTo],
  );

  const fishButton = useCallback(() => {
    if (biteRef.current) {
      void catchFish();
      return;
    }
    if (stateRef.current === "fish") {
      stopFishing("Recolhi a linha.");
      showHint(DEFAULT_HINT);
      return;
    }
    const water = waterNear(posRef.current);
    if (!water) {
      showHint("Não tem água por aqui. Vá até a margem.");
      return;
    }
    startFishing(water);
  }, [catchFish, showHint, startFishing, stopFishing]);

  const sendChat = useCallback(
    (event: React.FormEvent) => {
      event.preventDefault();
      const text = chatText.trim();
      if (!text) return;
      pendingChatRef.current = text;
      myBubbleRef.current = { text, at: Date.now() };
      appendChat(me.username, text);
      setChatText("");
    },
    [appendChat, chatText, me.username],
  );

  const toggleAfk = useCallback(async () => {
    const next = !afk;
    try {
      const response = await fetch("/api/afk/toggle", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ enabled: next }),
      });
      if (!response.ok) return;
      setAfk(next);
      afkRef.current = next;
      if (next) {
        stateRef.current = "fish";
        fishAtRef.current = Date.now();
        setFishing(true);
        showHint("Pesca AFK ativada. Você continua pescando mesmo offline.", 0);
      } else {
        stateRef.current = "idle";
        fishAtRef.current = null;
        setFishing(false);
        showHint("Pesca AFK desativada.");
      }
    } catch {
      showHint("Não foi possível mudar a pesca AFK.");
    }
  }, [afk, showHint]);

  const logout = useCallback(async () => {
    try {
      await fetch("/api/auth/logout", { method: "POST" });
    } finally {
      router.replace("/login");
      router.refresh();
    }
  }, [router]);

  // loop de animação
  useEffect(() => {
    let raf = 0;
    let last = 0;
    const loop = (time: number) => {
      raf = requestAnimationFrame(loop);
      if (time - last < 32) return;
      last = time;

      const route = routeRef.current;
      if (route) {
        const index = Math.floor((time - route.startedAt) / STEP_MS);
        const steps = route.path.length - 1;
        if (index >= steps) {
          posRef.current = route.path[route.path.length - 1];
          routeRef.current = null;
          if (stateRef.current === "walk") stateRef.current = "idle";
          const water = pendingFishRef.current;
          pendingFishRef.current = null;
          if (water) castLine();
        } else if (index >= 0) {
          posRef.current = route.path[index];
        }
      }
      setFrame((value) => (value + 1) % 100000);
    };
    raf = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(raf);
  }, [castLine]);

  // loop de rede
  const applyPeersRef = useRef<((rows: unknown) => void) | null>(null);

  useEffect(() => {
    applyPeersRef.current = (raw: unknown) => {
      const rows = Array.isArray(raw) ? (raw as Record<string, unknown>[]) : [];
      const receivedAt = Date.now();
      const list: Peer[] = [];

      for (const row of rows) {
        const id = Number(row.id);
        if (!Number.isFinite(id) || id === me.id) continue;
        const look = normalizeLook(row.look) as LookLike;
        const peer: Peer = {
          id,
          username: String(row.username ?? "anônimo"),
          look,
          x: Number(row.x) || 0,
          y: Number(row.y) || 0,
          path: parsePath(row.path),
          pathAgeMs: Number(row.pathAgeMs) || 0,
          dir: Number(row.dir) || 4,
          state: (row.state === "fish" ? "fish" : row.state === "walk" ? "walk" : "idle") as PlayerState,
          fishAgeMs: row.fishAgeMs === null || row.fishAgeMs === undefined ? null : Number(row.fishAgeMs),
          chat: typeof row.chat === "string" ? row.chat : null,
          chatAgeMs: row.chatAgeMs === null || row.chatAgeMs === undefined ? null : Number(row.chatAgeMs),
          chatAt: row.chatAt === null || row.chatAt === undefined ? null : Number(row.chatAt),
          fishCaught: Number(row.fishCaught) || 0,
          receivedAt,
        };
        list.push(peer);

        if (!knownPeersRef.current.has(id)) {
          knownPeersRef.current.set(id, peer.username);
          appendChat("", `${peer.username} entrou no lago.`, true);
        }

        if (peer.chat && peer.chatAgeMs !== null && peer.chatAgeMs < 3000 && peer.chatAt !== null) {
          const chatKey = `${id}:${peer.chatAt}`;
          if (!seenChatRef.current.has(chatKey)) {
            seenChatRef.current.set(chatKey, true);
            appendChat(peer.username, peer.chat);
          }
        }
      }

      const alive = new Set(list.map((peer) => peer.id));
      for (const [id, name] of [...knownPeersRef.current.entries()]) {
        if (!alive.has(id)) {
          knownPeersRef.current.delete(id);
          appendChat("", `${name} saiu do lago.`, true);
        }
      }
      if (seenChatRef.current.size > 300) seenChatRef.current.clear();

      setPeers(list);
      setConnecting(false);
    };
  }, [appendChat, me.id]);

  useEffect(() => {
    let active = true;
    let timer: ReturnType<typeof setTimeout> | null = null;

    const tick = async () => {
      const route = routeRef.current;
      const payload = {
        x: posRef.current.x,
        y: posRef.current.y,
        path: route ? route.path : [],
        pathAgeMs: route ? Math.min(120000, performance.now() - route.startedAt) : 0,
        dir: dirRef.current,
        state: afkRef.current && stateRef.current !== "walk" ? "fish" : stateRef.current,
        fishAgeMs: fishAtRef.current ? Date.now() - fishAtRef.current : null,
        chat: pendingChatRef.current,
      };
      pendingChatRef.current = null;

      try {
        const response = await fetch("/api/room/tick", {
          method: "POST",
          headers: { "content-type": "application/json" },
          body: JSON.stringify(payload),
        });
        if (response.status === 401) {
          window.location.href = "/login";
          return;
        }
        if (response.ok) {
          const data = (await response.json()) as { players?: unknown };
          if (!active) return;
          applyPeersRef.current?.(data.players);
        }
      } catch {
        // tenta de novo no próximo tick
      }
      if (active) timer = setTimeout(tick, 380);
    };

    void tick();
    return () => {
      active = false;
      if (timer) clearTimeout(timer);
    };
  }, []);

  // atalhos de teclado
  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.target instanceof HTMLInputElement) return;
      if (event.key === "Enter") {
        event.preventDefault();
        chatInputRef.current?.focus();
      }
      if (event.key === " " && biteRef.current) {
        event.preventDefault();
        void catchFish();
      }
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

  const furnitureNodes = useMemo(
    () =>
      FURNITURE.map((item) => ({
        depth: item.x + item.y,
        node: <FurnitureItem key={`${item.type}-${item.x}-${item.y}`} {...item} />,
      })),
    [],
  );

  // monta os atores do frame
  const nowPerf = performance.now();
  const nowDate = Date.now();
  const actors: ActorView[] = [];

  const ownRoute = routeRef.current;
  const ownPos = ownRoute
    ? walkPosition(ownRoute.path, nowPerf - ownRoute.startedAt)
    : { x: posRef.current.x, y: posRef.current.y, walking: false, flip: false };
  const ownPoint = project(ownPos.x, ownPos.y);
  const ownBubble = myBubbleRef.current;
  const ownBubbleAge = ownBubble ? nowDate - ownBubble.at : Infinity;

  actors.push({
    id: me.id,
    username: me.username,
    look: me.look,
    sx: ownPoint.sx,
    sy: ownPoint.sy,
    depth: ownPos.x + ownPos.y,
    walking: ownPos.walking,
    flip: ownPos.flip,
    phase: (nowPerf % 520) / 520,
    state: stateRef.current,
    bubble:
      ownBubble && ownBubbleAge < BUBBLE_MS
        ? { text: ownBubble.text, alpha: ownBubbleAge > BUBBLE_MS - 1000 ? (BUBBLE_MS - ownBubbleAge) / 1000 : 1 }
        : null,
    isMe: true,
    water:
      stateRef.current === "fish"
        ? (() => {
            const water = waterNear({ x: Math.round(ownPos.x), y: Math.round(ownPos.y) }, 4);
            return water ? project(water.x, water.y) : null;
          })()
        : null,
  });

  for (const peer of peers) {
    const age = peer.pathAgeMs + (nowDate - peer.receivedAt);
    const position =
      peer.path.length > 0
        ? walkPosition(peer.path, age)
        : { x: peer.x, y: peer.y, walking: false, flip: false };
    const point = project(position.x, position.y);
    const chatAge = peer.chatAgeMs === null ? Infinity : peer.chatAgeMs + (nowDate - peer.receivedAt);
    actors.push({
      id: peer.id,
      username: peer.username,
      look: peer.look,
      sx: point.sx,
      sy: point.sy,
      depth: position.x + position.y,
      walking: position.walking,
      flip: position.flip,
      phase: (nowPerf % 520) / 520,
      state: peer.state,
      bubble:
        peer.chat && chatAge < BUBBLE_MS
          ? { text: peer.chat, alpha: chatAge > BUBBLE_MS - 1000 ? (BUBBLE_MS - chatAge) / 1000 : 1 }
          : null,
      isMe: false,
      water:
        peer.state === "fish"
          ? (() => {
              const water = waterNear({ x: Math.round(position.x), y: Math.round(position.y) }, 4);
              return water ? project(water.x, water.y) : null;
            })()
          : null,
    });
  }

  return (
    <div className="game">
      <header className="topbar">
        <div className="brand">FISHY</div>
        <div className="crumb">
          <span className="dot" />
          Lago dos Pinheiros · {peers.length + 1} online
        </div>
        <div className="topbar-spacer" />
        <div className="me-chip">
          <div className="head-figure">
            <AvatarHead look={me.look} />
          </div>
          <div>
            <div className="name">{me.username}</div>
            <div className="fish">
              <span aria-hidden>🐟</span> {myFish} {myFish === 1 ? "peixe" : "peixes"}
            </div>
          </div>
        </div>
        <button type="button" className="btn btn-small" onClick={logout}>
          Sair
        </button>
      </header>

      <main className="game-main">
        <section className="stage">
          <div className="stage-inner">
            <RoomStatic onTileClick={handleTileClick} />
            <Entities actors={actors} furniture={furnitureNodes} />
          </div>

          <div className="room-badge">
            <span className="room-badge-ico" aria-hidden>
              <svg viewBox="0 0 16 16" width="16" height="16">
                <path d="M8 1 L15 7 L13 7 L13 14 L10 14 L10 9 L6 9 L6 14 L3 14 L3 7 L1 7 Z" fill="#ffd479" stroke="#3a2410" strokeWidth="1" />
              </svg>
            </span>
            <span className="room-badge-text">
              <strong>Lago dos Pinheiros</strong>
              <em>Sala pública · pescaria</em>
            </span>
          </div>

          {toast ? (
            <div className="toast" key={toast.id}>
              {toast.text}
            </div>
          ) : null}

          <div className={bite ? "hint-bar bite" : "hint-bar"}>
            {bite ? "PUXE! Clique na tela agora!" : hint}
          </div>

          {connecting ? <div className="connecting">Entrando no lago...</div> : null}
        </section>

        <aside className="side">
          <div className="window players">
            <div className="window-head">
              <span>No lago</span>
              <span className="count">{peers.length + 1}</span>
            </div>
            <ul className="player-list scroll-thin">
              <li className="player-row">
                <span className="avatar-mini">
                  <AvatarHead look={me.look} />
                </span>
                <span className="pname">{me.username}</span>
                <span className="you">você</span>
                <span className="pfish">🐟 {myFish}</span>
              </li>
              {peers.map((peer) => (
                <li className="player-row" key={peer.id}>
                  <span className="avatar-mini">
                    <AvatarHead look={peer.look} />
                  </span>
                  <span className="pname">{peer.username}</span>
                  <span className="pfish">🐟 {peer.fishCaught}</span>
                </li>
              ))}
            </ul>
          </div>

          <div className="window chat">
            <div className="window-head">
              <span>Chat do lago</span>
              <span className="count">ao vivo</span>
            </div>
            <div className="chat-log scroll-thin" ref={chatLogRef}>
              {chatLog.map((entry) => (
                <p key={entry.key} className={entry.system ? "chat-line system" : "chat-line"}>
                  {entry.system ? (
                    entry.text
                  ) : (
                    <>
                      <span className="who">{entry.who}</span>
                      {entry.text}
                    </>
                  )}
                </p>
              ))}
            </div>
          </div>
        </aside>
      </main>

      <footer className="toolbar">
        <form className="chat-input" onSubmit={sendChat}>
          <input
            ref={chatInputRef}
            className="field"
            value={chatText}
            onChange={(event) => setChatText(event.target.value)}
            placeholder="Diga algo no lago..."
            maxLength={70}
            aria-label="Mensagem do chat"
          />
          <button type="submit" className="btn btn-primary btn-small">
            Enviar
          </button>
        </form>
        <button type="button" className="btn btn-primary" onClick={() => chatInputRef.current?.focus()}>
          Falar
        </button>
        <button type="button" className={afk ? "btn btn-primary" : "btn"} onClick={toggleAfk}>
          {afk ? "AFK on" : "AFK off"}
        </button>
        <button type="button" className="btn btn-blue" onClick={fishButton}>
          {bite ? "Puxar!" : fishing ? "Recolher" : "Pescar"}
        </button>
        <span className="toolbar-tip">enter fala · clique na água pesca</span>
      </footer>
    </div>
  );
}
