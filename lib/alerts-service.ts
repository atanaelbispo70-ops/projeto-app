/**
 * Serviço de alertas inteligentes com notificações
 */

import AsyncStorage from "@react-native-async-storage/async-storage";
import * as Notifications from "expo-notifications";
import type { AlertTrigger, AlertNotification } from "@/types/performance";

const ALERTS_STORAGE_KEY = "@alerts/triggers";
const NOTIFICATIONS_STORAGE_KEY = "@alerts/notifications";

export class AlertsService {
  private static instance: AlertsService | null = null;
  private alerts: AlertTrigger[] = [];
  private notifications: AlertNotification[] = [];
  private listeners: Set<() => void> = new Set();
  private monitoringInterval: ReturnType<typeof setInterval> | null = null;

  private constructor() {
    this.loadAlerts();
    this.loadNotifications();
  }

  static getInstance(): AlertsService {
    if (!AlertsService.instance) {
      AlertsService.instance = new AlertsService();
    }
    return AlertsService.instance;
  }

  /**
   * Carrega alertas do armazenamento
   */
  private async loadAlerts(): Promise<void> {
    try {
      const data = await AsyncStorage.getItem(ALERTS_STORAGE_KEY);
      if (data) {
        this.alerts = JSON.parse(data);
      }
    } catch (error) {
      console.error("Erro ao carregar alertas:", error);
    }
  }

  /**
   * Carrega notificações do armazenamento
   */
  private async loadNotifications(): Promise<void> {
    try {
      const data = await AsyncStorage.getItem(NOTIFICATIONS_STORAGE_KEY);
      if (data) {
        this.notifications = JSON.parse(data);
      }
    } catch (error) {
      console.error("Erro ao carregar notificações:", error);
    }
  }

  /**
   * Salva alertas no armazenamento
   */
  private async saveAlerts(): Promise<void> {
    try {
      await AsyncStorage.setItem(ALERTS_STORAGE_KEY, JSON.stringify(this.alerts));
      this.notifyListeners();
    } catch (error) {
      console.error("Erro ao salvar alertas:", error);
    }
  }

  /**
   * Salva notificações no armazenamento
   */
  private async saveNotifications(): Promise<void> {
    try {
      await AsyncStorage.setItem(NOTIFICATIONS_STORAGE_KEY, JSON.stringify(this.notifications));
      this.notifyListeners();
    } catch (error) {
      console.error("Erro ao salvar notificações:", error);
    }
  }

  /**
   * Cria um novo alerta
   */
  async createAlert(
    type: AlertTrigger["type"],
    symbol: string,
    value: number
  ): Promise<AlertTrigger> {
    const alert: AlertTrigger = {
      id: `alert-${Date.now()}`,
      type,
      symbol,
      value,
      isActive: true,
      createdAt: Date.now(),
      notificationSent: false,
    };

    this.alerts.push(alert);
    await this.saveAlerts();

    return alert;
  }

  /**
   * Obtém todos os alertas
   */
  getAlerts(): AlertTrigger[] {
    return this.alerts;
  }

  /**
   * Obtém alertas ativos
   */
  getActiveAlerts(): AlertTrigger[] {
    return this.alerts.filter((a) => a.isActive);
  }

  /**
   * Atualiza um alerta
   */
  async updateAlert(id: string, updates: Partial<AlertTrigger>): Promise<AlertTrigger | null> {
    const index = this.alerts.findIndex((a) => a.id === id);
    if (index === -1) {
      return null;
    }

    this.alerts[index] = { ...this.alerts[index], ...updates };
    await this.saveAlerts();

    return this.alerts[index];
  }

  /**
   * Deleta um alerta
   */
  async deleteAlert(id: string): Promise<boolean> {
    const index = this.alerts.findIndex((a) => a.id === id);
    if (index === -1) {
      return false;
    }

    this.alerts.splice(index, 1);
    await this.saveAlerts();

    return true;
  }

  /**
   * Verifica se um alerta foi acionado
   */
  checkTrigger(alert: AlertTrigger, currentValue: number): boolean {
    switch (alert.type) {
      case "price_above":
        return currentValue > alert.value;
      case "price_below":
        return currentValue < alert.value;
      case "rsi_above":
        return currentValue > alert.value;
      case "rsi_below":
        return currentValue < alert.value;
      case "ema_cross":
        return Math.abs(currentValue - alert.value) < 0.1; // Margem de 0.1%
      default:
        return false;
    }
  }

