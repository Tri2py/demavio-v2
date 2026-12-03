import {
  createHash,
  randomBytes,
  pbkdf2Sync,
  timingSafeEqual,
} from "node:crypto";
import { all, one, run, transaction, insert, now, type Row } from "./db";
export class ServiceError extends Error {
  constructor(
    public code: string,
    message: string,
    public status = 400,
  ) {
    super(message);
  }
}
export const hash = (value: string) =>
  createHash("sha256").update(value).digest("hex");
export function hashEquals(a: string, b: string) {
  const bufA = Buffer.from(a, "utf8");
  const bufB = Buffer.from(b, "utf8");
  return bufA.length === bufB.length && timingSafeEqual(bufA, bufB);
}
export function clientFingerprint(headers: Headers) {
  const forwarded = headers.get("x-forwarded-for")?.split(",")[0]?.trim();
  const realIp = headers.get("x-real-ip")?.trim();
  return hash("ip:" + (forwarded || realIp || "local"));
}
export function verifyOrigin(headers: Headers, requestUrl: string) {
  const fetchSite = headers.get("sec-fetch-site");
  if (fetchSite && !["same-origin", "same-site", "none"].includes(fetchSite)) {
    throw new ServiceError("csrf_failed", "حدّث الصفحة ثم أعد المحاولة.", 403);
  }
  const rawOrigin = headers.get("origin");
  if (!rawOrigin) {
    throw new ServiceError("csrf_failed", "حدّث الصفحة ثم أعد المحاولة.", 403);
  }
  try {
    const actual = new URL(rawOrigin).origin;
    const expected = new URL(process.env.PUBLIC_ORIGIN || requestUrl).origin;
    if (!hashEquals(actual, expected)) {
      throw new ServiceError("csrf_failed", "حدّث الصفحة ثم أعد المحاولة.", 403);
    }
  } catch (error) {
    if (error instanceof ServiceError) throw error;
    throw new ServiceError("csrf_failed", "حدّث الصفحة ثم أعد المحاولة.", 403);
  }
}
export const token = () => randomBytes(32).toString("hex");
const DUMMY_PASSWORD_HASH =
  "pbkdf2_sha256$600000$00000000000000000000000000000000$AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA=";
export function dummyPasswordVerify(password: string) {
  return verifyPassword(password, DUMMY_PASSWORD_HASH);
}
export const administrator = (user: Row) =>
  !!user.is_superuser || user.role === "administrator";
export async function rateLimit(key: string, limit: number, seconds = 3600) {
  const row = await one(
    "INSERT INTO node_limits(key,count,expires) VALUES(?,1,?) ON CONFLICT(key) DO UPDATE SET count=CASE WHEN node_limits.expires<=? THEN 1 ELSE node_limits.count+1 END, expires=CASE WHEN node_limits.expires<=? THEN EXCLUDED.expires ELSE node_limits.expires END RETURNING count",
    key,
    Date.now() + seconds * 1000,
    Date.now(),
    Date.now(),
  );
  if (row!.count > limit)
    throw new ServiceError(
      "rate_limit",
      "Too many requests. Try again later.",
      429,
    );
}
export function passwordHash(password: string) {
  const salt = randomBytes(16).toString("hex"),
    iterations = 600000;
  return `pbkdf2_sha256$${iterations}$${salt}$${pbkdf2Sync(password, salt, iterations, 32, "sha256").toString("base64")}`;
}
export function verifyPassword(password: string, encoded: string) {
  try {
    const [algorithm, iterations, salt, expected] = encoded.split("$");
    if (
      algorithm !== "pbkdf2_sha256" ||
      +iterations > 2000000 ||
      +iterations < 1
    )
      return false;
    const derived = pbkdf2Sync(password, salt, +iterations, 32, "sha256"),
      saved = Buffer.from(expected, "base64");
    return saved.length === derived.length && timingSafeEqual(saved, derived);
  } catch {
    return false;
  }
}
export async function userForSession(raw: string | undefined) {
  if (!raw) return undefined;
  return await one(
    "SELECT u.* FROM node_sessions s JOIN platform_app_adminuser u ON u.id=s.user_id WHERE s.token_hash=? AND s.expires>? AND u.is_active=1 AND u.is_staff=1",
    hash(raw),
    Date.now(),
  );
}
export async function requireUser(
  raw: string | undefined,
  roles = ["administrator", "editor", "handler"],
) {
  const user = await userForSession(raw);
  if (!user)
    throw new ServiceError("unauthenticated", "سجل الدخول أولًا.", 401);
  if (!administrator(user) && !roles.includes(user.role))
    throw new ServiceError("forbidden", "ليس لديك صلاحية.", 403);
  return user;
}
export async function audit(
  kind: string,
  entityId = "",
  actor: number | null = null,
) {
  await insert("platform_app_auditevent", {
    kind,
    entity_id: entityId,
    actor_id: actor,
    operation_id: randomBytes(16).toString("hex"),
    created_at: now(),
  });
}
export async function permittedEnquiries(user: Row) {
  if (administrator(user))
    return await all(
      "SELECT * FROM platform_app_enquiry ORDER BY created_at DESC",
    );
  if (user.role === "handler")
    return await all(
      "SELECT * FROM platform_app_enquiry WHERE assigned_to_id=? ORDER BY created_at DESC",
      user.id,
    );
  return [];
}
export async function verifyConversation(id: string, secret: string) {
  const c = await one(
    "SELECT * FROM platform_app_conversation WHERE id=?",
    id.replaceAll("-", ""),
  );
  if (
    !c ||
    !hashEquals(c.token_hash, hash(secret)) ||
    new Date(c.expires_at).getTime() < Date.now()
  )
    throw new ServiceError("not_found", "المحادثة غير متاحة.", 404);
  return c;
}
