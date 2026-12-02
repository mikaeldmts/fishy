import { db } from "./db";
import type { SessionUser } from "./auth";

/**
 * Verificação de administrador — SEMPRE pelo banco (role = ADMIN).
 * Nunca existe lista fixa de e-mails/nicks de administrador no código.
 */

export async function getAdminUser(): Promise<SessionUser | null> {
  // auth() é chamado antes; aqui só revalidamos o role no banco.
  const { getSessionUser } = await import("./auth");
  const user = await getSessionUser();
  if (!user) return null;
  if (user.role !== "ADMIN") return null;
  if (user.isBanned) return null;
  return user;
}

export async function isAdmin(userId: string): Promise<boolean> {
  const user = await db.user.findUnique({
    where: { id: userId },
    select: { role: true, isBanned: true },
  });
  return Boolean(user && user.role === "ADMIN" && !user.isBanned);
}

export async function adminExists(): Promise<boolean> {
  const count = await db.user.count({ where: { role: "ADMIN" } });
  return count > 0;
}

export async function adminStats() {
  const since24h = new Date(Date.now() - 24 * 60 * 60 * 1000);
  const since7d = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000);
  const since14d = new Date(Date.now() - 14 * 24 * 60 * 60 * 1000);

  const [
    totalUsers,
    onlineToday,
    totalCatches,
    conchasAgg,
    perolasAgg,
    rarestWeek,
    newUsers,
    activeLakes,
  ] = await Promise.all([
    db.user.count(),
    db.user.count({ where: { lastSeenAt: { gte: since24h } } }),
    db.fishingSession.count({ where: { isActive: false } }),
    db.user.aggregate({ _sum: { conchas: true } }),
    db.user.aggregate({ _sum: { perolas: true } }),
    db.catchLog.findFirst({
      where: { createdAt: { gte: since7d } },
      orderBy: [{ raridade: "desc" }, { createdAt: "asc" }],
      include: { item: true, user: { select: { nick: true } } },
    }),
    db.user.findMany({
      where: { createdAt: { gte: since14d } },
      select: { createdAt: true },
      orderBy: { createdAt: "asc" },
    }),
    db.collectiveLake.count({ where: { status: "ABERTO" } }),
  ]);

  // agrupa novos usuários por dia (14 dias)
  const byDay = new Map<string, number>();
  for (let i = 13; i >= 0; i--) {
    const d = new Date(Date.now() - i * 24 * 60 * 60 * 1000);
    byDay.set(d.toISOString().slice(0, 10), 0);
  }
  for (const u of newUsers) {
    const key = u.createdAt.toISOString().slice(0, 10);
    if (byDay.has(key)) byDay.set(key, (byDay.get(key) ?? 0) + 1);
  }

  return {
    totalUsers,
    onlineToday,
    totalCatches,
    conchasEmCirculacao: conchasAgg._sum.conchas ?? 0,
    perolasEmCirculacao: perolasAgg._sum.perolas ?? 0,
    itemMaisRaro: rarestWeek
      ? {
          nome: rarestWeek.item.nome,
          raridade: rarestWeek.item.raridade,
          nick: rarestWeek.user.nick,
          quando: rarestWeek.createdAt.toISOString(),
        }
      : null,
    novosPorDia: [...byDay.entries()].map(([dia, total]) => ({ dia, total })),
    lagosAtivos: activeLakes,
  };
}
