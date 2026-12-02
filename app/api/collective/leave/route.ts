import { z } from "zod";
import { handleRouteError, jsonOk, parseJson, requireApiUser } from "@/lib/api";
import { leaveLake } from "@/lib/collective";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const schema = z.object({ lakeId: z.string().min(1).max(64) });

export async function POST(request: Request) {
  try {
    const guard = await requireApiUser();
    if (guard.response) return guard.response;

    const parsed = await parseJson(request, schema);
    if (parsed.response) return parsed.response;

    await leaveLake(guard.user.id, parsed.data.lakeId);
    return jsonOk({ mensagem: "Você saiu do lago coletivo." });
  } catch (error) {
    return handleRouteError(error);
  }
}
