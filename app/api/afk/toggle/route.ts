import { getCurrentUser } from "@/lib/auth";
import { db } from "@/lib/db";
import { processAfkSafe } from "@/lib/afk";
import { spawnTile } from "@/lib/room";

export const dynamic = "force-dynamic";

export async function POST(request: Request) {
  const user = await getCurrentUser();
  if (!user) return Response.json({ error: "unauthorized" }, { status: 401 });

  const body = (await request.json().catch(() => null)) as { enabled?: boolean } | null;
  const enabled = Boolean(body?.enabled);

  await db()`
    update users
    set afk_fishing = ${enabled},
        afk_last_catch = case when ${enabled}::boolean then now() else afk_last_catch end
    where id = ${user.id}
  `;

  if (enabled) {
    const spot = spawnTile(user.id);
    await db()`
      insert into room_players (user_id, x, y, path, path_at, dir, state, fish_at, chat, chat_at, last_seen)
      values (${user.id}, ${spot.x}, ${spot.y}, '[]'::jsonb, now(), 4, 'fish', null, null, null, now())
      on conflict (user_id) do update set
        state = 'fish',
        last_seen = now()
    `;
  } else {
    await db()`update room_players set state = 'idle' where user_id = ${user.id}`;
  }

  await processAfkSafe();

  return Response.json({ afk: enabled });
}
