import { z } from "zod";
import { handleRouteError, jsonOk, parseJson, requireApiUser } from "@/lib/api";
import { contributeToCauldron } from "@/lib/collective";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const schema = z.object({
  lakeId: z.string().min(1).max(64),
  itemId: z.string().min(1).max(64),
  quantidade: z.number().int().min(1).max(500),
});

export async function POST(request: Request) {
  try {
    const guard = await requireApiUser();
    if (guard.response) return guard.response;

    const parsed = await parseJson(request, schema);
    if (parsed.response) return parsed.response;

    const result = await contributeToCauldron(
      guard.user.id,
      parsed.data.lakeId,
      parsed.data.itemId,
      parsed.data.quantidade,
    );

    return jsonOk({
      ...result,
      mensagem: `Caldeirão alimentado: +${result.contribuicao} de contribuição.`,
    });
  } catch (error) {
    return handleRouteError(error);
  }
}
