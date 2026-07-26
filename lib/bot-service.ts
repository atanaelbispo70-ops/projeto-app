/**
 * Serviço de gerenciamento do bot de trading
 */

import AsyncStorage from "@react-native-async-storage/async-storage";
import type {
  BotConfig,
  BotState,
  BotStatus,
  MarketData,
  Operation,
  OperationType,
} from "@/types/bot";
import { BinanceClient } from "./binance-client";
import { calculateChangePercent } from "./indicators";
import { getNotificationService } from "./notification-service";

const STORAGE_KEYS = {
  CONFIG: "@bot/config",
  STATE: "@bot/state",
  OPERATIONS: "@bot/operations",
};

const DEFAULT_CONFIG: BotConfig = {
  apiKey: "",
  secretKey: "",
  symbol: "ETHUSDT",
  capitalUSDT: 200,
  rsiThreshold: 70,
  emaMultiplier: 1.03,
  dropPercentage: 2.0,
  pollingInterval: 120,
  notificationsEnabled: true,
};

const DEFAULT_STATE: BotState = {
  status: "paused",
  strategyState: "bought",
  lastTop: 0,
  lastUpdate: Date.now(),
};

export class BotService {
  private config: BotConfig = DEFAULT_CONFIG;
  private state: BotState = DEFAULT_STATE;
  private operations: Operation[] = [];
  private client: BinanceClient | null = null;
  private pollingTimer: ReturnType<typeof setInterval> | null = null;
  private listeners: Array<() => void> = [];

  constructor() {
    this.loadFromStorage();
  }

  /**
   * Carrega configurações e estado do AsyncStorage
   */
  private async loadFromStorage(): Promise<void> {
    try {
      const [configStr, stateStr, operationsStr] = await Promise.all([
        AsyncStorage.getItem(STORAGE_KEYS.CONFIG),
        AsyncStorage.getItem(STORAGE_KEYS.STATE),
        AsyncStorage.getItem(STORAGE_KEYS.OPERATIONS),
      ]);

      if (configStr) {
        this.config = { ...DEFAULT_CONFIG, ...JSON.parse(configStr) };
      }
      if (stateStr) {
        this.state = { ...DEFAULT_STATE, ...JSON.parse(stateStr) };
      }
      if (operationsStr) {
        this.operations = JSON.parse(operationsStr);
      }

      // Criar cliente se houver credenciais
      if (this.config.apiKey && this.config.secretKey) {
        this.client = new BinanceClient(this.config.apiKey, this.config.secretKey);
      }

      this.notifyListeners();
    } catch (error) {
      console.error("Erro ao carregar dados:", error);
    }
  }

  /**
   * Salva configuração no AsyncStorage
   */
  private async saveConfig(): Promise<void> {
    try {
      await AsyncStorage.setItem(STORAGE_KEYS.CONFIG, JSON.stringify(this.config));
    } catch (error) {
      console.error("Erro ao salvar configuração:", error);
    }
  }

  /**
   * Salva estado no AsyncStorage
   */
  private async saveState(): Promise<void> {
    try {
      await AsyncStorage.setItem(STORAGE_KEYS.STATE, JSON.stringify(this.state));
    } catch (error) {
      console.error("Erro ao salvar estado:", error);
    }
  }

  /**
   * Salva operações no AsyncStorage
   */
  private async saveOperations(): Promise<void> {
    try {
      await AsyncStorage.setItem(STORAGE_KEYS.OPERATIONS, JSON.stringify(this.operations));
    } catch (error) {
      console.error("Erro ao salvar operações:", error);
    }
  }

  /**
   * Notifica listeners de mudanças
   */
  private notifyListeners(): void {
    this.listeners.forEach(listener => listener());
  }

  /**
   * Adiciona listener para mudanças de estado
   */
  addListener(listener: () => void): () => void {
    this.listeners.push(listener);
    return () => {
      this.listeners = this.listeners.filter(l => l !== listener);
    };
  }

  /**
   * Atualiza configuração do bot
   */
  async updateConfig(config: Partial<BotConfig>): Promise<void> {
    this.config = { ...this.config, ...config };
    
    // Recriar cliente se credenciais mudaram
    if (config.apiKey || config.secretKey) {
      this.client = new BinanceClient(this.config.apiKey, this.config.secretKey);
    }
    
    await this.saveConfig();
    this.notifyListeners();
  }

  /**
   * Obtém configuração atual
   */
  getConfig(): BotConfig {
    return { ...this.config };
  }

  /**
   * Obtém estado atual
   */
  getState(): BotState {
    return { ...this.state };
  }

  /**
   * Obtém operações
   */
  getOperations(): Operation[] {
    return [...this.operations];
  }

  /**
   * Inicia o bot
   */
  async start(): Promise<void> {
    if (!this.client) {
      throw new Error("Cliente Binance não configurado. Configure as credenciais primeiro.");
    }

    this.state.status = "running";
    await this.saveState();
    this.notifyListeners();

    // Iniciar polling
    this.startPolling();
  }

  /**
   * Pausa o bot
   */
  async pause(): Promise<void> {
    this.state.status = "paused";
    await this.saveState();
    this.notifyListeners();

    // Parar polling
    this.stopPolling();
  }

