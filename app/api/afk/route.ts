import type { Prisma } from "@prisma/client";
import { z } from "zod";
import { db } from "@/lib/db";
import { handleRouteError, jsonOk, parseJson, requireApiUser } from "@/lib/api";
import { runAfkPlan } from "@/lib/afk";
import { AFK_TASKS, DEFAULT_AFK_PLAN, parseAfkPlan } from "@/lib/afkPlan";
import { COOKED_ITEM_ID } from "@/lib/cooking";
import { vitalsFrom } from "@/lib/vitals";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const maxDuration = 60;

const planSchema = z.object({
  ativo: z.boolean(),
  tasks: z.array(z.enum(["pescar", "coletar", "assar", "comer", "vender"])).max(5),
  manterPeixes: z.number().int().min(0).max(999),
  comerAbaixo: z.number().int().min(10).max(90),
  assarLote: z.number().int().min(1).max(12),
});

const schema = z.object({
  plan: planSchema.optional(),
  run: z.boolean().optional(),
  force: z.boolean().optional(),
});

async function state(userId: string) {
  const [user, cru, assado, sessions] = await Promise.all([
    db.user.findUniqueOrThrow({ where: { id: userId } }),
    db.inventory.aggregate({
      where: { userId, quantidade: { gt: 0 }, item: { tipo: "PEIXE" } },
      _sum: { quantidade: true },
    }),
    db.inventory.findUnique({
      where: { userId_itemId: { userId, itemId: COOKED_ITEM_ID } },
      select: { quantidade: true },
    }),
    db.fishingSession.count({ where: { userId, isActive: true } }),
  ]);

  return {
    plan: parseAfkPlan(user.afkPlan),
    report: user.lastAfkReport ?? null,
    vitals: vitalsFrom(user),
    crus: cru._sum.quantidade ?? 0,
    assados: assado?.quantidade ?? 0,
    sessoes: sessions,
    lastRun: user.lastAfkRunAt?.toISOString() ?? null,
    tasks: AFK_TASKS,
    defaults: DEFAULT_AFK_PLAN,
  };
}

export async function GET() {
  try {
    const guard = await requireApiUser();
    if (guard.response) return guard.response;
    return jsonOk(await state(guard.user.id));
  } catch (error) {
    return handleRouteError(error);
  }
}

export async function POST(request: Request) {
  try {
    const guard = await requireApiUser();
    if (guard.response) return guard.response;

    const parsed = await parseJson(request, schema);
    if (parsed.response) return parsed.response;

    if (parsed.data.plan) {
      await db.user.update({
        where: { id: guard.user.id },
        data: { afkPlan: parseAfkPlan(parsed.data.plan) as unknown as Prisma.InputJsonValue },
      });
    }

    let run = null;
    if (parsed.data.run) {
      run = await runAfkPlan(guard.user.id, { force: parsed.data.force === true });
    }

    return jsonOk({ ...(await state(guard.user.id)), run });
  } catch (error) {
    return handleRouteError(error);
  }
}
