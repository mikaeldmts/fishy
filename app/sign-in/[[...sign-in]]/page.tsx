import { SignIn } from "@clerk/nextjs";
import Link from "next/link";
import { LakeScene } from "@/components/marketing/LakeScene";

export const metadata = { title: "Entrar" };

export default function SignInPage() {
  const configured = Boolean(process.env.NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY);

  return (
    <div className="grid min-h-screen lg:grid-cols-[1fr_1.1fr]">
      <div className="flex flex-col justify-center px-6 py-12">
        <Link href="/" className="mb-8 flex items-center gap-2 font-display text-xl">
          <span aria-hidden>🎣</span> Fishy
        </Link>
        <h1 className="text-3xl">Bom te ver de novo, pescador.</h1>
        <p className="mt-2 max-w-sm text-sm text-ink/70">
          Entre para coletar o que ficou na rede, vender no mercado e visitar os lagos dos vizinhos.
        </p>

        <div className="mt-8">
          {configured ? (
            <SignIn fallbackRedirectUrl="/lake" signUpUrl="/sign-up" />
          ) : (
            <div className="pixel-panel max-w-md p-5">
              <h2 className="font-display text-lg">Clerk não configurado</h2>
              <p className="mt-2 text-sm text-ink/70">
                Defina <code className="rounded bg-ink/10 px-1">NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY</code> e{" "}
                <code className="rounded bg-ink/10 px-1">CLERK_SECRET_KEY</code> nas variáveis de ambiente da
                Vercel para habilitar o login.
              </p>
            </div>
          )}
        </div>
      </div>

      <div className="hidden items-end bg-deep p-8 lg:flex">
        <div className="w-full overflow-hidden rounded-pixel border-[3px] border-ink shadow-pixel">
          <LakeScene variant="noite" level={5} />
        </div>
      </div>
    </div>
  );
}
