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

/* ------------------------------------------------------------------ */
/* Terreno: a sala termina, a paisagem continua.                       */
/* ------------------------------------------------------------------ */

const EXTRA_X = 2;
const EXTRA_Y = 2;
const GRID_W = ROOM_W + EXTRA_X;
const GRID_H = ROOM_H + EXTRA_Y;

const WATER_EDGE = [5, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16, 16];

/** Linha da margem, prolongada para além da sala (a costa continua). */
function shoreAt(y: number) {
  if (y < WATER_EDGE.length) return WATER_EDGE[y];
  return Math.min(ROOM_W, WATER_EDGE[WATER_EDGE.length - 1] + (y - WATER_EDGE.length + 1));
}

function cellKind(x: number, y: number): TileKind {
  if (x >= 0 && x < ROOM_W && y >= 0 && y < ROOM_H) return tileKind(x, y);
  const edge = shoreAt(y);
  if (x < edge) return "water";
  return x === edge ? "sand" : "grass";
}

function diamond(x: number, y: number) {
  const c = project(x, y);
  return {
    c,
    d: `M${c.sx},${c.sy - HALF_H} L${c.sx + HALF_W},${c.sy} L${c.sx},${c.sy + HALF_H} L${c.sx - HALF_W},${c.sy} Z`,
  };
}

type CloudSpec = { x: number; y: number; scale: number; delay: number; drift: number };
type PostSpec = { x: number; y: number; h: number };

function buildScene() {
  const tiles: TileSpec[] = [];
  const water: TileSpec[] = [];
  const shallow: string[] = [];
  const foam: string[] = [];
  const dockShadow: string[] = [];
  const plankRows: { x1: number; y1: number; x2: number; y2: number }[] = [];
  const plankBands: { d: string; tone: number }[] = [];
  const posts: PostSpec[] = [];
  const ropes: { d: string }[] = [];
  const grassTufts: { x: number; y: number; s: number }[] = [];
  const flowers: { x: number; y: number; color: string; delay: number }[] = [];
  const pebbles: { x: number; y: number; r: number }[] = [];
  const mushrooms: { x: number; y: number; s: number }[] = [];
  const sparkles: { x: number; y: number; delay: number }[] = [];
  const grassPatches: { x: number; y: number; s: number }[] = [];
  const lilies: { x: number; y: number; delay: number }[] = [];
  const waves: { x: number; y: number; delay: number; flip: boolean }[] = [];
  const reflections: { x: number; y: number; w: number; delay: number }[] = [];
  const fishShadows: { x: number; y: number; delay: number; scale: number }[] = [];

  const clouds: CloudSpec[] = [
    { x: 0.1, y: 0.06, scale: 1, delay: 0, drift: 1 },
    { x: 0.44, y: 0.02, scale: 0.7, delay: 1.4, drift: 0.7 },
    { x: 0.76, y: 0.1, scale: 1.12, delay: 0.6, drift: 1.2 },
  ];

  for (let y = 0; y < GRID_H; y++) {
    for (let x = 0; x < GRID_W; x++) {
      const kind = cellKind(x, y);
      const { c, d } = diamond(x, y);
      const spec: TileSpec = { x, y, kind, d, cx: c.sx, cy: c.sy };

      if (kind === "water") {
        water.push(spec);
        const nearLand =
          cellKind(x + 1, y) !== "water" ||
          cellKind(x - 1, y) !== "water" ||
          cellKind(x, y + 1) !== "water" ||
          (y > 0 && cellKind(x, y - 1) !== "water");
        if (nearLand) shallow.push(d);
        if ((x * 7 + y * 11) % 3 === 0) sparkles.push({ x: c.sx, y: c.sy, delay: (x + y) % 5 });
        if ((x * 3 + y * 7) % 2 === 0) {
          waves.push({
            x: c.sx + ((x * 11) % 12) - 6,
            y: c.sy + ((y * 5) % 8) - 4,
            delay: (x + y) % 6,
            flip: (x + y) % 2 === 0,
          });
        }
        if ((x * 5 + y * 3) % 9 === 0 && cellKind(x + 1, y) === "water" && cellKind(x, y + 1) === "water") {
          lilies.push({ x: c.sx + 4, y: c.sy - 2, delay: (x + y) % 7 });
        }
        if ((x * 13 + y * 5) % 17 === 0) {
          reflections.push({ x: c.sx, y: c.sy, w: 18 + ((x + y) % 3) * 8, delay: (x + y) % 6 });
        }
        if ((x * 17 + y * 7) % 23 === 0) {
          fishShadows.push({ x: c.sx, y: c.sy, delay: (x + y) % 8, scale: 0.7 + ((x + y) % 4) * 0.16 });
        }
        continue;
      }

      tiles.push(spec);

      // espuma na linha da margem (só onde o vizinho é água)
      if (cellKind(x - 1, y) === "water") foam.push(`M${c.sx},${c.sy - HALF_H} L${c.sx - HALF_W},${c.sy}`);
      if (y > 0 && cellKind(x, y - 1) === "water") foam.push(`M${c.sx},${c.sy - HALF_H} L${c.sx + HALF_W},${c.sy}`);
      if (cellKind(x + 1, y) === "water") foam.push(`M${c.sx + HALF_W},${c.sy} L${c.sx},${c.sy + HALF_H}`);
      if (cellKind(x, y + 1) === "water") foam.push(`M${c.sx - HALF_W},${c.sy} L${c.sx},${c.sy + HALF_H}`);

      if (kind === "pier") {
        dockShadow.push(d);
        // tábuas: faixas paralelas que continuam de um tile para o vizinho
        for (let band = 0; band < 4; band++) {
          const v1 = band / 4;
          const v2 = (band + 1) / 4;
          const ax = c.sx - HALF_W * v1;
          const ay = c.sy - HALF_H + HALF_H * v1;
          const bx = c.sx - HALF_W * v2;
          const by = c.sy - HALF_H + HALF_H * v2;
          plankBands.push({
            d: `M${ax},${ay} L${ax + HALF_W},${ay + HALF_H} L${bx + HALF_W},${by + HALF_H} L${bx},${by} Z`,
            tone: (band + x + y) % 4,
          });
        }
        for (const v of [0.25, 0.5, 0.75]) {
          plankRows.push({
            x1: c.sx - HALF_W * v,
            y1: c.sy - HALF_H + HALF_H * v,
            x2: c.sx + HALF_W - HALF_W * v,
            y2: c.sy + HALF_H * v,
          });
        }
        // postes na borda da madeira, só onde cai na água
        const edges: Array<[number, number, number, number]> = [
          [-1, 0, -HALF_W / 2, -HALF_H / 2],
          [1, 0, HALF_W / 2, HALF_H / 2],
          [0, -1, HALF_W / 2, -HALF_H / 2],
          [0, 1, -HALF_W / 2, HALF_H / 2],
        ];
        for (const [dx, dy, ox, oy] of edges) {
          if (cellKind(x + dx, y + dy) !== "water") continue;
          if ((x * 3 + y * 5 + dx + dy) % 2 !== 0) continue;
          posts.push({ x: c.sx + ox, y: c.sy + oy, h: 22 + ((x + y) % 3) * 3 });
        }
      } else if (kind === "grass") {
        if ((x * 7 + y * 11) % 4 === 0) {
          grassPatches.push({ x: c.sx, y: c.sy, s: 0.8 + ((x + y) % 3) * 0.25 });
        }
        if ((x * 3 + y * 5) % 3 === 0) {
          grassTufts.push({ x: c.sx + ((x * 13) % 18) - 9, y: c.sy + ((y * 7) % 10) - 4, s: 0.7 + ((x + y) % 3) * 0.18 });
        }
        if ((x * 5 + y * 7) % 6 === 0) {
          flowers.push({
            x: c.sx + ((x * 9) % 18) - 9,
            y: c.sy + ((y * 11) % 10) - 4,
            color: ["#ffe27a", "#ffb3c7", "#d8c6ff", "#fff4d6", "#ff9f6b"][(x + y) % 5],
            delay: (x + y) % 5,
          });
        }
        if ((x * 11 + y * 3) % 7 === 0) {
          pebbles.push({ x: c.sx + ((x * 7) % 14) - 7, y: c.sy + ((y * 5) % 8) - 3, r: 1.6 + ((x + y) % 3) * 0.7 });
        }
        if ((x * 13 + y * 5) % 19 === 0) mushrooms.push({ x: c.sx + ((x * 5) % 10) - 5, y: c.sy, s: 0.8 + ((x + y) % 3) * 0.2 });
      }
    }
  }

  // cordas entre postes vizinhos do píer
  const sorted = [...posts].sort((a, b) => a.x - b.x || a.y - b.y);
  for (let i = 0; i < sorted.length; i++) {
    for (let j = i + 1; j < sorted.length; j++) {
      const a = sorted[i];
      const b = sorted[j];
      const dist = Math.hypot(a.x - b.x, a.y - b.y);
      if (dist < 12 || dist > 50) continue;
      const mx = (a.x + b.x) / 2;
      const my = (a.y + b.y) / 2 + 6;
      ropes.push({ d: `M${a.x},${a.y - a.h + 4} Q${mx},${my - 6} ${b.x},${b.y - b.h + 4}` });
    }
  }

  return {
    tiles,
    water,
    shallow: shallow.join(" "),
    landPath: tiles.map((tile) => tile.d).join(" "),
    foam: foam.join(" "),
    dockShadow: dockShadow.join(" "),
    plankRows,
    plankBands,
    posts,
    ropes,
    grassPatches,
    grassTufts,
    flowers: flowers.slice(0, 90),
    pebbles,
    mushrooms,
    sparkles,
    lilies,
    waves,
    reflections,
    fishShadows,
    clouds,
  };
}

