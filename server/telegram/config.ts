import type { TelegramConfig } from "./types";

const BOT_TOKEN_PATTERN = /^\d{5,}:[A-Za-z0-9_-]{20,}$/;
const CHAT_ID_PATTERN = /^-?\d{5,20}$/;

export const TELEGRAM_BOT_USERNAME = "@demavio_team_bot";

/**
 * Mask a Telegram chat ID so admins can verify configuration without exposing full IDs.
 */
export function maskChatId(chatId: string): string {
  const trimmed = chatId.trim();
  if (!trimmed) return "";
  if (trimmed.length <= 6) return "***" + trimmed.slice(-2);
  return `${trimmed.slice(0, 4)}••••${trimmed.slice(-4)}`;
}

/**
 * Validate whether a string is a valid numeric Telegram user, group, or supergroup chat ID.
 */
export function isValidChatId(chatId: string): boolean {
  return CHAT_ID_PATTERN.test(chatId.trim());
}

/**
 * Read server-only Telegram Bot API configuration from environment variables.
 */
export function getTelegramConfig(): TelegramConfig {
  const botToken = (process.env.TELEGRAM_BOT_TOKEN || "").trim();
  const chatId = (process.env.TELEGRAM_CHAT_ID || "").trim();
  const enabledFlag = (process.env.TELEGRAM_NOTIFICATIONS_ENABLED || "true")
    .trim()
    .toLowerCase();
  const enabled = !["false", "0", "no", "off"].includes(enabledFlag);
  const configured =
    BOT_TOKEN_PATTERN.test(botToken) && isValidChatId(chatId);

  return {
    botToken,
    chatId,
    enabled,
    configured,
    maskedChatId: maskChatId(chatId),
  };
}
