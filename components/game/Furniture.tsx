"use client";

import { project } from "@/lib/room";

export type FurnitureType =
  | "rug"
  | "barrel"
  | "crate"
  | "plant"
  | "bucket"
  | "cooler"
  | "lantern"
  | "boat"
  | "reeds"
  | "lily"
  | "buoy"
  | "bench"
  | "firepit"
  | "picnic"
  | "stump"
  | "duck";

export type FurnitureSpec = {
  type: FurnitureType;
  x: number;
  y: number;
};

export const FURNITURE: FurnitureSpec[] = [
  { type: "bench", x: 14, y: 4 },
  { type: "bench", x: 14, y: 5 },
  { type: "bench", x: 17, y: 13 },
  { type: "bench", x: 17, y: 11 },
  { type: "bench", x: 12, y: 7 },
  { type: "crate", x: 16, y: 2 },
  { type: "barrel", x: 17, y: 3 },
  { type: "lantern", x: 12, y: 6 },
  { type: "plant", x: 15, y: 9 },
  { type: "cooler", x: 17, y: 10 },
  { type: "bucket", x: 15, y: 10 },
  { type: "picnic", x: 16, y: 7 },
  { type: "stump", x: 18, y: 12 },
  { type: "firepit", x: 16, y: 11 },
  { type: "boat", x: 3, y: 10 },
  { type: "lily", x: 2, y: 7 },
  { type: "lily", x: 4, y: 11 },
  { type: "buoy", x: 7, y: 12 },
  { type: "duck", x: 5, y: 12 },
  { type: "reeds", x: 5, y: 8 },
];

function IsoBox({
  w = 20,
  h = 18,
  top = "#d3a066",
  left = "#b07c46",
  right = "#8f6136",
}: {
  w?: number;
  h?: number;
  top?: string;
  left?: string;
  right?: string;
}) {
  const hh = w / 2;
  return (
    <g>
      <polygon points={`0,${-h - hh} ${w},${-h} 0,${-h + hh} ${-w},${-h}`} fill={top} />
      <polygon points={`${-w},${-h} 0,${-h + hh} 0,${hh} ${-w},0`} fill={left} />
      <polygon points={`${w},${-h} 0,${-h + hh} 0,${hh} ${w},0`} fill={right} />
    </g>
  );
}

function Rug({ x, y }: { x: number; y: number }) {
  const a = project(x, y);
  const b = project(x + 1, y);
  const c = project(x + 1, y + 1);
  const d = project(x, y + 1);
  const points = `${a.sx},${a.sy - 16} ${b.sx + 32},${b.sy} ${c.sx},${c.sy + 16} ${d.sx - 32},${d.sy}`;
  const mid1 = project(x + 0.5, y + 0.5);
  return (
    <g shapeRendering="crispEdges">
      <polygon points={points} fill="#b23a3a" />
      <polygon
        points={`${mid1.sx - 8},${mid1.sy - 4} ${mid1.sx + 56},${mid1.sy + 28} ${mid1.sx + 48},${mid1.sy + 32} ${mid1.sx - 16},${mid1.sy}`}
        fill="#e8c98a"
        opacity="0.35"
      />
      <polygon points={points} fill="none" stroke="#7d2222" strokeWidth="3" />
      <polygon points={points} fill="none" stroke="#f2d28f" strokeWidth="1" strokeDasharray="4 4" opacity="0.6" />
    </g>
  );
}

