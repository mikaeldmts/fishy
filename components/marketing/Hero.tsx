import Link from "next/link";
import { LakeScene } from "./LakeScene";
import { Badge } from "@/components/ui/Badge";

export function Hero({ signedIn }: { signedIn: boolean }) {
  return (
    <section className="relative overflow-hidden bg-gradient-to-b from-night via-deep to-water-700 text-cream">
      <div className="starfield absolute inset-0 opacity-70" aria-hidden />
      <div className="absolute inset-x-0 bottom-0 h-16 water-strip opacity-60" aria-hidden />

      <div className="relative mx-auto grid max-w-6xl items-center gap-10 px-4 pb-20 pt-16 sm:px-6 lg:grid-cols-[1.05fr_1fr] lg:pb-24 lg:pt-20">
        <div>
          <div className="mb-5 flex flex-wrap items-center gap-2">
            <Badge tone="gold">Idle & social</Badge>
            <Badge tone="water">Pixel art</Badge>
            <Badge tone="leaf">Zero pay-to-win</Badge>
          </div>

          <h1 className="font-display text-5xl leading-[0.95] text-cream text-shadow-pixel sm:text-6xl lg:text-7xl">
            Fishy
            <span className="block text-2xl font-normal tracking-[0.35em] text-gold-300 sm:text-3xl">
              LAGO&nbsp;IDLE
            </span>
          </h1>

          <p className="mt-6 max-w-xl text-base leading-relaxed text-water-100/90 sm:text-lg">
            Deixe a vara na água e vá viver sua vida. Quando voltar, o backend calcula cada arremesso:
            peixes, tesouros estilo Minecraft e Pérolas de conquista. Sua casinha cresce, seu lago muda de
            bioma e até 49 fantasmas pescam ao seu lado no lago coletivo.
          </p>

          <div className="mt-8 flex flex-wrap items-center gap-3">
            <Link
              href={signedIn ? "/lake" : "/sign-up"}
              className="pixel-btn pixel-btn-gold px-6 py-3 text-base"
            >
              {signedIn ? "Voltar ao meu lago" : "Criar minha casinha"}
            </Link>
            <Link href="/ranking" className="pixel-btn pixel-btn-ghost px-5 py-3">
              Ver ranking
            </Link>
          </div>

          <dl className="mt-10 grid max-w-lg grid-cols-3 gap-3 text-center">
            {[
              { k: "60", v: "itens iniciais" },
              { k: "4", v: "personagens" },
              { k: "50", v: "vagas no coletivo" },
            ].map((item) => (
              <div key={item.v} className="rounded-pixel border-2 border-water-300/30 bg-night/40 px-2 py-3">
                <dt className="font-display text-2xl text-gold-300">{item.k}</dt>
                <dd className="mt-1 text-[11px] uppercase tracking-widest text-water-100/70">{item.v}</dd>
              </div>
            ))}
          </dl>
        </div>

        <div className="relative">
          <div className="pixel-panel overflow-hidden bg-night p-2 shadow-[0_12px_0_0_rgba(8,22,29,0.55)]">
            <div className="flex items-center gap-1.5 border-b-2 border-ink/40 pb-2 pl-1">
              <span className="h-2.5 w-2.5 rounded-full bg-coral-500" />
              <span className="h-2.5 w-2.5 rounded-full bg-gold-400" />
              <span className="h-2.5 w-2.5 rounded-full bg-leaf-400" />
              <span className="ml-2 font-display text-[10px] uppercase tracking-[0.3em] text-water-100/50">
                fishy — lago da lira
              </span>
            </div>
            <LakeScene className="rounded-[2px]" variant="noite" level={4} />
            <div className="flex items-center justify-between gap-2 px-2 py-2 font-display text-[11px] uppercase tracking-widest text-water-100/70">
              <span>🐚 12.480 conchas</span>
              <span>💎 142 pérolas</span>
              <span className="text-gold-300">vara ativa</span>
            </div>
          </div>
          <div className="pointer-events-none absolute -right-3 -top-4 animate-bob rounded-pixel border-[3px] border-ink bg-cream px-3 py-1 font-display text-xs text-ink shadow-pixel">
            + Tridente Antigo!
          </div>
        </div>
      </div>
    </section>
  );
}
