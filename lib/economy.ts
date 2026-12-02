import { db } from "./db";
import type { Prisma } from "@prisma/client";

/**
 * Economia dinâmica — 100% matemática, SEM IA.
 *
 * PrecoNovo = PrecoBase * clamp(Demanda / Oferta, 0.3, 3)
 *
 * Oferta sobe quando jogadores pescam/vendem; demanda sobe quando compram.
 * Recalculado a cada 1h via /api/economy/update (admin) ou de forma
 * preguiçosa quando o preço está velho há mais de 1 hora.
 */

export const MIN_MULTIPLIER = 0.3;
export const MAX_MULTIPLIER = 3;
export const PRICE_TTL_MS = 60 * 60 * 1000;

export function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value));
}

export function priceMultiplier(oferta: number, demanda: number): number {
  const mult = (Math.max(0, demanda) + 1) / (Math.max(0, oferta) + 1);
  return clamp(mult, MIN_MULTIPLIER, MAX_MULTIPLIER);
}

export function dynamicPrice(precoBase: number, oferta: number, demanda: number): number {
  return Math.max(1, Math.round(precoBase * priceMultiplier(oferta, demanda)));
}

/** Preço de venda ao jogador: 100% do preço dinâmico (sem taxa escondida). */
export function sellPrice(precoAtual: number, quantidade = 1): number {
  return precoAtual * quantidade;
}

export interface PriceSnapshot {
  itemId: string;
  precoAtual: number;
  precoBase: number;
  variacao: number;
}

/** Recalcula todos os preços no banco (1 query de leitura + updates em transação). */
export async function updateMarketPrices(): Promise<{ updated: number; paused: boolean }> {
  const state = await db.economyState.upsert({
    where: { id: "global" },
    update: {},
    create: { id: "global" },
  });
  if (state.isPaused) return { updated: 0, paused: true };

  const prices = await db.marketPrice.findMany({ include: { item: true } });
  if (prices.length === 0) {
    await db.economyState.update({ where: { id: "global" }, data: { lastUpdate: new Date() } });
    return { updated: 0, paused: false };
  }

  await db.$transaction(
    prices.map((price) =>
      db.marketPrice.update({
        where: { itemId: price.itemId },
        data: { precoAtual: dynamicPrice(price.item.precoBase, price.oferta24h, price.demanda24h) },
      }),
    ),
  );

  await db.economyState.update({ where: { id: "global" }, data: { lastUpdate: new Date() } });
  return { updated: prices.length, paused: false };
}

/** Atualiza preços apenas se estiverem velhos (chamado na loja e no mercado). */
export async function maybeRefreshPrices(): Promise<void> {
  try {
    const state = await db.economyState.findUnique({ where: { id: "global" } });
    if (!state) {
      await db.economyState.create({ data: { id: "global" } });
      return;
    }
    if (state.isPaused) return;
    if (Date.now() - state.lastUpdate.getTime() < PRICE_TTL_MS) return;
    await updateMarketPrices();
  } catch {
    // economia nunca deve derrubar a página
  }
}

/** Registra oferta (pesca/venda) — empurra o preço para baixo. */
export async function registerSupply(
  tx: Prisma.TransactionClient | typeof db,
  itemId: string,
  quantidade: number,
): Promise<void> {
  await tx.marketPrice.upsert({
    where: { itemId },
    update: { oferta24h: { increment: quantidade } },
    create: { itemId, precoAtual: 0, oferta24h: quantidade, demanda24h: 0 },
  });
}

/** Registra demanda (compra na loja) — empurra o preço para cima. */
export async function registerDemand(
  tx: Prisma.TransactionClient | typeof db,
  itemId: string,
  quantidade: number,
): Promise<void> {
  await tx.marketPrice.upsert({
    where: { itemId },
    update: { demanda24h: { increment: quantidade } },
    create: { itemId, precoAtual: 0, oferta24h: 0, demanda24h: quantidade },
  });
}

/** Decaimento diário: oferta e demanda convergem para 20 (preço ~= base). */
export async function decayMarket(): Promise<void> {
  const prices = await db.marketPrice.findMany();
  await db.$transaction(
    prices.map((p) =>
      db.marketPrice.update({
        where: { itemId: p.itemId },
        data: {
          oferta24h: Math.max(1, Math.round(p.oferta24h * 0.7)),
          demanda24h: Math.max(1, Math.round(p.demanda24h * 0.7)),
        },
      }),
    ),
  );
  await updateMarketPrices();
}
