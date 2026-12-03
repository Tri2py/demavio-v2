import { z } from "zod";
import { one, run, now, type Row } from "@/server/db";
import { authorizeStaff } from "@/server/auth";
import { audit } from "@/server/security";
import { getTelegramConfig, TELEGRAM_BOT_USERNAME } from "./config";
import { formatTelegramNotification } from "./templates";
import {
  sendTelegramMessages,
  TelegramApiError,
  verifyTelegramBot,
} from "./client";
import type {
  TelegramAdminStatus,
  TelegramDeliveryResult,
  TelegramNotificationInput,
  TelegramSender,
} from "./types";

const notificationSchema = z.object({
  sender: z
    .object({
      name: z.string().max(160).nullish(),
      username: z.string().max(80).nullish(),
      email: z.string().max(254).nullish(),
      phone: z.string().max(60).nullish(),
      userId: z.union([z.string(), z.number()]).nullish(),
      role: z.string().max(60).nullish(),
      authenticated: z.boolean().optional(),
    })
    .optional(),
  message: z.string().trim().min(1).max(16000),
  subject: z.string().max(200).nullish(),
  type: z.string().trim().min(1).max(80),
  pageUrl: z.string().max(300).nullish(),
  timestamp: z.union([z.string(), z.date()]).nullish(),
  dedupeKey: z.string().max(160).nullish(),
});

const recentMemoryKeys = new Map<string, number>();

function rememberDedupe(key: string): boolean {
  const current = Date.now();
  for (const [k, exp] of recentMemoryKeys) {
    if (exp < current) recentMemoryKeys.delete(k);
  }
  if (recentMemoryKeys.has(key)) return true;
  recentMemoryKeys.set(key, current + 300_000);
  return false;
}

/**
 * Build a TelegramSender from an authenticated staff/admin user row when available.
 */
export function senderFromUser(
  user: Row | null | undefined,
  fallback?: TelegramSender,
): TelegramSender {
  if (!user) return fallback || {};
  const fullName = [user.first_name, user.last_name]
    .filter(Boolean)
    .join(" ")
    .trim();
  return {
    name: fallback?.name || fullName || user.email || "Registered User",
    email: fallback?.email || user.email || undefined,
    phone: fallback?.phone || undefined,
    username: fallback?.username || user.username || undefined,
    userId: user.id,
    role: user.role || (user.is_superuser ? "administrator" : "staff"),
    authenticated: true,
  };
}

async function logDelivery(params: {
  dedupeKey?: string | null;
  type: string;
  status: "sent" | "skipped" | "failed";
  attempts: number;
  errorCode?: string;
  errorMessage?: string;
}) {
  try {
    await run(
      `INSERT INTO node_telegram_notifications
        (dedupe_key, submission_type, status, attempts, error_code, error_message, created_at, sent_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?)
       ON CONFLICT (dedupe_key) DO NOTHING`,
      params.dedupeKey || null,
      params.type.slice(0, 80),
      params.status,
      params.attempts,
      (params.errorCode || "").slice(0, 80),
      (params.errorMessage || "").slice(0, 500),
      now(),
      params.status === "sent" ? now() : null,
    );
  } catch (err) {
    console.error(
      "Telegram delivery log write failed:",
      err instanceof Error ? err.message : "Error",
    );
  }
}

/**
 * Validate, format, deduplicate, and send a website notification to the Telegram team group.
 * Never throws; returns a structured delivery result so primary submissions never fail.
 */
