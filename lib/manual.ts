import type { Rarity } from "@prisma/client";
import { db } from "./db";
import { GameError } from "./api";
import { getCharacter } from "./characters";
import { getRod, levelFromXp } from "./fishing";
import { registerSupply } from "./economy";
import { rollLoot, type LootDrop } from "./loot";
import {
  canManualFish,
  foodMultiplier,
  MANUAL_HUNGER_COST,
  vitalsFrom,
} from "./vitals";

/**
 * Pesca manual.
 *
 * Diferente da rede AFK, cada arremesso manual é uma ação consciente:
 *  - 2 tentativas por arremesso (a rede AFK rende 1 por ciclo);
 *  - +10% de chance de raro e +4% de tesouro;
 *  - cooldown curto, que diminui com a vara;
 *  - gasta um pouco de fome.
 */

export const MANUAL_ATTEMPTS = 2;
export const MANUAL_RARO_BONUS = 0.1;
export const MANUAL_TESOURO_BONUS = 0.04;

export function manualCooldownSeconds(segundosPorPesca: number): number {
  return Math.max(3, Math.round(segundosPorPesca / 8));
}

export interface ManualReport {
  drops: LootDrop[];
  tentativas: number;
  conchas: number;
  xp: number;
  levelAnterior: number;
  level: number;
  cooldown: number;
  hunger: number;
  health: number;
  multiplicador: number;
}

export async function manualCatch(userId: string, varaId?: string | null): Promise<ManualReport> {
  const user = await db.user.findUnique({ where: { id: userId }, include: { house: true } });
  if (!user) throw new GameError("Jogador não encontrado.", 404);
  if (user.isBanned) throw new GameError("Conta suspensa.", 403);

  const character = getCharacter(user.characterId);
  const rod = getRod(varaId ?? user.equippedRodId ?? "vara-bambu");

  if (rod.id !== "vara-bambu") {
    const owned = await db.inventory.findUnique({
      where: { userId_itemId: { userId, itemId: rod.id } },
    });
    if (!owned || owned.quantidade < 1) throw new GameError("Você não possui essa vara.", 403);
  }
  const segundosPorPesca = Math.max(5, Math.round(rod.segundosPorPesca / character.modificadores.velocidade));
  const cooldown = manualCooldownSeconds(segundosPorPesca);

  const vitals = vitalsFrom(user);
  if (!canManualFish(vitals)) {
    throw new GameError("Você está exausto. Coma alguma coisa na casinha antes de arremessar.", 422);
  }

  if (user.lastManualAt) {
    const restante = cooldown - Math.floor((Date.now() - user.lastManualAt.getTime()) / 1000);
    if (restante > 0) {
      throw new GameError(`Respira! Próximo arremesso manual em ${restante}s.`, 429);
    }
  }

  const items = await db.item.findMany({ where: { isActive: true } });
  const tentativas = vitals.hunger === 0 ? 1 : MANUAL_ATTEMPTS;
  const result = rollLoot(items, tentativas, {
    characterId: user.characterId,
    bioma: user.house?.bioma,
    raroBonus: MANUAL_RARO_BONUS,
    tesouroBonus: MANUAL_TESOURO_BONUS,
  });

  const multiplicador = foodMultiplier(vitals);
  const valorBase = result.drops.reduce((sum, drop) => sum + drop.precoBase * drop.quantidade, 0);
  const conchas = Math.max(1, Math.round(valorBase * 0.22 * multiplicador));
  const xp = Math.round(tentativas * 2 * character.modificadores.xp * multiplicador);
  const levelAnterior = user.level;
  const level = levelFromXp(user.xp + xp);
  const hunger = Math.max(0, vitals.hunger - MANUAL_HUNGER_COST);
  const agora = new Date();

  await db.$transaction(
    async (tx) => {
      for (const drop of result.drops) {
        await tx.inventory.upsert({
          where: { userId_itemId: { userId, itemId: drop.itemId } },
          update: { quantidade: { increment: drop.quantidade } },
          create: { userId, itemId: drop.itemId, quantidade: drop.quantidade },
        });
        await registerSupply(tx, drop.itemId, drop.quantidade);
      }

      for (const drop of result.drops.filter((d) => d.raridade !== "COMUM").slice(0, 8)) {
        await tx.catchLog.create({
          data: { userId, itemId: drop.itemId, raridade: drop.raridade as Rarity },
        });
      }

      await tx.user.update({
        where: { id: userId },
        data: {
          conchas: { increment: conchas },
          xp: { increment: xp },
          level,
          hunger,
          health: vitals.health,
          vitalsAt: agora,
          lastManualAt: agora,
          lastSeenAt: agora,
        },
      });
    },
    { timeout: 20_000, maxWait: 10_000 },
  );

  return {
    drops: result.drops,
    tentativas,
    conchas,
    xp,
    levelAnterior,
    level,
    cooldown,
    hunger,
    health: vitals.health,
    multiplicador,
  };
}
