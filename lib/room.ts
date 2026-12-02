// Geometria e regras da sala do Lago (compartilhado entre servidor e cliente).

export const ROOM_W = 17;
export const ROOM_H = 13;
export const TILE_W = 64;
export const TILE_H = 32;
export const HALF_W = TILE_W / 2;
export const HALF_H = TILE_H / 2;
export const WALL_H = 178;
export const STEP_MS = 260; // tempo de um passo entre tiles (igual ao Habbo)

// '~' água, '.' deck de madeira. Areia é derivada da borda da água.
const MAP_SRC = [
  ".................",
  ".................",
  ".................",
  "...~~~...........",
  "..~~~~~..........",
  ".~~~~~~~.........",
  "~~~~~~~~~........",
  "~~~~~~~~~~.......",
  "~~~~~~~~~~~......",
  "~~~~~~~~~~~~.....",
  "~~~~~~~~~~~~.....",
  "~~~~~~~~~~~~~....",
  "~~~~~~~~~~~~~....",
];

export type TileKind = "deck" | "sand" | "water";

const baseKind = (x: number, y: number): TileKind => {
  const row = MAP_SRC[y];
  if (!row) return "deck";
  return row[x] === "~" ? "water" : "deck";
};

export const isWater = (x: number, y: number) => baseKind(x, y) === "water";

export const inRoom = (x: number, y: number) =>
  Number.isInteger(x) && Number.isInteger(y) && x >= 0 && x < ROOM_W && y >= 0 && y < ROOM_H;

const touchingWater = (x: number, y: number) =>
  isWater(x + 1, y) || isWater(x - 1, y) || isWater(x, y + 1) || isWater(x, y - 1);

export function tileKind(x: number, y: number): TileKind {
  if (!inRoom(x, y)) return "water";
  const kind = baseKind(x, y);
  if (kind === "deck" && touchingWater(x, y)) return "sand";
  return kind;
}

export function isWalkable(x: number, y: number): boolean {
  return inRoom(x, y) && baseKind(x, y) === "deck";
}

export type Tile = { x: number; y: number };

/** Busca em largura no grid: caminho mais curto até o tile, desviando da água. */
export function findPath(from: Tile, to: Tile): Tile[] {
  if (!isWalkable(to.x, to.y)) return [];
  if (from.x === to.x && from.y === to.y) return [];

  const startKey = `${from.x},${from.y}`;
  const targetKey = `${to.x},${to.y}`;
  const prev = new Map<string, Tile | null>([[startKey, null]]);
  const queue: Tile[] = [from];
  const dirs = [
    [1, 0],
    [-1, 0],
    [0, 1],
    [0, -1],
  ];

  while (queue.length) {
    const current = queue.shift() as Tile;
    if (current.x === to.x && current.y === to.y) break;
    for (const [dx, dy] of dirs) {
      const nx = current.x + dx;
      const ny = current.y + dy;
      const key = `${nx},${ny}`;
      if (prev.has(key) || !isWalkable(nx, ny)) continue;
      prev.set(key, current);
      queue.push({ x: nx, y: ny });
    }
  }

  if (!prev.has(targetKey)) return [];

  const path: Tile[] = [];
  let cursor: Tile | null = to;
  while (cursor && !(cursor.x === from.x && cursor.y === from.y)) {
    path.push(cursor);
    cursor = prev.get(`${cursor.x},${cursor.y}`) ?? null;
  }
  return path.reverse();
}

/** Tile de deck mais próximo de um ponto d'água, para o boneco pescar da margem. */
export function nearestShore(from: Tile, water: Tile): Tile | null {
  const candidates: Tile[] = [];
  for (let radius = 1; radius <= 4; radius++) {
    for (let dx = -radius; dx <= radius; dx++) {
      for (let dy = -radius; dy <= radius; dy++) {
        const x = water.x + dx;
        const y = water.y + dy;
        if (!isWalkable(x, y)) continue;
        if (!(isWater(x + 1, y) || isWater(x - 1, y) || isWater(x, y + 1) || isWater(x, y - 1))) continue;
        candidates.push({ x, y });
      }
    }
    if (candidates.length) break;
  }
  if (!candidates.length) return null;
  candidates.sort(
    (a, b) => Math.abs(a.x - from.x) + Math.abs(a.y - from.y) - (Math.abs(b.x - from.x) + Math.abs(b.y - from.y)),
  );
  return candidates[0];
}

