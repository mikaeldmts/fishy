import { z } from "zod";
import { handleRouteError, jsonOk, parseJson, requireApiUser } from "@/lib/api";
import { joinLake } from "@/lib/collective";
import { evaluateAchievements } from "@/lib/achievements";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const schema = z.object({ lakeId: z.string().min(1).max(64).optional() });

export async function POST(request: Request) {
  try {
    const guard = await requireApiUser();
    if (guard.response) return guard.response;

    const parsed = await parseJson(request, schema);
    if (parsed.response) return parsed.response;

    const result = await joinLake(guard.user.id, parsed.data.lakeId);
    const conquistas = await evaluateAchievements(guard.user.id);

    return jsonOk({
      ...result,
      conquistas,
      mensagem: result.already
        ? "Você já está neste lago."
        : `Você pegou o ponto ${result.spot} na beira do lago.`,
    });
  } catch (error) {
    return handleRouteError(error);
  }
}
