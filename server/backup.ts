import {
  createCipheriv,
  createDecipheriv,
  randomBytes,
  createHash,
} from "node:crypto";
import { gzipSync, gunzipSync } from "node:zlib";
import {
  readFile,
  mkdir,
  writeFile,
  readdir,
  lstat,
  unlink,
} from "node:fs/promises";
import { resolve, join, sep } from "node:path";
import { Pool } from "pg";
import { mediaRoot } from "./uploads";

const digest = (bytes: Buffer) =>
  createHash("sha256").update(bytes).digest("hex");
export function seal(bytes: Buffer, key: Buffer) {
  if (key.length !== 32) throw Error("BACKUP_KEY must decode to 32 bytes.");
  const nonce = randomBytes(12),
    cipher = createCipheriv("aes-256-gcm", key, nonce);
  cipher.setAAD(Buffer.from("DEMAVIO-BACKUP-1"));
  const encrypted = Buffer.concat([cipher.update(bytes), cipher.final()]);
  return Buffer.concat([
    Buffer.from("DMVB1"),
    nonce,
    cipher.getAuthTag(),
    encrypted,
  ]);
}
export function unseal(bytes: Buffer, key: Buffer) {
  if (bytes.subarray(0, 5).toString() !== "DMVB1")
    throw Error("Unsupported backup format.");
  const decipher = createDecipheriv("aes-256-gcm", key, bytes.subarray(5, 17));
  decipher.setAAD(Buffer.from("DEMAVIO-BACKUP-1"));
  decipher.setAuthTag(bytes.subarray(17, 33));
  return Buffer.concat([decipher.update(bytes.subarray(33)), decipher.final()]);
}
export async function backupKey() {
  if (process.env.BACKUP_KEY)
    return Buffer.from(process.env.BACKUP_KEY, "base64");
  if (process.env.NODE_ENV === "production")
    throw Error("Set BACKUP_KEY in private server environment settings.");
  const path = resolve("data/backup-key");
  await mkdir(resolve("data"), { recursive: true });
  try {
    return Buffer.from((await readFile(path, "utf8")).trim(), "base64");
  } catch (e) {
    if ((e as NodeJS.ErrnoException).code !== "ENOENT") throw e;
    const key = randomBytes(32);
    await writeFile(path, key.toString("base64"), { flag: "wx", mode: 0o600 });
    return key;
  }
}
async function mediaFiles(
  root: string,
  prefix = "",
): Promise<{ path: string; data: string; sha256: string }[]> {
  try {
    if ((await lstat(join(root, prefix))).isSymbolicLink())
      throw Error("Media backup refuses symbolic links.");
  } catch (e) {
    if ((e as NodeJS.ErrnoException).code === "ENOENT") return [];
    throw e;
  }
  let entries;
  try {
    entries = await readdir(join(root, prefix), { withFileTypes: true });
  } catch (e) {
    if ((e as NodeJS.ErrnoException).code === "ENOENT") return [];
    throw e;
  }
  const files = [];
  for (const entry of entries) {
    const path = prefix ? prefix + "/" + entry.name : entry.name;
    if (entry.isSymbolicLink())
      throw Error("Media backup refuses symbolic links.");
    if (entry.isDirectory()) files.push(...(await mediaFiles(root, path)));
    else if (entry.isFile()) {
      const bytes = await readFile(join(root, path));
      files.push({
        path,
        data: bytes.toString("base64"),
        sha256: digest(bytes),
      });
    }
  }
  return files;
}
export async function createBackup(connection: string, output?: string) {
  const pool = new Pool({ connectionString: connection }),
    client = await pool.connect();
  try {
    await client.query("BEGIN ISOLATION LEVEL REPEATABLE READ READ ONLY");
    const names = (
      await client.query(
        "SELECT tablename FROM pg_tables WHERE schemaname='public' AND (tablename LIKE 'platform_app_%' OR tablename LIKE 'node_%') ORDER BY tablename",
      )
    ).rows.map((r) => r.tablename);
    const tables = [];
    for (const name of names) {
      if (!/^[a-z_]+$/.test(name)) throw Error("Unexpected table name.");
      tables.push({
        name,
        rows: (await client.query(`SELECT * FROM public."${name}"`)).rows,
      });
    }
    const migrations = (
      await client.query("SELECT name FROM demavio_migrations ORDER BY name")
    ).rows.map((r) => r.name);
    const dependencies = (
      await client.query(
        "SELECT c.relname AS child,p.relname AS parent FROM pg_constraint f JOIN pg_class c ON c.oid=f.conrelid JOIN pg_class p ON p.oid=f.confrelid WHERE f.contype='f' AND c.relnamespace='public'::regnamespace",
      )
    ).rows;
    const files = await mediaFiles(mediaRoot());
    const snapshot = {
      version: 1,
      created_at: new Date().toISOString(),
      migrations,
      dependencies,
      tables,
      files,
    };
    await client.query("COMMIT");
    const key = await backupKey(),
      archive = seal(gzipSync(Buffer.from(JSON.stringify(snapshot))), key);
    const target = resolve(output || `data/backups/demavio-${Date.now()}.enc`);
    await mkdir(resolve(target, ".."), { recursive: true });
    await writeFile(target, archive, { flag: "wx", mode: 0o600 });
    // Check the encrypted file immediately; this is integrity verification, not a recovery drill.
    await inspectBackup(target, key);
    return {
      path: target,
      tables: tables.length,
      records: tables.reduce((n, t) => n + t.rows.length, 0),
      media: files.length,
    };
  } catch (e) {
    await client.query("ROLLBACK").catch(() => {});
    throw e;
  } finally {
    client.release();
    await pool.end();
  }
}
export async function inspectBackup(path: string, key: Buffer) {
  const value = JSON.parse(
    gunzipSync(unseal(await readFile(path), key), {
      maxOutputLength: 1024 * 1024 * 1024,
    }).toString(),
  );
  if (
    value.version !== 1 ||
    !Array.isArray(value.tables) ||
    !Array.isArray(value.files) ||
    !Array.isArray(value.migrations) ||
    !Array.isArray(value.dependencies)
  )
    throw Error("Invalid backup manifest.");
  for (const file of value.files) {
    if (
      typeof file.path !== "string" ||
      file.path.includes("..") ||
      file.path.startsWith("/") ||
      file.path.includes("\\") ||
      !/^[a-zA-Z0-9_./-]+$/.test(file.path) ||
      digest(Buffer.from(file.data, "base64")) !== file.sha256
    )
      throw Error("Invalid backup media entry.");
  }
  return value;
}
export async function restoreBackup(
  path: string,
  connection: string,
  mediaTarget: string,
  key: Buffer,
  options: { invalidateTransientAccess?: boolean } = {},
) {
  const snapshot = await inspectBackup(path, key),
    target = resolve(mediaTarget);
  if ((await mediaFiles(target)).length)
    throw Error("Restore media directory must be empty.");
  const pool = new Pool({ connectionString: connection }),
    client = await pool.connect(),
    written: string[] = [];
  try {
    await client.query("BEGIN");
    await client.query("SELECT pg_advisory_xact_lock(7843221)");
    const migrations = (
      await client.query("SELECT name FROM demavio_migrations ORDER BY name")
    ).rows.map((r) => r.name);
    if (JSON.stringify(migrations) !== JSON.stringify(snapshot.migrations))
      throw Error(
        "Migrate the empty target database to the exact backup schema first.",
      );
    const current = (
      await client.query(
        "SELECT tablename FROM pg_tables WHERE schemaname='public' AND (tablename LIKE 'platform_app_%' OR tablename LIKE 'node_%') ORDER BY tablename",
      )
    ).rows.map((r) => r.tablename);
    if (
      JSON.stringify(current) !==
      JSON.stringify(snapshot.tables.map((t: any) => t.name))
    )
      throw Error("Target tables do not match the backup.");
    for (const name of current) {
      if (!/^[a-z_]+$/.test(name)) throw Error("Unexpected table name.");
      if (
        Number(
          (await client.query(`SELECT count(*) AS count FROM public."${name}"`))
            .rows[0].count,
        )
      )
        throw Error("Restore target must have no application data.");
    }
    await client.query("SET CONSTRAINTS ALL DEFERRED");
    const pending = [...snapshot.tables],
      done = new Set<string>();
    while (pending.length) {
      const index = pending.findIndex(
        (t: any) =>
          !snapshot.dependencies.some(
            (d: any) =>
              d.child === t.name &&
              d.parent !== t.name &&
              current.includes(d.parent) &&
              !done.has(d.parent),
          ),
      );
      if (index < 0) throw Error("Unsupported cyclic backup dependencies.");
      const table = pending.splice(index, 1)[0];
      if (
        options.invalidateTransientAccess &&
        ["node_sessions", "node_password_resets", "node_handoffs"].includes(table.name)
      ) {
        done.add(table.name);
        continue;
      }
      for (const row of table.rows) {
        const columns = Object.keys(row);
        if (columns.some((c) => !/^[a-z_]+$/.test(c)))
          throw Error("Invalid backup column.");
        await client.query(
          `INSERT INTO public."${table.name}" (${columns.map((c) => '"' + c + '"').join(",")}) VALUES (${columns.map((_, i) => "$" + (i + 1)).join(",")})`,
          columns.map((c) => row[c]),
        );
      }
      const hasId = (
        await client.query(
          "SELECT 1 FROM information_schema.columns WHERE table_schema='public' AND table_name=$1 AND column_name='id'",
          [table.name],
        )
      ).rowCount;
      const sequence = hasId
        ? (
            await client.query(
              "SELECT pg_get_serial_sequence($1,'id') AS seq",
              [table.name],
            )
          ).rows[0].seq
        : null;
      if (sequence)
        await client.query(
          `SELECT setval($1::regclass,COALESCE((SELECT max(id) FROM public."${table.name}"),0)+1,false)`,
          [sequence],
        );
      done.add(table.name);
    }
    for (const file of snapshot.files) {
      const destination = resolve(target, file.path);
      if (!destination.startsWith(target + sep))
        throw Error("Invalid restore path.");
      await mkdir(resolve(destination, ".."), { recursive: true });
      await writeFile(destination, Buffer.from(file.data, "base64"), {
        flag: "wx",
        mode: 0o600,
      });
      written.push(destination);
    }
    await client.query("COMMIT");
    return { tables: done.size, media: snapshot.files.length };
  } catch (e) {
    await client.query("ROLLBACK").catch(() => {});
    for (const file of written) await unlink(file).catch(() => {});
    throw e;
  } finally {
    client.release();
    await pool.end();
  }
}
