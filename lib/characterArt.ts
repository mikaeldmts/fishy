/**
 * Avatares em pixel art, desenhados em uma grade de 32x40 "pixels".
 *
 * Cada personagem define silhueta (cabelo, roupa, prop) e cor base; cada skin
 * sobrescreve roupa/cabelo, adiciona acessório, prop e efeitos. O resultado é um
 * SVG com `shape-rendering="crispEdges"`, então dá para usar em qualquer tamanho
 * — avatar da UI, cards da loja e textura do Phaser — sem ficar borrado.
 */

export type HairStyle = "bob" | "twin" | "spiky" | "long" | "buns" | "curly" | "short";
export type OutfitStyle =
  | "dress"
  | "hoodie"
  | "overalls"
  | "coat"
  | "sailor"
  | "robe"
  | "apron"
  | "pajama";
export type AccessoryId =
  | "none"
  | "flower"
  | "bow"
  | "cap"
  | "bucket"
  | "crown"
  | "halo"
  | "cat"
  | "bunny"
  | "headphones"
  | "horn"
  | "sprout"
  | "beanie"
  | "antenna";
export type PropId = "rod" | "net" | "bucket" | "wand" | "icecream" | "lantern" | "fish" | "pot" | "star";
export type FxId =
  | "none"
  | "sparkle"
  | "bubbles"
  | "leaves"
  | "stars"
  | "fire"
  | "hearts"
  | "notes"
  | "confetti"
  | "snow"
  | "rainbow";

interface CharacterLook {
  hair: HairStyle;
  outfit: OutfitStyle;
  prop: PropId;
  skin: string;
  hairColor: string;
  outfitColor: string;
  trimColor: string;
  accessory: AccessoryId;
}

const CHARACTER_LOOKS: Record<string, CharacterLook> = {
  lira: {
    hair: "twin",
    outfit: "dress",
    prop: "rod",
    skin: "#f6c9a8",
    hairColor: "#8b5a3c",
    outfitColor: "#7cbf6a",
    trimColor: "#f7e6a8",
    accessory: "flower",
  },
  ronan: {
    hair: "spiky",
    outfit: "coat",
    prop: "net",
    skin: "#e8b18c",
    hairColor: "#3f4a55",
    outfitColor: "#8a6bd9",
    trimColor: "#d8c8ff",
    accessory: "none",
  },
  amy: {
    hair: "buns",
    outfit: "dress",
    prop: "wand",
    skin: "#f2b98f",
    hairColor: "#5b3524",
    outfitColor: "#ef7d5b",
    trimColor: "#ffe08a",
    accessory: "bow",
  },
  dio: {
    hair: "long",
    outfit: "robe",
    prop: "lantern",
    skin: "#d9a07e",
    hairColor: "#7fd6e8",
    outfitColor: "#45b8cd",
    trimColor: "#d7f4f9",
    accessory: "halo",
  },
  nina: {
    hair: "short",
    outfit: "sailor",
    prop: "fish",
    skin: "#c98a63",
    hairColor: "#2f2a3d",
    outfitColor: "#2b6f9b",
    trimColor: "#f5f1ff",
    accessory: "cap",
  },
  taro: {
    hair: "curly",
    outfit: "apron",
    prop: "pot",
    skin: "#b97c56",
    hairColor: "#241b26",
    outfitColor: "#f2e4cc",
    trimColor: "#ef7d5b",
    accessory: "none",
  },
  bibi: {
    hair: "bob",
    outfit: "overalls",
    prop: "net",
    skin: "#8d5a3e",
    hairColor: "#231a22",
    outfitColor: "#5f9e5a",
    trimColor: "#ffe6a3",
    accessory: "sprout",
  },
  kai: {
    hair: "long",
    outfit: "hoodie",
    prop: "rod",
    skin: "#f0c6a6",
    hairColor: "#d8b4fe",
    outfitColor: "#3f3a72",
    trimColor: "#8bf0b8",
    accessory: "headphones",
  },
};

interface SkinStyle {
  outfit?: string;
  trim?: string;
  hair?: string;
  accessory: AccessoryId;
  fx: FxId;
  aura: string;
  prop?: PropId;
}

