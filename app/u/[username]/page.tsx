import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import ProfileLake from "@/components/game/ProfileLake";
import ItemIcon from "@/components/game/ItemIcon";
import { db } from "@/lib/db";
import { getCurrentUserId } from "@/lib/auth";
import { RARITY_COLOR, RARITY_LABEL, itemFor, type Rarity } from "@/lib/items";
import { ACHIEVEMENTS, formatDuration, levelProgress } from "@/lib/progress";
import { normalizeFigure } from "@/lib/habbo/figure";

export const dynamic = "force-dynamic";

type Row = {
  id: number;
  username: string;
  figure: string | null;
  coins: number | null;
  pearls: number | null;
  xp: number | null;
  likes: number | null;
  visits: number | null;
  minutes_fished: number | null;
  streak: number | null;
  fish_caught: number;
  biome: string | null;
  lake_level: number | null;
  house_level: number | null;
  afk_fishing: boolean;
  afk_since: string | null;
  created_at: string;
};

export default async function ProfilePage({ params }: { params: Promise<{ username: string }> }) {
  const { username } = await params;
  const viewerId = await getCurrentUserId();

  const rows = (await db()`
    select id, username, figure, coins, pearls, xp, likes, visits, minutes_fished, streak,
           fish_caught, biome, lake_level, house_level, afk_fishing, afk_since, created_at
    from users where lower(username) = lower(${decodeURIComponent(username)}) limit 1
  `) as Row[];

  const host = rows[0];
  if (!host) notFound();
  if (!viewerId) redirect(`/login?next=/u/${host.username}`);

  const [top, unlocked, species] = await Promise.all([
    db()`
      select item_key, fish_name, size, rarity from fish_inventory
      where user_id = ${host.id} and sold = false
      order by case rarity when 'legendary' then 4 when 'treasure' then 3 when 'rare' then 2 else 1 end desc,
               coins desc
      limit 3
    ` as Promise<Array<{ item_key: string | null; fish_name: string; size: number; rarity: string }>>,
    db()`select key from achievements where user_id = ${host.id}` as Promise<Array<{ key: string }>>,
    db()`select count(distinct item_key) as total from fish_inventory where user_id = ${host.id}` as Promise<
      Array<{ total: string | number }>
    >,
  ]);

  const level = levelProgress(Number(host.xp) || 0);
  const badges = new Set(unlocked.map((entry) => entry.key));
  const isMe = viewerId === host.id;

  return (
    <div className="hb-profile-page">
      <header className="hb-profile-top">
        <Link href="/lake" className="hb-brand">
          <span aria-hidden>🐟</span> FISHY
        </Link>
        <span className="hb-topbar-spacer" />
        <Link href="/rankings" className="hb-btn hb-btn-ghost">
          Rankings
        </Link>
        <Link href="/lake" className="hb-btn hb-btn-primary">
          Voltar ao meu lago
        </Link>
      </header>

      <div className="hb-profile-grid">
        <section className="hb-profile-hero">
          <div className="hb-profile-ident">
            <div className="hb-profile-portrait">
              <ProfileLake
                host={{
                  id: host.id,
                  name: host.username,
                  figure: normalizeFigure(host.figure ?? ""),
                  biome: host.biome ?? "forest",
                  lakeLevel: Number(host.lake_level) || 1,
                  houseLevel: Number(host.house_level) || 1,
                  afk: host.afk_fishing,
                }}
                isMe={isMe}
              />
            </div>
          </div>
        </section>

        <aside className="hb-profile-side">
          <div className="hb-panel">
            <header className="hb-panel-head">
              <span>Pescador</span>
              <b>nível {level.level}</b>
            </header>
            <div className="hb-profile-info">
              <h1>{host.username}</h1>
              <p className="hb-profile-title">{level.title}</p>
              <div className="hb-progress">
                <i style={{ width: `${level.pct}%` }} />
              </div>
              <div className="hb-profile-stats">
                <span>🐟 {host.fish_caught}</span>
                <span>📖 {Number(species[0]?.total) || 0} espécies</span>
                <span>⏱️ {formatDuration(Number(host.minutes_fished) || 0)}</span>
                <span>🔥 {host.streak ?? 1} dias</span>
                <span>💜 {host.likes ?? 0}</span>
                <span>👀 {host.visits ?? 0}</span>
              </div>
              <p className="hb-muted">
                {host.afk_fishing
                  ? `AFK desde ${host.afk_since ? new Date(host.afk_since).toLocaleString("pt-BR") : "agora"}`
                  : "Linha recolhida agora"}
              </p>
            </div>
          </div>

          <div className="hb-panel">
            <header className="hb-panel-head">
              <span>3 mais raros</span>
              <b>destaque</b>
            </header>
            {top.length === 0 ? (
              <p className="hb-empty">Ainda não há nada no balde.</p>
            ) : (
              <ul className="hb-top-items">
                {top.map((entry, index) => {
                  const item = itemFor(entry.item_key ?? entry.fish_name);
                  return (
                    <li key={`${entry.fish_name}-${index}`}>
                      <ItemIcon shape={item.shape} palette={item.palette} size={32} />
                      <span>
                        <b>{item.name}</b>
                        <em style={{ color: RARITY_COLOR[item.rarity as Rarity] }}>
                          {RARITY_LABEL[item.rarity as Rarity]}
                          {Number(entry.size) > 0 ? ` · ${entry.size} cm` : ""}
                        </em>
                      </span>
                    </li>
                  );
                })}
              </ul>
            )}
          </div>

          <div className="hb-panel">
            <header className="hb-panel-head">
              <span>Medalhas</span>
              <b>{badges.size}/{ACHIEVEMENTS.length}</b>
            </header>
            <ul className="hb-badges">
              {ACHIEVEMENTS.map((achievement) => (
                <li
                  key={achievement.key}
                  className={badges.has(achievement.key) ? "is-on" : ""}
                  title={achievement.description}
                >
                  <span aria-hidden>{achievement.emoji}</span>
                  <em>{achievement.name}</em>
                </li>
              ))}
            </ul>
          </div>
        </aside>
      </div>
    </div>
  );
}
