import { db } from "@/lib/db";
import { createSession, hashPassword } from "@/lib/auth";
import { lookFromUsername } from "@/lib/avatar";

export const dynamic = "force-dynamic";

const NICK_RE = /^[A-Za-z0-9_-]{3,14}$/;

export async function POST(request: Request) {
  const body = (await request.json().catch(() => null)) as
    | { username?: string; password?: string }
    | null;

  const username = (body?.username ?? "").trim();
  const password = body?.password ?? "";

  if (!NICK_RE.test(username)) {
    return Response.json(
      { error: "O nick precisa ter de 3 a 14 caracteres, só letras, números, _ ou -." },
      { status: 400 },
    );
  }
  if (password.length < 4) {
    return Response.json({ error: "A senha precisa ter pelo menos 4 caracteres." }, { status: 400 });
  }
  if (password.length > 72) {
    return Response.json({ error: "Senha muito longa." }, { status: 400 });
  }

  const look = lookFromUsername(username);

  try {
    const rows = await db()`
      insert into users (username, username_lower, password_hash, look)
      values (${username}, ${username.toLowerCase()}, ${hashPassword(password)}, ${JSON.stringify(look)}::jsonb)
      returning id
    `;
    const id = (rows[0] as { id: number }).id;
    await createSession(id);
    return Response.json({ ok: true, username });
  } catch (error) {
    const message = error instanceof Error ? error.message : "";
    if (message.includes("users_username_lower_key")) {
      return Response.json({ error: "Esse nick já está em uso. Escolha outro." }, { status: 409 });
    }
    console.error("register failed", message);
    return Response.json({ error: "Não deu para criar a conta agora. Tente de novo." }, { status: 500 });
  }
}
