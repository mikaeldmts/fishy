import { getCurrentUser } from "@/lib/auth";
import { claimMission, marketPrices, multiplierFor } from "@/lib/player";
import { getPlayerById } from "@/lib/player";
import { ITEMS, itemFor } from "@/lib/items";
import { tipOfDay } from "@/lib/progress";

export const dynamic = "force-dynamic";

async function dialogue() {
  const day = new Date().toISOString().slice(0, 10);
  const tip = tipOfDay(day);
  const market = await marketPrices();

  // dois itens em alta e um em baixa para o Velho Pescador comentar
  const priced = ITEMS.filter((item) => item.value >= 20).map((item) => ({
    item,
    multiplier: multiplierFor(market, item.key),
  }));
  priced.sort((a, b) => b.multiplier - a.multiplier);
  const hot = priced.slice(0, 2);
  const cold = priced[priced.length - 1];

  return {
    tip,
    hot: hot.map((entry) => ({
      key: entry.item.key,
      name: itemFor(entry.item.key).name,
      multiplier: entry.multiplier,
    })),
    cold: cold ? { key: cold.item.key, name: cold.item.name, multiplier: cold.multiplier } : null,
  };
}

export async function GET() {
  const user = await getCurrentUser();
  if (!user) return Response.json({ error: "unauthorized" }, { status: 401 });
  return Response.json({ player: user, ...(await dialogue()) });
}

export async function POST() {
  const user = await getCurrentUser();
  if (!user) return Response.json({ error: "unauthorized" }, { status: 401 });

  const result = await claimMission(user.id);
  if (!result.ok) return Response.json({ error: result.error }, { status: 400 });

  return Response.json({
    player: await getPlayerById(user.id),
    message: `+${result.pearls} pérolas. O Velho Pescador assentiu.`,
  });
}
