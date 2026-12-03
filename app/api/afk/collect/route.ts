import { getCurrentUser } from "@/lib/auth";
import { db } from "@/lib/db";
import { getPlayerById, type AfkDigest } from "@/lib/player";

export const dynamic = "force-dynamic";

/** Fecha o resumo de "enquanto você esteve fora" e devolve o que foi coletado. */
export async function POST() {
  const user = await getCurrentUser();
  if (!user) return Response.json({ error: "unauthorized" }, { status: 401 });

  const rows = (await db()`
    select afk_digest from users where id = ${user.id} limit 1
  `) as Array<{ afk_digest: AfkDigest | null }>;

  const digest = rows[0]?.afk_digest ?? null;

  await db()`
    update users set afk_digest = ${JSON.stringify(digest ? { ...digest, collected: true } : null)}::jsonb
    where id = ${user.id}
  `;

  return Response.json({ digest, player: await getPlayerById(user.id) });
}
