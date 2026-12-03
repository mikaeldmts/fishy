// Recria o schema do jogo no Neon, apagando as tabelas do projeto antigo.
// Usa o mesmo schema do db-migrate, então as duas rotas terminam iguais.
import { neon } from "@neondatabase/serverless";
import {
  BASE_STATEMENTS,
  MIGRATION_STATEMENTS,
  databaseUrlFromEnv,
  runStatements,
} from "./schema.mjs";

const sql = neon(databaseUrlFromEnv());

const existing = await sql`
  select tablename from pg_tables where schemaname = 'public' order by tablename
`;
console.log("Tabelas antigas:", existing.map((r) => r.tablename).join(", ") || "(nenhuma)");

// Derruba o schema do projeto antigo de uma vez.
await sql`drop schema public cascade`;
await sql`create schema public`;

await runStatements(sql, BASE_STATEMENTS);
await runStatements(sql, MIGRATION_STATEMENTS);

const after = await sql`
  select tablename from pg_tables where schemaname = 'public' order by tablename
`;
console.log("Tabelas criadas:", after.map((r) => r.tablename).join(", "));
console.log(process.exitCode ? "Setup terminou com erros." : "OK — banco pronto.");
