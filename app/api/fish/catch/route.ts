import { getCurrentUser } from "@/lib/auth";
import { db } from "@/lib/db";
import { processAfkSafe } from "@/lib/afk";
import { inRoom, isFishingSpot } from "@/lib/room";
import { catchIntervalMs, rollCatch } from "@/lib/items";
import { getPlayerById, grantAchievements, marketPrices, multiplierFor, touchMission } from "@/lib/player";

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

  const market = await marketPrices();
  const catchResult = rollCatch({
    rod: user.rod,
    bait: user.bait,
    biome: user.biome,
    lakeLevel: user.lakeLevel,
  });
  const { item } = catchResult;
  const multiplier = multiplierFor(market, item.key);
  const coins = Math.max(1, Math.round(catchResult.value * multiplier));
  const isFish = item.kind === "fish";

  await db()`
    update users
    set
      fish_caught = fish_caught + 1,
      coins = coins + ${coins},
      xp = xp + ${catchResult.xp},
      minutes_fished = minutes_fished + ${Math.max(1, Math.round(catchIntervalMs(user.rod, user.bait) / 60000))},
      best_fish = case
        when ${isFish && catchResult.size} > coalesce(nullif(split_part(best_fish, '|', 2), '')::int, 0)
          then ${`${item.name}|${catchResult.size}`}
        else best_fish
      end
    where id = ${user.id}
  `;

  await db()`
    insert into fish_inventory (user_id, fish_name, item_key, size, color, coins, rarity, source)
    values (${user.id}, ${item.name}, ${item.key}, ${catchResult.size}, ${item.palette[0]}, ${coins}, ${item.rarity}, 'manual')
  `;

  await touchMission(user.id, "catches", 1);
  if (item.rarity !== "common") await touchMission(user.id, "rare", 1);

  void processAfkSafe();

  const updated = await getPlayerById(user.id);
  const awards = updated ? await grantAchievements(user.id, updated) : [];
  const finalPlayer = awards.length ? await getPlayerById(user.id) : updated;

  return Response.json({
    catch: {
      key: item.key,
      name: item.name,
      kind: item.kind,
      rarity: item.rarity,
      description: item.description,
      size: catchResult.size,
      value: coins,
      xp: catchResult.xp,
      multiplier,
      shape: item.shape,
      palette: item.palette,
    },
    player: finalPlayer,
    awards,
  });
}
