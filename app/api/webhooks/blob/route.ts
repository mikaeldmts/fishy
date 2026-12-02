import { jsonError, jsonOk } from "@/lib/api";
import { verifyBlobWebhook } from "@/lib/blob";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/**
 * Webhook do Vercel Blob (envios de sprite do admin).
 * A assinatura é validada com BLOB_WEBHOOK_PUBLIC_KEY — sem chave válida,
 * nada é aceito. Nenhum segredo é retornado.
 */
export async function POST(request: Request) {
  const raw = await request.text();
  const signature = request.headers.get("x-vercel-signature") ?? request.headers.get("x-blob-signature");

  if (!verifyBlobWebhook(raw, signature)) {
    return jsonError("Assinatura inválida.", 401);
  }

  let event: { type?: string; blob?: { pathname?: string; url?: string } } = {};
  try {
    event = JSON.parse(raw);
  } catch {
    return jsonError("Payload inválido.", 400);
  }

  console.info("[blob-webhook]", event.type ?? "desconhecido", event.blob?.pathname ?? "");
  return jsonOk({ recebido: true, tipo: event.type ?? null });
}