const SKIN_STYLES: Record<string, SkinStyle> = {
  clasico: { accessory: "none", fx: "none", aura: "#e9e3ff" },
  dourado: {
    outfit: "#f4c04f",
    trim: "#fff4c2",
    accessory: "crown",
    fx: "sparkle",
    aura: "#ffd166",
  },
  espirito: {
    outfit: "#5fd6e8",
    trim: "#d9fbff",
    accessory: "halo",
    fx: "bubbles",
    aura: "#67e8f9",
  },
  folhas: {
    outfit: "#4f9e5c",
    trim: "#cdffb8",
    accessory: "sprout",
    fx: "leaves",
    aura: "#86efac",
  },
  estelar: {
    outfit: "#5b4a9e",
    trim: "#e0d4ff",
    hair: "#c7b6f5",
    accessory: "halo",
    fx: "stars",
    aura: "#c4b5fd",
  },
  brasa: {
    outfit: "#b1402f",
    trim: "#ffd2a1",
    hair: "#ff9a6b",
    accessory: "horn",
    fx: "fire",
    aura: "#ff9a6b",
  },
  algodao: {
    outfit: "#ffc2e2",
    trim: "#fff1fb",
    hair: "#ffb3dc",
    accessory: "bow",
    fx: "hearts",
    aura: "#ff9ecb",
  },
  mare: {
    outfit: "#2f9bb5",
    trim: "#c4f7ff",
    accessory: "none",
    fx: "sparkle",
    aura: "#67e8f9",
  },
  jardim: {
    outfit: "#3f8a5c",
    trim: "#ffe6a3",
    accessory: "flower",
    fx: "leaves",
    aura: "#86efac",
  },
  morango: {
    outfit: "#e8506f",
    trim: "#ffd6e2",
    accessory: "bow",
    fx: "hearts",
    aura: "#ff8fb3",
  },
  sereia: {
    outfit: "#2ab3a6",
    trim: "#c8fff4",
    hair: "#7de8d8",
    accessory: "crown",
    fx: "bubbles",
    aura: "#5eead4",
  },
  principe: {
    outfit: "#3f5fd6",
    trim: "#ffe6a3",
    accessory: "crown",
    fx: "sparkle",
    aura: "#93c5fd",
  },
  gatinho: {
    outfit: "#f5d9a8",
    trim: "#fff5df",
    accessory: "cat",
    fx: "hearts",
    aura: "#fcd34d",
  },
  coelhinho: {
    outfit: "#ffd0e4",
    trim: "#ffffff",
    accessory: "bunny",
    fx: "hearts",
    aura: "#ffb3d1",
  },
  fada: {
    outfit: "#b48af0",
    trim: "#f6e6ff",
    hair: "#e9c7ff",
    accessory: "halo",
    fx: "sparkle",
    aura: "#d8b4fe",
  },
  cyber: {
    outfit: "#1c2b45",
    trim: "#5eead4",
    hair: "#5eead4",
    accessory: "headphones",
    fx: "stars",
    aura: "#22d3ee",
  },
  sakura: {
    outfit: "#f7b7cf",
    trim: "#fff0f6",
    hair: "#ffc9dd",
    accessory: "flower",
    fx: "leaves",
    aura: "#ffb7d5",
  },
  amor: {
    outfit: "#ff6fa5",
    trim: "#ffe0ec",
    accessory: "bow",
    fx: "hearts",
    aura: "#ff6fa5",
  },
  junina: {
    outfit: "#c94f3d",
    trim: "#f7e6a8",
    accessory: "bucket",
    fx: "confetti",
    aura: "#ffd166",
  },
  neon: {
    outfit: "#211a3a",
    trim: "#a3ffef",
    hair: "#8ef7ff",
    accessory: "antenna",
    fx: "stars",
    aura: "#67e8f9",
  },
  sorvete: {
    outfit: "#ffe3f1",
    trim: "#b8a4ff",
    accessory: "beanie",
    fx: "snow",
    aura: "#ffe0f0",
    prop: "icecream",
  },
  abelha: {
    outfit: "#f6c04c",
    trim: "#3a2a1c",
    accessory: "antenna",
    fx: "sparkle",
    aura: "#ffd166",
  },
  pipas: {
    outfit: "#4aa3e8",
    trim: "#e8f6ff",
    accessory: "cap",
    fx: "confetti",
    aura: "#7dd3fc",
  },
  aurora: {
    outfit: "#2f8f7f",
    trim: "#e6fff7",
    hair: "#a7f3d0",
    accessory: "halo",
    fx: "rainbow",
    aura: "#6ee7b7",
  },
  estrela: {
    outfit: "#e86fa8",
    trim: "#ffe6a3",
    accessory: "none",
    fx: "stars",
    aura: "#ffd166",
    prop: "star",
  },
  pijama: {
    outfit: "#b8a4ff",
    trim: "#f3e8ff",
    accessory: "beanie",
    fx: "snow",
    aura: "#c4b5fd",
  },
  patinho: {
    outfit: "#ffd94f",
    trim: "#fff4c2",
    accessory: "cap",
    fx: "bubbles",
    aura: "#fde68a",
  },
};

const FALLBACK_LOOK = CHARACTER_LOOKS.lira;
const FALLBACK_SKIN: SkinStyle = SKIN_STYLES.clasico;

/* ------------------------------------------------------------------ */
/* helpers de cor                                                      */
/* ------------------------------------------------------------------ */

function parse(hex: string): [number, number, number] {
  const h = hex.replace("#", "");
  const full = h.length === 3 ? h.split("").map((c) => c + c).join("") : h;
  return [
    parseInt(full.slice(0, 2), 16),
    parseInt(full.slice(2, 4), 16),
    parseInt(full.slice(4, 6), 16),
  ];
}

function toHex(r: number, g: number, b: number): string {
  const c = (n: number) => Math.max(0, Math.min(255, Math.round(n))).toString(16).padStart(2, "0");
  return `#${c(r)}${c(g)}${c(b)}`;
}

