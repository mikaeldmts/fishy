// Motor isométrico e regras da sala do Lago (compartilhado entre servidor e cliente).
// Geometria derivada do cliente bobba (tiles 64x32, profundidade = x + y).

export const ROOM_W = 20;
export const ROOM_H = 14;
export const TILE_W = 64;
export const TILE_H = 32;
export const HALF_W = TILE_W / 2;
export const HALF_H = TILE_H / 2;
export const TOP_PAD = 96;
export const STEP_MS = 240; // um tile por passo, como no Habbo

export type TileKind = "grass" | "sand" | "pier" | "water";

/** Onde a água termina em cada linha (tiles com x < edge são água). */
const WATER_EDGE = [5, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16, 16];

export type Tile = { x: number; y: number };

/** Píer de madeira sobre o lago + plataforma na margem. */
function isPier(x: number, y: number): boolean {
  if (y >= 7 && y <= 10 && x >= 11 && x <= 13) return true;
  if ((y === 8 || y === 9) && x >= 5 && x <= 12) return true;
  if (y === 7 && x >= 5 && x <= 9) return true;
  return false;
}

/** Bancos: tiles caminháveis onde o avatar pode sentar. */
export const SEATS: Tile[] = [
  { x: 14, y: 4 },
  { x: 14, y: 5 },
  { x: 17, y: 13 },
  { x: 17, y: 11 },
  { x: 12, y: 7 },
];

export const inRoom = (x: number, y: number) =>
  Number.isInteger(x) && Number.isInteger(y) && x >= 0 && x < ROOM_W && y >= 0 && y < ROOM_H;

const waterEdge = (y: number) => WATER_EDGE[y] ?? ROOM_W;

export function isWater(x: number, y: number): boolean {
  if (!inRoom(x, y)) return false;
  return x < waterEdge(y);
}

const landKind = (x: number, y: number): TileKind => {
  if (isPier(x, y)) return "pier";
  const touchesWater =
    isWater(x + 1, y) || isWater(x - 1, y) || isWater(x, y + 1) || isWater(x, y - 1);
  return touchesWater ? "sand" : "grass";
};

export function tileKind(x: number, y: number): TileKind {
  if (!inRoom(x, y)) return "water";
  // o píer avança sobre o lago: madeira vence a água
  if (isPier(x, y)) return "pier";
  return isWater(x, y) ? "water" : landKind(x, y);
}

export function isWalkable(x: number, y: number): boolean {
  if (!inRoom(x, y)) return false;
  return tileKind(x, y) !== "water";
}

export function isSeat(x: number, y: number): boolean {
  return SEATS.some((seat) => seat.x === x && seat.y === y);
}

export const seatAt = (x: number, y: number): Tile | null => SEATS.find((s) => s.x === x && s.y === y) ?? null;

export function touchingWater(x: number, y: number): boolean {
  return isWater(x + 1, y) || isWater(x - 1, y) || isWater(x, y + 1) || isWater(x, y - 1);
}

/** Tile de margem (píer, areia ou grama) onde dá para lançar a linha. */
export function isFishingSpot(x: number, y: number): boolean {
  return isWalkable(x, y) && touchingWater(x, y);
}

const DIRS: Array<{ dx: number; dy: number; dir: number }> = [
  { dx: -1, dy: -1, dir: 0 },
  { dx: 0, dy: -1, dir: 1 },
  { dx: 1, dy: -1, dir: 2 },
  { dx: 1, dy: 0, dir: 3 },
  { dx: 1, dy: 1, dir: 4 },
  { dx: 0, dy: 1, dir: 5 },
  { dx: -1, dy: 1, dir: 6 },
  { dx: -1, dy: 0, dir: 7 },
];

/** Direção Habbo (0-7) de um tile para outro. */
export function directionBetween(from: Tile, to: Tile): number {
  const dx = Math.sign(to.x - from.x);
  const dy = Math.sign(to.y - from.y);
  if (dx === 0 && dy === 0) return 4;
  return DIRS.find((d) => d.dx === dx && d.dy === dy)?.dir ?? 4;
}

