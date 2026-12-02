import type { Item, Rarity } from "@prisma/client";
import { getCharacter, type CharacterId } from "./characters";

/**
 * Tabela de loot.
 *
 * Base (sem modificadores):
 *   70% Comum
 *   20% Raro
 *    8% Tesouro (estilo Minecraft: Tridente Antigo, Baú Afundado, ...)
 *    2% Lendário/Mítico
 *
 * Personagens alteram os PESOS dos buckets, nunca a raridade de um item.
 * O cálculo sempre roda no backend (lib/fishing.ts -> route handlers).
 */

export type LootBucket = "COMUM" | "RARO" | "TESOURO" | "LENDARIO";

export const BASE_BUCKET_WEIGHTS: Record<LootBucket, number> = {
  COMUM: 70,
  RARO: 20,
  TESOURO: 8,
  LENDARIO: 2,
};

export const BUCKET_LABEL: Record<LootBucket, string> = {
  COMUM: "Comum",
  RARO: "Raro",
  TESOURO: "Tesouro",
  LENDARIO: "Lendário/Mítico",
};

export const RARITY_WEIGHT: Record<Rarity, number> = {
  COMUM: 0,
  RARO: 1,
  EPICO: 2,
  LENDARIO: 3,
  MITICO: 4,
};

export const RARITY_LABEL: Record<Rarity, string> = {
  COMUM: "Comum",
  RARO: "Raro",
  EPICO: "Épico",
  LENDARIO: "Lendário",
  MITICO: "Mítico",
};

export const RARITY_COLOR: Record<Rarity, string> = {
  COMUM: "text-stone-500 border-stone-400 bg-stone-100",
  RARO: "text-water-700 border-water-400 bg-water-100",
  EPICO: "text-rune-600 border-rune-400 bg-rune-300/30",
  LENDARIO: "text-gold-600 border-gold-400 bg-gold-300/40",
  MITICO: "text-coral-600 border-coral-400 bg-coral-400/25",
};

export type Rng = () => number;

export const defaultRng: Rng = () => Math.random();

export function weightsForCharacter(characterId?: string | null): Record<LootBucket, number> {
  const mods = getCharacter(characterId as CharacterId).modificadores;
  return {
    COMUM: BASE_BUCKET_WEIGHTS.COMUM * mods.comum,
    RARO: BASE_BUCKET_WEIGHTS.RARO * mods.raro,
    TESOURO: BASE_BUCKET_WEIGHTS.TESOURO * mods.tesouro,
    LENDARIO: BASE_BUCKET_WEIGHTS.LENDARIO * mods.lendario,
  };
}

export function totalBucketWeight(weights: Record<LootBucket, number>): number {
  return Object.values(weights).reduce((sum, w) => sum + w, 0);
}

/** Sorteia o bucket (raridade macro) de uma tentativa de pesca. */
export function rollBucket(
  characterId?: string | null,
  rng: Rng = defaultRng,
  bonuses: { raro?: number; tesouro?: number } = {},
): LootBucket {
  const weights = weightsForCharacter(characterId);
  if (bonuses.raro) weights.RARO *= 1 + bonuses.raro;
  if (bonuses.tesouro) weights.TESOURO *= 1 + bonuses.tesouro;
  const total = totalBucketWeight(weights);
  let roll = rng() * total;
  for (const bucket of Object.keys(weights) as LootBucket[]) {
    roll -= weights[bucket];
    if (roll <= 0) return bucket;
  }
  return "COMUM";
}

interface PoolItem {
  id: string;
  raridade: Rarity;
  tipo: string;
  bioma: string;
  precoBase: number;
}

/**
 * Filtra os itens elegíveis para um bucket, considerando bioma.
 * Itens do bioma do jogador pesam 2x (aparecem com mais frequência),
 * itens universais ("TODOS") sempre participam.
 */
