import { test as nodeTest, before, after, mock } from "node:test";
import nodemailer from "nodemailer";
import assert from "node:assert/strict";
import { translator } from "../server/translations";
import type { Row } from "../server/db";
import { DatabaseSync } from "node:sqlite";
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { randomUUID } from "node:crypto";
Object.assign(process.env, { NODE_ENV: "test" });
process.env.DEMAVIO_SHOW_FIXTURES = "true";
process.env.PUBLIC_ORIGIN = "http://127.0.0.1:3000";
import {
  db,
  all,
  one,
  run,
  insert,
  now,
  withTestDatabase,
  transaction,
  parameters,
} from "../server/db";
import { PGlite } from "@electric-sql/pglite";
import { readFileSync } from "node:fs";
const pg = new PGlite();
const adapter = {
  query: async (sql: string, values: any[] = []) => {
    const r = await pg.query(sql, values);
    return {
      rows: r.rows.map((row: any) =>
        Object.fromEntries(
          Object.entries(row).map(([k, v]) => [
            k,
            v instanceof Date ? v.toISOString() : v,
          ]),
        ),
      ),
      rowCount: r.affectedRows,
    };
  },
} as any;
function test(name: string, fn: () => Promise<void> | void) {
  nodeTest(name, () =>
    withTestDatabase(adapter, async () => {
      await fn();
    }),
  );
}
before(async () => {
  await pg.exec(readFileSync("db/migrations/001_initial.sql", "utf8"));
  await pg.exec(readFileSync("db/migrations/002_web_completion.sql", "utf8"));
  await pg.exec(readFileSync("db/migrations/003_assistant_provider_consent.sql", "utf8"));
  await pg.exec(readFileSync("db/migrations/004_assistant_solution.sql", "utf8"));
  await pg.exec(readFileSync("db/migrations/005_telegram_notifications.sql", "utf8"));
  await pg.exec(readFileSync("db/migrations/006_assistant_consent_provider.sql", "utf8"));
  await pg.exec(readFileSync("db/migrations/007_site_guide_scope.sql", "utf8"));
  const sqlite = new DatabaseSync(resolve(process.env.DEMAVIO_TEST_SQLITE_PATH || "data/demavio.sqlite"), {
    readOnly: true,
  });
  const tableNames = [
    ...readFileSync("db/migrations/001_initial.sql", "utf8").matchAll(
      /CREATE TABLE public\."?(\w+)"?\s*\(/g,
    ),
  ].map((m) => m[1]);
  await pg.exec("BEGIN; SET CONSTRAINTS ALL DEFERRED;");
  for (const table of tableNames.filter(
    (t) => t.startsWith("platform_app_") && t !== "platform_app_adminuser",
  )) {
    if (
      [
        "platform_app_enquiry",
        "platform_app_conversation",
        "platform_app_message",
        "platform_app_enquirystatushistory",
        "platform_app_internalnote",
        "platform_app_enquiryprojectsnapshot",
        "platform_app_auditevent",
        "platform_app_projectrevision",
      ].includes(table)
    )
      continue;
    for (const row of sqlite.prepare(`SELECT * FROM ${table}`).all()) {
      const keys = Object.keys(row);
      await pg.query(
        `INSERT INTO ${table} (${keys.map((k) => '"' + k + '"').join(",")}) VALUES (${keys.map((_, i) => "$" + (i + 1)).join(",")})`,
        keys.map((k) => row[k]),
      );
    }
  }
  await pg.exec("COMMIT");
  sqlite.close();
  for (const table of tableNames.filter(
    (t) => t.startsWith("platform_app_") && t !== "platform_app_conversation",
  ))
    await pg.exec(
      `SELECT setval(pg_get_serial_sequence('${table}','id'),COALESCE((SELECT max(id) FROM ${table}),0)+1,false)`,
    );
  await withTestDatabase(adapter, async () => {
    owner.id = await insert("platform_app_adminuser", {
      username: "test-owner",
      email: "admin@example.test",
      password: passwordHash("Migration-fixture-password-882"),
      first_name: "",
      last_name: "",
      is_staff: 1,
      is_superuser: 1,
      is_active: 1,
      role: "administrator",
      date_joined: now(),
      last_login: null,
    });
  });
});
after(async () => {
  await pg.close();
});
import {
  featuredCards, projectCardData, projectChoices, projects, publishedProject, search, taxonomies,
} from "../server/catalog";
import { saveEnquiry, updateEnquiry, enquiryDetail } from "../server/enquiries";
import {
  passwordHash,
  verifyPassword,
  requireUser,
  hash,
  clientFingerprint,
  throttlePublicRead,
  rateLimit,
} from "../server/security";
import { requirementsSchema } from "../server/contracts";
import { workflow } from "../server/assistant";
import { saveProject } from "../server/admin";
import { localizeContent, mediaSchema, demoSchema } from "../server/content";
import { detectMedia, resolveMedia } from "../server/uploads";
import {
  enquiryPage,
  enquiriesCsv,
  updateStaff,
  revisions,
  restoreRevision,
  saveAssistantSettings,
  reindex,
  saveEvaluation,
  runEvaluations,
} from "../server/admin-operations";
import { maintain } from "../server/maintenance";
import { seal, unseal } from "../server/backup";
import { randomBytes } from "node:crypto";
import { NextRequest } from "next/server";
import { GET, POST } from "../app/api/v1/[...path]/route";
const payload = () => ({
  idempotency_key: randomUUID(),
  name: "Migration test",
  email: "test@example.test",
  summary: "Synthetic migration verification",
  kind: "general",
  source: "direct",
  consent: true,
  reviewed: true,
  project_ids: [],
});
const owner = { id: 0, is_superuser: 1, role: "administrator" };
test("created account logs in, receives reset email, and logs in with the new password", async () => {
  const { createStaff } = await import("../server/staff");
  const { requestPasswordReset, finishPasswordReset } =
    await import("../server/password-recovery");
  const email = "mail-flow@example.test",
    oldPassword = "Original-password-12345",
    newPassword = "Replacement-password-67890";
  await createStaff(owner, {
    email: " MAIL-FLOW@example.test ",
    password: oldPassword,
    name: "Email Flow",
    role: "editor",
  });
  const login = async (password: string) =>
    POST(
      new NextRequest("http://127.0.0.1:3000/api/v1/auth/login/", {
        method: "POST",
        headers: {
          origin: process.env.PUBLIC_ORIGIN!,
          "content-type": "application/json",
        },
        body: JSON.stringify({ email, password }),
      }),
      { params: Promise.resolve({ path: ["auth", "login"] }) },
    );
  assert.equal((await login(oldPassword)).status, 200);
  const previousHost = process.env.SMTP_HOST,
    previousFrom = process.env.SMTP_FROM;
  const messages: any[] = [];
  const transport = mock.method(nodemailer, "createTransport", (() => ({
    sendMail: async (message: any) => {
      messages.push(message);
      return { accepted: [message.to] };
    },
  })) as any);
  try {
    process.env.SMTP_HOST = "smtp.example.test";
    process.env.SMTP_FROM = "Demavio <sender@example.test>";
    const known = await requestPasswordReset({
      email: " MAIL-FLOW@example.test ",
    });
    const unknown = await requestPasswordReset({
      email: "unknown@example.test",
    });
    assert.deepEqual(known, unknown);
    assert.equal(messages.length, 1);
    assert.equal(messages[0].to, email);
    assert.ok(messages[0].html.includes("Demavio"));
    const link = new URL(messages[0].text.match(/http:\/\/[^\s]+/)[0]);
    assert.equal(link.pathname, "/admin/reset-password/");
    const secret = new URLSearchParams(link.hash.slice(1)).get("token")!;
    assert.equal(secret.length, 64);
    assert.ok(
      await one(
        "SELECT token_hash FROM node_password_resets WHERE token_hash=?",
        hash(secret),
      ),
    );
    assert.equal(
      await one(
        "SELECT token_hash FROM node_password_resets WHERE token_hash=?",
        secret,
      ),
      undefined,
    );
    await finishPasswordReset({
      token: secret,
      password: newPassword,
      confirm: newPassword,
    });
    assert.equal((await login(oldPassword)).status, 401);
    assert.equal((await login(newPassword)).status, 200);
    await assert.rejects(
      finishPasswordReset({
        token: secret,
        password: newPassword,
        confirm: newPassword,
      }),
    );
  } finally {
    transport.mock.restore();
    if (previousHost === undefined) delete process.env.SMTP_HOST;
    else process.env.SMTP_HOST = previousHost;
    if (previousFrom === undefined) delete process.env.SMTP_FROM;
    else process.env.SMTP_FROM = previousFrom;
  }
});
test("PostgreSQL transactions roll back failed writes", async () => {
  const key = "rollback-" + randomUUID();
  await assert.rejects(
    transaction(async () => {
      await run(
        "INSERT INTO node_limits(key,count,expires) VALUES(?,1,?)",
        key,
        Date.now(),
      );
      throw new Error("abort");
    }),
  );
  assert.equal(
    await one("SELECT * FROM node_limits WHERE key=?", key),
    undefined,
  );
  assert.equal(
    parameters("SELECT '?' AS literal, ? AS parameter"),
    "SELECT '?' AS literal, $1 AS parameter",
  );
});
test("local email login issues a protected session and logout revokes it", async () => {
  const request = (path: string, body: unknown, cookie = "") =>
    POST(
      new NextRequest("http://127.0.0.1:3000/api/v1/" + path + "/", {
        method: "POST",
        headers: {
          origin: "http://127.0.0.1:3000",
          "content-type": "application/json",
          cookie,
        },
        body: JSON.stringify(body),
      }),
      { params: Promise.resolve({ path: path.split("/") }) },
    );
  assert.equal(
    (
      await request("auth/login", {
        email: "admin@example.test",
        password: "incorrect",
      })
    ).status,
    401,
  );
  const result = await request("auth/login", {
    email: "admin@example.test",
    password: "Migration-fixture-password-882",
  });
  assert.equal(result.status, 200);
  const cookie = result.headers.get("set-cookie")!;
  assert.ok(cookie.includes("HttpOnly"));
  const raw = cookie.match(/demavio_session=([^;]+)/)![1];
  assert.equal((await requireUser(raw)).id, owner.id);
  assert.equal(
    (await request("auth/logout", {}, "demavio_session=" + raw)).status,
    200,
  );
  await assert.rejects(requireUser(raw));
});
test("account creation is owner-only and enforces unique email", async () => {
  const { createStaff } = await import("../server/staff");
  const input = {
    email: "editor@example.test",
    password: "Strong-editor-password-123",
    name: "Test Editor",
    role: "editor",
  };
  await assert.rejects(
    createStaff({ id: owner.id, role: "editor", is_superuser: 0 }, input),
  );
  const result = await createStaff(owner, input);
  assert.equal(result.user.role, "editor");
  const saved = await one(
    "SELECT * FROM platform_app_adminuser WHERE id=?",
    result.user.id,
  );
  assert.equal(saved!.is_superuser, 0);
  assert.ok(verifyPassword(input.password, saved!.password));
  await assert.rejects(
    createStaff(owner, { ...input, email: "EDITOR@example.test" }),
  );
});
test("password reset expires, is single use, and revokes sessions", async () => {
  const { finishPasswordReset } = await import("../server/password-recovery");
  const user = await one(
    "SELECT * FROM platform_app_adminuser WHERE email=?",
    "editor@example.test",
  );
  const secret = "b".repeat(64),
    expired = "c".repeat(64);
  await run(
    "INSERT INTO node_password_resets(token_hash,user_id,expires) VALUES(?,?,?)",
    hash(secret),
    user!.id,
    Date.now() + 60000,
  );
  await run(
    "INSERT INTO node_password_resets(token_hash,user_id,expires) VALUES(?,?,?)",
    hash(expired),
    user!.id,
    Date.now() - 1,
  );
  await insert("node_sessions", {
    token_hash: hash("reset-session"),
    user_id: user!.id,
    expires: Date.now() + 60000,
  });
  const password = "New-editor-password-456";
  await assert.rejects(
    finishPasswordReset({ token: expired, password, confirm: password }),
  );
  await assert.rejects(
    finishPasswordReset({ token: secret, password, confirm: "mismatch" }),
  );
  await finishPasswordReset({ token: secret, password, confirm: password });
  assert.ok(
    verifyPassword(
      password,
      (await one(
        "SELECT password FROM platform_app_adminuser WHERE id=?",
        user!.id,
      ))!.password,
    ),
  );
  await assert.rejects(requireUser("reset-session"));
  await assert.rejects(
    finishPasswordReset({ token: secret, password, confirm: password }),
  );
});
test("catalog reads imported records and filters real taxonomy slugs", async () => {
  const rows = await projects();
  assert.equal(Object.getPrototypeOf(rows[0].features[0]), Object.prototype);
  assert.ok(rows.length >= 3);
  const result = await search(new URLSearchParams("business=retail"));
  assert.ok(result.results.every((p) => p.business_area.slug === "retail"));
  const noMatches = await search(new URLSearchParams("q=unmatched-query-771"));
  assert.equal(noMatches.count, 0);
  assert.equal(noMatches.catalogEmpty, false);
});
test("home and enquiry listings match published catalogue order and media", async () => {
  const catalogue = await projects();
  const cards = await featuredCards("ar");
  const choices = await projectChoices("ar");
  assert.deepEqual(choices, catalogue.map(({ id, name, availability }) => ({ id, name, availability })));
  assert.deepEqual(cards.map(p => p.id), catalogue.slice(0, 3).map(p => p.id));
  cards.forEach((card, index) => {
    const full = catalogue[index];
    assert.equal(card.business_area.slug, full.business_area.slug);
    assert.deepEqual(card.media.map((m: Row) => m.id), full.media.map((m: Row) => m.id));
    assert.deepEqual(card.features.map((f: Row) => f.id), full.features.map((f: Row) => f.id));
    assert.ok(!("downloads" in card) && !("demos" in card));
  });
});
test("featured cards use one query and send only localized previews to the browser", async () => {
  const query = mock.method(adapter, "query");
  try {
    const cards = await featuredCards("en", 6);
    assert.equal(query.mock.callCount(), 1);
    const catalogue = await projects();
    assert.equal(query.mock.callCount(), 3);
    assert.deepEqual(cards.map(p => p.id), catalogue.slice(0, 6).map(p => p.id));
    assert.deepEqual(await publishedProject(cards[0].slug), catalogue[0]);
    assert.ok(JSON.stringify(cards.map(projectCardData)).length < JSON.stringify(cards).length);
    const card = projectCardData({
      ...cards[0],
      description: "a".repeat(238) + "📱 extra",
      media: [
        { kind: "video", url: "secret" },
        { kind: "image", image: "cover.jpg", alt: "Cover", translations: "secret" },
        { kind: "image", image: "secret" },
      ],
      features: [{ implemented: 0, name: "secret" }],
      translations: "secret",
      demos: [{ url: "secret" }],
      downloads: [{ url: "secret" }],
    });
    assert.equal(card.description, "a".repeat(238) + "…");
    assert.equal(card.media.length, 1);
    assert.equal(card.media[0].image, "cover.jpg");
    assert.ok(!JSON.stringify(card).includes("secret"));
  } finally {
    query.mock.restore();
  }
});
test("media storage reads, ranges and errors stay out of shared caches", async () => {
  const { GET: media } = await import("../app/media/[...path]/route");
  const root = process.env.MEDIA_ROOT;
  const bucket = process.env.SUPABASE_MEDIA_BUCKET;
  process.env.MEDIA_ROOT = resolve("public/static");
  delete process.env.SUPABASE_MEDIA_BUCKET;
  const read = (range?: string, file = "preview-clinic-booking.jpg") => media(
    new NextRequest("http://127.0.0.1:3000/media/project-cards/" + file, {
      headers: range ? { range } : {},
    }),
    { params: Promise.resolve({ path: ["project-cards", file] }) },
  );
  try {
    const full = await read();
    const partial = await read("bytes=1-3");
    const invalid = await read("bytes=-");
    const missing = await read(undefined, "missing.jpg");
    const responses = [full, partial, invalid, missing];
    assert.deepEqual(responses.map(r => r.status), [200, 206, 416, 404]);
    assert.ok(responses.every(r => r.headers.get("cache-control") === "private, no-store"));
    assert.deepEqual(await partial.arrayBuffer(), (await full.arrayBuffer()).slice(1, 4));
  } finally {
    if (root === undefined) delete process.env.MEDIA_ROOT;
    else process.env.MEDIA_ROOT = root;
    if (bucket !== undefined) process.env.SUPABASE_MEDIA_BUCKET = bucket;
  }
});
test("production discovery excludes development fixtures", async () => {
  process.env.DEMAVIO_SHOW_FIXTURES = "false";
  try {
    assert.ok((await projects()).every((p) => !p.fixture));
  } finally {
    process.env.DEMAVIO_SHOW_FIXTURES = "true";
  }
});
test("confirmed enquiry persists once and incompatible retries fail", async () => {
  const p = payload(),
    first = await saveEnquiry(p),
    again = await saveEnquiry(p);
  assert.equal(first.reference, again.reference);
  assert.equal(again.created, false);
  assert.equal(
    (await one(
      "SELECT COUNT(*) AS n FROM platform_app_enquiry WHERE reference=?",
      first.reference,
    ))!.n,
    1,
  );
  await assert.rejects(
    async () => await saveEnquiry({ ...p, summary: "Different payload" }),
    /مختلف/,
  );
});
test("consent and review are enforced on the server", async () => {
  await assert.rejects(
    async () => await saveEnquiry({ ...payload(), consent: false }),
  );
  await assert.rejects(
    async () => await saveEnquiry({ ...payload(), reviewed: false }),
  );
  await assert.rejects(
    async () => await saveEnquiry({ ...payload(), email: "", phone: "" }),
  );
});
test("drafts cannot be attached to enquiries", async () => {
  const p = (await projects())[0];
  await run(
    "UPDATE platform_app_project SET publication='draft' WHERE id=?",
    p.id,
  );
  try {
    assert.equal(await publishedProject(p.slug), undefined);
    assert.ok((await featuredCards("ar", 6)).every(card => card.id !== p.id));
    await assert.rejects(
      async () => await saveEnquiry({ ...payload(), project_ids: [p.id] }),
    );
  } finally {
    await run(
      "UPDATE platform_app_project SET publication='published' WHERE id=?",
      p.id,
    );
  }
});
test("staff visibility, status history, closure and note permissions", async () => {
  const reference = (await saveEnquiry(payload())).reference,
    id = (await one(
      "SELECT id FROM platform_app_enquiry WHERE reference=?",
      reference,
    ))!.id;
  await assert.rejects(
    async () => await enquiryDetail({ id: -1, role: "handler" }, id),
  );
  const updated = await updateEnquiry(owner, id, {
    status: "review",
    note: "Internal fixture",
  });
  assert.equal(updated.status, "review");
  assert.equal(updated.notes.length, 1);
  await assert.rejects(
    async () => await updateEnquiry(owner, id, { status: "completed" }),
  );
  await assert.rejects(
    async () => await updateEnquiry(owner, id, { status: "closed" }),
  );
  assert.equal(
    (
      await updateEnquiry(owner, id, {
        status: "closed",
        closure_reason: "Synthetic test finished",
      })
    ).status,
    "closed",
  );
});
test("Django-compatible password verification and session expiry", async () => {
  const encoded = passwordHash("Synthetic-test-password-882");
  assert.ok(verifyPassword("Synthetic-test-password-882", encoded));
  assert.equal(verifyPassword("wrong", encoded), false);
  await insert("node_sessions", {
    token_hash: hash("expired-test-token"),
    user_id: owner.id,
    expires: Date.now() - 1000,
  });
  await assert.rejects(async () => await requireUser("expired-test-token"));
});
test("rate limits persist without counting rejected requests or extending the window", async () => {
  const key = randomUUID();
  await rateLimit(key, 1, 60);
  const first = await one("SELECT count, expires FROM node_limits WHERE key=?", key);
  await assert.rejects(() => rateLimit(key, 1, 60), {
    code: "rate_limit",
    status: 429,
  });
  assert.deepEqual(await one("SELECT count, expires FROM node_limits WHERE key=?", key), first);
  await run("UPDATE node_limits SET expires=0 WHERE key=?", key);
  await rateLimit(key, 1, 60);
  assert.equal((await one("SELECT count FROM node_limits WHERE key=?", key))!.count, 1);
});

test("fingerprints normalize addresses and ignore arbitrary forwarding prefixes", () => {
  assert.equal(
    clientFingerprint(new Headers({ "x-forwarded-for": "192.0.2.2, 192.0.2.1" })),
    clientFingerprint(new Headers({ "x-real-ip": "192.0.2.1" })),
  );
  assert.equal(
    clientFingerprint(new Headers({ "x-real-ip": "2001:db8::1", "x-forwarded-for": "192.0.2.2" })),
    clientFingerprint(new Headers({ "x-real-ip": "2001:0DB8:0:0:0:0:0:1" })),
  );
  assert.equal(
    clientFingerprint(new Headers({ "x-forwarded-for": "unknown" })),
    clientFingerprint(new Headers()),
  );
  const previous = process.env.VERCEL;
  try {
    process.env.VERCEL = "1";
    const headers = new Headers({ "x-vercel-forwarded-for": "192.0.2.1", "x-real-ip": "192.0.2.2" });
    assert.equal(clientFingerprint(headers), hash("ip:192.0.2.1"));
    delete process.env.VERCEL;
    assert.equal(clientFingerprint(headers), hash("ip:192.0.2.2"));
  } finally {
    if (previous === undefined) delete process.env.VERCEL;
    else process.env.VERCEL = previous;
  }
});

test("public API bursts share a short throttle across reads without blocking health or other visitors", async () => {
  const headers = new Headers({ "x-real-ip": "192.0.2.10" });
  const fingerprint = clientFingerprint(headers);
  for (let i = 0; i < 30; i++) throttlePublicRead(fingerprint);
  const get = (path: string[], requestHeaders = headers) =>
    GET(new NextRequest("http://127.0.0.1:3000/api/v1/" + path.join("/"), {
      headers: requestHeaders,
    }), { params: Promise.resolve({ path }) });
  for (const path of [["projects"], ["projects", "demo"], ["taxonomies"], ["configuration"], ["content", "about"]]) {
    const res = await get(path);
    assert.equal(res.status, 429);
    assert.equal(res.headers.get("cache-control"), "no-store");
    const retry = Number(res.headers.get("retry-after"));
    assert.ok(retry >= 1 && retry <= 10);
    assert.equal((await res.json()).error.code, "rate_limit");
  }
  assert.equal((await get(["health"])).status, 200);
  assert.equal((await get(["configuration"], new Headers({ "x-real-ip": "192.0.2.11" }))).status, 200);
});

test("handoff and normalized enquiry quotas reject excess sends but allow idempotent replays", async () => {
  const headers = new Headers({
    "x-real-ip": "192.0.2.12",
    origin: process.env.PUBLIC_ORIGIN!,
    "content-type": "application/json",
  });
  const post = (path: string[], data: object) =>
    POST(new NextRequest("http://127.0.0.1:3000/api/v1/" + path.join("/"), {
      method: "POST", headers, body: JSON.stringify(data),
    }), { params: Promise.resolve({ path }) });
  const exhausted = (key: string, count: number) =>
    run("INSERT INTO node_limits(key,count,expires) VALUES(?,?,?)", key, count, Date.now() + 60_000);
  await exhausted("assistant:handoff:ip:" + clientFingerprint(headers), 20);
  const handoff = await post(["assistant", "handoff"], {
    conversation_id: randomUUID(), token: randomUUID(), summary: "Synthetic test", project_ids: [],
  });
  assert.equal(handoff.status, 429);
  assert.ok(Number(handoff.headers.get("retry-after")) > 0);
  const data = { ...payload(), email: "Quota@Example.test" };
  const saved = await saveEnquiry(data);
  await exhausted("enquiry:" + hash("quota@example.test"), 10);
  assert.equal((await post(["enquiries"], { ...data, idempotency_key: randomUUID() })).status, 429);
  const replay = await post(["enquiries"], data);
  assert.equal(replay.status, 200);
  assert.equal((await replay.json()).reference, saved.reference);
  await exhausted("enquiry:" + hash("+963944123456"), 10);
  assert.equal((await post(["enquiries"], { ...payload(), email: "", phone: "+٩٦٣ (٩٤٤) ١٢٣-٤٥٦" })).status, 429);
});
test("demo launch distinguishes temporary unavailability from exhausted quotas", async () => {
  const { POST: launch } = await import("../app/demos/[id]/launch/route");
  const headers = new Headers({ "x-real-ip": "192.0.2.13", origin: process.env.PUBLIC_ORIGIN! });
  const request = () => launch(
    new NextRequest("http://127.0.0.1:3000/demos/1/launch/", { method: "POST", headers }),
    { params: Promise.resolve({ id: "1" }) },
  );
  await run("INSERT INTO node_limits(key,count,expires) VALUES(?,60,?)",
    "demo-launch:ip:" + clientFingerprint(headers), Date.now() + 60_000);
  const blocked = await request();
  assert.equal(blocked.status, 429);
  assert.equal(blocked.headers.get("cache-control"), "no-store");
  assert.ok(Number(blocked.headers.get("retry-after")) > 0);
  const unavailable = await withTestDatabase({
    query: async () => { throw new Error("Simulated outage"); },
  }, request);
  assert.equal(unavailable.status, 503);
  assert.equal(unavailable.headers.has("retry-after"), false);
});
test("assistant keeps hard constraints and provides a new proposal for no match", async () => {
  const output = await workflow(
    requirementsSchema.parse({}),
    "عندي محل بدي مبيعات وديون بدون نت",
  );
  assert.equal(output.requirements.offline, true);
  for (const recommendation of output.recommendations) {
    if (recommendation.kind === "match")
      assert.ok(
        (await projects()).find((p) => p.id === recommendation.project_id)!
          .offline_capable,
      );
  }
  const proposal = await workflow(requirementsSchema.parse({}), "", {
    ...requirementsSchema.parse({}),
    business: "فضاء",
    problem: "رصد حركة الكويكبات",
  });
  assert.equal(proposal.outcome, "new_solution");
  assert.ok(proposal.proposal);
});

test("English discovery preserves canonical requirements and localizes its response", async () => {
  const output = await workflow(
    requirementsSchema.parse({}),
    "I run a shop and track sales and debts in a notebook. I need offline access for 3 users on mobile.",
    undefined,
    "en",
  );
  assert.equal(output.requirements.business, "تجارة");
  assert.equal(output.requirements.offline, true);
  assert.ok(output.requirements.feature_terms.includes("مبيعات"));
  assert.ok(output.requirements.platforms.includes("mobile-web"));
  assert.match(output.summary, /Business: Retail/);
  assert.doesNotMatch(output.summary, /[\u0600-\u06ff]/);
  for (const recommendation of output.recommendations) {
    assert.doesNotMatch(recommendation.name, /[\u0600-\u06ff]/);
    assert.ok(recommendation.url.startsWith("/projects/"));
    if (recommendation.kind === "match")
      assert.ok(
        (await projects()).find((p) => p.id === recommendation.project_id)
          ?.offline_capable,
      );
  }
  const corrected = await workflow(
    output.requirements,
    "offline is not required",
    undefined,
    "en",
  );
  assert.equal(corrected.requirements.offline, false);
  assert.equal(corrected.requirements.problem, output.requirements.problem);
});

test("English catalog search finds the existing Arabic content without rewriting it", async () => {
  const english = await search(new URLSearchParams({ q: "inventory" }));
  assert.ok(english.count > 0);
  assert.ok(english.results.some((p) => p.name.includes("مثال تطوير")));
  const tr = translator("en");
  assert.equal(tr("المشاريع"), "Projects");
  assert.equal(translator("ar")("المشاريع"), "المشاريع");
  assert.equal(tr("/projects/retail/"), "/projects/retail/");
  assert.equal(tr("Client-written brief"), "Client-written brief");
});
test("content and health are Node API responses; cross-origin writes are rejected", async () => {
  const health = await GET(
    new NextRequest("http://127.0.0.1:3000/api/v1/health/"),
    { params: Promise.resolve({ path: ["health"] }) },
  );
  assert.equal(health.status, 200);
  assert.equal((await health.json()).runtime, "nodejs");
  const denied = await POST(
    new NextRequest("http://127.0.0.1:3000/api/v1/enquiries/", {
      method: "POST",
      headers: {
        origin: "https://other.example",
        "content-type": "application/json",
      },
      body: JSON.stringify(payload()),
    }),
    { params: Promise.resolve({ path: ["enquiries"] }) },
  );
  assert.equal(denied.status, 403);
});
test("anonymous users cannot read staff enquiries", async () => {
  const r = await GET(
    new NextRequest("http://127.0.0.1:3000/api/v1/admin/enquiries/"),
    { params: Promise.resolve({ path: ["admin", "enquiries"] }) },
  );
  assert.equal(r.status, 401);
});
test("project editing validates taxonomy and records a revision", async () => {
  const p = (await projects())[0],
    data = {
      name: "Migration draft",
      slug: "migration-" + randomUUID(),
      description: "Synthetic description",
      problem: "Synthetic problem",
      business_area_id: p.business_area_id,
      project_type_id: p.project_type_id,
      platform_ids: p.platforms.map((t: any) => t.id),
      features: [{ name: "Test feature", implemented: true }],
    };
  const saved = await saveProject(owner, null, data);
  assert.equal(saved.publication, "draft");
  assert.ok(
    await one(
      "SELECT id FROM platform_app_projectrevision WHERE project_id=?",
      saved.id,
    ),
  );
  await assert.rejects(
    async () =>
      await saveProject(owner, null, {
        ...data,
        slug: "invalid-taxonomy",
        business_area_id: 999999,
      }),
  );
});

async function resourceProject() {
  const p = (await projects())[0];
  return {
    name: "مشروع اختبار موارد",
    slug: "resources-" + randomUUID(),
    description: "وصف اختبار الموارد",
    problem: "تنظيم العمل للاختبار",
    audience: "فريق اختبار",
    limitations: "مثال تطوير فقط",
    publication: "draft",
    fixture: true,
    business_area_id: p.business_area_id,
    project_type_id: p.project_type_id,
    platform_ids: p.platforms.map((t: Row) => t.id),
    features: [
      {
        name: "ميزة اختبار",
        implemented: true,
        translations: { en: { name: "Verified feature" } },
      },
    ],
    translations: {
      en: { name: "Resource test", description: "English project content" },
    },
  };
}
test("project resources preserve demo identities, isolate related IDs and localize authored content", async () => {
  const data = await resourceProject(),
    demo = {
      kind: "representation",
      status: "active",
      url: "",
      local_fixture: true,
      platform: "ويب",
      roles: "زائر",
      description: "تمثيل اختبار",
      isolation_approved: false,
      cleanup_policy: "إعادة تحميل الصفحة",
      session_minutes: 30,
    };
  const created = await saveProject(owner, null, {
    ...data,
    demos: [demo],
    downloads: [
      {
        label: "ملف عام",
        url: "https://example.test/file.pdf",
        approved: false,
      },
    ],
  });
  const edited = await saveProject(owner, created.id, {
    ...data,
    name: "اسم معدل",
    demos: [{ ...demo, id: created.demos[0].id }],
    downloads: [
      {
        id: created.downloads[0].id,
        label: "ملف عام",
        url: "https://example.test/file.pdf",
        approved: true,
      },
    ],
  });
  assert.equal(edited.demos[0].id, created.demos[0].id);
  assert.equal(edited.downloads[0].id, created.downloads[0].id);
  assert.equal(localizeContent(edited, "en").name, "Resource test");
  assert.equal(
    localizeContent(edited, "en").features[0].name,
    "Verified feature",
  );
  assert.equal(localizeContent(edited, "ar").name, "اسم معدل");
  await assert.rejects(() =>
    saveProject(owner, null, {
      ...data,
      slug: "foreign-" + randomUUID(),
      demos: [{ ...demo, id: created.demos[0].id }],
    }),
  );
  assert.equal(
    (
      await one(
        "SELECT project_id FROM platform_app_demoendpoint WHERE id=?",
        created.demos[0].id,
      )
    )?.project_id,
    created.id,
  );
});
test("publishing requires image approval and keeps already-published slugs stable", async () => {
  const data = await resourceProject();
  await assert.rejects(() =>
    saveProject(owner, null, { ...data, publication: "published" }),
  );
  const saved = await saveProject(owner, null, {
    ...data,
    publication: "published",
    fallback_approved: true,
  });
  await assert.rejects(() =>
    saveProject(owner, saved.id, {
      ...data,
      slug: "renamed-" + randomUUID(),
      fallback_approved: true,
    }),
  );
});
test("media validation rejects scripts, unsafe paths and unapproved external demos", async () => {
  assert.throws(() => detectMedia(Buffer.from('<svg onload="alert(1)"/>')));
  assert.equal(
    detectMedia(Buffer.from([137, 80, 78, 71, 13, 10, 26, 10])).kind,
    "image",
  );
  for (const path of [
    "../.env.local",
    "uploads/../../secret.png",
    "C:/secret.png",
    "uploads\\secret.png",
  ])
    assert.throws(() => resolveMedia(path));
  assert.equal(
    mediaSchema.safeParse({
      kind: "image",
      url: "javascript:alert(1)",
      alt: "unsafe",
    }).success,
    false,
  );
  assert.equal(
    demoSchema.safeParse({
      kind: "live",
      status: "active",
      url: "https://example.test/",
      platform: "Web",
      roles: "Visitor",
      description: "Test",
      cleanup_policy: "Reset",
      session_minutes: 30,
      isolation_approved: false,
    }).success,
    false,
  );
});
test("revision restoration is authorized, returns to draft and retains current demo links", async () => {
  const data = await resourceProject(),
    created = await saveProject(owner, null, {
      ...data,
      fallback_approved: true,
      publication: "published",
    });
  const before = (await revisions(owner, created.id))[0];
  await saveProject(owner, created.id, {
    ...data,
    name: "Second revision",
    fallback_approved: true,
    publication: "published",
  });
  await assert.rejects(() =>
    restoreRevision({ id: -1, role: "handler" }, created.id, before.id),
  );
  const restored = await restoreRevision(owner, created.id, before.id);
  assert.equal(restored.name, data.name);
  assert.equal(restored.publication, "draft");
  assert.equal(restored.slug, created.slug);
  assert.equal((await revisions(owner, created.id)).length, 3);
});
test("staff changes revoke sessions, enforce roles and prevent administrator lockout", async () => {
  const id = await insert("platform_app_adminuser", {
    username: "managed-" + randomUUID(),
    email: "managed-" + randomUUID() + "@example.test",
    password: passwordHash("Strong-managed-password-88"),
    first_name: "Managed",
    last_name: "",
    is_staff: 1,
    is_active: 1,
    is_superuser: 0,
    role: "editor",
    date_joined: now(),
    last_login: null,
  });
  await insert("node_sessions", {
    token_hash: "managed-session",
    user_id: id,
    expires: Date.now() + 100000,
  });
  await assert.rejects(() =>
    updateStaff({ id, role: "editor" }, id, {
      role: "administrator",
      active: true,
    }),
  );
  await updateStaff(owner, id, { role: "handler", active: false });
  assert.equal(
    (await one("SELECT is_active FROM platform_app_adminuser WHERE id=?", id))
      ?.is_active,
    0,
  );
  assert.equal(
    await one("SELECT user_id FROM node_sessions WHERE user_id=?", id),
    undefined,
  );
  await assert.rejects(() =>
    updateStaff(owner, owner.id, { role: "editor", active: false }),
  );
});
test("enquiry pages search across contacts, preserve assignment isolation and export safe CSV", async () => {
  const marker = "paging" + randomUUID();
  for (let n = 0; n < 32; n++)
    await saveEnquiry({ ...payload(), name: marker + String(n) });
  const page = await enquiryPage(
    owner,
    new URLSearchParams({ q: marker, page: "2" }),
  );
  assert.equal(page.count, 32);
  assert.equal(page.results.length, 2);
  assert.equal(page.pages, 2);
  const denied = await enquiryPage(
    { id: -123, role: "handler" },
    new URLSearchParams({ q: marker }),
  );
  assert.equal(denied.count, 0);
  await assert.rejects(() =>
    enquiryPage({ id: -123, role: "editor" }, new URLSearchParams()),
  );
  const csv = enquiriesCsv([
    {
      reference: "REQ",
      name: "  =HYPERLINK(1)",
      summary: 'Text, with "quotes"',
    },
  ]);
  assert.ok(csv.includes("'  =HYPERLINK(1)"));
  assert.ok(csv.includes('""quotes""'));
});
test("retention cleanup is gated by approval and removes expired personal records in dependency order", async () => {
  await run(
    "UPDATE platform_app_sitesettings SET privacy_approved=0 WHERE id=1",
  );
  const conversationId = randomUUID().replaceAll("-", "");
  await insert("platform_app_conversation", {
    id: conversationId,
    token_hash: "expiry-test",
    consent: 1,
    requirements: "{}",
    message_count: 1,
    expires_at: new Date(0).toISOString(),
    created_at: new Date(0).toISOString(),
  });
  await insert("platform_app_message", {
    conversation_id: conversationId,
    role: "user",
    text: "Synthetic test",
    created_at: new Date(0).toISOString(),
  });
  const first = await maintain();
  assert.equal(first.retention_enabled, false);
  assert.ok(
    await one(
      "SELECT id FROM platform_app_conversation WHERE id=?",
      conversationId,
    ),
  );
  await assert.rejects(() =>
    saveAssistantSettings(owner, {
      assistant_daily_limit: 500,
      assistant_conversation_limit: 20,
      conversation_days: 30,
      closed_enquiry_days: 365,
      privacy_approved: true,
    }),
  );
  await run(
    "UPDATE platform_app_sitesettings SET privacy_approved=1 WHERE id=1",
  );
  assert.equal((await maintain()).retention_enabled, false);
  await run(
    "UPDATE platform_app_contentpage SET approved=1 WHERE slug='privacy'",
  );
  const second = await maintain();
  assert.ok(second.expired_conversations >= 1);
  assert.equal(
    await one(
      "SELECT id FROM platform_app_conversation WHERE id=?",
      conversationId,
    ),
    undefined,
  );
  await run(
    "UPDATE platform_app_sitesettings SET privacy_approved=0 WHERE id=1",
  );
  await run(
    "UPDATE platform_app_contentpage SET approved=0 WHERE slug='privacy'",
  );
});
test("encrypted backup detects tampering and rejects an unrelated key", () => {
  const key = randomBytes(32),
    plain = Buffer.from("Private backup fixture"),
    archive = seal(plain, key);
  assert.ok(unseal(archive, key).equals(plain));
  assert.throws(() => unseal(archive, randomBytes(32)));
  const changed = Buffer.from(archive);
  changed[changed.length - 1] ^= 1;
  assert.throws(() => unseal(changed, key));
});

test("assistant knowledge and evaluation tools enforce roles and persist reproducible results", async () => {
  const editor = { id: -123, role: "editor" };
  await assert.rejects(() => reindex(editor));
  await assert.rejects(() => saveEvaluation(editor, { name: "Denied" }));
  await assert.rejects(() => runEvaluations(editor));
  const indexed = await reindex(owner);
  assert.equal(indexed.count, (await projects()).length);
  await saveEvaluation(owner, {
    name: "Clarification fixture",
    message: "Hello",
    expected: "clarification",
    approved: true,
    fixture: true,
  });
  await saveEvaluation(owner, {
    name: "Unapproved case",
    message: "Hello",
    expected: "advice",
    approved: false,
    fixture: false,
  });
  const runResult = await runEvaluations(owner);
  assert.ok(
    runResult.results.some(
      (r) => r.name === "Clarification fixture" && r.passed,
    ),
  );
  assert.ok(!runResult.results.some((r) => r.name === "Unapproved case"));
  assert.ok(
    await one(
      "SELECT id FROM platform_app_assistantevaluationrun ORDER BY id DESC LIMIT 1",
    ),
  );
});

test("authored taxonomy translations survive catalog joins and cannot override identifiers", async () => {
  const p = (await projects())[0],
    term = p.platforms[0];
  await run(
    "UPDATE platform_app_taxonomy SET translations=? WHERE id=?",
    JSON.stringify({ en: { name: "Translated platform" } }),
    term.id,
  );
  assert.equal(
    localizeContent(
      (await taxonomies()).find((t) => t.id === term.id)!,
      "en",
    ).name,
    "Translated platform",
  );
  assert.equal(
    localizeContent((await projects())[0], "en").platforms.find(
      (t: Row) => t.id === term.id,
    ).name,
    "Translated platform",
  );
  const invalid = localizeContent(
    {
      name: "Original",
      id: 11,
      url: "/safe/",
      translations: {
        en: { name: "Translated", id: 12, url: "https://bad.test/" },
      },
    },
    "en",
  );
  assert.equal(invalid.id, 11);
  assert.equal(invalid.url, "/safe/");
});

test("invalid demo URLs return validation failures without throwing from refinements", () => {
  const demo = {
    kind: "live",
    status: "maintenance",
    url: "not a URL",
    platform: "Web",
    roles: "Visitor",
    description: "Test",
    cleanup_policy: "Reset",
    session_minutes: 30,
  };
  assert.equal(demoSchema.safeParse(demo).success, false);
});


test("discovery respects word boundaries and the last explicit offline correction", async () => {
  const { mentions, offlineRequirement, requestKind } = await import("../server/discovery");
  assert.equal(mentions("livestock management", "stock"), false);
  assert.equal(mentions("بدي المبيعات والديون", "ديون"), true);
  assert.equal(offlineRequirement("بدون نت، تصحيح: الاتصال متاح"), false);
  assert.equal(offlineRequirement("الاتصال متاح، لكن أحتاج بدون نت"), true);
  assert.equal(offlineRequirement("offline is not required"), false);
  assert.equal(offlineRequirement("لم أحدد طريقة الاتصال"), null);
  assert.equal(requestKind([{availability:"showcase",kind:"customization"}]), "new_solution");
  assert.equal(requestKind([{availability:"ready",kind:"match"}]), "purchase");
});

test("assistant discovers published catalog vocabulary and distinguishes proposed capabilities", async () => {
  const project = (await projects())[0];
  const feature = await insert("platform_app_projectfeature", {
    project_id: project.id, name:"تتبع الشحنات", description:"", implemented:1, limitations:"", translations:"{}",
  });
  const proposed = await insert("platform_app_projectfeature", {
    project_id: project.id, name:"جدولة التوصيل", description:"", implemented:0, limitations:"", translations:"{}",
  });
  try {
    const output = await workflow(requirementsSchema.parse({}), "عندي محل وبدي تتبع الشحنات وجدولة التوصيل");
    assert.ok(output.requirements.feature_terms.includes("تتبع الشحنات"));
    assert.ok(output.requirements.feature_terms.includes("جدولة التوصيل"));
    const card = output.recommendations.find(p => p.project_id === project.id)!;
    assert.ok(card.matched_features.includes("تتبع الشحنات"));
    assert.ok(!card.matched_features.includes("جدولة التوصيل"));
    assert.ok(card.proposed_work.some(s => s.includes("جدولة التوصيل")));
    assert.equal(card.kind, "customization");
    assert.match(card.reason, /تتبع الشحنات/);
    await run("UPDATE platform_app_project SET publication='draft' WHERE id=?", project.id);
    const hidden = await workflow(requirementsSchema.parse({}), "عندي محل وبدي تتبع الشحنات");
    assert.ok(!hidden.recommendations.some(p => p.project_id === project.id));
    assert.ok(!hidden.requirements.feature_terms.includes("تتبع الشحنات"));
  } finally {
    await run("UPDATE platform_app_project SET publication=? WHERE id=?", project.publication, project.id);
    await run("DELETE FROM platform_app_projectfeature WHERE id IN (?,?)", feature, proposed);
  }
});

test("empty catalog offers a proposed new solution without invented project IDs", async () => {
  const published = await all("SELECT id FROM platform_app_project WHERE publication='published'");
  try {
    await run("UPDATE platform_app_project SET publication='draft' WHERE publication='published'");
    const output = await workflow(requirementsSchema.parse({}), "عندي محل وبسجل المبيعات والديون على دفتر");
    assert.equal(output.outcome, "new_solution");
    assert.deepEqual(output.recommendations, []);
    assert.ok(output.proposal);
    assert.ok(output.questions.length <= 2);
    assert.ok(output.unknowns.includes("platforms"));
    assert.ok(!output.unknowns.includes("skipped_fields"));
  } finally {
    for (const p of published) await run("UPDATE platform_app_project SET publication='published' WHERE id=?", p.id);
  }
});

test("showcase assistant handoff becomes a new-solution enquiry only after confirmation", async () => {
  const call = async (route: string, body: object) => POST(new NextRequest(`http://127.0.0.1:3000/api/v1/${route}/`, {
    method:"POST", headers:{origin:process.env.PUBLIC_ORIGIN!,"content-type":"application/json"},body:JSON.stringify(body),
  }), {params:Promise.resolve({path:route.split("/")})});
  const before = (await one("SELECT count(*) AS count FROM platform_app_enquiry"))!.count;
  const start = await (await call("assistant/start",{consent:true})).json();
  const response = await call("assistant/message",{...start, mode:undefined, prompt:undefined, operation_id:undefined, message:"عندي محل وبدي مخزون بدون نت"});
  assert.equal(response.status, 200);
  const showcase = (await projects()).find(p => p.availability === "showcase")!;
  const result = await call("assistant/handoff",{conversation_id:start.conversation_id,token:start.token,summary:"طلب تطوير حل مشابه للمخزون",project_ids:[showcase.id],kind:"customization"});
  assert.equal(result.status,200);
  assert.equal((await result.json()).enquiry_saved,false);
  const secret = result.headers.get("set-cookie")!.match(/demavio_handoff=([^;]+)/)![1];
  const handoff = JSON.parse((await one("SELECT content FROM node_handoffs WHERE token_hash=?",hash(secret)))!.content);
  assert.equal(handoff.kind,"new_solution");
  assert.equal((await one("SELECT count(*) AS count FROM platform_app_enquiry"))!.count,before);
  const saved = await saveEnquiry({
    ...payload(), ...handoff, business: "متجر", problem: "أحتاج متابعة حركة المخزون.",
  });
  assert.ok(saved.persisted);
  assert.ok(saved.reference);
});

test("idempotent enquiry retries do not consume the new-enquiry quota", async () => {
  const data = payload();
  let creations = 0;
  const reserve = async () => { creations++; };
  const first = await saveEnquiry(data,reserve);
  for (let i=0;i<12;i++) {
    const retry = await saveEnquiry(data,reserve);
    assert.equal(retry.reference,first.reference);
    assert.equal(retry.created,false);
  }
  assert.equal(creations,1);
  await assert.rejects(() => saveEnquiry({...data,summary:"A changed request with the same key"},reserve));
  assert.equal(creations,1);
});

test("Gemini opt-in is persisted and cannot be overridden by message payload", async () => {
  const call = async (route: string, body: object) => POST(new NextRequest(`http://127.0.0.1:3000/api/v1/${route}/`, {
    method:"POST", headers:{origin:process.env.PUBLIC_ORIGIN!,"content-type":"application/json"},body:JSON.stringify(body),
  }), {params:Promise.resolve({path:route.split("/")})});
  const start = await (await call("assistant/start", {consent:true, external_ai_consent:true})).json();
  const row = await one("SELECT external_ai_consent FROM platform_app_conversation WHERE id=?", start.conversation_id.replaceAll("-", ""));
  assert.equal(row!.external_ai_consent, 1);
  const noConsent = await (await call("assistant/start", {consent:true})).json();
  assert.equal((await one("SELECT external_ai_consent FROM platform_app_conversation WHERE id=?", noConsent.conversation_id.replaceAll("-", "")))!.external_ai_consent, 0);
  const override = await call("assistant/message", {conversation_id:noConsent.conversation_id,token:noConsent.token,message:"hello", external_ai_consent:true});
  assert.equal(override.status, 400);
});

test("the site guide requires provider-specific consent and redacts contacts before AI routing", async () => {
  const priorProvider = process.env.ASSISTANT_PROVIDER;
  const priorKey = process.env.ZAI_API_KEY;
  process.env.ASSISTANT_PROVIDER = "zai";
  process.env.ZAI_API_KEY = "synthetic-test-key";
  let calls = 0;
  const transport = mock.method(globalThis, "fetch", async (url: string, options: RequestInit) => {
    assert.equal(url, "https://api.z.ai/api/paas/v4/chat/completions");
    calls++;
    assert.equal(new Headers(options.headers).get("Authorization"), "Bearer synthetic-test-key");
    const request = JSON.parse(String(options.body));
    assert.equal(request.response_format.type, "json_object");
    assert.doesNotMatch(request.messages[1].content, /owner@example\.test|963944123456/);
    return Response.json({ choices: [{
      finish_reason: "stop",
      message: { content: JSON.stringify({ topic: "services" }) },
    }] });
  });
  const call = async (route: string, body: object) => POST(new NextRequest(`http://127.0.0.1:3000/api/v1/${route}/`, {
    method: "POST", headers: { origin: process.env.PUBLIC_ORIGIN!, "content-type": "application/json" },
    body: JSON.stringify(body),
  }), { params: Promise.resolve({ path: route.split("/") }) });
  try {
    for (const provider of [undefined, "gemini", "zai"]) {
      const start = await (await call("assistant/start", {
        consent: true, site_guide: true, external_ai_consent: true, external_ai_provider: provider,
      })).json();
      const reply = await (await call("assistant/message", {
        conversation_id: start.conversation_id, token: start.token,
        message: "Track repairs, owner@example.test +963944123456",
      })).json();
      assert.equal(reply.source, provider === "zai" ? "ai_routed" : "site_guide");
      assert.equal(reply.topic, provider === "zai" ? "services" : "outside");
      assert.equal(reply.solution, undefined);
    }
    assert.equal(calls, 1);
  } finally {
    transport.mock.restore();
    if (priorProvider === undefined) delete process.env.ASSISTANT_PROVIDER;
    else process.env.ASSISTANT_PROVIDER = priorProvider;
    if (priorKey === undefined) delete process.env.ZAI_API_KEY;
    else process.env.ZAI_API_KEY = priorKey;
    await run("DELETE FROM node_limits WHERE key LIKE 'zai:daily:%'");
  }
});

test("local assistant draft stays available without an external provider and keeps the offline requirement", async () => {
  const { solutionSchema } = await import("../server/solution");
  const result = await workflow(
    requirementsSchema.parse({ goal: "solve" }),
    "I need to track repair requests and handoffs. The workflow must work offline.",
    undefined,
    "en",
    false,
  );
  assert.equal(result.mode, "structured_search");
  assert.equal(result.solution_source, "local");
  assert.equal(result.requirements.offline, true);
  assert.ok(solutionSchema.safeParse(result.solution).success);
  assert.match(result.solution!.implementation_steps.join(" "), /without an internet connection/);
});

test("Gemini extracts dialect needs while server keeps projects authoritative and contact text private", async () => {
  const { extractWithGemini } = await import("../server/assistant-provider");
  const saved = { provider:process.env.ASSISTANT_PROVIDER, key:process.env.GEMINI_API_KEY, limit:process.env.ASSISTANT_GEMINI_DAILY_LIMIT };
  process.env.ASSISTANT_PROVIDER = "gemini";
  process.env.GEMINI_API_KEY = "test-only-synthetic-key";
  process.env.ASSISTANT_GEMINI_DAILY_LIMIT = "100";
  let calls = 0;
  const transport = mock.method(globalThis, "fetch", async (_url: unknown, options: any) => {
    calls++;
    const payload = JSON.parse(options.body);
    assert.equal(options.headers["x-goog-api-key"], "test-only-synthetic-key");
    assert.ok(options.signal instanceof AbortSignal);
    assert.ok(!payload.contents[0].parts[0].text.includes("owner@example.test"));
    assert.ok(!payload.contents[0].parts[0].text.includes("+963944123456"));
    assert.equal(payload.generationConfig.maxOutputTokens, 3000);
    return new Response(JSON.stringify({candidates:[{finishReason:"STOP", content:{parts:[{text:JSON.stringify({business:"خدمات",problem:"متابعة طلبات الصيانة",feature_terms:["متابعة الصيانة"],platforms:["android","ios"],offline:true,users:"ثلاثة موظفين"})}]}}]}));
  });
  try {
    const previous = requirementsSchema.parse({problem:"متابعة الصيانة",users:"مستخدمان",goal:"solve",skipped_fields:["timing"]});
    assert.equal((await extractWithGemini(previous,"شرح",[],false)).status, "consent_required");
    assert.equal(calls,0);
    const result = await extractWithGemini(previous,"owner@example.test +963944123456 عندي ورشة تصليح",[],true);
    assert.equal(result.status,"ready");
    assert.equal(result.requirements!.goal,"solve");
    assert.deepEqual(result.requirements!.skipped_fields,["timing"]);
    process.env.DEMAVIO_SHOW_FIXTURES = "false";
    const output = await workflow(previous,"عندي ورشة تصليح على الموبايل",undefined,"ar",true);
    assert.equal(output.mode,"gemini_assisted");
    assert.equal(output.provider_status,"ready");
    assert.equal(output.outcome,"new_solution");
    assert.deepEqual(output.recommendations,[]);
    assert.equal(output.requirements.offline,true);
    assert.deepEqual(output.requirements.platforms,["mobile-web"]);
    const beforeEdit = calls;
    const explicit = await workflow(previous,"",{...previous,offline:false},"ar",true);
    assert.equal(calls,beforeEdit);
    assert.equal(explicit.requirements.offline,false);
    assert.equal(explicit.provider_status,"not_used");
  } finally {
    transport.mock.restore();
    process.env.DEMAVIO_SHOW_FIXTURES = "true";
    for (const [key,value] of Object.entries({ASSISTANT_PROVIDER:saved.provider,GEMINI_API_KEY:saved.key,ASSISTANT_GEMINI_DAILY_LIMIT:saved.limit})) {
      if (value === undefined) delete process.env[key]; else process.env[key]=value;
    }
    await run("DELETE FROM node_limits WHERE key LIKE 'gemini:daily:%'");
  }
});

test("Gemini failure, truncation, untrusted fields and daily quotas fall back without leaking provider errors", async () => {
  const { extractWithGemini } = await import("../server/assistant-provider");
  const saved = {provider:process.env.ASSISTANT_PROVIDER,key:process.env.GEMINI_API_KEY,limit:process.env.ASSISTANT_GEMINI_DAILY_LIMIT};
  Object.assign(process.env,{ASSISTANT_PROVIDER:"gemini",GEMINI_API_KEY:"test-only-synthetic-key",ASSISTANT_GEMINI_DAILY_LIMIT:"100"});
  let mode = "http", calls = 0;
  const transport = mock.method(globalThis,"fetch",async () => {
    calls++;
    if (mode === "http") return new Response("private provider error",{status:503});
    if (mode === "network") throw new Error("private network failure");
    if (mode === "invalid") return new Response("not-json");
    return new Response(JSON.stringify({candidates:[{finishReason:mode === "truncated" ? "MAX_TOKENS" : "STOP",content:{parts:[{text:JSON.stringify(mode === "injected" ? {project_ids:[999],url:"https://invented.invalid"} : {offline:false})}]}}]}));
  });
  try {
    const previous = requirementsSchema.parse({business:"خدمات",problem:"صيانة",offline:true});
    for (const failure of ["http","network","invalid","truncated","injected"]) {
      mode = failure;
      const result = await extractWithGemini(previous,"متابعة",[],true);
      assert.deepEqual(result,{status:"unavailable"});
    }
    mode = "ok";
    const corrected = await workflow(previous,"بدون نت",undefined,"ar",true);
    assert.equal(corrected.requirements.offline,true);
    await run("DELETE FROM node_limits WHERE key LIKE 'gemini:daily:%'");
    process.env.ASSISTANT_GEMINI_DAILY_LIMIT = "1";
    assert.equal((await extractWithGemini(previous,"وصف",[],true)).status,"ready");
    const beforeQuota = calls;
    assert.equal((await extractWithGemini(previous,"وصف",[],true)).status,"quota_exceeded");
    assert.equal(calls,beforeQuota);
    const output = await workflow(previous,"تحديث",undefined,"ar",true);
    assert.equal(output.mode,"structured_search");
    assert.equal(output.provider_status,"quota_exceeded");
    assert.equal(JSON.stringify(output).includes("private provider"),false);
  } finally {
    transport.mock.restore();
    for (const [key,value] of Object.entries({ASSISTANT_PROVIDER:saved.provider,GEMINI_API_KEY:saved.key,ASSISTANT_GEMINI_DAILY_LIMIT:saved.limit})) {
      if (value === undefined) delete process.env[key]; else process.env[key]=value;
    }
    await run("DELETE FROM node_limits WHERE key LIKE 'gemini:daily:%'");
  }
});

test("Gemini deadline also aborts a stalled response body", async () => {
  const { extractWithGemini } = await import("../server/assistant-provider");
  const saved = {provider:process.env.ASSISTANT_PROVIDER,key:process.env.GEMINI_API_KEY};
  Object.assign(process.env,{ASSISTANT_PROVIDER:"gemini",GEMINI_API_KEY:"test-only-synthetic-key"});
  const transport = mock.method(globalThis,"fetch",async (_url: unknown, options: any) => ({
    ok:true, text:() => new Promise((_resolve,reject) => options.signal.addEventListener("abort",() => reject(new Error("Aborted")),{once:true})),
  }) as Response);
  try {
    const result = await extractWithGemini(requirementsSchema.parse({}),"شرح",[],true);
    assert.equal(result.status,"unavailable");
  } finally {
    transport.mock.restore();
    for (const [key,value] of Object.entries({ASSISTANT_PROVIDER:saved.provider,GEMINI_API_KEY:saved.key})) {
      if (value === undefined) delete process.env[key]; else process.env[key]=value;
    }
    await run("DELETE FROM node_limits WHERE key LIKE 'gemini:daily:%'");
  }
});

const exampleSolution = {
  title:"نظام متابعة قطع الصيانة",
  approach:"software",
  description:"لوحة بسيطة تسجل القطعة عند الاستلام وتتابع حالتها حتى التسليم، بحيث يعرف كل موظف المرحلة الحالية دون الرجوع إلى الدفتر.",
  proposed_features:["سجل استلام برقم مرجعي","حالات واضحة للصيانة","بحث عن القطع المستلمة"],
  workflow:["يسجل الموظف القطعة ووصف العطل عند الاستلام","يحدث الفني الحالة عند بدء العمل","يسجل التسليم ويغلق الطلب"],
  implementation_steps:["نراجع مراحل العمل مع الفريق","نبني نموذجًا أوليًا لسجل الاستلام","نجربه ببيانات اختبار قبل الاعتماد"],
  expected_benefits:["سهولة معرفة مكان القطعة وحالتها"],
  assumptions:["يراجع الفريق طريقة المزامنة عند انقطاع الاتصال"],
  open_questions:["هل تحتاجون إيصال استلام مطبوعًا؟"],
};

test("the public site guide answers navigation questions and declines implementation plans", async () => {
  const call = async (route: string, body: object) => POST(new NextRequest("http://127.0.0.1:3000/api/v1/" + route + "/", {
    method: "POST", headers: { origin: process.env.PUBLIC_ORIGIN!, "content-type": "application/json" },
    body: JSON.stringify(body),
  }), { params: Promise.resolve({ path: route.split("/") }) });
  const start = await (await call("assistant/start", { consent: true, site_guide: true })).json();
  const session = { conversation_id: start.conversation_id, token: start.token };
  for (const [question, topic] of [
    ["شو الخدمات اللي بتقدموها؟", "services"],
    ["كيف بجرّب مشروع؟", "demos"],
    ["كيف بتابع طلبي؟", "tracking"],
    ["اكتب لي خطة تنفيذ كاملة لتطبيق المخزون", "outside"],
  ]) {
    const response = await call("assistant/message", { ...session, message: question });
    assert.equal(response.status, 200);
    const result = await response.json();
    assert.equal(result.topic, topic);
    assert.equal(result.solution, undefined);
    assert.equal(result.implementation_steps, undefined);
    assert.match(result.link.href, /^\//);
  }
  const handoff = await call("assistant/handoff", { ...session, summary: "طلب اختبار", project_ids: [], solution_requested: true });
  assert.equal(handoff.status, 409);
});

test("solution validation rejects invented contract fields and formatting preserves every section", async () => {
  const {solutionSchema,solutionBrief}=await import("../server/solution");
  assert.equal(solutionSchema.safeParse({...exampleSolution,guaranteed_price:5}).success,false);
  assert.equal(solutionSchema.safeParse({...exampleSolution,implementation_steps:[]}).success,false);
  assert.equal(solutionSchema.safeParse({...exampleSolution,description:"too short"}).success,false);
  assert.ok(solutionBrief(solutionSchema.parse(exampleSolution),"en").includes("Proposed implementation steps"));
  const saved={provider:process.env.ASSISTANT_PROVIDER,key:process.env.GEMINI_API_KEY};
  Object.assign(process.env,{ASSISTANT_PROVIDER:"gemini",GEMINI_API_KEY:"test-only-key"});
  const transport=mock.method(globalThis,"fetch",async()=>new Response(JSON.stringify({candidates:[{finishReason:"STOP",content:{parts:[{text:JSON.stringify({business:"خدمات",solution:{...exampleSolution,price:100}})}]}}]})));
  try {
    const result=await workflow(requirementsSchema.parse({}),"عندي محل وبدي مخزون",undefined,"ar",true);
    assert.equal(result.solution,null);
    assert.equal(result.provider_status,"unavailable");
    assert.equal(result.mode,"structured_search");
  } finally {
    transport.mock.restore();
    for(const [key,value] of Object.entries({ASSISTANT_PROVIDER:saved.provider,GEMINI_API_KEY:saved.key})) {if(value===undefined)delete process.env[key];else process.env[key]=value;}
    await run("DELETE FROM node_limits WHERE key LIKE 'gemini:daily:%'");
  }
});

test("temporary Gemini overload retries once and each attempt consumes daily usage", async () => {
  const {extractWithGemini}=await import("../server/assistant-provider");
  const saved={provider:process.env.ASSISTANT_PROVIDER,key:process.env.GEMINI_API_KEY};
  Object.assign(process.env,{ASSISTANT_PROVIDER:"gemini",GEMINI_API_KEY:"test-only-key"});
  let attempts=0;
  const transport=mock.method(globalThis,"fetch",async()=>{
    attempts++;
    return attempts===1 ? new Response("Busy",{status:503}) : new Response(JSON.stringify({candidates:[{finishReason:"STOP",content:{parts:[{text:JSON.stringify({business:"تجارة",problem:"متابعة الديون",solution:exampleSolution})}]}}]}));
  });
  try {
    const result=await extractWithGemini(requirementsSchema.parse({}),"متابعة الديون",[],true);
    assert.equal(result.status,"ready");
    assert.equal(attempts,2);
    assert.equal((await one("SELECT count FROM node_limits WHERE key=?","gemini:daily:"+new Date().toISOString().slice(0,10)))!.count,2);
  } finally {
    transport.mock.restore();
    for(const [key,value] of Object.entries({ASSISTANT_PROVIDER:saved.provider,GEMINI_API_KEY:saved.key})) {if(value===undefined)delete process.env[key];else process.env[key]=value;}
    await run("DELETE FROM node_limits WHERE key LIKE 'gemini:daily:%'");
  }
});


test("a valid solution slower than the old twelve-second deadline is accepted", async () => {
  const {extractWithGemini}=await import("../server/assistant-provider");
  const saved={provider:process.env.ASSISTANT_PROVIDER,key:process.env.GEMINI_API_KEY};
  Object.assign(process.env,{ASSISTANT_PROVIDER:"gemini",GEMINI_API_KEY:"test-only-key"});
  const transport=mock.method(globalThis,"fetch",async (_url:unknown,options:any) => {
    await new Promise<void>((resolve,reject)=>{
      const timer=setTimeout(resolve,13000);
      options.signal.addEventListener("abort",()=>{clearTimeout(timer);reject(new Error("Aborted"));},{once:true});
    });
    return new Response(JSON.stringify({candidates:[{finishReason:"STOP",content:{parts:[{text:JSON.stringify({business:"تجارة",problem:"متابعة الديون",solution:exampleSolution})}]}}]}));
  });
  try {
    const result=await extractWithGemini(requirementsSchema.parse({}),"متابعة الديون",[],true);
    assert.equal(result.status,"ready");
    assert.equal(result.solution!.title,exampleSolution.title);
  } finally {
    transport.mock.restore();
    for(const [key,value] of Object.entries({ASSISTANT_PROVIDER:saved.provider,GEMINI_API_KEY:saved.key})) {if(value===undefined)delete process.env[key];else process.env[key]=value;}
    await run("DELETE FROM node_limits WHERE key LIKE 'gemini:daily:%'");
  }
});

test("public tracking requires matching contact and shows the submitted description and brief", async () => {
  const { trackEnquiry } = await import("../server/enquiry-status");
  const project = (await projects())[0];
  const saved = await saveEnquiry({...payload(),email:"tracking-private@example.test",phone:"+963 944 123 456",problem:"Original request description",summary:"Original request brief",project_ids:[project.id]});
  const row = await one("SELECT * FROM platform_app_enquiry WHERE reference=?",saved.reference);
  await updateEnquiry(owner,row!.id,{status:"review",note:"Private internal note"});
  const result = await trackEnquiry({reference:saved.reference.toLowerCase(),contact:" TRACKING-PRIVATE@example.test "});
  assert.deepEqual(Object.keys(result).sort(),["created_at","description","history","kind","projects","reference","status","summary"]);
  assert.equal(result.kind,"general");
  assert.deepEqual(result.projects,[project.name]);
  assert.equal(result.description,"Original request description");
  assert.equal(result.summary,"Original request brief");
  assert.equal(result.status,"review");
  assert.deepEqual(result.history.map((h:Row)=>h.current),["new","review"]);
  assert.deepEqual(Object.keys(result.history[0]).sort(),["created_at","current"]);
  assert.equal(JSON.stringify(result).includes("Private"),false);
  assert.equal((await trackEnquiry({reference:saved.reference,contact:"+٩٦٣ (٩٤٤) ١٢٣-٤٥٦"})).status,"review");
  await assert.rejects(()=>trackEnquiry({reference:saved.reference,contact:"wrong@example.test"}),/لم نجد طلبًا/);
  await assert.rejects(()=>trackEnquiry({reference:"REQ-0000000000000000",contact:"wrong@example.test"}),/لم نجد طلبًا/);
  await assert.rejects(()=>trackEnquiry({reference:saved.reference,contact:"tracking-private@example.test",include_notes:true}));
});

test("tracking endpoint is POST-only, origin protected and throttled",async()=>{
  const saved=await saveEnquiry({...payload(),email:"tracking-limit@example.test"});
  const request=(origin=process.env.PUBLIC_ORIGIN!)=>new NextRequest("http://127.0.0.1:3000/api/v1/enquiries/track/",{method:"POST",headers:{origin,"content-type":"application/json"},body:JSON.stringify({reference:saved.reference,contact:"tracking-limit@example.test"})});
  const context={params:Promise.resolve({path:["enquiries","track"]})};
  assert.equal((await POST(request("https://untrusted.example"),context)).status,403);
  for(let i=0;i<10;i++) assert.equal((await POST(request(),context)).status,200);
  const blocked=await POST(request(),context);
  assert.equal(blocked.status,429);
  assert.equal(blocked.headers.get("cache-control"),"no-store");
  const retry=Number(blocked.headers.get("retry-after"));
  assert.ok(Number.isInteger(retry) && retry>=1 && retry<=300);
});

test("staff queue filters and oldest sort preserve assignment permissions",async()=>{
  const {enquiryPage}=await import("../server/admin-operations");
  const a=await saveEnquiry({...payload(),name:"Queue filter sample",kind:"maintenance"});
  const b=await saveEnquiry({...payload(),name:"Queue filter sample",kind:"general"});
  const c=await saveEnquiry({...payload(),name:"Queue filter sample",kind:"maintenance"});
  const result=await enquiryPage(owner,new URLSearchParams({q:"Queue filter sample",kind:"maintenance",sort:"oldest",unassigned:"yes"}));
  assert.deepEqual(result.results.map((r:Row)=>r.reference),[a.reference,c.reference]);
  const limited=await enquiryPage({id:-123,role:"handler"},new URLSearchParams({q:"Queue filter sample",kind:"maintenance"}));
  assert.equal(limited.count,0);
  await assert.rejects(()=>enquiryPage(owner,new URLSearchParams({sort:"created_at; DROP TABLE x"})));
});

