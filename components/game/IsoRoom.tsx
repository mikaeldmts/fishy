"use client";

import { memo, useMemo, type ReactNode } from "react";
import {
  HALF_H,
  HALF_W,
  ROOM_H,
  ROOM_W,
  VIEWBOX,
  VIEWBOX_RATIO,
  isWater,
  project,
  tileKind,
  type Tile,
  type TileKind,
} from "@/lib/room";
import { avatarDataUri, type AvatarAction } from "@/lib/habbo/avatar";
import { biomeOf, type BiomeInfo } from "@/lib/items";
import { FURNITURE, FurnitureItem } from "./Furniture";
import ChatBubble from "./ChatBubble";

export type RoomActor = {
  id: string;
  name: string;
  figure: string;
  tile: Tile;
  sx: number;
  sy: number;
  depth: number;
  dir: number;
  action: AvatarAction;
  afk: boolean;
  isMe: boolean;
  ghost?: boolean;
  bubbles: { key: string; text: string }[];
};

type TileSpec = { x: number; y: number; kind: TileKind; d: string; cx: number; cy: number };

const GROUND_TINT: Record<TileKind, number> = { grass: 0, sand: 1, pier: 2, water: 0 };

function tileDiamond(x: number, y: number) {
  const c = project(x, y);
  return {
    c,
    d: `M${c.sx},${c.sy - HALF_H} L${c.sx + HALF_W},${c.sy} L${c.sx},${c.sy + HALF_H} L${c.sx - HALF_W},${c.sy} Z`,
  };
}

type CloudSpec = { x: number; y: number; scale: number; delay: number; drift: number };

function buildScene() {
  const tiles: TileSpec[] = [];
  const foam: string[] = [];
  const deepFoam: string[] = [];
  const planks: { x1: number; y1: number; x2: number; y2: number }[] = [];
  const posts: { x: number; y: number; h: number }[] = [];
  const grassTufts: { x: number; y: number }[] = [];
  const flowers: { x: number; y: number; color: string; delay: number }[] = [];
  const pebbles: { x: number; y: number; r: number }[] = [];
  const sparkles: { x: number; y: number; delay: number }[] = [];
  const lilies: { x: number; y: number; delay: number }[] = [];
  const waves: { x: number; y: number; delay: number; flip: boolean }[] = [];
  const reflections: { x: number; y: number; w: number; delay: number }[] = [];
  const waterPath: string[] = [];
  const clouds: CloudSpec[] = [
    { x: 0.12, y: 0.1, scale: 1, delay: 0, drift: 1 },
    { x: 0.46, y: 0.05, scale: 0.72, delay: 1.4, drift: 0.7 },
    { x: 0.78, y: 0.14, scale: 1.18, delay: 0.6, drift: 1.2 },
    { x: 0.28, y: 0.24, scale: 0.52, delay: 2.2, drift: 0.55 },
  ];

  for (let y = 0; y < ROOM_H; y++) {
    for (let x = 0; x < ROOM_W; x++) {
      const kind = tileKind(x, y);
      const { c, d } = tileDiamond(x, y);
      tiles.push({ x, y, kind, d, cx: c.sx, cy: c.sy });

      if (kind === "water") {
        waterPath.push(d);
        if (!isWater(x + 1, y)) {
          foam.push(`M${c.sx + HALF_W},${c.sy} L${c.sx},${c.sy + HALF_H}`);
          deepFoam.push(`M${c.sx + HALF_W - 3},${c.sy + 3} L${c.sx},${c.sy + HALF_H + 3}`);
        }
        if (!isWater(x, y + 1)) {
          foam.push(`M${c.sx},${c.sy + HALF_H} L${c.sx - HALF_W},${c.sy}`);
          deepFoam.push(`M${c.sx - 3},${c.sy + HALF_H + 3} L${c.sx - HALF_W - 3},${c.sy + 3}`);
        }
        if ((x * 7 + y * 11) % 4 === 0) sparkles.push({ x: c.sx, y: c.sy, delay: (x + y) % 5 });
        if ((x * 3 + y * 7) % 3 === 0) {
          waves.push({ x: c.sx + ((x * 11) % 10) - 5, y: c.sy + ((y * 5) % 6) - 3, delay: (x + y) % 6, flip: (x + y) % 2 === 0 });
        }
        if ((x * 5 + y * 3) % 9 === 0 && isWater(x + 1, y) && isWater(x, y + 1)) {
          lilies.push({ x: c.sx + 4, y: c.sy - 2, delay: (x + y) % 7 });
        }
        if ((x * 13 + y * 5) % 17 === 0) {
          reflections.push({ x: c.sx, y: c.sy, w: 16 + ((x + y) % 3) * 7, delay: (x + y) % 6 });
        }
      } else if (kind === "pier") {
        planks.push({ x1: c.sx - 26, y1: c.sy - 3, x2: c.sx - 6, y2: c.sy + 7 });
        planks.push({ x1: c.sx + 6, y1: c.sy - 7, x2: c.sx + 26, y2: c.sy + 3 });
        if ((x === 7 || x === 10) && (y === 9 || y === 10)) posts.push({ x: c.sx, y: c.sy, h: 26 });
        if (y === 8 && x === 5) posts.push({ x: c.sx, y: c.sy, h: 30 });
      } else if (kind === "grass") {
        if ((x * 3 + y * 5) % 7 === 0) {
          grassTufts.push({ x: c.sx + ((x * 13) % 14) - 7, y: c.sy + ((y * 7) % 8) - 4 });
        }
        if ((x * 5 + y * 7) % 11 === 0) {
          flowers.push({
            x: c.sx + ((x * 9) % 16) - 8,
            y: c.sy + ((y * 11) % 9) - 4,
            color: ["#ffe27a", "#ffb3c7", "#c7b9ff", "#ffffff"][(x + y) % 4],
            delay: (x + y) % 5,
          });
        }
        if ((x * 11 + y * 3) % 13 === 0) pebbles.push({ x: c.sx + ((x * 7) % 12) - 6, y: c.sy + ((y * 5) % 6) - 3, r: 1.4 + ((x + y) % 3) * 0.6 });
      }
    }
  }

  return {
    tiles,
    foam: foam.join(" "),
    deepFoam: deepFoam.join(" "),
    planks,
    posts,
    grassTufts,
    flowers,
    pebbles,
    sparkles,
    lilies,
    waves,
    reflections,
    waterPath: waterPath.join(" "),
    clouds,
  };
}

