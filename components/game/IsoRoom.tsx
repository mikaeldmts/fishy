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
  bubbles: { key: string; text: string }[];
};

type TileSpec = { x: number; y: number; kind: TileKind; d: string; cx: number; cy: number };

const GROUND: Record<TileKind, string[]> = {
  grass: ["#6cae52", "#67a94e", "#71b156"],
  sand: ["#e2ca92", "#dcc389", "#e7d19d"],
  pier: ["#c08b51", "#b98349", "#c79157"],
  water: ["#2f7c9c", "#2b7492", "#34859f"],
};

function tileDiamond(x: number, y: number) {
  const c = project(x, y);
  return {
    c,
    d: `M${c.sx},${c.sy - HALF_H} L${c.sx + HALF_W},${c.sy} L${c.sx},${c.sy + HALF_H} L${c.sx - HALF_W},${c.sy} Z`,
  };
}

const BUILD = (() => {
  const tiles: TileSpec[] = [];
  const foam: string[] = [];
  const planks: { x1: number; y1: number; x2: number; y2: number }[] = [];
  const grassTufts: { x: number; y: number }[] = [];
  const sparkles: { x: number; y: number; delay: number }[] = [];

  for (let y = 0; y < ROOM_H; y++) {
    for (let x = 0; x < ROOM_W; x++) {
      const kind = tileKind(x, y);
      const { c, d } = tileDiamond(x, y);
      tiles.push({ x, y, kind, d, cx: c.sx, cy: c.sy });

      if (kind === "water") {
        if (!isWater(x + 1, y)) foam.push(`M${c.sx + HALF_W},${c.sy} L${c.sx},${c.sy + HALF_H}`);
        if (!isWater(x, y + 1)) foam.push(`M${c.sx},${c.sy + HALF_H} L${c.sx - HALF_W},${c.sy}`);
        if ((x * 7 + y * 11) % 4 === 0) sparkles.push({ x: c.sx, y: c.sy, delay: (x + y) % 5 });
      } else if (kind === "pier") {
        planks.push({ x1: c.sx - 26, y1: c.sy - 3, x2: c.sx - 6, y2: c.sy + 7 });
        planks.push({ x1: c.sx + 6, y1: c.sy - 7, x2: c.sx + 26, y2: c.sy + 3 });
      } else if (kind === "grass" && (x * 3 + y * 5) % 7 === 0) {
        grassTufts.push({ x: c.sx + ((x * 13) % 14) - 7, y: c.sy + ((y * 7) % 8) - 4 });
      }
    }
  }

  return { tiles, foam: foam.join(" "), planks, grassTufts, sparkles };
})();

