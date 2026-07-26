/**
 * Serviço de Telegram - Integração com Telegram Bot API
 */

import AsyncStorage from "@react-native-async-storage/async-storage";
import type {
  TelegramConfig,
  TelegramMessage,
  TelegramResponse,
  TelegramAlert,
  TelegramStats,
} from "@/types/telegram";
import type { OpportunitySignal } from "@/types/opportunity-radar";
import type { NewsArticle } from "@/types/news";

const CONFIG_STORAGE_KEY = "@telegram/config";
const STATS_STORAGE_KEY = "@telegram/stats";
const ALERTS_STORAGE_KEY = "@telegram/alerts";

export class TelegramService {
  private static instance: TelegramService | null = null;
  private config: TelegramConfig | null = null;
  private stats: TelegramStats = {
    totalSent: 0,
    opportunitiesSent: 0,
    newsSent: 0,
    errorsSent: 0,
    failedAttempts: 0,
  };
  private alerts: TelegramAlert[] = [];
  private listeners: Set<() => void> = new Set();

  private constructor() {
    this.loadConfig();
    this.loadStats();
    this.loadAlerts();
  }

  static getInstance(): TelegramService {
    if (!TelegramService.instance) {
      TelegramService.instance = new TelegramService();
    }
    return TelegramService.instance;
  }

  /**
   * Carrega configuração do armazenamento
   */
  private async loadConfig(): Promise<void> {
    try {
      const data = await AsyncStorage.getItem(CONFIG_STORAGE_KEY);
      if (data) {
        this.config = JSON.parse(data);
      }
    } catch (error) {
      console.error("Erro ao carregar config do Telegram:", error);
    }
  }

  /**
   * Carrega estatísticas
   */
  private async loadStats(): Promise<void> {
    try {
      const data = await AsyncStorage.getItem(STATS_STORAGE_KEY);
      if (data) {
        this.stats = JSON.parse(data);
      }
    } catch (error) {
      console.error("Erro ao carregar stats do Telegram:", error);
    }
  }

  /**
   * Carrega alertas
   */
  private async loadAlerts(): Promise<void> {
    try {
      const data = await AsyncStorage.getItem(ALERTS_STORAGE_KEY);
      if (data) {
        this.alerts = JSON.parse(data);
      }
    } catch (error) {
      console.error("Erro ao carregar alertas do Telegram:", error);
    }
  }

  /**
   * Salva configuração
   */
  async saveConfig(config: TelegramConfig): Promise<void> {
    try {
      this.config = config;
      await AsyncStorage.setItem(CONFIG_STORAGE_KEY, JSON.stringify(config));
      this.notifyListeners();
    } catch (error) {
      console.error("Erro ao salvar config do Telegram:", error);
    }
  }

  /**
   * Valida credenciais do Telegram
   */
  async validateCredentials(botToken: string, chatId: string): Promise<boolean> {
    try {
      const response = await fetch(
        `https://api.telegram.org/bot${botToken}/getMe`
      );

      if (!response.ok) {
        return false;
      }

      const data = await response.json();
      return data.ok === true;
    } catch (error) {
      console.error("Erro ao validar credenciais do Telegram:", error);
      return false;
    }
  }

