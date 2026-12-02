import type { Prisma } from "@prisma/client";
import { db } from "./db";
import { GameError } from "./api";
import { clamp, MAX_VITAL, vitalsFrom } from "./vitals";

/**
 * Fornalha da casinha.
 *
 * Receita: 2 peixes crus (de qualquer tipo) -> 1 Peixe Assado.
 * O peixe assado é o alimento principal: recupera fome e um pouco de vida.
 */

export const COOKED_ITEM_ID = "peixe-assado";
export const FISH_PER_COOKED = 2;
export const COOK_BATCH_MAX = 12;
export const COOKED_HUNGER = 26;
export const COOKED_HEALTH = 6;
export const RAW_HUNGER = 12;

export interface CookResult {
  cozidos: number;
  consumidos: { itemId: string; nome: string; quantidade: number }[];
  crusRestantes: number;
  assados: number;
}

export async function cookFish(userId: string, quantity = 6): Promise<CookResult> {
  const alvo = clamp(Math.floor(quantity), 1, COOK_BATCH_MAX);

  // garante o item no catálogo mesmo em bancos que ainda não rodaram o seed novo
  await db.item.upsert({
    where: { id: COOKED_ITEM_ID },
    update: {},
    create: {
      id: COOKED_ITEM_ID,
      nome: "Peixe Assado",
      descricao: "Dourado na fornalha da casinha. Recupera fome e um pouco de vida.",
      raridade: "COMUM",
      tipo: "COMIDA",
      precoBase: 45,
      bioma: "TODOS",
      spriteUrl: "/sprites/fish.svg",
    },
  });

  const inventory = await db.inventory.findMany({
    where: { userId, quantidade: { gt: 0 }, item: { tipo: "PEIXE" } },
    include: { item: true },
    orderBy: { item: { precoBase: "asc" } },
  });

  const crus = inventory.reduce((sum, entry) => sum + entry.quantidade, 0);
  if (crus < FISH_PER_COOKED) {
    throw new GameError("Você precisa de pelo menos 2 peixes crus para acender a fornalha.", 422);
  }

  const cozidos = Math.min(alvo, Math.floor(crus / FISH_PER_COOKED));
  let restante = cozidos * FISH_PER_COOKED;
  const consumidos: CookResult["consumidos"] = [];

  await db.$transaction(async (tx) => {
    for (const entry of inventory) {
      if (restante <= 0) break;
      const usar = Math.min(entry.quantidade, restante);
      if (usar <= 0) continue;
      restante -= usar;
      consumidos.push({ itemId: entry.itemId, nome: entry.item.nome, quantidade: usar });
      if (usar >= entry.quantidade) {
        await tx.inventory.delete({ where: { userId_itemId: { userId, itemId: entry.itemId } } });
      } else {
        await tx.inventory.update({
          where: { userId_itemId: { userId, itemId: entry.itemId } },
          data: { quantidade: { decrement: usar } },
        });
      }
    }

    await tx.inventory.upsert({
      where: { userId_itemId: { userId, itemId: COOKED_ITEM_ID } },
      update: { quantidade: { increment: cozidos } },
      create: { userId, itemId: COOKED_ITEM_ID, quantidade: cozidos },
    });
  });

  const depois = await db.inventory.findMany({
    where: { userId, itemId: { in: [COOKED_ITEM_ID] } },
    select: { quantidade: true },
  });

  return {
    cozidos,
    consumidos,
    crusRestantes: crus - cozidos * FISH_PER_COOKED,
    assados: depois.reduce((sum, entry) => sum + entry.quantidade, 0),
  };
}

export interface EatResult {
  tipo: "assado" | "cru";
  nome: string;
  ganhoFome: number;
  ganhoVida: number;
  hunger: number;
  health: number;
  restantes: number;
}

export async function eatFood(userId: string): Promise<EatResult> {
  const user = await db.user.findUnique({ where: { id: userId } });
  if (!user) throw new GameError("Jogador não encontrado.", 404);

  const vitals = vitalsFrom(user);
  const assado = await db.inventory.findUnique({
    where: { userId_itemId: { userId, itemId: COOKED_ITEM_ID } },
    include: { item: true },
  });

  if (assado && assado.quantidade > 0) {
    const hunger = clamp(vitals.hunger + COOKED_HUNGER, 0, MAX_VITAL);
    const health = clamp(vitals.health + COOKED_HEALTH, 0, MAX_VITAL);

    await db.$transaction(async (tx) => {
      if (assado.quantidade <= 1) {
        await tx.inventory.delete({ where: { userId_itemId: { userId, itemId: COOKED_ITEM_ID } } });
      } else {
        await tx.inventory.update({
          where: { userId_itemId: { userId, itemId: COOKED_ITEM_ID } },
          data: { quantidade: { decrement: 1 } },
        });
      }
      await tx.user.update({
        where: { id: userId },
        data: { hunger, health, vitalsAt: new Date() },
      });
    });

    return {
      tipo: "assado",
      nome: assado.item.nome,
      ganhoFome: COOKED_HUNGER,
      ganhoVida: COOKED_HEALTH,
      hunger,
      health,
      restantes: Math.max(0, assado.quantidade - 1),
    };
  }

  // Sem assado: come um peixe cru. Desce, mas não é a mesma festa.
  const cru = await db.inventory.findFirst({
    where: { userId, quantidade: { gt: 0 }, item: { tipo: "PEIXE" } },
    include: { item: true },
    orderBy: { item: { precoBase: "asc" } },
  });
  if (!cru) {
    throw new GameError("Não há nada para comer. Pesque ou asse um peixe primeiro.", 422);
  }

  const hunger = clamp(vitals.hunger + RAW_HUNGER, 0, MAX_VITAL);
  const health = clamp(vitals.health - 2, 0, MAX_VITAL);

  await db.$transaction(async (tx) => {
    if (cru.quantidade <= 1) {
      await tx.inventory.delete({ where: { userId_itemId: { userId, itemId: cru.itemId } } });
    } else {
      await tx.inventory.update({
        where: { userId_itemId: { userId, itemId: cru.itemId } },
        data: { quantidade: { decrement: 1 } },
      });
    }
    await tx.user.update({
      where: { id: userId },
      data: { hunger, health, vitalsAt: new Date() },
    });
  });

  return {
    tipo: "cru",
    nome: cru.item.nome,
    ganhoFome: RAW_HUNGER,
    ganhoVida: -2,
    hunger,
    health,
    restantes: Math.max(0, cru.quantidade - 1),
  };
}

export type CookedInventory = Prisma.InventoryGetPayload<{
  include: { item: { include: { marketPrice: true } } };
}>;
