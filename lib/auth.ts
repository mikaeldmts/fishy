import { createHash, randomBytes, scryptSync, timingSafeEqual } from "node:crypto";
import { cookies } from "next/headers";
import { db } from "./db";
import { normalizeLook, type Look } from "./avatar";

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
  look: Look;
  fishCaught: number;
  bestFish: string | null;
  afkFishing: boolean;
};

export async function getCurrentUser(): Promise<SessionUser | null> {
  const jar = await cookies();
  const token = jar.get(SESSION_COOKIE)?.value;
  if (!token) return null;

  const rows = await db()`
    select u.id, u.username, u.look, u.fish_caught, u.best_fish, u.afk_fishing
    from sessions s
    join users u on u.id = s.user_id
    where s.token_hash = ${tokenHash(token)} and s.expires_at > now()
    limit 1
  `;

  const row = rows[0] as
    | { id: number; username: string; look: Look; fish_caught: number; best_fish: string | null; afk_fishing: boolean }
    | undefined;
  if (!row) return null;

  return {
    id: row.id,
    username: row.username,
    look: normalizeLook(row.look),
    fishCaught: row.fish_caught,
    bestFish: row.best_fish,
    afkFishing: row.afk_fishing,
  };
}