const SCENE = buildScene();

/** Cabana do jogador no canto seco do mapa. */
function Cabin({ level }: { level: number }) {
  const base = project(16, 2);
  const x = base.sx - 34;
  const y = base.sy - 104;
  const stone = level >= 5;
  return (
    <g className="hb-cabin">
      {/* chaminé + fumaça */}
      <g>
        <rect x={x + 76} y={y - 30} width={15} height={34} fill="#6d4a30" stroke="#241509" strokeWidth={2} />
        <rect x={x + 76} y={y - 30} width={6} height={34} fill="#8a5f3d" opacity={0.85} />
        <rect x={x + 72} y={y - 33} width={23} height={5} fill="#3e2a1a" stroke="#241509" strokeWidth={1.5} />
        <g className="hb-smoke">
          <circle cx={x + 84} cy={y - 34} r={5} fill="#f7f2e6" opacity={0.5} />
          <circle cx={x + 89} cy={y - 48} r={7} fill="#f7f2e6" opacity={0.34} />
          <circle cx={x + 83} cy={y - 64} r={9} fill="#f7f2e6" opacity={0.2} />
        </g>
      </g>

      {/* fundação de pedra */}
      <rect x={x - 4} y={y + 72} width={104} height={18} rx={3} fill="#8b8377" stroke="#2b1a10" strokeWidth={2.5} />
      <g fill="#a49b8d">
        <rect x={x + 2} y={y + 76} width={14} height={7} rx={2} />
        <rect x={x + 22} y={y + 77} width={18} height={6} rx={2} />
        <rect x={x + 48} y={y + 75} width={13} height={8} rx={2} />
        <rect x={x + 68} y={y + 77} width={16} height={6} rx={2} />
      </g>

      {/* corpo */}
      <rect x={x} y={y} width={96} height={78} rx={3} fill="#a46e42" stroke="#2b1a10" strokeWidth={3} />
      {Array.from({ length: 4 }).map((_, row) => (
        <line
          key={row}
          x1={x + 4}
          y1={y + 16 + row * 18}
          x2={x + 92}
          y2={y + 16 + row * 18}
          stroke="#8a5a33"
          strokeWidth={3}
          opacity={0.9}
        />
      ))}
      <g stroke="#c08b52" strokeWidth={1.2} opacity={0.6}>
        <line x1={x + 12} y1={y + 4} x2={x + 12} y2={y + 20} />
        <line x1={x + 82} y1={y + 22} x2={x + 82} y2={y + 38} />
        <line x1={x + 30} y1={y + 40} x2={x + 30} y2={y + 56} />
      </g>

      {/* telhado em camadas */}
      <path d={`M${x - 14},${y + 6} L${x + 48},${y - 44} L${x + 110},${y + 6} Z`} fill={stone ? "#596a8c" : "#c34d3b"} stroke="#22140c" strokeWidth={3} strokeLinejoin="round" />
      <path d={`M${x - 14},${y + 6} L${x + 48},${y - 44} L${x + 48},${y + 6} Z`} fill={stone ? "#6c7da0" : "#dd7061"} opacity={0.92} />
      {Array.from({ length: 3 }).map((_, row) => (
        <path
          key={`sh-${row}`}
          d={`M${x - 8 + row * 9},${y - 2 + row * 12} L${x + 48},${y - 36 + row * 12} L${x + 104 - row * 9},${y - 2 + row * 12}`}
          fill="none"
          stroke="#22140c"
          strokeWidth={1.3}
          opacity={0.35}
        />
      ))}
      <path d={`M${x + 48},${y - 44} L${x + 48},${y - 54}`} stroke="#3e2a1a" strokeWidth={3} />
      <path d={`M${x + 48},${y - 54} l16,4 l-16,4 Z`} fill="#ffcf5c" stroke="#3e2a1a" strokeWidth={1.4} />

      {/* porta e janela */}
      <rect x={x + 36} y={y + 36} width={26} height={42} rx={3} fill="#5b3a22" stroke="#241509" strokeWidth={2} />
      <rect x={x + 39} y={y + 40} width={20} height={16} rx={2} fill="#7a4e2d" opacity={0.7} />
      <circle cx={x + 57} cy={y + 60} r={2.2} fill="#ffd479" />
      <g className="hb-window-glow">
        <rect x={x + 9} y={y + 38} width={21} height={19} rx={2} fill="#ffe9a8" stroke="#241509" strokeWidth={2} />
        <rect x={x + 9} y={y + 38} width={21} height={6} rx={2} fill="#fff6d4" opacity={0.9} />
        <line x1={x + 19.5} y1={y + 38} x2={x + 19.5} y2={y + 57} stroke="#241509" strokeWidth={1.6} />
        <line x1={x + 9} y1={y + 47.5} x2={x + 30} y2={y + 47.5} stroke="#241509" strokeWidth={1.6} />
      </g>
      {/* floreira */}
      <rect x={x + 7} y={y + 57} width={25} height={6} rx={2} fill="#7a4e2d" stroke="#241509" strokeWidth={1.5} />
      <g fill="#ff9fb6">
        <circle cx={x + 12} cy={y + 55} r={2.4} />
        <circle cx={x + 19} cy={y + 54.4} r={2.1} />
        <circle cx={x + 26} cy={y + 55} r={2.4} />
      </g>

      {/* varanda + luminárias */}
      <rect x={x - 8} y={y + 78} width={112} height={8} rx={2} fill="#b57f45" stroke="#2b1a10" strokeWidth={2} />
      <rect x={x - 8} y={y + 78} width={112} height={3} rx={2} fill="#d9a468" opacity={0.8} />
      {level >= 3 ? (
        <>
          <line x1={x + 6} y1={y + 78} x2={x + 6} y2={y + 60} stroke="#2b1a10" strokeWidth={3} />
          <circle cx={x + 6} cy={y + 58} r={4.4} fill="#ffd479" className="hb-lantern" />
          <line x1={x + 92} y1={y + 78} x2={x + 92} y2={y + 60} stroke="#2b1a10" strokeWidth={3} />
          <circle cx={x + 92} cy={y + 58} r={4.4} fill="#ffd479" className="hb-lantern" />
        </>
      ) : null}

      {/* placa do lago */}
      <g transform={`translate(${x + 48} ${y + 92})`}>
        <line x1={-14} y1={0} x2={-14} y2={14} stroke="#5b3a22" strokeWidth={3} />
        <line x1={14} y1={0} x2={14} y2={14} stroke="#5b3a22" strokeWidth={3} />
        <rect x={-26} y={-6} width={52} height={15} rx={3} fill="#c9a06a" stroke="#3e2a1a" strokeWidth={2} />
        <text x={0} y={4.6} textAnchor="middle" fontFamily="Volter, monospace" fontSize={7} fill="#40270f" letterSpacing="0.06em">
          LAGO
        </text>
      </g>
    </g>
  );
}

