import type { Rarity } from "@prisma/client";
import { db } from "./db";
import { RARITY_WEIGHT } from "./loot";

export interface RankEntry {
  posicao: number;
  userId: string;
  nick: string;
  avatarUrl: string | null;
  characterId: string;
  skinId: string;
  valor: number;
  detalhe?: string;
}

export interface RankingSnapshot {
  riqueza: RankEntry[];
  colecionador: RankEntry[];
  sorte: RankEntry[];
  updatedAt: string;
  fonte: "redis" | "banco";
}

const CACHE_KEY = "ranking:snapshot:v1";
const TTL = 60 * 60; // 1h

function mapRows(rows: { id: string; nick: string; avatarUrl: string | null; characterId: string; skinId: string; valor: number | bigint; detalhe?: string }[]): RankEntry[] {
  return rows.map((row, index) => ({
    posicao: index + 1,
    userId: row.id,
    nick: row.nick,
    avatarUrl: row.avatarUrl,
    characterId: row.characterId,
    skinId: row.skinId,
    valor: Number(row.valor),
    detalhe: row.detalhe,
  }));
}

type RawRow = {
  id: string;
  nick: string;
  avatarUrl: string | null;
  characterId: string;
  skinId: string;
  valor: number | bigint;
  raridade?: string;
};

/** Reconstrói os três rankings a partir do banco. */
export async function computeRankings(limit = 100): Promise<RankingSnapshot> {
  const [riqueza, colecionador, sorte] = await Promise.all([
    db.$queryRaw<RawRow[]>`
      SELECT id, nick, "avatarUrl", "characterId", "skinId", conchas AS valor
      FROM users
      WHERE "isBanned" = false
      ORDER BY conchas DESC, "createdAt" ASC
      LIMIT ${limit}
    `,
    db.$queryRaw<RawRow[]>`
      SELECT u.id, u.nick, u."avatarUrl", u."characterId", u."skinId",
             COUNT(DISTINCT inv."itemId")::int AS valor
      FROM users u
      JOIN inventory inv ON inv."userId" = u.id AND inv.quantidade > 0
      JOIN items it ON it.id = inv."itemId"
      WHERE u."isBanned" = false
        AND it.tipo::text IN ('PEIXE', 'TESOURO', 'MATERIAL')
      GROUP BY u.id
      ORDER BY valor DESC, u."createdAt" ASC
      LIMIT ${limit}
    `,
    db.$queryRaw<RawRow[]>`
      SELECT u.id, u.nick, u."avatarUrl", u."characterId", u."skinId",
             MAX(c.raridade)::text AS raridade,
             CASE MAX(c.raridade)::text
               WHEN 'MITICO' THEN 5 WHEN 'LENDARIO' THEN 4 WHEN 'EPICO' THEN 3
               WHEN 'RARO' THEN 2 ELSE 1 END AS valor
      FROM catch_logs c
      JOIN users u ON u.id = c."userId"
      WHERE c."createdAt" >= now() - interval '7 days'
        AND u."isBanned" = false
      GROUP BY u.id
      ORDER BY valor DESC, MAX(c."createdAt") ASC
      LIMIT ${limit}
    `,
  ]);

  const agora = new Date().toISOString();
  return {
    riqueza: mapRows(riqueza),
    colecionador: mapRows(colecionador),
    sorte: mapRows(
      sorte.map((row) => {
        const { raridade, ...rest } = row;
        return {
          ...rest,
          detalhe: raridade ? `${raridade.charAt(0)}${raridade.slice(1).toLowerCase()}` : undefined,
          valor: raridade ? (RARITY_WEIGHT[raridade as Rarity] ?? 0) : 0,
        };
      }),
    ),
    updatedAt: agora,
    fonte: "banco",
  };
}

/**
 * Ranking com cache de 1h no Redis (quando configurado) e fallback no banco.
 * Atualizado por /api/economy/update e pelo painel admin.
 */
export async function getRankings(limit = 100): Promise<RankingSnapshot> {
  try {
    const { redis } = await import("./redis");
    const cachedSnapshot = await redis.get<RankingSnapshot>(CACHE_KEY);
    if (cachedSnapshot?.updatedAt) {
      const age = Date.now() - new Date(cachedSnapshot.updatedAt).getTime();
      if (age < TTL * 1000) {
        return {
          riqueza: cachedSnapshot.riqueza.slice(0, limit),
          colecionador: cachedSnapshot.colecionador.slice(0, limit),
          sorte: cachedSnapshot.sorte.slice(0, limit),
          updatedAt: cachedSnapshot.updatedAt,
          fonte: "redis",
        };
      }
    }
  } catch {
    // segue para o banco
  }

  try {
    return await refreshRankings(limit);
  } catch (error) {
    console.error("[ranking]", error);
    return { riqueza: [], colecionador: [], sorte: [], updatedAt: new Date().toISOString(), fonte: "banco" };
  }
}

/** Recalcula + grava no Redis + atualiza os sorted sets. */
export async function refreshRankings(limit = 100): Promise<RankingSnapshot> {
  const snapshot = await computeRankings(Math.max(limit, 100));
  const { redis } = await import("./redis");
  try {
    await redis.set(CACHE_KEY, snapshot, { ex: TTL });
    for (const entry of snapshot.riqueza) {
      await redis.zadd("rank:riqueza", { score: entry.valor, member: entry.nick });
    }
    for (const entry of snapshot.colecionador) {
      await redis.zadd("rank:colecionador", { score: entry.valor, member: entry.nick });
    }
    for (const entry of snapshot.sorte) {
      await redis.zadd("rank:sorte", { score: entry.valor, member: entry.nick });
    }
  } catch {
    // Redis opcional — o snapshot ainda é retornado
  }
  return { ...snapshot, riqueza: snapshot.riqueza.slice(0, limit), colecionador: snapshot.colecionador.slice(0, limit), sorte: snapshot.sorte.slice(0, limit) };
}

export function findPosition(entries: RankEntry[], userId: string): number | null {
  const found = entries.find((e) => e.userId === userId);
  return found ? found.posicao : null;
}
