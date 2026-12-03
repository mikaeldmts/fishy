import { redirect } from "next/navigation";
import Game from "@/components/game/Game";
import { processAfkSafe } from "@/lib/afk";
import { getCurrentUser, getInventory } from "@/lib/auth";
import { achievementBoard, collectiveEvent, getPlayerById, lakeGhosts } from "@/lib/player";

export const dynamic = "force-dynamic";

export default async function LakePage() {
  const user = await getCurrentUser();
  if (!user) redirect("/login");

  // credita o tempo offline do próprio jogador antes de renderizar
  await processAfkSafe(user.id);

  const player = await getPlayerById(user.id);
  if (!player) redirect("/login");

  const [inventory, ghosts, event, board] = await Promise.all([
    getInventory(player.id).catch(() => []),
    lakeGhosts(player.id).catch(() => []),
    collectiveEvent().catch(() => null),
    achievementBoard(player.id, player).catch(() => []),
  ]);

  return (
    <Game
      me={player}
      backpack={inventory}
      ghosts={ghosts}
      event={
        event ?? {
          active: true,
          players: 1,
          golden: false,
          boss: false,
          startsAt: new Date().toISOString(),
          endsAt: new Date(Date.now() + 48 * 3_600_000).toISOString(),
          capacity: 50,
          contributors: [],
          totalFish: 0,
        }
      }
      achievements={board}
    />
  );
}
