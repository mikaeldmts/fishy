// Progressão do jogador: XP, níveis, conquistas e missões do Velho Pescador.
import type { Biome } from "./items";

export type PlayerStats = {
  fishCaught: number;
  rareCaught: number;
  treasures: number;
  legendaries: number;
  species: number;
  streak: number;
  visited: number;
  likes: number;
  level: number;
  pearls: number;
  bestMultiplier: number;
  minutesFished: number;
};

export type Award = { key: string; name: string; pearls: number; emoji: string };

export const ACHIEVEMENTS: Array<
  Award & { description: string; target: (stats: PlayerStats) => number; metric: (stats: PlayerStats) => number }
> = [
  {
    key: "first_catch",
    name: "Primeira Fisgada",
    emoji: "🎣",
    pearls: 2,
    description: "Pesque seu primeiro peixe.",
    target: () => 1,
    metric: (stats) => stats.fishCaught,
  },
  {
    key: "catches_100",
    name: "Cem Linhas",
    emoji: "🐟",
    pearls: 5,
    description: "Pesque 100 peixes.",
    target: () => 100,
    metric: (stats) => stats.fishCaught,
  },
  {
    key: "catches_1000",
    name: "Lenda do Píer",
    emoji: "🏆",
    pearls: 20,
    description: "Pesque 1.000 peixes.",
    target: () => 1000,
    metric: (stats) => stats.fishCaught,
  },
  {
    key: "first_treasure",
    name: "Caçador de Relíquias",
    emoji: "🗝️",
    pearls: 4,
    description: "Encontre 1 tesouro submerso.",
    target: () => 1,
    metric: (stats) => stats.treasures,
  },
  {
    key: "first_legendary",
    name: "Isso Não Era Um Peixe",
    emoji: "🐙",
    pearls: 10,
    description: "Fisgue uma criatura lendária.",
    target: () => 1,
    metric: (stats) => stats.legendaries,
  },
  {
    key: "collector_10",
    name: "Colecionador",
    emoji: "📚",
    pearls: 6,
    description: "Catalogue 10 espécies diferentes.",
    target: () => 10,
    metric: (stats) => stats.species,
  },
  {
    key: "streak_7",
    name: "Sete Amanheceres",
    emoji: "🌅",
    pearls: 12,
    description: "Jogue 7 dias seguidos.",
    target: () => 7,
    metric: (stats) => stats.streak,
  },
  {
    key: "visit_10",
    name: "Bom Vizinho",
    emoji: "🏡",
    pearls: 8,
    description: "Visite 10 lagos de outros jogadores.",
    target: () => 10,
    metric: (stats) => stats.visited,
  },
  {
    key: "market_10x",
    name: "Olho no Mercado",
    emoji: "📈",
    pearls: 7,
    description: "Venda um peixe por 3x o preço base.",
    target: () => 3,
    metric: (stats) => stats.bestMultiplier,
  },
  {
    key: "level_10",
    name: "Pescador Experiente",
    emoji: "⭐",
    pearls: 10,
    description: "Alcance o nível 10.",
    target: () => 10,
    metric: (stats) => stats.level,
  },
];

export const LEVEL_TITLES = [
  "Curioso da Margem",
  "Aprendiz de Isca",
  "Pescador do Píer",
  "Colecionador de Escamas",
  "Amigo do Lago",
  "Guardião das Águas",
  "Mestre das Linhas",
  "Senhor dos Cardumes",
  "Lenda do Lago",
  "Santuário Vivo",
];

export function levelFromXp(xp: number): number {
  return Math.max(1, Math.floor(Math.sqrt(Math.max(0, xp) / 45)) + 1);
}

export function xpForLevel(level: number): number {
  return Math.pow(Math.max(0, level - 1), 2) * 45;
}

export function levelProgress(xp: number): { level: number; into: number; need: number; pct: number; title: string } {
  const level = levelFromXp(xp);
  const floor = xpForLevel(level);
  const ceiling = xpForLevel(level + 1);
  const into = Math.max(0, xp - floor);
  const need = Math.max(1, ceiling - floor);
  return {
    level,
    into,
    need,
    pct: Math.min(100, Math.round((into / need) * 100)),
    title: LEVEL_TITLES[Math.min(LEVEL_TITLES.length - 1, level - 1)],
  };
}

/** Conquistas que o jogador já cumpre (não considera as já gravadas no banco). */
export function earnedAchievements(stats: PlayerStats): string[] {
  return ACHIEVEMENTS.filter((achievement) => achievement.metric(stats) >= achievement.target(stats)).map(
    (achievement) => achievement.key,
  );
}

export function achievementByKey(key: string) {
  return ACHIEVEMENTS.find((achievement) => achievement.key === key);
}