function ActorSprite({ actor, time }: { actor: RoomActor; time: number }) {
  const frame = Math.floor(time / 130);
  const src = avatarDataUri(actor.figure, {
    direction: actor.dir,
    action: actor.action,
    frame,
  });

  // linha de pesca até a água mais próxima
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

  return (
    <g>
      <ellipse cx={actor.sx} cy={actor.sy + 1} rx={17} ry={6} fill="#0b2233" opacity={0.22} />
      {bobber ? (
        <g>
          <path
            d={`M${handX},${handY} Q${(handX + bobber.sx) / 2},${(handY + bobber.sy) / 2 + 14} ${bobber.sx},${bobber.sy}`}
            fill="none"
            stroke="#f4ecd8"
            strokeWidth={1.1}
            opacity={0.9}
          />
          <circle cx={bobber.sx} cy={bobber.sy} r={3.4} fill="#ff5b4a" stroke="#7d2222" strokeWidth={1} />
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
          y={actor.sy - 110}
          width={Math.max(36, actor.name.length * 6.8 + 14)}
          height={14}
          rx={7}
          fill={actor.isMe ? "rgba(28, 96, 140, 0.85)" : "rgba(20, 34, 48, 0.78)"}
        />
        <text
          x={actor.sx}
          y={actor.sy - 100}
          textAnchor="middle"
          fontSize={9}
          fontFamily="Volter, monospace"
          fill="#ffffff"
        >
          {actor.name}
        </text>
      </g>
      {actor.afk ? (
        <text x={actor.sx + 20} y={actor.sy - 82} fontSize={10} fill="#ffe9a8" fontFamily="Volter, monospace">
          zZ
        </text>
      ) : null}
    </g>
  );
}

function RoomBase({ onTileClick }: { onTileClick: (x: number, y: number) => void }) {
  const tiles = useMemo(() => BUILD.tiles, []);

  return (
    <>
      <defs>
        <linearGradient id="hbSky" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#8fd0e8" />
          <stop offset="55%" stopColor="#bfe6ef" />
          <stop offset="100%" stopColor="#e6f4ea" />
        </linearGradient>
        <linearGradient id="hbWater" x1="0" y1="0" x2="0.3" y2="1">
          <stop offset="0%" stopColor="#59b6cf" stopOpacity="0.55" />
          <stop offset="45%" stopColor="#2f7c9c" stopOpacity="0" />
          <stop offset="100%" stopColor="#08344a" stopOpacity="0.35" />
        </linearGradient>
        <radialGradient id="hbSun" cx="78%" cy="10%" r="45%">
          <stop offset="0%" stopColor="#fff6cf" stopOpacity="0.9" />
          <stop offset="100%" stopColor="#fff6cf" stopOpacity="0" />
        </radialGradient>
      </defs>

      <rect x={VIEWBOX.x} y={VIEWBOX.y} width={VIEWBOX.w} height={VIEWBOX.h} fill="url(#hbSky)" pointerEvents="none" />
      <rect x={VIEWBOX.x} y={VIEWBOX.y} width={VIEWBOX.w} height={VIEWBOX.h} fill="url(#hbSun)" pointerEvents="none" />

      {tiles.map((tile) => {
        const palette = GROUND[tile.kind];
        const color = palette[(tile.x * 3 + tile.y * 5) % palette.length];
        return <path key={`t-${tile.x}-${tile.y}`} d={tile.d} fill={color} stroke="rgba(16,40,50,0.07)" strokeWidth={0.8} />;
      })}

      {BUILD.planks.map((plank, index) => (
        <line
          key={`p-${index}`}
          x1={plank.x1}
          y1={plank.y1}
          x2={plank.x2}
          y2={plank.y2}
          stroke="#a5733c"
          strokeWidth={1.2}
          opacity={0.5}
        />
      ))}

      {BUILD.grassTufts.map((tuft, index) => (
        <path
          key={`g-${index}`}
          d={`M${tuft.x},${tuft.y} l1,-4 l1,4 M${tuft.x + 3},${tuft.y} l1,-3 l1,3`}
          stroke="#4f8c3a"
          strokeWidth={1.2}
          fill="none"
          opacity={0.7}
        />
      ))}

      <g pointerEvents="none">
        {BUILD.sparkles.map((sparkle, index) => (
          <ellipse
            key={`s-${index}`}
            cx={sparkle.x}
            cy={sparkle.y - 2}
            rx={7}
            ry={2.2}
            fill="#d9f7ff"
            opacity={0.5}
            className="hb-sparkle"
            style={{ animationDelay: `${sparkle.delay * 0.7}s` }}
          />
        ))}
        <rect
          x={VIEWBOX.x}
          y={VIEWBOX.y}
          width={VIEWBOX.w}
          height={VIEWBOX.h}
          fill="url(#hbWater)"
          pointerEvents="none"
          opacity={0.7}
        />
        <path d={BUILD.foam} stroke="#eefcff" strokeWidth={1.6} fill="none" opacity={0.55} />
      </g>

      {/* tiles clicáveis: chão anda, água pesca */}
      <g>
        {tiles.map((tile) => (
          <path
            key={`c-${tile.x}-${tile.y}`}
            d={tile.d}
            fill="transparent"
            className="hb-tile"
            onClick={() => onTileClick(tile.x, tile.y)}
          />
        ))}
      </g>
    </>
  );
}

const RoomStatic = memo(RoomBase);

export default function IsoRoom({
  actors,
  onTileClick,
  time,
}: {
  actors: RoomActor[];
  onTileClick: (x: number, y: number) => void;
  time: number;
}) {
  const items = useMemo(() => {
    const furniture = FURNITURE.map((item) => ({
      depth: item.x + item.y - 0.2,
      node: <FurnitureItem key={`f-${item.type}-${item.x}-${item.y}`} {...item} />,
    }));
    const people = actors.map((actor) => ({
      depth: actor.depth,
      node: <ActorSprite key={`a-${actor.id}`} actor={actor} time={time} />,
    }));
    return [...furniture, ...people].sort((a, b) => a.depth - b.depth);
  }, [actors, time]);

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
        <RoomStatic onTileClick={onTileClick} />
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
