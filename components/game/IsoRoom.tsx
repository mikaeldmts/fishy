"use client";

import { memo, useMemo } from "react";
import {
  HALF_H,
  HALF_W,
  ROOM_H,
  ROOM_W,
  VIEWBOX,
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

function buildScene() {
  const tiles: TileSpec[] = [];
  const foam: string[] = [];
  const planks: { x1: number; y1: number; x2: number; y2: number }[] = [];
  const grassTufts: { x: number; y: number }[] = [];
  const sparkles: { x: number; y: number; delay: number }[] = [];
  const lilies: { x: number; y: number; delay: number }[] = [];
  const waves: { x: number; y: number; delay: number; flip: boolean }[] = [];

  for (let y = 0; y < ROOM_H; y++) {
    for (let x = 0; x < ROOM_W; x++) {
      const kind = tileKind(x, y);
      const { c, d } = tileDiamond(x, y);
      tiles.push({ x, y, kind, d, cx: c.sx, cy: c.sy });

      if (kind === "water") {
        if (!isWater(x + 1, y)) foam.push(`M${c.sx + HALF_W},${c.sy} L${c.sx},${c.sy + HALF_H}`);
        if (!isWater(x, y + 1)) foam.push(`M${c.sx},${c.sy + HALF_H} L${c.sx - HALF_W},${c.sy}`);
        if ((x * 7 + y * 11) % 4 === 0) sparkles.push({ x: c.sx, y: c.sy, delay: (x + y) % 5 });
        if ((x * 3 + y * 7) % 3 === 0) {
          waves.push({ x: c.sx + ((x * 11) % 10) - 5, y: c.sy + ((y * 5) % 6) - 3, delay: (x + y) % 6, flip: (x + y) % 2 === 0 });
        }
        if ((x * 5 + y * 3) % 9 === 0 && isWater(x + 1, y) && isWater(x, y + 1)) {
          lilies.push({ x: c.sx + 4, y: c.sy - 2, delay: (x + y) % 7 });
        }
      } else if (kind === "pier") {
        planks.push({ x1: c.sx - 26, y1: c.sy - 3, x2: c.sx - 6, y2: c.sy + 7 });
        planks.push({ x1: c.sx + 6, y1: c.sy - 7, x2: c.sx + 26, y2: c.sy + 3 });
      } else if (kind === "grass" && (x * 3 + y * 5) % 7 === 0) {
        grassTufts.push({ x: c.sx + ((x * 13) % 14) - 7, y: c.sy + ((y * 7) % 8) - 4 });
      }
    }
  }

  return { tiles, foam: foam.join(" "), planks, grassTufts, sparkles, lilies, waves };
}

const SCENE = buildScene();

/** Cabana do jogador no canto seco do mapa. */
function Cabin({ level }: { level: number }) {
  const base = project(16, 2);
  const x = base.sx - 30;
  const y = base.sy - 96;
  const stone = level >= 5;
  return (
    <g className="hb-cabin">
      {/* chaminé + fumaça */}
      <rect x={x + 78} y={y - 22} width={14} height={30} fill="#4a3222" stroke="#20140d" strokeWidth={2} />
      <g className="hb-smoke">
        <circle cx={x + 84} cy={y - 26} r={5} fill="#f5f0e4" opacity={0.5} />
        <circle cx={x + 89} cy={y - 40} r={7} fill="#f5f0e4" opacity={0.34} />
        <circle cx={x + 83} cy={y - 56} r={9} fill="#f5f0e4" opacity={0.2} />
      </g>
      {/* corpo */}
      <rect x={x} y={y} width={96} height={86} rx={4} fill="#8a5a33" stroke="#2b1a10" strokeWidth={3} />
      {Array.from({ length: 5 }).map((_, row) => (
        <line
          key={row}
          x1={x + 4}
          y1={y + 14 + row * 16}
          x2={x + 92}
          y2={y + 14 + row * 16}
          stroke="#6f4526"
          strokeWidth={3}
          opacity={0.8}
        />
      ))}
      {/* telhado */}
      <path
        d={`M${x - 12},${y + 4} L${x + 48},${y - 40} L${x + 108},${y + 4} Z`}
        fill={stone ? "#5b6b8c" : "#c0503f"}
        stroke="#22140c"
        strokeWidth={3}
        strokeLinejoin="round"
      />
      <path
        d={`M${x - 12},${y + 4} L${x + 48},${y - 40} L${x + 48},${y + 4} Z`}
        fill={stone ? "#6d7fa3" : "#d9665a"}
        opacity={0.9}
      />
      {/* porta e janela */}
      <rect x={x + 36} y={y + 44} width={26} height={42} rx={2} fill="#4a2e1b" stroke="#241509" strokeWidth={2} />
      <circle cx={x + 57} cy={y + 66} r={2} fill="#ffd479" />
      <rect x={x + 10} y={y + 46} width={20} height={18} rx={2} fill="#ffe9a8" stroke="#241509" strokeWidth={2} />
      <line x1={x + 20} y1={y + 46} x2={x + 20} y2={y + 64} stroke="#241509" strokeWidth={2} />
      {/* varanda */}
      <rect x={x - 6} y={y + 84} width={108} height={7} rx={2} fill="#a9763c" stroke="#2b1a10" strokeWidth={2} />
      {level >= 3 ? (
        <>
          <line x1={x + 8} y1={y + 84} x2={x + 8} y2={y + 66} stroke="#2b1a10" strokeWidth={3} />
          <circle cx={x + 8} cy={y + 64} r={4} fill="#ffd479" className="hb-lantern" />
          <line x1={x + 88} y1={y + 84} x2={x + 88} y2={y + 66} stroke="#2b1a10" strokeWidth={3} />
          <circle cx={x + 88} cy={y + 64} r={4} fill="#ffd479" className="hb-lantern" />
        </>
      ) : null}
    </g>
  );
}

function Pine({ x, y, scale = 1 }: { x: number; y: number; scale?: number }) {
  return (
    <g transform={`translate(${x} ${y}) scale(${scale})`}>
      <rect x={-3} y={-10} width={6} height={12} fill="#5b3b22" stroke="#2a1a10" strokeWidth={1.5} />
      <path d="M0,-56 L16,-22 L-16,-22 Z" fill="#2f6b3f" stroke="#173c22" strokeWidth={2} />
      <path d="M0,-44 L19,-8 L-19,-8 Z" fill="#3b7d49" stroke="#173c22" strokeWidth={2} />
      <path d="M0,-30 L22,2 L-22,2 Z" fill="#468c52" stroke="#173c22" strokeWidth={2} />
      <path d="M0,-56 L16,-22 L0,-22 Z" fill="#3f8049" opacity={0.8} />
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

  return (
    <g opacity={actor.ghost ? 0.72 : 1}>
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
      <ellipse cx={actor.sx} cy={actor.sy + 1} rx={17} ry={6} fill="#0b2233" opacity={0.22} />
      {bobber ? (
        <g>
          <path
            d={`M${handX},${handY} Q${(handX + bobber.sx) / 2},${(handY + bobber.sy) / 2 + 12} ${bobber.sx},${bobber.sy}`}
            fill="none"
            stroke="#f4ecd8"
            strokeWidth={1.1}
            opacity={0.85}
          />
          <g transform={`translate(0 ${bob})`}>
            <circle cx={bobber.sx} cy={bobber.sy} r={3.4} fill="#ff5b4a" stroke="#7d2222" strokeWidth={1} />
            <circle cx={bobber.sx} cy={bobber.sy} r={3} fill="#ffffff" opacity={0.7} />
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
        </g>
      ) : null}
      <image href={src} x={actor.sx - 32} y={actor.sy - 104} width={64} height={110} />
      <g>
        <rect
          x={actor.sx - Math.max(18, actor.name.length * 3.4 + 7)}
          y={actor.sy - 111}
          width={Math.max(36, actor.name.length * 6.8 + 14)}
          height={14}
          rx={7}
          fill={actor.isMe ? "rgba(138, 106, 255, 0.9)" : "rgba(17, 24, 39, 0.82)"}
          stroke="rgba(255,255,255,0.16)"
          strokeWidth={1}
        />
        <text
          x={actor.sx}
          y={actor.sy - 101}
          textAnchor="middle"
          fontSize={9}
          fontFamily="Volter, monospace"
          fill="#ffffff"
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
          <stop offset="58%" stopColor={biome.sky[1]} />
          <stop offset="100%" stopColor={biome.sky[1]} />
        </linearGradient>
        <linearGradient id="hbWater" x1="0" y1="0" x2="0.3" y2="1">
          <stop offset="0%" stopColor={biome.water[2]} stopOpacity="0.5" />
          <stop offset="45%" stopColor={biome.water[0]} stopOpacity="0" />
          <stop offset="100%" stopColor="#04121c" stopOpacity="0.42" />
        </linearGradient>
        <radialGradient id="hbSun" cx="78%" cy="8%" r="46%">
          <stop offset="0%" stopColor="#fff6cf" stopOpacity="0.85" />
          <stop offset="100%" stopColor="#fff6cf" stopOpacity="0" />
        </radialGradient>
        <pattern id="hbDots" width="6" height="6" patternUnits="userSpaceOnUse">
          <rect width="6" height="6" fill="transparent" />
          <circle cx="1" cy="1" r="0.7" fill="#ffffff" opacity="0.12" />
        </pattern>
      </defs>

      <rect x={VIEWBOX.x} y={VIEWBOX.y} width={VIEWBOX.w} height={VIEWBOX.h} fill="url(#hbSky)" pointerEvents="none" />
      <rect
        x={VIEWBOX.x}
        y={VIEWBOX.y}
        width={VIEWBOX.w}
        height={VIEWBOX.h}
        fill="url(#hbDots)"
        pointerEvents="none"
        opacity={0.5}
      />
      <rect x={VIEWBOX.x} y={VIEWBOX.y} width={VIEWBOX.w} height={VIEWBOX.h} fill="url(#hbSun)" pointerEvents="none" />

      {/* serra distante */}
      <path
        d={`M${VIEWBOX.x},${TOP_SKYLINE} l70,-46 l58,30 l52,-38 l64,42 l48,-22 l60,34 l0,40 l-${VIEWBOX.w},0 Z`}
        fill={biome.sky[0]}
        opacity={0.35}
        pointerEvents="none"
      />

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
            stroke="rgba(8,20,28,0.10)"
            strokeWidth={0.8}
          />
        );
      })}

      {/* margem: faixa de espuma do lago */}
      {SCENE.planks.map((plank, index) => (
        <line
          key={`p-${index}`}
          x1={plank.x1}
          y1={plank.y1}
          x2={plank.x2}
          y2={plank.y2}
          stroke="#8a5a2b"
          strokeWidth={1.2}
          opacity={0.45}
        />
      ))}

      {SCENE.grassTufts.map((tuft, index) => (
        <path
          key={`g-${index}`}
          d={`M${tuft.x},${tuft.y} l1,-4 l1,4 M${tuft.x + 3},${tuft.y} l1,-3 l1,3`}
          stroke="#3c7a35"
          strokeWidth={1.2}
          fill="none"
          opacity={0.6}
        />
      ))}

      <g pointerEvents="none">
        <rect
          x={VIEWBOX.x}
          y={VIEWBOX.y}
          width={VIEWBOX.w}
          height={VIEWBOX.h}
          fill="url(#hbWater)"
          opacity={0.55}
        />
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
        <path d={SCENE.foam} stroke="#eefcff" strokeWidth={1.6} fill="none" opacity={0.45} />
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
            <ellipse cx={lily.x} cy={lily.y} rx={7} ry={3.4} fill="#4f8f52" stroke="#2f6134" strokeWidth={1} />
            <circle cx={lily.x + 5} cy={lily.y - 2} r={1.8} fill="#ffd1e8" />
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
      </g>

      {/* árvores no canto seco */}
      <g pointerEvents="none">
        <Pine x={project(1, 12).sx} y={project(1, 12).sy} scale={1.15} />
        <Pine x={project(3, 13).sx} y={project(3, 13).sy} scale={0.95} />
        <Pine x={project(17, 12).sx} y={project(17, 12).sy} scale={1.1} />
        <Pine x={project(0, 9).sx} y={project(0, 9).sy} scale={0.85} />
        <Pine x={project(17, 5).sx} y={project(17, 5).sy} scale={0.9} />
      </g>

      <Cabin level={houseLevel} />

      {/* vaga-lumes/pó lendário */}
      {lakeLevel >= 2 ? (
        <g className="hb-fireflies" pointerEvents="none">
          {Array.from({ length: 12 }).map((_, index) => {
            const x = VIEWBOX.x + 80 + ((index * 137) % (VIEWBOX.w - 160));
            const y = VIEWBOX.y + 110 + ((index * 89) % 260);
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

const TOP_SKYLINE = VIEWBOX.y + 150;

const SceneStatic = memo(RoomBase);

export default function IsoRoom({
  actors,
  onTileClick,
  time,
  biome: biomeId,
  lakeLevel = 1,
  houseLevel = 1,
  showFloor = true,
}: {
  actors: RoomActor[];
  onTileClick?: (x: number, y: number) => void;
  time: number;
  biome?: string;
  lakeLevel?: number;
  houseLevel?: number;
  showFloor?: boolean;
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
          const top = ((actor.sy - 112 - VIEWBOX.y) / VIEWBOX.h) * 100;
          return { actor, left, top };
        }),
    [actors],
  );

  return (
    <div className="hb-stage">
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
