import Link from "next/link";
import { redirect } from "next/navigation";
import { getCurrentUserId } from "@/lib/auth";
import { db } from "@/lib/db";
import { levelFromXp } from "@/lib/progress";

export const dynamic = "force-dynamic";

type Rich = { id: number; username: string; coins: number; xp: number; pearls: number };
type Collector = { id: number; username: string; species: string | number; xp: number };
type Lucky = { id: number; username: string; lucky: string | number; xp: number };

export default async function RankingsPage() {
  const viewer = await getCurrentUserId();
  if (!viewer) redirect("/login?next=/rankings");

  const [rich, collectors, lucky] = await Promise.all([
    db()`
      select id, username, coins, pearls, xp from users order by coins desc, id asc limit 10
    ` as Promise<Rich[]>,
    db()`
      select u.id, u.username, u.xp, count(distinct f.item_key) as species
      from users u left join fish_inventory f on f.user_id = u.id
      group by u.id, u.username, u.xp
      order by species desc, u.fish_caught desc
      limit 10
    ` as Promise<Collector[]>,
    db()`
      select u.id, u.username, u.xp,
             count(*) filter (where f.rarity in ('rare','treasure','legendary')) as lucky
      from users u left join fish_inventory f
        on f.user_id = u.id and f.caught_at > now() - interval '7 days'
      group by u.id, u.username, u.xp
      order by lucky desc, u.id asc
      limit 10
    ` as Promise<Lucky[]>,
  ]);

  const boards = [
    {
      title: "Mais ricos em conchas",
      unit: "🐚",
      rows: rich.map((row) => ({ id: row.id, name: row.username, value: Number(row.coins) || 0, xp: row.xp })),
    },
    {
      title: "Maiores colecionadores",
      unit: "📖",
      rows: collectors.map((row) => ({ id: row.id, name: row.username, value: Number(row.species) || 0, xp: row.xp })),
    },
    {
      title: "Mais sortudos da semana",
      unit: "✦",
      rows: lucky.map((row) => ({ id: row.id, name: row.username, value: Number(row.lucky) || 0, xp: row.xp })),
    },
  ];

  return (
    <div className="hb-rankings-page">
      <header className="hb-profile-top">
        <Link href="/lake" className="hb-brand">
          <span aria-hidden>🐟</span> FISHY
        </Link>
        <span className="hb-topbar-spacer" />
        <Link href="/lake" className="hb-btn hb-btn-primary">
          Voltar ao lago
        </Link>
      </header>

      <h1 className="hb-rankings-title">Rankings do lago</h1>
      <p className="hb-rankings-sub">
        Conchas, coleção e sorte. Nada aqui se compra com dinheiro real — só com tempo de linha na água.
      </p>

      <div className="hb-rankings-grid">
        {boards.map((board) => (
          <section key={board.title} className="hb-panel">
            <header className="hb-panel-head">
              <span>{board.title}</span>
              <b>{board.unit}</b>
            </header>
            <ol className="hb-ranking-list">
              {board.rows.map((row, index) => (
                <li key={row.id} className={row.id === viewer ? "is-me" : ""}>
                  <span className="hb-rank-num">{index + 1}</span>
                  <Link href={`/u/${row.name}`} className="hb-rank-name">
                    {row.name}
                  </Link>
                  <span className="hb-rank-level">Lv {levelFromXp(Number(row.xp) || 0)}</span>
                  <span className="hb-rank-value">
                    {board.unit} {row.value}
                  </span>
                </li>
              ))}
            </ol>
          </section>
        ))}
      </div>
    </div>
  );
}