const SCENE = buildScene();

/* ------------------------------------------------------------------ */
/* Detalhes do cenário                                                 */
/* ------------------------------------------------------------------ */

function Rock({ x, y, s = 1 }: { x: number; y: number; s?: number }) {
  return (
    <g transform={`translate(${x} ${y}) scale(${s})`} pointerEvents="none">
      <ellipse cx={1} cy={1} rx={17} ry={7} fill="#05262c" opacity={0.26} />
      <path d="M-15,0 L-11,-10 L-2,-14 L9,-11 L15,-2 L10,3 L-8,4 Z" fill="#8d968f" stroke="#33463f" strokeWidth={1.6} />
      <path d="M-11,-10 L-2,-14 L9,-11 L2,-8 L-6,-7 Z" fill="#b3bcb2" />
      <path d="M-15,0 L-8,3 L-11,-10 Z" fill="#6f7c74" />
      <path d="M-8,-3 q4,-3 9,-1" stroke="#5d8a4e" strokeWidth={2.2} fill="none" opacity={0.75} />
    </g>
  );
}

function Bush({ x, y, s = 1, tone = 0 }: { x: number; y: number; s?: number; tone?: number }) {
  const leaf = ["#3f8a45", "#356f42", "#4a9150"][tone % 3];
  const light = ["#5aa85c", "#4d8f56", "#63ad63"][tone % 3];
  const dark = ["#255f31", "#1f5230", "#2c6b38"][tone % 3];
  return (
    <g transform={`translate(${x} ${y}) scale(${s})`} pointerEvents="none">
      <ellipse cx={0} cy={4} rx={24} ry={9} fill="#05262c" opacity={0.24} />
      <path d="M-22,2 q-6,-16 8,-21 q6,-13 20,-7 q16,-3 15,12 q9,10 -3,16 Z" fill={leaf} stroke={dark} strokeWidth={2} />
      <path d="M-14,-6 q3,-10 13,-11 q9,-1 12,7" fill={light} opacity={0.85} />
      <circle cx={-8} cy={-2} r={2.6} fill="#ff7a8a" stroke="#8a2433" strokeWidth={0.9} />
      <circle cx={6} cy={-6} r={2.2} fill="#ff9f6b" stroke="#8a4620" strokeWidth={0.9} />
      <circle cx={13} cy={1} r={2.4} fill="#ff7a8a" stroke="#8a2433" strokeWidth={0.9} />
    </g>
  );
}

function Reed({ x, y, s = 1 }: { x: number; y: number; s?: number }) {
  return (
    <g transform={`translate(${x} ${y}) scale(${s})`} pointerEvents="none">
      <g className="hb-reed">
        <path d="M-7,2 q2,-16 -3,-26" stroke="#3f7f3c" strokeWidth={2.2} fill="none" />
        <path d="M0,3 q1,-20 4,-31" stroke="#4f9445" strokeWidth={2.4} fill="none" />
        <path d="M7,2 q-2,-13 3,-22" stroke="#3a7538" strokeWidth={2} fill="none" />
        <ellipse cx={-10} cy={-25} rx={2.6} ry={5.4} fill="#6d4522" />
        <ellipse cx={4} cy={-29} rx={2.8} ry={6} fill="#7a4e26" />
        <ellipse cx={10} cy={-21} rx={2.2} ry={4.6} fill="#5f3c1d" />
      </g>
    </g>
  );
}

function Lily({ x, y, delay }: { x: number; y: number; delay: number }) {
  return (
    <g transform={`translate(${x} ${y})`}>
      <g className="hb-lily" style={{ animationDelay: `${delay * 0.4}s` }}>
        <ellipse cx={1} cy={3} rx={9} ry={4.4} fill="#0b3a44" opacity={0.4} />
        <ellipse cx={0} cy={0} rx={9} ry={4.4} fill="#4d9950" stroke="#2c6334" strokeWidth={1.2} />
        <path d="M0,0 L8,-2 L6,2 Z" fill="#2b8ea6" opacity={0.85} />
        <circle cx={-4} cy={-2} r={2.2} fill="#ffd6ea" stroke="#e39ab8" strokeWidth={0.7} />
        <circle cx={-4} cy={-2} r={0.9} fill="#fff3b0" />
      </g>
    </g>
  );
}

function Boat({ x, y }: { x: number; y: number }) {
  return (
    <g transform={`translate(${x} ${y})`} pointerEvents="none">
      <ellipse cx={0} cy={7} rx={30} ry={9} fill="#04242c" opacity={0.3} />
      <path d="M-26,0 L-18,9 L18,9 L26,-2 L10,3 Z" fill="#8a5327" stroke="#331d0c" strokeWidth={2} strokeLinejoin="round" />
      <path d="M-24,-1 L-16,6 L16,6 L24,-2 L9,1 Z" fill="#c08a4d" />
      <path d="M-18,-2 L-10,-9 L10,-8 L20,-2 L9,-4 Z" fill="#6d4322" opacity={0.55} />
      <path d="M-20,1 L-14,7 M-8,1 L-4,7 M4,0 L7,6 M14,-1 L15,5" stroke="#5e3617" strokeWidth={1.2} opacity={0.8} />
      <path d="M4,-6 L22,-16" stroke="#a9743f" strokeWidth={2.2} strokeLinecap="round" />
      <path d="M22,-16 L27,-8" stroke="#8a5a2c" strokeWidth={2.4} strokeLinecap="round" />
      <path d="M-26,1 q-8,3 -10,9" stroke="#e6d9b4" strokeWidth={1.4} fill="none" opacity={0.8} />
    </g>
  );
}

function LanternPost({ x, y }: { x: number; y: number }) {
  return (
    <g transform={`translate(${x} ${y})`} pointerEvents="none">
      <ellipse cx={2} cy={2} rx={10} ry={4} fill="#05262c" opacity={0.26} />
      <rect x={-3} y={-46} width={6} height={48} rx={2} fill="#6d4322" stroke="#2c1a0c" strokeWidth={1.6} />
      <rect x={-3} y={-46} width={2.2} height={48} fill="#8f5d2f" opacity={0.85} />
      <path d="M-9,-46 L0,-52 L9,-46 Z" fill="#3c2410" stroke="#2c1a0c" strokeWidth={1.2} />
      <rect x={-5} y={-58} width={10} height={12} rx={2} fill="#ffd98a" stroke="#3c2410" strokeWidth={1.6} className="hb-lantern" />
      <path d="M-8,-58 L0,-63 L8,-58 Z" fill="#3c2410" />
      <circle cx={2} cy={-40} r={7} fill="#ffd479" opacity={0.18} />
    </g>
  );
}

