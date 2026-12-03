// Schema do Fishy compartilhado entre db-setup (recria tudo) e db-migrate (aditivo).
// Toda coluna nova entra em MIGRATION_STATEMENTS para os dois caminhos ficarem iguais.

export const DEFAULT_FIGURE =
  "hd-180-1.hr-800-2.ch-255-66.lg-280-110.sh-305-62.fa-1201-1";

/** Normaliza a URL do Neon (às vezes chega como "DATABASE_URL=postgresql://..." ou entre aspas). */
export function normalizeDatabaseUrl(raw) {
  let url = String(raw ?? "").trim();
  for (const key of ["DATABASE_URL=", "DATABASE_URL_UNPOOLED="]) {
    if (url.startsWith(key)) url = url.slice(key.length);
  }
  if ((url.startsWith('"') && url.endsWith('"')) || (url.startsWith("'") && url.endsWith("'"))) {
    url = url.slice(1, -1);
  }
  return url;
}

export function databaseUrlFromEnv() {
  const url = normalizeDatabaseUrl(
    process.env.DATABASE_URL || process.env.DATABASE_URL_UNPOOLED || "",
  );
  if (!url) {
    console.error("DATABASE_URL não encontrada (use --env-file=.env.local).");
    process.exit(1);
  }
  return url;
}

/** Tabelas base. db-setup roda isto depois de recriar o schema public. */
export const BASE_STATEMENTS = [
  `create table if not exists users (
    id serial primary key,
    username varchar(20) not null,
    username_lower varchar(20) not null unique,
    password_hash text not null,
    figure text not null default '${DEFAULT_FIGURE}',
    coins integer not null default 0,
    fish_caught integer not null default 0,
    best_fish text,
    afk_fishing boolean not null default false,
    afk_last_catch timestamptz,
    created_at timestamptz not null default now()
  )`,

  `create table if not exists sessions (
    token_hash text primary key,
    user_id integer not null references users(id) on delete cascade,
    expires_at timestamptz not null,
    created_at timestamptz not null default now()
  )`,
  `create index if not exists sessions_user_idx on sessions(user_id)`,

  `create table if not exists room_players (
    user_id integer primary key references users(id) on delete cascade,
    x integer not null,
    y integer not null,
    path jsonb not null default '[]'::jsonb,
    path_at timestamptz not null default now(),
    dir smallint not null default 4,
    state varchar(12) not null default 'idle',
    fish_at timestamptz,
    chat text,
    chat_at timestamptz,
    last_seen timestamptz not null default now()
  )`,
  `create index if not exists room_players_seen_idx on room_players(last_seen)`,

  `create table if not exists fish_inventory (
    id serial primary key,
    user_id integer not null references users(id) on delete cascade,
    fish_name text not null,
    size integer not null,
    color text not null,
    coins integer not null default 0,
    caught_at timestamptz not null default now()
  )`,
  `create index if not exists fish_inventory_user_idx on fish_inventory(user_id, caught_at desc)`,
];

/** Migrações aditivas: nunca derrubam dados existentes. */
export const MIGRATION_STATEMENTS = [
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

/** Roda uma lista de statements, reportando falhas sem parar no primeiro erro. */
export async function runStatements(sql, statements) {
  for (const statement of statements) {
    try {
      await sql(statement);
    } catch (error) {
      console.error("FALHOU:", statement.slice(0, 90));
      console.error("  ", error instanceof Error ? error.message : error);
      process.exitCode = 1;
    }
  }
}
