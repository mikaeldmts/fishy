// Migração aditiva: mantém os dados e adiciona figure, coins e o inventário de peixes.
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

await sql`alter table users add column if not exists figure text`;
await sql`alter table users add column if not exists coins integer not null default 0`;
await sql`update users set figure = ${DEFAULT_FIGURE} where figure is null or figure = ''`;
await sql(`alter table users alter column figure set default '${DEFAULT_FIGURE}'`);

await sql`
  create table if not exists fish_inventory (
    id serial primary key,
    user_id integer not null references users(id) on delete cascade,
    fish_name text not null,
    size integer not null,
    color text not null,
    coins integer not null default 0,
    caught_at timestamptz not null default now()
  )
`;
await sql`create index if not exists fish_inventory_user_idx on fish_inventory(user_id, caught_at desc)`;

const columns = await sql`
  select column_name, data_type from information_schema.columns
  where table_name = 'users' order by ordinal_position
`;
console.log("users:", columns.map((c) => `${c.column_name}:${c.data_type}`).join(", "));
console.log("OK — migração aplicada (dados preservados).");
