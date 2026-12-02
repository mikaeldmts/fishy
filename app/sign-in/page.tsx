import Link from "next/link";
import { AuthForm } from "@/components/auth/AuthForm";
import { LakeScene } from "@/components/marketing/LakeScene";
import { Avatar } from "@/components/game/Avatar";
import { Badge } from "@/components/ui/Badge";

export const metadata = { title: "Entrar" };

export default function SignInPage() {
  return (
    <div className="relative grid min-h-screen overflow-hidden lg:grid-cols-[1fr_1.1fr]">
      <div
        className="pointer-events-none absolute -left-24 top-[-160px] h-[420px] w-[420px] rounded-full bg-water-500/20 blur-[130px]"
        aria-hidden
      />
      <div className="relative flex flex-col justify-center px-6 py-12">
        <Link href="/" className="mb-8 flex items-center gap-2 font-display text-xl font-extrabold tracking-[0.12em]">
          <span
            aria-hidden
            className="grid h-9 w-9 place-items-center rounded-xl border border-white/15 bg-gradient-to-br from-blush-400 to-water-500"
          >
            🎣
          </span>
          Fishy
        </Link>

        <div className="mb-5 flex flex-wrap gap-2">
          <Badge tone="water">avatares fofos</Badge>
          <Badge tone="gold">27 skins</Badge>
          <Badge tone="leaf">zero pay-to-win</Badge>
        </div>
        <h1 className="text-3xl leading-tight">Bom te ver de novo, pescador.</h1>
        <p className="mt-2 max-w-sm text-sm leading-relaxed text-ink/55">
          Entre para coletar o que ficou na rede, vender no mercado e visitar os lagos dos vizinhos.
        </p>

        <div className="mt-6 flex items-center gap-3">
          <div className="flex -space-x-2">
            {["clasico", "algodao", "gatinho", "estrelar"].map((skin) => (
              <Avatar
                key={skin}
                characterId={skin === "gatinho" ? "taro" : "lira"}
                skinId={skin === "estrelar" ? "estelar" : skin}
                size={36}
              />
            ))}
          </div>
          <p className="text-[11px] leading-snug text-ink/40">
            vista seu avatar
            <br />e volte pro deck.
          </p>
        </div>

        <div className="mt-8">
          <AuthForm mode="sign-in" />
        </div>
      </div>

      <div className="relative hidden items-end bg-[#08070f] p-8 lg:flex">
        <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(600px_400px_at_70%_10%,rgba(139,92,246,.2),transparent_70%)]" aria-hidden />
        <div className="relative w-full overflow-hidden rounded-2xl border border-white/10 p-2 shadow-[0_30px_60px_-30px_#000]">
          <LakeScene variant="noite" level={5} className="rounded-xl" />
          <div className="flex items-center justify-between px-2 py-2 text-[10px] uppercase tracking-[0.24em] text-ink/40">
            <span>lago da lira</span>
            <span className="text-gold-300">vara na água</span>
          </div>
        </div>
      </div>
    </div>
  );
}
