import type { TelegramNotificationInput, TelegramSender } from "./types";

const TELEGRAM_MAX_MESSAGE_LENGTH = 4096;
const SAFE_CHUNK_LENGTH = 3800;

/**
 * Escape text for Telegram HTML parse_mode.
 */
export function escapeTelegramHtml(value: string): string {
  return value
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;");
}

function cleanText(value: unknown, maxLength = 4000): string {
  if (value === null || value === undefined) return "";
  const text = String(value).trim();
  if (!text) return "";
  return text.length > maxLength ? text.slice(0, maxLength - 1) + "…" : text;
}

function formatDateAndTime(input?: string | Date | null): {
  date: string;
  time: string;
} {
  const d =
    input instanceof Date
      ? input
      : input
        ? new Date(input)
        : new Date();
  const valid = Number.isNaN(d.getTime()) ? new Date() : d;
  const date = new Intl.DateTimeFormat("en-GB", {
    day: "2-digit",
    month: "long",
    year: "numeric",
    timeZone: "UTC",
  }).format(valid);
  const time = new Intl.DateTimeFormat("en-GB", {
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
    timeZone: "UTC",
  }).format(valid);
  return { date, time: `${time} UTC` };
}

function buildSenderLines(sender?: TelegramSender): string[] {
  const name = cleanText(sender?.name, 160) || "Anonymous Visitor";
  const lines = [`👤 <b>Sender:</b> ${escapeTelegramHtml(name)}`];

  const email = cleanText(sender?.email, 254);
  if (email) lines.push(`📧 <b>Email:</b> ${escapeTelegramHtml(email)}`);

  const phone = cleanText(sender?.phone, 60);
  if (phone) lines.push(`📱 <b>Phone:</b> ${escapeTelegramHtml(phone)}`);

  const username = cleanText(sender?.username, 80);
  if (username) {
    const normalized = username.startsWith("@") ? username : `@${username}`;
    lines.push(`@ <b>Username:</b> ${escapeTelegramHtml(normalized)}`);
  }

  if (sender?.userId !== null && sender?.userId !== undefined && String(sender.userId).trim()) {
    lines.push(
      `🆔 <b>User ID:</b> ${escapeTelegramHtml(String(sender.userId).trim())}`,
    );
  }

  return lines;
}

/**
 * Format a notification payload into Telegram HTML messages, safely splitting long content.
 */
export function formatTelegramNotification(
  input: TelegramNotificationInput,
): string[] {
  const senderLines = buildSenderLines(input.sender);
  const type = cleanText(input.type, 100) || "Website Submission";
  const subject = cleanText(input.subject, 200);
  const page = cleanText(input.pageUrl, 300) || "/";
  const { date, time } = formatDateAndTime(input.timestamp);
  const rawContent = cleanText(input.message, 16000) || "—";

  const headerSection = [
    "🔔 <b>NEW WEBSITE MESSAGE</b>",
    "",
    ...senderLines,
    "",
    `📩 <b>Message Type:</b> ${escapeTelegramHtml(type)}`,
    ...(subject ? ["", `📝 <b>Subject:</b> ${escapeTelegramHtml(subject)}`] : []),
  ].join("\n");

  const footerSection = [
    `🌐 <b>Page:</b> ${escapeTelegramHtml(page)}`,
    "",
    `🕒 <b>Time:</b> ${escapeTelegramHtml(`${date}, ${time}`)}`,
    "",
    "🤖 <b>Demavio Team Bot</b>",
  ].join("\n");

  const fullSingle = `${headerSection}\n\n💬 <b>Message:</b>\n${escapeTelegramHtml(rawContent)}\n\n${footerSection}`;
  if (fullSingle.length <= TELEGRAM_MAX_MESSAGE_LENGTH) {
    return [fullSingle];
  }

  // Split long content into safe chunks while preserving escaping
  const escapedChunks = splitEscapedContent(rawContent, SAFE_CHUNK_LENGTH - 400);
  return escapedChunks.map((chunk, idx) => {
    const partLabel = ` (${idx + 1}/${escapedChunks.length})`;
    if (idx === 0) {
      return `${headerSection}\n\n💬 <b>Message${partLabel}:</b>\n${chunk}`;
    }
    if (idx === escapedChunks.length - 1) {
      return `💬 <b>Message${partLabel}:</b>\n${chunk}\n\n${footerSection}`;
    }
    return `💬 <b>Message${partLabel}:</b>\n${chunk}`;
  });
}

function splitEscapedContent(raw: string, maxEscapedLength: number): string[] {
  const chunks: string[] = [];
  let remaining = raw;
  const step = Math.max(400, Math.floor(maxEscapedLength * 0.8));

  while (remaining.length > 0) {
    if (escapeTelegramHtml(remaining).length <= maxEscapedLength) {
      chunks.push(escapeTelegramHtml(remaining));
      break;
    }
    let sliceEnd = Math.min(remaining.length, step);
    const lastNewline = remaining.lastIndexOf("\n", sliceEnd);
    const lastSpace = remaining.lastIndexOf(" ", sliceEnd);
    if (lastNewline > step * 0.5) sliceEnd = lastNewline;
    else if (lastSpace > step * 0.5) sliceEnd = lastSpace;

    let part = remaining.slice(0, sliceEnd);
    while (escapeTelegramHtml(part).length > maxEscapedLength && part.length > 1) {
      part = part.slice(0, Math.floor(part.length * 0.85));
    }
    chunks.push(escapeTelegramHtml(part));
    remaining = remaining.slice(part.length).trimStart();
  }
  return chunks.length ? chunks : ["—"];
}