export async function sendTelegramNotification(
  input: TelegramNotificationInput,
  fetcher: typeof fetch = fetch,
): Promise<TelegramDeliveryResult> {
  let parsed: z.infer<typeof notificationSchema>;
  try {
    parsed = notificationSchema.parse(input);
  } catch (err) {
    return {
      ok: false,
      status: "failed",
      attempts: 0,
      errorCode: "invalid_payload",
      errorMessage: err instanceof Error ? err.message : "Invalid payload",
    };
  }

  const config = getTelegramConfig();
  if (!config.enabled) {
    return {
      ok: true,
      status: "skipped",
      attempts: 0,
      errorCode: "disabled",
      errorMessage: "Telegram notifications are disabled.",
    };
  }

  if (!config.configured) {
    await logDelivery({
      dedupeKey: parsed.dedupeKey,
      type: parsed.type,
      status: "skipped",
      attempts: 0,
      errorCode: "not_configured",
      errorMessage: "Missing or invalid TELEGRAM_BOT_TOKEN / TELEGRAM_CHAT_ID.",
    });
    return {
      ok: false,
      status: "skipped",
      attempts: 0,
      errorCode: "not_configured",
      errorMessage: "Telegram bot token or chat ID is not configured.",
    };
  }

  if (parsed.dedupeKey) {
    if (rememberDedupe(parsed.dedupeKey)) {
      return { ok: true, status: "duplicate", attempts: 0 };
    }
    try {
      const existing = await one(
        "SELECT id FROM node_telegram_notifications WHERE dedupe_key=?",
        parsed.dedupeKey,
      );
      if (existing) {
        return { ok: true, status: "duplicate", attempts: 0 };
      }
    } catch {
      // Proceed if lookup fails; memory guard already protects hot retries.
    }
  }

  const messages = formatTelegramNotification(parsed);
  try {
    const result = await sendTelegramMessages(config, messages, fetcher);
    await logDelivery({
      dedupeKey: parsed.dedupeKey,
      type: parsed.type,
      status: "sent",
      attempts: result.attempts,
    });
    return {
      ok: true,
      status: "sent",
      attempts: result.attempts,
      messageIds: result.messageIds,
    };
  } catch (err) {
    const errorCode =
      err instanceof TelegramApiError ? err.code : "network_error";
    const errorMessage =
      err instanceof Error ? err.message : "Telegram delivery failed";
    console.error("Telegram notification failed:", errorCode, errorMessage);
    await logDelivery({
      dedupeKey: parsed.dedupeKey,
      type: parsed.type,
      status: "failed",
      attempts: 1,
      errorCode,
      errorMessage,
    });
    return {
      ok: false,
      status: "failed",
      attempts: 1,
      errorCode,
      errorMessage,
    };
  }
}

/**
 * Retrieve Telegram integration status and recent delivery timestamps for administrators.
 */
export async function getTelegramAdminStatus(
  checkLive = false,
  fetcher: typeof fetch = fetch,
): Promise<TelegramAdminStatus> {
  const config = getTelegramConfig();
  let lastSuccess: Row | undefined;
  let lastFailure: Row | undefined;
  try {
    [lastSuccess, lastFailure] = await Promise.all([
      one(
        "SELECT sent_at FROM node_telegram_notifications WHERE status='sent' ORDER BY id DESC LIMIT 1",
      ),
      one(
        "SELECT created_at, error_code, error_message FROM node_telegram_notifications WHERE status='failed' ORDER BY id DESC LIMIT 1",
      ),
    ]);
  } catch {
    // Table may not exist before migration
  }

  let botReachable: boolean | undefined;
  let botVerifiedUsername: string | null | undefined;
  if (checkLive && config.configured) {
    const check = await verifyTelegramBot(config.botToken, fetcher);
    botReachable = check.ok;
    botVerifiedUsername = check.username || null;
  }

  return {
    configured: config.configured,
    enabled: config.enabled,
    botUsername: TELEGRAM_BOT_USERNAME,
    maskedChatId: config.maskedChatId,
    lastSuccessAt: lastSuccess?.sent_at || null,
    lastFailureAt: lastFailure?.created_at || null,
    lastFailureMessage: lastFailure
      ? `${lastFailure.error_code}: ${lastFailure.error_message}`.trim()
      : null,
    ...(botReachable !== undefined ? { botReachable, botVerifiedUsername } : {}),
  };
}

/**
 * Send an administrator-triggered test notification to the configured Telegram group.
 */
export async function sendTelegramTestNotification(
  user: Row,
  pageUrl = "/admin/",
  fetcher: typeof fetch = fetch,
): Promise<TelegramDeliveryResult> {
  authorizeStaff(user, ["administrator"]);
  const result = await sendTelegramNotification(
    {
      sender: senderFromUser(user),
      type: "Admin Connection Test",
      subject: "Telegram Bot Connectivity Verification",
      message:
        "This is a test notification triggered from the Demavio Admin Dashboard to verify @demavio_team_bot group delivery.",
      pageUrl,
      timestamp: new Date(),
    },
    fetcher,
  );
  await audit(
    result.ok ? "telegram_test_sent" : "telegram_test_failed",
    result.status,
    user.id,
  );
  return result;
}