function Pine({ x, y, scale = 1, delay = 0 }: { x: number; y: number; scale?: number; delay?: number }) {
  return (
    <g transform={`translate(${x} ${y}) scale(${scale})`}>
      <g className="hb-pine" style={{ animationDelay: `${delay}s` }}>
        <ellipse cx={2} cy={2} rx={24} ry={7} fill="#0b2233" opacity={0.22} />
        <rect x={-3.5} y={-12} width={7} height={14} fill="#6b472c" stroke="#2a1a10" strokeWidth={1.5} />
        <path d="M0,-58 L17,-22 L-17,-22 Z" fill="#2f6b3f" stroke="#173c22" strokeWidth={2} />
        <path d="M0,-58 L17,-22 L0,-22 Z" fill="#3d8049" opacity={0.9} />
        <path d="M0,-45 L20,-8 L-20,-8 Z" fill="#3b7d49" stroke="#173c22" strokeWidth={2} />
        <path d="M0,-45 L20,-8 L0,-8 Z" fill="#4c9158" opacity={0.75} />
        <path d="M0,-31 L23,3 L-23,3 Z" fill="#468c52" stroke="#173c22" strokeWidth={2} />
        <path d="M0,-31 L23,3 L0,3 Z" fill="#57a361" opacity={0.7} />
        <g fill="#eaf6e4" opacity={0.5}>
          <rect x={-2} y={-18} width={4} height={3} rx={1} />
          <rect x={5} y={-10} width={3} height={2.4} rx={1} />
        </g>
      </g>
    </g>
  );
}