function mix(a: string, b: string, t: number): string {
  const [r1, g1, b1] = parse(a);
  const [r2, g2, b2] = parse(b);
  return toHex(r1 + (r2 - r1) * t, g1 + (g2 - g1) * t, b1 + (b2 - b1) * t);
}

const shade = (color: string, amount = 0.26) => mix(color, "#140c1e", amount);
const lighten = (color: string, amount = 0.22) => mix(color, "#ffffff", amount);

/* ------------------------------------------------------------------ */
/* grade de pixels                                                     */
/* ------------------------------------------------------------------ */

type Rect = [x: number, y: number, w: number, h: number, color: string, opacity?: number];

/**
 * Junta os retângulos por cor em um único <path>. São ~150 retângulos por
 * avatar: agrupados, a loja inteira renderiza dezenas de nós em vez de milhares.
 */
function toPaths(parts: Rect[]): string {
  const groups = new Map<string, { color: string; opacity?: number; d: string[] }>();
  for (const [x, y, w, h, color, opacity] of parts) {
    if (w <= 0 || h <= 0) continue;
    const key = `${color}|${opacity ?? ""}`;
    const group = groups.get(key) ?? { color, opacity, d: [] };
    group.d.push(`M${x} ${y}h${w}v${h}h${-w}z`);
    groups.set(key, group);
  }
  let out = "";
  for (const { color, opacity, d } of groups.values()) {
    out += `<path d="${d.join("")}" fill="${color}"${
      opacity !== undefined ? ` opacity="${opacity}"` : ""
    }/>`;
  }
  return out;
}

const px = (x: number, y: number, w: number, h: number, color: string, opacity?: number): Rect => [
  x,
  y,
  w,
  h,
  color,
  opacity,
];

/* ------------------------------------------------------------------ */
/* cabeça, rosto e cabelo                                              */
/* ------------------------------------------------------------------ */

function hairBack(style: HairStyle, hair: string, accent: string): Rect[] {
  const dark = shade(hair, 0.3);
  switch (style) {
    case "twin":
      return [
        px(7, 8, 18, 15, dark),
        px(3, 13, 4, 10, dark),
        px(2, 22, 3, 4, dark),
        px(25, 13, 4, 10, dark),
        px(27, 22, 3, 4, dark),
        px(4, 14, 2, 3, accent),
        px(26, 14, 2, 3, accent),
      ];
    case "long":
      return [
        px(6, 8, 20, 18, dark),
        px(5, 13, 3, 19, dark),
        px(24, 13, 3, 19, dark),
        px(6, 31, 2, 3, dark),
        px(24, 31, 2, 3, dark),
      ];
    case "buns":
      return [
        px(7, 8, 18, 15, dark),
        px(7, 3, 5, 5, dark),
        px(5, 4, 2, 3, dark),
        px(20, 3, 5, 5, dark),
        px(25, 4, 2, 3, dark),
        px(8, 5, 2, 2, lighten(hair, 0.2)),
        px(21, 5, 2, 2, lighten(hair, 0.2)),
      ];
    case "curly":
      return [
        px(6, 7, 20, 17, dark),
        px(7, 4, 4, 4, dark),
        px(12, 3, 4, 4, dark),
        px(17, 3, 4, 4, dark),
        px(22, 4, 4, 4, dark),
        px(5, 10, 3, 4, dark),
        px(25, 10, 3, 4, dark),
        px(6, 20, 4, 4, dark),
        px(23, 20, 4, 4, dark),
      ];
    case "spiky":
      return [
        px(7, 7, 18, 15, dark),
        px(6, 4, 3, 5, dark),
        px(10, 2, 3, 6, dark),
        px(15, 1, 3, 7, dark),
        px(20, 2, 3, 6, dark),
        px(23, 4, 3, 5, dark),
      ];
    case "short":
      return [px(7, 8, 18, 11, dark), px(7, 16, 2, 4, dark), px(23, 16, 2, 4, dark)];
    case "bob":
    default:
      return [
        px(7, 8, 18, 16, dark),
        px(6, 12, 2, 10, dark),
        px(24, 12, 2, 10, dark),
        px(8, 23, 16, 2, dark),
      ];
  }
}

