"use client";

import { memo, useMemo } from "react";
import {
  HALF_H,
  HALF_W,
  ROOM_H,
  ROOM_W,
  VIEWBOX,
  WALL_H,
  isWater,
  project,
  tileKind,
} from "@/lib/room";

const OX = (ROOM_H - 1) * HALF_W;
const OY = WALL_H - HALF_H;
const RIGHT_LEN = ROOM_W * HALF_W;
const LEFT_LEN = ROOM_H * HALF_W;

const RIGHT_END = { sx: project(ROOM_W - 1, 0).sx + HALF_W, sy: project(ROOM_W - 1, 0).sy };
const LEFT_END = { sx: project(0, ROOM_H - 1).sx - HALF_W, sy: project(0, ROOM_H - 1).sy };

const DECK_COLORS = ["#c9955a", "#c28c52", "#cf9c63"];
const SAND_COLORS = ["#e3c98f", "#dcc089"];
const WATER_COLORS = ["#33809e", "#2f7896", "#35879f"];

function tilePolygon(x: number, y: number) {
  const c = project(x, y);
  return {
    c,
    d: `M${c.sx},${c.sy - 16} L${c.sx + 32},${c.sy} L${c.sx},${c.sy + 16} L${c.sx - 32},${c.sy} Z`,
  };
}

const geometry = (() => {
  const deck: string[][] = [[], [], []];
  const sand: string[][] = [[], []];
  const water: string[][] = [[], []];
  const seams: string[] = [];
  const planks: string[] = [];
  const foam: string[] = [];

  for (let y = 0; y < ROOM_H; y++) {
    for (let x = 0; x < ROOM_W; x++) {
      const kind = tileKind(x, y);
      const { c, d } = tilePolygon(x, y);
      seams.push(d);

      if (kind === "deck") {
        deck[(x * 3 + y * 5) % 3].push(d);
        planks.push(`M${c.sx - 16},${c.sy - 8} L${c.sx + 16},${c.sy + 8}`);
        planks.push(`M${c.sx - 26},${c.sy - 3} L${c.sx - 6},${c.sy + 7}`);
      } else if (kind === "sand") {
        sand[(x + y) % 2].push(d);
      } else {
        water[(x + y) % 2].push(d);
        if (!isWater(x + 1, y)) {
          foam.push(`M${c.sx + 32},${c.sy} L${c.sx},${c.sy + 16}`);
        }
        if (!isWater(x, y + 1)) {
          foam.push(`M${c.sx},${c.sy + 16} L${c.sx - 32},${c.sy}`);
        }
        if (!isWater(x - 1, y)) {
          foam.push(`M${c.sx - 32},${c.sy} L${c.sx},${c.sy - 16}`);
        }
        if (!isWater(x, y - 1)) {
          foam.push(`M${c.sx},${c.sy - 16} L${c.sx + 32},${c.sy}`);
        }
      }
    }
  }

  return {
    deck: deck.map((group) => group.join(" ")),
    sand: sand.map((group) => group.join(" ")),
    water: water.map((group) => group.join(" ")),
    waterMask: water.flat().join(" "),
    seams: seams.join(" "),
    planks: planks.join(" "),
    foam: foam.join(" "),
  };
})();