function Cloud({ cloud }: { cloud: CloudSpec }) {
  const x = VIEWBOX.x + cloud.x * VIEWBOX.w;
  const y = VIEWBOX.y + cloud.y * VIEWBOX.h;
  return (
    <g transform={`translate(${x} ${y}) scale(${cloud.scale})`}>
      <g
        className="hb-cloud"
        style={{ animationDelay: `${cloud.delay}s`, animationDuration: `${96 / cloud.drift}s` }}
      >
        <ellipse cx={0} cy={0} rx={38} ry={13} fill="#ffffff" opacity={0.5} />
        <ellipse cx={-16} cy={2} rx={20} ry={10} fill="#ffffff" opacity={0.42} />
        <ellipse cx={18} cy={3} rx={24} ry={9} fill="#ffffff" opacity={0.36} />
        <ellipse cx={2} cy={-8} rx={22} ry={12} fill="#ffffff" opacity={0.44} />
      </g>
    </g>
  );
}

function ActorSprite({ actor, time }: { actor: RoomActor; time: number }) {
  const frame = Math.floor(time / 130);
  const src = avatarDataUri(actor.figure, {
    direction: actor.dir,
    action: actor.action,
    frame,
  });

  const walking = actor.action === "wlk";
  const seated = actor.action === "sit";

  let water: Tile | null = null;
  if (actor.action === "crr") {
    for (let radius = 1; radius <= 3 && !water; radius++) {
      for (let dx = -radius; dx <= radius && !water; dx++) {
        for (let dy = -radius; dy <= radius; dy++) {
          if (!isWater(actor.tile.x + dx, actor.tile.y + dy)) continue;
          water = { x: actor.tile.x + dx, y: actor.tile.y + dy };
          break;
        }
      }
    }
  }
  const bobber = water ? project(water.x, water.y) : null;
  const handX = actor.sx + (actor.dir >= 5 || actor.dir === 6 ? -12 : 12);
  const handY = actor.sy - 62;
  const bob = Math.sin(time / 620) * 1.4;
  const walkBob = walking ? Math.abs(Math.sin((time / 240) * Math.PI)) * 2 : 0;
  const plateWidth = Math.max(38, actor.name.length * 6.2 + 16);

  return (
    <g opacity={actor.ghost ? 0.75 : 1}>
      {actor.isMe ? (
        <g className="hb-selection" pointerEvents="none">
          <ellipse cx={actor.sx} cy={actor.sy + 1} rx={26} ry={12} fill="#ffd479" opacity={0.14} />
          <path
            d={`M${actor.sx},${actor.sy - 9} L${actor.sx + HALF_W - 8},${actor.sy} L${actor.sx},${actor.sy + 9} L${actor.sx - HALF_W + 8},${actor.sy} Z`}
            fill="none"
            stroke="#ffd479"
            strokeWidth={1.6}
            strokeDasharray="5 4"
            opacity={0.8}
          />
        </g>
      ) : null}
      {actor.ghost ? (
        <ellipse
          cx={actor.sx}
          cy={actor.sy - 6}
          rx={24}
          ry={30}
          fill="#a5f3fc"
          opacity={0.14}
          className="hb-ghost-aura"
        />
      ) : null}
      <ellipse
        cx={actor.sx}
        cy={actor.sy + 1}
        rx={walking ? 15 : 17}
        ry={walking ? 5 : 6}
        fill="#0b2233"
        opacity={actor.action === "crr" ? 0.26 : 0.22}
      />
      {walking ? (
        <g className="hb-dust" pointerEvents="none">
          <circle cx={actor.sx - 8} cy={actor.sy + 1} r={2.4} fill="#f3e6c8" />
          <circle cx={actor.sx + 2} cy={actor.sy + 3} r={1.9} fill="#f3e6c8" />
          <circle cx={actor.sx + 9} cy={actor.sy} r={2.1} fill="#f3e6c8" />
        </g>
      ) : null}
      {bobber ? (
        <g>
          <path
            d={`M${handX},${handY} Q${(handX + bobber.sx) / 2},${(handY + bobber.sy) / 2 + 12} ${bobber.sx},${bobber.sy}`}
            fill="none"
            stroke="#f8f1dd"
            strokeWidth={1.1}
            opacity={0.85}
          />
          <g transform={`translate(0 ${bob})`}>
            <circle cx={bobber.sx} cy={bobber.sy} r={3.4} fill="#ff5b4a" stroke="#7d2222" strokeWidth={1} />
            <circle cx={bobber.sx - 0.8} cy={bobber.sy - 1} r={1.3} fill="#ffffff" opacity={0.85} />
          </g>
          <circle
            cx={bobber.sx}
            cy={bobber.sy}
            r={9}
            fill="none"
            stroke="#d9f2ff"
            strokeWidth={1.3}
            className="hb-ripple"
          />
          <ellipse cx={bobber.sx} cy={bobber.sy + 3} rx={9} ry={3.2} fill="#0b3a4e" opacity={0.18} />
        </g>
      ) : null}
      <g transform={`translate(0 ${-(walkBob + (seated ? 0 : 0))})`}>
        <image href={src} x={actor.sx - 32} y={actor.sy - 104} width={64} height={110} />
      </g>
      <g>
        <rect
          x={actor.sx - plateWidth / 2}
          y={actor.sy - 115}
          width={plateWidth}
          height={15}
          rx={7.5}
          fill={actor.isMe ? "rgba(255, 207, 92, 0.96)" : "rgba(10, 34, 52, 0.86)"}
          stroke={actor.isMe ? "#5a3a05" : "rgba(8, 19, 31, 0.9)"}
          strokeWidth={1.6}
        />
        <rect
          x={actor.sx - plateWidth / 2 + 2}
          y={actor.sy - 113.4}
          width={plateWidth - 4}
          height={4}
          rx={2}
          fill={actor.isMe ? "rgba(255, 255, 255, 0.4)" : "rgba(255, 255, 255, 0.1)"}
        />
        <text
          x={actor.sx}
          y={actor.sy - 104.4}
          textAnchor="middle"
          fontSize={8.6}
          fontFamily="Volter, monospace"
          fill={actor.isMe ? "#3d2a04" : "#ffffff"}
        >
          {actor.name}
        </text>
      </g>
      {actor.afk ? (
        <g fontFamily="Volter, monospace" fill="#ffe9a8">
          <text x={actor.sx + 19} y={actor.sy - 84} fontSize={10} className="hb-zz">
            z
          </text>
          <text x={actor.sx + 25} y={actor.sy - 91} fontSize={8} className="hb-zz-d" opacity={0.75}>
            Z
          </text>
        </g>
      ) : null}
    </g>
  );
}

