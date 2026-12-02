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
  type TileKind,
} from "@/lib/room";

const OX = (ROOM_H - 1) * HALF_W;
const OY = WALL_H - HALF_H;
const RIGHT_LEN = ROOM_W * HALF_W;
const LEFT_LEN = ROOM_H * HALF_W;
const FLOOR_DEPTH = 11;

const RIGHT_END = { sx: project(ROOM_W - 1, 0).sx + HALF_W, sy: project(ROOM_W - 1, 0).sy };
const LEFT_END = { sx: project(0, ROOM_H - 1).sx - HALF_W, sy: project(0, ROOM_H - 1).sy };

const DECK_COLORS = ["#cd9a60", "#c69156", "#d2a068"];
const SAND_COLORS = ["#e5cd97", "#dec58e"];
const WATER_COLORS = ["#2f7c9c", "#2b7492", "#33839d"];
const SKIRT_COLORS: Record<TileKind, [string, string]> = {
  deck: ["#8f6136", "#6f4a28"],
  sand: ["#bfa46e", "#9d8455"],
  water: ["#1e5872", "#143f53"],
};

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
  const water: string[][] = [[], [], []];
  const seams: string[] = [];
  const planks: string[] = [];
  const foam: string[] = [];
  const pebbles: string[] = [];
  const skirt: Record<TileKind, string[]> = { deck: [], sand: [], water: [] };
  const skirtEdge: string[] = [];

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
        if ((x * 7 + y * 13) % 4 === 0) {
          pebbles.push(`M${c.sx - 6},${c.sy + 4} h3`);
          pebbles.push(`M${c.sx + 7},${c.sy - 2} h2`);
        }
      } else {
        water[(x + y) % 3].push(d);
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

      // espessura do piso nas duas bordas da frente
      if (y === ROOM_H - 1) {
        skirt[kind].push(
          `M${c.sx - 32},${c.sy} L${c.sx},${c.sy + 16} L${c.sx},${c.sy + 16 + FLOOR_DEPTH} L${c.sx - 32},${c.sy + FLOOR_DEPTH} Z`,
        );
        skirtEdge.push(`M${c.sx - 32},${c.sy} L${c.sx},${c.sy + 16}`);
      }
      if (x === ROOM_W - 1) {
        skirt[kind].push(
          `M${c.sx + 32},${c.sy} L${c.sx},${c.sy + 16} L${c.sx},${c.sy + 16 + FLOOR_DEPTH} L${c.sx + 32},${c.sy + FLOOR_DEPTH} Z`,
        );
        skirtEdge.push(`M${c.sx + 32},${c.sy} L${c.sx},${c.sy + 16}`);
      }
    }
  }

  return {
    deck: deck.map((group) => group.join(" ")),
    sand: sand.map((group) => group.join(" ")),
    water: water.map((group) => group.join(" ")),
    waterMask: water.flat().join(" "),
    sandMask: sand.flat().join(" "),
    deckMask: deck.flat().join(" "),
    seams: seams.join(" "),
    planks: planks.join(" "),
    foam: foam.join(" "),
    pebbles: pebbles.join(" "),
    skirt: {
      deck: skirt.deck.join(" "),
      sand: skirt.sand.join(" "),
      water: skirt.water.join(" "),
    },
    skirtEdge: skirtEdge.join(" "),
  };
})();