/** A* em 8 direções, sem cortar quinas, com heurística octile. */
export function findPath(from: Tile, to: Tile): Tile[] {
  if (!isWalkable(from.x, from.y) || !isWalkable(to.x, to.y)) return [];
  if (from.x === to.x && from.y === to.y) return [];

  const key = (x: number, y: number) => y * ROOM_W + x;
  const startKey = key(from.x, from.y);
  const goalKey = key(to.x, to.y);
  const open = new Map<number, { tile: Tile; g: number; f: number }>();
  const cameFrom = new Map<number, number>();
  const gScore = new Map<number, number>([[startKey, 0]]);
  const closed = new Set<number>();

  const heuristic = (x: number, y: number) => {
    const dx = Math.abs(x - to.x);
    const dy = Math.abs(y - to.y);
    return Math.max(dx, dy) + (Math.SQRT2 - 1) * Math.min(dx, dy);
  };

  open.set(startKey, { tile: from, g: 0, f: heuristic(from.x, from.y) });

  while (open.size) {
    let bestKey = -1;
    let best: { tile: Tile; g: number; f: number } | null = null;
    for (const [k, node] of open) {
      if (!best || node.f < best.f) {
        best = node;
        bestKey = k;
      }
    }
    if (!best) break;
    open.delete(bestKey);
    if (bestKey === goalKey) {
      const path: Tile[] = [];
      let cursor: number | undefined = goalKey;
      while (cursor !== undefined && cursor !== startKey) {
        path.push({ x: cursor % ROOM_W, y: Math.floor(cursor / ROOM_W) });
        cursor = cameFrom.get(cursor);
      }
      return path.reverse();
    }
    closed.add(bestKey);

    for (const step of DIRS) {
      const nx = best.tile.x + step.dx;
      const ny = best.tile.y + step.dy;
      if (!isWalkable(nx, ny)) continue;
      // sem atravessar quinas diagonais
      if (step.dx !== 0 && step.dy !== 0) {
        if (!isWalkable(best.tile.x + step.dx, best.tile.y) || !isWalkable(best.tile.x, best.tile.y + step.dy)) {
          continue;
        }
      }
      const nk = key(nx, ny);
      if (closed.has(nk)) continue;
      const moving = step.dx !== 0 && step.dy !== 0 ? Math.SQRT2 : 1;
      const tentative = best.g + moving;
      if (tentative >= (gScore.get(nk) ?? Infinity)) continue;
      gScore.set(nk, tentative);
      cameFrom.set(nk, bestKey);
      open.set(nk, { tile: { x: nx, y: ny }, g: tentative, f: tentative + heuristic(nx, ny) });
    }
  }

  return [];
}

/** Tile caminhável mais próximo do lago (usado ao clicar na água). */
export function nearestShore(from: Tile, water: Tile, maxDistance = 6): Tile | null {
  let best: Tile | null = null;
  let bestCost = Infinity;

  for (let radius = 1; radius <= maxDistance; radius++) {
    for (let dx = -radius; dx <= radius; dx++) {
      for (let dy = -radius; dy <= radius; dy++) {
        if (Math.abs(dx) + Math.abs(dy) > radius) continue;
        const x = water.x + dx;
        const y = water.y + dy;
        if (!isFishingSpot(x, y)) continue;
        const cost = findPath(from, { x, y }).length;
        if (cost > 0 && cost < bestCost) {
          best = { x, y };
          bestCost = cost;
        }
      }
    }
    if (best) return best;
  }

  return best;
}

/** Todos os tiles de margem onde dá para pescar (usado pelos fantasmas AFK). */
export const SHORE_SPOTS: Tile[] = (() => {
  const spots: Tile[] = [];
  for (let y = 0; y < ROOM_H; y++) {
    for (let x = 0; x < ROOM_W; x++) {
      if (isFishingSpot(x, y)) spots.push({ x, y });
    }
  }
  return spots;
})();

