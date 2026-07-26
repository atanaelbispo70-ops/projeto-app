/**
 * Serviço de notificações push locais
 */

import * as Notifications from "expo-notifications";
import { Platform } from "react-native";
import type { Operation } from "@/types/bot";
import { formatPrice } from "./indicators";

// Configurar comportamento das notificações
Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldShowAlert: true,
    shouldPlaySound: true,
    shouldSetBadge: true,
    shouldShowBanner: true,
    shouldShowList: true,
  }),
});

export class NotificationService {
  private static instance: NotificationService | null = null;

  private constructor() {
    this.requestPermissions();
  }

  static getInstance(): NotificationService {
    if (!NotificationService.instance) {
      NotificationService.instance = new NotificationService();
    }
    return NotificationService.instance;
  }

  /**
   * Solicita permissões para notificações
   */
  async requestPermissions(): Promise<boolean> {
    if (Platform.OS === "web") {
      return false;
    }

    const { status: existingStatus } = await Notifications.getPermissionsAsync();
    let finalStatus = existingStatus;

    if (existingStatus !== "granted") {
      const { status } = await Notifications.requestPermissionsAsync();
      finalStatus = status;
    }

    return finalStatus === "granted";
  }

  /**
   * Envia notificação de venda no topo
   */
  async notifySellTop(price: number, rsi: number): Promise<void> {
    if (Platform.OS === "web") {
      return;
    }

    await Notifications.scheduleNotificationAsync({
      content: {
        title: "🔴 Venda no Topo Detectada",
        body: `Preço: $${formatPrice(price)} | RSI: ${rsi.toFixed(1)}`,
        data: { type: "sell_top", price, rsi },
        sound: true,
      },
      trigger: null, // Imediato
    });
  }

  /**
   * Envia notificação de recompra no fundo
   */
  async notifyBuyBottom(price: number, dropPercent: number): Promise<void> {
    if (Platform.OS === "web") {
      return;
    }

    await Notifications.scheduleNotificationAsync({
      content: {
        title: "🟢 Recompra no Fundo Detectada",
        body: `Preço: $${formatPrice(price)} | Queda: ${dropPercent.toFixed(2)}%`,
        data: { type: "buy_bottom", price, dropPercent },
        sound: true,
      },
      trigger: null, // Imediato
    });
  }

  /**
   * Envia notificação de erro
   */
  async notifyError(message: string): Promise<void> {
    if (Platform.OS === "web") {
      return;
    }

    await Notifications.scheduleNotificationAsync({
      content: {
        title: "⚠️ Erro no Bot",
        body: message,
        data: { type: "error" },
        sound: true,
      },
      trigger: null, // Imediato
    });
  }

  /**
   * Envia notificação de operação
   */
  async notifyOperation(operation: Operation): Promise<void> {
    if (operation.type === "sell_top") {
      await this.notifySellTop(operation.price, operation.rsi);
    } else if (operation.type === "buy_bottom" && operation.changePercent) {
      await this.notifyBuyBottom(operation.price, Math.abs(operation.changePercent));
    }
  }

  /**
   * Cancela todas as notificações pendentes
   */
  async cancelAll(): Promise<void> {
    if (Platform.OS === "web") {
      return;
    }

    await Notifications.cancelAllScheduledNotificationsAsync();
  }
}

/**
 * Obtém instância singleton do NotificationService
 */
export function getNotificationService(): NotificationService {
  return NotificationService.getInstance();
}
