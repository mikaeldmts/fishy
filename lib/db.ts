import { neon } from "@neondatabase/serverless";

/** Tag de consulta do Neon. Sempre resolve com as linhas retornadas. */
type SqlTag = (strings: TemplateStringsArray, ...values: unknown[]) => Promise<any[]>;

let client: SqlTag | null = null;

/**
 * A URL do Neon às vezes chega com o nome da variável junto
 * ("DATABASE_URL=postgresql://...") ou entre aspas. Normaliza.
 */
export function databaseUrl(): string {
  const raw = process.env.DATABASE_URL || process.env.DATABASE_URL_UNPOOLED || "";
  let value = raw.trim();
  if (value.startsWith("DATABASE_URL=")) value = value.slice("DATABASE_URL=".length);
  if (value.startsWith("DATABASE_URL_UNPOOLED=")) value = value.slice("DATABASE_URL_UNPOOLED=".length);
  if (
    (value.startsWith('"') && value.endsWith('"')) ||
    (value.startsWith("'") && value.endsWith("'"))
  ) {
    value = value.slice(1, -1);
  }
  if (!value) throw new Error("DATABASE_URL não configurada");
  return value;
}

/** Conexão HTTP com o Neon (funciona bem em serverless/Vercel). */
export function db(): SqlTag {
  if (!client) {
    client = neon(databaseUrl()) as unknown as SqlTag;
  }
  return client;
}