// ------------------------------------------------------------------ missões diárias

export type Mission = {
  key: string;
  title: string;
  description: string;
  target: number;
  pearls: number;
  metric: "catches" | "sales" | "rare" | "afk";
};

export const MISSIONS: Mission[] = [
  {
    key: "catch_20",
    title: "A cesta do dia",
    description: "Pesque 20 peixes hoje (manual ou AFK).",
    target: 20,
    pearls: 2,
    metric: "catches",
  },
  {
    key: "sell_8",
    title: "Feira do píer",
    description: "Venda 8 peixes no mercado.",
    target: 8,
    pearls: 2,
    metric: "sales",
  },
  {
    key: "rare_3",
    title: "Olho treinado",
    description: "Fisgue 3 peixes raros ou melhores.",
    target: 3,
    pearls: 3,
    metric: "rare",
  },
  {
    key: "afk_1h",
    title: "Enquanto você vive",
    description: "Acumule 1 hora de pesca AFK.",
    target: 60,
    pearls: 3,
    metric: "afk",
  },
];

export function missionForDay(day: string): Mission {
  let hash = 0;
  for (let index = 0; index < day.length; index++) hash = (hash * 31 + day.charCodeAt(index)) % 100000;
  return MISSIONS[hash % MISSIONS.length];
}

export type Tip = { text: string; mood: "calm" | "warn" | "hype" };

const TIPS: Tip[] = [
  { text: "A sardinha está barata hoje. Guarde a sua para amanhã.", mood: "calm" },
  { text: "Quando o cardume dourado passar, todo mundo pesca o dobro.", mood: "hype" },
  { text: "Tesouro não é peixe: o mercado paga caro porque ninguém vende.", mood: "calm" },
  { text: "Água funda esconde os bichos que dão história pra contar.", mood: "hype" },
  { text: "Se o lago ficar cheio, o Boss aparece. Eu não invento isso.", mood: "warn" },
  { text: "Deixe a linha na água e vá viver. O lago não tem pressa.", mood: "calm" },
  { text: "Peixe grande morde isca luminosa. Peixe antigo morde silêncio.", mood: "calm" },
];

export function tipOfDay(day: string): Tip {
  let hash = 0;
  for (let index = 0; index < day.length; index++) hash = (hash * 17 + day.charCodeAt(index)) % 99991;
  return TIPS[hash % TIPS.length];
}

// ------------------------------------------------------------------ lagos / cabana

export type LakeUpgrade = {
  level: number;
  name: string;
  price: number;
  pearls?: number;
  description: string;
  bonus: string;
  lines: number;
};

export const LAKE_UPGRADES: LakeUpgrade[] = [
  { level: 1, name: "Cabana Simples", price: 0, description: "Um lago pequeno e um píer de madeira.", bonus: "1 linha", lines: 1 },
  { level: 2, name: "Píer Reforçado", price: 2800, description: "Mais tábua, mais conforto, mais peixe.", bonus: "+5% raros", lines: 1 },
  { level: 3, name: "Cabana com Varanda", price: 7200, description: "Um lugar para o café enquanto a linha espera.", bonus: "+10% XP", lines: 2 },
  { level: 4, name: "Lago Sereno", price: 13000, description: "A água fica tão calma que os raros chegam perto.", bonus: "Bioma Gelo", lines: 2 },
  { level: 5, name: "Santuário de Madeira", price: 22000, pearls: 6, description: "Lanternas, flores e um silêncio bonito.", bonus: "+15% tesouros", lines: 3 },
  { level: 6, name: "Lago Ancestral", price: 34000, pearls: 10, description: "Pedra antiga, água quente.", bonus: "Bioma Vulcânico", lines: 3 },
  { level: 7, name: "Santuário Lendário", price: 0, pearls: 25, description: "Partículas lendárias dançam na água.", bonus: "+25% tudo", lines: 4 },
];

export function lakeUpgrade(level: number): LakeUpgrade {
  return LAKE_UPGRADES[Math.min(LAKE_UPGRADES.length - 1, Math.max(0, level - 1))];
}

export const SPECIES_COUNT = 27;

/** Peixes que o lago inteiro precisa juntar para o Cardume Dourado aparecer. */
export const EVENT_GOLDEN_FISH = 40;

export type ProfileStat = { label: string; value: string };

export function formatDuration(minutes: number): string {
  if (minutes < 60) return `${Math.round(minutes)} min`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `${hours}h ${Math.round(minutes % 60)}min`;
  return `${Math.floor(hours / 24)}d ${hours % 24}h`;
}

export const BIOME_LEVEL: Record<Biome, number> = { forest: 1, ice: 4, volcanic: 6 };