  /**
   * Envia mensagem para Telegram
   */
  async sendMessage(message: TelegramMessage): Promise<boolean> {
    if (!this.config?.enabled || !this.config?.botToken) {
      console.warn("Telegram não configurado");
      return false;
    }

    try {
      const url = `https://api.telegram.org/bot${this.config.botToken}/sendMessage`;

      const payload = {
        chat_id: message.chatId,
        text: message.text,
        parse_mode: message.parseMode || "HTML",
        ...(message.replyMarkup && { reply_markup: message.replyMarkup }),
      };

      const response = await fetch(url, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify(payload),
      });

      const data: TelegramResponse = await response.json();

      if (data.ok) {
        this.stats.totalSent++;
        await this.saveStats();
        return true;
      } else {
        this.stats.failedAttempts++;
        await this.saveStats();
        console.error("Erro do Telegram:", data.description);
        return false;
      }
    } catch (error) {
      console.error("Erro ao enviar mensagem para Telegram:", error);
      this.stats.failedAttempts++;
      await this.saveStats();
      return false;
    }
  }

  /**
   * Envia alerta de oportunidade
   */
  async sendOpportunityAlert(signal: OpportunitySignal): Promise<boolean> {
    if (!this.config?.enabled || !this.config?.notifyOpportunities) {
      return false;
    }

    if (signal.confidence < this.config.minOpportunityConfidence) {
      return false;
    }

    const emoji = this.getSignalEmoji(signal.type);
    const text = this.formatOpportunityMessage(signal, emoji);

    const success = await this.sendMessage({
      chatId: this.config.chatId,
      text,
      parseMode: "HTML",
    });

    if (success) {
      this.stats.opportunitiesSent++;
      await this.saveStats();

      const alert: TelegramAlert = {
        id: `opp-${Date.now()}`,
        type: "opportunity",
        title: signal.description,
        message: text,
        data: signal as unknown as Record<string, unknown>,
        timestamp: Date.now(),
        sent: true,
        sentAt: Date.now(),
      };

      this.alerts.push(alert);
      await this.saveAlerts();
    }

    return success;
  }

  /**
   * Envia alerta de notícia
   */
  async sendNewsAlert(article: NewsArticle): Promise<boolean> {
    if (!this.config?.enabled || !this.config?.notifyNews) {
      return false;
    }

    if (article.relevanceScore < this.config.minNewsRelevance) {
      return false;
    }

    const emoji = article.sentiment === "bullish" ? "📈" : article.sentiment === "bearish" ? "📉" : "📰";
    const text = this.formatNewsMessage(article, emoji);

    const success = await this.sendMessage({
      chatId: this.config.chatId,
      text,
      parseMode: "HTML",
    });

    if (success) {
      this.stats.newsSent++;
      await this.saveStats();

      const alert: TelegramAlert = {
        id: `news-${Date.now()}`,
        type: "news",
        title: article.title,
        message: text,
        data: article as unknown as Record<string, unknown>,
        timestamp: Date.now(),
        sent: true,
        sentAt: Date.now(),
      };

      this.alerts.push(alert);
      await this.saveAlerts();
    }

    return success;
  }

  /**
   * Envia alerta de erro
   */
  async sendErrorAlert(error: string, details?: string): Promise<boolean> {
    if (!this.config?.enabled || !this.config?.notifyErrors) {
      return false;
    }

    const text = `<b>⚠️ ERRO NO BOT</b>\n\n<b>Mensagem:</b> ${error}\n${
      details ? `<b>Detalhes:</b> ${details}` : ""
    }`;

    const success = await this.sendMessage({
      chatId: this.config.chatId,
      text,
      parseMode: "HTML",
    });

    if (success) {
      this.stats.errorsSent++;
      await this.saveStats();
    }

    return success;
  }

  /**
   * Formata mensagem de oportunidade
   */
  private formatOpportunityMessage(signal: OpportunitySignal, emoji: string): string {
    return `<b>${emoji} OPORTUNIDADE DETECTADA</b>\n\n<b>Tipo:</b> ${signal.description}\n<b>Confiança:</b> ${signal.confidence.toFixed(0)}%\n<b>Alvo:</b> $${signal.targetPrice?.toFixed(2) || "N/A"}\n<b>Stop Loss:</b> $${signal.stopLoss?.toFixed(2) || "N/A"}\n<b>R:R:</b> 1:${signal.riskReward.toFixed(1)}\n\n<i>Gerado pelo Bot 3.67 - Gestor de Capital</i>`;
  }

  /**
   * Formata mensagem de notícia
   */
  private formatNewsMessage(article: NewsArticle, emoji: string): string {
    const sentimentText =
      article.sentiment === "bullish"
        ? "🟢 Bullish"
        : article.sentiment === "bearish"
          ? "🔴 Bearish"
          : "⚪ Neutro";

    return `<b>${emoji} NOTÍCIA IMPORTANTE</b>\n\n<b>Título:</b> ${article.title}\n<b>Sentimento:</b> ${sentimentText} (${(article.sentimentScore * 100).toFixed(0)}%)\n<b>Relevância:</b> ${article.relevanceScore.toFixed(0)}%\n<b>Fonte:</b> ${article.source}\n\n<i>${article.description}</i>\n\n<a href="${article.url}">Ler artigo completo</a>`;
  }

  /**
   * Retorna emoji do sinal
   */
  private getSignalEmoji(type: OpportunitySignal["type"]): string {
    const emojis: Record<OpportunitySignal["type"], string> = {
      whale_accumulation: "🐋",
      breakout_buy: "📈",
      breakout_sell: "📉",
      volume_surge: "💥",
      pressure_reversal: "🔄",
    };
    return emojis[type];
  }

  /**
   * Salva estatísticas
   */
  private async saveStats(): Promise<void> {
    try {
      await AsyncStorage.setItem(STATS_STORAGE_KEY, JSON.stringify(this.stats));
      this.notifyListeners();
    } catch (error) {
      console.error("Erro ao salvar stats do Telegram:", error);
    }
  }

  /**
   * Salva alertas
   */
  private async saveAlerts(): Promise<void> {
    try {
      // Manter apenas últimos 100 alertas
      const recentAlerts = this.alerts.slice(-100);
      await AsyncStorage.setItem(ALERTS_STORAGE_KEY, JSON.stringify(recentAlerts));
      this.notifyListeners();
    } catch (error) {
      console.error("Erro ao salvar alertas do Telegram:", error);
    }
  }

  /**
   * Obtém configuração
   */
  getConfig(): TelegramConfig | null {
    return this.config;
  }

  /**
   * Obtém estatísticas
   */
  getStats(): TelegramStats {
    return this.stats;
  }

  /**
   * Obtém alertas
   */
  getAlerts(): TelegramAlert[] {
    return this.alerts;
  }

  /**
   * Limpa alertas antigos
   */
  clearOldAlerts(hoursOld: number = 24): void {
    const cutoff = Date.now() - hoursOld * 60 * 60 * 1000;
    this.alerts = this.alerts.filter((a) => a.timestamp > cutoff);
    this.saveAlerts();
  }

  /**
   * Adiciona listener
   */
  addListener(callback: () => void): () => void {
    this.listeners.add(callback);
    return () => this.listeners.delete(callback);
  }

  /**
   * Notifica listeners
   */
  private notifyListeners(): void {
    this.listeners.forEach((callback) => callback());
  }
}

export function getTelegramService(): TelegramService {
  return TelegramService.getInstance();
}