function RoomBase({
  onTileClick,
  biome,
  lakeLevel,
  houseLevel,
}: {
  onTileClick: (x: number, y: number) => void;
  biome: BiomeInfo;
  lakeLevel: number;
  houseLevel: number;
}) {
  const tiles = useMemo(() => SCENE.tiles, []);

  return (
    <>
      <defs>
        <linearGradient id="hbSky" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor={biome.sky[0]} />
          <stop offset="62%" stopColor={biome.sky[1]} />
          <stop offset="100%" stopColor={biome.sky[1]} />
        </linearGradient>
        <linearGradient id="hbWater" x1="0" y1="0" x2="0.3" y2="1">
          <stop offset="0%" stopColor={biome.water[2]} stopOpacity="0.55" />
          <stop offset="48%" stopColor={biome.water[0]} stopOpacity="0" />
          <stop offset="100%" stopColor="#04121c" stopOpacity="0.46" />
        </linearGradient>
        <radialGradient id="hbSun" cx="78%" cy="8%" r="46%">
          <stop offset="0%" stopColor="#fff6cf" stopOpacity="0.9" />
          <stop offset="100%" stopColor="#fff6cf" stopOpacity="0" />
        </radialGradient>
        <linearGradient id="hbFloorLight" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#ffffff" stopOpacity="0.16" />
          <stop offset="42%" stopColor="#ffffff" stopOpacity="0.03" />
          <stop offset="100%" stopColor="#04121c" stopOpacity="0.2" />
        </linearGradient>
        <linearGradient id="hbShimmer" x1="0" y1="0" x2="1" y2="0">
          <stop offset="0%" stopColor="#ffffff" stopOpacity="0" />
          <stop offset="50%" stopColor="#dff8ff" stopOpacity="0.3" />
          <stop offset="100%" stopColor="#ffffff" stopOpacity="0" />
        </linearGradient>
        <pattern id="hbDots" width="6" height="6" patternUnits="userSpaceOnUse">
          <rect width="6" height="6" fill="transparent" />
          <circle cx="1" cy="1" r="0.7" fill="#ffffff" opacity="0.12" />
        </pattern>
        <clipPath id="hbWaterClip">
          <path d={SCENE.waterPath} />
        </clipPath>
      </defs>

      <rect x={VIEWBOX.x} y={VIEWBOX.y} width={VIEWBOX.w} height={VIEWBOX.h} fill="url(#hbSky)" pointerEvents="none" />
      <rect x={VIEWBOX.x} y={VIEWBOX.y} width={VIEWBOX.w} height={VIEWBOX.h} fill="url(#hbSun)" pointerEvents="none" />

      {/* nuvens */}
      <g pointerEvents="none">
        {SCENE.clouds.map((cloud, index) => (
          <Cloud key={`c-${index}`} cloud={cloud} />
        ))}
      </g>

      {/* serras distantes */}
      <g pointerEvents="none">
        <path
          d={`M${VIEWBOX.x - 20},${TOP_SKYLINE} l86,-58 l64,34 l58,-46 l72,48 l54,-28 l66,40 l0,50 l-${VIEWBOX.w + 60},0 Z`}
          fill={biome.sky[0]}
          opacity={0.3}
        />
        <path
          d={`M${VIEWBOX.x + 190},${TOP_SKYLINE + 18} l74,-46 l52,28 l60,-38 l66,40 l70,-26 l80,42 l0,44 l-${VIEWBOX.w},0 Z`}
          fill={biome.sky[0]}
          opacity={0.42}
        />
        <g fill="#ffffff" opacity={0.45}>
          <path d={`M${VIEWBOX.x + 190},${TOP_SKYLINE + 18} l30,-18 l14,10 l-10,4 l-12,-2 l-14,8 Z`} />
          <path d={`M${VIEWBOX.x + 366},${TOP_SKYLINE - 38} l18,-12 l16,12 l-10,2 l-8,-4 l-10,5 Z`} />
        </g>
        <g className="hb-birds" stroke={biome.sky[0]} strokeWidth={1.6} fill="none" opacity={0.55}>
          <path d={`M${VIEWBOX.x + 320},${VIEWBOX.y + 96} q7,-6 14,0 q7,-6 14,0`} />
          <path d={`M${VIEWBOX.x + 382},${VIEWBOX.y + 128} q5,-4 10,0 q5,-4 10,0`} />
          <path d={`M${VIEWBOX.x + 250},${VIEWBOX.y + 138} q4,-3 8,0 q4,-3 8,0`} />
        </g>
      </g>

      {tiles.map((tile) => {
        const palette =
          tile.kind === "water"
            ? biome.water
            : tile.kind === "grass"
              ? biome.ground
              : tile.kind === "sand"
                ? (["#e6cf9a", "#e0c78f", "#ecd8a8"] as [string, string, string])
                : (["#c08b51", "#b98349", "#c79157"] as [string, string, string]);
        const color = palette[((tile.x * 3 + tile.y * 5 + GROUND_TINT[tile.kind]) % 3 + 3) % 3];
        return (
          <path
            key={`t-${tile.x}-${tile.y}`}
            d={tile.d}
            fill={color}
            stroke={
              tile.kind === "water" ? "rgba(8,30,44,0.16)" : tile.kind === "pier" ? "rgba(58,32,12,0.18)" : "rgba(24,52,26,0.12)"
            }
            strokeWidth={0.8}
          />
        );
      })}

      {/* luz do sol no chão + profundidade */}
      <rect
        x={VIEWBOX.x}
        y={VIEWBOX.y}
        width={VIEWBOX.w}
        height={VIEWBOX.h}
        fill="url(#hbFloorLight)"
        pointerEvents="none"
        opacity={0.55}
      />

      {/* taboas do píer */}
      {SCENE.planks.map((plank, index) => (
        <line
          key={`p-${index}`}
          x1={plank.x1}
          y1={plank.y1}
          x2={plank.x2}
          y2={plank.y2}
          stroke="#7a4c25"
          strokeWidth={1.3}
          opacity={0.5}
        />
      ))}

      {/* postes do píer */}
      <g pointerEvents="none">
        {SCENE.posts.map((post, index) => (
          <g key={`post-${index}`}>
            <ellipse cx={post.x} cy={post.y + 2} rx={5} ry={2.4} fill="#0b2233" opacity={0.25} />
            <rect x={post.x - 2.4} y={post.y - post.h} width={4.8} height={post.h} fill="#6b4322" stroke="#2b1a10" strokeWidth={1.2} />
            <rect x={post.x - 2.4} y={post.y - post.h} width={1.6} height={post.h} fill="#8a5a2c" opacity={0.8} />
            <ellipse cx={post.x} cy={post.y - post.h} rx={3.4} ry={1.6} fill="#a9743f" />
          </g>
        ))}
      </g>

      {SCENE.grassTufts.map((tuft, index) => (
        <path
          key={`g-${index}`}
          className="hb-grass"
          style={{ animationDelay: `${(index % 7) * 0.4}s` }}
          d={`M${tuft.x},${tuft.y} l1,-4 l1,4 M${tuft.x + 3},${tuft.y} l1,-3 l1,3`}
          stroke="#3c7a35"
          strokeWidth={1.2}
          fill="none"
          opacity={0.6}
        />
      ))}

      {SCENE.flowers.map((flower, index) => (
        <g key={`fl-${index}`} className="hb-flower" style={{ animationDelay: `${flower.delay * 0.6}s` }}>
          <circle cx={flower.x} cy={flower.y} r={1.7} fill={flower.color} opacity={0.9} />
          <circle cx={flower.x} cy={flower.y} r={0.7} fill="#fff6cf" />
        </g>
      ))}

      {SCENE.pebbles.map((pebble, index) => (
        <ellipse key={`pb-${index}`} cx={pebble.x} cy={pebble.y} rx={pebble.r} ry={pebble.r * 0.62} fill="#b9a67f" opacity={0.55} />
      ))}

      <g pointerEvents="none">
        <rect
          x={VIEWBOX.x}
          y={VIEWBOX.y}
          width={VIEWBOX.w}
          height={VIEWBOX.h}
          fill="url(#hbWater)"
          opacity={0.6}
        />

        <g clipPath="url(#hbWaterClip)">
          <rect
            className="hb-water-band"
            x={VIEWBOX.x - 120}
            y={VIEWBOX.y}
            width={VIEWBOX.w * 0.42}
            height={VIEWBOX.h}
            fill="url(#hbShimmer)"
            opacity={0.55}
          />
          <rect
            className="hb-water-band hb-water-band-b"
            x={VIEWBOX.x + 240}
            y={VIEWBOX.y}
            width={VIEWBOX.w * 0.3}
            height={VIEWBOX.h}
            fill="url(#hbShimmer)"
            opacity={0.35}
          />
          <g className="hb-caustics" stroke="#e8fbff" strokeWidth={1.1} fill="none" opacity={0.16}>
            <path d={`M${VIEWBOX.x},${VIEWBOX.y + 210} q90,-14 180,0 q90,14 180,0 q90,-14 180,0 q90,14 180,0`} />
            <path d={`M${VIEWBOX.x},${VIEWBOX.y + 300} q90,16 180,0 q90,-16 180,0 q90,16 180,0 q90,-16 180,0`} />
            <path d={`M${VIEWBOX.x},${VIEWBOX.y + 392} q90,-12 180,0 q90,12 180,0 q90,-12 180,0`} />
          </g>
          {SCENE.reflections.map((reflection, index) => (
            <rect
              key={`rf-${index}`}
              className="hb-reflection"
              x={reflection.x - reflection.w / 2}
              y={reflection.y - 2}
              width={reflection.w}
              height={3}
              rx={1.5}
              fill="#dff8ff"
              opacity={0.2}
              style={{ animationDelay: `${reflection.delay * 0.7}s` }}
            />
          ))}
        </g>

        {SCENE.waves.map((wave, index) => (
          <path
            key={`w-${index}`}
            d={
              wave.flip
                ? `M${wave.x - 5},${wave.y} q5,-3 10,0`
                : `M${wave.x - 5},${wave.y + 1} q5,3 10,0`
            }
            stroke="#d6f2ff"
            strokeWidth={1.4}
            fill="none"
            opacity={0.22}
            className="hb-wave"
            style={{ animationDelay: `${wave.delay * 0.8}s` }}
          />
        ))}
        <path d={SCENE.deepFoam} stroke="#0e4a63" strokeWidth={2.4} fill="none" opacity={0.28} />
        <path d={SCENE.foam} stroke="#eefcff" strokeWidth={1.6} fill="none" opacity={0.45} className="hb-foam" />
        {SCENE.sparkles.map((sparkle, index) => (
          <ellipse
            key={`s-${index}`}
            cx={sparkle.x}
            cy={sparkle.y - 2}
            rx={7}
            ry={2.2}
            fill="#e6fbff"
            opacity={0.5}
            className="hb-sparkle"
            style={{ animationDelay: `${sparkle.delay * 0.7}s` }}
          />
        ))}
        {SCENE.lilies.map((lily, index) => (
          <g key={`l-${index}`} className="hb-lily" style={{ animationDelay: `${lily.delay * 0.4}s` }}>
            <ellipse cx={lily.x} cy={lily.y + 1} rx={7} ry={3.4} fill="#2f6134" opacity={0.5} />
            <ellipse cx={lily.x} cy={lily.y} rx={7} ry={3.4} fill="#4f8f52" stroke="#2f6134" strokeWidth={1} />
            <path d={`M${lily.x},${lily.y} l6,-2 l-1,3 Z`} fill="#2f7494" opacity={0.8} />
            <circle cx={lily.x + 4} cy={lily.y - 1.6} r={1.8} fill="#ffd1e8" />
          </g>
        ))}
        {/* peixes saltando */}
        <g className="hb-fish-jump">
          <ellipse cx={project(4, 5).sx} cy={project(4, 5).sy - 14} rx={7} ry={3} fill="#dff3fb" />
          <path
            d={`M${project(4, 5).sx - 7},${project(4, 5).sy - 14} l-5,-4 l0,8 Z`}
            fill="#b9dcea"
          />
        </g>
        <g className="hb-fish-jump hb-fish-jump-b">
          <ellipse cx={project(7, 11).sx} cy={project(7, 11).sy - 10} rx={5} ry={2.4} fill="#ffe1a8" />
        </g>
        <g className="hb-mist">
          <ellipse cx={project(4, 9).sx} cy={project(4, 9).sy - 2} rx={70} ry={12} fill="#ffffff" opacity={0.12} />
          <ellipse cx={project(8, 11).sx} cy={project(8, 11).sy} rx={54} ry={9} fill="#ffffff" opacity={0.09} />
        </g>
      </g>

      {/* árvores no canto seco */}
      <g pointerEvents="none">
        <Pine x={project(19, 1).sx} y={project(19, 1).sy} scale={1.2} delay={0.2} />
        <Pine x={project(18, 4).sx} y={project(18, 4).sy} scale={0.98} delay={1.1} />
        <Pine x={project(19, 7).sx} y={project(19, 7).sy} scale={0.86} delay={0.7} />
        <Pine x={project(17, 1).sx} y={project(17, 1).sy} scale={1.14} delay={0.5} />
        <Pine x={project(18, 9).sx} y={project(18, 9).sy} scale={0.92} delay={1.4} />
        <Pine x={project(19, 12).sx} y={project(19, 12).sy} scale={0.88} delay={0.9} />
      </g>

      <Cabin level={houseLevel} />

      {/* vaga-lumes / pó lendário */}
      {lakeLevel >= 2 ? (
        <g className="hb-fireflies" pointerEvents="none">
          {Array.from({ length: 14 }).map((_, index) => {
            const x = VIEWBOX.x + 80 + ((index * 137) % (VIEWBOX.w - 160));
            const y = VIEWBOX.y + 110 + ((index * 89) % 280);
            return (
              <circle
                key={index}
                cx={x}
                cy={y}
                r={1.6 + (index % 3) * 0.5}
                fill={lakeLevel >= 5 ? "#c9a5ff" : "#ffe9a8"}
                style={{ animationDelay: `${(index % 6) * 0.7}s` }}
              />
            );
          })}
        </g>
      ) : null}

      <g>
        {tiles.map((tile) => (
          <path
            key={`c-${tile.x}-${tile.y}`}
            d={tile.d}
            fill="transparent"
            className={tile.kind === "water" ? "hb-tile is-water" : "hb-tile"}
            onClick={() => onTileClick(tile.x, tile.y)}
          />
        ))}
      </g>
    </>
  );
}