function hairFront(style: HairStyle, hair: string, accent: string): Rect[] {
  const dark = shade(hair, 0.3);
  const shine = lighten(hair, 0.26);
  switch (style) {
    case "twin":
      return [
        px(8, 5, 16, 4, hair),
        px(8, 9, 3, 2, hair),
        px(12, 9, 3, 1, hair),
        px(16, 9, 3, 2, hair),
        px(20, 9, 3, 1, hair),
        px(23, 9, 2, 2, hair),
        px(7, 10, 2, 8, hair),
        px(23, 10, 2, 8, hair),
        px(10, 6, 5, 1, shine, 0.6),
        px(4, 13, 4, 3, hair),
        px(25, 13, 4, 3, hair),
        px(5, 16, 2, 2, dark),
        px(26, 16, 2, 2, dark),
        px(4, 15, 2, 2, accent),
        px(26, 15, 2, 2, accent),
      ];
    case "long":
      return [
        px(8, 5, 7, 5, hair),
        px(17, 5, 7, 5, hair),
        px(10, 10, 2, 7, hair),
        px(20, 10, 2, 7, hair),
        px(15, 6, 2, 2, dark),
        px(9, 6, 4, 1, shine, 0.55),
        px(19, 6, 4, 1, shine, 0.4),
        px(6, 14, 2, 8, hair),
        px(24, 14, 2, 8, hair),
      ];
    case "buns":
      return [
        px(8, 5, 16, 4, hair),
        px(8, 9, 3, 2, hair),
        px(13, 9, 3, 2, hair),
        px(18, 9, 3, 2, hair),
        px(23, 9, 2, 1, hair),
        px(10, 6, 5, 1, shine, 0.55),
        px(7, 10, 2, 6, hair),
        px(23, 10, 2, 6, hair),
      ];
    case "curly":
      return [
        px(8, 5, 5, 3, hair),
        px(13, 4, 4, 3, hair),
        px(17, 4, 4, 3, hair),
        px(21, 5, 3, 3, hair),
        px(8, 8, 3, 2, hair),
        px(11, 9, 3, 2, hair),
        px(15, 8, 3, 2, hair),
        px(19, 9, 3, 2, hair),
        px(22, 8, 2, 2, hair),
        px(9, 5, 4, 1, shine, 0.5),
        px(7, 10, 2, 6, hair),
        px(23, 10, 2, 6, hair),
      ];
    case "spiky":
      return [
        px(8, 5, 16, 3, hair),
        px(9, 8, 2, 3, hair),
        px(12, 8, 2, 2, hair),
        px(15, 8, 2, 4, hair),
        px(18, 8, 2, 2, hair),
        px(21, 8, 2, 3, hair),
        px(10, 5, 5, 1, shine, 0.5),
        px(7, 10, 2, 5, hair),
        px(23, 10, 2, 5, hair),
        px(4, 9, 2, 3, dark),
        px(26, 9, 2, 3, dark),
      ];
    case "short":
      return [
        px(8, 5, 16, 4, hair),
        px(9, 9, 3, 2, hair),
        px(13, 9, 3, 1, hair),
        px(17, 9, 6, 1, hair),
        px(21, 10, 3, 1, hair),
        px(10, 6, 5, 1, shine, 0.55),
        px(8, 10, 2, 4, hair),
        px(23, 10, 2, 4, hair),
      ];
    case "bob":
    default:
      return [
        px(8, 5, 16, 4, hair),
        px(8, 9, 3, 2, hair),
        px(12, 9, 3, 1, hair),
        px(16, 9, 3, 2, hair),
        px(20, 9, 3, 1, hair),
        px(23, 9, 2, 1, hair),
        px(10, 6, 5, 1, shine, 0.55),
        px(7, 10, 2, 9, hair),
        px(23, 10, 2, 9, hair),
        px(6, 12, 1, 4, accent, 0.9),
        px(25, 12, 1, 4, accent, 0.9),
      ];
  }
}

/* ------------------------------------------------------------------ */
/* roupas                                                              */
/* ------------------------------------------------------------------ */

interface OutfitColors {
  base: string;
  shade: string;
  trim: string;
  accent: string;
  skin: string;
}

