import { db } from "./db";
import { catchIntervalMs, rollCatch } from "./items";
import type { AfkDigest } from "./player";
import { spawnTile } from "./room";
import { MISSIONS } from "./progress";
import { ensureMission } from "./player";

const MAX_CATCHES_PER_RUN = 2000;
const KEEP_ITEMS = 8;

type AfkUserRow = {
  id: number;
  rod: string | null;
  bait: string | null;
  biome: string | null;
  lake_level: number | null;
  afk_last_catch: string | null;
  afk_since: string | null;
  afk_digest: AfkDigest | null;
  fish_caught: number;
};

async function goldenActive(): Promise<boolean> {
  const rows = (await db()`
    select golden_until from lake_events order by ends_at desc limit 1
  `.catch(() => [])) as Array<{ golden_until: string | null }>;
  const until = rows[0]?.golden_until;
  return Boolean(until && new Date(until).getTime() > Date.now());
}

/**
 * Credita a pesca AFK de quem está com a linha na água.
 *
 * Regras que evitam o bug antigo:
 * - o tempo restante nunca é perdido: `afk_last_catch` avança pelo tempo real consumido;
 * - não existe teto que descarte horas acumuladas (o limite de 2000 fisgadas por
 *   execução é apenas proteção contra valores absurdos e é reaplicado na próxima);
 * - as melhores capturas do período entram no inventário de verdade.
 */
export async function processAfk(onlyUserId?: number): Promise<void> {
  // Processar só um jogador evita varrer a tabela inteira a cada página/poll.
  const users = (onlyUserId
    ? await db()`
        select id, rod, bait, biome, lake_level, afk_last_catch, afk_since, afk_digest, fish_caught
        from users
        where afk_fishing = true and id = ${onlyUserId}
        limit 1
      `
    : await db()`
        select id, rod, bait, biome, lake_level, afk_last_catch, afk_since, afk_digest, fish_caught
        from users
        where afk_fishing = true
        limit 500
      `) as AfkUserRow[];

  if (users.length === 0) return;

  const golden = await goldenActive();
  const now = Date.now();

  for (const user of users) {
    const interval = Math.max(4500, catchIntervalMs(user.rod, user.bait));

    if (!user.afk_last_catch) {
      await db()`
        update users
        set afk_last_catch = now(), afk_since = coalesce(afk_since, now())
        where id = ${user.id}
      `;
      continue;
    }

    const last = new Date(user.afk_last_catch).getTime();
    const elapsed = now - last;
    if (!Number.isFinite(elapsed) || elapsed < interval) continue;

    const catches = Math.min(MAX_CATCHES_PER_RUN, Math.floor(elapsed / interval));
    if (catches <= 0) continue;

    let coins = 0;
    let xp = 0;
    let rare = 0;
    let treasure = 0;
    let legendary = 0;
    let bestSize = 0;
    let bestName: string | null = null;
    const bag: { itemKey: string; name: string; size: number; value: number; color: string; rarity: string }[] = [];

    for (let index = 0; index < catches; index++) {
      const catchResult = rollCatch({
        rod: user.rod,
        bait: user.bait,
        biome: user.biome,
        lakeLevel: Number(user.lake_level) || 1,
        golden,
      });
      const { item } = catchResult;
      coins += catchResult.value;
      xp += catchResult.xp;
      if (item.rarity === "rare") rare++;
      if (item.rarity === "treasure") treasure++;
      if (item.rarity === "legendary") legendary++;

      if (item.kind === "fish" && catchResult.size > bestSize) {
        bestSize = catchResult.size;
        bestName = item.name;
      }
      if (item.kind !== "fish") {
        bag.push({
          itemKey: item.key,
          name: item.name,
          size: catchResult.size,
          value: catchResult.value,
          color: item.palette[0],
          rarity: item.rarity,
        });
      } else if (bag.length < KEEP_ITEMS) {
        bag.push({
          itemKey: item.key,
          name: item.name,
          size: catchResult.size,
          value: catchResult.value,
          color: item.palette[0],
          rarity: item.rarity,
        });
      }
    }

    bag.sort((a, b) => b.value - a.value);
    const kept = bag.slice(0, KEEP_ITEMS);

    // o tempo avança exatamente o que foi consumido, preservando o resto
    const newLast = new Date(last + catches * interval).toISOString();
    const minutes = (catches * interval) / 60_000;

    const previous = user.afk_digest && !user.afk_digest.collected ? user.afk_digest : null;
    const digest: AfkDigest = {
      catches: (previous?.catches ?? 0) + catches,
      coins: (previous?.coins ?? 0) + coins,
      rare: (previous?.rare ?? 0) + rare,
      treasure: (previous?.treasure ?? 0) + treasure,
      legendary: (previous?.legendary ?? 0) + legendary,
      best:
        previous?.best && previous.best.size >= bestSize
          ? previous.best
          : bestName
            ? { name: bestName, size: bestSize }
            : previous?.best ?? null,
      since: previous?.since ?? user.afk_since ?? user.afk_last_catch,
      at: new Date().toISOString(),
      top: [...kept, ...(previous?.top ?? [])].sort((a, b) => b.value - a.value).slice(0, KEEP_ITEMS),
      collected: false,
    };

    await db()`
      update users
      set
        fish_caught = fish_caught + ${catches},
        coins = coins + ${coins},
        xp = xp + ${xp},
        minutes_fished = minutes_fished + ${Math.round(minutes)},
        best_fish = case
          when ${bestSize} > coalesce(nullif(split_part(best_fish, '|', 2), '')::int, 0)
            then ${`${bestName}|${bestSize}`}
          else best_fish
        end,
        afk_last_catch = ${newLast}::timestamptz,
        afk_since = coalesce(afk_since, ${user.afk_last_catch}::timestamptz),
        afk_digest = ${JSON.stringify(digest)}::jsonb
      where id = ${user.id}
    `;

    for (const item of kept) {
      await db()`
        insert into fish_inventory (user_id, fish_name, item_key, size, color, coins, rarity, source)
        values (${user.id}, ${item.name}, ${item.itemKey}, ${item.size}, ${item.color}, ${item.value}, ${item.rarity}, 'afk')
      `;
    }

    // missão diária: garante a missão do dia e conta peixes e tempo AFK
    const mission = await ensureMission(user.id);
    const definition = MISSIONS.find((entry) => entry.key === mission?.key);
    if (definition) {
      const increment =
        definition.metric === "catches" ? catches : definition.metric === "afk" ? Math.round(minutes) : 0;
      if (increment > 0) {
        await db()`
          update users
          set mission_progress = least(${definition.target}, mission_progress + ${increment})
          where id = ${user.id}
        `;
      }
    }
  }
}

/** Mantém a linha de presença para quem está AFK (usada pela lista antiga do Neon). */
export async function ensureAfkPresence(): Promise<void> {
  const users = (await db()`select id from users where afk_fishing = true`) as { id: number }[];
  for (const user of users) {
    const spot = spawnTile(user.id);
    await db()`
      insert into room_players (user_id, x, y, path, path_at, dir, state, fish_at, chat, chat_at, last_seen)
      values (${user.id}, ${spot.x}, ${spot.y}, '[]'::jsonb, now(), 4, 'fish', null, null, null, now())
      on conflict (user_id) do update set state = 'fish', last_seen = now()
    `;
  }
}

/** Roda o acumulado de AFK sem derrubar a rota que chamou. */
export async function processAfkSafe(onlyUserId?: number): Promise<void> {
  try {
    await processAfk(onlyUserId);
  } catch (error) {
    console.error("processAfk failed", error instanceof Error ? error.message : error);
  }
}
