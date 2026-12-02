import { db } from "./db";

/**
 * Lógica de pesca idle.
 *
 * Regra: o backend calcula tudo.
 *   tentativas = floor(tempoOfflineSegundos / tempoPorPescaDaVara)
 *   tempoOffline é limitado a 12h por coleta (anti-exploit).
 */

export const MAX_OFFLINE_HOURS = 12;
export const MAX_OFFLINE_SECONDS = MAX_OFFLINE_HOURS * 60 * 60;
/** trava dura de tentativas por coleta (proteção de CPU/DB) */
export const MAX_ATTEMPTS = 1600;

export interface RodDef {
  id: string;
  nome: string;
  segundosPorPesca: number;
  descricao: string;
  cor: string;
}

/** Varas aumentam VELOCIDADE, nunca sorte bruta (anti pay-to-win). */
export const RODS: RodDef[] = [
  {
    id: "vara-bambu",
    nome: "Vara de Bambu",
    segundosPorPesca: 90,
    descricao: "Uma vara honesta. 90s por tentativa.",
    cor: "#cfa55f",
  },
  {
    id: "vara-fibra",
    nome: "Vara de Fibra",
    segundosPorPesca: 60,
    descricao: "Leve e firme. 60s por tentativa.",
    cor: "#a8724c",
  },
  {
    id: "vara-carbono",
    nome: "Vara de Carbono",
    segundosPorPesca: 42,
    descricao: "Precisão de cirurgião. 42s por tentativa.",
    cor: "#7b8794",
  },
  {
    id: "vara-cristal",
    nome: "Vara de Cristal",
    segundosPorPesca: 30,
    descricao: "Refrata a luz no fundo. 30s por tentativa.",
    cor: "#74d3e3",
  },
  {
    id: "vara-lendaria",
    nome: "Vara do Velho Pescador",
    segundosPorPesca: 22,
    descricao: "Relíquia do NPC. 22s por tentativa.",
    cor: "#f7cf62",
  },
];

export function getRod(id?: string | null): RodDef {
  return RODS.find((r) => r.id === id) ?? RODS[0];
}

/** Slots de vara (sessões simultâneas) conforme o nível da casa. */
export function rodSlots(levelCasa: number): number {
  let slots = 1;
  if (levelCasa >= 2) slots += 1;
  if (levelCasa >= 4) slots += 1;
  return slots;
}

export function tentativasPorColeta(segundos: number, segundosPorPesca: number): number {
  if (segundosPorPesca <= 0) return 0;
  const capped = Math.min(Math.max(0, Math.floor(segundos)), MAX_OFFLINE_SECONDS);
  return Math.min(MAX_ATTEMPTS, Math.floor(capped / segundosPorPesca));
}

export function segundosRestantes(startedAt: Date, segundosPorPesca: number, now = Date.now()): number {
  const elapsed = Math.max(0, Math.floor((now - startedAt.getTime()) / 1000));
  const capped = Math.min(elapsed, MAX_OFFLINE_SECONDS);
  return Math.max(0, segundosPorPesca - (capped % segundosPorPesca));
}

export function tentativasAcumuladas(startedAt: Date, segundosPorPesca: number, now = Date.now()): number {
  const elapsed = Math.floor((now - startedAt.getTime()) / 1000);
  return tentativasPorColeta(elapsed, segundosPorPesca);
}

export interface HouseUpgrade {
  level: number;
  nome: string;
  beneficio: string;
  custoConchas: number;
  custoMateriais: { itemId: string; qtd: number }[];
  custoPerolas: number;
}

