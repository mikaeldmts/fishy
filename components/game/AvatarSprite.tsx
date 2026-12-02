"use client";

import { useMemo } from "react";
import { avatarSvg, normalizeLook, type Look } from "@/lib/avatar";

export function AvatarSprite({
  look,
  scale = 1,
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
  const normalized = normalizeLook(look);
  const frame = walking ? (phase < 0.5 ? 1 : 2) : 0;
  const svg = useMemo(() => avatarSvg(normalized, "front", frame), [normalized, frame]);
  const href = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;
  const bob = walking ? -1 : 0;

  return (
    <g transform={`translate(${x} ${y}) scale(${flip ? -0.6 : 0.6}, 0.6)`} style={{ filter: "drop-shadow(0 2px 0 rgba(0,0,0,0.22))" }}>
      <image href={href} x={-42} y={-112 + bob} width={84} height={110} />
    </g>
  );
}

export function AvatarHead({ look, className }: { look: Look; className?: string }) {
  const normalized = normalizeLook(look);
  const svg = useMemo(() => avatarSvg(normalized, "front", 0), [normalized]);
  return (
    <div
      className={className}
      style={{ width: "100%", height: "100%", overflow: "hidden" }}
      dangerouslySetInnerHTML={{ __html: svg }}
    />
  );
}
