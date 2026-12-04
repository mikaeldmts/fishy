"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  BITE_MAX_MS,
  BITE_MIN_MS,
  BITE_WINDOW_MS,
  STEP_MS,
  VIEWBOX,
  directionBetween,
  findPath,
  ghostTile,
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
import { avatarDataUri } from "@/lib/habbo/avatar";
import { RARITY_LABEL, biomeOf, baitOf, catchIntervalMs, rodOf, type Item } from "@/lib/items";
import type { AchievementView, AfkDigest, CollectiveEvent, Ghost, Player } from "@/lib/player";
import { EVENT_GOLDEN_FISH, lakeUpgrade, levelProgress } from "@/lib/progress";
import { useFishingRoom } from "@/hooks/useFishingRoom";
import IsoRoom, { type RoomActor } from "./IsoRoom";
import { HabboAvatar } from "./HabboAvatar";
import ItemIcon from "./ItemIcon";
import Wardrobe from "./Wardrobe";
import Backpack, { type BackpackFish } from "./Backpack";
import Shop from "./Shop";
import Fisherman from "./Fisherman";
import AfkDigestModal from "./AfkDigestModal";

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
type Modal = "none" | "wardrobe" | "backpack" | "shop" | "fisherman" | "digest" | "achievements";

type CatchCard = {
  id: number;
  item: Pick<Item, "key" | "name" | "shape" | "palette" | "rarity" | "kind" | "description">;
  size: number;
  value: number;
  xp: number;
  multiplier: number;
};

const DEFAULT_HINT = "Clique no chão para andar · na água para pescar · Enter abre o chat";
const BUBBLE_MS = 9000;
const AFK_POLL_MS = 25_000;

function walkingPosition(path: Tile[], ageMs: number) {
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
  return { x: a.x + (b.x - a.x) * t, y: a.y + (b.y - a.y) * t, walking: true };
}

function actionToAvatar(action: PlayerAction): AvatarAction {
  if (action === "walk") return "wlk";
  if (action === "sit") return "sit";
  if (action === "fish" || action === "afk") return "crr";
  return "std";
}

