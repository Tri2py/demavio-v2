import { AsyncLocalStorage } from "node:async_hooks";
import { Pool, types, type PoolClient } from "pg";
export type Row = Record<string, any>;
types.setTypeParser(20, (value) => {
  const n = Number(value);
  if (!Number.isSafeInteger(n)) throw new Error("Unsafe database integer");
  return n;
});
types.setTypeParser(1700, Number);
types.setTypeParser(1184, (value) => new Date(value).toISOString());
const globals = globalThis as unknown as { demavioPool?: Pool };
const context = new AsyncLocalStorage<{
  client: Pick<PoolClient, "query">;
  inTransaction: boolean;
}>();
export function db() {
  if (!process.env.DATABASE_URL)
    throw new Error("Set DATABASE_URL and run npm run db:migrate.");
  if (globals.demavioPool) return globals.demavioPool;
  const ca = process.env.DATABASE_SSL_CA?.replaceAll("\\n", "\n").trim();
  const url = new URL(process.env.DATABASE_URL);
  if (ca) {
    for (const option of ["ssl", "sslmode", "sslcert", "sslkey", "sslrootcert", "uselibpqcompat"])
      url.searchParams.delete(option);
  }
  const pool = new Pool({
    connectionString: url.href,
    ...(ca ? { ssl: { ca, rejectUnauthorized: true } } : {}),
    max: 10,
    connectionTimeoutMillis: 10000,
    idleTimeoutMillis: 30000,
  });
  pool.on("error", (error) => {
    console.error("Idle database connection failed", error.name);
  });
  globals.demavioPool = pool;
  return pool;
}
export function parameters(sql: string) {
  let i = 0;
  return sql.replace(/'(?:''|[^'])*'|"(?:""|[^"])*"|\?/g, (part) =>
    part === "?" ? `$${++i}` : part,
  );
}
export async function all(sql: string, ...values: any[]): Promise<Row[]> {
  return (
    await (context.getStore()?.client || db()).query(parameters(sql), values)
  ).rows;
}
export async function one(
  sql: string,
  ...values: any[]
): Promise<Row | undefined> {
  return (await all(sql, ...values))[0];
}
export async function run(sql: string, ...values: any[]) {
  const r = await (context.getStore()?.client || db()).query(
    parameters(sql),
    values,
  );
  return { changes: r.rowCount || 0 };
}
export async function transaction<T>(work: () => Promise<T>): Promise<T> {
  const existing = context.getStore();
  if (existing?.inTransaction) return work();
  const client = existing?.client || (await db().connect());
  try {
    await client.query("BEGIN");
    const result = await context.run({ client, inTransaction: true }, work);
    await client.query("COMMIT");
    return result;
  } catch (error) {
    await client.query("ROLLBACK");
    throw error;
  } finally {
    if (!existing) (client as PoolClient).release();
  }
}
export const now = () => new Date().toISOString();
export async function insert(table: string, value: Row): Promise<number> {
  const keys = Object.keys(value);
  if (![table, ...keys].every((k) => /^[a-z_]+$/.test(k)))
    throw new Error("Invalid database identifier");
  const hasId = !table.startsWith("node_") && table !== "platform_app_conversation";
  const sql = `INSERT INTO ${table} (${keys.map((k) => `"${k}"`).join(",")}) VALUES (${keys.map(() => "?").join(",")})${hasId ? " RETURNING id" : ""}`;
  const rows = await all(sql, ...keys.map((k) => value[k]));
  return hasId ? Number(rows[0].id) : 0;
}
export async function withTestDatabase<T>(
  client: Pick<PoolClient, "query">,
  work: () => Promise<T>,
) {
  if (process.env.NODE_ENV !== "test")
    throw new Error("Test database injection is test-only");
  return context.run({ client, inTransaction: false }, work);
}
