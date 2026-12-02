import { z } from "zod";
import { db } from "@/lib/db";
import { GameError, handleRouteError, jsonOk, parseJson, requireApiUser } from "@/lib/api";
import { allowAction } from "@/lib/redis";
import {
  fallbackEventText,
  fallbackItemDescription,
  generateCached,
  npcLine,
} from "@/lib/groq";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const maxDuration = 30;

const schema = z.object({
  tipo: z.enum(["item", "evento", "npc", "tesouro"]),
  itemId: z.string().min(1).max(64).optional(),
  lakeId: z.string().min(1).max(64).optional(),
  contexto: z.string().min(1).max(120).optional(),
});

/**
 * Proxy da Groq — GROQ_API_KEY nunca sai do servidor.
 * - máximo 1 chamada por ação (throttle de 6s + 40/hora por usuário)
 * - cache obrigatório no Neon (AiCache)
 * - fallback local se a Groq falhar
 */
export async function POST(request: Request) {
  try {
    const guard = await requireApiUser();
    if (guard.response) return guard.response;
    const user = guard.user;

    const parsed = await parseJson(request, schema);
    if (parsed.response) return parsed.response;
    const { tipo, itemId, lakeId, contexto } = parsed.data;

    const permitido = await allowAction(`ai:${user.id}`, 1, 6);
    if (!permitido) throw new GameError("Calma, pescador: espere alguns segundos entre histórias.", 429);

    if (tipo === "item" || tipo === "tesouro") {
      if (!itemId) throw new GameError("Informe o item.", 422);
      const item = await db.item.findUnique({ where: { id: itemId } });
      if (!item) throw new GameError("Item não encontrado.", 404);

      const result = await generateCached({
        chave: `item:${item.id}:descricao:v1`,
        tipo: "item",
        modelo: "criativo",
        prompt: `Descreva o item "${item.nome}" (${item.tipo}, raridade ${item.raridade}, bioma ${item.bioma}) do jogo Fishy. Duas frases curtas, tom aconchegante, sem exagerar em adjetivos.`,
        fallback: fallbackItemDescription(item),
        maxTokens: 140,
      });

      // persiste no Neon: o mesmo item nunca é gerado duas vezes
      if (result.fonte === "groq" && !item.isGenerated) {
        await db.item.update({
          where: { id: item.id },
          data: { descricao: result.texto, isGenerated: true },
        });
      }

      return jsonOk({ texto: result.texto, fonte: result.fonte, modelo: result.modelo });
    }

    if (tipo === "evento") {
      if (!lakeId) throw new GameError("Informe o lago.", 422);
      const lake = await db.collectiveLake.findUnique({ where: { id: lakeId } });
      if (!lake) throw new GameError("Lago não encontrado.", 404);
      const membros = await db.collectiveMember.count({ where: { lakeId: lake.id } });

      const result = await generateCached({
        chave: `lago:${lake.id}:evento:d${new Date().getUTCDate()}`,
        tipo: "evento",
        modelo: "criativo",
        prompt: `Narre um evento do lago coletivo "${lake.nome}" com ${membros} pescadores no bioma ${lake.bioma}. Uma frase curta e misteriosa.`,
        fallback: fallbackEventText(lake.nome, membros),
        maxTokens: 120,
      });

      return jsonOk({ texto: result.texto, fonte: result.fonte, modelo: result.modelo });
    }

    const result = await npcLine(contexto ?? `${user.nick} nivel ${user.level}`);
    return jsonOk({ texto: result.texto, fonte: result.fonte, modelo: result.modelo });
  } catch (error) {
    return handleRouteError(error);
  }
}