function Barrel({ x, y, s = 1 }: { x: number; y: number; s?: number }) {
  return (
    <g transform={`translate(${x} ${y}) scale(${s})`} pointerEvents="none">
      <ellipse cx={1} cy={2} rx={12} ry={5} fill="#05262c" opacity={0.24} />
      <path d="M-9,-16 q9,3 18,0 l1,15 q-10,4 -20,0 Z" fill="#b0793f" stroke="#3d2411" strokeWidth={1.8} />
      <path d="M-9,-16 q9,3 18,0 l0.4,6 q-9,3 -18.8,0 Z" fill="#cf9557" />
      <path d="M-8,-6 q9,3 18,0 M-8,0 q9,3 18,0" stroke="#4c2c13" strokeWidth={1.6} fill="none" />
      <ellipse cx={0} cy={-16} rx={9} ry={3.4} fill="#8a5a2c" stroke="#3d2411" strokeWidth={1.4} />
    </g>
  );
}

function Crate({ x, y, s = 1 }: { x: number; y: number; s?: number }) {
  return (
    <g transform={`translate(${x} ${y}) scale(${s})`} pointerEvents="none">
      <ellipse cx={1} cy={2} rx={13} ry={5} fill="#05262c" opacity={0.24} />
      <path d="M-11,-20 L11,-20 L14,-4 L-14,-4 Z" fill="#b98a52" stroke="#3d2411" strokeWidth={1.8} />
      <path d="M-11,-20 L11,-20 L13,-14 L-13,-14 Z" fill="#d5a76a" />
      <path d="M-14,-4 L14,-4 L12,2 L-12,2 Z" fill="#8a5f34" stroke="#3d2411" strokeWidth={1.6} />
      <path d="M-9,-19 L-11,-5 M0,-20 L0,-5 M9,-19 L11,-5" stroke="#7a4c25" strokeWidth={1.6} opacity={0.8} />
    </g>
  );
}

function Sign({ x, y }: { x: number; y: number }) {
  return (
    <g transform={`translate(${x} ${y})`} pointerEvents="none">
      <ellipse cx={0} cy={3} rx={16} ry={5} fill="#05262c" opacity={0.26} />
      <rect x={-3} y={-34} width={6} height={38} rx={2} fill="#6d4322" stroke="#2c1a0c" strokeWidth={1.6} />
      <g transform="rotate(-2)">
        <rect x={-29} y={-46} width={58} height={19} rx={3} fill="#d9b079" stroke="#3d2411" strokeWidth={2} />
        <rect x={-26} y={-43} width={52} height={13} rx={2} fill="#efd3a1" opacity={0.7} />
        <text x={0} y={-33.5} textAnchor="middle" fontFamily="Volter, monospace" fontSize={7.5} fill="#4a2d10" letterSpacing="0.14em">
          LAGO
        </text>
      </g>
    </g>
  );
}

function Fence({ x, y, count = 4 }: { x: number; y: number; count?: number }) {
  return (
    <g transform={`translate(${x} ${y})`} pointerEvents="none">
      <ellipse cx={0} cy={2} rx={count * 11} ry={5} fill="#05262c" opacity={0.2} />
      {Array.from({ length: count }).map((_, i) => {
        const px = i * 26 - (count * 26) / 2 + 13;
        return (
          <g key={i} transform={`translate(${px} ${-i * 2})`}>
            <rect x={-2.6} y={-22} width={5.2} height={24} rx={1.6} fill="#8a5a2c" stroke="#33200f" strokeWidth={1.4} />
            <path d="M-2.6,-22 L0,-26 L2.6,-22 Z" fill="#a9743f" stroke="#33200f" strokeWidth={1.2} />
          </g>
        );
      })}
      <path
        d={`M${-(count * 26) / 2 + 13},-17 L${(count * 26) / 2 - 13},-17 M${-(count * 26) / 2 + 13},-8 L${(count * 26) / 2 - 13},-8`}
        stroke="#a9743f"
        strokeWidth={2.4}
        fill="none"
      />
      <path
        d={`M${-(count * 26) / 2 + 13},-16 L${(count * 26) / 2 - 13},-16 M${-(count * 26) / 2 + 13},-7 L${(count * 26) / 2 - 13},-7`}
        stroke="#6d4322"
        strokeWidth={1}
        fill="none"
        opacity={0.7}
      />
    </g>
  );
}

function Pine({ x, y, scale = 1, delay = 0 }: { x: number; y: number; scale?: number; delay?: number }) {
  return (
    <g transform={`translate(${x} ${y}) scale(${scale})`}>
      <g className="hb-pine" style={{ animationDelay: `${delay}s` }}>
        <ellipse cx={2} cy={2} rx={24} ry={7} fill="#05262c" opacity={0.28} />
        <rect x={-3.5} y={-12} width={7} height={14} fill="#6b472c" stroke="#2a1a10" strokeWidth={1.5} />
        <path d="M0,-58 L17,-22 L-17,-22 Z" fill="#2c6b3d" stroke="#143a20" strokeWidth={2} />
        <path d="M0,-58 L17,-22 L0,-22 Z" fill="#387c46" opacity={0.95} />
        <path d="M0,-45 L20,-8 L-20,-8 Z" fill="#347a44" stroke="#143a20" strokeWidth={2} />
        <path d="M0,-45 L20,-8 L0,-8 Z" fill="#438c50" opacity={0.8} />
        <path d="M0,-31 L23,3 L-23,3 Z" fill="#3f8649" stroke="#143a20" strokeWidth={2} />
        <path d="M0,-31 L23,3 L0,3 Z" fill="#4f9c58" opacity={0.75} />
        <g fill="#d9f0dc" opacity={0.4}>
          <rect x={-2} y={-18} width={4} height={3} rx={1} />
          <rect x={5} y={-10} width={3} height={2.4} rx={1} />
        </g>
      </g>
    </g>
  );
}

function LeafTree({ x, y, scale = 1, delay = 0 }: { x: number; y: number; scale?: number; delay?: number }) {
  return (
    <g transform={`translate(${x} ${y}) scale(${scale})`}>
      <g className="hb-pine" style={{ animationDelay: `${delay}s` }}>
        <ellipse cx={3} cy={2} rx={30} ry={9} fill="#05262c" opacity={0.26} />
        <path d="M-3,2 q-2,-16 0,-26 q3,10 3,26 Z" fill="#6b472c" stroke="#2c1a0c" strokeWidth={1.5} />
        <path d="M0,-18 q-8,-4 -12,-10 M0,-22 q8,-4 12,-9" stroke="#5e3d24" strokeWidth={2.4} fill="none" />
        <path d="M-26,-30 q-3,-15 12,-19 q10,-10 24,-2 q15,2 13,15 q9,12 -6,18 q-16,8 -30,1 q-14,-4 -13,-13 Z" fill="#3d7d41" stroke="#1e4a28" strokeWidth={2.2} />
        <path d="M-18,-34 q5,-10 17,-11 q9,0 12,7 q-13,4 -29,4 Z" fill="#549b52" opacity={0.85} />
        <path d="M-10,-22 q14,-6 26,0 q-8,8 -24,4 Z" fill="#356e3a" opacity={0.7} />
        <g fill="#e8734a">
          <circle cx={-14} cy={-22} r={2.2} />
          <circle cx={4} cy={-30} r={2} />
          <circle cx={16} cy={-20} r={2.3} />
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
        style={{ animationDelay: `${cloud.delay}s`, animationDuration: `${110 / cloud.drift}s` }}
      >
        <ellipse cx={0} cy={0} rx={44} ry={14} fill="#ffffff" opacity={0.42} />
        <ellipse cx={-18} cy={3} rx={24} ry={11} fill="#ffffff" opacity={0.34} />
        <ellipse cx={21} cy={4} rx={27} ry={10} fill="#ffffff" opacity={0.28} />
        <ellipse cx={2} cy={-9} rx={26} ry={13} fill="#ffffff" opacity={0.38} />
      </g>
    </g>
  );
}

