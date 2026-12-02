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
import { generateCached, fallbackItemDescription } from "@/lib/groq";
import { isAllowedSpriteUrl, uploadSprite } from "@/lib/blob";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const maxDuration = 60;

const rarities = ["COMUM", "RARO", "EPICO", "LENDARIO", "MITICO"] as const;
const tipos = ["PEIXE", "TESOURO", "MATERIAL", "VARA", "ISCA", "SKIN", "DECORACAO"] as const;

const itemFields = z.object({
  nome: z.string().min(2).max(60),
  descricao: z.string().min(3).max(600),
  raridade: z.enum(rarities),
  tipo: z.enum(tipos),
  precoBase: z.number().int().min(0).max(10_000_000),
  bioma: z.string().min(2).max(20),
  spriteUrl: z.string().max(500).optional().nullable(),
});

const schema = z.discriminatedUnion("action", [
  z.object({ action: z.literal("create"), item: itemFields, id: z.string().min(2).max(64).optional() }),
  z.object({ action: z.literal("update"), id: z.string().min(1), item: itemFields.partial() }),
  z.object({ action: z.literal("toggle"), id: z.string().min(1) }),
  z.object({ action: z.literal("describe"), id: z.string().min(1) }),
  z.object({ action: z.literal("delete"), id: z.string().min(1) }),
]);

function slugify(value: string): string {
  return value
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "")
    .slice(0, 50);
}

export async function GET(request: Request) {
  try {
    const guard = await requireApiUser({ admin: true });
    if (guard.response) return guard.response;

    const url = new URL(request.url);
    const q = (url.searchParams.get("q") ?? "").trim().slice(0, 40);

    const items = await db.item.findMany({
      where: q ? { nome: { contains: q, mode: "insensitive" } } : {},
      include: { marketPrice: true },
      orderBy: [{ tipo: "asc" }, { precoBase: "desc" }],
      take: 400,
    });

    return jsonOk({ items, total: items.length });
  } catch (error) {
    return handleRouteError(error);
  }
}

export async function POST(request: Request) {
  try {
    const guard = await requireApiUser({ admin: true });
    if (guard.response) return guard.response;
    const admin = guard.user;

    // upload de sprite (multipart) -> Vercel Blob
    const contentType = request.headers.get("content-type") ?? "";
    if (contentType.includes("multipart/form-data")) {
      const form = await request.formData();
      const file = form.get("file");
      if (!(file instanceof File)) throw new GameError("Envie um arquivo no campo 'file'.", 422);

      let uploaded: { url: string; pathname: string };
      try {
        uploaded = await uploadSprite(file);
      } catch (error) {
        throw new GameError(error instanceof Error ? error.message : "Falha no upload.", 422);
      }

      await logAdmin(admin.id, "item.upload-sprite", { pathname: uploaded.pathname });
      return jsonOk({ url: uploaded.url, pathname: uploaded.pathname });
    }

    const parsed = await parseJson(request, schema);
    if (parsed.response) return parsed.response;
    const payload = parsed.data;

    if (payload.action === "create") {
      const id = slugify(payload.id ?? payload.item.nome) || `item-${Date.now()}`;
      const exists = await db.item.findUnique({ where: { id } });
      if (exists) throw new GameError("Já existe um item com esse id.", 409);
      if (payload.item.spriteUrl && !isAllowedSpriteUrl(payload.item.spriteUrl)) {
        throw new GameError("URL de sprite não pertence ao Blob Store do projeto.", 422);
      }

      const item = await db.item.create({
        data: {
          id,
          ...payload.item,
          spriteUrl: payload.item.spriteUrl ?? "/sprites/fish.svg",
          marketPrice: {
            create: { precoAtual: payload.item.precoBase, oferta24h: 20, demanda24h: 20 },
          },
        },
      });
      await logAdmin(admin.id, "item.create", { itemId: item.id, nome: item.nome });
      return jsonOk({ item, mensagem: `${item.nome} criado.` });
    }

    const item = await db.item.findUnique({ where: { id: payload.id } });
    if (!item) throw new GameError("Item não encontrado.", 404);

    if (payload.action === "update") {
      if (payload.item.spriteUrl && !isAllowedSpriteUrl(payload.item.spriteUrl)) {
        throw new GameError("URL de sprite não pertence ao Blob Store do projeto.", 422);
      }
      const updated = await db.item.update({
        where: { id: item.id },
        data: { ...payload.item, spriteUrl: payload.item.spriteUrl ?? item.spriteUrl },
      });
      if (payload.item.precoBase !== undefined) {
        await db.marketPrice.upsert({
          where: { itemId: item.id },
          update: {},
          create: { itemId: item.id, precoAtual: payload.item.precoBase, oferta24h: 20, demanda24h: 20 },
        });
      }
      await logAdmin(admin.id, "item.update", { itemId: item.id, campos: Object.keys(payload.item) });
      return jsonOk({ item: updated, mensagem: `${updated.nome} atualizado.` });
    }

    if (payload.action === "toggle") {
      const updated = await db.item.update({
        where: { id: item.id },
        data: { isActive: !item.isActive },
      });
      await logAdmin(admin.id, "item.toggle", { itemId: item.id, isActive: updated.isActive });
      return jsonOk({
        item: updated,
        mensagem: `${updated.nome} ${updated.isActive ? "reativado" : "desativado"}.`,
      });
    }

    if (payload.action === "delete") {
      const used = await db.inventory.count({ where: { itemId: item.id } });
      if (used > 0) throw new GameError("Item está no inventário de jogadores: desative em vez de excluir.", 409);
      await db.item.delete({ where: { id: item.id } });
      await logAdmin(admin.id, "item.delete", { itemId: item.id, nome: item.nome });
      return jsonOk({ mensagem: `${item.nome} excluído.` });
    }

    // describe: Groq com cache no Neon
    const result = await generateCached({
      chave: `item:${item.id}:descricao:v1`,
      tipo: "item",
      modelo: "criativo",
      prompt: `Descreva o item "${item.nome}" (${item.tipo}, raridade ${item.raridade}, bioma ${item.bioma}) do jogo Fishy em duas frases curtas e aconchegantes.`,
      fallback: fallbackItemDescription(item),
    });

    await db.item.update({ where: { id: item.id }, data: { descricao: result.texto, isGenerated: result.fonte === "groq" } });
    await logAdmin(admin.id, "item.describe", { itemId: item.id, fonte: result.fonte });

    return jsonOk({ descricao: result.texto, fonte: result.fonte, modelo: result.modelo });
  } catch (error) {
    return handleRouteError(error);
  }
}