export function FurnitureItem({ type, x, y }: FurnitureSpec) {
  const c = project(x, y);

  if (type === "rug") return <Rug x={x} y={y} />;

  return (
    <g transform={`translate(${c.sx} ${c.sy})`} shapeRendering="crispEdges">
      {type === "barrel" && (
        <g>
          <ellipse cx="0" cy="2" rx="17" ry="7" fill="#0a1a29" opacity="0.22" />
          <path d="M-14,-32 C-18,-22 -18,-9 -14,-1 L14,-1 C18,-9 18,-22 14,-32 Z" fill="#8a5a2c" />
          <path d="M-14,-32 C-18,-22 -18,-9 -14,-1 L-4,-1 L-4,-32 Z" fill="#9c6a37" />
          <ellipse cx="0" cy="-32" rx="14" ry="6" fill="#c98f52" />
          <ellipse cx="0" cy="-32" rx="14" ry="6" fill="none" stroke="#5b3a1c" strokeWidth="2" />
          <rect x="-16" y="-25" width="32" height="3" fill="#5b3a1c" />
          <rect x="-17" y="-11" width="34" height="3" fill="#5b3a1c" />
          <rect x="-2" y="-30" width="2" height="27" fill="#7a4c25" opacity="0.5" />
        </g>
      )}

      {type === "crate" && (
        <g>
          <ellipse cx="0" cy="2" rx="22" ry="9" fill="#0a1a29" opacity="0.22" />
          <IsoBox w={22} h={22} />
          <g stroke="#7a4c25" strokeWidth="1.5" opacity="0.8">
            <path d="M-22,-11 L-6,-19" />
            <path d="M-22,-4 L-6,-12" />
            <path d="M22,-11 L6,-19" />
            <path d="M22,-4 L6,-12" />
          </g>
          <g fill="#f5d89a" opacity="0.8">
            <rect x="-8" y="-16" width="8" height="2" />
            <rect x="-10" y="-13" width="3" height="3" />
            <rect x="-1" y="-13" width="3" height="3" />
          </g>
        </g>
      )}

      {type === "plant" && (
        <g>
          <ellipse cx="0" cy="1" rx="16" ry="6" fill="#0a1a29" opacity="0.22" />
          <g className="hb-sway" fill="#2f7a44">
            <ellipse cx="-8" cy="-30" rx="6" ry="14" transform="rotate(-24 -8 -30)" />
            <ellipse cx="8" cy="-30" rx="6" ry="14" transform="rotate(24 8 -30)" />
            <ellipse cx="0" cy="-36" rx="6" ry="16" />
          </g>
          <g fill="#48a35c">
            <ellipse cx="-4" cy="-32" rx="3" ry="10" transform="rotate(-18 -4 -32)" />
            <ellipse cx="5" cy="-34" rx="3" ry="11" transform="rotate(16 5 -34)" />
          </g>
          <path d="M-13,-16 L13,-16 L10,0 L-10,0 Z" fill="#b3653f" />
          <rect x="-13" y="-19" width="26" height="5" fill="#c97a4e" />
        </g>
      )}

      {type === "bucket" && (
        <g>
          <ellipse cx="0" cy="1" rx="12" ry="5" fill="#0a1a29" opacity="0.2" />
          <g fill="#e08a3c">
            <polygon points="-11,-18 -7,-18 -4,-24 -8,-24" />
            <polygon points="7,-18 11,-18 14,-24 10,-24" />
            <polygon points="-2,-18 2,-18 5,-25 1,-25" />
          </g>
          <path d="M-11,-18 L11,-18 L8,0 L-8,0 Z" fill="#9fb4c2" />
          <path d="M-11,-18 L11,-18 L10,-14 L-10,-14 Z" fill="#c9d9e2" />
          <ellipse cx="0" cy="-18" rx="11" ry="4" fill="#5b6e7d" />
          <path d="M-9,-20 C-9,-30 9,-30 9,-20" stroke="#5b6e7d" strokeWidth="2" fill="none" />
        </g>
      )}

      {type === "cooler" && (
        <g>
          <ellipse cx="0" cy="2" rx="20" ry="8" fill="#0a1a29" opacity="0.22" />
          <IsoBox w={19} h={15} top="#eef3f6" left="#c3d1da" right="#a2b4c0" />
          <polygon points="0,-34 19,-24.5 0,-15 -19,-24.5" fill="#3aa3e3" />
          <rect x="-19" y="-25" width="38" height="4" fill="#2b7ba8" opacity="0.8" />
          <rect x="-11" y="-27" width="22" height="3" fill="#f7fbfd" />
        </g>
      )}

      {type === "lantern" && (
        <g>
          <ellipse cx="0" cy="2" rx="8" ry="4" fill="#0a1a29" opacity="0.25" />
          <rect x="-2.5" y="-64" width="5" height="64" fill="#3b4a58" />
          <rect x="-2.5" y="-64" width="2" height="64" fill="#54697a" opacity="0.8" />
          <circle cx="0" cy="-72" r="24" fill="#ffd479" opacity="0.16" />
          <rect x="-9" y="-82" width="18" height="20" fill="#2b3a4a" />
          <rect x="-6" y="-79" width="12" height="14" fill="#ffe1a0" />
          <rect x="-6" y="-79" width="12" height="3" fill="#fff3cf" />
          <rect x="-11" y="-86" width="22" height="5" fill="#3b4a58" />
        </g>
      )}

      {type === "boat" && (
        <g>
          <ellipse cx="0" cy="8" rx="34" ry="10" fill="#0a1a29" opacity="0.28" />
          <path d="M-30,-14 L30,-14 L22,4 L-22,4 Z" fill="#8a5a34" />
          <path d="M-30,-14 L30,-14 L28,-9 L-28,-9 Z" fill="#a8764a" />
          <path d="M-22,4 L22,4 L20,7 L-20,7 Z" fill="#6b4322" />
          <rect x="-18" y="-18" width="4" height="16" fill="#5d3c22" />
          <rect x="12" y="-18" width="4" height="16" fill="#5d3c22" />
          <path d="M-26,-6 L-34,-20" stroke="#c9a06a" strokeWidth="3" strokeLinecap="round" />
        </g>
      )}

      {type === "reeds" && (
        <g>
          <g className="hb-sway" stroke="#2f5a3a" strokeWidth="3">
            <path d="M-14,4 L-16,-26" />
            <path d="M-4,4 L-3,-34" />
            <path d="M6,4 L9,-24" />
            <path d="M14,4 L17,-32" />
          </g>
          <g stroke="#3f7a4e" strokeWidth="2">
            <path d="M-9,4 L-10,-18" />
            <path d="M10,4 L12,-18" />
          </g>
          <g fill="#4a3320">
            <rect x="-18" y="-30" width="5" height="10" rx="2" />
            <rect x="-5" y="-38" width="5" height="11" rx="2" />
            <rect x="15" y="-36" width="5" height="11" rx="2" />
          </g>
        </g>
      )}

      {type === "lily" && (
        <g>
          <ellipse cx="0" cy="0" rx="16" ry="8" fill="#2f7a44" />
          <ellipse cx="0" cy="-1" rx="16" ry="8" fill="#3f9a55" />
          <polygon points="0,0 12,-5 10,3" fill="#2f7494" />
          <ellipse cx="2" cy="-3" rx="16" ry="8" fill="none" stroke="#2a6b3a" strokeWidth="1" opacity="0.6" />
          <g fill="#f4b6cf">
            <circle cx="8" cy="-6" r="2.5" />
            <circle cx="5" cy="-9" r="2" />
            <circle cx="11" cy="-9" r="2" />
          </g>
        </g>
      )}

      {type === "bench" && (
        <g>
          <ellipse cx="0" cy="2" rx="26" ry="8" fill="#0a1a29" opacity="0.22" />
          <polygon points="0,-27 27,-13.5 27,-32 0,-45" fill="#a9743f" />
          <polygon points="0,-27 27,-13.5 27,-32 0,-45" fill="none" stroke="#7a4c25" strokeWidth="1.5" />
          <polygon points="0,-34 27,-20.5 27,-25 0,-38.5" fill="#c08b51" opacity="0.7" />
          <IsoBox w={26} h={12} top="#b07c46" left="#8f6136" right="#7a4c25" />
          <g fill="#6b4322">
            <rect x="-22" y="-3" width="4" height="10" />
            <rect x="-2" y="1" width="4" height="10" />
            <rect x="17" y="-9" width="4" height="10" />
          </g>
        </g>
      )}

      {type === "picnic" && (
        <g>
          <polygon points="0,-18 40,-8 0,2 -40,-8" fill="#e8e0cc" />
          <g fill="#c9433f" opacity="0.85">
            <polygon points="0,-18 13,-14.8 0,-11.6 -13,-14.8" />
            <polygon points="-26,-11.5 -13,-8.3 -26,-5.1 -39,-8.3" />
            <polygon points="13,-8.3 26,-5.1 13,-1.9 0,-5.1" />
          </g>
          <polygon points="0,-18 40,-8 0,2 -40,-8" fill="none" stroke="#b9ab8c" strokeWidth="1.4" />
          <g transform="translate(0 -20)">
            <path d="M-9,0 L9,0 L6,-12 L-6,-12 Z" fill="#a9743f" />
            <path d="M-9,0 L9,0 L8,-3 L-8,-3 Z" fill="#8a5a2c" />
            <path d="M-7,-12 Q0,-24 7,-12" stroke="#8a5a2c" strokeWidth="2" fill="none" />
          </g>
        </g>
      )}

      {type === "firepit" && (
        <g>
          <ellipse cx="0" cy="2" rx="24" ry="10" fill="#0a1a29" opacity="0.25" />
          <g fill="#8b8f93">
            <ellipse cx="-15" cy="-2" rx="7" ry="5" />
            <ellipse cx="-6" cy="-7" rx="6" ry="4.5" />
            <ellipse cx="5" cy="-8" rx="6" ry="4.5" />
            <ellipse cx="14" cy="-3" rx="7" ry="5" />
            <ellipse cx="0" cy="1" rx="6" ry="4" />
          </g>
          <g fill="#a6aaa9">
            <ellipse cx="-14" cy="-4" rx="3" ry="2" />
            <ellipse cx="5" cy="-9.5" rx="2.5" ry="1.6" />
          </g>
          <g fill="#5b3a1c">
            <path d="M-11,-6 L11,-2 L11,1 L-11,-3 Z" />
            <path d="M-9,0 L9,-5 L9,-2 L-9,3 Z" />
          </g>
          <g className="firepit-flame">
            <path d="M0,-6 Q7,-13 4,-21 Q11,-16 10,-8 Q6,-2 0,-6 Z" fill="#ff9328" />
            <path d="M0,-6 Q5,-12 2,-17 Q7,-13 6,-8 Q3,-4 0,-6 Z" fill="#ffd166" />
            <path d="M-6,-5 Q-9,-11 -4,-15 Q-2,-9 -3,-6 Z" fill="#ff6b2c" opacity="0.85" />
          </g>
        </g>
      )}

      {type === "stump" && (
        <g>
          <ellipse cx="0" cy="2" rx="17" ry="7" fill="#0a1a29" opacity="0.22" />
          <path d="M-14,-14 C-14,-6 -12,-2 -11,0 L11,0 C12,-2 14,-6 14,-14 Z" fill="#6b4a2f" />
          <path d="M-14,-14 C-14,-6 -12,-2 -11,0 L-4,0 L-4,-14 Z" fill="#7d5735" />
          <path d="M-14,-14 C-14,-24 14,-24 14,-14 C14,-6 -14,-6 -14,-14 Z" fill="#a9743f" />
          <ellipse cx="0" cy="-14" rx="14" ry="7" fill="#c08b51" />
          <g fill="none" stroke="#8a5a2c" strokeWidth="1" opacity="0.8">
            <ellipse cx="0" cy="-14" rx="9" ry="4.5" />
            <ellipse cx="0" cy="-14" rx="4.5" ry="2.2" />
          </g>
          <path d="M-8,-22 Q-2,-30 -6,-36" stroke="#4f7a3f" strokeWidth="2" fill="none" />
          <ellipse cx="-6" cy="-36" rx="4" ry="2.5" fill="#5f9a4b" transform="rotate(-20 -6 -36)" />
        </g>
      )}

      {type === "duck" && (
        <g className="duck-bob">
          <ellipse cx="0" cy="6" rx="16" ry="5" fill="#1b4a5e" opacity="0.35" />
          <path d="M-14,0 C-14,-6 -6,-9 2,-9 C10,-9 14,-5 14,0 C14,5 6,7 -2,7 C-10,7 -14,4 -14,0 Z" fill="#f4f0e4" />
          <path d="M-14,0 C-14,-4 -8,-7 0,-7 L0,6 C-8,7 -14,4 -14,0 Z" fill="#e3ddcd" />
          <path d="M4,-10 C4,-17 12,-18 14,-13 C15,-9 10,-7 6,-7 Z" fill="#f8f6ee" />
          <path d="M13,-13 L19,-11 L13,-9 Z" fill="#f0a23c" />
          <circle cx="10.5" cy="-13" r="1.1" fill="#2b2b2b" />
          <path d="M-1,-6 q4,-3 8,0" stroke="#cfc7b3" strokeWidth="1.4" fill="none" />
        </g>
      )}

      {type === "buoy" && (
        <g>
          <ellipse cx="0" cy="2" rx="10" ry="4" fill="#0a1a29" opacity="0.25" />
          <circle cx="0" cy="-8" r="9" fill="#e2484c" />
          <path d="M-9,-8 A9,9 0 0 1 9,-8 Z" fill="#f6efe3" />
          <circle cx="0" cy="-8" r="9" fill="none" stroke="#7d2222" strokeWidth="1.5" />
          <rect x="-1" y="-24" width="2" height="10" fill="#5b3a1c" />
          <polygon points="1,-24 9,-21 1,-17" fill="#ffc247" />
        </g>
      )}
    </g>
  );
}
