import { handleRouteError, jsonOk } from "@/lib/api";
import { getRankings } from "@/lib/ranking";

export const dynamic = "force-dynamic";

/**
 * Ranking PÚBLICO — única API de leitura liberada sem login (junto da landing).
 * Retorna apenas dados públicos: nick, avatar, personagem, skin e valor.
 */
export async function GET(request: Request) {
  try {
    const url = new URL(request.url);
    const tipo = url.searchParams.get("tipo") ?? "riqueza";
    const limitRaw = Number(url.searchParams.get("limit") ?? 100);
    const limit = Math.min(100, Math.max(1, Number.isFinite(limitRaw) ? Math.floor(limitRaw) : 100));

    const snapshot = await getRankings(limit);
    const mapa = {
      riqueza: snapshot.riqueza,
      colecionador: snapshot.colecionador,
      sorte: snapshot.sorte,
    } as const;

    const ranking = mapa[(tipo as keyof typeof mapa) in mapa ? (tipo as keyof typeof mapa) : "riqueza"];

    return jsonOk({
      tipo,
      updatedAt: snapshot.updatedAt,
      ranking: ranking.slice(0, limit),
    });
  } catch (error) {
    return handleRouteError(error);
  }
}
