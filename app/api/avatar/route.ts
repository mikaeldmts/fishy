import { getCurrentUser } from "@/lib/auth";
import { db } from "@/lib/db";
import { normalizeFigure } from "@/lib/habbo/figure";

export const dynamic = "force-dynamic";

const MAX_FIGURE_LENGTH = 320;

export async function GET() {
  const user = await getCurrentUser();
  if (!user) return Response.json({ error: "unauthorized" }, { status: 401 });

  return Response.json({
    figure: user.figure,
    coins: user.coins,
    fishCaught: user.fishCaught,
    bestFish: user.bestFish,
  });
}

export async function POST(request: Request) {
  const user = await getCurrentUser();
  if (!user) return Response.json({ error: "unauthorized" }, { status: 401 });

  const body = (await request.json().catch(() => null)) as { figure?: unknown } | null;
  if (typeof body?.figure !== "string" || !body.figure.trim()) {
    return Response.json({ error: "Figure inválida." }, { status: 400 });
  }
  if (body.figure.length > MAX_FIGURE_LENGTH) {
    return Response.json({ error: "Figure muito longa." }, { status: 400 });
  }

  const figure = normalizeFigure(body.figure);

  await db()`update users set figure = ${figure} where id = ${user.id}`;

  return Response.json({ figure, ok: true });
}
