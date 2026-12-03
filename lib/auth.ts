import { createHash, randomBytes, scryptSync, timingSafeEqual } from "node:crypto";
import { cookies } from "next/headers";
import { db } from "./db";
import { DEFAULT_FIGURE, normalizeFigure } from "./habbo/figure";

export const SESSION_COOKIE = "fishy_session";
const SESSION_DAYS = 30;

export function hashPassword(password: string): string {
  const salt = randomBytes(16).toString("hex");
  const hash = scryptSync(password, salt, 32).toString("hex");
  return `${salt}:${hash}`;
}

export function verifyPassword(password: string, stored: string): boolean {
  const [salt, hash] = stored.split(":");
  if (!salt || !hash) return false;
  const candidate = scryptSync(password, salt, 32);
  const expected = Buffer.from(hash, "hex");
  if (candidate.length !== expected.length) return false;
  return timingSafeEqual(candidate, expected);
}

function tokenHash(token: string): string {
  return createHash("sha256").update(token).digest("hex");
}

export async function createSession(userId: number): Promise<void> {
  const token = randomBytes(32).toString("hex");
  const expires = new Date(Date.now() + SESSION_DAYS * 24 * 60 * 60 * 1000);

  await db()`
    insert into sessions (token_hash, user_id, expires_at)
    values (${tokenHash(token)}, ${userId}, ${expires.toISOString()})
  `;

  const jar = await cookies();
  jar.set(SESSION_COOKIE, token, {
    httpOnly: true,
    sameSite: "lax",
    path: "/",
    secure: process.env.NODE_ENV === "production",
    expires,
  });
}

export async function destroySession(): Promise<void> {
  const jar = await cookies();
  const token = jar.get(SESSION_COOKIE)?.value;
  if (token) {
    await db()`delete from sessions where token_hash = ${tokenHash(token)}`;
  }
  jar.delete(SESSION_COOKIE);
}

export type SessionUser = {
  id: number;
  username: string;
  figure: string;
  coins: number;
  fishCaught: number;
  bestFish: string | null;
  afkFishing: boolean;
};

export async function getCurrentUser(): Promise<SessionUser | null> {
  const jar = await cookies();
  const token = jar.get(SESSION_COOKIE)?.value;
  if (!token) return null;

  const rows = await db()`
    select u.id, u.username, u.figure, u.coins, u.fish_caught, u.best_fish, u.afk_fishing
    from sessions s
    join users u on u.id = s.user_id
    where s.token_hash = ${tokenHash(token)} and s.expires_at > now()
    limit 1
  `;

  const row = rows[0] as
    | {
        id: number;
        username: string;
        figure: string | null;
        coins: number | null;
        fish_caught: number;
        best_fish: string | null;
        afk_fishing: boolean;
      }
    | undefined;
  if (!row) return null;

  return {
    id: row.id,
    username: row.username,
    figure: normalizeFigure(row.figure ?? DEFAULT_FIGURE),
    coins: Number(row.coins) || 0,
    fishCaught: row.fish_caught,
    bestFish: row.best_fish,
    afkFishing: row.afk_fishing,
  };
}

export type CatchRow = {
  id: number;
  fishName: string;
  size: number;
  color: string;
  caughtAt: string;
};

export async function getInventory(userId: number, limit = 40): Promise<CatchRow[]> {
  const rows = (await db()`
    select id, fish_name, size, color, caught_at
    from fish_inventory
    where user_id = ${userId}
    order by caught_at desc, id desc
    limit ${limit}
  `) as Array<{ id: number; fish_name: string; size: number; color: string; caught_at: string }>;

  return rows.map((row) => ({
    id: row.id,
    fishName: row.fish_name,
    size: Number(row.size) || 0,
    color: row.color,
    caughtAt: typeof row.caught_at === "string" ? row.caught_at : new Date(row.caught_at).toISOString(),
  }));
}
