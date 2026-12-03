// Catálogo de capturas, equipamentos e biomas do Fishy.
// Tudo aqui é compartilhado entre servidor (sorteio/valor) e cliente (ícones).

export type Rarity = "common" | "rare" | "treasure" | "legendary";
export type ItemKind = "fish" | "treasure" | "legendary";
export type Biome = "forest" | "ice" | "volcanic";
export type Shape =
  | "fishS"
  | "fishM"
  | "fishL"
  | "eel"
  | "chest"
  | "bottle"
  | "trident"
  | "sword"
  | "kraken"
  | "shell"
  | "coin"
  | "boot";

export type Item = {
  key: string;
  name: string;
  kind: ItemKind;
  rarity: Rarity;
  shape: Shape;
  palette: [string, string, string, string];
  min: number;
  max: number;
  value: number;
  weight: number;
  biome?: Biome;
  description: string;
};

const fish = (
  key: string,
  name: string,
  rarity: Rarity,
  shape: Shape,
  palette: [string, string, string, string],
  min: number,
  max: number,
  value: number,
  weight: number,
  description: string,
  biome?: Biome,
): Item => ({ key, name, kind: "fish", rarity, shape, palette, min, max, value, weight, description, biome });

export const ITEMS: Item[] = [
  // ------------------------------------------------ comuns
  fish("lambari", "Lambari", "common", "fishS", ["#b9cbd9", "#e7f1f7", "#5d7c93", "#243a49"], 4, 12, 4, 30, "Pequenino, mas o primeiro de toda coleção."),
  fish("piaba", "Piaba", "common", "fishS", ["#d6c48f", "#f4e9c6", "#8f7a45", "#3b3120"], 8, 18, 6, 24, "Curioso e atrevido: morde qualquer isca."),
  fish("sardinha", "Sardinha", "common", "fishM", ["#a8bfd1", "#eef6fb", "#5a7288", "#1f3140"], 10, 20, 7, 22, "Vem em cardume. O mercado vive inundado dela."),
  fish("tilapia", "Tilápia", "common", "fishM", ["#93a0ab", "#d9e2e9", "#5b6672", "#232c35"], 18, 34, 11, 18, "Cria do lago, briga com a linha e perde."),
  fish("carpa", "Carpa", "common", "fishM", ["#c9a15f", "#f2dcae", "#8d6a32", "#3a2a13"], 24, 48, 16, 14, "Dizem que dá sorte. Dizem."),
  fish("bagre", "Bagre", "common", "fishL", ["#7d7266", "#cfc4b4", "#4c443b", "#211d18"], 28, 52, 20, 11, "Bigode comprido, humor azedo."),
  fish("traira", "Traíra", "common", "fishL", ["#66795a", "#b9c9a8", "#3f4d36", "#1b2317"], 30, 58, 26, 8, "Emboscada no capim. Nunca confie no sorriso."),
  fish("tucunare", "Tucunaré", "common", "fishL", ["#b89a45", "#f0dc9c", "#7c6427", "#332812"], 35, 62, 34, 6, "O tigre do lago. Puxa como caminhão."),

  // ------------------------------------------------ raros
  fish("dourado", "Dourado", "rare", "fishL", ["#e0b23c", "#ffe9a6", "#a1791a", "#42300a"], 45, 78, 62, 3.2, "Brilha tanto que o sol pede licença.", "forest"),
  fish("pintado", "Pintado", "rare", "fishL", ["#9a9a97", "#e3e3df", "#5e5e5c", "#282827"], 60, 96, 84, 2.1, "Pintas de tinta, couro de tambor.", "forest"),
  fish("pirarucu", "Pirarucu", "rare", "fishL", ["#9fae9a", "#e2ebdd", "#64735f", "#2a3327"], 90, 150, 130, 1.1, "O gigante calmo das águas fundas.", "forest"),
  fish("acara-disco", "Acará-disco", "rare", "fishM", ["#d76a4a", "#ffd0b0", "#8a3a26", "#3a1811"], 22, 40, 70, 2.4, "Disco ambulante. Puro charme.", "forest"),
  fish("enguia-eletrica", "Enguia Elétrica", "rare", "eel", ["#4d6f8c", "#a9d4ef", "#2c4154", "#101820"], 70, 120, 110, 1.4, "Não encoste. Sério.", "forest"),
  fish("truta-artica", "Truta Ártica", "rare", "fishM", ["#a8d8e8", "#f0fbff", "#5e93a5", "#203e4a"], 30, 58, 76, 2.8, "Nada em água quase congelada.", "ice"),
  fish("bacalhau-fantasma", "Bacalhau Fantasma", "rare", "fishL", ["#cfe0e8", "#ffffff", "#8ba3b0", "#384a55"], 50, 88, 98, 2.2, "Aparece no gelo ao amanhecer.", "ice"),
  fish("peixe-obsidiana", "Peixe de Obsidiana", "rare", "fishM", ["#3b3550", "#8f7fb0", "#241f36", "#0d0b15"], 26, 50, 88, 2.4, "Escamas de vidro vulcânico.", "volcanic"),
  fish("enguia-magma", "Enguia de Magma", "rare", "eel", ["#d1582c", "#ffc26b", "#8a2f13", "#3d1207"], 64, 110, 120, 1.7, "Cozinha a isca antes de morder.", "volcanic"),

  // ------------------------------------------------ tesouros
  fish("bau-afundado", "Baú Afundado", "treasure", "chest", ["#a9763c", "#e6b873", "#6c4620", "#2a1a0b"], 0, 0, 150, 1.5, "Cadeado enferrujado, histórias dentro."),
  fish("garrafa-mapa", "Garrafa com Mapa", "treasure", "bottle", ["#8fc4b0", "#e8fff7", "#4f7f6e", "#1f332b"], 0, 0, 170, 1.2, "O mapa aponta para… outro mapa."),
  fish("tridente-antigo", "Tridente Antigo", "treasure", "trident", ["#c8b46a", "#fff0b8", "#8a7730", "#372d0c"], 0, 0, 260, 0.8, "Pertenceu a alguém muito grande."),
  fish("espada-coral", "Espada de Coral", "treasure", "sword", ["#f08a7a", "#ffd3c7", "#b04c42", "#431814"], 0, 0, 240, 0.8, "Ainda corta. Ainda brilha."),
  fish("moeda-naufragio", "Moeda de Naufrágio", "treasure", "coin", ["#d9b549", "#ffe9a0", "#94742a", "#3a2c0c"], 0, 0, 120, 2.1, "Um império inteiro num disco de metal."),
  fish("botina-velha", "Botina Velha", "common", "boot", ["#6b5546", "#bda48f", "#42342a", "#17110d"], 0, 0, 3, 3.4, "Não é um peixe. Ainda."),

  // ------------------------------------------------ lendários
  fish("kraken-bebe", "Kraken Bebê", "legendary", "kraken", ["#7a5ea8", "#d7c2f2", "#4a326e", "#150d22"], 40, 90, 720, 0.16, "Tem oito braços e zero paciência."),
  fish("peixe-lua", "Peixe-Lua", "legendary", "fishL", ["#e8f0b8", "#fdffe4", "#a9b46a", "#3f4620"], 120, 210, 640, 0.2, "Reflete a lua mesmo de dia."),
  fish("sereia-prata", "Sereia de Prata", "legendary", "shell", ["#c8d4e0", "#ffffff", "#8b98a8", "#2f3742"], 0, 0, 900, 0.1, "Ninguém acredita. Você tem foto."),
];

