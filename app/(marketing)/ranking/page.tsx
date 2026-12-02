import Link from "next/link";
import { Badge } from "@/components/ui/Badge";
import { getRankings, type RankEntry } from "@/lib/ranking";
import { formatNumber } from "@/lib/utils";

export const dynamic = "force-dynamic";

const tipos = {
  riqueza: { label: "Riqueza", desc: "Quem tem mais Conchas no bolso.", valor: "Conchas" },
  colecionador: { label: "Colecionador", desc: "Quem tem mais tipos diferentes de item.", valor: "Itens" },
  sorte: { label: "Sorte", desc: "O item mais raro pescado nos últimos 7 dias.", valor: "Raridade" },
} as const;

type Tipo = keyof typeof tipos;

function RankTable({ entries, tipo }: { entries: RankEntry[]; tipo: Tipo }) {
  if (entries.length === 0) {
    return (
      <div className="px-4 py-12 text-center">
        <p className="font-display text-lg">Ainda sem registros nesta categoria.</p>
        <p className="mt-1 text-sm text-ink/60">Pesque, colecione e volte aqui.</p>
      </div>
    );
  }

  return (
    <div className="overflow-x-auto">
      <table className="w-full min-w-[420px] text-left text-sm">
        <thead className="bg-white/[0.03] font-display text-[11px] uppercase tracking-widest text-ink/50">
          <tr>
            <th className="px-4 py-3">#</th>
            <th className="px-4 py-3">Pescador</th>
            <th className="hidden px-4 py-3 sm:table-cell">Nível</th>
            <th className="px-4 py-3 text-right">{tipos[tipo].valor}</th>
          </tr>
        </thead>
        <tbody>
          {entries.map((entry) => (
            <tr key={`${tipo}-${entry.userId}`} className="border-t-2 border-ink/10">
              <td className="px-4 py-2.5 font-display">{entry.posicao}</td>
              <td className="px-4 py-2.5">
                <Link href={`/profile/${entry.nick}`} className="font-semibold hover:underline">
                  {entry.nick}
                </Link>
                {entry.detalhe && <span className="ml-2 text-[10px] uppercase tracking-widest text-ink/45">{entry.detalhe}</span>}
              </td>
              <td className="hidden px-4 py-2.5 text-ink/60 sm:table-cell">
                {entry.characterId}
              </td>
              <td className="px-4 py-2.5 text-right font-display text-gold-600">
                {tipo === "sorte" ? entry.detalhe ?? entry.valor : formatNumber(entry.valor)}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

export default async function RankingPage({
  searchParams,
}: {
  searchParams: Promise<{ tipo?: string }>;
}) {
  const params = await searchParams;
  const tipoAtivo: Tipo = params.tipo && params.tipo in tipos ? (params.tipo as Tipo) : "riqueza";

  const snapshot = await getRankings(100).catch(() => null);
  const entries =
    tipoAtivo === "riqueza"
      ? snapshot?.riqueza ?? []
      : tipoAtivo === "colecionador"
        ? snapshot?.colecionador ?? []
        : snapshot?.sorte ?? [];

  return (
    <div className="mx-auto max-w-5xl px-4 py-12 sm:px-6">
      <Badge tone="gold">Ranking público</Badge>
      <h1 className="mt-3 text-4xl">Salão dos pescadores</h1>
      <p className="mt-2 max-w-2xl text-sm leading-relaxed text-ink/70">
        Top 100 em três categorias. O ranking é recalculado a cada hora no Redis (com fallback no Postgres) e
        exibe apenas informações públicas de perfil.
      </p>

      <div className="mt-6 flex flex-wrap gap-2">
        {(Object.keys(tipos) as Tipo[]).map((tipo) => (
          <Link
            key={tipo}
            href={`/ranking?tipo=${tipo}`}
            className={`pixel-btn pixel-btn-sm ${tipo === tipoAtivo ? "pixel-btn-water" : "pixel-btn-ghost"}`}
          >
            {tipos[tipo].label}
          </Link>
        ))}
      </div>

      <p className="mt-3 text-sm text-ink/60">{tipos[tipoAtivo].desc}</p>

      <div className="pixel-panel mt-5 overflow-hidden">
        <RankTable entries={entries} tipo={tipoAtivo} />
      </div>

      <div className="mt-8 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-white/10 bg-white/[0.03] px-4 py-3">
        <p className="text-xs uppercase tracking-widest text-ink/50">
          Atualizado {snapshot?.updatedAt ? new Date(snapshot.updatedAt).toLocaleString("pt-BR") : "—"}
        </p>
        <Link href="/sign-up" className="pixel-btn pixel-btn-gold pixel-btn-sm">
          Entrar no ranking
        </Link>
      </div>
    </div>
  );
}
