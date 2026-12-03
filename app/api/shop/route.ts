import { getCurrentUser } from "@/lib/auth";
import { db } from "@/lib/db";
import { BAIT_BY_ID, BIOMES, BIOME_BY_ID, ROD_BY_ID, baitOf, biomeOf, rodOf } from "@/lib/items";
import { LAKE_UPGRADES, lakeUpgrade } from "@/lib/progress";
import { getPlayerById } from "@/lib/player";

export const dynamic = "force-dynamic";

type Body = { kind?: string; key?: string };

type Purchase = { coins: number; pearls: number; equip: "rod" | "bait" | "biome" | "lake"; value: string };

function resolve(body: Body, player: NonNullable<Awaited<ReturnType<typeof getPlayerById>>>): Purchase | string {
  const key = String(body.key ?? "");

  if (body.kind === "equip") {
    const ownedRod = ROD_BY_ID.get(key as never);
    if (ownedRod && (player.owned.includes(ownedRod.id) || (ownedRod.price === 0 && !ownedRod.pearls))) {
      return { coins: 0, pearls: 0, equip: "rod", value: ownedRod.id };
    }
    const ownedBait = BAIT_BY_ID.get(key as never);
    if (ownedBait && player.owned.includes(ownedBait.id)) {
      return { coins: 0, pearls: 0, equip: "bait", value: ownedBait.id };
    }
    return "Equipamento não encontrado na sua mochila.";
  }

  if (body.kind === "rod") {
    const rod = ROD_BY_ID.get(key as never);
    if (!rod) return "Vara desconhecida.";
    if (rod.price === 0 && !rod.pearls) return "Essa vara já é sua.";
    return { coins: rod.price, pearls: rod.pearls ?? 0, equip: "rod", value: rod.id };
  }

  if (body.kind === "bait") {
    const bait = BAIT_BY_ID.get(key as never);
    if (!bait) return "Isca desconhecida.";
    if (bait.price === 0 && !bait.pearls) return "Sem isca é grátis.";
    return { coins: bait.price, pearls: bait.pearls ?? 0, equip: "bait", value: bait.id };
  }

  if (body.kind === "biome") {
    const biome = BIOME_BY_ID.get(key as never);
    if (!biome) return "Bioma desconhecido.";
    if (biome.id === "forest") return "A Floresta é o seu lar.";
    if (player.lakeLevel < biome.lakeLevel) {
      return `Seu lago precisa do nível ${biome.lakeLevel} para este bioma.`;
    }
    return { coins: biome.price, pearls: biome.pearls ?? 0, equip: "biome", value: biome.id };
  }

  if (body.kind === "lake") {
    const next = LAKE_UPGRADES.find((upgrade) => upgrade.level === player.lakeLevel + 1);
    if (!next) return "Seu santuário já está no nível máximo.";
    return { coins: next.price, pearls: next.pearls ?? 0, equip: "lake", value: String(next.level) };
  }

  return "Tipo de compra inválido.";
}

export async function POST(request: Request) {
  const user = await getCurrentUser();
  if (!user) return Response.json({ error: "unauthorized" }, { status: 401 });

  const body = (await request.json().catch(() => null)) as Body | null;
  if (!body) return Response.json({ error: "Pedido inválido." }, { status: 400 });

  const resolved = resolve(body, user);
  if (typeof resolved === "string") return Response.json({ error: resolved }, { status: 400 });

  if (user.coins < resolved.coins) {
    return Response.json({ error: `Faltam ${resolved.coins - user.coins} conchas.` }, { status: 400 });
  }
  if (user.pearls < resolved.pearls) {
    return Response.json({ error: `Faltam ${resolved.pearls - user.pearls} pérolas.` }, { status: 400 });
  }

  const nextLevel = resolved.equip === "lake" ? Number(resolved.value) : user.lakeLevel;

  await db()`
    update users
    set
      coins = coins - ${resolved.coins},
      pearls = pearls - ${resolved.pearls},
      rod = case when ${resolved.equip === "rod"} then ${resolved.value} else rod end,
      bait = case when ${resolved.equip === "bait"} then ${resolved.value} else bait end,
      biome = case when ${resolved.equip === "biome"} then ${resolved.value} else biome end,
      lake_level = ${nextLevel},
      house_level = ${nextLevel},
      owned = case
        when owned ? ${resolved.value} then owned
        else owned || ${JSON.stringify([resolved.value])}::jsonb
      end
    where id = ${user.id}
  `;

  const player = await getPlayerById(user.id);
  const label =
    resolved.equip === "rod"
      ? rodOf(resolved.value).name
      : resolved.equip === "bait"
        ? baitOf(resolved.value).name
        : resolved.equip === "biome"
          ? biomeOf(resolved.value).name
          : lakeUpgrade(Number(resolved.value)).name;

  return Response.json({ player, message: `${label} desbloqueado!`, kind: resolved.equip });
}

export async function GET() {
  const user = await getCurrentUser();
  if (!user) return Response.json({ error: "unauthorized" }, { status: 401 });
  return Response.json({
    player: user,
    rods: Array.from(ROD_BY_ID.values()),
    baits: Array.from(BAIT_BY_ID.values()),
    biomes: BIOMES,
    lake: LAKE_UPGRADES,
  });
}