function outfitParts(style: OutfitStyle, c: OutfitColors): Rect[] {
  const parts: Rect[] = [];
  const legs = style === "dress" || style === "robe" || style === "apron" ? c.skin : c.shade;
  const boot = shade(c.accent, 0.55);

  // pernas
  parts.push(
    px(12, 32, 3, 4, legs),
    px(17, 32, 3, 4, legs),
    px(11, 36, 5, 2, boot),
    px(16, 36, 5, 2, boot),
    px(11, 36, 5, 1, lighten(boot, 0.18)),
    px(16, 36, 5, 1, lighten(boot, 0.18)),
    px(12, 38, 3, 1, shade(boot, 0.4)),
    px(17, 38, 3, 1, shade(boot, 0.4)),
  );

  // torso base
  parts.push(
    px(9, 23, 14, 2, c.base),
    px(11, 25, 10, 8, c.base),
    px(19, 25, 2, 8, c.shade),
    px(11, 25, 1, 6, lighten(c.base, 0.25), 0.65),
  );

  switch (style) {
    case "dress":
      parts.push(
        px(10, 30, 12, 2, c.base),
        px(8, 32, 16, 1, c.base),
        px(7, 33, 18, 2, c.shade),
        px(6, 35, 20, 1, c.trim),
        px(13, 29, 6, 1, c.trim),
        px(15, 28, 2, 3, c.accent),
      );
      break;
    case "apron":
      parts.push(
        px(10, 31, 12, 2, c.base),
        px(8, 33, 16, 2, c.shade),
        px(12, 26, 8, 8, c.trim),
        px(13, 28, 6, 1, c.accent, 0.85),
        px(15, 31, 2, 2, c.accent),
        px(14, 31, 4, 1, c.accent),
      );
      break;
    case "hoodie":
      parts.push(
        px(9, 20, 14, 4, c.shade),
        px(11, 19, 10, 2, c.base),
        px(12, 25, 2, 5, c.accent),
        px(18, 25, 2, 5, c.accent),
        px(13, 29, 6, 3, c.shade),
        px(14, 24, 1, 3, c.trim),
        px(17, 24, 1, 3, c.trim),
      );
      break;
    case "overalls":
      parts.push(
        px(11, 23, 10, 3, c.trim),
        px(11, 26, 10, 6, c.base),
        px(12, 23, 2, 4, c.base),
        px(18, 23, 2, 4, c.base),
        px(12, 24, 1, 1, c.accent),
        px(19, 24, 1, 1, c.accent),
        px(13, 29, 6, 2, c.shade),
        px(15, 27, 2, 2, c.accent, 0.8),
      );
      break;
    case "coat":
      parts.push(
        px(9, 30, 3, 6, c.base),
        px(20, 30, 3, 6, c.base),
        px(9, 35, 14, 1, c.shade),
        px(11, 23, 4, 3, c.trim),
        px(17, 23, 4, 3, c.trim),
        px(15, 24, 2, 2, c.accent),
        px(15, 27, 1, 1, c.trim),
        px(15, 30, 1, 1, c.trim),
        px(15, 33, 1, 1, c.trim),
      );
      break;
    case "sailor":
      parts.push(
        px(9, 23, 14, 3, c.trim),
        px(12, 26, 8, 2, c.base),
        px(15, 26, 2, 2, c.accent),
        px(13, 30, 6, 1, c.base),
        px(10, 33, 4, 1, c.trim),
        px(18, 33, 4, 1, c.trim),
        px(11, 31, 1, 2, c.trim),
        px(20, 31, 1, 2, c.trim),
      );
      break;
    case "robe":
      parts.push(
        px(10, 30, 12, 2, c.base),
        px(8, 32, 16, 2, c.shade),
        px(7, 34, 18, 1, c.trim),
        px(15, 25, 1, 6, c.trim),
        px(14, 27, 3, 1, c.accent),
        px(12, 29, 1, 1, c.accent),
        px(19, 30, 1, 1, c.accent),
      );
      break;
    case "pajama":
    default:
      parts.push(
        px(9, 23, 14, 2, c.trim),
        px(12, 25, 8, 2, c.base),
        px(12, 31, 3, 4, c.shade),
        px(17, 31, 3, 4, c.shade),
        px(15, 26, 2, 2, c.accent),
        px(20, 28, 2, 1, c.accent, 0.8),
      );
      break;
  }

  return parts;
}

/* ------------------------------------------------------------------ */
/* acessórios e props                                                  */
/* ------------------------------------------------------------------ */

function accessoryParts(id: AccessoryId, trim: string, accent: string): Rect[] {
  switch (id) {
    case "flower":
      return [
        px(23, 6, 2, 2, "#ff8fbd"),
        px(22, 7, 1, 1, "#ffd1e6"),
        px(25, 7, 1, 1, "#ffd1e6"),
        px(24, 5, 1, 1, "#ffe6a3"),
        px(23, 8, 1, 1, "#ffe6a3"),
        px(24, 8, 1, 1, "#ff6fa5"),
      ];
    case "bow":
      return [
        px(21, 6, 2, 2, "#ff7ab6"),
        px(24, 6, 2, 2, "#ff7ab6"),
        px(23, 7, 1, 1, "#ffd1e6"),
        px(21, 8, 1, 1, "#ffb0d2"),
        px(25, 8, 1, 1, "#ffb0d2"),
      ];
    case "cap":
      return [
        px(9, 4, 14, 4, trim),
        px(8, 7, 17, 2, shade(trim, 0.2)),
        px(20, 5, 3, 1, accent),
        px(15, 3, 2, 1, lighten(trim, 0.3)),
      ];
    case "bucket":
      return [
        px(9, 3, 14, 4, trim),
        px(7, 7, 18, 2, shade(trim, 0.15)),
        px(9, 6, 14, 1, accent),
      ];
    case "crown":
      return [
        px(10, 2, 12, 2, "#ffd166"),
        px(10, 0, 2, 2, "#ffd166"),
        px(15, 0, 2, 3, "#ffd166"),
        px(20, 0, 2, 2, "#ffd166"),
        px(15, 2, 2, 1, "#ff6fa5"),
        px(11, 2, 1, 1, "#fff4c2"),
        px(21, 2, 1, 1, "#fff4c2"),
      ];
    case "halo":
      return [
        px(11, 1, 10, 1, "#ffe08a"),
        px(9, 2, 2, 1, "#ffe08a"),
        px(21, 2, 2, 1, "#ffe08a"),
        px(13, 0, 6, 1, "#fff4c2", 0.7),
      ];
    case "cat":
      return [
        px(8, 3, 3, 4, "#3b2a33"),
        px(9, 4, 1, 2, "#ffb0d2"),
        px(21, 3, 3, 4, "#3b2a33"),
        px(22, 4, 1, 2, "#ffb0d2"),
      ];
    case "bunny":
      return [
        px(9, 0, 3, 7, "#fff5fb"),
        px(10, 1, 1, 5, "#ffb0d2"),
        px(20, 0, 3, 7, "#fff5fb"),
        px(21, 1, 1, 5, "#ffb0d2"),
      ];
    case "headphones":
      return [
        px(8, 2, 16, 2, trim),
        px(6, 11, 3, 5, trim),
        px(23, 11, 3, 5, trim),
        px(7, 12, 1, 3, accent),
        px(24, 12, 1, 3, accent),
        px(6, 4, 2, 2, trim),
        px(24, 4, 2, 2, trim),
      ];
    case "horn":
      return [
        px(15, 1, 2, 3, "#fff2b0"),
        px(16, 0, 1, 2, "#fff2b0"),
        px(15, 2, 2, 1, "#ffb0d2"),
        px(15, 0, 1, 1, "#ffffff"),
      ];
    case "sprout":
      return [
        px(15, 2, 2, 3, "#4ade80"),
        px(12, 2, 3, 2, "#86efac"),
        px(17, 2, 3, 2, "#86efac"),
        px(13, 1, 1, 1, "#c6f6d5"),
      ];
    case "beanie":
      return [
        px(8, 3, 16, 5, accent),
        px(8, 7, 16, 2, shade(accent, 0.22)),
        px(9, 7, 2, 2, trim),
        px(13, 7, 2, 2, trim),
        px(17, 7, 2, 2, trim),
        px(21, 7, 2, 2, trim),
        px(14, 0, 2, 2, trim),
      ];
    case "antenna":
      return [
        px(11, 3, 1, 4, "#4a3d5c"),
        px(10, 1, 2, 2, "#ffd166"),
        px(20, 3, 1, 4, "#4a3d5c"),
        px(19, 1, 2, 2, "#ff8fbd"),
      ];
    case "none":
    default:
      return [];
  }
}

