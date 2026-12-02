import { db } from "@/lib/db";
import { handleRouteError, jsonOk, requireApiUser } from "@/lib/api";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const guard = await requireApiUser({ admin: true });
    if (guard.response) return guard.response;

    const logs = await db.adminLog.findMany({
      orderBy: { createdAt: "desc" },
      take: 100,
      include: { admin: { select: { nick: true } } },
    });

    return jsonOk({
      logs: logs.map((log) => ({
        id: log.id,
        acao: log.acao,
        detalhes: log.detalhes,
        admin: log.admin.nick,
        quando: log.createdAt.toISOString(),
      })),
    });
  } catch (error) {
    return handleRouteError(error);
  }
}
