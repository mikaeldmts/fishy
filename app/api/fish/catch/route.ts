import { getCurrentUser } from "@/lib/auth";
import { db } from "@/lib/db";
import { processAfkSafe } from "@/lib/afk";
import { inRoom, isFishingSpot, rollFish } from "@/lib/room";

export const dynamic = "force-dynamic";

type Body = { x?: unknown; y?: unknown };

export async function POST(request: Request) {
  const user = await getCurrentUser();
  if (!user) return Response.json({ error: "unauthorized" }, { status: 401 });

  const body = (await request.json().catch(() => null)) as Body | null;
  const x = Number(body?.x);
  const y = Number(body?.y);

  if (!inRoom(x, y)) {
    return Response.json({ error: "Posição inválida." }, { status: 400 });
  }
  if (!isFishingSpot(x, y)) {
    return Response.json({ error: "Fique na margem para pescar." }, { status: 400 });
  }

  const fish = rollFish();

  const updated = await db()`
    update users
    set
      fish_caught = fish_caught + 1,
      coins = coins + ${fish.coins},
      best_fish = case
        when ${fish.size} > coalesce(nullif(split_part(best_fish, '|', 2), '')::int, 0)
          then ${`${fish.name}|${fish.size}`}
        else best_fish
      end
    where id = ${user.id}
    returning fish_caught as "fishCaught", coins
  `;

  const row = updated[0] as { fishCaught: number; coins: number } | undefined;

  await db()`
    insert into fish_inventory (user_id, fish_name, size, color, coins)
    values (${user.id}, ${fish.name}, ${fish.size}, ${fish.color}, ${fish.coins})
  `;

  void processAfkSafe();

  return Response.json({
    fish: fish.name,
    size: fish.size,
    color: fish.color,
    rare: fish.rare,
    earned: fish.coins,
    coins: Number(row?.coins) || user.coins + fish.coins,
    fishCaught: Number(row?.fishCaught) || user.fishCaught + 1,
  });
}
