import { auth, currentUser } from "@clerk/nextjs/server";
import type { House, User } from "@prisma/client";
import { db } from "./db";
import { randomSuffix, sanitizeNick } from "./utils";

export type SessionUser = User & { house: House | null };

const clerkConfigured = Boolean(
  process.env.NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY && process.env.CLERK_SECRET_KEY,
);

/**
 * Usuário da sessão (Clerk -> Neon).
 * Cria o registro + casinha no primeiro acesso. Nunca expõe dados do Clerk
 * além de nick/avatar.
 *
 * Sem as chaves do Clerk (ambiente local/primeiro deploy) não há sessão: as
 * páginas redirecionam para /sign-in e as APIs respondem 401.
 */
export async function getSessionUser(): Promise<SessionUser | null> {
  if (!clerkConfigured) return null;

  const { userId } = await auth();
  if (!userId) return null;

  const existing = await db.user.findUnique({
    where: { clerkId: userId },
    include: { house: true },
  });

  if (existing) {
    // heartbeat leve para "usuários online hoje" no admin
    try {
      await db.user.update({
        where: { id: existing.id },
        data: { lastSeenAt: new Date() },
      });
    } catch {
      // não bloqueia a request
    }
    return existing;
  }

  const clerk = await currentUser();
  const base = sanitizeNick(
    clerk?.username || clerk?.firstName || clerk?.emailAddresses?.[0]?.emailAddress?.split("@")[0] || "pescador",
  );

  let nick = base;
  for (let attempt = 0; attempt < 6; attempt++) {
    const taken = await db.user.findUnique({ where: { nick } });
    if (!taken) break;
    nick = `${base}${randomSuffix()}`.slice(0, 16);
  }

  try {
    return await db.user.create({
      data: {
        clerkId: userId,
        nick,
        avatarUrl: clerk?.imageUrl ?? null,
        house: { create: {} },
      },
      include: { house: true },
    });
  } catch {
    // corrida: outro request criou primeiro
    return db.user.findUnique({ where: { clerkId: userId }, include: { house: true } });
  }
}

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

/** Perfil público por nick (nunca expõe clerkId, conchas ou e-mail). */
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

  const topCatches = await db.catchLog.findMany({
    where: { userId: user.id },
    orderBy: [{ raridade: "desc" }, { createdAt: "asc" }],
    include: { item: true },
    take: 300,
  });
  const seen = new Set<string>();
  const top3 = topCatches
    .filter((c) => (seen.has(c.itemId) ? false : (seen.add(c.itemId), true)))
    .slice(0, 3);

  const totalSeconds = await db.fishingSession.aggregate({
    where: { userId: user.id, isActive: false },
    _sum: { attempts: true },
  });

  const horas = await db.$queryRaw<{ segundos: number | bigint }[]>`
    SELECT COALESCE(SUM(EXTRACT(EPOCH FROM (COALESCE("collectedAt", now()) - "startedAt"))), 0)::bigint AS segundos
    FROM fishing_sessions
    WHERE "userId" = ${user.id} AND "isActive" = false
  `;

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