function waterNear(tile: Tile, radius = 4): Tile | null {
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

function countdown(iso: string): string {
  const diff = new Date(iso).getTime() - Date.now();
  if (diff <= 0) return "encerrado";
  const hours = Math.floor(diff / 3_600_000);
  const minutes = Math.floor((diff % 3_600_000) / 60_000);
  return hours > 0 ? `${hours}h ${minutes}min` : `${minutes}min`;
}

function formatSince(iso: string | null): string {
  if (!iso) return "agora";
  const minutes = Math.max(1, Math.round((Date.now() - new Date(iso).getTime()) / 60_000));
  if (minutes < 60) return `${minutes} min`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `${hours}h`;
  return `${Math.floor(hours / 24)}d`;
}

/** Posição (%) de um tile dentro do palco — usada pelos objetos clicáveis do cenário. */
function sceneSpot(x: number, y: number) {
  const point = project(x, y);
  return {
    left: `${((point.sx - VIEWBOX.x) / VIEWBOX.w) * 100}%`,
    top: `${((point.sy - VIEWBOX.y) / VIEWBOX.h) * 100}%`,
  };
}

/** Objeto do cenário que abre um painel (coleção, mercado, visual). */
function SceneSpot({
  label,
  hint,
  tone,
  spot,
  onClick,
  children,
}: {
  label: string;
  hint: string;
  tone: string;
  spot: { left: string; top: string };
  onClick: () => void;
  children: React.ReactNode;
}) {
  return (
    <button
      type="button"
      className={`hb-spot is-${tone}`}
      style={spot}
      onClick={onClick}
      title={hint}
      aria-label={hint}
    >
      <span className="hb-spot-art" aria-hidden>
        {children}
      </span>
      <span className="hb-spot-tag">{label}</span>
    </button>
  );
}

function CrateProp() {
  return (
    <svg viewBox="0 0 24 26" width="46" height="50" shapeRendering="crispEdges">
      <ellipse cx="12" cy="24" rx="10" ry="2.4" fill="#04121c" opacity="0.26" />
      <path d="M9 13 L11 6 L16 6 L14 13 Z" fill="#8fd0e6" stroke="#22414f" strokeWidth="1" />
      <path d="M9 13 L6 9 L7.4 13 Z" fill="#6fb8d4" stroke="#22414f" strokeWidth="1" />
      <circle cx="12.6" cy="9" r="0.8" fill="#12303c" />
      <rect x="2" y="12" width="20" height="12" fill="#b07a44" stroke="#3b2412" strokeWidth="1.4" />
      <rect x="2" y="12" width="20" height="3" fill="#c99257" />
      <rect x="3" y="16.2" width="18" height="1.3" fill="#7a4c25" />
      <rect x="3" y="20.4" width="18" height="1.3" fill="#7a4c25" />
      <rect x="10" y="12" width="4" height="12" fill="#9c6a37" opacity="0.6" />
    </svg>
  );
}

function MarketProp() {
  return (
    <svg viewBox="0 0 30 30" width="52" height="52" shapeRendering="crispEdges">
      <ellipse cx="15" cy="28" rx="13" ry="2.4" fill="#04121c" opacity="0.26" />
      <rect x="4" y="4" width="2" height="10" fill="#7a4c25" />
      <rect x="24" y="4" width="2" height="10" fill="#7a4c25" />
      <path d="M2 8 H28 L25 13 H5 Z" fill="#f2705f" stroke="#4d1009" strokeWidth="1.3" />
      <path d="M8 8 h4 l-1 5 H7 Z" fill="#fff6d9" />
      <path d="M17 8 h4 l-1 5 h-4 Z" fill="#fff6d9" />
      <path d="M2 8 H28" stroke="#ffb4a8" strokeWidth="1.2" />
      <rect x="4" y="13" width="2.4" height="12" fill="#8a5a2c" />
      <rect x="23.6" y="13" width="2.4" height="12" fill="#8a5a2c" />
      <circle cx="10.4" cy="18.6" r="2.6" fill="#ffe9a8" stroke="#8a5c00" strokeWidth="0.9" />
      <circle cx="15" cy="19" r="2.1" fill="#ffe9a8" stroke="#8a5c00" strokeWidth="0.9" />
      <circle cx="19.6" cy="18.6" r="2.6" fill="#ffe9a8" stroke="#8a5c00" strokeWidth="0.9" />
      <rect x="2" y="21" width="26" height="7" fill="#c08b51" stroke="#3b2412" strokeWidth="1.3" />
      <rect x="2" y="21" width="26" height="2" fill="#d9a468" />
    </svg>
  );
}

function WardrobeProp() {
  return (
    <svg viewBox="0 0 22 28" width="44" height="56" shapeRendering="crispEdges">
      <ellipse cx="11" cy="26" rx="9" ry="2" fill="#04121c" opacity="0.26" />
      <rect x="3" y="5" width="16" height="21" fill="#c08b51" stroke="#3b2412" strokeWidth="1.3" />
      <rect x="4" y="6" width="6.6" height="19" fill="#d9a468" />
      <rect x="11.4" y="6" width="6.6" height="19" fill="#c99257" />
      <rect x="10.4" y="5" width="1.2" height="21" fill="#7a4c25" />
      <circle cx="9" cy="15.4" r="0.9" fill="#3b2412" />
      <circle cx="13" cy="15.4" r="0.9" fill="#3b2412" />
      <path d="M4 4 Q11 -2 18 4 Z" fill="#4a7fb5" stroke="#20415f" strokeWidth="1.1" />
      <rect x="3" y="3.4" width="16" height="1.6" fill="#6ea3cf" />
    </svg>
  );
}

export default function Game({
  me,
  backpack: initialBackpack,
  ghosts: initialGhosts,
  event: initialEvent,
  achievements,
}: {
  me: Player;
  backpack: BackpackFish[];
  ghosts: Ghost[];
  event: CollectiveEvent;
  achievements: AchievementView[];
}) {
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

  const [player, setPlayer] = useState<Player>(me);
  const [backpack, setBackpack] = useState<BackpackFish[]>(initialBackpack);
  const [ghosts, setGhosts] = useState<Ghost[]>(initialGhosts);
  const [event, setEvent] = useState<CollectiveEvent>(initialEvent);
  const [board, setBoard] = useState<AchievementView[]>(achievements);
  const [modal, setModal] = useState<Modal>(me.afkDigest && !me.afkDigest.collected ? "digest" : "none");
  const [digest, setDigest] = useState<AfkDigest | null>(me.afkDigest);
  const [chatText, setChatText] = useState("");
  const [hint, setHint] = useState(DEFAULT_HINT);
  const [phase, setPhase] = useState<Phase>("idle");
  const [toasts, setToasts] = useState<{ id: number; text: string; tone?: string }[]>([]);
  const [catchCard, setCatchCard] = useState<CatchCard | null>(null);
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
  const toastKeyRef = useRef(1);
  const biteTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const escapeTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const hintTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const catchCardTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const chatInputRef = useRef<HTMLInputElement>(null);
  const chatLogRef = useRef<HTMLDivElement>(null);
  const afkRef = useRef(me.afkFishing);
  const playerRef = useRef(player);
  playerRef.current = player;

  const figure = player.figure;
  const afk = player.afkFishing;
  const lake = lakeUpgrade(player.lakeLevel);
  const nextLake = lakeUpgrade(player.lakeLevel + 1);
  const rod = rodOf(player.rod);
  const bait = baitOf(player.bait);
  const biome = biomeOf(player.biome);
  const level = levelProgress(player.xp);
  const intervalSeconds = Math.round(catchIntervalMs(player.rod, player.bait) / 1000);

  const goPhase = useCallback((next: Phase) => {
    phaseRef.current = next;
    setPhase(next);
  }, []);

  const appendChat = useCallback((who: string, text: string, system = false) => {
    setChatLog((log) => [...log.slice(-80), { key: logKeyRef.current++, who, text, system }]);
  }, []);

  const pushBubble = useCallback((playerId: string, text: string) => {
    setBubbles((list) =>
      [...list.slice(-14), { key: `${playerId}-${Date.now()}-${Math.random()}`, playerId, text, at: Date.now() }].slice(
        -24,
      ),
    );
  }, []);

  const showToast = useCallback((text: string, tone?: string) => {
    const id = toastKeyRef.current++;
    setToasts((list) => [...list.slice(-3), { id, text, tone }]);
    setTimeout(() => setToasts((list) => list.filter((toast) => toast.id !== id)), 4200);
  }, []);

  const showHint = useCallback((text: string, resetAfter = 5200) => {
    setHint(text);
    if (hintTimerRef.current) clearTimeout(hintTimerRef.current);
    hintTimerRef.current = resetAfter > 0 ? setTimeout(() => setHint(DEFAULT_HINT), resetAfter) : null;
  }, []);

  const clearFishTimers = useCallback(() => {
    if (biteTimerRef.current) clearTimeout(biteTimerRef.current);
    if (escapeTimerRef.current) clearTimeout(escapeTimerRef.current);
    biteTimerRef.current = null;
    escapeTimerRef.current = null;
  }, []);

  const applyPlayer = useCallback(
    (next: Player | null | undefined) => {
      if (!next) return;
      const previousLevel = playerRef.current.level;
      setPlayer(next);
      // O resumo de AFK continua crescendo enquanto o jogador está na sala:
      // sem isto o botão "Coletar" nunca aparecia sem recarregar a página.
      if (next.afkDigest && !next.afkDigest.collected) {
        setDigest(next.afkDigest);
      }
      if (next.level > previousLevel) {
        showToast(`Nível ${next.level}! ${next.levelTitle}`, "level");
      }
    },
    [showToast],
  );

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
      goPhase("waiting");
      room.setAction(afkRef.current ? "afk" : "fish", { dir: face, x: shore.x, y: shore.y });
      showHint("Linha na água… espera o bote.", 0);

      const speed = catchIntervalMs(playerRef.current.rod, playerRef.current.bait) / 9000;
      const wait = (BITE_MIN_MS + Math.random() * (BITE_MAX_MS - BITE_MIN_MS)) / Math.max(0.6, speed);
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
    room.setAction(afkRef.current ? "afk" : "idle", { dir: dirRef.current, x: shore.x, y: shore.y });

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
        catch?: CatchCard["item"] & { size: number; value: number; xp: number; multiplier: number };
        player?: Player;
        awards?: { name: string; pearls: number; emoji: string }[];
        event?: CollectiveEvent | null;
        error?: string;
      };
      if (!data.catch) {
        showHint(data.error ?? "A linha voltou vazia.");
        return;
      }

      const caught = data.catch;
      const card: CatchCard = {
        id: Date.now(),
        item: {
          key: caught.key,
          name: caught.name,
          shape: caught.shape,
          palette: caught.palette,
          rarity: caught.rarity,
          kind: caught.kind,
          description: caught.description,
        },
        size: caught.size,
        value: caught.value,
        xp: caught.xp,
        multiplier: caught.multiplier,
      };

      setCatchCard(card);
      if (catchCardTimerRef.current) clearTimeout(catchCardTimerRef.current);
      catchCardTimerRef.current = setTimeout(() => setCatchCard(null), 4500);

      const message =
        caught.size > 0
          ? `Peguei um ${caught.name} de ${caught.size} cm!`
          : `Achei: ${caught.name}!`;
      pushBubble(myId, message);
      appendChat(me.username, message);

      if (data.player) applyPlayer(data.player);
      if (data.event) setEvent(data.event);
      for (const award of data.awards ?? []) {
        showToast(`${award.emoji} ${award.name} · +${award.pearls} pérolas`, "pearl");
      }

      setBackpack((list) =>
        [
          {
            id: `local-${Date.now()}`,
            itemKey: caught.key,
            fishName: caught.name,
            size: caught.size,
            color: caught.palette[0],
            rarity: caught.rarity,
            value: caught.value,
            caughtAt: new Date().toISOString(),
            source: "manual",
          },
          ...list,
        ].slice(0, 80),
      );

      if (caught.rarity === "legendary" || caught.rarity === "treasure") {
        const announcement =
          caught.rarity === "legendary"
            ? `🐙 ${me.username} fisgou um LENDÁRIO: ${caught.name}!`
            : `🗝️ ${me.username} encontrou ${caught.name} no fundo do lago!`;
        room.sendMessage(announcement);
        appendChat("", announcement, true);
        showHint("Isso vai virar história no píer.", 6000);
      } else if (caught.rarity === "rare") {
        showHint("Peixe raro! Todo o lago viu.", 6000);
      } else {
        showHint("Boa! Jogue a linha de novo quando quiser.");
      }
    } catch {
      showHint("Sem conexão para fisgar o peixe.");
    }
  }, [appendChat, applyPlayer, clearFishTimers, goPhase, me.username, myId, pushBubble, room, router, showHint, showToast]);

  const startFishing = useCallback(
    (water: Tile) => {
      clearFishTimers();
      goPhase("idle");
      const shore = nearestShore(tileRef.current, water);
      if (!shore) {
        room.setAction("idle", { dir: dirRef.current, x: tileRef.current.x, y: tileRef.current.y });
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
    [beginCast, clearFishTimers, goPhase, room, showHint, walkTo],
  );

  const sitDown = useCallback(
    (seat: Tile) => {
      clearFishTimers();
      goPhase("idle");
      const face = directionBetween(seat, { x: seat.x - 1, y: seat.y - 1 });
      dirRef.current = face;
      actionRef.current = "sit";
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

  const fetchStatus = useCallback(async () => {
    try {
      const response = await fetch("/api/afk/status");
      if (!response.ok) return;
      const data = (await response.json()) as {
        player?: Player;
        ghosts?: Ghost[];
        event?: CollectiveEvent;
        awards?: { key: string; name: string; pearls: number; emoji: string }[];
      };
      if (data.player) applyPlayer(data.player);
      if (data.ghosts) setGhosts(data.ghosts);
      if (data.event) setEvent(data.event);
      if (data.awards?.length) {
        setBoard((list) =>
          list.map((entry) =>
            data.awards?.some((award) => award.key === entry.key) ? { ...entry, unlocked: true } : entry,
          ),
        );
        for (const award of data.awards) {
          showToast(`${award.emoji} ${award.name} · +${award.pearls} pérolas`, "pearl");
        }
      }
    } catch {
      /* silencioso: o modo solo continua funcionando */
    }
  }, [applyPlayer, showToast]);

  const toggleAfk = useCallback(async () => {
    const next = !afkRef.current;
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
      const data = (await response.json()) as {
        afk: boolean;
        player: Player;
        ghosts: Ghost[];
        event: CollectiveEvent;
      };
      clearFishTimers();
      goPhase("idle");
      applyPlayer(data.player);
      setGhosts(data.ghosts ?? []);
      setEvent(data.event ?? event);
      afkRef.current = data.afk;

      const water = waterNear(tileRef.current, 4);
      if (data.afk) {
        actionRef.current = "crr";
        if (water) {
          const shore = nearestShore(tileRef.current, water) ?? tileRef.current;
          const face = directionBetween(shore, water);
          dirRef.current = face;
          room.setAction("afk", { dir: face, x: shore.x, y: shore.y });
        } else {
          room.setAction("afk", { dir: dirRef.current, x: tileRef.current.x, y: tileRef.current.y });
        }
        showHint(
          `Pesca AFK ligada: ${intervalSeconds}s por fisgada, mesmo com o jogo fechado.`,
          7000,
        );
        showToast("Linha na água. Pode ir viver sua vida.", "afk");
      } else {
        actionRef.current = "std";
        room.setAction("idle", { dir: dirRef.current, x: tileRef.current.x, y: tileRef.current.y });
        showHint("Pesca AFK desligada.");
      }
    } catch {
      showHint("Não foi possível mudar a pesca AFK.");
    }
  }, [applyPlayer, clearFishTimers, event, goPhase, intervalSeconds, room, showHint, showToast]);

  const collectAfk = useCallback(async () => {
    try {
      const response = await fetch("/api/afk/collect", { method: "POST" });
      const data = (await response.json()) as { digest?: AfkDigest | null; player?: Player };
      if (data.player) applyPlayer(data.player);
      const collected = data.digest;
      if (collected && collected.catches > 0) {
        showToast(`+${collected.catches} peixes · +${collected.coins} conchas coletados`, "afk");
        appendChat("", `Você coletou ${collected.catches} peixes do período AFK.`, true);
      }
      setDigest(null);
      setModal("none");
    } catch {
      showHint("Não consegui coletar agora.");
    }
  }, [appendChat, applyPlayer, showHint, showToast]);

  const saveFigure = useCallback(
    async (next: string) => {
      setPlayer((current) => ({ ...current, figure: next }));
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

  const sendChat = useCallback(
    (event: React.FormEvent) => {
      event.preventDefault();
      const text = chatText.trim();
      if (!text) return;
      if (room.sendMessage(text)) {
        pushBubble(myId, text);
        appendChat(me.username, text);
      } else {
        showHint("Chat offline: configure o Firebase para falar com o lago.");
      }
      setChatText("");
    },
    [appendChat, chatText, me.username, myId, pushBubble, room, showHint],
  );

  // loop de animação (posições + frames dos avatares)
  // Enquanto alguém anda, interpola em ~30 fps para o passo ficar macio;
  // parado, cai para ~8 fps e economiza CPU/bateria.
  useEffect(() => {
    let raf = 0;
    let last = 0;
    const loop = (time: number) => {
      raf = requestAnimationFrame(loop);

      let moving = routeRef.current !== null;
      if (!moving) {
        for (const motion of peersRef.current.values()) {
          if (motion.path.length) {
            moving = true;
            break;
          }
        }
      }
      if (time - last < (moving ? 33 : 120)) return;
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

    for (const peer of Object.values(room.players)) {
      if (peer.id === myId) continue;
      if (!Number.isFinite(peer.x) || !Number.isFinite(peer.y)) continue;
      seen.add(peer.id);
      const target = { x: Math.trunc(peer.x), y: Math.trunc(peer.y) };
      const existing = peersRef.current.get(peer.id);

      if (!existing) {
        peersRef.current.set(peer.id, {
          tile: target,
          path: [],
          startedAt: now,
          dir: peer.dir,
          action: peer.action,
          name: peer.name,
          figure: peer.figure,
        });
        continue;
      }

      existing.name = peer.name;
      existing.figure = peer.figure;
      existing.action = peer.action;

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
      if (!existing.path.length) existing.dir = peer.dir;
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

  // AFK vivo: enquanto a aba está aberta, acumula e atualiza o lago
  useEffect(() => {
    if (!afk) return;
    const interval = setInterval(() => void fetchStatus(), AFK_POLL_MS);
    const timeout = setTimeout(() => void fetchStatus(), 3000);
    return () => {
      clearInterval(interval);
      clearTimeout(timeout);
    };
  }, [afk, fetchStatus]);

  // fantasmas (AFK de outros jogadores) também atualizam sozinhos
  useEffect(() => {
    const interval = setInterval(() => void fetchStatus(), 60_000);
    return () => clearInterval(interval);
  }, [fetchStatus]);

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
      if (catchCardTimerRef.current) clearTimeout(catchCardTimerRef.current);
    };
  }, [clearFishTimers]);

  useEffect(() => {
    const element = chatLogRef.current;
    if (element) element.scrollTop = element.scrollHeight;
  }, [chatLog]);

  const now = timeRef.current;
  const afkGhosts = ghosts;
  // Um jogador AFK aparece na sala e nos fantasmas: contar uma vez só.
  const onlineIds = new Set<string>(Object.keys(room.players));
  for (const ghost of afkGhosts) {
    if (ghost.id === me.id) continue;
    if (!room.players[String(ghost.id)]) onlineIds.add(`ghost-${ghost.id}`);
  }
  const online = Math.max(1, onlineIds.size);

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
    ? walkingPosition(localRoute.path, now - localRoute.startedAt)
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

  // fantasmas: AFK de outros jogadores, mesmo offline
  for (const ghost of afkGhosts) {
    if (ghost.id === me.id) continue;
    if (room.players[String(ghost.id)]) continue;
    const tile = ghostTile(ghost.id);
    const point = project(tile.x, tile.y);
    actors.push({
      id: `ghost-${ghost.id}`,
      name: ghost.name,
      figure: ghost.figure,
      tile,
      sx: point.sx,
      sy: point.sy,
      depth: tile.x + tile.y + 0.04,
      dir: 4,
      action: "crr",
      afk: true,
      isMe: false,
      ghost: true,
      bubbles: activeBubbles(`ghost-${ghost.id}`),
    });
  }

  for (const [id, motion] of peersRef.current) {
    const position = motion.path.length
      ? walkingPosition(motion.path, now - motion.startedAt)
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

  const pendingDigest = digest && !digest.collected ? digest : null;

  return (
    <div className="hb-game">
      <header className="hb-topbar">
        <Link href="/lake" className="hb-brand">
          <span aria-hidden>🐟</span> FISHY
        </Link>
        <div className="hb-room-title">
          <strong>Lago dos Pinheiros</strong>
          <em>
            {biome.name} · nível {player.lakeLevel} · {online} pescando
          </em>
        </div>

        <div className="hb-level" title={`${level.into} / ${level.need} XP`}>
          <span className="hb-level-num">Lv {level.level}</span>
          <span className="hb-level-bar">
            <i style={{ width: `${level.pct}%` }} />
          </span>
          <em>{level.title}</em>
        </div>

        <div className="hb-topbar-spacer" />

        <div className="hb-wallet">
          <span className="hb-coin" key={`coins-${player.coins}`} title="Conchas">
            <i aria-hidden>🐚</i> {player.coins}
          </span>
          <span className="hb-coin is-pearl" key={`pearls-${player.pearls}`} title="Pérolas">
            <i aria-hidden>◍</i> {player.pearls}
          </span>
        </div>

        <Link href="/rankings" className="hb-btn hb-btn-ghost hb-hide-sm">
          Rankings
        </Link>

        <div className="hb-user">
          <span className="hb-user-head">
            <HabboAvatar figure={figure} headOnly />
          </span>
          <span className="hb-user-text">
            <strong>{me.username}</strong>
            <em>🐟 {player.fishCaught}</em>
          </span>
        </div>
        <button type="button" className="hb-btn hb-btn-ghost" onClick={logout}>
          Sair
        </button>
      </header>

      <div className="hb-eventbar">
        <span className="hb-event-dot" aria-hidden />
        <strong>Lago Coletivo</strong>
        <span>{event.players} pescadores</span>
        <span className="hb-event-sep" aria-hidden />
        <span>fecha em {countdown(event.endsAt)}</span>
        {!event.golden ? (
          <span>
            🐟 {event.totalFish}/{EVENT_GOLDEN_FISH} no caldeirão
          </span>
        ) : null}
        {event.golden ? <b className="hb-event-golden">✨ Cardume Dourado · recompensas x2</b> : null}
        {event.boss ? <b className="hb-event-boss">🐙 Boss do Lago à vista</b> : null}
        <span className="hb-event-spacer" />
        {event.contributors.length ? (
          <span className="hb-event-top">
            top:{" "}
            {event.contributors
              .slice(0, 2)
              .map((entry) => `${entry.name} (${entry.fish})`)
              .join(" · ")}
          </span>
        ) : (
          <span className="hb-event-top">seja o primeiro a doar peixes ao caldeirão</span>
        )}
      </div>

      {room.status === "offline" ? (
        <div className="hb-offline">
          Multiplayer offline: as chaves <code>FIREBASE_*</code> não chegaram ao cliente. Sua pesca, AFK e
          progresso continuam salvos no banco.
        </div>
      ) : null}

      <main className="hb-main">
        <section className="hb-room-wrap">
          <IsoRoom
            actors={actors}
            onTileClick={handleTileClick}
            time={now}
            biome={player.biome}
            lakeLevel={player.lakeLevel}
            houseLevel={player.houseLevel}
            overlay={
              <>
                <button
                  type="button"
                  className="hb-npc"
                  style={sceneSpot(10, 6)}
                  onClick={() => setModal("fisherman")}
                  title="Falar com o Velho Pescador"
                  aria-label="Falar com o Velho Pescador"
                >
                  <span className="hb-npc-body" aria-hidden>
                    <svg viewBox="0 0 20 26" width="58" height="76" shapeRendering="crispEdges">
                      {/* vara de pesca e linha */}
                      <rect x="17.2" y="1" width="1.2" height="19" fill="#a9743f" />
                      <path d="M18.4 1.6 q3.4 4 1.4 8.4" stroke="#d8d2c4" strokeWidth="0.6" fill="none" />
                      <circle cx="19.6" cy="10.2" r="0.9" fill="#f2705f" />
                      {/* balde */}
                      <path d="M0.6 21.4 h3.4 l-0.5 4 H1.1 Z" fill="#9fb4c2" stroke="#3d5460" strokeWidth="0.7" />
                      <rect x="0.6" y="21.4" width="3.4" height="1" fill="#c9d9e2" />
                      {/* botas, calça e camisa xadrez */}
                      <rect x="4" y="22" width="5" height="3.4" rx="0.6" fill="#3b2a1c" />
                      <rect x="11" y="22" width="5" height="3.4" rx="0.6" fill="#3b2a1c" />
                      <rect x="5" y="18.6" width="10" height="4" fill="#33505c" />
                      <rect x="9.4" y="18.6" width="1.2" height="4" fill="#28434e" />
                      <rect x="2.6" y="14.8" width="2" height="4.2" fill="#3f6d78" />
                      <rect x="15.4" y="14.8" width="2" height="4.2" fill="#3f6d78" />
                      <rect x="4.4" y="14.6" width="11.2" height="5" fill="#3f6d78" />
                      <g stroke="#2f5560" strokeWidth="0.5" opacity="0.85">
                        <line x1="6.6" y1="14.6" x2="6.6" y2="19.6" />
                        <line x1="9.6" y1="14.6" x2="9.6" y2="19.6" />
                        <line x1="12.6" y1="14.6" x2="12.6" y2="19.6" />
                        <line x1="4.4" y1="16.4" x2="15.6" y2="16.4" />
                        <line x1="4.4" y1="18.2" x2="15.6" y2="18.2" />
                      </g>
                      <rect x="7.4" y="14.6" width="1.2" height="5" fill="#20343c" />
                      <rect x="11.4" y="14.6" width="1.2" height="5" fill="#20343c" />
                      <rect x="2.6" y="18.6" width="2" height="1.8" fill="#e6bd93" />
                      <rect x="15.4" y="18.6" width="2" height="1.8" fill="#e6bd93" />
                      {/* cabeça */}
                      <rect x="4" y="9" width="1.2" height="2" fill="#d9a67c" />
                      <rect x="14.8" y="9" width="1.2" height="2" fill="#d9a67c" />
                      <rect x="5" y="6.8" width="10" height="6" fill="#e6bd93" />
                      <rect x="6.6" y="8.2" width="2.2" height="1" fill="#d8d2c4" />
                      <rect x="11.2" y="8.2" width="2.2" height="1" fill="#d8d2c4" />
                      <rect x="7" y="9.4" width="1.6" height="1.6" fill="#2b3a44" />
                      <rect x="11.4" y="9.4" width="1.6" height="1.6" fill="#2b3a44" />
                      <rect x="9.2" y="9.2" width="1.8" height="2.6" fill="#d9a67c" />
                      {/* barba e bigode */}
                      <path d="M5 11.4 h10 v4.6 q-5 2.6 -10 0 Z" fill="#efeee6" />
                      <path d="M5 11.4 h10 v1.5 q-5 1.5 -10 0 Z" fill="#fbfaf4" />
                      <rect x="7.2" y="10.6" width="5.6" height="1.7" fill="#fbfaf4" />
                      {/* chapéu de palha */}
                      <rect x="2.6" y="5" width="14.8" height="2" fill="#e8c27a" stroke="#5b3f1c" strokeWidth="0.7" />
                      <rect x="5" y="1.6" width="10" height="3.6" fill="#d9b268" stroke="#5b3f1c" strokeWidth="0.7" />
                      <rect x="5" y="4" width="10" height="1.1" fill="#8a4a2b" />
                    </svg>
                  </span>
                  <span className="hb-npc-tag">Velho Pescador</span>
                </button>

                <SceneSpot
                  label="Coleção"
                  hint="Abrir sua coleção de peixes"
                  tone="crate"
                  spot={sceneSpot(12, 9)}
                  onClick={() => setModal("backpack")}
                >
                  <CrateProp />
                </SceneSpot>

                <SceneSpot
                  label="Mercado"
                  hint="Abrir o mercado do píer"
                  tone="market"
                  spot={sceneSpot(18, 7)}
                  onClick={() => setModal("shop")}
                >
                  <MarketProp />
                </SceneSpot>

                <SceneSpot
                  label="Visual"
                  hint="Abrir o editor de visual"
                  tone="wardrobe"
                  spot={sceneSpot(14, 3)}
                  onClick={() => setModal("wardrobe")}
                >
                  <WardrobeProp />
                </SceneSpot>
              </>
            }
          />

          <div className={phase === "bite" ? "hb-hint is-bite" : "hb-hint"}>{hint}</div>

          {phase === "bite" ? (
            <button type="button" className="hb-bite" onClick={() => void catchFish()}>
              PUXE!
            </button>
          ) : null}

          {catchCard ? (
            <div className={`hb-catch rarity-${catchCard.item.rarity}`} key={catchCard.id}>
              <span className="hb-catch-art">
                <ItemIcon shape={catchCard.item.shape} palette={catchCard.item.palette} size={54} />
              </span>
              <span className="hb-catch-text">
                <b>{catchCard.item.name}</b>
                <em>{RARITY_LABEL[catchCard.item.rarity]}</em>
                <small>
                  {catchCard.size > 0 ? `${catchCard.size} cm · ` : ""}
                  +🐚 {catchCard.value} · +{catchCard.xp} XP
                  {catchCard.multiplier > 1.05 ? ` · mercado x${catchCard.multiplier.toFixed(1)}` : ""}
                </small>
              </span>
            </div>
          ) : null}

          <div className="hb-toasts">
            {toasts.map((toast) => (
              <div key={toast.id} className={`hb-toast ${toast.tone ? `is-${toast.tone}` : ""}`}>
                {toast.text}
              </div>
            ))}
          </div>

          {afk ? (
            <div className="hb-afk-badge">
              <span className="hb-afk-dot" aria-hidden />
              AFK · {intervalSeconds}s por peixe
            </div>
          ) : null}
        </section>

        <aside className="hb-side">
          <div className="hb-panel hb-panel-afk">
            <header className="hb-panel-head">
              <span>Sua linha</span>
              <b>{afk ? "na água" : "recolhida"}</b>
            </header>
            <div className="hb-afk-body">
              <div className="hb-afk-status">
                <span className={afk ? "hb-afk-orb is-on" : "hb-afk-orb"} aria-hidden />
                <div>
                  <strong>{afk ? "Pescando sozinho" : "Você está aqui"}</strong>
                  <em>
                    {afk
                      ? pendingDigest
                        ? `${pendingDigest.catches} peixes esperando coleta`
                        : "acumulando desde a última coleta"
                      : `equipe a linha e saia: ${intervalSeconds}s por fisgada`}
                  </em>
                </div>
              </div>

              <div className="hb-kit">
                <span title={rod.name}>
                  <i aria-hidden>🎣</i> {rod.name.replace("Vara de ", "")}
                </span>
                <span title={bait.name}>
                  <i aria-hidden>🪱</i> {bait.name}
                </span>
              </div>

              <div className="hb-lake-progress">
                <div className="hb-lake-progress-head">
                  <span>{lake.name}</span>
                  <em>
                    {player.lakeLevel >= 7 ? "máximo" : `→ ${nextLake.name}`}
                  </em>
                </div>
                <div className="hb-progress">
                  <i style={{ width: `${Math.min(100, (player.lakeLevel / 7) * 100)}%` }} />
                </div>
                <small>{lake.bonus} · {lake.lines} linha(s)</small>
              </div>

              <div className="hb-afk-actions">
                <button type="button" className={afk ? "hb-btn hb-btn-danger" : "hb-btn hb-btn-primary"} onClick={toggleAfk}>
                  {afk ? "Recolher linha" : "Pescar AFK"}
                </button>
                <button
                  type="button"
                  className="hb-btn"
                  onClick={collectAfk}
                  disabled={!pendingDigest || pendingDigest.catches === 0}
                >
                  Coletar{pendingDigest ? ` (${pendingDigest.catches})` : ""}
                </button>
              </div>
            </div>
          </div>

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
                <span className="hb-player-fish">🐟 {player.fishCaught}</span>
              </li>
              {afkGhosts
                .filter((ghost) => ghost.id !== me.id)
                .slice(0, 6)
                .map((ghost) => (
                  <li key={`g-${ghost.id}`}>
                    <span className="hb-player-head is-ghost">
                      <HabboAvatar figure={ghost.figure} headOnly />
                    </span>
                    <Link href={`/u/${ghost.name}`} className="hb-player-name">
                      {ghost.name}
                    </Link>
                    <span className="hb-badge">AFK {formatSince(ghost.since)}</span>
                  </li>
                ))}
              {Array.from(peersRef.current.entries())
                .slice(0, 6)
                .map(([id, motion]) => (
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
                    {entry.system ? (
                      entry.text
                    ) : (
                      <>
                        <b>{entry.who}</b> {entry.text}
                      </>
                    )}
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
          <button
            type="button"
            className={phase === "bite" ? "hb-tool hb-tool-fish is-bite" : "hb-tool hb-tool-fish"}
            onClick={fishButton}
          >
            <span className="hb-tool-emoji" aria-hidden>
              {phase === "bite" ? "❗" : "🎣"}
            </span>
            <span>{phase === "bite" ? "Puxar!" : phase === "waiting" ? "Recolher" : "Pescar"}</span>
          </button>
          <button type="button" className={afk ? "hb-tool is-on" : "hb-tool"} onClick={toggleAfk}>
            <span className="hb-tool-emoji" aria-hidden>
              🌙
            </span>
            <span>AFK</span>
          </button>
          <button type="button" className="hb-tool" onClick={() => setModal("achievements")}>
            <span className="hb-tool-emoji" aria-hidden>
              🏅
            </span>
            <span>Perfil</span>
          </button>
        </div>
      </footer>

      {modal === "wardrobe" ? (
        <Wardrobe figure={figure} onClose={() => setModal("none")} onSaved={saveFigure} />
      ) : null}

      {modal === "backpack" ? (
        <Backpack
          fish={backpack}
          caught={player.fishCaught}
          pearls={player.pearls}
          onClose={() => setModal("none")}
          onOpenMarket={() => setModal("shop")}
        />
      ) : null}

      {modal === "shop" ? (
        <Shop
          player={player}
          onClose={() => setModal("none")}
          onPlayer={applyPlayer}
          onSalvage={(delta) => setBackpack((list) => list.slice(0, Math.max(0, list.length - delta)))}
          onToast={showToast}
        />
      ) : null}

      {modal === "fisherman" ? (
        <Fisherman
          onClose={() => setModal("none")}
          onPlayer={applyPlayer}
          onToast={showToast}
          onPearls={(boardNext) => setBoard(boardNext)}
        />
      ) : null}

      {modal === "achievements" ? (
        <div className="hb-backdrop" onClick={() => setModal("none")} role="presentation">
          <div
            className="hb-modal hb-profile-modal"
            role="dialog"
            aria-modal="true"
            aria-label="Seu perfil"
            onClick={(event) => event.stopPropagation()}
          >
            <header className="hb-modal-head">
              <h2>Seu perfil de pescador</h2>
              <button type="button" className="hb-close" onClick={() => setModal("none")} aria-label="Fechar">
                ×
              </button>
            </header>
            <div className="hb-profile-body">
              <div className="hb-profile-card">
                <div className="hb-profile-avatar">
                  <HabboAvatar figure={figure} />
                </div>
                <div>
                  <h3>{me.username}</h3>
                  <p>
                    Nível {level.level} · {level.title}
                  </p>
                  <div className="hb-profile-stats">
                    <span>🐟 {player.fishCaught} peixes</span>
                    <span>◍ {player.pearls} pérolas</span>
                    <span>🫶 {player.likes} likes</span>
                    <span>👀 {player.visits} visitas</span>
                  </div>
                  <Link className="hb-btn hb-btn-primary" href={`/u/${me.username}`} target="_blank">
                    Ver perfil público
                  </Link>
                </div>
              </div>

              <h4 className="hb-panel-title">Conquistas</h4>
              <ul className="hb-achievements">
                {board.map((achievement) => (
                  <li key={achievement.key} className={achievement.unlocked ? "is-done" : ""}>
                    <span className="hb-ach-emoji" aria-hidden>
                      {achievement.emoji}
                    </span>
                    <span className="hb-ach-text">
                      <b>{achievement.name}</b>
                      <em>{achievement.description}</em>
                      {!achievement.unlocked ? (
                        <span className="hb-progress hb-progress-sm">
                          <i style={{ width: `${Math.min(100, (achievement.progress / achievement.target) * 100)}%` }} />
                        </span>
                      ) : null}
                    </span>
                    <span className="hb-ach-pearls">◍ {achievement.pearls}</span>
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </div>
      ) : null}

      {modal === "digest" && pendingDigest ? (
        <AfkDigestModal
          digest={pendingDigest}
          onCollect={() => void collectAfk()}
          onClose={() => setModal("none")}
        />
      ) : null}
    </div>
  );
}
