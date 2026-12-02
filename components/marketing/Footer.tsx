import Link from "next/link";

export function Footer() {
  return (
    <footer className="border-t-[3px] border-ink/20 bg-sand-200/70">
      <div className="mx-auto flex max-w-6xl flex-col gap-6 px-4 py-10 sm:px-6 md:flex-row md:items-start md:justify-between">
        <div className="max-w-sm">
          <div className="flex items-center gap-2 font-display text-xl">
            <span aria-hidden>🎣</span> Fishy
          </div>
          <p className="mt-2 text-sm leading-relaxed text-ink/70">
            Um jogo de pesca idle social em pixel art. Feito para quem gosta de voltar em casa e encontrar
            peixe na rede. Nunca vende vantagem por dinheiro real.
          </p>
        </div>

        <nav className="grid grid-cols-2 gap-x-10 gap-y-2 text-sm md:grid-cols-3" aria-label="Rodapé">
          <Link href="/" className="text-ink/70 hover:text-ink">Início</Link>
          <Link href="/ranking" className="text-ink/70 hover:text-ink">Ranking</Link>
          <Link href="/lake" className="text-ink/70 hover:text-ink">Meu lago</Link>
          <Link href="/shop" className="text-ink/70 hover:text-ink">Loja</Link>
          <Link href="/inventory" className="text-ink/70 hover:text-ink">Inventário</Link>
          <Link href="/sign-in" className="text-ink/70 hover:text-ink">Entrar</Link>
        </nav>
      </div>
      <div className="border-t-2 border-ink/10 px-4 py-4 text-center text-xs text-ink/50">
        Fishy · pesque com paciência · {new Date().getFullYear()}
      </div>
    </footer>
  );
}
