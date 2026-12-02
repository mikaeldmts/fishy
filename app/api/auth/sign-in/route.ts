import { z } from "zod";
import { createSession, verifyPassword } from "@/lib/auth";
import { handleRouteError, jsonError, jsonOk, parseJson } from "@/lib/api";
import { db } from "@/lib/db";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const schema = z.object({
  email: z.string().trim().toLowerCase().email("E-mail inválido.").max(160),
  password: z.string().min(1, "Informe a senha.").max(72),
});

export async function POST(request: Request) {
  try {
    const parsed = await parseJson(request, schema);
    if (parsed.response) return parsed.response;
    const { email, password } = parsed.data;

    const user = await db.user.findUnique({
      where: { email },
      select: { id: true, nick: true, passwordHash: true, isBanned: true },
    });

    if (!user || !(await verifyPassword(password, user.passwordHash))) {
      return jsonError("E-mail ou senha inválidos.", 401);
    }
    if (user.isBanned) {
      return jsonError("Sua conta está suspensa.", 403);
    }

    await createSession(user.id);
    return jsonOk({ user: { nick: user.nick } });
  } catch (error) {
    return handleRouteError(error);
  }
}
