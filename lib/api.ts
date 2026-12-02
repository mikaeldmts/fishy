import { NextResponse } from "next/server";
import type { Prisma } from "@prisma/client";
import type { ZodSchema } from "zod";
import { db } from "./db";
import { getSessionUser, type SessionUser } from "./auth";

/** Erro de jogo com status HTTP (mensagens seguras para o cliente). */
export class GameError extends Error {
  status: number;
  constructor(message: string, status = 400) {
    super(message);
    this.name = "GameError";
    this.status = status;
  }
}

export function jsonOk<T>(data: T, status = 200): NextResponse {
  return NextResponse.json({ ok: true, ...data }, { status });
}

export function jsonError(message: string, status = 400): NextResponse {
  return NextResponse.json({ ok: false, error: message }, { status });
}

type UserGuard =
  | { user: SessionUser; response?: undefined }
  | { user?: undefined; response: NextResponse };

/**
 * Guard de API: exige login (e opcionalmente ADMIN) direto no backend.
 * Nunca confia em nada vindo do cliente.
 */
export async function requireApiUser(options: { admin?: boolean } = {}): Promise<UserGuard> {
  const user = await getSessionUser();
  if (!user) return { response: jsonError("Você precisa entrar para jogar.", 401) };
  if (user.isBanned) return { response: jsonError("Sua conta está suspensa.", 403) };
  if (options.admin && user.role !== "ADMIN") {
    return { response: jsonError("Acesso restrito à administração.", 403) };
  }
  return { user };
}

export async function parseJson<T>(
  request: Request,
  schema: ZodSchema<T>,
): Promise<{ data: T; response?: undefined } | { data?: undefined; response: NextResponse }> {
  let raw: unknown;
  try {
    raw = await request.json();
  } catch {
    return { response: jsonError("Corpo da requisição inválido.", 400) };
  }
  const parsed = schema.safeParse(raw);
  if (!parsed.success) {
    const first = parsed.error.issues[0];
    return { response: jsonError(first?.message ?? "Dados inválidos.", 422) };
  }
  return { data: parsed.data };
}

/** Converte exceções em resposta segura (nunca vaza stack/segredo). */
export function handleRouteError(error: unknown): NextResponse {
  if (error instanceof GameError) return jsonError(error.message, error.status);
  console.error("[api]", error);
  return jsonError("Algo escapou da rede. Tente novamente.", 500);
}

/** Log de auditoria do admin. */
export async function logAdmin(
  adminId: string,
  acao: string,
  detalhes: Prisma.InputJsonValue = {},
): Promise<void> {
  try {
    await db.adminLog.create({ data: { adminId, acao, detalhes } });
  } catch (error) {
    console.error("[admin-log]", error);
  }
}