export const HOUSE_LEVELS: HouseUpgrade[] = [
  {
    level: 1,
    nome: "Cabana de Madeira",
    beneficio: "Pesca normal, 1 slot de vara.",
    custoConchas: 0,
    custoMateriais: [],
    custoPerolas: 0,
  },
  {
    level: 2,
    nome: "Casa do Pescador",
    beneficio: "+1 slot de vara (2 sessões simultâneas).",
    custoConchas: 5000,
    custoMateriais: [{ itemId: "material-madeira", qtd: 50 }],
    custoPerolas: 0,
  },
  {
    level: 3,
    nome: "Chalé",
    beneficio: "+10% XP, visitantes podem deixar presente, bioma escolhível.",
    custoConchas: 15000,
    custoMateriais: [
      { itemId: "material-madeira", qtd: 100 },
      { itemId: "material-coral", qtd: 20 },
    ],
    custoPerolas: 0,
  },
  {
    level: 4,
    nome: "Mansão do Lago",
    beneficio: "+1 slot de vara (3 no total) e bioma raro liberado.",
    custoConchas: 40000,
    custoMateriais: [
      { itemId: "material-madeira", qtd: 200 },
      { itemId: "material-coral", qtd: 50 },
    ],
    custoPerolas: 0,
  },
  {
    level: 5,
    nome: "Santuário Lendário",
    beneficio: "+5% Tesouro e partículas lendárias no lago.",
    custoConchas: 100000,
    custoMateriais: [],
    custoPerolas: 100,
  },
];

export function nextHouseUpgrade(levelCasa: number): HouseUpgrade | null {
  return HOUSE_LEVELS.find((h) => h.level === levelCasa + 1) ?? null;
}

/** Custo do lago (cosmético: água mais profunda, mais vida na água). */
export function lakeUpgradeCost(levelLago: number): { conchas: number; pedras: number } {
  return { conchas: 2000 * levelLago, pedras: 20 * levelLago };
}

export interface CollectiveBonus {
  membros: number;
  raroBonus: number;
  doubleReward: boolean;
  bossChance: number;
  chestFinal: boolean;
  descricao: string;
}

/**
 * Bônus coletivo (calculado no backend):
 *  5 membros  -> +5% Raro
 * 15 membros  -> Cardume Dourado (2x recompensa)
 * 30 membros  -> chance do Boss do Lago (Kraken Bebê)
 * 50 membros  -> Baú Coletivo para todos no fim
 */
export function collectiveBonus(membros: number): CollectiveBonus {
  const raroBonus = membros >= 5 ? 0.05 : 0;
  const doubleReward = membros >= 15;
  const bossChance = membros >= 30 ? Math.min(0.35, 0.1 + (membros - 30) * 0.005) : 0;
  const chestFinal = membros >= 50;
  const parts: string[] = [];
  if (raroBonus) parts.push("+5% Raro");
  if (doubleReward) parts.push("Cardume Dourado 2x");
  if (bossChance) parts.push("Kraken Bebê pode aparecer");
  if (chestFinal) parts.push("Baú Coletivo no fim");

  return {
    membros,
    raroBonus,
    doubleReward,
    bossChance,
    chestFinal,
    descricao: parts.length ? parts.join(" • ") : "Reúna 5 pescadores para ativar o primeiro bônus.",
  };
}

/** XP -> nível. Curva suave: nível 2 aos 250 XP, 5 aos 1000, 10 aos 2250. */
export function levelFromXp(xp: number): number {
  return Math.max(1, 1 + Math.floor(Math.sqrt(Math.max(0, xp) / 250)));
}

export function xpForNextLevel(xp: number): { atual: number; proximo: number; falta: number; pct: number } {
  const level = levelFromXp(xp);
  const base = Math.pow(level - 1, 2) * 250;
  const next = Math.pow(level, 2) * 250;
  const span = Math.max(1, next - base);
  const dentro = Math.max(0, xp - base);
  return {
    atual: xp,
    proximo: next,
    falta: Math.max(0, next - xp),
    pct: Math.min(100, Math.round((dentro / span) * 100)),
  };
}

/** Tempo até a próxima tentativa acumulada (para o HUD). */
export function progressoDaSessao(
  startedAt: Date,
  segundosPorPesca: number,
  now = Date.now(),
): { tentativas: number; proximoEm: number; pct: number } {
  const elapsed = Math.floor((now - startedAt.getTime()) / 1000);
  const tentativas = tentativasAcumuladas(startedAt, segundosPorPesca, now);
  const ciclo = Math.max(1, segundosPorPesca);
  const dentro = Math.min(elapsed, MAX_OFFLINE_SECONDS) % ciclo;
  return {
    tentativas,
    proximoEm: Math.max(0, ciclo - dentro),
    pct: Math.round((dentro / ciclo) * 100),
  };
}
