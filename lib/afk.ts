import { db } from "./db";
import { rollFish, spawnTile } from "./room";

const AFK_INTERVAL_MS = 12000;
const MAX_CATCHES_PER_RUN = 50;

/** Concede as capturas acumuladas por quem está com a pesca AFK ligada. */
export async function processAfk(): Promise<void> {
  const afkUsers = (await db()`
    select id, afk_last_catch from users where afk_fishing = true
  `) as { id: number; afk_last_catch: string | null }[];

  if (afkUsers.length === 0) return;

  // Garante que todo pescador AFK tenha uma linha em room_players.
  const existingRows = (await db()`
    select user_id from room_players
  `) as { user_id: number }[];
  const existing = new Set(existingRows.map((row) => row.user_id));

  for (const user of afkUsers) {
    if (existing.has(user.id)) continue;
    const spot = spawnTile(user.id);
    await db()`
      insert into room_players (user_id, x, y, path, path_at, dir, state, fish_at, chat, chat_at, last_seen)
      values (${user.id}, ${spot.x}, ${spot.y}, '[]'::jsonb, now(), 4, 'fish', null, null, null, now())
      on conflict (user_id) do nothing
    `;
    existing.add(user.id);
  }

  // Mantém os AFK visíveis na sala.
  await db()`
    update room_players
    set state = 'fish', last_seen = now()
    where user_id in (select id from users where afk_fishing = true)
  `;

  const now = Date.now();
  for (const user of afkUsers) {
    if (!user.afk_last_catch) {
      await db()`update users set afk_last_catch = now() where id = ${user.id}`;
      continue;
    }

    const last = new Date(user.afk_last_catch).getTime();
    const elapsed = now - last;
    if (elapsed < AFK_INTERVAL_MS) continue;

    const catches = Math.min(MAX_CATCHES_PER_RUN, Math.floor(elapsed / AFK_INTERVAL_MS));
    if (catches <= 0) continue;

    let bestSize = 0;
    let bestName: string | null = null;
    let bestColor = "#8f9aa5";
    let coins = 0;
    for (let i = 0; i < catches; i++) {
      const fish = rollFish();
      coins += fish.coins;
      if (fish.size > bestSize) {
        bestSize = fish.size;
        bestName = fish.name;
        bestColor = fish.color;
      }
    }

    const newLast = new Date(last + catches * AFK_INTERVAL_MS).toISOString();
    await db()`
      update users
      set
        fish_caught = fish_caught + ${catches},
        coins = coins + ${coins},
        best_fish = case
          when ${bestSize} > coalesce(nullif(split_part(best_fish, '|', 2), '')::int, 0)
            then ${`${bestName}|${bestSize}`}
          else best_fish
        end,
        afk_last_catch = ${newLast}::timestamptz
      where id = ${user.id}
    `;

    if (bestName) {
      await db()`
        insert into fish_inventory (user_id, fish_name, size, color, coins)
        values (${user.id}, ${bestName}, ${bestSize}, ${bestColor}, ${coins})
      `;
    }
  }
}

/** Roda o acumulado de AFK sem derrubar a rota que chamou. */
export async function processAfkSafe(): Promise<void> {
  try {
    await processAfk();
  } catch (error) {
    console.error("processAfk failed", error instanceof Error ? error.message : error);
  }
}
