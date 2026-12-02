import { z } from "zod";
import { handleRouteError, jsonOk, logAdmin, parseJson, requireApiUser } from "@/lib/api";
import { updateMarketPrices } from "@/lib/economy";
import { refreshRankings } from "@/lib/ranking";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const maxDuration = 60;

const schema = z.object({
  action: z.enum(["all", "prices", "rankings"]).default("all"),
});

/**
 * Atualização de economia/ranking (1h).
 * Protegida: exige ADMIN. Também é executada de forma preguiçosa pela loja.
 */
export async function POST(request: Request) {
  try {
    const guard = await requireApiUser({ admin: true });
    if (guard.response) return guard.response;

    const parsed = await parseJson(request, schema);
    if (parsed.response) return parsed.response;
    const { action } = parsed.data;

    let prices: { updated: number; paused: boolean } | null = null;
    let ranking: { updatedAt: string; fonte: string } | null = null;

    if (action === "all" || action === "prices") prices = await updateMarketPrices();
    if (action === "all" || action === "rankings") {
      const snapshot = await refreshRankings();
      ranking = { updatedAt: snapshot.updatedAt, fonte: snapshot.fonte };
    }

    await logAdmin(guard.user.id, "economy.update", { action });

    return jsonOk({
      prices,
      ranking,
      mensagem: "Economia e ranking atualizados.",
    });
  } catch (error) {
    return handleRouteError(error);
  }
}
