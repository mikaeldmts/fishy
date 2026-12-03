// Migração aditiva do Fishy: nunca derruba dados existentes.
// Uso: node --env-file=.env.local scripts/db-migrate.mjs
import { neon } from "@neondatabase/serverless";
import { MIGRATION_STATEMENTS, databaseUrlFromEnv, runStatements } from "./schema.mjs";

const sql = neon(databaseUrlFromEnv());

await runStatements(sql, MIGRATION_STATEMENTS);

await sql`
  update users set seen_at = now(), last_played = coalesce(last_played, current_date)
`;

const tables = await sql`
  select tablename from pg_tables where schemaname = 'public' order by tablename
`;
console.log("Tabelas:", tables.map((row) => row.tablename).join(", "));
console.log(process.exitCode ? "Migração terminou com erros." : "OK — banco atualizado.");
