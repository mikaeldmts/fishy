import Link from "next/link";
import { Footer } from "@/components/marketing/Footer";

export default function MarketingLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="flex min-h-screen flex-col">
      <header className="sticky top-0 z-40 border-b-[3px] border-ink/20 bg-sand-100/95 backdrop-blur">
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-4 px-4 py-3 sm:px-6">
          <Link href="/" className="flex items-center gap-2 font-display text-xl">
            <span
              aria-hidden
              className="grid h-8 w-8 place-items-center rounded-pixel border-[3px] border-ink bg-water-500 text-sm text-cream shadow-pixel-sm"
            >
              🎣
            </span>
            Fishy
          </Link>

          <nav className="hidden items-center gap-6 text-sm font-semibold text-ink/75 sm:flex" aria-label="Principal">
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
