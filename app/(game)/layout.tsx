import Link from "next/link";
import { getSessionUser } from "@/lib/auth";
import { HUD } from "@/components/game/HUD";
import { PageTransition } from "@/components/game/PageTransition";
import { BrandMark } from "@/components/ui/icons";
import { xpForNextLevel } from "@/lib/fishing";
import { vitalsFrom } from "@/lib/vitals";

export const dynamic = "force-dynamic";

export default async function GameLayout({ children }: { children: React.ReactNode }) {
  const user = await getSessionUser();

  if (!user) {
    return (
      <div className="game-shell flex min-h-screen flex-col">
        <header className="relative z-20 border-b border-white/10 bg-[#07060d]/75 backdrop-blur-xl">
          <div className="mx-auto flex max-w-6xl items-center justify-between gap-3 px-4 py-3">
            <Link href="/" className="flex items-center gap-2 font-display text-lg font-extrabold tracking-[0.16em] text-cream">
              <BrandMark size={34} /> FISHY
            </Link>
            <div className="flex items-center gap-2">
              <Link href="/ranking" className="pixel-btn pixel-btn-ghost pixel-btn-sm">
                Ranking
              </Link>
              <Link href="/sign-in" className="pixel-btn pixel-btn-gold pixel-btn-sm">
                Entrar para jogar
              </Link>
            </div>
          </div>
        </header>
        <main className="relative z-10 mx-auto w-full max-w-6xl flex-1 px-3 py-6 sm:px-5">{children}</main>
      </div>
    );
  }

  const xp = xpForNextLevel(user.xp);
  const vitals = vitalsFrom(user);

  return (
    <div className="game-shell flex min-h-screen flex-col">
      <HUD
        nick={user.nick}
        conchas={user.conchas}
        perolas={user.perolas}
        level={user.level}
        xpPct={xp.pct}
        xpFalta={xp.falta}
        isAdmin={user.role === "ADMIN"}
        characterId={user.characterId}
        skinId={user.skinId}
        hunger={vitals.hunger}
        health={vitals.health}
      />
      <main className="relative z-10 mx-auto w-full max-w-7xl flex-1 px-3 pb-24 pt-4 sm:px-5 sm:pb-8 sm:pt-6">
        <PageTransition>{children}</PageTransition>
      </main>
    </div>
  );
}
