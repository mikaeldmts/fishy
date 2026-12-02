import Link from "next/link";
import { Footer } from "@/components/marketing/Footer";

export default function MarketingLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="flex min-h-screen flex-col">
      <header className="sticky top-0 z-40 border-b border-white/10 bg-[#07060d]/75 backdrop-blur-xl">
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-4 px-4 py-3 sm:px-6">
          <Link href="/" className="flex items-center gap-2 font-display text-xl font-extrabold tracking-[0.12em]">
            <span
              aria-hidden
              className="grid h-8 w-8 place-items-center rounded-xl border border-white/15 bg-gradient-to-br from-blush-400 to-water-500 text-sm shadow-[0_0_24px_-6px_#a78bfa]"
            >
              🎣
            </span>
            Fishy
          </Link>

          <nav className="hidden items-center gap-6 text-sm font-semibold text-ink/60 sm:flex" aria-label="Principal">
            <Link href="/#como-jogar" className="hover:text-ink">Como jogar</Link>
            <Link href="/#personagens" className="hover:text-ink">Personagens</Link>
            <Link href="/ranking" className="hover:text-ink">Ranking</Link>
          </nav>

          <div className="flex items-center gap-2">
            <Link href="/sign-in" className="pixel-btn pixel-btn-ghost pixel-btn-sm">
              Entrar
            </Link>
            <Link href="/lake" className="pixel-btn pixel-btn-primary pixel-btn-sm">
              Jogar
            </Link>
          </div>
        </div>
      </header>

      <main className="flex-1">{children}</main>
      <Footer />
    </div>
  );
}
