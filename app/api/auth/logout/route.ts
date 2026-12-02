import { db } from "@/lib/db";
import { destroySession, getCurrentUser } from "@/lib/auth";

export const dynamic = "force-dynamic";

export async function POST() {
  const user = await getCurrentUser();
  if (user) {
    await db()`delete from room_players where user_id = ${user.id}`;
  }
  await destroySession();
  return Response.json({ ok: true });
}
