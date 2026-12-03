// Migração aditiva do Fishy: nunca derruba dados existentes.
// Uso: node --env-file=.env.local scripts/db-migrate.mjs
import { neon } from "@neondatabase/serverless";

let url = (process.env.DATABASE_URL || process.env.DATABASE_URL_UNPOOLED || "").trim();
for (const key of ["DATABASE_URL=", "DATABASE_URL_UNPOOLED="]) {
  if (url.startsWith(key)) url = url.slice(key.length);
}
if ((url.startsWith('"') && url.endsWith('"')) || (url.startsWith("'") && url.endsWith("'"))) {
  url = url.slice(1, -1);
}
if (!url) {
  console.error("DATABASE_URL não encontrada (use --env-file=.env.local).");
  process.exit(1);
}

const sql = neon(url);

const statements = [
  // ---------------- jogador: economia, progressão, AFK, missão ----------------
  `alter table users add column if not exists pearls integer not null default 0`,
  `alter table users add column if not exists xp integer not null default 0`,
  `alter table users add column if not exists rod text not null default 'bamboo'`,
  `alter table users add column if not exists bait text not null default 'none'`,
  `alter table users add column if not exists biome text not null default 'forest'`,
  `alter table users add column if not exists lake_level integer not null default 1`,
  `alter table users add column if not exists house_level integer not null default 1`,
  `alter table users add column if not exists likes integer not null default 0`,
  `alter table users add column if not exists visits integer not null default 0`,
  `alter table users add column if not exists minutes_fished integer not null default 0`,
  `alter table users add column if not exists streak integer not null default 1`,
  `alter table users add column if not exists last_played date`,
  `alter table users add column if not exists owned jsonb not null default '[]'::jsonb`,
  `alter table users add column if not exists afk_digest jsonb`,
  `alter table users add column if not exists afk_since timestamptz`,
  `alter table users add column if not exists seen_at timestamptz`,
  `alter table users add column if not exists mission_day date`,
  `alter table users add column if not exists mission_key text`,
  `alter table users add column if not exists mission_progress integer not null default 0`,
  `alter table users add column if not exists mission_claimed boolean not null default false`,
  `alter table users add column if not exists best_sale_multiplier numeric(5,2) not null default 0`,
  `alter table users add column if not exists ancient_coins integer not null default 0`,

  // ---------------- peixes: raridade, chave do item, vendido ----------------
  `alter table fish_inventory add column if not exists item_key text`,
  `alter table fish_inventory add column if not exists rarity text not null default 'common'`,
  `alter table fish_inventory add column if not exists sold boolean not null default false`,
  `alter table fish_inventory add column if not exists sold_price integer`,
  `alter table fish_inventory add column if not exists source text not null default 'manual'`,
  `update fish_inventory set item_key = lower(replace(fish_name, ' ', '-')) where item_key is null`,

  // ---------------- mercado dinâmico ----------------
  `create table if not exists market_sales (
    id serial primary key,
    user_id integer references users(id) on delete set null,
    item_key text not null,
    price integer not null,
    multiplier numeric(5,2) not null default 1,
    sold_at timestamptz not null default now()
  )`,
  `create index if not exists market_sales_item_idx on market_sales(item_key, sold_at desc)`,

  // ---------------- conquistas ----------------
  `create table if not exists achievements (
    user_id integer not null references users(id) on delete cascade,
    key text not null,
    unlocked_at timestamptz not null default now(),
    primary key (user_id, key)
  )`,

  // ---------------- social: visitas, likes, presentes ----------------
  `create table if not exists lake_likes (
    from_user integer not null references users(id) on delete cascade,
    to_user integer not null references users(id) on delete cascade,
    created_at timestamptz not null default now(),
    primary key (from_user, to_user)
  )`,
  `create table if not exists lake_visits (
    id serial primary key,
    visitor_id integer references users(id) on delete cascade,
    host_id integer not null references users(id) on delete cascade,
    visited_at timestamptz not null default now()
  )`,
  `create index if not exists lake_visits_host_idx on lake_visits(host_id, visited_at desc)`,
  `create table if not exists lake_gifts (
    id serial primary key,
    from_user integer references users(id) on delete set null,
    to_user integer not null references users(id) on delete cascade,
    kind text not null default 'shell',
    message text,
    created_at timestamptz not null default now()
  )`,

  // ---------------- evento do Lago Coletivo ----------------
  `create table if not exists lake_events (
    id serial primary key,
    starts_at timestamptz not null default now(),
    ends_at timestamptz not null default now() + interval '48 hours',
    golden_until timestamptz,
    boss_killed_at timestamptz,
    contributions jsonb not null default '{}'::jsonb
  )`,

  // ---------------- sessões de pesca para horas jogadas ----------------
  `create table if not exists fishing_sessions (
    id serial primary key,
    user_id integer not null references users(id) on delete cascade,
    started_at timestamptz not null default now(),
    ended_at timestamptz
  )`,
];

for (const statement of statements) {
  try {
    await sql(statement);
  } catch (error) {
    console.error("FALHOU:", statement.slice(0, 90));
    console.error("  ", error instanceof Error ? error.message : error);
    process.exitCode = 1;
  }
}

await sql`
  update users set seen_at = now(), last_played = coalesce(last_played, current_date)
`;

const tables = await sql`
  select tablename from pg_tables where schemaname = 'public' order by tablename
`;
console.log("Tabelas:", tables.map((row) => row.tablename).join(", "));
console.log(process.exitCode ? "Migração terminou com erros." : "OK — banco atualizado.");
