import type { Prisma } from "@prisma/client";
import { db } from "./db";
import { GameError } from "./api";
import { collectSession } from "./collect";
import { cookFish, eatFood } from "./cooking";
import { dynamicPrice, registerSupply } from "./economy";
import { rodSlots } from "./fishing";
import { clamp, vitalsFrom } from "./vitals";
import { parseAfkPlan, type AfkPlan, type AfkTaskId } from "./afkPlan";

export { AFK_TASKS, DEFAULT_AFK_PLAN, parseAfkPlan } from "./afkPlan";
export type { AfkPlan, AfkTaskId } from "./afkPlan";

/**
 * Plano AFK.
 *
 * O jogador escolhe o que o personagem faz enquanto ele está fora. Quando
 * volta (ou clica em "rodar agora"), o servidor simula até 6 ciclos do plano,
 * respeitando o tempo offline (máximo 12h). Tudo é decidido no backend.
 */



export interface AfkReport {
  at: string;
  minutos: number;
  ciclos: number;
  pescou: number;
  coletou: number;
  peixes: number;
  assou: number;
  comeu: number;
  vendidos: number;
  conchas: number;
  xp: number;
  hunger: number;
  health: number;
  resumo: string[];
}

const AFK_MAX_STEPS = 6;
const AFK_MIN_MINUTES = 12;
const AFK_CYCLE_MINUTES = 20;

async function ensureSession(userId: string, levelCasa: number, equippedRodId: string | null) {
  const slots = rodSlots(levelCasa);
  const active = await db.fishingSession.findMany({
    where: { userId, isActive: true },
    select: { varaId: true, local: true },
  });
  const varaId = equippedRodId ?? "vara-bambu";
  if (active.length >= slots) return 0;
  if (active.some((session) => session.varaId === varaId && session.local === "PROPRIO")) return 0;

  await db.fishingSession.create({
    data: { userId, local: "PROPRIO", varaId, startedAt: new Date() },
  });
  return 1;
}

async function sellExcessFish(userId: string, keep: number) {
  const inventory = await db.inventory.findMany({
    where: { userId, quantidade: { gt: 0 }, item: { tipo: "PEIXE" } },
    include: { item: { include: { marketPrice: true } } },
    orderBy: { item: { precoBase: "asc" } },
  });

  const total = inventory.reduce((sum, entry) => sum + entry.quantidade, 0);
  let excedente = total - keep;
  if (excedente <= 0) return { quantidade: 0, conchas: 0 };

  let conchas = 0;
  const vendas: { itemId: string; quantidade: number }[] = [];

  for (const entry of inventory) {
    if (excedente <= 0) break;
    const usar = Math.min(entry.quantidade, excedente);
    if (usar <= 0) continue;
    const preco = entry.item.marketPrice
      ? dynamicPrice(entry.item.precoBase, entry.item.marketPrice.oferta24h, entry.item.marketPrice.demanda24h)
      : entry.item.precoBase;
    conchas += preco * usar;
    excedente -= usar;
    vendas.push({ itemId: entry.itemId, quantidade: usar });
  }
  if (vendas.length === 0) return { quantidade: 0, conchas: 0 };

  await db.$transaction(async (tx) => {
    for (const venda of vendas) {
      const inv = await tx.inventory.findUnique({
        where: { userId_itemId: { userId, itemId: venda.itemId } },
        select: { quantidade: true },
      });
      if (!inv) continue;
      if (inv.quantidade <= venda.quantidade) {
        await tx.inventory.delete({ where: { userId_itemId: { userId, itemId: venda.itemId } } });
      } else {
        await tx.inventory.update({
          where: { userId_itemId: { userId, itemId: venda.itemId } },
          data: { quantidade: { decrement: venda.quantidade } },
        });
      }
      await registerSupply(tx, venda.itemId, venda.quantidade);
    }
    await tx.user.update({ where: { id: userId }, data: { conchas: { increment: conchas } } });
  });

  return {
    quantidade: vendas.reduce((sum, venda) => sum + venda.quantidade, 0),
    conchas,
  };
}

export interface AfkRunResult {
  skipped: boolean;
  motivo?: string;
  plan: AfkPlan;
  report: AfkReport | null;
}