/* ------------------------------------------------------------------ */
/* Cabana                                                              */
/* ------------------------------------------------------------------ */

function Cabin({ level }: { level: number }) {
  const base = project(16, 2);
  const x = base.sx - 40;
  const y = base.sy - 96;
  const slate = level >= 5;
  const roof = slate ? "#546a8e" : "#b8483a";
  const roofLight = slate ? "#6d84ab" : "#d2685a";
  const roofDark = slate ? "#3c4d6b" : "#8c3025";

  return (
    <g className="hb-cabin">
      {/* varanda de fundo */}
      <ellipse cx={x + 56} cy={y + 96} rx={82} ry={22} fill="#05262c" opacity={0.26} />

      {/* chaminé + fumaça */}
      <g>
        <rect x={x + 82} y={y - 44} width={16} height={40} fill="#8a5f3d" stroke="#2b1a10" strokeWidth={2} />
        <g fill="#a97a52">
          <rect x={x + 82} y={y - 36} width={16} height={3} />
          <rect x={x + 82} y={y - 26} width={16} height={3} />
          <rect x={x + 82} y={y - 16} width={16} height={3} />
        </g>
        <rect x={x + 78} y={y - 48} width={24} height={6} rx={2} fill="#4a3421" stroke="#241509" strokeWidth={1.5} />
        <g className="hb-smoke">
          <circle cx={x + 90} cy={y - 50} r={5} fill="#f7f2e6" opacity={0.5} />
          <circle cx={x + 96} cy={y - 66} r={7} fill="#f7f2e6" opacity={0.32} />
          <circle cx={x + 88} cy={y - 84} r={9} fill="#f7f2e6" opacity={0.18} />
        </g>
      </g>

      {/* fundação de pedra */}
      <path
        d={`M${x - 10},${y + 74} L${x + 104},${y + 74} L${x + 110},${y + 92} L${x - 4},${y + 92} Z`}
        fill="#8f8577"
        stroke="#2b1a10"
        strokeWidth={2.4}
      />
      <g fill="#a89e8e">
        <path d={`M${x - 4},${y + 79} h26 v7 h-26 Z`} />
        <path d={`M${x + 26},${y + 79} h30 v7 h-30 Z`} opacity={0.85} />
        <path d={`M${x + 60},${y + 79} h36 v7 h-36 Z`} />
      </g>

      {/* parede lateral em sombra (dá volume) */}
      <path d={`M${x + 94},${y + 8} L${x + 122},${y - 2} L${x + 122},${y + 76} L${x + 94},${y + 78} Z`} fill="#7a4c2a" stroke="#2b1a10" strokeWidth={2.4} />
      <path d={`M${x + 94},${y + 20} L${x + 122},${y + 11} M${x + 94},${y + 38} L${x + 122},${y + 29} M${x + 94},${y + 56} L${x + 122},${y + 47}`} stroke="#653c1f" strokeWidth={2} opacity={0.8} />

      {/* corpo de madeira */}
      <rect x={x} y={y} width={96} height={80} rx={2} fill="#ad7847" stroke="#2b1a10" strokeWidth={2.6} />
      {Array.from({ length: 5 }).map((_, row) => (
        <line key={row} x1={x + 2} y1={y + 12 + row * 16} x2={x + 94} y2={y + 12 + row * 16} stroke="#8d5d33" strokeWidth={2} opacity={0.9} />
      ))}
      <g stroke="#c89a63" strokeWidth={1.1} opacity={0.55}>
        <line x1={x + 14} y1={y + 2} x2={x + 14} y2={y + 14} />
        <line x1={x + 80} y1={y + 18} x2={x + 80} y2={y + 30} />
        <line x1={x + 30} y1={y + 34} x2={x + 30} y2={y + 46} />
      </g>

      {/* telhado: duas águas */}
      <path
        d={`M${x - 16},${y + 4} L${x + 48},${y - 40} L${x + 118},${y - 6} L${x + 56},${y + 14} Z`}
        fill={roof}
        stroke="#22140c"
        strokeWidth={2.8}
        strokeLinejoin="round"
      />
      <path d={`M${x + 48},${y - 40} L${x + 118},${y - 6} L${x + 56},${y + 14} Z`} fill={roofDark} />
      <path d={`M${x - 16},${y + 4} L${x + 48},${y - 40} L${x + 56},${y + 14} Z`} fill={roofLight} />
      {Array.from({ length: 4 }).map((_, row) => (
        <path
          key={`sh-${row}`}
          d={`M${x - 10 + row * 6},${y + 2 + row * 7} L${x + 48},${y - 34 + row * 7} L${x + 108 - row * 8},${y - 2 + row * 7}`}
          fill="none"
          stroke="#22140c"
          strokeWidth={1.2}
          opacity={0.28}
        />
      ))}
      <path d={`M${x + 48},${y - 40} L${x + 48},${y - 56}`} stroke="#3e2a1a" strokeWidth={3} />
      <path d={`M${x + 48},${y - 56} l18,4 l-18,5 Z`} fill="#ffcf5c" stroke="#3e2a1a" strokeWidth={1.4} />

      {/* porta + janela */}
      <rect x={x + 36} y={y + 38} width={27} height={42} rx={3} fill="#5b3a22" stroke="#241509" strokeWidth={2} />
      <rect x={x + 39} y={y + 42} width={21} height={16} rx={2} fill="#7a4e2d" opacity={0.7} />
      <rect x={x + 39} y={y + 61} width={21} height={15} rx={2} fill="#7a4e2d" opacity={0.55} />
      <circle cx={x + 58} cy={y + 61} r={2.2} fill="#ffd479" />
      <g className="hb-window-glow">
        <rect x={x + 8} y={y + 40} width={23} height={20} rx={2} fill="#ffe9a8" stroke="#241509" strokeWidth={2} />
        <rect x={x + 8} y={y + 40} width={23} height={6} rx={2} fill="#fff6d4" opacity={0.9} />
        <line x1={x + 19.5} y1={y + 40} x2={x + 19.5} y2={y + 60} stroke="#241509" strokeWidth={1.8} />
        <line x1={x + 8} y1={y + 50} x2={x + 31} y2={y + 50} stroke="#241509" strokeWidth={1.8} />
      </g>
      <g className="hb-window-glow" style={{ animationDelay: "1.2s" }}>
        <rect x={x + 70} y={y + 42} width={18} height={16} rx={2} fill="#ffe9a8" stroke="#241509" strokeWidth={2} />
        <line x1={x + 79} y1={y + 42} x2={x + 79} y2={y + 58} stroke="#241509" strokeWidth={1.6} />
      </g>

      {/* floreiras */}
      <rect x={x + 6} y={y + 60} width={27} height={6} rx={2} fill="#7a4e2d" stroke="#241509" strokeWidth={1.5} />
      <g>
        <circle cx={x + 12} cy={y + 57} r={2.6} fill="#ff9fb6" />
        <circle cx={x + 19} cy={y + 56.4} r={2.2} fill="#ffe27a" />
        <circle cx={x + 26} cy={y + 57} r={2.5} fill="#ff9fb6" />
        <path d={`M${x + 8},${y + 60} q3,-5 6,0 M${x + 18},${y + 60} q3,-6 6,0`} stroke="#3f8a45" strokeWidth={1.6} fill="none" />
      </g>
      <rect x={x + 66} y={y + 60} width={24} height={5} rx={2} fill="#7a4e2d" stroke="#241509" strokeWidth={1.4} />
      <g fill="#c9a5ff">
        <circle cx={x + 71} cy={y + 57.6} r={2} />
        <circle cx={x + 78} cy={y + 57} r={2.3} />
        <circle cx={x + 85} cy={y + 57.6} r={2} />
      </g>

      {/* varanda + corrimão */}
      <rect x={x - 12} y={y + 80} width={128} height={9} rx={2} fill="#c08b51" stroke="#2b1a10" strokeWidth={2} />
      <rect x={x - 12} y={y + 80} width={128} height={3} rx={2} fill="#dda96b" opacity={0.9} />
      <g stroke="#6d4322" strokeWidth={2.4}>
        <line x1={x - 6} y1={y + 80} x2={x - 6} y2={y + 68} />
        <line x1={x + 106} y1={y + 80} x2={x + 106} y2={y + 68} />
      </g>
      <path d={`M${x - 6},${y + 68} L${x + 106},${y + 68}`} stroke="#8a5a2c" strokeWidth={2.6} />
      <g fill="#ffd479">
        <circle cx={x - 6} cy={y + 64} r={4.2} className="hb-lantern" />
        <circle cx={x + 106} cy={y + 64} r={4.2} className="hb-lantern" />
      </g>

      {/* placa pendurada */}
      <g transform={`translate(${x + 48} ${y + 100})`}>
        <line x1={-15} y1={-4} x2={-15} y2={8} stroke="#5b3a22" strokeWidth={2.4} />
        <line x1={15} y1={-4} x2={15} y2={8} stroke="#5b3a22" strokeWidth={2.4} />
        <rect x={-28} y={-12} width={56} height={16} rx={3} fill="#d9b079" stroke="#3e2a1a" strokeWidth={2} />
        <rect x={-25} y={-10} width={50} height={11} rx={2} fill="#efd3a1" opacity={0.75} />
        <text x={0} y={-1.4} textAnchor="middle" fontFamily="Volter, monospace" fontSize={7} fill="#40270f" letterSpacing="0.1em">
          CABANA
        </text>
      </g>
    </g>
  );
}

