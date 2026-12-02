import Link from "next/link";
import { AuthForm } from "@/components/auth/AuthForm";
import { LakeScene } from "@/components/marketing/LakeScene";
import { Avatar } from "@/components/game/Avatar";
import { Badge } from "@/components/ui/Badge";

export const metadata = { title: "Criar conta" };

const destaques = [
  { titulo: "Avatar fofinho", texto: "Cabeça grande, olhos grandes e muito blush.", skin: "algodao" },
  { titulo: "27 skins", texto: "De patinho de borracha a aurora boreal.", skin: "sereia" },
  { titulo: "Pesca idle", texto: "Feche a aba; a rede continua trabalhando.", skin: "estelar" },
];

export default function SignUpPage() {
  return (
    <div className="relative grid min-h-screen overflow-hidden lg:grid-cols-[1.1fr_1fr]">
      <div className="relative hidden items-end bg-[#08070f] p-8 lg:flex">
        <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(600px_400px_at_30%_10%,rgba(240,171,252,.14),transparent_70%)]" aria-hidden />
        <div className="relative w-full space-y-4">
          <div className="overflow-hidden rounded-2xl border border-white/10 p-2 shadow-[0_30px_60px_-30px_#000]">
            <LakeScene variant="lago" level={4} className="rounded-xl" />
          </div>
          <ul className="grid gap-2 sm:grid-cols-3">
            {destaques.map((item) => (
              <li key={item.titulo} className="tile flex flex-col items-center p-3 text-center">
                <Avatar characterId="lira" skinId={item.skin} size={44} />
                <p className="mt-2 font-display text-[13px] text-ink">{item.titulo}</p>
                <p className="text-[10px] leading-snug text-ink/45">{item.texto}</p>
              </li>
            ))}
          </ul>
        </div>
      </div>

      <div className="relative flex flex-col justify-center px-6 py-12">
        <div
          className="pointer-events-none absolute -right-24 top-[-160px] h-[420px] w-[420px] rounded-full bg-blush-400/15 blur-[130px]"
          aria-hidden
        />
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
          <Badge tone="water">grátis</Badge>
          <Badge tone="gold">sem cartão</Badge>
          <Badge tone="leaf">sem pay-to-win</Badge>
        </div>
        <h1 className="text-3xl leading-tight">Sua casinha começa hoje.</h1>
        <p className="mt-2 max-w-sm text-sm leading-relaxed text-ink/55">
          Crie a conta, monte seu avatar e arremesse a primeira vara. Nada de energia, anúncio ou passe de
          batalha.
        </p>
        <div className="mt-8">
          <AuthForm mode="sign-up" />
        </div>
      </div>
    </div>
  );
}
