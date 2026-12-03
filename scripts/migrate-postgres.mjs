import nextEnv from "@next/env";
const {loadEnvConfig}=nextEnv;
import { Pool } from "pg";
import { readFileSync, readdirSync } from "node:fs";
loadEnvConfig(process.cwd());
if (!process.env.DATABASE_URL)
  throw new Error("Set DATABASE_URL in .env.local or the server environment.");
const pool = new Pool({ connectionString: process.env.DATABASE_URL });
const client = await pool.connect();
try {
  await client.query("BEGIN");
  await client.query("SELECT pg_advisory_xact_lock(7843221)");
  await client.query(
    "CREATE TABLE IF NOT EXISTS demavio_migrations(name text PRIMARY KEY,applied_at timestamptz NOT NULL DEFAULT now())",
  );
  for (const file of readdirSync("db/migrations")
    .filter((f) => f.endsWith(".sql"))
    .sort()) {
    if (
      (
        await client.query("SELECT 1 FROM demavio_migrations WHERE name=$1", [
          file,
        ])
      ).rowCount
    )
      continue;
    await client.query(readFileSync("db/migrations/" + file, "utf8"));
    await client.query("INSERT INTO demavio_migrations(name) VALUES($1)", [
      file,
    ]);
    console.log("Applied:", file);
  }
  await client.query("COMMIT");
} catch (error) {
  await client.query("ROLLBACK");
  throw error;
} finally {
  client.release();
  await pool.end();
}
