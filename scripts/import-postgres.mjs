import nextEnv from "@next/env";
const {loadEnvConfig}=nextEnv;
import { Pool } from "pg";
import { DatabaseSync } from "node:sqlite";
import { readFileSync } from "node:fs";
loadEnvConfig(process.cwd());
if (!process.env.DATABASE_URL) throw new Error("Set DATABASE_URL first.");
const pool = new Pool({ connectionString: process.env.DATABASE_URL });
const client = await pool.connect();
const source = new DatabaseSync(
  process.env.SQLITE_IMPORT_PATH || "data/demavio.sqlite",
  { readOnly: true },
);
source.exec("BEGIN");
const tables = [
  ...readFileSync("db/migrations/001_initial.sql", "utf8").matchAll(
    /CREATE TABLE public\."?(\w+)"?\s*\(/g,
  ),
]
  .map((m) => m[1])
  .filter((t) => t.startsWith("platform_app_"));
try {
  await client.query("BEGIN");
  await client.query("SET CONSTRAINTS ALL DEFERRED");
  for (const table of tables) {
    await client.query(`LOCK TABLE ${table} IN ACCESS EXCLUSIVE MODE`);
    if ((await client.query(`SELECT 1 FROM ${table} LIMIT 1`)).rowCount)
      throw new Error("Import refused: target table is not empty: " + table);
  }
  for (const table of tables) {
    const rows = source.prepare(`SELECT * FROM ${table}`).all();
    for (const row of rows) {
      const keys = Object.keys(row);
      await client.query(
        `INSERT INTO ${table} (${keys.map((k) => '"' + k + '"').join(",")}) VALUES (${keys.map((_, i) => "$" + (i + 1)).join(",")})`,
        keys.map((k) => row[k]),
      );
    }
    if (table !== "platform_app_conversation")
      await client.query(
        `SELECT setval(pg_get_serial_sequence('${table}','id'),COALESCE((SELECT max(id) FROM ${table}),0)+1,false)`,
      );
    console.log("Imported", table, rows.length, "rows");
  }
  await client.query("COMMIT");
  console.log(
    "Import complete. Sessions and reset tokens were not copied. Source database unchanged.",
  );
} catch (error) {
  await client.query("ROLLBACK");
  throw error;
} finally {
  source.close();
  client.release();
  await pool.end();
}
