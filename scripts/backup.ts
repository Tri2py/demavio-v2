import { loadEnvConfig } from "@next/env";
loadEnvConfig(process.cwd());
import {
  createBackup,
  inspectBackup,
  restoreBackup,
  backupKey,
} from "../server/backup";
const args = process.argv.slice(2),
  value = (flag: string) => args[args.indexOf(flag) + 1];
async function main() {
  if (args.includes("--verify")) {
    const snapshot = await inspectBackup(value("--verify"), await backupKey());
    console.log(
      JSON.stringify({
        verified: true,
        tables: snapshot.tables.length,
        media: snapshot.files.length,
      }),
    );
    return;
  }
  if (args.includes("--restore")) {
    if (!process.env.RESTORE_DATABASE_URL || !process.env.RESTORE_MEDIA_ROOT)
      throw Error(
        "Set RESTORE_DATABASE_URL and RESTORE_MEDIA_ROOT to a separate empty target.",
      );
    if (process.env.RESTORE_DATABASE_URL === process.env.DATABASE_URL)
      throw Error("Restoring over the running database is refused.");
    console.log(
      JSON.stringify(
        await restoreBackup(
          value("--restore"),
          process.env.RESTORE_DATABASE_URL,
          process.env.RESTORE_MEDIA_ROOT,
          await backupKey(),
        ),
      ),
    );
    return;
  }
  if (!process.env.DATABASE_URL) throw Error("Set DATABASE_URL.");
  console.log(
    JSON.stringify(
      await createBackup(
        process.env.DATABASE_URL,
        args.includes("--output") ? value("--output") : undefined,
      ),
    ),
  );
}
main().catch((e) => {
  console.error((e as Error).message);
  process.exitCode = 1;
});
