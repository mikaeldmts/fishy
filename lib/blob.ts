import { createPublicKey, verify as cryptoVerify } from "node:crypto";
import { put } from "@vercel/blob";

/**
 * Vercel Blob — sprites enviados pelo admin.
 * O token só é lido no servidor (@vercel/blob usa BLOB_READ_WRITE_TOKEN
 * automaticamente, aqui passamos explicitamente).
 */

const MAX_SPRITE_BYTES = 2 * 1024 * 1024; // 2 MB
const ALLOWED = ["image/png", "image/jpeg", "image/webp", "image/svg+xml", "image/gif"];

export function blobStoreHost(): string | null {
  const storeId = process.env.BLOB_STORE_ID;
  return storeId ? `${storeId}.public.blob.vercel-storage.com` : null;
}

/** Aceita sprites locais (/sprites/...) ou URLs do nosso Blob Store. */
export function isAllowedSpriteUrl(url: string): boolean {
  if (url.startsWith("/sprites/")) return true;
  try {
    const parsed = new URL(url);
    if (parsed.protocol !== "https:") return false;
    const host = blobStoreHost();
    if (host) return parsed.hostname === host;
    return /\.public\.blob\.vercel-storage\.com$/.test(parsed.hostname);
  } catch {
    return false;
  }
}

export async function uploadSprite(file: File, prefix = "sprites"): Promise<{ url: string; pathname: string }> {
  if (!process.env.BLOB_READ_WRITE_TOKEN) {
    throw new Error("BLOB_READ_WRITE_TOKEN não configurado.");
  }
  if (!ALLOWED.includes(file.type)) {
    throw new Error("Formato inválido. Use PNG, JPEG, WEBP, GIF ou SVG.");
  }
  if (file.size > MAX_SPRITE_BYTES) throw new Error("Sprite muito grande (máx. 2 MB).");

  const safeName = file.name.replace(/[^a-zA-Z0-9._-]/g, "-").slice(-60) || "sprite.png";
  const blob = await put(`${prefix}/${Date.now()}-${safeName}`, file, {
    access: "public",
    token: process.env.BLOB_READ_WRITE_TOKEN,
    addRandomSuffix: true,
    contentType: file.type,
  });

  return { url: blob.url, pathname: blob.pathname };
}

/**
 * Verificação de callbacks do Vercel Blob (BLOB_WEBHOOK_PUBLIC_KEY).
 * O Blob assina o corpo bruto com Ed25519 e envia a assinatura em hex
 * (128 caracteres). A chave pública chega em PEM (SPKI).
 */
export function verifyBlobWebhook(rawBody: string, signatureHex: string | null): boolean {
  const pem = process.env.BLOB_WEBHOOK_PUBLIC_KEY;
  if (!pem || !signatureHex) return false;
  if (!/^[0-9a-fA-F]{128}$/.test(signatureHex)) return false;
  try {
    const key = createPublicKey(pem);
    return cryptoVerify(null, Buffer.from(rawBody, "utf8"), key, Buffer.from(signatureHex, "hex"));
  } catch {
    return false;
  }
}