const TWINKLES = [
  { x: 300, y: 306, delay: "0s" },
  { x: 258, y: 372, delay: "1.4s" },
  { x: 372, y: 404, delay: "2.6s" },
  { x: 196, y: 424, delay: "0.8s" },
  { x: 330, y: 468, delay: "3.4s" },
  { x: 244, y: 492, delay: "2s" },
  { x: 420, y: 344, delay: "4.1s" },
  { x: 150, y: 356, delay: "1.8s" },
];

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
          <rect x="0" y="72" width="26" height="1" fill="#8a5a2c" opacity="0.35" />
          <rect x="0" y="140" width="26" height="1" fill="#8a5a2c" opacity="0.3" />
        </pattern>
        <pattern id="sandSpeck" width="12" height="12" patternUnits="userSpaceOnUse">
          <rect x="2" y="4" width="2" height="1" fill="#b99a63" opacity="0.55" />
          <rect x="8" y="9" width="1" height="1" fill="#a98b58" opacity="0.5" />
          <rect x="5" y="8" width="1" height="1" fill="#f0dcae" opacity="0.6" />
        </pattern>
        <pattern id="deckGrain" width="18" height="18" patternUnits="userSpaceOnUse">
          <rect x="0" y="6" width="12" height="1" fill="#a3703c" opacity="0.35" />
          <rect x="7" y="13" width="9" height="1" fill="#a3703c" opacity="0.25" />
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
        <linearGradient id="waterDepth" x1="0" y1="0" x2="0.25" y2="1">
          <stop offset="0%" stopColor="#a8e0f4" stopOpacity="0.22" />
          <stop offset="40%" stopColor="#3b8caa" stopOpacity="0" />
          <stop offset="100%" stopColor="#06283a" stopOpacity="0.38" />
        </linearGradient>
        <mask id="waterMask" maskUnits="userSpaceOnUse" x={VIEWBOX.x} y={VIEWBOX.y} width={VIEWBOX.w} height={VIEWBOX.h}>
          <path d={geometry.waterMask} fill="#ffffff" />
        </mask>
        <mask id="sandMask" maskUnits="userSpaceOnUse" x={VIEWBOX.x} y={VIEWBOX.y} width={VIEWBOX.w} height={VIEWBOX.h}>
          <path d={geometry.sandMask} fill="#ffffff" />
        </mask>
        <mask id="deckMask" maskUnits="userSpaceOnUse" x={VIEWBOX.x} y={VIEWBOX.y} width={VIEWBOX.w} height={VIEWBOX.h}>
          <path d={geometry.deckMask} fill="#ffffff" />
        </mask>
      </defs>

      {/* ---------- espessura do piso ---------- */}
      {(["deck", "sand", "water"] as TileKind[]).map((kind) => (
        <g key={`skirt-${kind}`}>
          <path d={geometry.skirt[kind]} fill={SKIRT_COLORS[kind][0]} />
        </g>
      ))}
      <path d={geometry.skirtEdge} stroke="#f0d7a8" strokeWidth="1.6" opacity="0.35" fill="none" />

      {/* ---------- parede direita ---------- */}
      <g transform={`matrix(1 0.5 0 1 ${OX} ${OY})`}>
        <rect x="0" y={-WALL_H} width={RIGHT_LEN} height={WALL_H} fill="#a9743f" />
        <rect x="0" y={-WALL_H} width={RIGHT_LEN} height={WALL_H} fill="url(#wallpaperR)" />
        <rect x="0" y={-WALL_H} width={RIGHT_LEN} height={WALL_H} fill="url(#wallShadeR)" />

        {/* moldura do topo da parede */}
        <rect x="0" y={-WALL_H} width={RIGHT_LEN} height="9" fill="#c08b51" />
        <rect x="0" y={-WALL_H + 9} width={RIGHT_LEN} height="3" fill="#7a4c25" opacity="0.85" />
        <rect x="0" y={-WALL_H + 12} width={RIGHT_LEN} height="2" fill="#d8a468" opacity="0.35" />

        {/* rodapé */}
        <rect x="0" y="-20" width={RIGHT_LEN} height="20" fill="#6b4322" />
        <rect x="0" y="-20" width={RIGHT_LEN} height="4" fill="#9c6a37" />
        <rect x="0" y="-4" width={RIGHT_LEN} height="4" fill="#4f3018" opacity="0.8" />

        {/* janela para o lago */}
        <g>
          <rect x="102" y="-160" width="160" height="114" fill="#4f3018" />
          <rect x="108" y="-154" width="148" height="102" fill="#3d5f8c" />
          <rect x="108" y="-154" width="148" height="50" fill="#5a7fae" />
          <rect x="108" y="-120" width="148" height="12" fill="#7c9cc4" opacity="0.7" />
          <circle cx="222" cy="-132" r="13" fill="#ffe1a0" />
          <circle cx="222" cy="-132" r="8" fill="#fff3cf" />
          <polygon points="108,-108 140,-140 168,-112 196,-144 226,-108 256,-108 256,-100 108,-100" fill="#33425f" />
          <rect x="108" y="-108" width="148" height="56" fill="#356f92" />
          <rect x="108" y="-108" width="148" height="4" fill="#4b93b4" />
          <g fill="#8fd3ee" opacity="0.35">
            <rect x="128" y="-98" width="26" height="2" />
            <rect x="184" y="-90" width="34" height="2" />
            <rect x="144" y="-76" width="20" height="2" />
          </g>
          <rect x="176" y="-154" width="5" height="102" fill="#4f3018" />
          <rect x="108" y="-108" width="148" height="5" fill="#4f3018" />

          {/* cortinas */}
          <path d="M100,-160 h18 l-5,66 h-14 Z" fill="#c85a55" />
          <path d="M100,-160 h9 l-3,66 h-7 Z" fill="#d9736c" opacity="0.8" />
          <path d="M246,-160 h18 l-2,66 h-14 Z" fill="#c85a55" />
          <path d="M252,-160 h9 l-1,66 h-6 Z" fill="#d9736c" opacity="0.8" />

          <rect x="98" y="-164" width="168" height="8" fill="#6b4322" />
          <rect x="98" y="-60" width="168" height="8" fill="#6b4322" />
          <rect x="98" y="-164" width="168" height="3" fill="#a06c38" opacity="0.7" />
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

        <rect x="0" y={-WALL_H} width={LEFT_LEN} height="9" fill="#b07f48" />
        <rect x="0" y={-WALL_H + 9} width={LEFT_LEN} height="3" fill="#6b4322" opacity="0.85" />
        <rect x="0" y={-20} width={LEFT_LEN} height="20" fill="#5b3a1c" />
        <rect x="0" y="-20" width={LEFT_LEN} height="4" fill="#8a5a2c" />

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

        {/* bandeirinhas */}
        <g>
          <path d="M30,-190 Q120,-176 210,-190" stroke="#5b3a1c" strokeWidth="1.5" fill="none" />
          {Array.from({ length: 9 }).map((_, index) => {
            const px = 34 + index * 22;
            const py = -189 + Math.sin((index / 8) * Math.PI) * 7;
            const fills = ["#e2484c", "#ffc247", "#4fb3e0", "#63c07a"];
            return (
              <polygon
                key={index}
                points={`${px},${py} ${px + 16},${py} ${px + 8},${py + 15}`}
                fill={fills[index % fills.length]}
                stroke="#5b3a1c"
                strokeWidth="0.8"
              />
            );
          })}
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
        <g mask="url(#deckMask)">
          <rect x={VIEWBOX.x} y={VIEWBOX.y} width={VIEWBOX.w} height={VIEWBOX.h} fill="url(#deckGrain)" />
        </g>
        <g mask="url(#sandMask)">
          <rect x={VIEWBOX.x} y={VIEWBOX.y} width={VIEWBOX.w} height={VIEWBOX.h} fill="url(#sandSpeck)" />
        </g>
        <path d={geometry.seams} stroke="#6b4a24" strokeWidth="0.9" opacity="0.22" fill="none" />
        <path d={geometry.seams} stroke="#ffe0ac" strokeWidth="0.6" opacity="0.16" fill="none" transform="translate(0 1)" />

        {/* profundidade e brilho da água */}
        <g mask="url(#waterMask)">
          <rect x={VIEWBOX.x} y={VIEWBOX.y} width={VIEWBOX.w} height={VIEWBOX.h} fill="url(#waterDepth)" />
          <g className="water-shimmer">
            <rect x="-60" y="230" width="900" height="4" fill="#bdeafd" opacity="0.14" />
            <rect x="-60" y="278" width="900" height="3" fill="#bdeafd" opacity="0.1" />
            <rect x="-60" y="330" width="900" height="5" fill="#bdeafd" opacity="0.09" />
            <rect x="-60" y="386" width="900" height="3" fill="#bdeafd" opacity="0.12" />
            <rect x="-60" y="440" width="900" height="4" fill="#bdeafd" opacity="0.08" />
          </g>
          <g className="water-waves">
            <path d="M120,300 q14,-5 28,0 t28,0" stroke="#cdefff" strokeWidth="1.4" fill="none" opacity="0.32" />
            <path d="M250,360 q14,-5 28,0 t28,0" stroke="#cdefff" strokeWidth="1.4" fill="none" opacity="0.26" />
            <path d="M170,432 q14,-5 28,0 t28,0" stroke="#cdefff" strokeWidth="1.4" fill="none" opacity="0.22" />
            <path d="M320,492 q14,-5 28,0 t28,0" stroke="#cdefff" strokeWidth="1.4" fill="none" opacity="0.18" />
          </g>
          {TWINKLES.map((spot, index) => (
            <g key={index} className="water-twinkle" style={{ animationDelay: spot.delay }}>
              <path
                d={`M${spot.x},${spot.y - 4} L${spot.x + 1.4},${spot.y - 1.4} L${spot.x + 4},${spot.y} L${spot.x + 1.4},${spot.y + 1.4} L${spot.x},${spot.y + 4} L${spot.x - 1.4},${spot.y + 1.4} L${spot.x - 4},${spot.y} L${spot.x - 1.4},${spot.y - 1.4} Z`}
                fill="#eafaff"
              />
            </g>
          ))}
          <g className="fish-jump">
            <ellipse rx="8" ry="3.4" fill="#8fa8b8" transform="translate(240 340)" />
            <polygon points="247,340 254,336 254,344" fill="#7c95a5" transform="translate(0 0)" />
            <circle cx="235" cy="339" r="0.9" fill="#1e2a33" />
          </g>
          <g className="fish-jump fish-jump-b">
            <ellipse rx="7" ry="3" fill="#b7a07c" transform="translate(360 470)" />
            <polygon points="366,470 372,466.5 372,473.5" fill="#a08a68" />
            <circle cx="356" cy="469" r="0.8" fill="#1e2a33" />
          </g>
        </g>

        {/* sombra das paredes no piso */}
        <polygon
          points={`${OX},${OY - HALF_H} ${RIGHT_END.sx},${RIGHT_END.sy} ${RIGHT_END.sx},${RIGHT_END.sy + 13} ${OX},${OY + HALF_H - 3}`}
          fill="#000000"
          opacity="0.14"
        />
        <polygon
          points={`${OX},${OY - HALF_H} ${LEFT_END.sx},${LEFT_END.sy} ${LEFT_END.sx},${LEFT_END.sy + 13} ${OX},${OY + HALF_H - 3}`}
          fill="#000000"
          opacity="0.18"
        />

        {/* espuma e pedrinhas da margem */}
        <path d={geometry.foam} stroke="#d8f2ff" strokeWidth="2.5" opacity="0.5" fill="none" />
        <path d={geometry.foam} stroke="#ffffff" strokeWidth="1" opacity="0.5" fill="none" />
        <path d={geometry.pebbles} stroke="#b59a67" strokeWidth="1.6" opacity="0.6" fill="none" strokeLinecap="round" />
      </g>

      {/* canto interno das paredes */}
      <g>
        <rect x={OX - 3} y={OY - WALL_H} width="6" height={WALL_H} fill="#c08b51" opacity="0.55" />
        <rect x={OX + 1} y={OY - WALL_H} width="2" height={WALL_H} fill="#6b4322" opacity="0.5" />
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