function propParts(id: PropId, trim: string, accent: string): Rect[] {
  switch (id) {
    case "rod": {
      const parts: Rect[] = [];
      for (let i = 0; i < 8; i++) {
        parts.push(px(23 + i, 29 - i * 1.6, 1, 2, i % 3 === 0 ? "#a97f5c" : "#c9a27e"));
      }
      parts.push(px(30, 15, 1, 5, "#f4f1ff", 0.55));
      parts.push(px(30, 20, 2, 1, "#ff7ab6"));
      return parts;
    }
    case "net":
      return [
        px(23, 29, 1, 2, "#a97f5c"),
        px(24, 27, 1, 3, "#a97f5c"),
        px(25, 25, 1, 3, "#a97f5c"),
        px(26, 23, 1, 3, "#a97f5c"),
        px(27, 21, 1, 3, "#a97f5c"),
        px(27, 18, 4, 1, accent),
        px(28, 17, 3, 1, accent),
        px(29, 18, 1, 3, accent, 0.7),
        px(27, 19, 4, 1, accent, 0.7),
        px(28, 20, 1, 2, "#f4f1ff", 0.6),
      ];
    case "bucket":
      return [
        px(25, 29, 5, 5, shade(trim, 0.2)),
        px(25, 29, 5, 1, trim),
        px(26, 31, 3, 1, shade(trim, 0.4)),
        px(26, 27, 1, 2, "#c9a27e"),
        px(28, 27, 1, 2, "#c9a27e"),
        px(26, 26, 3, 1, "#c9a27e"),
      ];
    case "wand":
      return [
        px(23, 29, 1, 5, "#f4f1ff"),
        px(23, 26, 3, 1, "#ffd166"),
        px(24, 25, 1, 3, "#ffd166"),
        px(22, 27, 1, 1, "#ffe6a3"),
        px(26, 27, 1, 1, "#ffe6a3"),
        px(24, 24, 1, 1, "#ffffff"),
      ];
    case "icecream":
      return [
        px(24, 30, 3, 4, "#e6b98a"),
        px(25, 30, 1, 3, "#c9976a"),
        px(23, 27, 5, 3, "#ffb7d5"),
        px(24, 26, 3, 2, "#fff1f8"),
        px(25, 25, 1, 1, "#ff5f8f"),
      ];
    case "lantern":
      return [
        px(25, 28, 4, 1, "#a97f5c"),
        px(25, 29, 4, 4, "#ffe6a3"),
        px(26, 30, 2, 2, "#fff8e7"),
        px(24, 27, 6, 1, "#a97f5c"),
        px(27, 33, 1, 1, "#ffe6a3", 0.6),
      ];
    case "fish":
      return [
        px(23, 28, 5, 3, "#7dd3fc"),
        px(28, 27, 2, 5, "#38bdf8"),
        px(24, 28, 2, 1, "#c7f3ff"),
        px(23, 29, 1, 1, "#0a0812"),
        px(26, 30, 1, 1, "#0ea5e9"),
      ];
    case "pot":
      return [
        px(24, 30, 4, 4, "#c9805c"),
        px(23, 29, 6, 1, "#e6a07c"),
        px(25, 27, 2, 1, "#4ade80"),
        px(24, 25, 2, 2, "#86efac"),
        px(26, 26, 2, 2, "#ff8fbd"),
      ];
    case "star":
    default:
      return [
        px(26, 25, 2, 2, "#ffd166"),
        px(25, 26, 4, 1, "#ffd166"),
        px(26, 27, 2, 2, "#ffd166"),
        px(27, 24, 1, 1, "#fff4c2"),
        px(23, 29, 1, 5, "#f4f1ff", 0.8),
      ];
  }
}

