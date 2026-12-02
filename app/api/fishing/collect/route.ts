import { z } from "zod";
import { db } from "@/lib/db";
import { GameError, handleRouteError, jsonOk, parseJson, requireApiUser } from "@/lib/api";
import { collectSession, type CollectReport } from "@/lib/collect";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const maxDuration = 60;

const schema = z.object({
  sessionId: z.string().min(1).max(64).optional(),
  all: z.boolean().optional(),
});

export async function POST(request: Request) {
  try {
    const guard = await requireApiUser();
    if (guard.response) return guard.response;
    const user = guard.user;

    const parsed = await parseJson(request, schema);
    if (parsed.response) return parsed.response;
    const { sessionId, all } = parsed.data;

    if (!sessionId && !all) throw new GameError("Informe a sessão ou peça para coletar todas.", 422);

    const sessions = sessionId
      ? await db.fishingSession.findMany({ where: { id: sessionId, userId: user.id, isActive: true } })
      : await db.fishingSession.findMany({
          where: { userId: user.id, isActive: true },
          orderBy: { startedAt: "asc" },
        });

    if (sessions.length === 0) throw new GameError("Nenhuma sessão ativa para coletar.", 404);

    const reports: CollectReport[] = [];
    const errors: string[] = [];

    for (const session of sessions) {
      try {
        reports.push(await collectSession(user.id, session.id));
      } catch (error) {
        if (error instanceof GameError) errors.push(error.message);
        else throw error;
      }
    }

    if (reports.length === 0) {
      throw new GameError(errors[0] ?? "Nada para coletar ainda.", 409);
    }

    const totals = reports.reduce(
      (acc, r) => ({
        tentativas: acc.tentativas + r.tentativas,
        conchas: acc.conchas + r.conchas,
        xp: acc.xp + r.xp,
        perolas: acc.perolas + r.perolas,
      }),
      { tentativas: 0, conchas: 0, xp: 0, perolas: 0 },
    );

    return jsonOk({ reports, totals, errors });
  } catch (error) {
    return handleRouteError(error);
  }
}
