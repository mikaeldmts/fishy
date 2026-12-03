import { getCurrentUser } from "@/lib/auth";
import { processAfkSafe } from "@/lib/afk";
import { collectiveEvent, getPlayerById, grantAchievements, lakeGhosts } from "@/lib/player";

export const dynamic = "force-dynamic";

/** Chamado enquanto o jogador está com AFK ligado na aba aberta. */
export async function GET() {
  const user = await getCurrentUser();
  if (!user) return Response.json({ error: "unauthorized" }, { status: 401 });

  await processAfkSafe(user.id);

  const player = await getPlayerById(user.id);
  const awards = player ? await grantAchievements(user.id, player) : [];

  return Response.json({
    player: awards.length ? await getPlayerById(user.id) : player,
    awards,
    ghosts: await lakeGhosts(user.id),
    event: await collectiveEvent(),
    serverTime: new Date().toISOString(),
  });
}
