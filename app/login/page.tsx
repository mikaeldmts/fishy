import { redirect } from "next/navigation";
import AuthPanel from "@/components/AuthPanel";
import LakeHero from "@/components/LakeHero";
import { getCurrentUser } from "@/lib/auth";
import { db } from "@/lib/db";

export const dynamic = "force-dynamic";

async function onlineCount(): Promise<number> {
  try {
    const rows = await db()`
      select count(*)::int as total from room_players where last_seen > now() - interval '20 seconds'
    `;
    return (rows[0] as { total: number } | undefined)?.total ?? 0;
  } catch {
    return 0;
  }
}

type RankingRow = { username: string; fish_caught: number; best_fish: string | null };

async function fishingRanking(): Promise<RankingRow[]> {
  try {
    const rows = await db()`
      select username, fish_caught, best_fish
      from users
      order by fish_caught desc, created_at asc
      limit 10
    `;
    return rows as RankingRow[];
  } catch {
    return [];
  }
}

/** Só aceita caminhos internos, para o `next` não virar redirect aberto. */
function safeNext(value: string | undefined): string {
  if (!value || !value.startsWith("/") || value.startsWith("//")) return "/lake";
  return value;
}

export default async function LoginPage({
  searchParams,
}: {
  searchParams: Promise<{ next?: string }>;
}) {
  const { next } = await searchParams;
  const target = safeNext(next);

  const user = await getCurrentUser();
  if (user) redirect(target);

  const online = await onlineCount();
  const ranking = await fishingRanking();

  return (
    <main className="landing">
      <header className="landing-head">
        <div className="logo">
          <span className="logo-fish" aria-hidden>
            🐟
          </span>
          <span className="logo-word">FISHY</span>
          <p className="logo-sub">hotel de pesca</p>
        </div>
        <div className="head-live">
          <span className="live-dot" aria-hidden />
          <span>{online} pescando agora</span>
        </div>
      </header>

      <section className="landing-body">
        <div className="hero-wrap">
          <LakeHero />
          <div className="hero-tag">
            <h1>O lago está aberto.</h1>
            <p>
              Escolha um canto na margem, jogue a linha e espere o bote. Todo mundo que entra cai na
              mesma sala — pescaria boa é pescaria acompanhada.
            </p>
          </div>
        </div>

        <AuthPanel next={target} />
      </section>

      <section className="ranking" aria-label="Ranking de pesca">
        <div className="ranking-head">
          <span>Ranking de pesca</span>
          <span className="count">top 10</span>
        </div>
        {ranking.length === 0 ? (
          <p className="ranking-empty">Ninguém pescou ainda. Seja o primeiro!</p>
        ) : (
          <ol className="ranking-list">
            {ranking.map((row, index) => {
              const best = row.best_fish ? row.best_fish.split("|")[0] : "—";
              const bestSize = row.best_fish ? row.best_fish.split("|")[1] : "";
              return (
                <li key={row.username} className="ranking-row">
                  <span className="ranking-pos">#{index + 1}</span>
                  <span className="ranking-name">{row.username}</span>
                  <span className="ranking-fish">🐟 {row.fish_caught}</span>
                  <span className="ranking-best">
                    {best}
                    {bestSize ? ` · ${bestSize} cm` : ""}
                  </span>
                </li>
              );
            })}
          </ol>
        )}
      </section>

      <footer className="landing-foot">
        <span>Fishy · pescaria em tempo real num lago pixelado</span>
        <span>Clique no chão para andar · clique na água para pescar</span>
      </footer>
    </main>
  );
}
