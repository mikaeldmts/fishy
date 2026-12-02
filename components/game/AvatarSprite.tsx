"use client";

import { useMemo } from "react";
import { lookColors, type Look } from "@/lib/avatar";

// Sprite 16x28 desenhado pixel a pixel, no estilo dos bonecos do Habbo.
const BODY = [
  "................",
  "......hhhh......",
  ".....hhhhhh.....",
  "....hhhhhhhh....",
  "....hhhhhhhh....",
  "....hssssssh....",
  "....ssssssss....",
  "....ssssssss....",
  "....seessees....",
  "....ssssssss....",
  "....sssmmsss....",
  ".....ssssss.....",
  "......ssss......",
  ".....tttttt.....",
  ".....tttttt.....",
  "....atttttta....",
  "....atttttta....",
  "....atttttta....",
  "....atttttta....",
  ".....tttttt.....",
  ".....pppppp.....",
  ".....pppppp.....",
  ".....pppppp.....",
  ".....pp..pp.....",
  ".....pp..pp.....",
  ".....pp..pp.....",
  "....ooo..ooo....",
  "....ooo..ooo....",
];

type Rect = { x: number; y: number; w: number; fill: string };

function buildRects(look: Look): Rect[] {
  const colors = lookColors(look);
  const palette: Record<string, string> = {
    h: colors.hair,
    s: colors.skin,
    a: colors.skin,
    e: "#23252b",
    m: "#a05a4a",
    t: colors.shirt,
    p: colors.pants,
    o: colors.shoes,
  };

  const rows = BODY.slice();
  const overlay: Rect[] = [];

  if (colors.style === "long") {
    // franja/cabelo comprido nas laterais
    overlay.push({ x: 3, y: 5, w: 1, fill: colors.hair });
    overlay.push({ x: 12, y: 5, w: 1, fill: colors.hair });
    overlay.push({ x: 3, y: 6, w: 1, fill: colors.hair });
    overlay.push({ x: 12, y: 6, w: 1, fill: colors.hair });
    overlay.push({ x: 3, y: 7, w: 1, fill: colors.hair });
    overlay.push({ x: 12, y: 7, w: 1, fill: colors.hair });
    overlay.push({ x: 2, y: 8, w: 2, fill: colors.hair });
    overlay.push({ x: 12, y: 8, w: 2, fill: colors.hair });
    overlay.push({ x: 2, y: 9, w: 2, fill: colors.hair });
    overlay.push({ x: 12, y: 9, w: 2, fill: colors.hair });
  }

  if (colors.style === "cap") {
    // boné de pescador
    rows[1] = "......cccc......";
    rows[2] = ".....cccccc.....";
    rows[3] = "....cccccccc....";
    rows[4] = "...cccccccccc...";
    rows[5] = "....hssssssh....";
  }

  const rects: Rect[] = [...overlay];
  const fillFor = (ch: string) => (ch === "c" ? colors.shirt : palette[ch]);

  rows.forEach((row, y) => {
    let x = 0;
    while (x < row.length) {
      const ch = row[x];
      const fill = fillFor(ch);
      if (!fill || ch === ".") {
        x++;
        continue;
      }
      let w = 1;
      while (x + w < row.length && row[x + w] === ch) w++;
      rects.push({ x, y, w, fill });
      x += w;
    }
  });

  return rects;
}

export function AvatarSprite({
  look,
  scale = 2.4,
  x = 0,
  y = 0,
  flip = false,
  walking = false,
}: {
  look: Look;
  scale?: number;
  x?: number;
  y?: number;
  flip?: boolean;
  walking?: boolean;
}) {
  const rects = useMemo(() => buildRects(look), [look]);
  const bob = walking ? -1 : 0;

  return (
    <g
      transform={`translate(${x} ${y}) scale(${flip ? -scale : scale} ${scale}) translate(-8 ${bob - 28})`}
      style={{ filter: "drop-shadow(0 2px 0 rgba(0,0,0,0.22))" }}
      shapeRendering="crispEdges"
    >
      {rects.map((rect, index) => (
        <rect key={index} x={rect.x} y={rect.y} width={rect.w} height={1} fill={rect.fill} />
      ))}
    </g>
  );
}

export function AvatarHead({ look, className }: { look: Look; className?: string }) {
  const rects = useMemo(() => buildRects(look), [look]);
  return (
    <svg viewBox="2.5 0.5 11 12.5" className={className} shapeRendering="crispEdges" aria-hidden>
      {rects.map((rect, index) => (
        <rect key={index} x={rect.x} y={rect.y} width={rect.w} height={1} fill={rect.fill} />
      ))}
    </svg>
  );
}
