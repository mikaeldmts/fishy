import { db } from "@/lib/db";
import { createSession, verifyPassword } from "@/lib/auth";

export const dynamic = "force-dynamic";

export async function POST(request: Request) {
  const body = (await request.json().catch(() => null)) as
    | { username?: string; password?: string }
    | null;

  const username = (body?.username ?? "").trim().toLowerCase();
  const password = body?.password ?? "";

  if (!username || !password) {
    return Response.json({ error: "Preencha o nick e a senha." }, { status: 400 });
  }

  const rows = await db()`
    select id, username_lower, password_hash
    from users
    where username_lower = ${username}
    limit 1
  `;
  const user = rows[0] as
    | { id: number; username_lower: string; password_hash: string }
    | undefined;

  if (!user || !verifyPassword(password, user.password_hash)) {
    return Response.json({ error: "Nick ou senha incorretos." }, { status: 401 });
  }

  await createSession(user.id);
  return Response.json({ ok: true });
}
