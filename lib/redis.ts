import { Redis } from "@upstash/redis";

/**
 * Upstash Redis — ranking, cache e throttles.
 *
 * As credenciais do Upstash chegam pelas variáveis padrão da integração
 * (UPSTASH_REDIS_REST_URL / UPSTASH_REDIS_REST_TOKEN ou KV_REST_API_URL /
 * KV_REST_API_TOKEN). Se elas não existirem, o jogo continua funcionando com
 * um fallback em memória — nenhuma rota quebra por falta de Redis.
 */

type CacheEntry = { value: unknown; expiresAt: number };

class MemoryRedis {
  private store = new Map<string, CacheEntry>();

  private alive(key: string): CacheEntry | undefined {
    const entry = this.store.get(key);
    if (!entry) return undefined;
    if (entry.expiresAt && entry.expiresAt < Date.now()) {
      this.store.delete(key);
      return undefined;
    }
    return entry;
  }

  async get<T = unknown>(key: string): Promise<T | null> {
    const entry = this.alive(key);
    return entry ? (entry.value as T) : null;
  }

  async set(key: string, value: unknown, opts?: { ex?: number }): Promise<"OK"> {
    this.store.set(key, {
      value,
      expiresAt: opts?.ex ? Date.now() + opts.ex * 1000 : 0,
    });
    return "OK";
  }

  async del(key: string): Promise<number> {
    return this.store.delete(key) ? 1 : 0;
  }

  async incr(key: string): Promise<number> {
    const current = Number((await this.get<number>(key)) ?? 0);
    const next = current + 1;
    const existing = this.alive(key);
    this.store.set(key, { value: next, expiresAt: existing?.expiresAt ?? 0 });
    return next;
  }

  async expire(key: string, seconds: number): Promise<number> {
    const entry = this.alive(key);
    if (!entry) return 0;
    entry.expiresAt = Date.now() + seconds * 1000;
    return 1;
  }

  async zadd(key: string, member: { score: number; member: string }): Promise<number> {
    const raw = (await this.get<{ score: number; member: string }[]>(key)) ?? [];
    const filtered = raw.filter((m) => m.member !== member.member);
    filtered.push(member);
    filtered.sort((a, b) => b.score - a.score);
    this.store.set(key, { value: filtered.slice(0, 500), expiresAt: 0 });
    return 1;
  }

  async zrevrange<T = string>(key: string, start: number, stop: number): Promise<T[]> {
    const raw = (await this.get<{ member: string }[]>(key)) ?? [];
    return raw.slice(start, stop + 1).map((m) => m.member as T);
  }

  async keys(pattern: string): Promise<string[]> {
    const prefix = pattern.replace("*", "");
    return [...this.store.keys()].filter((k) => k.startsWith(prefix));
  }
}

export type CacheClient = {
  get<T = unknown>(key: string): Promise<T | null>;
  set(key: string, value: unknown, opts?: { ex?: number }): Promise<unknown>;
  del(key: string): Promise<number>;
  incr(key: string): Promise<number>;
  expire(key: string, seconds: number): Promise<number>;
  zadd(key: string, member: { score: number; member: string }): Promise<number>;
  zrevrange<T = string>(key: string, start: number, stop: number): Promise<T[]>;
  keys(pattern: string): Promise<string[]>;
};

const globalForRedis = globalThis as unknown as {
  fishyRedis?: CacheClient;
  fishyMemoryRedis?: MemoryRedis;
};

function buildRedis(): CacheClient {
  const url = process.env.UPSTASH_REDIS_REST_URL ?? process.env.KV_REST_API_URL;
  const token = process.env.UPSTASH_REDIS_REST_TOKEN ?? process.env.KV_REST_API_TOKEN;
  if (url && token) {
    try {
      return new Redis({ url, token }) as unknown as CacheClient;
    } catch {
      // cai para memória
    }
  }
  const memory = globalForRedis.fishyMemoryRedis ?? new MemoryRedis();
  globalForRedis.fishyMemoryRedis = memory;
  return memory;
}

export const redis: CacheClient = globalForRedis.fishyRedis ?? buildRedis();
globalForRedis.fishyRedis = redis;

export const redisEnabled = Boolean(
  (process.env.UPSTASH_REDIS_REST_URL ?? process.env.KV_REST_API_URL) &&
    (process.env.UPSTASH_REDIS_REST_TOKEN ?? process.env.KV_REST_API_TOKEN),
);

export async function cached<T>(
  key: string,
  ttlSeconds: number,
  producer: () => Promise<T>,
): Promise<T> {
  try {
    const hit = await redis.get<T>(key);
    if (hit !== null && hit !== undefined) return hit;
  } catch {
    // ignora e produz
  }
  const value = await producer();
  try {
    await redis.set(key, value, { ex: ttlSeconds });
  } catch {
    // ignora
  }
  return value;
}

/** Throttle simples por chave: retorna false quando o limite estourou. */
export async function allowAction(key: string, limit: number, windowSeconds: number): Promise<boolean> {
  try {
    const count = await redis.incr(key);
    if (count === 1) await redis.expire(key, windowSeconds);
    return count <= limit;
  } catch {
    return true;
  }
}