export function spawnTile(userId: number): Tile {
  const spots: Tile[] = [
    { x: 11, y: 5 },
    { x: 12, y: 6 },
    { x: 11, y: 7 },
    { x: 10, y: 4 },
    { x: 13, y: 5 },
    { x: 12, y: 3 },
    { x: 12, y: 8 },
    { x: 13, y: 7 },
  ];
  return spots[userId % spots.length];
}

/** Projeção isométrica: tile -> centro em px do SVG. */
export function project(x: number, y: number) {
  return {
    sx: (x - y) * HALF_W + (ROOM_H - 1) * HALF_W,
    sy: (x + y) * HALF_H + WALL_H,
  };
}

export const VIEWBOX = {
  x: -HALF_W,
  y: -2 * HALF_H,
  w: (ROOM_W + ROOM_H) * HALF_W,
  h: (ROOM_W + ROOM_H - 2) * HALF_H + WALL_H + 3 * HALF_H,
};
export const VIEWBOX_RATIO = `${VIEWBOX.w} / ${VIEWBOX.h}`;

export type Fish = {
  name: string;
  weight: number;
  min: number;
  max: number;
  color: string;
};

export const FISH: Fish[] = [
  { name: "Lambari", weight: 34, min: 4, max: 12, color: "#b8c9d6" },
  { name: "Piaba", weight: 26, min: 8, max: 18, color: "#c9b98f" },
  { name: "Tilápia", weight: 16, min: 18, max: 34, color: "#8f9aa5" },
  { name: "Bagre", weight: 10, min: 28, max: 52, color: "#6d6257" },
  { name: "Traíra", weight: 7, min: 30, max: 58, color: "#5c6b4a" },
  { name: "Tucunaré", weight: 4.2, min: 35, max: 62, color: "#a88b3f" },
  { name: "Dourado", weight: 1.7, min: 45, max: 78, color: "#d8a83a" },
  { name: "Pintado", weight: 0.8, min: 60, max: 96, color: "#8a8a8a" },
  { name: "Pirarucu", weight: 0.25, min: 90, max: 150, color: "#9fae9a" },
  { name: "Peixe-dourado raro", weight: 0.05, min: 120, max: 190, color: "#f0c419" },
];

export function rollFish(): { name: string; size: number; color: string } {
  const total = FISH.reduce((sum, f) => sum + f.weight, 0);
  let roll = Math.random() * total;
  for (const fish of FISH) {
    roll -= fish.weight;
    if (roll <= 0) {
      const size = Math.round(fish.min + Math.random() * (fish.max - fish.min));
      return { name: fish.name, size, color: fish.color };
    }
  }
  const fallback = FISH[0];
  return { name: fallback.name, size: fallback.min, color: fallback.color };
}

export const BITE_MIN_MS = 1800;
export const BITE_MAX_MS = 4200;
export const BITE_WINDOW_MS = 1500;

export type PlayerState = "idle" | "walk" | "fish";

export type RoomPlayer = {
  id: number;
  username: string;
  look: LookLike;
  x: number;
  y: number;
  path: Tile[];
  pathAgeMs: number;
  dir: number;
  state: PlayerState;
  fishAgeMs: number | null;
  chat: string | null;
  chatAgeMs: number | null;
};

export type LookLike = {
  skin: string;
  shirt: string;
  hair: string;
  hairstyle: "short" | "spiky" | "long" | "buzz" | "sidepart";
  face: "smile" | "neutral" | "happy" | "wink";
  outfit: "tee" | "hoodie" | "jacket" | "sweater" | "vest" | "dress";
  pants: "jeans" | "shorts" | "skirt";
  pantsColor: string;
  shoes: "sneakers" | "boots" | "flats";
  shoeColor: string;
  accessory: "none" | "glasses" | "sunglasses" | "cap" | "headphones" | "beanie";
};