export const ITEM_BY_KEY = new Map(ITEMS.map((item) => [item.key, item]));

export const RARITY_LABEL: Record<Rarity, string> = {
  common: "Comum",
  rare: "Raro",
  treasure: "Tesouro",
  legendary: "Lendário",
};

export const RARITY_COLOR: Record<Rarity, string> = {
  common: "#9fb6c9",
  rare: "#5fd0ff",
  treasure: "#ffc247",
  legendary: "#c79bff",
};

/** Preço base de um item (usado pelo mercado). */
export function baseValue(itemKey: string): number {
  return ITEM_BY_KEY.get(itemKey)?.value ?? 5;
}

/** Ícone/arte do item, com fallback para o nome antigo salvo no banco. */
export function itemFor(keyOrName: string | null | undefined): Item {
  if (!keyOrName) return ITEMS[0];
  const direct = ITEM_BY_KEY.get(keyOrName);
  if (direct) return direct;
  const slug = keyOrName
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");
  const bySlug = ITEM_BY_KEY.get(slug);
  if (bySlug) return bySlug;
  const byName = ITEMS.find((item) => item.name.toLowerCase() === keyOrName.toLowerCase());
  return byName ?? ITEMS[0];
}

// ------------------------------------------------------------------ varas

export type RodId = "bamboo" | "treasure" | "deep" | "harmonic" | "twin";

export type Rod = {
  id: RodId;
  name: string;
  description: string;
  price: number;
  pearls?: number;
  /** multiplicadores por raridade */
  rarity: Partial<Record<Rarity, number>>;
  /** ms por fisgada em modo AFK/manual */
  interval: number;
  /** bônus de XP */
  xp: number;
};

