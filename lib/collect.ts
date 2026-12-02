import type { Prisma, Rarity } from "@prisma/client";
import { db } from "./db";
import { GameError } from "./api";
import { getCharacter } from "./characters";
import { registerSupply } from "./economy";
import {
  getRod,
  levelFromXp,
  MAX_OFFLINE_SECONDS,
  progressoDaSessao,
  tentativasPorColeta,
  collectiveBonus,
} from "./fishing";
import { rollLoot, type LootBucket, type LootDrop } from "./loot";
import { evaluateAchievements, type UnlockedAchievement } from "./achievements";
import { foodMultiplier, vitalsFrom } from "./vitals";

/** Bônus de isca (temporário, consumido no início da sessão). */
const BAIT_BONUS: Record<string, { raro?: number; tesouro?: number }> = {
  "isca-brilhante": { raro: 0.15 },
  "isca-lendaria": { tesouro: 0.25 },
  "isca-doce": { raro: 0.08 },
};

export interface CollectReport {
  sessionId: string;
  tentativas: number;
  segundosCalculados: number;
  limitadoPor12h: boolean;
  drops: LootDrop[];
  buckets: Record<LootBucket, number>;
  conchas: number;
  xp: number;
  perolas: number;
  levelAnterior: number;
  level: number;
  vigor: number;
  rarest: LootDrop | null;
  bonusColetivo?: string;
  boss?: { nome: string; derrotado: boolean } | null;
  conquistas: UnlockedAchievement[];
  streakDays: number;
}

export async function collectSession(userId: string, sessionId: string): Promise<CollectReport> {
  const session = await db.fishingSession.findFirst({
    where: { id: sessionId, userId, isActive: true },
    include: { lake: true },
  });
  if (!session) throw new GameError("Nenhuma sessão ativa com esse id.", 404);

  const user = await db.user.findUnique({ where: { id: userId }, include: { house: true } });
  if (!user) throw new GameError("Jogador não encontrado.", 404);
  if (user.isBanned) throw new GameError("Conta suspensa.", 403);

  const rod = getRod(session.varaId);
  const character = getCharacter(user.characterId);

  // velocidade do personagem modifica o tempo por tentativa (nunca a sorte)
  const segundosPorPesca = Math.max(5, Math.round(rod.segundosPorPesca / character.modificadores.velocidade));

  const elapsedRaw = Math.floor((Date.now() - session.startedAt.getTime()) / 1000);
  const limitadoPor12h = elapsedRaw > MAX_OFFLINE_SECONDS;
  const segundosCalculados = Math.min(Math.max(0, elapsedRaw), MAX_OFFLINE_SECONDS);
  const tentativas = tentativasPorColeta(segundosCalculados, segundosPorPesca);

  if (tentativas < 1) {
    const falta = progressoDaSessao(session.startedAt, segundosPorPesca).proximoEm;
    throw new GameError(`Ainda não há peixe na rede. Volte em ${falta}s.`, 409);
  }

  const items = await db.item.findMany({ where: { isActive: true } });

  // bônus do lago coletivo calculados no backend
  let bonusColetivo: string | undefined;
  let raroBonus = BAIT_BONUS[session.baitId ?? ""]?.raro ?? 0;
  let tesouroBonus =
    (BAIT_BONUS[session.baitId ?? ""]?.tesouro ?? 0) + (user.house && user.house.levelCasa >= 5 ? 0.05 : 0);
  let doubleReward = false;
  let bossChance = 0;

  if (session.local === "COLETIVO" && session.lakeId) {
    const membros = await db.collectiveMember.count({ where: { lakeId: session.lakeId } });
    const bonus = collectiveBonus(membros);
    raroBonus += bonus.raroBonus;
    doubleReward = bonus.doubleReward;
    bossChance = bonus.bossChance;
    bonusColetivo = bonus.descricao;
  }

  const result = rollLoot(items, tentativas, {
    characterId: user.characterId,
    bioma: session.local === "PROPRIO" ? user.house?.bioma : session.lake?.bioma,
    raroBonus,
    tesouroBonus,
  });

  const multiplicador = doubleReward ? 2 : 1;
  const vitals = vitalsFrom(user);
  const vigor = foodMultiplier(vitals);
  const valorBase = result.drops.reduce((sum, drop) => sum + drop.precoBase * drop.quantidade, 0);
  const xpGanho = Math.round(tentativas * 2 * character.modificadores.xp * (doubleReward ? 1.5 : 1) * vigor);
  const conchasGanhas = Math.max(1, Math.round(valorBase * 0.18 * multiplicador * vigor));

  // Boss do Lago (30+ membros)
  let boss: CollectReport["boss"] = null;
  let perolas = 0;
  if (bossChance > 0 && Math.random() < bossChance) {
    boss = { nome: "Kraken Bebê", derrotado: true };
    perolas = 3;
  }

  // streak diário
  const agora = new Date();
  let streakDays = user.streakDays;
  if (user.lastCollectedAt) {
    const horas = (agora.getTime() - user.lastCollectedAt.getTime()) / 3_600_000;
    streakDays = horas <= 48 ? Math.max(1, user.streakDays + (horas >= 20 ? 1 : 0)) : 1;
  } else {
    streakDays = 1;
  }

  const levelAnterior = user.level;
  const xpFinal = user.xp + xpGanho;
  const levelFinal = levelFromXp(xpFinal);

  const rewardsJson = {
    drops: result.drops,
    buckets: result.buckets,
    tentativas,
    conchas: conchasGanhas,
    xp: xpGanho,
    doubleReward,
    boss,
  } as unknown as Prisma.InputJsonValue;

  await db.$transaction(
    async (tx) => {
      for (const drop of result.drops) {
        await tx.inventory.upsert({
          where: { userId_itemId: { userId, itemId: drop.itemId } },
          update: { quantidade: { increment: drop.quantidade } },
          create: { userId, itemId: drop.itemId, quantidade: drop.quantidade },
        });
        // pescar aumenta a oferta -> preço cai um pouco
        await registerSupply(tx, drop.itemId, drop.quantidade);
      }

      // registro de sorteios raros (ranking Sorte + dashboard admin)
      const raros = result.drops.filter((d) => d.raridade !== "COMUM");
      for (const drop of raros.slice(0, 12)) {
        await tx.catchLog.create({
          data: {
            userId,
            itemId: drop.itemId,
            raridade: drop.raridade as Rarity,
          },
        });
      }

      await tx.user.update({
        where: { id: userId },
        data: {
          conchas: { increment: conchasGanhas },
          perolas: { increment: perolas },
          xp: { increment: xpGanho },
          level: levelFinal,
          streakDays,
          lastCollectedAt: agora,
          lastSeenAt: agora,
        },
      });

      await tx.fishingSession.update({
        where: { id: session.id },
        data: {
          isActive: false,
          collectedAt: agora,
          attempts: tentativas,
          rewards: rewardsJson,
        },
      });
    },
    { timeout: 20_000, maxWait: 10_000 },
  );

  const conquistas = await evaluateAchievements(userId);

  return {
    sessionId: session.id,
    tentativas,
    segundosCalculados,
    limitadoPor12h,
    drops: result.drops,
    buckets: result.buckets,
    conchas: conchasGanhas,
    xp: xpGanho,
    perolas: perolas + conquistas.reduce((sum, c) => sum + c.perolas, 0),
    levelAnterior,
    level: levelFinal,
    vigor,
    rarest: result.rarest,
    bonusColetivo,
    boss,
    conquistas,
    streakDays,
  };
}