export function poolForBucket<T extends PoolItem>(
  items: T[],
  bucket: LootBucket,
  bioma?: string | null,
): T[] {
  const active = items.filter((i) => i.tipo !== "VARA" && i.tipo !== "ISCA" && i.tipo !== "SKIN" && i.tipo !== "DECORACAO");

  let pool: T[];
  switch (bucket) {
    case "TESOURO":
      pool = active.filter((i) => i.tipo === "TESOURO");
      break;
    case "LENDARIO":
      pool = active.filter((i) => i.raridade === "LENDARIO" || i.raridade === "MITICO");
      break;
    case "RARO":
      pool = active.filter(
        (i) => i.raridade === "RARO" && (i.tipo === "PEIXE" || i.tipo === "MATERIAL"),
      );
      break;
    default:
      pool = active.filter(
        (i) => i.raridade === "COMUM" && (i.tipo === "PEIXE" || i.tipo === "MATERIAL"),
      );
  }

  if (pool.length === 0) {
    pool = active.filter((i) => i.raridade === "COMUM");
  }
  if (pool.length === 0) pool = active;

  const biomePool = pool.filter((i) => i.bioma === "TODOS" || !bioma || i.bioma === bioma);
  return biomePool.length > 0 ? biomePool : pool;
}

/** Sorteia um item do pool do bucket (peso 2x para o bioma do jogador). */
export function pickFromBucket<T extends PoolItem>(
  items: T[],
  bucket: LootBucket,
  bioma?: string | null,
  rng: Rng = defaultRng,
): T | null {
  const pool = poolForBucket(items, bucket, bioma);
  if (pool.length === 0) return null;
  const weights = pool.map((item) => (item.bioma === bioma ? 2 : 1));
  const total = weights.reduce((a, b) => a + b, 0);
  let roll = rng() * total;
  for (let i = 0; i < pool.length; i++) {
    roll -= weights[i];
    if (roll <= 0) return pool[i];
  }
  return pool[pool.length - 1];
}

export interface LootDrop {
  itemId: string;
  nome: string;
  raridade: Rarity;
  tipo: string;
  quantidade: number;
  precoBase: number;
}

export interface LootResult {
  drops: LootDrop[];
  buckets: Record<LootBucket, number>;
  rarest: LootDrop | null;
}

/**
 * Rola uma sessão inteira de pesca: uma rolagem por tentativa offline.
 * Retorna drops agregados + resumo dos buckets (para o relatório do Coletar).
 */
export function rollLoot(
  items: Item[],
  attempts: number,
  opts: {
    characterId?: string | null;
    bioma?: string | null;
    raroBonus?: number;
    tesouroBonus?: number;
    rng?: Rng;
  } = {},
): LootResult {
  const rng = opts.rng ?? defaultRng;
  const buckets: Record<LootBucket, number> = { COMUM: 0, RARO: 0, TESOURO: 0, LENDARIO: 0 };
  const map = new Map<string, LootDrop>();

  for (let i = 0; i < attempts; i++) {
    const bucket = rollBucket(opts.characterId, rng, {
      raro: opts.raroBonus,
      tesouro: opts.tesouroBonus,
    });
    buckets[bucket] += 1;
    const item = pickFromBucket(items, bucket, opts.bioma, rng);
    if (!item) continue;
    const existing = map.get(item.id);
    if (existing) existing.quantidade += 1;
    else {
      map.set(item.id, {
        itemId: item.id,
        nome: (item as Item).nome,
        raridade: item.raridade,
        tipo: item.tipo,
        quantidade: 1,
        precoBase: item.precoBase,
      });
    }
  }

  const drops = [...map.values()].sort(
    (a, b) => RARITY_WEIGHT[b.raridade] - RARITY_WEIGHT[a.raridade] || b.quantidade - a.quantidade,
  );

  const rarest =
    drops.length > 0
      ? drops.reduce((best, drop) =>
          RARITY_WEIGHT[drop.raridade] > RARITY_WEIGHT[best.raridade] ? drop : best,
        )
      : null;

  return { drops, buckets, rarest };
}
