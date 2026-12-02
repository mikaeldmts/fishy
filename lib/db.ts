import { PrismaClient } from "@prisma/client";

/**
 * Cliente Prisma (singleton) — usa DATABASE_URL (pooled / PgBouncer do Neon).
 * Toda a aplicação (páginas, route handlers, server actions) usa este cliente.
 */
const globalForPrisma = globalThis as unknown as {
  prisma: PrismaClient | undefined;
};

export const db =
  globalForPrisma.prisma ??
  new PrismaClient({
    log: process.env.NODE_ENV === "development" ? ["warn", "error"] : ["error"],
  });

if (process.env.NODE_ENV !== "production") {
  globalForPrisma.prisma = db;
}