export const RODS: Rod[] = [
  {
    id: "bamboo",
    name: "Vara de Bambu",
    description: "A clássica. Paciente, barata e honesta.",
    price: 0,
    rarity: {},
    interval: 18000,
    xp: 1,
  },
  {
    id: "treasure",
    name: "Vara Caçadora de Tesouros",
    description: "Relíquias submersas aparecem 3x mais — peixes comuns, nem tanto.",
    price: 2400,
    rarity: { treasure: 3.2, common: 0.6 },
    interval: 21000,
    xp: 1,
  },
  {
    id: "deep",
    name: "Vara de Águas Profundas",
    description: "Raros e lendários têm o dobro de chance. A espera também.",
    price: 3600,
    rarity: { rare: 2, legendary: 2.4, common: 0.8 },
    interval: 26000,
    xp: 1.3,
  },
  {
    id: "harmonic",
    name: "Vara Harmônica",
    description: "Pesca no ritmo do lago: +60% de XP em cada captura.",
    price: 3200,
    rarity: { rare: 1.2 },
    interval: 15000,
    xp: 1.6,
  },
  {
    id: "twin",
    name: "Vara Dupla",
    description: "Duas linhas ao mesmo tempo: uma no seu lago, outra no Coletivo.",
    price: 0,
    pearls: 12,
    rarity: { common: 1.15 },
    interval: 13000,
    xp: 1.1,
  },
];

export const ROD_BY_ID = new Map(RODS.map((rod) => [rod.id, rod]));

export function rodOf(id: string | null | undefined): Rod {
  return ROD_BY_ID.get((id ?? "bamboo") as RodId) ?? RODS[0];
}

// ------------------------------------------------------------------ iscas

export type BaitId = "none" | "worm" | "shrimp" | "glow" | "lore";

export type Bait = {
  id: BaitId;
  name: string;
  description: string;
  price: number;
  pearls?: number;
  rarity: Partial<Record<Rarity, number>>;
  speed: number;
  xp?: number;
  charges: number;
};

export const BAITS: Bait[] = [
  { id: "none", name: "Sem isca", description: "Paciência pura.", price: 0, rarity: {}, speed: 1, charges: 0 },
  {
    id: "worm",
    name: "Minhoca",
    description: "Mordida 35% mais rápida enquanto estiver equipada.",
    price: 300,
    rarity: { common: 1.2 },
    speed: 1.35,
    charges: 20,
  },
  {
    id: "shrimp",
    name: "Camarão",
    description: "Raros aparecem 80% mais enquanto estiver equipada.",
    price: 600,
    rarity: { rare: 1.8 },
    speed: 1.1,
    charges: 15,
  },
  {
    id: "glow",
    name: "Isca Luminosa",
    description: "Tesouros submersos brilham no escuro enquanto ela durar.",
    price: 800,
    rarity: { treasure: 2.2 },
    speed: 1,
    charges: 12,
  },
  {
    id: "lore",
    name: "Isca de Estudo",
    description: "+80% de XP enquanto estiver equipada.",
    price: 520,
    pearls: 2,
    rarity: { rare: 1.15 },
    speed: 1.05,
    xp: 1.8,
    charges: 25,
  },
];

export const BAIT_BY_ID = new Map(BAITS.map((bait) => [bait.id, bait]));

export function baitOf(id: string | null | undefined): Bait {
  return BAIT_BY_ID.get((id ?? "none") as BaitId) ?? BAITS[0];
}

// ------------------------------------------------------------------ biomas

export type BiomeInfo = {
  id: Biome;
  name: string;
  description: string;
  price: number;
  pearls?: number;
  lakeLevel: number;
  /** cores da água e do cenário */
  water: [string, string, string];
  ground: [string, string, string];
  sky: [string, string];
};

export const BIOMES: BiomeInfo[] = [
  {
    id: "forest",
    name: "Floresta",
    description: "Pinheiros, juncos e o barulho bom de grilo.",
    price: 0,
    lakeLevel: 1,
    water: ["#2f7c9c", "#2b7492", "#3b90ab"],
    ground: ["#6cae52", "#67a94e", "#71b156"],
    sky: ["#8fd0e8", "#e6f4ea"],
  },
  {
    id: "ice",
    name: "Gelo",
    description: "Trilhas congeladas e auroras. Desbloqueia trutas árticas.",
    price: 9000,
    pearls: 8,
    lakeLevel: 4,
    water: ["#4f9fc4", "#6fb9d6", "#2f7f9f"],
    ground: ["#dfeef5", "#cfe3ee", "#eaf6fb"],
    sky: ["#a9cfe6", "#f2fbff"],
  },
  {
    id: "volcanic",
    name: "Vulcânico",
    description: "Água quente, pedra negra e peixes de obsidiana.",
    price: 16000,
    pearls: 14,
    lakeLevel: 6,
    water: ["#6a3550", "#8c3f4d", "#4a2338"],
    ground: ["#4a4048", "#3d353c", "#564a52"],
    sky: ["#5b3d52", "#e2a48c"],
  },
];