  /**
   * Inicia polling de dados de mercado
   */
  private startPolling(): void {
    this.stopPolling(); // Limpar timer anterior se existir
    
    // Executar imediatamente
    this.checkMarket();
    
    // Configurar timer
    this.pollingTimer = setInterval(() => {
      this.checkMarket();
    }, this.config.pollingInterval * 1000);
  }

  /**
   * Para polling
   */
  private stopPolling(): void {
    if (this.pollingTimer) {
      clearInterval(this.pollingTimer);
      this.pollingTimer = null;
    }
  }

  /**
   * Verifica mercado e executa lógica de trading
   */
  private async checkMarket(): Promise<void> {
    if (!this.client || this.state.status !== "running") {
      return;
    }

    try {
      // Obter dados de mercado
      const price = await this.client.getPrice(this.config.symbol);
      const indicators = await this.client.getIndicators(this.config.symbol);

      const marketData: MarketData = {
        symbol: this.config.symbol,
        price,
        ema99: indicators.ema99,
        rsi: indicators.rsi,
        volume: indicators.volume,
        timestamp: Date.now(),
      };

      // Atualizar timestamp
      this.state.lastUpdate = marketData.timestamp;

      // Lógica de detecção de topo (venda)
      if (this.state.strategyState === "bought") {
        const isAboveEMA = price > indicators.ema99 * this.config.emaMultiplier;
        const isOverbought = indicators.rsi > this.config.rsiThreshold;

        if (isAboveEMA && isOverbought) {
          await this.executeSell(marketData);
        }
      }

      // Lógica de detecção de fundo (recompra)
      if (this.state.strategyState === "sold" && this.state.lastTop > 0) {
        const dropPercent = ((this.state.lastTop - price) / this.state.lastTop) * 100;

        if (dropPercent >= this.config.dropPercentage) {
          await this.executeBuy(marketData, dropPercent);
        }
      }

      await this.saveState();
      this.notifyListeners();
    } catch (error) {
      console.error("Erro ao verificar mercado:", error);
      this.state.status = "error";
      await this.saveState();
      this.notifyListeners();
    }
  }

  /**
   * Executa venda no topo
   */
  private async executeSell(marketData: MarketData): Promise<void> {
    this.state.strategyState = "sold";
    this.state.lastTop = marketData.price;

    const operation: Operation = {
      id: `${Date.now()}-sell`,
      type: "sell_top",
      price: marketData.price,
      rsi: marketData.rsi,
      ema99: marketData.ema99,
      timestamp: marketData.timestamp,
    };

    this.operations.unshift(operation); // Adicionar no início
    await this.saveOperations();

    console.log("🔴 VENDA NO TOPO:", operation);

    // Enviar notificação
    if (this.config.notificationsEnabled) {
      const notificationService = getNotificationService();
      await notificationService.notifyOperation(operation);
    }
  }

  /**
   * Executa compra no fundo
   */
  private async executeBuy(marketData: MarketData, dropPercent: number): Promise<void> {
    this.state.strategyState = "bought";
    this.state.lastTop = 0;

    const operation: Operation = {
      id: `${Date.now()}-buy`,
      type: "buy_bottom",
      price: marketData.price,
      rsi: marketData.rsi,
      ema99: marketData.ema99,
      changePercent: -dropPercent, // Negativo porque é queda
      timestamp: marketData.timestamp,
    };

    this.operations.unshift(operation); // Adicionar no início
    await this.saveOperations();

    console.log("🟢 COMPRA NO FUNDO:", operation);

    // Enviar notificação
    if (this.config.notificationsEnabled) {
      const notificationService = getNotificationService();
      await notificationService.notifyOperation(operation);
    }
  }

  /**
   * Obtém dados de mercado atuais (sem salvar)
   */
  async getCurrentMarketData(): Promise<MarketData | null> {
    if (!this.client) {
      return null;
    }

    try {
      const price = await this.client.getPrice(this.config.symbol);
      const indicators = await this.client.getIndicators(this.config.symbol);

      return {
        symbol: this.config.symbol,
        price,
        ema99: indicators.ema99,
        rsi: indicators.rsi,
        volume: indicators.volume,
        timestamp: Date.now(),
      };
    } catch (error) {
      console.error("Erro ao obter dados de mercado:", error);
      return null;
    }
  }

  /**
   * Valida credenciais da API
   */
  async validateCredentials(): Promise<boolean> {
    if (!this.client) {
      return false;
    }
    return await this.client.validateCredentials();
  }

  /**
   * Obtém klines para análise de mercado
   */
  async getKlinesForAnalysis() {
    if (!this.client) {
      return null;
    }
    try {
      return await this.client.getKlines(this.config.symbol, "1h", 150);
    } catch (error) {
      console.error("Erro ao obter klines:", error);
      return null;
    }
  }
}

// Singleton
let botServiceInstance: BotService | null = null;

/**
 * Obtém instância singleton do BotService
 */
export function getBotService(): BotService {
  if (!botServiceInstance) {
    botServiceInstance = new BotService();
  }
  return botServiceInstance;
}