/* ------------------------------------------------------------------ */
/* Atores                                                              */
/* ------------------------------------------------------------------ */

/* O sprite tem 64x110 com o corpo entre y=12 (topo da cabeça) e y=104
   (pés). Numa baldosa de 64x32 isso dava quase 3 baldosas de altura;
   a 0.76 o boneco fica com ~2.2 baldosas, na proporção de um avatar
   isométrico legível ao lado da casa e do mobiliário. Todos os
   complementos (placa, sombra, mão da vara, balão) derivam daqui. */
const AVATAR_SCALE = 0.76;
const SPRITE_W = 64 * AVATAR_SCALE;
const SPRITE_H = 110 * AVATAR_SCALE;
const FEET_DROP = 104 * AVATAR_SCALE;
const FIGURE_H = (104 - 12) * AVATAR_SCALE;
const HAND_DROP = 58 * AVATAR_SCALE;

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
  const handX = actor.sx + (actor.dir >= 5 || actor.dir === 6 ? -9 : 9);
  const handY = actor.sy - HAND_DROP;
  const bob = Math.sin(time / 620) * 1.4;
  const walkBob = walking ? Math.abs(Math.sin((time / 240) * Math.PI)) * 2 : 0;
  const plateWidth = Math.max(34, actor.name.length * 5.2 + 12);
  const plateTop = actor.sy - FIGURE_H - 17;

  return (
    <g opacity={actor.ghost ? 0.78 : 1}>
      {actor.isMe ? (
        <g className="hb-selection" pointerEvents="none">
          <ellipse cx={actor.sx} cy={actor.sy + 1} rx={20} ry={9} fill="#ffd479" opacity={0.16} />
          <path
            d={`M${actor.sx},${actor.sy - 8} L${actor.sx + HALF_W - 12},${actor.sy} L${actor.sx},${actor.sy + 8} L${actor.sx - HALF_W + 12},${actor.sy} Z`}
            fill="none"
            stroke="#ffe08a"
            strokeWidth={1.4}
            strokeDasharray="5 4"
            opacity={0.85}
          />
        </g>
      ) : null}
      {actor.ghost ? (
        <ellipse cx={actor.sx} cy={actor.sy - 6} rx={18} ry={24} fill="#a5f3fc" opacity={0.12} className="hb-ghost-aura" />
      ) : null}
      <ellipse
        cx={actor.sx}
        cy={actor.sy + 1}
        rx={walking ? 12 : 13.5}
        ry={walking ? 4 : 4.6}
        fill="#062a33"
        opacity={actor.action === "crr" ? 0.3 : 0.26}
      />
      {walking ? (
        <g className="hb-dust" pointerEvents="none">
          <circle cx={actor.sx - 7} cy={actor.sy + 1} r={2} fill="#e8dcc0" />
          <circle cx={actor.sx + 2} cy={actor.sy + 3} r={1.6} fill="#e8dcc0" />
          <circle cx={actor.sx + 8} cy={actor.sy} r={1.8} fill="#e8dcc0" />
        </g>
      ) : null}
      {bobber ? (
        <g>
          <path
            d={`M${handX},${handY} Q${(handX + bobber.sx) / 2},${(handY + bobber.sy) / 2 + 12} ${bobber.sx},${bobber.sy}`}
            fill="none"
            stroke="#f8f1dd"
            strokeWidth={1.1}
            opacity={0.9}
          />
          <g transform={`translate(0 ${bob})`}>
            <circle cx={bobber.sx} cy={bobber.sy} r={3.4} fill="#ff5b4a" stroke="#7d2222" strokeWidth={1} />
            <circle cx={bobber.sx - 0.8} cy={bobber.sy - 1} r={1.3} fill="#ffffff" opacity={0.85} />
          </g>
          <circle cx={bobber.sx} cy={bobber.sy} r={9} fill="none" stroke="#d9f2ff" strokeWidth={1.3} className="hb-ripple" />
          <ellipse cx={bobber.sx} cy={bobber.sy + 3} rx={9} ry={3.2} fill="#053a44" opacity={0.22} />
        </g>
      ) : null}
      <g transform={`translate(0 ${-(walkBob + (seated ? 0 : 0))})`}>
        <image
          href={src}
          x={actor.sx - SPRITE_W / 2}
          y={actor.sy - FEET_DROP}
          width={SPRITE_W}
          height={SPRITE_H}
        />
      </g>
      <g>
        <rect
          x={actor.sx - plateWidth / 2}
          y={plateTop}
          width={plateWidth}
          height={13}
          rx={3.5}
          fill={actor.isMe ? "#f7d27a" : "rgba(20, 14, 6, 0.7)"}
          stroke={actor.isMe ? "#5a3a05" : "rgba(8, 5, 1, 0.55)"}
          strokeWidth={1}
        />
        <rect
          x={actor.sx - plateWidth / 2 + 1.5}
          y={plateTop + 1.4}
          width={plateWidth - 3}
          height={3}
          rx={1.5}
          fill={actor.isMe ? "rgba(255, 255, 255, 0.45)" : "rgba(255, 255, 255, 0.07)"}
        />
        <text
          x={actor.sx}
          y={plateTop + 9.7}
          textAnchor="middle"
          fontSize={7}
          fontFamily="Volter, monospace"
          letterSpacing="0.02em"
          fill={actor.isMe ? "#3d2a04" : "#ffeec8"}
        >
          {actor.name}
        </text>
      </g>
      {actor.afk ? (
        <g fontFamily="Volter, monospace" fill="#ffe9a8">
          <text x={actor.sx + 15} y={actor.sy - FIGURE_H + 2} fontSize={9} className="hb-zz">
            z
          </text>
          <text x={actor.sx + 21} y={actor.sy - FIGURE_H - 4} fontSize={7} className="hb-zz-d" opacity={0.75}>
            Z
          </text>
        </g>
      ) : null}
    </g>
  );
}