/** Vara de pesca de um fantasma: escolhe a margem mais próxima da cabana. */
export function ghostTile(index: number): Tile {
  const preferred = SHORE_SPOTS.filter(
    (spot) => spot.x >= 9 && spot.y >= 5 && spot.y <= 11 && !isPier(spot.x, spot.y),
  );
  const pool = preferred.length ? preferred : SHORE_SPOTS;
  return pool[Math.abs(index) % pool.length] ?? { x: 14, y: 6 };
}

export function spawnTile(userId: number): Tile {
  const spots: Tile[] = [
    { x: 14, y: 6 },
    { x: 15, y: 7 },
    { x: 13, y: 9 },
    { x: 15, y: 5 },
    { x: 14, y: 10 },
    { x: 16, y: 8 },
  ];
  return spots[Math.abs(userId) % spots.length];
}

/** Projeção isométrica: tile -> centro em px do SVG. */
export function project(x: number, y: number) {
  return {
    sx: (x - y) * HALF_W + (ROOM_H - 1) * HALF_W,
    sy: (x + y) * HALF_H + TOP_PAD,
  };
}

export const VIEWBOX = {
  x: -HALF_W - 48,
  y: TOP_PAD - 96,
  w: (ROOM_W + ROOM_H) * HALF_W + 96,
  // margem inferior enxuta: o lago ocupa mais altura do palco
  h: (ROOM_W + ROOM_H - 2) * HALF_H + 132,
};
export const VIEWBOX_RATIO = `${VIEWBOX.w} / ${VIEWBOX.h}`;

export type Fish = {
  name: string;
  weight: number;
  min: number;
  max: number;
  color: string;
  coins: number;
  rare?: boolean;
};

export const FISH: Fish[] = [
  { name: "Lambari", weight: 34, min: 4, max: 12, color: "#b8c9d6", coins: 2 },
  { name: "Piaba", weight: 26, min: 8, max: 18, color: "#c9b98f", coins: 3 },
  { name: "Tilápia", weight: 16, min: 18, max: 34, color: "#8f9aa5", coins: 5 },
  { name: "Bagre", weight: 10, min: 28, max: 52, color: "#6d6257", coins: 8 },
  { name: "Traíra", weight: 7, min: 30, max: 58, color: "#5c6b4a", coins: 11 },
  { name: "Tucunaré", weight: 4.2, min: 35, max: 62, color: "#a88b3f", coins: 16 },
  { name: "Dourado", weight: 1.7, min: 45, max: 78, color: "#d8a83a", coins: 24 },
  { name: "Pintado", weight: 0.8, min: 60, max: 96, color: "#8a8a8a", coins: 34 },
  { name: "Pirarucu", weight: 0.25, min: 90, max: 150, color: "#9fae9a", coins: 52, rare: true },
  { name: "Peixe-dourado raro", weight: 0.05, min: 120, max: 190, color: "#f0c419", coins: 120, rare: true },
];

export function fishByName(name: string): Fish | undefined {
  return FISH.find((fish) => fish.name === name);
}

export function rollFish(): { name: string; size: number; color: string; coins: number; rare: boolean } {
  const total = FISH.reduce((sum, f) => sum + f.weight, 0);
  let roll = Math.random() * total;
  for (const fish of FISH) {
    roll -= fish.weight;
    if (roll <= 0) {
      const size = Math.round(fish.min + Math.random() * (fish.max - fish.min));
      const bonus = Math.floor(size / 12);
      return { name: fish.name, size, color: fish.color, coins: fish.coins + bonus, rare: !!fish.rare };
    }
  }
  const fallback = FISH[0];
  return { name: fallback.name, size: fallback.min, color: fallback.color, coins: fallback.coins, rare: false };
}

export const BITE_MIN_MS = 1800;
export const BITE_MAX_MS = 4200;
export const BITE_WINDOW_MS = 1500;

export type PlayerAction = "idle" | "walk" | "fish" | "sit" | "afk";
