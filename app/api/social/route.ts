import { getCurrentUser } from "@/lib/auth";
import { db } from "@/lib/db";
import { getPlayerById, grantAchievements } from "@/lib/player";

export const dynamic = "force-dynamic";

const GIFT_COST = 40;

type Body = { action?: string; username?: string; message?: string };

export async function POST(request: Request) {
  const user = await getCurrentUser();
  if (!user) return Response.json({ error: "unauthorized" }, { status: 401 });

  const body = (await request.json().catch(() => null)) as Body | null;
  const username = String(body?.username ?? "").trim();
  if (!username) return Response.json({ error: "Jogador não informado." }, { status: 400 });

  const hosts = (await db()`
    select id from users where lower(username) = lower(${username}) limit 1
  `) as Array<{ id: number }>;
  const host = hosts[0];
  if (!host) return Response.json({ error: "Lago não encontrado." }, { status: 404 });
  if (host.id === user.id) return Response.json({ error: "Você já mora aí." }, { status: 400 });

  if (body?.action === "visit") {
    await db()`insert into lake_visits (visitor_id, host_id) values (${user.id}, ${host.id})`;
    await db()`update users set visits = visits + 1 where id = ${host.id}`;
  } else if (body?.action === "gift") {
    if (user.coins < GIFT_COST) {
      return Response.json({ error: `Presente custa ${GIFT_COST} conchas.` }, { status: 400 });
    }
    await db()`update users set coins = coins - ${GIFT_COST} where id = ${user.id}`;
    await db()`update users set coins = coins + ${GIFT_COST} where id = ${host.id}`;
    await db()`
      insert into lake_gifts (from_user, to_user, kind, message)
      values (${user.id}, ${host.id}, 'shell', ${String(body?.message ?? "").slice(0, 120) || null})
    `;
  } else {
    const inserted = (await db()`
      insert into lake_likes (from_user, to_user) values (${user.id}, ${host.id})
      on conflict (from_user, to_user) do nothing
      returning to_user
    `) as Array<{ to_user: number }>;
    if (inserted.length > 0) {
      await db()`update users set likes = likes + 1 where id = ${host.id}`;
    } else {
      await db()`delete from lake_likes where from_user = ${user.id} and to_user = ${host.id}`;
      await db()`update users set likes = greatest(0, likes - 1) where id = ${host.id}`;
    }
  }

  const refreshed = await getPlayerById(user.id);
  const awards = refreshed ? await grantAchievements(user.id, refreshed) : [];

  return Response.json({
    ok: true,
    player: awards.length ? await getPlayerById(user.id) : refreshed,
    likes: Number(
      ((await db()`select likes from users where id = ${host.id}`) as Array<{ likes: number }>)[0]?.likes ?? 0,
    ),
    awards,
  });
}
