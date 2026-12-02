"use client";

import type { ReactNode } from "react";
import { VIEWBOX, type LookLike, type PlayerState } from "@/lib/room";
import { AvatarSprite } from "./AvatarSprite";

export type ActorView = {
  id: number;
  username: string;
  look: LookLike;
  sx: number;
  sy: number;
  depth: number;
  walking: boolean;
  flip: boolean;
  phase: number;
  state: PlayerState;
  bubble: { text: string; alpha: number } | null;
  isMe: boolean;
  water?: { sx: number; sy: number } | null;
};

function wrapText(text: string, maxChars = 22, maxLines = 3): string[] {
  const words = text.split(/\s+/);
  const lines: string[] = [];
  let line = "";
  for (const word of words) {
    const candidate = line ? `${line} ${word}` : word;
    if (candidate.length > maxChars && line) {
      lines.push(line);
      line = word;
    } else {
      line = candidate;
    }
    if (lines.length === maxLines) break;
  }
  if (line && lines.length < maxLines) lines.push(line);
  if (!lines.length) lines.push(text.slice(0, maxChars));
  return lines;
}

function NameTag({ x, y, username }: { x: number; y: number; username: string }) {
  return (
    <text
      x={x}
      y={y}
      textAnchor="middle"
      fontFamily="Silkscreen, monospace"
      fontSize="9.5"
      fill="#ffffff"
      stroke="#10283c"
      strokeWidth="3"
      paintOrder="stroke"
      strokeLinejoin="round"
    >
      {username}
    </text>
  );
}

function ChatBubble({ x, y, text, alpha }: { x: number; y: number; text: string; alpha: number }) {
  const lines = wrapText(text);
  const width = Math.max(62, Math.max(...lines.map((line) => line.length)) * 7 + 18);
  const height = lines.length * 14 + 11;
  const top = y - height;

  return (
    <g opacity={alpha}>
      <path
        d={`M${x - 6},${y - 4} L${x},${y + 6} L${x + 6},${y - 4} Z`}
        fill="#ffffff"
        stroke="#24384a"
        strokeWidth="2"
        strokeLinejoin="round"
      />
      <rect x={x - width / 2} y={top} width={width} height={height} rx="6" fill="#ffffff" stroke="#24384a" strokeWidth="2" />
      {lines.map((line, index) => (
        <text
          key={index}
          x={x}
          y={top + 14 + index * 14}
          textAnchor="middle"
          fontFamily="Silkscreen, monospace"
          fontSize="10.5"
          fill="#1b2a3a"
        >
          {line}
        </text>
      ))}
    </g>
  );
}

function FishingRod({
  sx,
  sy,
  water,
  flip,
}: {
  sx: number;
  sy: number;
  water: { sx: number; sy: number };
  flip: boolean;
}) {
  const handX = sx + (flip ? -14 : 14);
  const handY = sy - 60;
  const dx = water.sx - handX;
  const dy = water.sy - handY;
  const length = Math.hypot(dx, dy) || 1;
  const tipX = handX + (dx / length) * 30;
  const tipY = handY + (dy / length) * 30 - 16;

  return (
    <g>
      <path d={`M${handX},${handY} L${tipX},${tipY}`} stroke="#6b4322" strokeWidth="3" strokeLinecap="round" />
      <path
        d={`M${tipX},${tipY} Q${(tipX + water.sx) / 2},${(tipY + water.sy) / 2 + 12} ${water.sx},${water.sy}`}
        stroke="#f6efdd"
        strokeWidth="1.2"
        fill="none"
        opacity="0.9"
      />
      <g className="bobber">
        <circle cx={water.sx} cy={water.sy} r="3.6" fill="#ff5b4a" />
        <circle cx={water.sx} cy={water.sy} r="3.6" fill="none" stroke="#7d2222" strokeWidth="1" />
        <rect x={water.sx - 1} y={water.sy - 7} width="2" height="4" fill="#f6efdd" />
      </g>
      <circle className="ripple-ring" cx={water.sx} cy={water.sy} r="9" fill="none" stroke="#d8f2ff" strokeWidth="1.5" />
      <circle
        className="ripple-ring"
        cx={water.sx}
        cy={water.sy}
        r="9"
        fill="none"
        stroke="#d8f2ff"
        strokeWidth="1.5"
        opacity="0.6"
        style={{ animationDelay: "1.2s" }}
      />
    </g>
  );
}

function Actor({ actor }: { actor: ActorView }) {
  return (
    <g>
      <ellipse cx={actor.sx} cy={actor.sy + 1} rx="16" ry="6" fill="#0a1a29" opacity="0.22" />
      {actor.state === "fish" && actor.water ? (
        <FishingRod sx={actor.sx} sy={actor.sy} water={actor.water} flip={actor.flip} />
      ) : null}
      <AvatarSprite
        look={actor.look}
        x={actor.sx}
        y={actor.sy + 2}
        flip={actor.flip}
        phase={actor.phase}
        walking={actor.walking}
      />
      <NameTag x={actor.sx} y={actor.sy - 95} username={actor.username} />
      {actor.bubble && actor.bubble.alpha > 0.02 ? (
        <ChatBubble x={actor.sx} y={actor.sy - 105} text={actor.bubble.text} alpha={actor.bubble.alpha} />
      ) : null}
    </g>
  );
}

export default function Entities({
  actors,
  furniture,
}: {
  actors: ActorView[];
  furniture: { depth: number; node: ReactNode }[];
}) {
  const items: { depth: number; node: ReactNode }[] = [
    ...furniture,
    ...actors.map((actor) => ({
      depth: actor.depth + (actor.isMe ? 0.05 : 0.02),
      node: <Actor key={actor.id} actor={actor} />,
    })),
  ];
  items.sort((a, b) => a.depth - b.depth);

  return (
    <svg
      className="room-svg"
      viewBox={`${VIEWBOX.x} ${VIEWBOX.y} ${VIEWBOX.w} ${VIEWBOX.h}`}
      preserveAspectRatio="xMidYMid meet"
      style={{ pointerEvents: "none" }}
      aria-hidden
    >
      {items.map((item) => item.node)}
    </svg>
  );
}
