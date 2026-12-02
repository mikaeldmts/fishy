"use client";

import { useMemo } from "react";
import { lookColors, type Look } from "@/lib/avatar";

// Sprite 16x28 desenhado pixel a pixel, no estilo dos bonecos do Habbo.
const HEAD_BASE = [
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
];

const TORSO = [
  ".....tttttt.....",
  "....tttttttt....",
  "....tttttttt....",
  "....tttttttt....",
  "....tttttttt....",
  "....tttttttt....",
  ".....tttttt.....",
  ".....bbbbbb.....",
];

const LEGS = [
  ".....pppppp.....",
  ".....pp..pp.....",
  ".....pp..pp.....",
  ".....pp..pp.....",
  ".....pp..pp.....",
  "....ooo..ooo....",
  "....ooo..ooo....",
  "....ooo..ooo....",
];

type Rect = { x: number; y: number; w: number; h: number; fill: string };

/** Clareia/escurece uma cor hex em porcentagem (-1..1). */
function shade(hex: string, amount: number): string {
  const value = hex.replace("#", "");
  const full = value.length === 3 ? value.split("").map((c) => c + c).join("") : value;
  const num = parseInt(full, 16);
  const target = amount < 0 ? 0 : 255;
  const t = Math.abs(amount);
  const channel = (shift: number) => {
    const part = (num >> shift) & 0xff;
    return Math.round(part + (target - part) * t)
      .toString(16)
      .padStart(2, "0");
  };
  return `#${channel(16)}${channel(8)}${channel(0)}`;
}

function paintRows(
  rows: readonly string[],
  top: number,
  palette: Record<string, string>,
  rects: Rect[],
  offsetX = 0,
  offsetY = 0,
) {
  rows.forEach((row, index) => {
    let x = 0;
    while (x < row.length) {
      const ch = row[x];
      const fill = palette[ch];
      if (!fill) {
        x++;
        continue;
      }
      let w = 1;
      while (x + w < row.length && row[x + w] === ch) w++;
      rects.push({ x: x + offsetX, y: top + index + offsetY, w, h: 1, fill });
      x += w;
    }
  });
}