  /**
   * Envia notificação de alerta
   */
  async sendAlertNotification(alert: AlertTrigger, currentValue: number): Promise<void> {
    const title = this.getTriggerTitle(alert);
    const message = this.getTriggerMessage(alert, currentValue);

    // Enviar notificação push
    try {
      await Notifications.scheduleNotificationAsync({
        content: {
          title,
          body: message,
          sound: "default",
          badge: 1,
        },
        trigger: null, // Enviar imediatamente
      });
    } catch (error) {
      console.error("Erro ao enviar notificação:", error);
    }

    // Salvar notificação no histórico
    const notification: AlertNotification = {
      id: `notif-${Date.now()}`,
      triggerId: alert.id,
      title,
      message,
      type: "warning",
      timestamp: Date.now(),
      read: false,
    };

    this.notifications.push(notification);
    await this.saveNotifications();

    // Marcar alerta como notificado
    await this.updateAlert(alert.id, { notificationSent: true });
  }

  /**
   * Obtém título do gatilho
   */
  private getTriggerTitle(alert: AlertTrigger): string {
    const typeMap: Record<AlertTrigger["type"], string> = {
      price_above: "Preço Acima do Limite",
      price_below: "Preço Abaixo do Limite",
      rsi_above: "RSI Acima do Limite",
      rsi_below: "RSI Abaixo do Limite",
      ema_cross: "Cruzamento de EMA",
    };
    return typeMap[alert.type];
  }

  /**
   * Obtém mensagem do gatilho
   */
  private getTriggerMessage(alert: AlertTrigger, currentValue: number): string {
    const typeMap: Record<AlertTrigger["type"], string> = {
      price_above: `${alert.symbol} atingiu $${currentValue.toFixed(2)} (acima de $${alert.value.toFixed(2)})`,
      price_below: `${alert.symbol} caiu para $${currentValue.toFixed(2)} (abaixo de $${alert.value.toFixed(2)})`,
      rsi_above: `RSI de ${alert.symbol} está em ${currentValue.toFixed(2)} (acima de ${alert.value.toFixed(0)})`,
      rsi_below: `RSI de ${alert.symbol} está em ${currentValue.toFixed(2)} (abaixo de ${alert.value.toFixed(0)})`,
      ema_cross: `${alert.symbol} cruzou a EMA em $${currentValue.toFixed(2)}`,
    };
    return typeMap[alert.type];
  }

  /**
   * Obtém notificações
   */
  getNotifications(): AlertNotification[] {
    return this.notifications;
  }

  /**
   * Marca notificação como lida
   */
  async markNotificationAsRead(id: string): Promise<void> {
    const index = this.notifications.findIndex((n) => n.id === id);
    if (index !== -1) {
      this.notifications[index].read = true;
      await this.saveNotifications();
    }
  }

  /**
   * Limpa notificações antigas (mais de 7 dias)
   */
  async clearOldNotifications(): Promise<void> {
    const sevenDaysAgo = Date.now() - 7 * 24 * 60 * 60 * 1000;
    this.notifications = this.notifications.filter((n) => n.timestamp > sevenDaysAgo);
    await this.saveNotifications();
  }

  /**
   * Inicia monitoramento de alertas
   */
  startMonitoring(checkCallback: (alert: AlertTrigger) => Promise<number>): void {
    if (this.monitoringInterval) {
      return; // Já está monitorando
    }

    this.monitoringInterval = setInterval(async () => {
      const activeAlerts = this.getActiveAlerts();

      for (const alert of activeAlerts) {
        try {
          const currentValue = await checkCallback(alert);

          if (this.checkTrigger(alert, currentValue) && !alert.notificationSent) {
            await this.sendAlertNotification(alert, currentValue);
          }
        } catch (error) {
          console.error(`Erro ao verificar alerta ${alert.id}:`, error);
        }
      }
    }, 60000); // Verificar a cada minuto
  }

  /**
   * Para monitoramento de alertas
   */
  stopMonitoring(): void {
    if (this.monitoringInterval) {
      clearInterval(this.monitoringInterval);
      this.monitoringInterval = null;
    }
  }

  /**
   * Adiciona listener para mudanças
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

/**
 * Obtém instância singleton do AlertsService
 */
export function getAlertsService(): AlertsService {
  return AlertsService.getInstance();
}
