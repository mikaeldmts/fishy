import { z } from "zod";
import { handleRouteError, jsonOk, parseJson, requireApiUser } from "@/lib/api";
import { manualCatch } from "@/lib/manual";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const schema = z.object({
  varaId: z.string().min(1).max(64).optional(),
});

export async function POST(request: Request) {
  try {
    const guard = await requireApiUser();
    if (guard.response) return guard.response;

    const parsed = await parseJson(request, schema);
    if (parsed.response) return parsed.response;

    const report = await manualCatch(guard.user.id, parsed.data.varaId);
    return jsonOk(report);
  } catch (error) {
    return handleRouteError(error);
  }
}
