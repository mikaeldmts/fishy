import { handleRouteError, jsonOk, requireApiUser } from "@/lib/api";
import { adminStats } from "@/lib/admin";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const guard = await requireApiUser({ admin: true });
    if (guard.response) return guard.response;

    const stats = await adminStats();
    return jsonOk({ stats });
  } catch (error) {
    return handleRouteError(error);
  }
}
