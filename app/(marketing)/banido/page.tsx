import Link from "next/link";

export const metadata = { title: "Conta suspensa" };

export default function BannedPage() {
  return (
    <div className="mx-auto flex min-h-[60vh] max-w-xl flex-col justify-center px-4 py-16 text-center">
      <div className="pixel-panel px-6 py-10">
        <h1 className="text-3xl">Sua conta está suspensa</h1>
        <p className="mt-3 text-sm leading-relaxed text-ink/70">
          A administração do Fishy suspendeu esta conta. Se acredita que houve um engano, procure o suporte
          pelo e-mail da equipe. Seus itens continuam guardados.
        </p>
        <Link href="/" className="pixel-btn pixel-btn-ghost mt-6 inline-flex">
          Voltar para a landing
        </Link>
      </div>
    </div>
  );
}
