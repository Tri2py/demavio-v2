import { loadEnvConfig } from "@next/env";
loadEnvConfig(process.cwd());
import { maintain } from "../server/maintenance";
import { db } from "../server/db";
import { createBackup } from "../server/backup";
const watch = process.argv.includes("--watch"),
  checkDemos = process.argv.includes("--check-demos");
let running = false;
let backupDate = "";
async function tick() {
  if (running) return;
  running = true;
  try {
    console.log(
      new Date().toISOString(),
      JSON.stringify(await maintain({ checkDemos })),
    );
    const today = new Date().toISOString().slice(0, 10);
    if (process.argv.includes("--backup") && backupDate !== today) {
      console.log(
        "Encrypted backup:",
        JSON.stringify(await createBackup(process.env.DATABASE_URL!)),
      );
      backupDate = today;
    }
  } catch {
    console.error(
      "Maintenance or backup failed. Check PostgreSQL, migrations and private backup-key settings.",
    );
    if (!watch) process.exitCode = 1;
  } finally {
    running = false;
    if (!watch) await db().end();
  }
}
void tick();
if (watch) {
  const interval = setInterval(tick, 60 * 60 * 1000);
  async function stop() {
    clearInterval(interval);
    while (running) await new Promise((r) => setTimeout(r, 50));
    await db().end();
    process.exit(0);
  }
  process.on("SIGINT", () => void stop());
  process.on("SIGTERM", () => void stop());
}
