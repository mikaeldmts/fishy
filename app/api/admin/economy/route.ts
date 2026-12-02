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
import { decayMarket, dynamicPrice, updateMarketPrices } from "@/lib/economy";
import { refreshRankings } from "@/lib/ranking";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const maxDuration = 60;

const schema = z.discriminatedUnion("action", [
  z.object({ action: z.literal("refresh") }),
  z.object({ action: z.literal("set-price"), itemId: z.string().min(1), preco: z.number().int().min(1).max(10_000_000) }),
  z.object({ action: z.literal("pause") }),
  z.object({ action: z.literal("resume") }),
  z.object({ action: z.literal("reset"), itemId: z.string().min(1).optional() }),
  z.object({ action: z.literal("decay") }),
]);

export async function GET() {
  try {
    const guard = await requireApiUser({ admin: true });
    if (guard.response) return guard.response;

    const [prices, state] = await Promise.all([
      db.marketPrice.findMany({
        include: { item: { select: { nome: true, tipo: true, raridade: true, precoBase: true, isActive: true } } },
        orderBy: { precoAtual: "desc" },
        take: 300,
      }),
      db.economyState.findUnique({ where: { id: "global" } }),
    ]);

    return jsonOk({
      state: state ?? { id: "global", isPaused: false, lastUpdate: new Date().toISOString() },
      prices: prices.map((p) => ({
        itemId: p.itemId,
        nome: p.item.nome,
        tipo: p.item.tipo,
        raridade: p.item.raridade,
        precoBase: p.item.precoBase,
        precoAtual: p.precoAtual,
        precoSugerido: dynamicPrice(p.item.precoBase, p.oferta24h, p.demanda24h),
        oferta24h: p.oferta24h,
        demanda24h: p.demanda24h,
        multiplicador: Number((p.precoAtual / Math.max(1, p.item.precoBase)).toFixed(2)),
      })),
    });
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

    if (payload.action === "refresh") {
      const result = await updateMarketPrices();
      await refreshRankings();
      await logAdmin(admin.id, "economy.refresh", result);
      return jsonOk({ ...result, mensagem: result.paused ? "Economia pausada." : `${result.updated} preços atualizados.` });
    }

    if (payload.action === "pause" || payload.action === "resume") {
      const isPaused = payload.action === "pause";
      const state = await db.economyState.upsert({
        where: { id: "global" },
        update: { isPaused },
        create: { id: "global", isPaused },
      });
      await logAdmin(admin.id, isPaused ? "economy.pause" : "economy.resume", {});
      return jsonOk({ state, mensagem: isPaused ? "Economia pausada." : "Economia retomada." });
    }

    if (payload.action === "decay") {
      await decayMarket();
      await logAdmin(admin.id, "economy.decay", {});
      return jsonOk({ mensagem: "Oferta/demanda suavizadas." });
    }

    if (payload.action === "set-price") {
      const item = await db.item.findUnique({ where: { id: payload.itemId } });
      if (!item) throw new GameError("Item não encontrado.", 404);
      const updated = await db.marketPrice.update({
        where: { itemId: item.id },
        data: { precoAtual: payload.preco },
      });
      await logAdmin(admin.id, "economy.set-price", { itemId: item.id, preco: payload.preco });
      return jsonOk({ price: updated, mensagem: `${item.nome} agora custa ${payload.preco} Conchas.` });
    }

    // reset de oferta/demanda (item único ou todos)
    if (payload.itemId) {
      await db.marketPrice.update({
        where: { itemId: payload.itemId },
        data: { oferta24h: 20, demanda24h: 20 },
      });
    } else {
      await db.marketPrice.updateMany({ data: { oferta24h: 20, demanda24h: 20 } });
    }
    await updateMarketPrices();
    await logAdmin(admin.id, "economy.reset", { itemId: payload.itemId ?? "todos" });
    return jsonOk({ mensagem: "Oferta e demanda resetadas." });
  } catch (error) {
    return handleRouteError(error);
  }
}
