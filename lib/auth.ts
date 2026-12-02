import { createHash, randomBytes, scrypt as scryptCallback, timingSafeEqual } from "node:crypto";
import { promisify } from "node:util";
import { cookies } from "next/headers";
import { cache } from "react";
import type { House, User } from "@prisma/client";
import { db } from "./db";

const scrypt = promisify(scryptCallback);

export type SessionUser = User & { house: House | null };

/** Cookie httpOnly com o token opaco da sessão (o banco guarda só o hash). */
export const SESSION_COOKIE = "fishy_session";
const SESSION_DAYS = 30;
const KEY_LENGTH = 64;

/** Hash de senha com scrypt + salt aleatório (formato scrypt:salt:hash). */
export async function hashPassword(password: string): Promise<string> {
  const salt = randomBytes(16).toString("hex");
  const derived = (await scrypt(password.normalize("NFKC"), salt, KEY_LENGTH)) as Buffer;
  return `scrypt:${salt}:${derived.toString("hex")}`;
}

export async function verifyPassword(password: string, stored: string | null): Promise<boolean> {
  if (!stored) return false;
  const [scheme, salt, hash] = stored.split(":");
  if (scheme !== "scrypt" || !salt || !hash) return false;
  const derived = (await scrypt(password.normalize("NFKC"), salt, KEY_LENGTH)) as Buffer;
  const expected = Buffer.from(hash, "hex");
  if (expected.length !== derived.length) return false;
  return timingSafeEqual(expected, derived);
}

function hashToken(token: string): string {
  return createHash("sha256").update(token).digest("hex");
}

/** Cria a sessão no banco e grava o cookie httpOnly. */
export async function createSession(userId: string): Promise<void> {
  const token = randomBytes(32).toString("base64url");
  const expiresAt = new Date(Date.now() + SESSION_DAYS * 24 * 60 * 60 * 1000);

  await db.session.create({ data: { tokenHash: hashToken(token), userId, expiresAt } });

  const jar = await cookies();
  jar.set(SESSION_COOKIE, token, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    expires: expiresAt,
  });
}

/** Invalida a sessão atual (banco + cookie). */
export async function destroySession(): Promise<void> {
  const jar = await cookies();
  const token = jar.get(SESSION_COOKIE)?.value;
  if (token) {
    try {
      await db.session.deleteMany({ where: { tokenHash: hashToken(token) } });
    } catch {
      // logout nunca falha por causa do banco
    }
  }
  jar.delete(SESSION_COOKIE);
}

/**
 * Usuário da sessão (cookie -> tabela sessions -> Neon).
 * Sem sessão válida retorna null: as páginas redirecionam para /sign-in e as
 * APIs respondem 401.
 */
/**
 * Usuário da sessão (cookie -> tabela sessions -> Neon).
 *
 * `cache()` deduplica a consulta entre layout e página na mesma requisição e o
 * heartbeat não bloqueia a resposta — eram dois round-trips extras por clique.
 */
export const getSessionUser = cache(async (): Promise<SessionUser | null> => {
  const jar = await cookies();
  const token = jar.get(SESSION_COOKIE)?.value;
  if (!token) return null;

  const session = await db.session.findUnique({
    where: { tokenHash: hashToken(token) },
    include: { user: { include: { house: true } } },
  });

  if (!session) return null;
  if (session.expiresAt.getTime() <= Date.now()) {
    try {
      await db.session.delete({ where: { id: session.id } });
    } catch {
      // já removida
    }
    return null;
  }

  // heartbeat leve para "usuários online hoje" no admin (no máximo 1x/5min)
  if (Date.now() - session.user.lastSeenAt.getTime() > 5 * 60 * 1000) {
    void db.user
      .update({ where: { id: session.user.id }, data: { lastSeenAt: new Date() } })
      .catch(() => undefined);
  }

  return session.user;
});

/** Igual ao getSessionUser, mas garante casa criada e não nulo. */
export async function requireSessionUser(): Promise<SessionUser | null> {
  const user = await getSessionUser();
  if (!user) return null;
  if (!user.house) {
    const house = await db.house.create({ data: { userId: user.id } });
    return { ...user, house };
  }
  if (user.isBanned) return user;
  return user;
}

/** Perfil público por nick (nunca expõe e-mail, senha, sessões ou conchas). */
export async function getPublicProfile(nick: string) {
  const user = await db.user.findUnique({
    where: { nick },
    include: {
      house: true,
      achievements: { include: { achievement: true } },
      inventory: { where: { quantidade: { gt: 0 } } },
    },
  });
  if (!user) return null;

  const [topCatches, totalSeconds, horas] = await Promise.all([
    db.catchLog.findMany({
      where: { userId: user.id },
      orderBy: [{ raridade: "desc" }, { createdAt: "asc" }],
      include: { item: true },
      take: 300,
    }),
    db.fishingSession.aggregate({
      where: { userId: user.id, isActive: false },
      _sum: { attempts: true },
    }),
    db.$queryRaw<{ segundos: number | bigint }[]>`
      SELECT COALESCE(SUM(EXTRACT(EPOCH FROM (COALESCE("collectedAt", now()) - "startedAt"))), 0)::bigint AS segundos
      FROM fishing_sessions
      WHERE "userId" = ${user.id} AND "isActive" = false
    `,
  ]);

  const seen = new Set<string>();
  const top3 = topCatches
    .filter((c) => (seen.has(c.itemId) ? false : (seen.add(c.itemId), true)))
    .slice(0, 3);

  return {
    id: user.id,
    nick: user.nick,
    avatarUrl: user.avatarUrl,
    characterId: user.characterId,
    skinId: user.skinId,
    level: user.level,
    createdAt: user.createdAt,
    house: user.house,
    achievements: user.achievements.map((a) => ({
      id: a.achievement.id,
      nome: a.achievement.nome,
      descricao: a.achievement.descricao,
      unlockedAt: a.unlockedAt,
    })),
    top3: top3.map((c) => ({
      id: c.item.id,
      nome: c.item.nome,
      raridade: c.item.raridade,
      spriteUrl: c.item.spriteUrl,
    })),
    catches: totalSeconds._sum.attempts ?? 0,
    horasPescando: Math.max(0, Math.round(Number(horas[0]?.segundos ?? 0) / 3600)),
    itemCount: user.inventory.length,
  };
}
