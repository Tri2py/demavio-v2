export interface TelegramSender {
  name?: string | null;
  username?: string | null;
  email?: string | null;
  phone?: string | null;
  userId?: string | number | null;
  role?: string | null;
  authenticated?: boolean;
}

export interface TelegramNotificationInput {
  sender?: TelegramSender;
  message: string;
  subject?: string | null;
  type: string;
  pageUrl?: string | null;
  timestamp?: string | Date | null;
  dedupeKey?: string | null;
}

export interface TelegramConfig {
  botToken: string;
  chatId: string;
  enabled: boolean;
  configured: boolean;
  maskedChatId: string;
}

export interface TelegramDeliveryResult {
  ok: boolean;
  status: "sent" | "skipped" | "failed" | "duplicate";
  attempts: number;
  messageIds?: number[];
  errorCode?: string;
  errorMessage?: string;
}

export interface TelegramAdminStatus {
  configured: boolean;
  enabled: boolean;
  botUsername: string;
  maskedChatId: string;
  lastSuccessAt: string | null;
  lastFailureAt: string | null;
  lastFailureMessage: string | null;
  botReachable?: boolean;
  botVerifiedUsername?: string | null;
}
