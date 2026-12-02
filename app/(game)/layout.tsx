import Link from "next/link";
import { getSessionUser } from "@/lib/auth";
import { HUD } from "@/components/game/HUD";
import { xpForNextLevel } from "@/lib/fishing";

export const dynamic = "force-dynamic";

export default async function GameLayout({ children }: { children: React.ReactNode }) {
  const user = await getSessionUser();

  if (!user) {
    return (
      <div className="flex min-h-screen flex-col">
        <header className="border-b-[3px] border-ink/20 bg-sand-100/95">
          <div className="mx-auto flex max-w-6xl items-center justify-between gap-3 px-4 py-3">
            <Link href="/" className="flex items-center gap-2 font-display text-xl">
              <span aria-hidden>🎣</span> Fishy
            </Link>
            <div className="flex items-center gap-2">
              <Link href="/ranking" className="pixel-btn pixel-btn-ghost pixel-btn-sm">
                Ranking
              </Link>
              <Link href="/sign-in" className="pixel-btn pixel-btn-water pixel-btn-sm">
                Entrar para jogar
              </Link>
            </div>
          </div>
        </header>
        <main className="mx-auto w-full max-w-6xl flex-1 px-3 py-6 sm:px-5">{children}</main>
      </div>
    );
  }

  const xp = xpForNextLevel(user.xp);

  return (
    <div className="flex min-h-screen flex-col pb-16 md:pb-0">
      <HUD
        nick={user.nick}
        conchas={user.conchas}
        perolas={user.perolas}
        level={user.level}
        xpPct={xp.pct}
        xpFalta={xp.falta}
        isAdmin={user.role === "ADMIN"}
      />
      <main className="mx-auto w-full max-w-6xl flex-1 px-3 py-4 sm:px-5 sm:py-6">{children}</main>
    </div>
  );
}
