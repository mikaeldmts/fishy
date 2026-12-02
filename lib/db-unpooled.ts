import { PrismaClient } from "@prisma/client";

/**
 * Cliente Prisma SEM pooling — use apenas em scripts operacionais
 * (migrations, seed, jobs longos). Nunca em route handlers de request.
 */
const globalForUnpooled = globalThis as unknown as {
  prismaUnpooled: PrismaClient | undefined;
};

export const dbUnpooled =
  globalForUnpooled.prismaUnpooled ??
  new PrismaClient({
    datasourceUrl: process.env.DATABASE_URL_UNPOOLED ?? process.env.DATABASE_URL,
  });

if (process.env.NODE_ENV !== "production") {
  globalForUnpooled.prismaUnpooled = dbUnpooled;
}
