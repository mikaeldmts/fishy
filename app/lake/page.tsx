import { redirect } from "next/navigation";
import Game from "@/components/game/Game";
import { getCurrentUser } from "@/lib/auth";

export const dynamic = "force-dynamic";

export default async function LakePage() {
  const user = await getCurrentUser();
  if (!user) redirect("/login");

  return <Game me={user} />;
}
