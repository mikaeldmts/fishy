// Recria o schema do jogo no Neon, apagando as tabelas do projeto antigo.
import { neon } from "@neondatabase/serverless";

const DEFAULT_FIGURE = "hd-180-1.hr-800-2.ch-255-66.lg-280-110.sh-305-62.fa-1201-1";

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

const existing = await sql`
  select tablename from pg_tables where schemaname = 'public' order by tablename
`;
console.log("Tabelas antigas:", existing.map((r) => r.tablename).join(", ") || "(nenhuma)");

// Derruba o schema do projeto antigo de uma vez.
await sql`drop schema public cascade`;
await sql`create schema public`;

await sql`
  create table users (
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
  )
`;

await sql`
  create table sessions (
    token_hash text primary key,
    user_id integer not null references users(id) on delete cascade,
    expires_at timestamptz not null,
    created_at timestamptz not null default now()
  )
`;
await sql`create index sessions_user_idx on sessions(user_id)`;

await sql`
  create table room_players (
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
  )
`;
await sql`create index room_players_seen_idx on room_players(last_seen)`;

await sql`
  create table fish_inventory (
    id serial primary key,
    user_id integer not null references users(id) on delete cascade,
    fish_name text not null,
    size integer not null,
    color text not null,
    coins integer not null default 0,
    caught_at timestamptz not null default now()
  )
`;
await sql`create index fish_inventory_user_idx on fish_inventory(user_id, caught_at desc)`;

const after = await sql`
  select tablename from pg_tables where schemaname = 'public' order by tablename
`;
console.log("Tabelas criadas:", after.map((r) => r.tablename).join(", "));
console.log("OK — banco pronto.");
