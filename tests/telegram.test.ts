import { test as nodeTest, before } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { PGlite } from "@electric-sql/pglite";

Object.assign(process.env, { NODE_ENV: "test" });
process.env.PUBLIC_ORIGIN = "https://demavio.example";

import { withTestDatabase, one, all } from "../server/db";
import {
  getTelegramConfig,
  maskChatId,
  escapeTelegramHtml,
  formatTelegramNotification,
  sendTelegramNotification,
  senderFromUser,
  getTelegramAdminStatus,
  sendTelegramTestNotification,
} from "../server/telegram";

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
  nodeTest(name, () => withTestDatabase(adapter, async () => await fn()));
}

before(async () => {
  await pg.exec(readFileSync("db/migrations/001_initial.sql", "utf8"));
  await pg.exec(readFileSync("db/migrations/002_web_completion.sql", "utf8"));
  await pg.exec(readFileSync("db/migrations/005_telegram_notifications.sql", "utf8"));
});

test("config validates token/chat ID and masks group ID", () => {
  const prev = { ...process.env };
  try {
    process.env.TELEGRAM_BOT_TOKEN = "";
    process.env.TELEGRAM_CHAT_ID = "";
    process.env.TELEGRAM_NOTIFICATIONS_ENABLED = "true";
    assert.equal(getTelegramConfig().configured, false);

    process.env.TELEGRAM_BOT_TOKEN = "123456789:ABCDEFghijklmnopqrstuvwxyz12345";
    process.env.TELEGRAM_CHAT_ID = "-1001234567890";
    const cfg = getTelegramConfig();
    assert.equal(cfg.configured, true);
    assert.equal(cfg.enabled, true);
    assert.equal(maskChatId(cfg.chatId), "-100••••7890");
  } finally {
    process.env = prev;
  }
});

test("template escapes HTML, handles guest vs registered user, and omits missing fields", () => {
  const guestMsgs = formatTelegramNotification({
    sender: { name: "", email: "guest@example.com" },
    type: "Contact Form",
    subject: "Inquiry <script>alert(1)</script>",
    message: "Hello & welcome <team>",
    pageUrl: "/contact/",
    timestamp: new Date("2026-11-28T19:30:00Z"),
  });
  assert.equal(guestMsgs.length, 1);
  const g = guestMsgs[0];
  assert.match(g, /NEW WEBSITE MESSAGE/);
  assert.match(g, /Anonymous Visitor/);
  assert.match(g, /&lt;script&gt;alert\(1\)&lt;\/script&gt;/);
  assert.match(g, /Hello &amp; welcome &lt;team&gt;/);
  assert.doesNotMatch(g, /Phone:/);
  assert.doesNotMatch(g, /Username:/);

  const authSender = senderFromUser({
    id: 42,
    first_name: "Sara",
    last_name: "Ali",
    email: "sara@demavio.test",
    role: "administrator",
  });
  const authMsgs = formatTelegramNotification({
    sender: authSender,
    type: "Admin Test",
    message: "Checking authenticated sender",
    pageUrl: "/admin/",
  });
  assert.match(authMsgs[0], /Sara Ali/);
  assert.match(authMsgs[0], /User ID:<\/b> 42/);
  assert.match(authMsgs[0], /Demavio Team Bot/);
});

test("long messages split safely under Telegram 4096-char limit", () => {
  const longText = Array.from({ length: 120 }, (_, i) => `Line ${i + 1}: ` + "x".repeat(60)).join("\n");
  const parts = formatTelegramNotification({
    sender: { name: "Long User" },
    type: "Guided Assistant Message",
    message: longText,
    pageUrl: "/assistant/",
  });
  assert.ok(parts.length >= 2);
  for (const part of parts) {
    assert.ok(part.length <= 4096, `Chunk exceeded 4096: ${part.length}`);
  }
  assert.match(parts[parts.length - 1], /Demavio Team Bot/);
});

test("sends, retries transient 500s, prevents duplicates, and logs to PostgreSQL", async () => {
  const prev = { ...process.env };
  try {
    process.env.TELEGRAM_BOT_TOKEN = "123456789:ABCDEFghijklmnopqrstuvwxyz12345";
    process.env.TELEGRAM_CHAT_ID = "-1001234567890";
    process.env.TELEGRAM_NOTIFICATIONS_ENABLED = "true";

    let calls = 0;
    const mockFetch = (async () => {
      calls++;
      if (calls === 1) {
        return new Response(JSON.stringify({ ok: false, description: "Temporary error" }), { status: 500 });
      }
      return new Response(JSON.stringify({ ok: true, result: { message_id: 777 } }), { status: 200 });
    }) as typeof fetch;

    const first = await sendTelegramNotification(
      {
        sender: { name: "Test User", email: "t@example.com" },
        type: "Contact Form",
        subject: "REQ-1",
        message: "Need POS system",
        pageUrl: "/contact/",
        dedupeKey: "enquiry:REQ-1",
      },
      mockFetch,
    );
    assert.equal(first.ok, true);
    assert.equal(first.status, "sent");
    assert.equal(first.attempts, 2);
    assert.deepEqual(first.messageIds, [777]);

    // Duplicate check should short-circuit without calling fetch
    const dup = await sendTelegramNotification(
      {
        sender: { name: "Test User", email: "t@example.com" },
        type: "Contact Form",
        message: "Need POS system",
        dedupeKey: "enquiry:REQ-1",
      },
      mockFetch,
    );
    assert.equal(dup.status, "duplicate");
    assert.equal(calls, 2);

    const status = await getTelegramAdminStatus(false);
    assert.equal(status.configured, true);
    assert.ok(status.lastSuccessAt);
  } finally {
    process.env = prev;
  }
});

test("handles 403 insufficient permissions without crashing and logs failure", async () => {
  const prev = { ...process.env };
  try {
    process.env.TELEGRAM_BOT_TOKEN = "123456789:ABCDEFghijklmnopqrstuvwxyz12345";
    process.env.TELEGRAM_CHAT_ID = "-1001234567890";
    process.env.TELEGRAM_NOTIFICATIONS_ENABLED = "true";

    const failFetch = (async () =>
      new Response(JSON.stringify({ ok: false, description: "Forbidden: bot was kicked" }), {
        status: 403,
      })) as typeof fetch;

    const res = await sendTelegramNotification(
      {
        sender: { name: "Guest" },
        type: "WhatsApp Inquiry",
        message: "Hello",
      },
      failFetch,
    );
    assert.equal(res.ok, false);
    assert.equal(res.status, "failed");
    assert.equal(res.errorCode, "bot_forbidden");

    const row = await one(
      "SELECT status, error_code FROM node_telegram_notifications WHERE status='failed' ORDER BY id DESC LIMIT 1",
    );
    assert.equal(row?.error_code, "bot_forbidden");

    // Admin test notification enforces administrator role
    await assert.rejects(
      () => sendTelegramTestNotification({ id: 9, role: "editor", is_superuser: 0 }, "/admin/", failFetch),
      /ليس لديك صلاحية/,
    );
  } finally {
    process.env = prev;
  }
});
