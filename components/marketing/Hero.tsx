import Link from "next/link";
import { LakeScene } from "./LakeScene";
import { Badge } from "@/components/ui/Badge";
import { Avatar } from "@/components/game/Avatar";

export function Hero({ signedIn }: { signedIn: boolean }) {
  return (
    <section className="relative overflow-hidden">
      <div
        className="pointer-events-none absolute left-1/2 top-[-320px] h-[620px] w-[620px] -translate-x-1/2 rounded-full bg-water-500/20 blur-[140px]"
        aria-hidden
      />
      <div
        className="pointer-events-none absolute -left-32 top-40 h-[420px] w-[420px] rounded-full bg-blush-400/10 blur-[130px]"
        aria-hidden
      />
      <div
        className="pointer-events-none absolute -right-24 top-24 h-[420px] w-[420px] rounded-full bg-sky-400/10 blur-[130px]"
        aria-hidden
      />
      <div
        className="pointer-events-none absolute inset-0 opacity-[0.05]"
        style={{
          backgroundImage:
            "linear-gradient(to right, #fff 1px, transparent 1px), linear-gradient(to bottom, #fff 1px, transparent 1px)",
          backgroundSize: "48px 48px",
          maskImage: "radial-gradient(ellipse at center, black 30%, transparent 75%)",
          WebkitMaskImage: "radial-gradient(ellipse at center, black 30%, transparent 75%)",
        }}
        aria-hidden
      />
      <div className="starfield absolute inset-0 opacity-50" aria-hidden />

      <div className="relative mx-auto grid max-w-6xl items-center gap-10 px-4 pb-20 pt-16 sm:px-6 lg:grid-cols-[1.05fr_1fr] lg:pb-24 lg:pt-20">
        <div>
          <div className="mb-5 flex flex-wrap items-center gap-2">
            <Badge tone="gold">Idle & social</Badge>
            <Badge tone="water">Avatares fofos</Badge>
            <Badge tone="leaf">Zero pay-to-win</Badge>
          </div>

          <h1 className="font-display text-5xl font-extrabold leading-[0.95] tracking-tight text-ink sm:text-6xl lg:text-7xl">
            Fishy
            <span className="mt-2 block bg-gradient-to-r from-blush-300 via-water-300 to-sky-300 bg-clip-text text-2xl font-semibold tracking-[0.32em] text-transparent sm:text-3xl">
              LAGO&nbsp;IDLE
            </span>
          </h1>

          <p className="mt-6 max-w-xl text-base leading-relaxed text-ink/65 sm:text-lg">
            Monte um avatar fofinho, equipe uma das <strong className="text-ink">27 skins</strong> e deixe a vara
            na água. Quando voltar, a rede calculou cada arremesso: peixes, tesouros e Pérolas de conquista — com
            até 50 pescadores na beira do lago coletivo.
          </p>

          <div className="mt-8 flex flex-wrap items-center gap-3">
            <Link
              href={signedIn ? "/lake" : "/sign-up"}
              className="pixel-btn pixel-btn-primary px-6 py-3 text-base"
            >
              {signedIn ? "Voltar ao meu lago" : "Criar meu avatar"}
            </Link>
            <Link href="/ranking" className="pixel-btn pixel-btn-ghost px-5 py-3">
              Ver ranking
            </Link>
          </div>

          <dl className="mt-10 grid max-w-lg grid-cols-3 gap-3 text-center">
            {[
              { k: "27", v: "skins fofas" },
              { k: "8", v: "avatares" },
              { k: "50", v: "vagas no coletivo" },
            ].map((item) => (
              <div
                key={item.v}
                className="rounded-2xl border border-white/10 bg-white/[0.03] px-2 py-3 transition hover:border-water-400/30"
              >
                <dt className="font-display text-2xl text-water-200">{item.k}</dt>
                <dd className="mt-1 text-[11px] uppercase tracking-widest text-ink/45">{item.v}</dd>
              </div>
            ))}
          </dl>

          <div className="mt-8 flex items-center gap-3">
            <div className="flex -space-x-2">
              {["clasico", "algodao", "estelar", "gatinho", "sereia"].map((skin) => (
                <Avatar
                  key={skin}
                  characterId={skin === "estelar" ? "amy" : skin === "gatinho" ? "taro" : skin === "sereia" ? "dio" : "lira"}
                  skinId={skin}
                  size={34}
                />
              ))}
            </div>
            <p className="text-[11px] leading-snug text-ink/45">
              skins equipáveis de verdade:
              <br />
              bonequinhas grandes, olhos grandes e muito blush.
            </p>
          </div>
        </div>

        <div className="relative">
          <div className="panel overflow-hidden p-2">
            <div className="flex items-center gap-1.5 px-1 pb-2 pl-1">
              <span className="h-2.5 w-2.5 rounded-full bg-coral-500" />
              <span className="h-2.5 w-2.5 rounded-full bg-gold-400" />
              <span className="h-2.5 w-2.5 rounded-full bg-leaf-400" />
              <span className="ml-2 font-display text-[10px] uppercase tracking-[0.3em] text-ink/40">
                fishy — lago da lira
              </span>
            </div>
            <div className="relative">
              <LakeScene className="rounded-xl" variant="noite" level={4} />
              <div className="absolute bottom-3 left-3 flex items-center gap-2 rounded-full border border-white/15 bg-[#05040a]/70 px-2 py-1 backdrop-blur-md">
                <div className="flex -space-x-2">
                  {[
                    { c: "nina", s: "junina" },
                    { c: "amy", s: "sakura" },
                    { c: "dio", s: "sereia" },
                    { c: "bibi", s: "jardim" },
                  ].map((who) => (
                    <Avatar key={who.s} characterId={who.c} skinId={who.s} size={26} />
                  ))}
                </div>
                <span className="pr-1 font-display text-[10px] uppercase tracking-[0.14em] text-ink/60">
                  +48 na beira
                </span>
              </div>
            </div>
            <div className="flex items-center justify-between gap-2 px-2 py-2 font-display text-[11px] uppercase tracking-widest text-ink/45">
              <span>🐚 12.480 conchas</span>
              <span>💎 142 pérolas</span>
              <span className="text-gold-300">vara ativa</span>
            </div>
          </div>
          <div className="pointer-events-none absolute -right-3 -top-4 animate-bob rounded-2xl border border-white/15 bg-[#121020] px-3 py-1 font-display text-xs text-ink shadow-[0_16px_30px_-18px_#000]">
            + Tridente Antigo!
          </div>
        </div>
      </div>
    </section>
  );
}
