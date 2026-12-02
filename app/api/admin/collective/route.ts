import { z } from "zod";
import { db } from "@/lib/db";
import {
  GameError,
  handleRouteError,
  jsonOk,
  logAdmin,
  parseJson,
  requireApiUser,
} from "@/lib/api";
import { closeLake, createLake, forceEvent } from "@/lib/collective";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const maxDuration = 60;

const schema = z.discriminatedUnion("action", [
  z.object({
    action: z.literal("create"),
    nome: z.string().min(3).max(60),
    bioma: z.string().min(2).max(20),
    horas: z.number().int().min(1).max(168).optional(),
    buffAtual: z.string().max(160).nullable().optional(),
  }),
  z.object({ action: z.literal("open"), lakeId: z.string().min(1) }),
  z.object({ action: z.literal("close"), lakeId: z.string().min(1) }),
  z.object({ action: z.literal("event"), lakeId: z.string().min(1), evento: z.enum(["cardume", "boss", "raro", "limpar"]) }),
  z.object({ action: z.literal("end"), lakeId: z.string().min(1) }),
  z.object({
    action: z.literal("update"),
    lakeId: z.string().min(1),
    buffAtual: z.string().max(160).nullable().optional(),
    vagasMax: z.number().int().min(5).max(50).optional(),
    horas: z.number().int().min(1).max(168).optional(),
  }),
]);

export async function GET() {
  try {
    const guard = await requireApiUser({ admin: true });
    if (guard.response) return guard.response;

    const lakes = await db.collectiveLake.findMany({
      orderBy: { createdAt: "desc" },
      include: { _count: { select: { members: true, sessions: true } } },
    });

    return jsonOk({ lakes });
  } catch (error) {
    return handleRouteError(error);
  }
}

export async function POST(request: Request) {
  try {
    const guard = await requireApiUser({ admin: true });
    if (guard.response) return guard.response;
    const admin = guard.user;

    const parsed = await parseJson(request, schema);
    if (parsed.response) return parsed.response;
    const payload = parsed.data;

    if (payload.action === "create") {
      const lake = await createLake(payload);
      await logAdmin(admin.id, "lake.create", { lakeId: lake.id, nome: lake.nome });
      return jsonOk({ lake, mensagem: `Lago "${lake.nome}" criado por ${payload.horas ?? 48}h.` });
    }

    const lake = await db.collectiveLake.findUnique({ where: { id: payload.lakeId } });
    if (!lake) throw new GameError("Lago não encontrado.", 404);

    if (payload.action === "open") {
      const updated = await db.collectiveLake.update({
        where: { id: lake.id },
        data: {
          status: "ABERTO",
          endsAt: lake.endsAt && lake.endsAt > new Date() ? lake.endsAt : new Date(Date.now() + 48 * 3600 * 1000),
        },
      });
      await logAdmin(admin.id, "lake.open", { lakeId: lake.id });
      return jsonOk({ lake: updated, mensagem: "Lago aberto." });
    }

    if (payload.action === "close") {
      const updated = await db.collectiveLake.update({
        where: { id: lake.id },
        data: { status: "FECHADO" },
      });
      await logAdmin(admin.id, "lake.close", { lakeId: lake.id });
      return jsonOk({ lake: updated, mensagem: "Lago fechado para novas entradas." });
    }

    if (payload.action === "event") {
      const result = await forceEvent(lake.id, payload.evento);
      await logAdmin(admin.id, "lake.event", { lakeId: lake.id, evento: payload.evento });
      return jsonOk({
        lake: result.lake,
        texto: result.texto,
        mensagem: `Evento "${payload.evento}" disparado.`,
      });
    }

    if (payload.action === "update") {
      const updated = await db.collectiveLake.update({
        where: { id: lake.id },
        data: {
          buffAtual: payload.buffAtual ?? lake.buffAtual,
          vagasMax: payload.vagasMax ?? lake.vagasMax,
          endsAt: payload.horas ? new Date(Date.now() + payload.horas * 3600 * 1000) : lake.endsAt,
        },
      });
      await logAdmin(admin.id, "lake.update", { lakeId: lake.id, campos: Object.keys(payload) });
      return jsonOk({ lake: updated, mensagem: "Lago atualizado." });
    }

    // end: encerra e distribui Pérolas por contribuição
    const result = await closeLake(lake.id);
    await logAdmin(admin.id, "lake.end", {
      lakeId: lake.id,
      membros: result.membros,
      distribuicao: result.distribuicao,
    });
    return jsonOk({
      ...result,
      mensagem: `Lago encerrado. ${result.membros} pescadores receberam Pérolas.`,
    });
  } catch (error) {
    return handleRouteError(error);
  }
}
