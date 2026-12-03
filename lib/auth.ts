import { createHash, randomBytes, scryptSync, timingSafeEqual } from "node:crypto";
import { cookies } from "next/headers";
import { db } from "./db";
import { getPlayerById, type Player } from "./player";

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

function currentToken(): Promise<string | null> {
  return cookies().then((jar) => jar.get(SESSION_COOKIE)?.value ?? null);
}

export async function getCurrentUserId(): Promise<number | null> {
  const token = await currentToken();
  if (!token) return null;
  const rows = (await db()`
    select user_id from sessions
    where token_hash = ${tokenHash(token)} and expires_at > now()
    limit 1
  `) as Array<{ user_id: number }>;
  return rows[0]?.user_id ?? null;
}

export type SessionUser = Player;

export async function getCurrentUser(): Promise<SessionUser | null> {
  const userId = await getCurrentUserId();
  if (!userId) return null;

  try {
    // marca presença e mantém a sequência de dias jogados
    await db()`
      update users
      set seen_at = now(),
          streak = case
            when last_played = current_date then streak
            when last_played = current_date - 1 then streak + 1
            else 1
          end,
          last_played = current_date,
          afk_since = case when afk_fishing and afk_since is null then now() else afk_since end
      where id = ${userId}
    `;
  } catch (error) {
    console.error("presence update failed", error instanceof Error ? error.message : error);
  }

  return getPlayerById(userId);
}

export type CatchRow = {
  id: number;
  itemKey: string;
  fishName: string;
  size: number;
  color: string;
  rarity: string;
  value: number;
  source: string;
  caughtAt: string;
};

export async function getInventory(userId: number, limit = 60): Promise<CatchRow[]> {
  const rows = (await db()`
    select id, item_key, fish_name, size, color, rarity, coins, source, caught_at
    from fish_inventory
    where user_id = ${userId} and sold = false
    order by caught_at desc, id desc
    limit ${limit}
  `) as Array<{
    id: number;
    item_key: string | null;
    fish_name: string;
    size: number;
    color: string;
    rarity: string;
    coins: number;
    source: string;
    caught_at: string;
  }>;

  return rows.map((row) => ({
    id: row.id,
    itemKey: row.item_key ?? row.fish_name.toLowerCase().replace(/\s+/g, "-"),
    fishName: row.fish_name,
    size: Number(row.size) || 0,
    color: row.color,
    rarity: row.rarity ?? "common",
    value: Number(row.coins) || 0,
    source: row.source ?? "manual",
    caughtAt: typeof row.caught_at === "string" ? row.caught_at : new Date(row.caught_at).toISOString(),
  }));
}
