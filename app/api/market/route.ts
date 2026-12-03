import { getCurrentUser, getInventory } from "@/lib/auth";
import { db } from "@/lib/db";
import { itemFor, sellPrice, RARITY_LABEL } from "@/lib/items";
import {
  getPlayerById,
  grantAchievements,
  marketPrices,
  multiplierFor,
  touchMission,
} from "@/lib/player";

export const dynamic = "force-dynamic";

export async function GET() {
  const user = await getCurrentUser();
  if (!user) return Response.json({ error: "unauthorized" }, { status: 401 });

  const market = await marketPrices();
  const inventory = await getInventory(user.id, 80);

  return Response.json({
    player: user,
    market,
    inventory: inventory.map((entry) => {
      const item = itemFor(entry.itemKey);
      const multiplier = multiplierFor(market, item.key);
      return {
        ...entry,
        itemKey: item.key,
        name: item.name,
        shape: item.shape,
        palette: item.palette,
        rarity: item.rarity,
        rarityLabel: RARITY_LABEL[item.rarity],
        multiplier,
        sellPrice: sellPrice(item.key, multiplier, entry.size, item.max),
      };
    }),
  });
}

type Body = { ids?: unknown; all?: unknown };

export async function POST(request: Request) {
  const user = await getCurrentUser();
  if (!user) return Response.json({ error: "unauthorized" }, { status: 401 });

  const body = (await request.json().catch(() => null)) as Body | null;
  const sellAll = Boolean(body?.all);
  const ids = Array.isArray(body?.ids)
    ? (body?.ids as unknown[]).map((id) => Number(id)).filter((id) => Number.isInteger(id))
    : [];

  if (!sellAll && ids.length === 0) {
    return Response.json({ error: "Escolha o que vender." }, { status: 400 });
  }

  const rows = (sellAll
    ? await db()`
        select id, item_key, fish_name, size, coins, rarity
        from fish_inventory
        where user_id = ${user.id} and sold = false
        order by coins asc
      `
    : await db()`
        select id, item_key, fish_name, size, coins, rarity
        from fish_inventory
        where user_id = ${user.id} and sold = false and id = any(${`{${ids.join(",")}}`}::int[])
      `) as Array<{
    id: number;
    item_key: string | null;
    fish_name: string;
    size: number;
    coins: number;
    rarity: string;
  }>;

  if (rows.length === 0) return Response.json({ error: "Nada para vender." }, { status: 400 });

  const market = await marketPrices();
  let total = 0;
  let bestMultiplier = 0;
  let rares = 0;

  for (const row of rows) {
    const item = itemFor(row.item_key ?? row.fish_name);
    const multiplier = multiplierFor(market, item.key);
    const price = sellPrice(item.key, multiplier, Number(row.size) || 0, item.max);
    total += price;
    bestMultiplier = Math.max(bestMultiplier, multiplier);
    if (item.rarity !== "common") rares++;

    await db()`
      update fish_inventory set sold = true, sold_price = ${price} where id = ${row.id} and user_id = ${user.id}
    `;
    await db()`
      insert into market_sales (user_id, item_key, price, multiplier)
      values (${user.id}, ${item.key}, ${price}, ${multiplier})
    `;
  }

  await db()`
    update users
    set coins = coins + ${total},
        best_sale_multiplier = greatest(best_sale_multiplier, ${bestMultiplier})
    where id = ${user.id}
  `;

  await touchMission(user.id, "sales", rows.length);

  const player = await getPlayerById(user.id);
  const awards = player ? await grantAchievements(user.id, player) : [];

  return Response.json({
    sold: rows.length,
    total,
    bestMultiplier,
    rares,
    player: awards.length ? await getPlayerById(user.id) : player,
    awards,
    market: await marketPrices(),
  });
}