/* ------------------------------------------------------------------ */
/* efeitos                                                             */
/* ------------------------------------------------------------------ */

function fxParts(fx: FxId, color: string): Rect[] {
  const heart = (x: number, y: number): Rect[] => [
    px(x, y, 1, 1, color),
    px(x + 1, y, 1, 1, color),
    px(x + 3, y, 1, 1, color),
    px(x + 4, y, 1, 1, color),
    px(x, y + 1, 5, 1, color),
    px(x + 1, y + 2, 3, 1, color),
    px(x + 2, y + 3, 1, 1, color),
  ];
  const star = (x: number, y: number, c = color): Rect[] => [
    px(x + 1, y, 1, 3, c),
    px(x, y + 1, 3, 1, c),
    px(x + 1, y + 1, 1, 1, "#ffffff"),
  ];
  const note = (x: number, y: number): Rect[] => [
    px(x, y, 1, 3, color),
    px(x + 1, y, 2, 1, color),
    px(x + 2, y + 1, 1, 2, color),
    px(x - 1, y + 3, 3, 2, color),
  ];

  switch (fx) {
    case "hearts":
      return [...heart(2, 12), ...heart(27, 22), ...heart(4, 30), ...heart(26, 5)];
    case "stars":
      return [
        ...star(2, 8),
        ...star(27, 12, "#ffe6a3"),
        ...star(3, 24),
        ...star(28, 28, "#ffffff"),
        ...star(24, 1, "#ffd166"),
      ];
    case "sparkle":
      return [
        ...star(2, 10),
        ...star(28, 18, "#ffe6a3"),
        ...star(4, 26),
        px(29, 4, 1, 1, "#ffffff"),
        px(1, 18, 1, 1, "#ffffff"),
      ];
    case "bubbles":
      return [
        px(2, 12, 2, 2, color, 0.6),
        px(3, 11, 1, 1, "#ffffff", 0.7),
        px(28, 8, 2, 2, color, 0.5),
        px(29, 7, 1, 1, "#ffffff", 0.6),
        px(5, 28, 3, 3, color, 0.45),
        px(26, 26, 2, 2, color, 0.55),
      ];
    case "leaves":
      return [
        px(2, 14, 3, 2, color),
        px(4, 13, 1, 1, "#d9f99d"),
        px(27, 20, 2, 3, color),
        px(26, 26, 3, 2, color),
        px(1, 25, 2, 2, color),
      ];
    case "fire":
      return [
        px(2, 26, 2, 3, color),
        px(3, 24, 1, 2, "#ffd166"),
        px(28, 24, 2, 3, color),
        px(29, 22, 1, 2, "#ffe6a3"),
        px(6, 8, 1, 2, color, 0.8),
      ];
    case "notes":
      return [...note(2, 12), ...note(28, 20), ...note(5, 28)];
    case "confetti":
      return [
        px(2, 10, 1, 1, "#ffd166"),
        px(4, 14, 1, 1, "#ff8fbd"),
        px(1, 20, 1, 1, "#7dd3fc"),
        px(28, 8, 1, 1, "#c4b5fd"),
        px(26, 14, 1, 1, "#86efac"),
        px(29, 24, 1, 1, "#ffe6a3"),
        px(3, 30, 1, 1, "#ff9ecb"),
        px(25, 30, 1, 1, "#7dd3fc"),
      ];
    case "snow":
      return [
        px(2, 10, 1, 1, "#ffffff"),
        px(5, 18, 1, 1, "#dbeafe"),
        px(1, 26, 1, 1, "#ffffff"),
        px(28, 9, 1, 1, "#ffffff"),
        px(26, 20, 1, 1, "#dbeafe"),
        px(29, 29, 1, 1, "#ffffff"),
      ];
    case "rainbow":
      return [
        px(1, 12, 1, 3, "#ff8fbd"),
        px(2, 10, 1, 2, "#ffd166"),
        px(3, 9, 1, 1, "#86efac"),
        px(28, 12, 1, 3, "#7dd3fc"),
        px(29, 14, 1, 2, "#c4b5fd"),
        px(27, 10, 1, 1, "#ffe6a3"),
      ];
    case "none":
    default:
      return [];
  }
}

