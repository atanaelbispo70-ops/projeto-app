/**
 * Tipos para integração com Telegram Bot
 */

export interface TelegramConfig {
  botToken: string;
  chatId: string;
  enabled: boolean;
  notifyOpportunities: boolean;
  notifyNews: boolean;
  notifyErrors: boolean;
  minOpportunityConfidence: number; // 0-100
  minNewsRelevance: number; // 0-100
}

export interface TelegramMessage {
  chatId: string;
  text: string;
  parseMode?: "HTML" | "Markdown" | "MarkdownV2";
  replyMarkup?: TelegramInlineKeyboard;
}

export interface TelegramInlineKeyboard {
  inline_keyboard: TelegramInlineButton[][];
}

export interface TelegramInlineButton {
  text: string;
  url?: string;
  callback_data?: string;
}

export interface TelegramResponse {
  ok: boolean;
  result?: {
    message_id: number;
    chat: {
      id: number;
      type: string;
    };
    date: number;
    text: string;
  };
  error_code?: number;
  description?: string;
}

export interface TelegramAlert {
  id: string;
  type: "opportunity" | "news" | "error";
  title: string;
  message: string;
  data: Record<string, unknown>;
  timestamp: number;
  sent: boolean;
  sentAt?: number;
}

export interface TelegramStats {
  totalSent: number;
  opportunitiesSent: number;
  newsSent: number;
  errorsSent: number;
  lastSentAt?: number;
  failedAttempts: number;
}
