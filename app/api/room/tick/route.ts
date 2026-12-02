import { getCurrentUser } from "@/lib/auth";
import { db } from "@/lib/db";
import { processAfk } from "@/lib/afk";
import {
  isWalkable,
  ROOM_H,
  ROOM_W,
  spawnTile,
  type PlayerState,
  type Tile,
} from "@/lib/room";

export const dynamic = "force-dynamic";

type Body = {
  x?: number;
  y?: number;
  path?: unknown;
  pathAgeMs?: number;
  dir?: number;
  state?: string;
  fishAgeMs?: number | null;
  chat?: string | null;
};

const clamp = (value: number, min: number, max: number) => Math.min(max, Math.max(min, value));

export async function POST(request: Request) {
  const user = await getCurrentUser();
  if (!user) return Response.json({ error: "unauthorized" }, { status: 401 });

  const body = (await request.json().catch(() => null)) as Body | null;
  if (!body) return Response.json({ error: "bad request" }, { status: 400 });

  const spawn = spawnTile(user.id);
  const rawX = Number(body.x);
  const rawY = Number(body.y);
  const valid = Number.isInteger(rawX) && Number.isInteger(rawY) && rawX >= 0 && rawX < ROOM_W && rawY >= 0 && rawY < ROOM_H;
  const x = valid ? rawX : spawn.x;
  const y = valid ? rawY : spawn.y;

  const rawPath = Array.isArray(body.path) ? body.path.slice(0, 48) : [];
  const path: Tile[] = [];
  for (const entry of rawPath) {
    if (!entry || typeof entry !== "object") continue;
    const tileX = Number((entry as Tile).x);
    const tileY = Number((entry as Tile).y);
    if (!Number.isInteger(tileX) || !Number.isInteger(tileY)) continue;
    if (!isWalkable(tileX, tileY)) continue;
    path.push({ x: tileX, y: tileY });
  }

  const pathAgeMs = clamp(Number(body.pathAgeMs) || 0, 0, 120000);
  const state: PlayerState = body.state === "fish" ? "fish" : body.state === "walk" ? "walk" : "idle";
  const fishAgeMs = clamp(Number(body.fishAgeMs) || 0, 0, 120000);
  const dir = clamp(Math.round(Number(body.dir) || 4), 0, 7);
  const chat =
    typeof body.chat === "string"
      ? body.chat.replace(/[\u0000-\u001f\u007f]/g, " ").trim().slice(0, 70) || null
      : null;
  const hasChat = chat !== null;

  await db()`
    insert into room_players (user_id, x, y, path, path_at, dir, state, fish_at, chat, chat_at, last_seen)
    values (
      ${user.id},
      ${x},
      ${y},
      ${JSON.stringify(path)}::jsonb,
      now() - make_interval(secs => ${pathAgeMs / 1000}::float8),
      ${dir},
      ${state},
      case when ${state} = 'fish' then now() - make_interval(secs => ${fishAgeMs / 1000}::float8) else null end,
      ${chat},
      case when ${hasChat}::boolean then now() else null end,
      now()
    )
    on conflict (user_id) do update set
      x = excluded.x,
      y = excluded.y,
      path = excluded.path,
      path_at = case when room_players.path is distinct from excluded.path then excluded.path_at else room_players.path_at end,
      dir = excluded.dir,
      state = excluded.state,
      fish_at = case
        when excluded.state = 'fish' and room_players.state is distinct from 'fish' then excluded.fish_at
        when excluded.state = 'fish' then room_players.fish_at
        else null
      end,
      chat = case when ${hasChat}::boolean then excluded.chat else room_players.chat end,
      chat_at = case when ${hasChat}::boolean then now() else room_players.chat_at end,
      last_seen = now()
  `;

  await processAfk();

  if (Math.random() < 0.1) {
    await db()`delete from room_players where last_seen < now() - interval '20 seconds' and user_id not in (select id from users where afk_fishing = true)`;
  }

  const rows = await db()`
    select
      p.user_id as id,
      u.username,
      u.look,
      u.fish_caught as "fishCaught",
      p.x,
      p.y,
      p.path,
      p.dir,
      p.state,
      p.chat,
      (extract(epoch from (now() - p.path_at)) * 1000)::float8 as "pathAgeMs",
      case when p.fish_at is null then null else (extract(epoch from (now() - p.fish_at)) * 1000)::float8 end as "fishAgeMs",
      case when p.chat_at is null then null else (extract(epoch from (now() - p.chat_at)) * 1000)::float8 end as "chatAgeMs",
      case when p.chat_at is null then null else (extract(epoch from p.chat_at) * 1000)::float8 end as "chatAt"
    from room_players p
    join users u on u.id = p.user_id
    where p.last_seen > now() - interval '20 seconds'
    order by p.user_id
  `;

  return Response.json({
    players: rows.map((row) => ({
      ...row,
      pathAgeMs: Number((row as { pathAgeMs: unknown }).pathAgeMs) || 0,
      fishAgeMs:
        (row as { fishAgeMs: unknown }).fishAgeMs === null
          ? null
          : Number((row as { fishAgeMs: unknown }).fishAgeMs) || 0,
      chatAgeMs:
        (row as { chatAgeMs: unknown }).chatAgeMs === null
          ? null
          : Number((row as { chatAgeMs: unknown }).chatAgeMs) || 0,
      chatAt:
        (row as { chatAt: unknown }).chatAt === null
          ? null
          : Number((row as { chatAt: unknown }).chatAt) || 0,
    })),
  });
}
