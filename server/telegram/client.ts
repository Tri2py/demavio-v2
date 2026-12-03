import type { TelegramConfig } from "./types";

const TELEGRAM_API_BASE = "https://api.telegram.org";
const REQUEST_TIMEOUT_MS = 5000;
const MAX_ATTEMPTS = 3;

export class TelegramApiError extends Error {
  code: string;
  statusCode: number;
  retryable: boolean;
  retryAfterMs?: number;

  constructor(
    code: string,
    message: string,
    statusCode: number,
    retryable: boolean,
    retryAfterMs?: number,
  ) {
    super(message);
    this.code = code;
    this.statusCode = statusCode;
    this.retryable = retryable;
    this.retryAfterMs = retryAfterMs;
  }
}

function sleep(ms: number) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

async function postTelegramApi(
  token: string,
  method: string,
  payload: Record<string, unknown>,
  fetcher: typeof fetch = fetch,
): Promise<any> {
  const response = await fetcher(`${TELEGRAM_API_BASE}/bot${token}/${method}`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload),
    signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
  });

  let data: any = null;
  try {
    data = await response.json();
  } catch {
    data = null;
  }

  if (!response.ok || !data?.ok) {
    const status = response.status || 500;
    const description =
      typeof data?.description === "string"
        ? data.description
        : `Telegram API HTTP ${status}`;
    const retryAfterSec = Number(data?.parameters?.retry_after || 0);
    const retryable = status === 429 || status >= 500;
    const code =
      status === 401
        ? "invalid_bot_token"
        : status === 403
          ? "bot_forbidden"
          : status === 400
            ? "bad_request"
            : status === 429
              ? "rate_limited"
              : "telegram_api_error";
    throw new TelegramApiError(
      code,
      description,
      status,
      retryable,
      retryAfterSec > 0 ? Math.min(retryAfterSec * 1000, 3000) : undefined,
    );
  }
  return data.result;
}

/**
 * Send one or more HTML messages to the configured Telegram chat with exponential backoff retries.
 */
export async function sendTelegramMessages(
  config: TelegramConfig,
  messages: string[],
  fetcher: typeof fetch = fetch,
): Promise<{ messageIds: number[]; attempts: number }> {
  const messageIds: number[] = [];
  let totalAttempts = 0;

  for (const text of messages) {
    let sent = false;
    let lastError: unknown;

    for (let attempt = 1; attempt <= MAX_ATTEMPTS; attempt++) {
      totalAttempts++;
      try {
        const result = await postTelegramApi(
          config.botToken,
          "sendMessage",
          {
            chat_id: config.chatId,
            text,
            parse_mode: "HTML",
            disable_web_page_preview: true,
          },
          fetcher,
        );
        if (typeof result?.message_id === "number") {
          messageIds.push(result.message_id);
        }
        sent = true;
        break;
      } catch (err) {
        lastError = err;
        const retryable =
          err instanceof TelegramApiError ? err.retryable : true;
        if (!retryable || attempt === MAX_ATTEMPTS) {
          throw err;
        }
        const backoffMs =
          err instanceof TelegramApiError && err.retryAfterMs
            ? err.retryAfterMs
            : 250 * 2 ** (attempt - 1);
        await sleep(backoffMs);
      }
    }

    if (!sent && lastError) throw lastError;
  }

  return { messageIds, attempts: Math.max(1, totalAttempts) };
}

/**
 * Verify bot token connectivity using Telegram's getMe endpoint.
 */
export async function verifyTelegramBot(
  botToken: string,
  fetcher: typeof fetch = fetch,
): Promise<{ ok: boolean; username?: string; error?: string }> {
  try {
    const result = await postTelegramApi(botToken, "getMe", {}, fetcher);
    return {
      ok: true,
      username: result?.username ? `@${result.username}` : undefined,
    };
  } catch (err) {
    return {
      ok: false,
      error: err instanceof Error ? err.message : "Connection failed",
    };
  }
}
