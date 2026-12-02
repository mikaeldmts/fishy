import type { User } from "@prisma/client";

/**
 * Fome e vida.
 *
 * A fome cai devagar (100 -> 0 em ~40h). Com fome zerada a vida começa a cair;
 * com fome alta a vida se regenera. Nada disso trava o jogo: só reduz um pouco
 * as recompensas e a pesca manual exige um mínimo de vida.
 */

export const MAX_VITAL = 100;
export const HUNGER_PER_HOUR = 2.5;
export const STARVE_HEALTH_PER_HOUR = 5;
export const REGEN_HEALTH_PER_HOUR = 1.5;
export const MANUAL_HUNGER_COST = 2;

export function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value));
}

export interface Vitals {
  hunger: number;
  health: number;
  starving: boolean;
  hungry: boolean;
  hoursAway: number;
}

type VitalsSource = Pick<User, "hunger" | "health" | "vitalsAt">;

/** Aplica o decaimento do tempo desde a última atualização, sem escrever no banco. */
export function vitalsFrom(user: VitalsSource, now = Date.now()): Vitals {
  const hoursAway = Math.max(0, (now - user.vitalsAt.getTime()) / 3_600_000);
  const hunger = clamp(Math.round(user.hunger - hoursAway * HUNGER_PER_HOUR), 0, MAX_VITAL);
  const hoursToZero = user.hunger / HUNGER_PER_HOUR;

  let health = user.health;
  if (hoursAway > hoursToZero) {
    health -= (hoursAway - hoursToZero) * STARVE_HEALTH_PER_HOUR;
  } else if (hunger >= 60) {
    health += hoursAway * REGEN_HEALTH_PER_HOUR;
  }

  return {
    hunger,
    health: clamp(Math.round(health), 0, MAX_VITAL),
    starving: hunger === 0,
    hungry: hunger < 25,
    hoursAway,
  };
}

/** Multiplicador de recompensa por fome/saúde. Nunca zera o ganho. */
export function foodMultiplier(vitals: Pick<Vitals, "hunger" | "health">): number {
  const hungerFactor = vitals.hunger >= 50 ? 1 : vitals.hunger >= 25 ? 0.9 : vitals.hunger > 0 ? 0.8 : 0.65;
  const healthFactor = vitals.health >= 50 ? 1 : vitals.health >= 20 ? 0.92 : 0.8;
  return Math.round(hungerFactor * healthFactor * 100) / 100;
}

export function canManualFish(vitals: Pick<Vitals, "health">): boolean {
  return vitals.health > 0;
}

export async function saveVitals(
  userId: string,
  vitals: Pick<Vitals, "hunger" | "health">,
  extra: Record<string, unknown> = {},
): Promise<void> {
  const { db } = await import("./db");
  await db.user.update({
    where: { id: userId },
    data: {
      hunger: clamp(Math.round(vitals.hunger), 0, MAX_VITAL),
      health: clamp(Math.round(vitals.health), 0, MAX_VITAL),
      vitalsAt: new Date(),
      ...extra,
    },
  });
}

export function hungerLabel(hunger: number): string {
  if (hunger >= 80) return "satisfeito";
  if (hunger >= 55) return "tranquilo";
  if (hunger >= 30) return "com fome";
  if (hunger > 0) return "faminto";
  return "morrendo de fome";
}

export function healthLabel(health: number): string {
  if (health >= 80) return "forte";
  if (health >= 55) return "bem";
  if (health >= 30) return "cansado";
  if (health > 0) return "fraco";
  return "exausto";
}