function buildRects(look: Look, step: number, walking: boolean): Rect[] {
  const colors = lookColors(look);
  const hairDark = shade(colors.hair, -0.28);
  const hairLight = shade(colors.hair, 0.22);
  const shirtDark = shade(colors.shirt, -0.24);
  const pantsDark = shade(colors.pants, -0.2);
  const skinShade = shade(colors.skin, -0.16);

  const palette: Record<string, string> = {
    h: colors.hair,
    s: colors.skin,
    e: "#24252b",
    m: "#9c5347",
    t: colors.shirt,
    p: colors.pants,
    o: colors.shoes,
    b: shade(colors.pants, -0.32),
    d: shirtDark,
    n: pantsDark,
    k: hairDark,
    l: hairLight,
    u: skinShade,
  };

  const rects: Rect[] = [];
  const head = HEAD_BASE.slice();

  // estilos de cabelo
  if (colors.style === "cap") {
    head[0] = "......cccc......";
    head[1] = ".....cccccc.....";
    head[2] = "....cccccccc....";
    head[3] = "...cccccccccc...";
    palette.c = colors.shirt;
    palette.C = shirtDark;
  }
  if (colors.style === "bangs") {
    head[4] = "....hhhhhhhh....";
  }

  paintRows(head, 0, palette, rects);

  // brilho no cabelo + sombra interna
  if (colors.style !== "cap") {
    rects.push({ x: 5, y: 1, w: 3, h: 1, fill: hairLight });
    rects.push({ x: 11, y: 3, w: 1, h: 2, fill: hairDark });
  } else {
    rects.push({ x: 5, y: 1, w: 3, h: 1, fill: shade(colors.shirt, 0.25) });
    rects.push({ x: 14, y: 3, w: 1, h: 1, fill: shirtDark });
  }

  // cabelo comprido caindo nas laterais
  if (colors.style === "long") {
    rects.push({ x: 3, y: 4, w: 1, h: 8, fill: colors.hair });
    rects.push({ x: 12, y: 4, w: 1, h: 8, fill: colors.hair });
    rects.push({ x: 4, y: 10, w: 1, h: 2, fill: hairDark });
    rects.push({ x: 11, y: 10, w: 1, h: 2, fill: hairDark });
  }

  // bochechas e queixo
  rects.push({ x: 4, y: 9, w: 1, h: 1, fill: skinShade });
  rects.push({ x: 11, y: 9, w: 1, h: 1, fill: skinShade });
  rects.push({ x: 7, y: 10, w: 2, h: 1, fill: skinShade });

  paintRows(TORSO, head.length, palette, rects);

  // orelhas, nariz e gola da camisa
  rects.push({ x: 3, y: 7, w: 1, h: 2, fill: colors.skin });
  rects.push({ x: 12, y: 7, w: 1, h: 2, fill: colors.skin });
  rects.push({ x: 7, y: 8, w: 2, h: 1, fill: skinShade });
  rects.push({ x: 6, y: 13, w: 4, h: 1, fill: shirtDark });
  rects.push({ x: 7, y: 14, w: 2, h: 1, fill: colors.skin });
  rects.push({ x: 4, y: 14, w: 1, h: 4, fill: shirtDark });
  rects.push({ x: 11, y: 14, w: 1, h: 4, fill: shirtDark });

  // braços: balançam em oposição às pernas
  const swing = walking ? (step === 0 ? 1 : -1) : 0;
  const armY = 14;
  for (const side of [0, 1]) {
    const x = side === 0 ? 2 : 12;
    const offset = side === 0 ? swing : -swing;
    rects.push({ x, y: armY + offset, w: 2, h: 4, fill: shirtDark });
    rects.push({ x: x + (side === 0 ? 0 : 1), y: armY + offset, w: 1, h: 1, fill: colors.shirt });
    rects.push({ x, y: armY + 4 + offset, w: 2, h: 3, fill: colors.skin });
    rects.push({ x: x + (side === 0 ? 1 : 0), y: armY + 6 + offset, w: 1, h: 1, fill: skinShade });
  }

  // pernas
  const legTop = head.length + TORSO.length;
  LEGS.forEach((row, index) => {
    let x = 0;
    while (x < row.length) {
      const ch = row[x];
      const fill = palette[ch];
      if (!fill) {
        x++;
        continue;
      }
      let w = 1;
      while (x + w < row.length && row[x + w] === ch) w++;
      const left = x < row.length / 2;
      const lift = walking ? (left ? (step === 0 ? 1 : -1) : step === 0 ? -1 : 1) : 0;
      rects.push({
        x,
        y: legTop + index + (index > 0 ? lift : 0),
        w,
        h: 1,
        fill,
      });
      x += w;
    }
  });

  // vinco da calça e cinto
  rects.push({ x: 5, y: legTop + 2, w: 1, h: 3, fill: pantsDark });
  rects.push({ x: 10, y: legTop + 2, w: 1, h: 3, fill: pantsDark });
  rects.push({ x: 8, y: legTop - 1, w: 1, h: 1, fill: shade(colors.shoes, -0.1) });

  return rects;
}

export function AvatarSprite({
  look,
  scale = 3.1,
  x = 0,
  y = 0,
  flip = false,
  phase = 0,
  walking = false,
}: {
  look: Look;
  scale?: number;
  x?: number;
  y?: number;
  flip?: boolean;
  phase?: number;
  walking?: boolean;
}) {
  const step = walking ? (phase < 0.5 ? 0 : 1) : 0;
  const rects = useMemo(() => buildRects(look, step, walking), [look, step, walking]);
  const bob = walking ? -1 : 0;

  return (
    <g
      transform={`translate(${x} ${y}) scale(${flip ? -scale : scale} ${scale}) translate(-8 ${bob - 28})`}
      style={{ filter: "drop-shadow(0 2px 0 rgba(0,0,0,0.22))" }}
      shapeRendering="crispEdges"
    >
      {rects.map((rect, index) => (
        <rect
          key={index}
          x={rect.x}
          y={rect.y}
          width={rect.w}
          height={rect.h}
          fill={rect.fill}
        />
      ))}
    </g>
  );
}

export function AvatarHead({ look, className }: { look: Look; className?: string }) {
  const rects = useMemo(() => buildRects(look, 0, false), [look]);
  return (
    <svg viewBox="1.5 0 13 13" className={className} shapeRendering="crispEdges" aria-hidden>
      {rects.map((rect, index) => (
        <rect key={index} x={rect.x} y={rect.y} width={rect.w} height={rect.h} fill={rect.fill} />
      ))}
    </svg>
  );
}