export async function runAfkPlan(
  userId: string,
  options: { force?: boolean } = {},
): Promise<AfkRunResult> {
  const user = await db.user.findUnique({ where: { id: userId }, include: { house: true } });
  if (!user) throw new GameError("Jogador não encontrado.", 404);

  const plan = parseAfkPlan(user.afkPlan);
  if (!plan.ativo) {
    return { skipped: true, motivo: "O plano AFK está desligado.", plan, report: null };
  }

  const now = Date.now();
  const desde = user.lastAfkRunAt?.getTime() ?? user.lastSeenAt.getTime();
  const minutos = Math.max(0, Math.floor((now - desde) / 60_000));
  if (!options.force && minutos < AFK_MIN_MINUTES) {
    return { skipped: true, motivo: "Volte em alguns minutos: o personagem ainda está no ciclo.", plan, report: null };
  }

  const ciclos = options.force ? 1 : clamp(Math.floor(minutos / AFK_CYCLE_MINUTES), 1, AFK_MAX_STEPS);
  const vitals = vitalsFrom(user);
  let hunger = vitals.hunger;
  let health = vitals.health;
  let pescou = 0;
  let coletou = 0;
  let peixes = 0;
  let assou = 0;
  let comeu = 0;
  let vendidos = 0;
  let conchas = 0;
  let xp = 0;
  const resumo: string[] = [];

  for (let ciclo = 0; ciclo < ciclos; ciclo++) {
    if (plan.tasks.includes("pescar")) {
      pescou += await ensureSession(userId, user.house?.levelCasa ?? 1, user.equippedRodId);
    }

    if (plan.tasks.includes("coletar")) {
      const sessions = await db.fishingSession.findMany({
        where: { userId, isActive: true },
        orderBy: { startedAt: "asc" },
        select: { id: true, varaId: true, startedAt: true },
      });
      let coletadasNoCiclo = 0;
      for (const session of sessions) {
        if (coletadasNoCiclo >= 2) break;
        try {
          const report = await collectSession(userId, session.id);
          coletou += 1;
          peixes += report.drops.reduce((sum, drop) => sum + drop.quantidade, 0);
          conchas += report.conchas;
          xp += report.xp;
          coletadasNoCiclo += 1;
        } catch (error) {
          if (!(error instanceof GameError)) throw error;
        }
      }
    }

    if (plan.tasks.includes("assar")) {
      try {
        const cooked = await cookFish(userId, plan.assarLote);
        assou += cooked.cozidos;
      } catch (error) {
        if (!(error instanceof GameError)) throw error;
      }
    }

    if (plan.tasks.includes("comer") && hunger < plan.comerAbaixo) {
      try {
        const eaten = await eatFood(userId);
        hunger = eaten.hunger;
        health = eaten.health;
        comeu += 1;
      } catch (error) {
        if (!(error instanceof GameError)) throw error;
      }
    }

    if (plan.tasks.includes("vender")) {
      const sold = await sellExcessFish(userId, plan.manterPeixes);
      vendidos += sold.quantidade;
      conchas += sold.conchas;
    }
  }

  resumo.push(
    options.force
      ? "Você pediu um ciclo agora: o personagem fez uma rodada completa."
      : `${ciclos} ${ciclos === 1 ? "ciclo" : "ciclos"} simulados em ${Math.min(minutos, 720)} min fora.`,
  );
  if (pescou) resumo.push(`${pescou} vara(s) arremessada(s) para a próxima temporada offline.`);
  if (coletou) resumo.push(`${coletou} rede(s) recolhida(s) · ${peixes} peixe(s) na mochila.`);
  if (assou) resumo.push(`${assou} peixe(s) assado(s) na fornalha.`);
  if (comeu) resumo.push(`Comeu ${comeu}x e manteve a vida em ${health}.`);
  if (vendidos) resumo.push(`Vendeu ${vendidos} peixe(s) por ${conchas} conchas.`);

  const report: AfkReport = {
    at: new Date().toISOString(),
    minutos: Math.min(minutos, 720),
    ciclos,
    pescou,
    coletou,
    peixes,
    assou,
    comeu,
    vendidos,
    conchas,
    xp,
    hunger,
    health,
    resumo,
  };

  await db.user.update({
    where: { id: userId },
    data: {
      lastAfkRunAt: new Date(),
      lastAfkReport: report as unknown as Prisma.InputJsonValue,
      hunger,
      health,
      vitalsAt: new Date(),
    },
  });

  return { skipped: false, plan, report };
}
