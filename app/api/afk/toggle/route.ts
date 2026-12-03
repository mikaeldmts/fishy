import { getCurrentUser } from "@/lib/auth";
import { db } from "@/lib/db";
import { processAfk } from "@/lib/afk";
import { collectiveEvent, getPlayerById, grantAchievements, lakeGhosts } from "@/lib/player";
import { spawnTile } from "@/lib/room";

export const dynamic = "force-dynamic";

export async function POST(request: Request) {
  const user = await getCurrentUser();
  if (!user) return Response.json({ error: "unauthorized" }, { status: 401 });

  const body = (await request.json().catch(() => null)) as { enabled?: boolean } | null;
  const enabled = Boolean(body?.enabled);

  if (enabled) {
    // ligar: NÃO reinicia o acumulado se já estava pescando
    await db()`
      update users
      set
        afk_fishing = true,
        afk_since = coalesce(afk_since, now()),
        afk_last_catch = coalesce(afk_last_catch, now())
      where id = ${user.id}
    `;
    const spot = spawnTile(user.id);
    await db()`
      insert into room_players (user_id, x, y, path, path_at, dir, state, fish_at, chat, chat_at, last_seen)
      values (${user.id}, ${spot.x}, ${spot.y}, '[]'::jsonb, now(), 4, 'fish', null, null, null, now())
      on conflict (user_id) do update set state = 'fish', last_seen = now()
    `;
  } else {
    // desligar: credita o que já estava na linha antes de parar
    await processAfk(user.id);
    await db()`
      update users
      set afk_fishing = false, afk_since = null, afk_last_catch = null
      where id = ${user.id}
    `;
    await db()`delete from room_players where user_id = ${user.id}`;
  }

  const player = await getPlayerById(user.id);
  if (player) await grantAchievements(user.id, player);

  return Response.json({
    afk: enabled,
    player: await getPlayerById(user.id),
    ghosts: await lakeGhosts(user.id),
    event: await collectiveEvent(),
  });
}