export const BIOME_BY_ID = new Map(BIOMES.map((biome) => [biome.id, biome]));

export function biomeOf(id: string | null | undefined): BiomeInfo {
  return BIOME_BY_ID.get((id ?? "forest") as Biome) ?? BIOMES[0];
}

// ------------------------------------------------------------------ sorteio

export type CatchOptions = {
  rod?: string | null;
  bait?: string | null;
  biome?: string | null;
  lakeLevel?: number;
  golden?: boolean;
};

export type Catch = {
  item: Item;
  size: number;
  value: number;
  xp: number;
};

const RARITY_BASE: Record<Rarity, number> = { common: 1, rare: 1, treasure: 1, legendary: 1 };

/**
 * Sorteia uma captura. O equipamento nunca compra vantagem com dinheiro real:
 * só muda a distribuição de raridade, nunca a existência do item.
 */
export function rollCatch(options: CatchOptions = {}): Catch {
  const rod = rodOf(options.rod);
  const bait = baitOf(options.bait);
  const biome = biomeOf(options.biome);
  const lakeLevel = Math.max(1, options.lakeLevel ?? 1);

  const pool = ITEMS.filter((item) => !item.biome || item.biome === biome.id);
  const weights = pool.map((item) => {
    let weight = item.weight;
    weight *= rod.rarity[item.rarity] ?? RARITY_BASE[item.rarity];
    weight *= bait.rarity[item.rarity] ?? 1;
    // lago melhor = mais raros e mais tesouros
    if (item.rarity === "rare") weight *= 1 + (lakeLevel - 1) * 0.06;
    if (item.rarity === "treasure") weight *= 1 + (lakeLevel - 1) * 0.08;
    if (item.rarity === "legendary") weight *= 1 + (lakeLevel - 1) * 0.05;
    if (item.rarity === "common") weight *= Math.max(0.55, 1 - (lakeLevel - 1) * 0.03);
    if (item.kind === "fish" && item.rarity !== "common") weight *= 1.1;
    return Math.max(0.01, weight);
  });

  const total = weights.reduce((sum, weight) => sum + weight, 0);
  let roll = Math.random() * total;
  let picked = pool[0];
  for (let index = 0; index < pool.length; index++) {
    roll -= weights[index];
    if (roll <= 0) {
      picked = pool[index];
      break;
    }
  }

  const size =
    picked.min > 0 ? Math.round(picked.min + Math.random() * (picked.max - picked.min)) : 0;
  const sizeBonus = picked.min > 0 ? Math.min(0.5, size / Math.max(1, picked.max) / 3) : 0;
  const golden = options.golden ? 2 : 1;
  const value = Math.max(1, Math.round(picked.value * (1 + sizeBonus) * golden));
  const xp = Math.max(1, Math.round((picked.value / 4 + 4) * rod.xp * (bait.xp ?? 1) * golden));

  return { item: picked, size, value, xp };
}

/** Intervalo de uma fisgada (ms) considerando vara + isca. */
export function catchIntervalMs(rodId?: string | null, baitId?: string | null): number {
  const rod = rodOf(rodId);
  const bait = baitOf(baitId);
  return Math.round(rod.interval / bait.speed);
}

/** Multiplicador de mercado: oferta derruba o preço, escassez infla. */
export function marketMultiplier(sales24h: number, hoursSinceSale: number): number {
  const oversupply = 1 / (1 + Math.max(0, sales24h) * 0.09);
  const scarcity = 1 + Math.min(2, Math.max(0, hoursSinceSale) / 14);
  return Math.min(3, Math.max(0.35, oversupply * scarcity));
}

export function sellPrice(itemKey: string, multiplier: number, size = 0, max = 0): number {
  const item = itemFor(itemKey);
  const sizeBonus = max > 0 ? Math.min(0.4, size / max / 3) : 0;
  return Math.max(1, Math.round(item.value * (1 + sizeBonus) * multiplier));
}
