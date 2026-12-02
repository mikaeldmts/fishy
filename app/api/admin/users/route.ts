import { z } from "zod";
import { db } from "@/lib/db";
import {
  GameError,
  handleRouteError,
  jsonError,
  jsonOk,
  logAdmin,
  parseJson,
  requireApiUser,
} from "@/lib/api";
import { adminExists } from "@/lib/admin";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const base = z.object({ action: z.string() });

const actionSchema = z.discriminatedUnion("action", [
  z.object({
    action: z.literal("grant"),
    userId: z.string().min(1),
    conchas: z.number().int().min(-1_000_000).max(1_000_000).optional(),
    perolas: z.number().int().min(-100_000).max(100_000).optional(),
  }),
  z.object({ action: z.literal("ban"), userId: z.string().min(1) }),
  z.object({ action: z.literal("unban"), userId: z.string().min(1) }),
  z.object({ action: z.literal("promote"), userId: z.string().min(1) }),
  z.object({ action: z.literal("demote"), userId: z.string().min(1) }),
  z.object({ action: z.literal("bootstrap"), nick: z.string().min(3).max(16) }),
]);

export async function GET(request: Request) {
  try {
    const guard = await requireApiUser({ admin: true });
    if (guard.response) return guard.response;

    const url = new URL(request.url);
    const q = (url.searchParams.get("q") ?? "").trim().slice(0, 40);

    const where = q
      ? { OR: [{ nick: { contains: q, mode: "insensitive" as const } }, { email: { contains: q, mode: "insensitive" as const } }] }
      : {};

    const [users, total] = await Promise.all([
      db.user.findMany({
        where,
        orderBy: { createdAt: "desc" },
        take: 50,
        select: {
          id: true,
          nick: true,
          email: true,
          avatarUrl: true,
          role: true,
          isBanned: true,
          level: true,
          conchas: true,
          perolas: true,
          characterId: true,
          createdAt: true,
          lastSeenAt: true,
          _count: { select: { catches: true, sessions: true, visitsReceived: true } },
        },
      }),
      db.user.count({ where }),
    ]);

    return jsonOk({ users, total, query: q });
  } catch (error) {
    return handleRouteError(error);
  }
}

export async function POST(request: Request) {
  try {
    const guard = await requireApiUser();
    if (guard.response) return guard.response;
    const author = guard.user;

    const parsed = await parseJson(request, base.pipe(actionSchema));
    if (parsed.response) return parsed.response;
    const payload = parsed.data;

    // bootstrap: só existe enquanto NÃO houver nenhum ADMIN no banco
    if (payload.action === "bootstrap") {
      if (await adminExists()) throw new GameError("Já existe um administrador.", 409);
      const target = await db.user.findUnique({ where: { nick: payload.nick } });
      if (!target) throw new GameError("Nenhum jogador com esse nick. Peça para ele criar a conta primeiro.", 404);

      const updated = await db.user.update({
        where: { id: target.id },
        data: { role: "ADMIN" },
        select: { id: true, nick: true, role: true },
      });
      await logAdmin(author.id, "admin.bootstrap", { targetId: target.id, nick: target.nick });
      return jsonOk({ user: updated, mensagem: `${target.nick} agora é administrador.` });
    }

    // todas as demais ações exigem ADMIN de verdade
    if (author.role !== "ADMIN") return jsonError("Acesso restrito à administração.", 403);

    if (payload.action === "grant") {
      const target = await db.user.findUnique({ where: { id: payload.userId } });
      if (!target) throw new GameError("Usuário não encontrado.", 404);

      const conchas = payload.conchas ?? 0;
      const perolas = payload.perolas ?? 0;
      if (target.conchas + conchas < 0) throw new GameError("Saldo de Conchas não pode ficar negativo.", 422);
      if (target.perolas + perolas < 0) throw new GameError("Saldo de Pérolas não pode ficar negativo.", 422);

      const updated = await db.user.update({
        where: { id: target.id },
        data: { conchas: { increment: conchas }, perolas: { increment: perolas } },
        select: { id: true, nick: true, conchas: true, perolas: true },
      });
      await logAdmin(author.id, "user.grant", { targetId: target.id, nick: target.nick, conchas, perolas });
      return jsonOk({ user: updated, mensagem: "Saldos ajustados." });
    }

    const target = await db.user.findUnique({ where: { id: payload.userId } });
    if (!target) throw new GameError("Usuário não encontrado.", 404);

    if (payload.action === "ban" || payload.action === "unban") {
      if (target.id === author.id) throw new GameError("Você não pode banir a si mesmo.", 422);
      if (target.role === "ADMIN") throw new GameError("Rebaixe o administrador antes de bani-lo.", 422);
      const isBanned = payload.action === "ban";
      const updated = await db.user.update({
        where: { id: target.id },
        data: { isBanned },
        select: { id: true, nick: true, isBanned: true },
      });
      await logAdmin(author.id, isBanned ? "user.ban" : "user.unban", { targetId: target.id, nick: target.nick });
      return jsonOk({ user: updated, mensagem: isBanned ? `${target.nick} banido.` : `${target.nick} liberado.` });
    }

    // promote / demote
    if (target.id === author.id) throw new GameError("Você não pode alterar o próprio cargo.", 422);

    if (payload.action === "demote") {
      if (target.role !== "ADMIN") throw new GameError("Esse jogador não é administrador.", 422);
      const admins = await db.user.count({ where: { role: "ADMIN" } });
      if (admins <= 1) throw new GameError("Precisa existir pelo menos um administrador.", 422);
    }

    const role = payload.action === "promote" ? "ADMIN" : "USER";
    const updated = await db.user.update({
      where: { id: target.id },
      data: { role },
      select: { id: true, nick: true, role: true },
    });
    await logAdmin(author.id, payload.action === "promote" ? "user.promote" : "user.demote", {
      targetId: target.id,
      nick: target.nick,
    });

    return jsonOk({
      user: updated,
      mensagem:
        payload.action === "promote" ? `${target.nick} agora é ADMIN.` : `${target.nick} voltou a ser jogador.`,
    });
  } catch (error) {
    return handleRouteError(error);
  }
}