function RoomStaticBase({ onTileClick }: { onTileClick: (x: number, y: number) => void }) {
  const tiles = useMemo(() => {
    const list: { x: number; y: number; kind: string; d: string }[] = [];
    for (let y = 0; y < ROOM_H; y++) {
      for (let x = 0; x < ROOM_W; x++) {
        list.push({ x, y, kind: tileKind(x, y), d: tilePolygon(x, y).d });
      }
    }
    return list;
  }, []);

  return (
    <svg
      className="room-svg"
      viewBox={`${VIEWBOX.x} ${VIEWBOX.y} ${VIEWBOX.w} ${VIEWBOX.h}`}
      preserveAspectRatio="xMidYMid meet"
      aria-label="Lago dos Pinheiros"
      role="img"
      shapeRendering="crispEdges"
    >
      <defs>
        <pattern id="wallpaperR" width="26" height={WALL_H} patternUnits="userSpaceOnUse">
          <rect width="26" height={WALL_H} fill="#a9743f" />
          <rect width="2" height={WALL_H} fill="#84512a" />
          <rect x="4" width="6" height={WALL_H} fill="#b8834b" opacity="0.5" />
          <rect x="17" y="34" width="2" height="2" fill="#784a24" opacity="0.7" />
          <rect x="17" y="112" width="2" height="2" fill="#784a24" opacity="0.7" />
          <rect x="9" y="148" width="11" height="2" fill="#b8834b" opacity="0.45" />
        </pattern>
        <linearGradient id="wallShadeR" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#000000" stopOpacity="0.16" />
          <stop offset="60%" stopColor="#000000" stopOpacity="0" />
          <stop offset="100%" stopColor="#000000" stopOpacity="0.22" />
        </linearGradient>
        <linearGradient id="wallShadeL" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#000000" stopOpacity="0.3" />
          <stop offset="55%" stopColor="#000000" stopOpacity="0.12" />
          <stop offset="100%" stopColor="#000000" stopOpacity="0.34" />
        </linearGradient>
        <mask id="waterMask" maskUnits="userSpaceOnUse" x={VIEWBOX.x} y={VIEWBOX.y} width={VIEWBOX.w} height={VIEWBOX.h}>
          <path d={geometry.waterMask} fill="#ffffff" />
        </mask>
      </defs>

      {/* ---------- parede direita ---------- */}
      <g transform={`matrix(1 0.5 0 1 ${OX} ${OY})`}>
        <rect x="0" y={-WALL_H} width={RIGHT_LEN} height={WALL_H} fill="#a9743f" />
        <rect x="0" y={-WALL_H} width={RIGHT_LEN} height={WALL_H} fill="url(#wallpaperR)" />
        <rect x="0" y={-WALL_H} width={RIGHT_LEN} height={WALL_H} fill="url(#wallShadeR)" />
        <rect x="0" y={-WALL_H} width={RIGHT_LEN} height="12" fill="#7a4c25" />
        <rect x="0" y={-WALL_H + 12} width={RIGHT_LEN} height="3" fill="#c08b51" opacity="0.6" />
        <rect x="0" y="-20" width={RIGHT_LEN} height="20" fill="#6b4322" />
        <rect x="0" y="-20" width={RIGHT_LEN} height="4" fill="#9c6a37" />
        <rect x="0" y="-4" width={RIGHT_LEN} height="4" fill="#4f3018" opacity="0.8" />

        {/* janela para o lago */}
        <g>
          <rect x="106" y="-156" width="152" height="106" fill="#4f3018" />
          <rect x="112" y="-150" width="140" height="94" fill="#3d5f8c" />
          <rect x="112" y="-150" width="140" height="46" fill="#5a7fae" />
          <rect x="112" y="-116" width="140" height="12" fill="#7c9cc4" opacity="0.7" />
          <circle cx="216" cy="-128" r="13" fill="#ffe1a0" />
          <circle cx="216" cy="-128" r="8" fill="#fff3cf" />
          <polygon points="112,-104 142,-134 170,-110 198,-140 226,-104 252,-104 252,-98 112,-98" fill="#33425f" />
          <rect x="112" y="-104" width="140" height="48" fill="#356f92" />
          <rect x="112" y="-104" width="140" height="4" fill="#4b93b4" />
          <g fill="#8fd3ee" opacity="0.35">
            <rect x="130" y="-96" width="26" height="2" />
            <rect x="186" y="-88" width="34" height="2" />
            <rect x="146" y="-76" width="20" height="2" />
          </g>
          <rect x="178" y="-150" width="5" height="94" fill="#4f3018" />
          <rect x="112" y="-104" width="140" height="5" fill="#4f3018" />
          <rect x="106" y="-156" width="152" height="6" fill="#6b4322" />
          <rect x="106" y="-56" width="152" height="6" fill="#6b4322" />
        </g>

        {/* troféu de peixe */}
        <g>
          <rect x="300" y="-126" width="76" height="54" fill="#4f3018" />
          <rect x="304" y="-122" width="68" height="46" fill="#8a5a2c" />
          <g transform="translate(338 -99)">
            <ellipse rx="24" ry="10" fill="#c9a24a" />
            <ellipse rx="24" ry="10" fill="none" stroke="#8a6a2a" strokeWidth="2" />
            <polygon points="22,0 38,-11 38,11" fill="#c9a24a" />
            <polygon points="22,0 38,-11 38,11" fill="none" stroke="#8a6a2a" strokeWidth="2" />
            <circle cx="-16" cy="-3" r="2.5" fill="#2a1b12" />
            <path d="M-6,-6 L-4,0 L-8,0 Z" fill="#8a6a2a" />
            <path d="M-24,0 L-30,-7" stroke="#8a6a2a" strokeWidth="2" />
          </g>
        </g>

        {/* suporte com varas de pesca */}
        <g>
          <rect x="52" y="-80" width="46" height="5" fill="#4f3018" />
          <rect x="52" y="-80" width="46" height="2" fill="#7a4c25" />
          <g stroke="#c9a06a" strokeWidth="2.5" strokeLinecap="round">
            <path d="M60,-78 L56,-26" />
            <path d="M76,-78 L74,-22" />
            <path d="M92,-78 L94,-28" />
          </g>
          <g fill="#3b4a58">
            <circle cx="59" cy="-62" r="2.5" />
            <circle cx="75" cy="-58" r="2.5" />
            <circle cx="93" cy="-60" r="2.5" />
          </g>
          <path d="M56,-26 L51,-16" stroke="#f6efdd" strokeWidth="1" />
          <path d="M74,-22 L70,-12" stroke="#f6efdd" strokeWidth="1" />
        </g>
      </g>

      {/* ---------- parede esquerda ---------- */}
      <g transform={`matrix(-1 0.5 0 1 ${OX} ${OY})`}>
        <rect x="0" y={-WALL_H} width={LEFT_LEN} height={WALL_H} fill="#a9743f" />
        <rect x="0" y={-WALL_H} width={LEFT_LEN} height={WALL_H} fill="url(#wallpaperR)" />
        <rect x="0" y={-WALL_H} width={LEFT_LEN} height={WALL_H} fill="url(#wallShadeL)" />
        <rect x="0" y={-WALL_H} width={LEFT_LEN} height="12" fill="#6b4322" />
        <rect x="0" y={-20} width={LEFT_LEN} height="20" fill="#5b3a1c" />
        <rect x="0" y={-20} width={LEFT_LEN} height="4" fill="#8a5a2c" />

        {/* rede de pesca pendurada */}
        <g>
          <rect x="42" y="-146" width="104" height="104" fill="#3d4a33" opacity="0.9" />
          <g stroke="#7c8f5d" strokeWidth="1.5" opacity="0.9">
            <path d="M42,-136 H146" />
            <path d="M42,-122 H146" />
            <path d="M42,-108 H146" />
            <path d="M42,-94 H146" />
            <path d="M42,-80 H146" />
            <path d="M42,-66 H146" />
            <path d="M56,-146 V-42" />
            <path d="M72,-146 V-42" />
            <path d="M88,-146 V-42" />
            <path d="M104,-146 V-42" />
            <path d="M120,-146 V-42" />
            <path d="M134,-146 V-42" />
          </g>
          <rect x="38" y="-150" width="112" height="6" fill="#4f3018" />
          <rect x="38" y="-46" width="112" height="6" fill="#4f3018" />
          <rect x="36" y="-150" width="6" height="110" fill="#4f3018" />
          <rect x="146" y="-150" width="6" height="110" fill="#4f3018" />
          <g fill="#c9a24a">
            <ellipse cx="66" cy="-120" rx="9" ry="5" />
            <polygon points="75,-120 82,-125 82,-115" fill="#c9a24a" />
            <ellipse cx="118" cy="-92" rx="8" ry="4" />
            <polygon points="126,-92 132,-96 132,-88" fill="#c9a24a" />
          </g>
        </g>

        {/* placa LAGO */}
        <g>
          <rect x="196" y="-140" width="122" height="46" fill="#4f3018" />
          <rect x="200" y="-136" width="114" height="38" fill="#a9743f" />
          <rect x="200" y="-136" width="114" height="4" fill="#c08b51" opacity="0.6" />
          <g transform="translate(257 -110) scale(-1 1)">
            <text
              x="0"
              y="0"
              textAnchor="middle"
              fontFamily="Silkscreen, monospace"
              fontSize="19"
              fill="#3a2410"
            >
              LAGO
            </text>
          </g>
        </g>

        {/* luminária de parede */}
        <g>
          <rect x="326" y="-120" width="4" height="12" fill="#3b4a58" />
          <rect x="320" y="-136" width="22" height="4" fill="#3b4a58" />
          <circle cx="330" cy="-118" r="22" fill="#ffd479" opacity="0.15" />
          <rect x="322" y="-132" width="18" height="16" fill="#2b3a4a" />
          <rect x="325" y="-129" width="12" height="10" fill="#ffe1a0" />
          <rect x="325" y="-129" width="12" height="3" fill="#fff3cf" />
          <path d="M320,-116 L342,-116 L337,-111 L325,-111 Z" fill="#3b4a58" />
        </g>
      </g>

      {/* ---------- piso ---------- */}
      <g>
        {geometry.deck.map((d, index) => (
          <path key={`deck-${index}`} d={d} fill={DECK_COLORS[index]} />
        ))}
        {geometry.sand.map((d, index) => (
          <path key={`sand-${index}`} d={d} fill={SAND_COLORS[index]} />
        ))}
        {geometry.water.map((d, index) => (
          <path key={`water-${index}`} d={d} fill={WATER_COLORS[index]} />
        ))}

        <path d={geometry.planks} stroke="#a3703c" strokeWidth="1.4" opacity="0.5" fill="none" />
        <path d={geometry.seams} stroke="#6b4a24" strokeWidth="0.8" opacity="0.18" fill="none" />

        {/* sombra das paredes no piso */}
        <polygon
          points={`${OX},${OY - HALF_H} ${RIGHT_END.sx},${RIGHT_END.sy} ${RIGHT_END.sx},${RIGHT_END.sy + 13} ${OX},${OY + HALF_H - 3}`}
          fill="#000000"
          opacity="0.12"
        />
        <polygon
          points={`${OX},${OY - HALF_H} ${LEFT_END.sx},${LEFT_END.sy} ${LEFT_END.sx},${LEFT_END.sy + 13} ${OX},${OY + HALF_H - 3}`}
          fill="#000000"
          opacity="0.16"
        />

        {/* espuma da margem */}
        <path d={geometry.foam} stroke="#d8f2ff" strokeWidth="2.5" opacity="0.5" fill="none" />
        <path d={geometry.foam} stroke="#ffffff" strokeWidth="1" opacity="0.5" fill="none" />

        {/* brilho da água */}
        <g mask="url(#waterMask)">
          <g className="water-shimmer">
            <rect x="-60" y="200" width="900" height="5" fill="#bdeafd" opacity="0.13" />
            <rect x="-60" y="252" width="900" height="4" fill="#bdeafd" opacity="0.1" />
            <rect x="-60" y="300" width="900" height="6" fill="#bdeafd" opacity="0.09" />
            <rect x="-60" y="352" width="900" height="4" fill="#bdeafd" opacity="0.12" />
            <rect x="-60" y="404" width="900" height="5" fill="#bdeafd" opacity="0.08" />
          </g>
        </g>
      </g>

      {/* ---------- áreas de clique ---------- */}
      <g>
        {tiles.map((tile) => (
          <path
            key={`${tile.x}-${tile.y}`}
            d={tile.d}
            className={tile.kind === "water" ? "tile-hit water" : "tile-hit"}
            onPointerDown={(event) => {
              event.preventDefault();
              onTileClick(tile.x, tile.y);
            }}
          />
        ))}
      </g>
    </svg>
  );
}

const RoomStatic = memo(RoomStaticBase);
export default RoomStatic;
