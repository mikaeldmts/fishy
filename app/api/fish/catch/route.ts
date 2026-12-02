import { getCurrentUser } from "@/lib/auth";
import { db } from "@/lib/db";
import { isWater, rollFish } from "@/lib/room";

export const dynamic = "force-dynamic";

export async function POST() {
  const user = await getCurrentUser();
  if (!user) return Response.json({ error: "unauthorized" }, { status: 401 });

  const rows = await db()`
    select x, y, state, last_seen
    from room_players
    where user_id = ${user.id}
    limit 1
  `;
  const row = rows[0] as { x: number; y: number; state: string; last_seen: string } | undefined;

  if (!row) {
    return Response.json({ error: "Entre no lago primeiro." }, { status: 409 });
  }
  if (row.state !== "fish") {
    return Response.json({ error: "Jogue a linha antes de puxar." }, { status: 409 });
  }

  let nearWater = false;
  for (let dx = -2; dx <= 2 && !nearWater; dx++) {
    for (let dy = -2; dy <= 2; dy++) {
      if (isWater(row.x + dx, row.y + dy)) {
        nearWater = true;
        break;
      }
    }
  }
  if (!nearWater) {
    return Response.json({ error: "Fique na margem para pescar." }, { status: 400 });
  }

  await db()`
    update room_players set state = 'idle', fish_at = null where user_id = ${user.id}
  `;

  const fish = rollFish();

  const updated = await db()`
    update users
    set
      fish_caught = fish_caught + 1,
      best_fish = case
        when ${fish.size} > coalesce(nullif(split_part(best_fish, '|', 2), '')::int, 0)
          then ${`${fish.name}|${fish.size}`}
        else best_fish
      end
    where id = ${user.id}
    returning fish_caught as "fishCaught"
  `;

  return Response.json({
    fish: fish.name,
    size: fish.size,
    color: fish.color,
    fishCaught: (updated[0] as { fishCaught: number } | undefined)?.fishCaught ?? user.fishCaught + 1,
  });
}