const TOP_SKYLINE = VIEWBOX.y + 160;

const SceneStatic = memo(RoomBase);

export default function IsoRoom({
  actors,
  onTileClick,
  time,
  biome: biomeId,
  lakeLevel = 1,
  houseLevel = 1,
  showFloor = true,
  overlay,
}: {
  actors: RoomActor[];
  onTileClick?: (x: number, y: number) => void;
  time: number;
  biome?: string;
  lakeLevel?: number;
  houseLevel?: number;
  showFloor?: boolean;
  overlay?: ReactNode;
}) {
  const biome = useMemo(() => biomeOf(biomeId), [biomeId]);

  const items = useMemo(() => {
    const furniture = showFloor
      ? FURNITURE.map((item) => ({
          depth: item.x + item.y - 0.2,
          node: <FurnitureItem key={`f-${item.type}-${item.x}-${item.y}`} {...item} />,
        }))
      : [];
    const people = actors.map((actor) => ({
      depth: actor.depth,
      node: <ActorSprite key={`a-${actor.id}`} actor={actor} time={time} />,
    }));
    return [...furniture, ...people].sort((a, b) => a.depth - b.depth);
  }, [actors, showFloor, time]);

  const bubbles = useMemo(
    () =>
      actors
        .filter((actor) => actor.bubbles.length > 0)
        .map((actor) => {
          const left = ((actor.sx - VIEWBOX.x) / VIEWBOX.w) * 100;
          const top = ((actor.sy - 122 - VIEWBOX.y) / VIEWBOX.h) * 100;
          return { actor, left, top };
        }),
    [actors],
  );

  return (
    <div className="hb-stage" style={{ aspectRatio: VIEWBOX_RATIO }}>
      <svg
        className="hb-room"
        viewBox={`${VIEWBOX.x} ${VIEWBOX.y} ${VIEWBOX.w} ${VIEWBOX.h}`}
        preserveAspectRatio="xMidYMid meet"
        aria-label="Lago dos Pinheiros"
        role="img"
      >
        <SceneStatic
          onTileClick={onTileClick ?? (() => {})}
          biome={biome}
          lakeLevel={lakeLevel}
          houseLevel={houseLevel}
        />
        {items.map((item) => item.node)}
      </svg>

      {overlay}

      <div className="hb-stage-light" aria-hidden />
      <div className="hb-stage-vignette" aria-hidden />

      <div className="hb-bubbles" aria-live="polite">
        {bubbles.map(({ actor, left, top }) =>
          actor.bubbles.map((bubble, index) => (
            <div
              key={bubble.key}
              className="hb-bubble-slot"
              style={{ left: `${left}%`, top: `${top}%`, marginTop: `${-index * 44}px` }}
            >
              <ChatBubble text={bubble.text} />
            </div>
          )),
        )}
      </div>
    </div>
  );
}