/* ------------------------------------------------------------------ */
/* Cena                                                                */
/* ------------------------------------------------------------------ */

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
        <linearGradient id="hbSea" x1="0.1" y1="0" x2="0.5" y2="1">
          <stop offset="0%" stopColor="#6cc6cf" />
          <stop offset="20%" stopColor="#3ba4b5" />
          <stop offset="46%" stopColor="#1c7e93" />
          <stop offset="72%" stopColor="#0e5a6e" />
          <stop offset="100%" stopColor="#063544" />
        </linearGradient>
        <radialGradient id="hbSun" cx="80%" cy="4%" r="52%">
          <stop offset="0%" stopColor="#fff6cf" stopOpacity="0.7" />
          <stop offset="46%" stopColor="#d8f6ff" stopOpacity="0.16" />
          <stop offset="100%" stopColor="#d8f6ff" stopOpacity="0" />
        </radialGradient>
        <radialGradient id="hbDeep" cx="6%" cy="88%" r="70%">
          <stop offset="0%" stopColor="#04232e" stopOpacity="0.72" />
          <stop offset="60%" stopColor="#04232e" stopOpacity="0.22" />
          <stop offset="100%" stopColor="#04232e" stopOpacity="0" />
        </radialGradient>
        <linearGradient id="hbShore" x1="0" y1="0" x2="0.4" y2="1">
          <stop offset="0%" stopColor="#bfeaf0" stopOpacity="0.5" />
          <stop offset="100%" stopColor="#bfeaf0" stopOpacity="0" />
        </linearGradient>
        <linearGradient id="hbLandGrade" x1="1" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#ffe4b0" stopOpacity="0.85" />
          <stop offset="42%" stopColor="#ffe4b0" stopOpacity="0.08" />
          <stop offset="100%" stopColor="#20424f" stopOpacity="0.55" />
        </linearGradient>
        <linearGradient id="hbShimmer" x1="0" y1="0" x2="1" y2="0">
          <stop offset="0%" stopColor="#ffffff" stopOpacity="0" />
          <stop offset="50%" stopColor="#dff8ff" stopOpacity="0.3" />
          <stop offset="100%" stopColor="#ffffff" stopOpacity="0" />
        </linearGradient>
        <linearGradient id="hbPier" x1="0" y1="0" x2="0.6" y2="1">
          <stop offset="0%" stopColor="#bd8f5c" />
          <stop offset="55%" stopColor="#a0713f" />
          <stop offset="100%" stopColor="#815630" />
        </linearGradient>
        <filter id="hbBlur" x="-25%" y="-25%" width="150%" height="150%">
          <feGaussianBlur stdDeviation="7" />
        </filter>
        <filter id="hbSoft" x="-40%" y="-40%" width="180%" height="180%">
          <feGaussianBlur stdDeviation="2.2" />
        </filter>
        <pattern id="hbGrain" width="5" height="5" patternUnits="userSpaceOnUse">
          <circle cx="1" cy="1" r="0.65" fill="#ffffff" opacity="0.1" />
          <circle cx="3.4" cy="3.6" r="0.5" fill="#04232e" opacity="0.08" />
        </pattern>
      </defs>

      {/* água de ponta a ponta: o palco inteiro é a laguna */}
      <rect x={VIEWBOX.x} y={VIEWBOX.y} width={VIEWBOX.w} height={VIEWBOX.h} fill="url(#hbSea)" pointerEvents="none" />
      <rect x={VIEWBOX.x} y={VIEWBOX.y} width={VIEWBOX.w} height={VIEWBOX.h} fill="url(#hbSun)" pointerEvents="none" />
      <rect x={VIEWBOX.x} y={VIEWBOX.y} width={VIEWBOX.w} height={VIEWBOX.h} fill="url(#hbDeep)" pointerEvents="none" />
      <rect x={VIEWBOX.x} y={VIEWBOX.y} width={VIEWBOX.w} height={VIEWBOX.h} fill={biome.sky[0]} opacity={0.05} pointerEvents="none" />

      {/* caustics + brilho da superfície */}
      <g pointerEvents="none" className="hb-water-surface">
        <g className="hb-caustics" stroke="#e9fbff" strokeWidth={2} fill="none" opacity={0.16}>
          <path d={`M${VIEWBOX.x - 40},${VIEWBOX.y + 120} q80,-16 160,0 q80,16 160,0 q80,-16 160,0 q80,16 160,0 q80,-16 160,0`} />
          <path d={`M${VIEWBOX.x - 40},${VIEWBOX.y + 250} q80,18 160,0 q80,-18 160,0 q80,18 160,0 q80,-18 160,0`} />
          <path d={`M${VIEWBOX.x - 40},${VIEWBOX.y + 390} q80,-14 160,0 q80,14 160,0 q80,-14 160,0 q80,14 160,0`} />
          <path d={`M${VIEWBOX.x - 40},${VIEWBOX.y + 520} q80,16 160,0 q80,-16 160,0 q80,16 160,0`} />
        </g>
        <g>
          <rect
            className="hb-water-band"
            x={VIEWBOX.x - 140}
            y={VIEWBOX.y}
            width={VIEWBOX.w * 0.36}
            height={VIEWBOX.h}
            fill="url(#hbShimmer)"
            opacity={0.4}
          />
          <rect
            className="hb-water-band hb-water-band-b"
            x={VIEWBOX.x + 300}
            y={VIEWBOX.y}
            width={VIEWBOX.w * 0.26}
            height={VIEWBOX.h}
            fill="url(#hbShimmer)"
            opacity={0.26}
          />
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
            opacity={0.16}
            style={{ animationDelay: `${reflection.delay * 0.7}s` }}
          />
        ))}
        {SCENE.fishShadows.map((fish, index) => (
          <g key={`fs-${index}`} transform={`translate(${fish.x} ${fish.y}) scale(${fish.scale})`}>
            <g className="hb-underfish" style={{ animationDelay: `${fish.delay * 0.8}s` }}>
              <path d="M-7,0 q4,-3.4 9,0 q-5,3.4 -9,0 Z" fill="#06313d" opacity={0.22} />
              <path d="M-7,0 l-4,-3 l0,6 Z" fill="#06313d" opacity={0.22} />
            </g>
          </g>
        ))}
      </g>

      {/* espuma e ondas */}
      <g pointerEvents="none">
        {SCENE.waves.map((wave, index) => (
          <path
            key={`w-${index}`}
            d={wave.flip ? `M${wave.x - 6},${wave.y} q6,-3.4 12,0` : `M${wave.x - 6},${wave.y + 1} q6,3.4 12,0`}
            stroke="#e2f8ff"
            strokeWidth={1.5}
            fill="none"
            opacity={0.2}
            className="hb-wave"
            style={{ animationDelay: `${wave.delay * 0.8}s` }}
          />
        ))}
        {SCENE.sparkles.map((sparkle, index) => (
          <ellipse
            key={`s-${index}`}
            cx={sparkle.x}
            cy={sparkle.y - 2}
            rx={8}
            ry={2.4}
            fill="#e6fbff"
            opacity={0.42}
            className="hb-sparkle"
            style={{ animationDelay: `${sparkle.delay * 0.7}s` }}
          />
        ))}
      </g>

      {/* água rasa: halo macio acompanhando a costa (sem losangos) */}
      <path d={SCENE.foam} stroke="#cdf2f6" strokeWidth={34} fill="none" opacity={0.2} filter="url(#hbBlur)" pointerEvents="none" />
      <path d={SCENE.foam} stroke="#a8e6ec" strokeWidth={13} fill="none" opacity={0.2} pointerEvents="none" />

      {/* sombra da terra na água */}
      <path d={SCENE.landPath} transform="translate(0 14)" fill="#04222c" opacity={0.46} filter="url(#hbBlur)" pointerEvents="none" />

      {/* chão */}
      {tiles.map((tile) => {
        const palette =
          tile.kind === "grass"
            ? (["#477f3b", "#4a853e", "#437a37"] as [string, string, string])
            : tile.kind === "sand"
              ? (["#d6bb84", "#cfb37c", "#dcc28e"] as [string, string, string])
              : (["#a9743f", "#a16d3a", "#ae7945"] as [string, string, string]);
        const color = palette[((tile.x * 3 + tile.y * 5) % 3 + 3) % 3];
        return <path key={`t-${tile.x}-${tile.y}`} d={tile.d} fill={color} />;
      })}

      {/* manchas de capim + textura */}
      <g pointerEvents="none">
        {SCENE.grassPatches.map((patch, index) => (
          <ellipse
            key={`gp-${index}`}
            cx={patch.x}
            cy={patch.y}
            rx={26 * patch.s}
            ry={12 * patch.s}
            fill="#2f6428"
            opacity={0.14}
          />
        ))}
        <path d={SCENE.landPath} fill="url(#hbGrain)" opacity={0.55} />
      </g>

      {/* luz do sol + profundidade no chão */}
      <g pointerEvents="none">
        <path d={SCENE.landPath} fill="url(#hbSun)" opacity={0.34} />
        <path d={SCENE.landPath} fill="url(#hbLandGrade)" opacity={0.5} style={{ mixBlendMode: "soft-light" }} />
        <path d={SCENE.landPath} fill="url(#hbDeep)" opacity={0.18} />
      </g>

      {/* caminho de pedra até a cabana */}
      <g pointerEvents="none" opacity={0.85}>
        {[
          [13, 9],
          [14, 8],
          [15, 7],
          [15, 6],
          [16, 5],
          [16, 4],
        ].map(([x, y], index) => {
          const p = project(x, y);
          return (
            <g key={`path-${index}`}>
              <ellipse cx={p.sx} cy={p.sy + 1} rx={19} ry={7} fill="#8f7648" opacity={0.22} />
              <ellipse cx={p.sx - 7} cy={p.sy + 1} rx={6.4} ry={3.2} fill="#c9b183" opacity={0.9} />
              <ellipse cx={p.sx + 6} cy={p.sy + 4} rx={5.4} ry={2.8} fill="#d3bd90" opacity={0.85} />
              <ellipse cx={p.sx + 1} cy={p.sy - 3} rx={4.8} ry={2.6} fill="#bfa678" opacity={0.8} />
              <ellipse cx={p.sx + 13} cy={p.sy - 1} rx={4} ry={2.2} fill="#c5ad7e" opacity={0.7} />
            </g>
          );
        })}
      </g>

      {/* taboas do píer */}
      <g pointerEvents="none">
        <path d={SCENE.dockShadow} transform="translate(0 7)" fill="#04222c" opacity={0.26} filter="url(#hbSoft)" />
        {tiles
          .filter((tile) => tile.kind === "pier")
          .map((tile) => (
            <path key={`pd-${tile.x}-${tile.y}`} d={tile.d} fill="#9c6c3c" stroke="#4d2d12" strokeWidth={1.6} />
          ))}
        {SCENE.plankBands.map((band, index) => (
          <path
            key={`pb-${index}`}
            d={band.d}
            fill={["#b3834e", "#a97743", "#bb8b57", "#ad7d49"][band.tone]}
          />
        ))}
        {SCENE.plankRows.map((plank, index) => (
          <g key={`pr-${index}`}>
            <line x1={plank.x1} y1={plank.y1 - 1.2} x2={plank.x2} y2={plank.y2 - 1.2} stroke="#e0b989" strokeWidth={1.4} opacity={0.35} />
            <line x1={plank.x1} y1={plank.y1} x2={plank.x2} y2={plank.y2} stroke="#6a4220" strokeWidth={1.5} opacity={0.55} />
          </g>
        ))}
      </g>

      {/* postes e cordas */}
      <g pointerEvents="none">
        {SCENE.posts.map((post, index) => (
          <g key={`post-${index}`}>
            <ellipse cx={post.x} cy={post.y + 2} rx={5.6} ry={2.6} fill="#062a33" opacity={0.3} />
            <rect x={post.x - 2.6} y={post.y - post.h} width={5.2} height={post.h} fill="#6b4322" stroke="#2b1a10" strokeWidth={1.2} />
            <rect x={post.x - 2.6} y={post.y - post.h} width={1.8} height={post.h} fill="#8f5d2f" opacity={0.85} />
            <ellipse cx={post.x} cy={post.y - post.h} rx={3.4} ry={1.7} fill="#c1945d" stroke="#2b1a10" strokeWidth={0.9} />
          </g>
        ))}
        {SCENE.ropes.map((rope, index) => (
          <path key={`rope-${index}`} d={rope.d} stroke="#e2ce9e" strokeWidth={1.1} fill="none" opacity={0.6} />
        ))}
      </g>

      {/* grama, flores, pedras, cogumelos */}
      <g pointerEvents="none">
        {SCENE.grassTufts.map((tuft, index) => (
          <g key={`g-${index}`} transform={`translate(${tuft.x} ${tuft.y}) scale(${tuft.s})`}>
            <path
              className="hb-grass"
              style={{ animationDelay: `${(index % 7) * 0.4}s` }}
              d="M0,0 l1,-5 l1.4,5 M3.4,0 l1.2,-4 l1.4,4 M-3.4,0 l1,-3.4 l1.2,3.4"
              stroke="#2f6b2c"
              strokeWidth={1.3}
              fill="none"
              opacity={0.65}
            />
          </g>
        ))}
        {SCENE.pebbles.map((pebble, index) => (
          <ellipse key={`pb-${index}`} cx={pebble.x} cy={pebble.y} rx={pebble.r} ry={pebble.r * 0.62} fill="#b9a67f" opacity={0.5} />
        ))}
        {SCENE.flowers.map((flower, index) => (
          <g key={`fl-${index}`} className="hb-flower" style={{ animationDelay: `${flower.delay * 0.6}s` }}>
            <circle cx={flower.x} cy={flower.y} r={1.9} fill={flower.color} opacity={0.95} />
            <circle cx={flower.x} cy={flower.y} r={0.75} fill="#fff6cf" />
          </g>
        ))}
        {SCENE.mushrooms.map((mushroom, index) => (
          <g key={`ms-${index}`} transform={`translate(${mushroom.x} ${mushroom.y}) scale(${mushroom.s})`}>
            <rect x={-0.9} y={-2} width={1.8} height={3} fill="#f3e6c8" />
            <path d="M-3,-2 q3,-4 6,0 Z" fill="#e8734a" stroke="#8c3a20" strokeWidth={0.5} />
          </g>
        ))}
      </g>

      {/* nenúfares */}
      <g pointerEvents="none">
        {SCENE.lilies.map((lily, index) => (
          <Lily key={`l-${index}`} x={lily.x} y={lily.y} delay={lily.delay} />
        ))}
      </g>

      {/* margem: areia molhada + espuma animada */}
      <path d={SCENE.foam} transform="translate(4 4)" stroke="#a3844f" strokeWidth={13} fill="none" opacity={0.5} filter="url(#hbSoft)" pointerEvents="none" />
      <path d={SCENE.foam} stroke="#f2fdff" strokeWidth={2.6} fill="none" opacity={0.55} className="hb-foam" pointerEvents="none" strokeLinecap="round" />
      <path d={SCENE.foam} stroke="#dff6f9" strokeWidth={6} fill="none" opacity={0.16} pointerEvents="none" strokeLinecap="round" />
      <g pointerEvents="none" opacity={0.3}>
        {[
          [6, 8],
          [4, 6],
          [10, 12],
        ].map(([x, y], index) => {
          const p = project(x, y);
          return (
            <g key={`ring-${index}`} className="hb-ripple-ring" style={{ animationDelay: `${index * 1.6}s` }}>
              <ellipse cx={p.sx} cy={p.sy} rx={20} ry={8} fill="none" stroke="#dff6f9" strokeWidth={1.4} />
              <ellipse cx={p.sx} cy={p.sy} rx={12} ry={5} fill="none" stroke="#dff6f9" strokeWidth={1} />
            </g>
          );
        })}
      </g>

      {/* vegetação e objetos */}
      <g pointerEvents="none">
        <Pine x={project(19, 1).sx} y={project(19, 1).sy} scale={1.22} delay={0.2} />
        <Pine x={project(18, 4).sx} y={project(18, 4).sy} scale={1} delay={1.1} />
        <Pine x={project(19, 7).sx} y={project(19, 7).sy} scale={0.88} delay={0.7} />
        <Pine x={project(17, 1).sx} y={project(17, 1).sy} scale={1.16} delay={0.5} />
        <Pine x={project(20, 3).sx} y={project(20, 3).sy} scale={0.94} delay={1.4} />
        <Pine x={project(18, 9).sx} y={project(18, 9).sy} scale={0.94} delay={1.4} />
        <Pine x={project(19, 12).sx} y={project(19, 12).sy} scale={0.9} delay={0.9} />
        <Pine x={project(21, 8).sx} y={project(21, 8).sy} scale={0.86} delay={1.8} />
        <LeafTree x={project(20, 12).sx} y={project(20, 12).sy} scale={0.94} delay={1.2} />
        <LeafTree x={project(15, 4).sx} y={project(15, 4).sy} scale={0.86} delay={0.4} />
        <LeafTree x={project(21, 3).sx} y={project(21, 3).sy} scale={0.8} delay={1.7} />
      </g>

      <g pointerEvents="none">
        <Bush x={project(16, 6).sx} y={project(16, 6).sy} s={1.05} tone={0} />
        <Bush x={project(15, 11).sx} y={project(15, 11).sy} s={0.92} tone={1} />
        <Bush x={project(17, 9).sx} y={project(17, 9).sy} s={0.8} tone={2} />
        <Bush x={project(13, 12).sx} y={project(13, 12).sy} s={1.08} tone={1} />
        <Bush x={project(20, 5).sx} y={project(20, 5).sy} s={0.86} tone={0} />
        <Bush x={project(20, 11).sx} y={project(20, 11).sy} s={0.9} tone={2} />
      </g>

      <g pointerEvents="none">
        <Rock x={project(12, 12).sx} y={project(12, 12).sy} s={1.05} />
        <Rock x={project(16, 12).sx} y={project(16, 12).sy} s={0.8} />
        <Rock x={project(10, 9).sx} y={project(10, 9).sy} s={0.72} />
        <Rock x={project(6, 6).sx} y={project(6, 6).sy} s={0.95} />
        <Rock x={project(5, 4).sx} y={project(5, 4).sy} s={0.64} />
        <Rock x={project(18, 13).sx} y={project(18, 13).sy} s={0.78} />
      </g>

      <g pointerEvents="none">
        <Fence x={project(15, 3).sx} y={project(15, 3).sy} count={4} />
        <Barrel x={project(17, 5).sx} y={project(17, 5).sy} />
        <Crate x={project(16, 10).sx} y={project(16, 10).sy} s={0.9} />
        <Crate x={project(17, 11).sx} y={project(17, 11).sy} s={0.72} />
        <Sign x={project(15, 8).sx} y={project(15, 8).sy} />
        <LanternPost x={project(14, 10).sx} y={project(14, 10).sy} />
        <LanternPost x={project(13, 6).sx} y={project(13, 6).sy} />
      </g>

      {/* caniço e barco */}
      <g pointerEvents="none">
        <Reed x={project(6, 5).sx} y={project(6, 5).sy} s={0.66} />
        <Reed x={project(7, 6).sx} y={project(7, 6).sy} s={0.72} />
        <Reed x={project(8, 7).sx} y={project(8, 7).sy} s={0.58} />
        <Reed x={project(4, 2).sx} y={project(4, 2).sy} s={0.7} />
        <Reed x={project(9, 8).sx} y={project(9, 8).sy} s={0.52} />
        <Reed x={project(10, 9).sx} y={project(10, 9).sy} s={0.6} />
        <Reed x={project(11, 11).sx} y={project(11, 11).sy} s={0.56} />
        <Reed x={project(3, 1).sx} y={project(3, 1).sy} s={0.66} />
        <Reed x={project(12, 12).sx} y={project(12, 12).sy} s={0.5} />
        <Boat x={project(8, 11).sx} y={project(8, 11).sy} />
      </g>

      {/* ilhota de pedra no meio da água */}
      <g pointerEvents="none">
        <ellipse cx={project(3, 8).sx} cy={project(3, 8).sy + 4} rx={34} ry={14} fill="#05262c" opacity={0.28} />
        <ellipse cx={project(3, 8).sx} cy={project(3, 8).sy + 2} rx={28} ry={11} fill="#2b8ea0" opacity={0.5} />
        <Rock x={project(3, 8).sx} y={project(3, 8).sy} s={1.35} />
        <Rock x={project(3, 8).sx + 18} y={project(3, 8).sy + 7} s={0.8} />
        <g transform={`translate(${project(3, 8).sx - 8} ${project(3, 8).sy - 15})`}>
          <path d="M0,0 l1,-7 l1.6,7 M4,0 l1.2,-5 l1.4,5 M-3,0 l1,-4 l1.3,4" stroke="#2f6b2c" strokeWidth={1.6} fill="none" />
        </g>
      </g>

      {/* pedras na beira da água */}
      <g pointerEvents="none">
        {[
          [5, 5, 0.6],
          [7, 7, 0.5],
          [9, 9, 0.56],
          [11, 11, 0.46],
          [13, 12, 0.54],
        ].map(([x, y, s], index) => {
          const p = project(x, y);
          return (
            <g key={`wr-${index}`}>
              <ellipse cx={p.sx} cy={p.sy + 2} rx={16 * s} ry={6 * s} fill="#05262c" opacity={0.22} />
              <Rock x={p.sx} y={p.sy} s={s} />
            </g>
          );
        })}
      </g>

      <Cabin level={houseLevel} />

      {/* vaga-lumes */}
      {lakeLevel >= 2 ? (
        <g className="hb-fireflies" pointerEvents="none">
          {Array.from({ length: 16 }).map((_, index) => {
            const x = VIEWBOX.x + 90 + ((index * 149) % (VIEWBOX.w - 180));
            const y = VIEWBOX.y + 120 + ((index * 97) % 300);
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

      {/* peixes saltando */}
      <g className="hb-fish-jump" pointerEvents="none">
        <ellipse cx={project(4, 6).sx} cy={project(4, 6).sy - 14} rx={7} ry={3} fill="#dff3fb" />
        <path d={`M${project(4, 6).sx - 7},${project(4, 6).sy - 14} l-5,-4 l0,8 Z`} fill="#b9dcea" />
      </g>

      {/* tiles clicáveis */}
      <g>
        {tiles
          .filter((tile) => tile.x < ROOM_W && tile.y < ROOM_H)
          .map((tile) => (
            <path
              key={`c-${tile.x}-${tile.y}`}
              d={tile.d}
              fill="transparent"
              className={tile.kind === "water" ? "hb-tile is-water" : "hb-tile"}
              onClick={() => onTileClick(tile.x, tile.y)}
            />
          ))}
        {SCENE.water
          .filter((tile) => tile.x < ROOM_W && tile.y < ROOM_H)
          .map((tile) => (
            <path
              key={`cw-${tile.x}-${tile.y}`}
              d={tile.d}
              fill="transparent"
              className="hb-tile is-water"
              onClick={() => onTileClick(tile.x, tile.y)}
            />
          ))}
      </g>
    </>
  );
}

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
          const top = ((actor.sy - FIGURE_H - 26 - VIEWBOX.y) / VIEWBOX.h) * 100;
          return { actor, left, top };
        }),
    [actors],
  );

  return (
    <div
      className="hb-stage"
      style={{
        aspectRatio: VIEWBOX_RATIO,
        width: `min(100%, calc(100dvh * ${(VIEWBOX.w / VIEWBOX.h).toFixed(4)}))`,
      }}
    >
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
