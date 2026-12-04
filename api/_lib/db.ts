import { Pool } from "pg";

/**
 * Single shared connection pool per lambda instance. Neon needs SSL, which is
 * already implied by `?sslmode=require` in the connection string; when it is
 * absent we fall back to a permissive SSL config.
 */
/**
 * Some environments hand over the variable with its own name (or quotes) still
 * attached, e.g. `DATABASE_URL=postgresql://…`. Keep only the URL itself.
 */
function normalizeConnectionString(raw: string | undefined): string {
  if (!raw) return "";

  const match = raw.match(/postgres(?:ql)?:\/\/[\s\S]*/);
  let value = match ? match[0] : raw.trim();

  if (
    (value.startsWith('"') && value.endsWith('"')) ||
    (value.startsWith("'") && value.endsWith("'"))
  ) {
    value = value.slice(1, -1);
  }

  return value.trim();
}

const connectionString = normalizeConnectionString(
  process.env.DATABASE_URL ?? process.env.POSTGRES_URL,
);

declare global {
  // eslint-disable-next-line no-var
  var __sflPool: Pool | undefined;
}

function createPool() {
  if (!connectionString) {
    throw new Error("DATABASE_URL is not configured");
  }

  const hasSslMode = /sslmode=/.test(connectionString);

  return new Pool({
    connectionString,
    max: 3,
    ...(hasSslMode ? {} : { ssl: { rejectUnauthorized: false } }),
  });
}

export function getPool(): Pool {
  if (!global.__sflPool) {
    global.__sflPool = createPool();
  }
  return global.__sflPool;
}

const SCHEMA = `
CREATE TABLE IF NOT EXISTS users (
  id BIGSERIAL PRIMARY KEY,
  username TEXT UNIQUE NOT NULL,
  username_lower TEXT UNIQUE NOT NULL,
  password_hash TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS farms (
  id SERIAL PRIMARY KEY,
  user_id BIGINT UNIQUE NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  game_state JSONB NOT NULL,
  total_xp INT NOT NULL DEFAULT 0,
  afk_routine JSONB,
  last_synced_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
`;

let schemaReady: Promise<void> | undefined;

/** Creates the tables on first use so a fresh database works without a migration step. */
export function ensureSchema(): Promise<void> {
  if (!schemaReady) {
    schemaReady = getPool()
      .query(SCHEMA)
      .then(() => undefined)
      .catch((error) => {
        schemaReady = undefined;
        throw error;
      });
  }
  return schemaReady;
}
