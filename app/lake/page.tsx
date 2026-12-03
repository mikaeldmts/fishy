import { redirect } from "next/navigation";
import Game from "@/components/game/Game";
import { processAfkSafe } from "@/lib/afk";
import { getCurrentUser, getInventory } from "@/lib/auth";

export const dynamic = "force-dynamic";

export default async function LakePage() {
  await processAfkSafe();

  const user = await getCurrentUser();
  if (!user) redirect("/login");

  const inventory = await getInventory(user.id).catch(() => []);

  return <Game me={user} backpack={inventory} />;
}
