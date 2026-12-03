import { loadEnvConfig } from "@next/env";
loadEnvConfig(process.cwd());
import { Pool } from "pg";
import { readFile, readdir } from "node:fs/promises";
import { resolve } from "node:path";
import {
  createBackup,
  restoreBackup,
  inspectBackup,
  backupKey,
} from "../server/backup";
async function main() {
  const source = new URL(process.env.DATABASE_URL || "");
  if (
    source.hostname !== "127.0.0.1" ||
    source.port !== "55432" ||
    source.pathname !== "/demavio"
  )
    throw Error(
      "This recovery drill only manages the private local development cluster.",
    );
  const name = "demavio_restore_check_" + Date.now();
  if (!/^demavio_restore_check_[0-9]+$/.test(name))
    throw Error("Invalid test database name.");
  const admin = new Pool({ connectionString: source.toString() });
  let created = false;
  try {
    const backup = await createBackup(source.toString());
    await admin.query(`CREATE DATABASE "${name}"`);
    created = true;
    const target = new URL(source);
    target.pathname = "/" + name;
    const pool = new Pool({ connectionString: target.toString() });
    try {
      await pool.query(
        "CREATE TABLE demavio_migrations(name text PRIMARY KEY,applied_at timestamptz NOT NULL DEFAULT now())",
      );
      for (const file of (await readdir("db/migrations"))
        .filter((f) => f.endsWith(".sql"))
        .sort()) {
        await pool.query(await readFile("db/migrations/" + file, "utf8"));
        await pool.query("INSERT INTO demavio_migrations(name) VALUES($1)", [
          file,
        ]);
      }
    } finally {
      await pool.end();
    }
    const key = await backupKey(),
      snapshot = await inspectBackup(backup.path, key);
    const restored = await restoreBackup(
      backup.path,
      target.toString(),
      resolve("data", name, "media"),
      key,
    );
    const verify = new Pool({ connectionString: target.toString() });
    try {
      for (const table of snapshot.tables) {
        const restoredRows = (
          await verify.query(`SELECT * FROM "${table.name}"`)
        ).rows;
        const canonical = (rows: any[]) =>
          rows
            .map((row) =>
              JSON.stringify(
                Object.fromEntries(
                  Object.keys(row)
                    .sort()
                    .map((key) => [key, row[key]]),
                ),
              ),
            )
            .sort();
        if (
          JSON.stringify(canonical(restoredRows)) !==
          JSON.stringify(canonical(table.rows))
        )
          throw Error("Restored content mismatch.");
      }
    } finally {
      await verify.end();
    }
    console.log(
      JSON.stringify({
        restored: true,
        ...restored,
        records: backup.records,
        archive: backup.path,
      }),
    );
  } finally {
    if (created) await admin.query(`DROP DATABASE "${name}"`);
    await admin.end();
  }
}
main().catch(() => {
  console.error(
    "Recovery drill failed; the running database was not modified. Inspect the private local migration/backup configuration.",
  );
  process.exitCode = 1;
});
