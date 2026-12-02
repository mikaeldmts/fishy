import { Prisma } from "@prisma/client";
import { z } from "zod";
import { createSession, hashPassword } from "@/lib/auth";
import { GameError, handleRouteError, jsonError, jsonOk, parseJson } from "@/lib/api";
import { db } from "@/lib/db";
import { isValidNick } from "@/lib/utils";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const schema = z.object({
  nick: z
    .string()
    .trim()
    .refine(isValidNick, "Nick deve ter 3 a 16 caracteres, começar com letra e usar apenas letras, números e _."),
  email: z.string().trim().toLowerCase().email("E-mail inválido.").max(160),
  password: z.string().min(8, "A senha precisa ter pelo menos 8 caracteres.").max(72),
});

export async function POST(request: Request) {
  try {
    const parsed = await parseJson(request, schema);
    if (parsed.response) return parsed.response;
    const { nick, email, password } = parsed.data;

    const taken = await db.user.findFirst({
      where: { OR: [{ nick }, { email }] },
      select: { nick: true, email: true },
    });
    if (taken?.nick === nick) throw new GameError("Esse nick já está em uso.", 409);
    if (taken?.email === email) throw new GameError("Já existe uma conta com esse e-mail.", 409);

    const user = await db.user.create({
      data: {
        nick,
        email,
        passwordHash: await hashPassword(password),
        house: { create: {} },
      },
      select: { id: true, nick: true },
    });

    await createSession(user.id);
    return jsonOk({ user });
  } catch (error) {
    if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2002") {
      return jsonError("Esse nick ou e-mail já está em uso.", 409);
    }
    return handleRouteError(error);
  }
}