/* ------------------------------------------------------------------ */
/* montagem                                                            */
/* ------------------------------------------------------------------ */

const HEAD_ROWS: Rect[] = [
  px(11, 6, 10, 1, "@skin"),
  px(9, 7, 14, 1, "@skin"),
  px(8, 8, 16, 12, "@skin"),
  px(9, 20, 14, 1, "@skin"),
  px(10, 21, 12, 1, "@skin"),
  px(12, 22, 8, 1, "@skin"),
];

export interface CharacterArtOptions {
  /** "full" mostra o corpo inteiro; "bust" recorta o rosto para avatares. */
  frame?: "full" | "bust";
  /** multiplica o tamanho do SVG (a grade continua nítida). */
  scale?: number;
}

export function characterArt(
  characterId?: string | null,
  skinId?: string | null,
  options: CharacterArtOptions = {},
): string {
  const look = CHARACTER_LOOKS[characterId ?? ""] ?? FALLBACK_LOOK;
  const style = SKIN_STYLES[skinId ?? ""] ?? FALLBACK_SKIN;

  const frame = options.frame ?? "full";
  const scale = options.scale ?? 1;

  const skin = look.skin;
  const skinShade = shade(skin, 0.18);
  const skinLight = lighten(skin, 0.22);

  const hair = style.hair ?? look.hairColor;
  const hairShade = shade(hair, 0.3);
  const outfit = style.outfit ?? look.outfitColor;
  const outfitShade = shade(outfit, 0.24);
  const trim = style.trim ?? look.trimColor;
  const accent = mix(style.aura, outfit, 0.35);

  const parts: Rect[] = [];
  parts.push(px(10, 38, 12, 1, "#000000", 0.32));
  parts.push(px(12, 37, 8, 1, "#000000", 0.2));

  parts.push(...hairBack(look.hair, hair, accent));
  parts.push(...outfitParts(look.outfit, { base: outfit, shade: outfitShade, trim, accent, skin }));

  // braços
  const sleeve = look.outfit === "robe" ? lighten(outfit, 0.1) : outfit;
  parts.push(
    px(8, 24, 3, 6, sleeve),
    px(21, 24, 3, 6, sleeve),
    px(9, 24, 1, 4, lighten(sleeve, 0.22), 0.6),
    px(21, 30, 2, 2, skin),
    px(8, 30, 2, 2, skin),
    px(8, 24, 1, 1, outfitShade),
    px(23, 24, 1, 1, outfitShade),
  );

  // pescoço e cabeça
  parts.push(px(15, 22, 2, 2, skinShade));
  for (const row of HEAD_ROWS) {
    const [x, y, w, h, color] = row;
    parts.push(px(x, y, w, h, color === "@skin" ? skin : color));
  }
  parts.push(
    px(7, 13, 2, 4, skin),
    px(23, 13, 2, 4, skin),
    px(7, 14, 1, 2, skinShade),
    px(24, 14, 1, 2, skinShade),
    px(20, 9, 4, 11, skinShade, 0.35),
    px(9, 9, 2, 3, skinLight, 0.45),
    px(12, 21, 8, 1, skinShade, 0.4),
  );

  // rosto
  parts.push(
    px(11, 14, 3, 4, "#2b1d3a"),
    px(18, 14, 3, 4, "#2b1d3a"),
    px(12, 16, 2, 2, accent),
    px(19, 16, 2, 2, accent),
    px(11, 14, 1, 1, "#ffffff"),
    px(18, 14, 1, 1, "#ffffff"),
    px(11, 13, 3, 1, hairShade),
    px(18, 13, 3, 1, hairShade),
    px(9, 18, 2, 1, "#ff9ec4", 0.55),
    px(21, 18, 2, 1, "#ff9ec4", 0.55),
    px(16, 17, 1, 1, skinShade),
    px(14, 19, 1, 1, "#8a4a5f"),
    px(15, 20, 2, 1, "#8a4a5f"),
    px(17, 19, 1, 1, "#8a4a5f"),
  );

  parts.push(...hairFront(look.hair, hair, accent));
  parts.push(...accessoryParts(style.accessory, trim, accent));
  parts.push(...propParts(style.prop ?? look.prop, trim, accent));
  parts.push(...fxParts(style.fx, style.aura));

  if (frame === "bust") {
    const visible = parts.filter(([x, y, w, h]) => y < 25 && y + h > 0 && x < 27 && x + w > 5);
    const width = 22 * 10 * scale;
    return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="5 0 22 22" width="${width}" height="${width}" shape-rendering="crispEdges" style="image-rendering:pixelated">${toPaths(visible)}</svg>`;
  }

  const content = toPaths(parts);

  const width = 32 * 10 * scale;
  const height = 40 * 10 * scale;
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 32 40" width="${width}" height="${height}" shape-rendering="crispEdges" style="image-rendering:pixelated">${content}</svg>`;
}

export function characterArtDataUri(
  characterId?: string | null,
  skinId?: string | null,
  options: CharacterArtOptions = {},
): string {
  const svg = characterArt(characterId, skinId, options);
  return `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;
}
