/**
 * Tipos TypeScript para o Bot de Trading
 */

/**
 * Estado do bot
 */
export type BotStatus = "running" | "paused" | "error";

/**
 * Estado da estratégia (vendido ou comprado)
 */
export type StrategyState = "sold" | "bought";

/**
 * Tipo de operação
 */
export type OperationType = "sell_top" | "buy_bottom";

/**
 * Configurações do bot
 */
export interface BotConfig {
  /** API Key da Binance */
  apiKey: string;
  /** Secret Key da Binance */
  secretKey: string;
  /** Par de trading (padrão: ETHUSDT) */
  symbol: string;
  /** Capital fixo em USDT */
  capitalUSDT: number;
  /** Limiar de RSI para venda (padrão: 70) */
  rsiThreshold: number;
  /** Multiplicador EMA para detecção de topo (padrão: 1.03 = 3%) */
  emaMultiplier: number;
  /** Percentual de queda para recompra (padrão: 2.0%) */
  dropPercentage: number;
  /** Intervalo de polling em segundos (padrão: 120) */
  pollingInterval: number;
  /** Notificações push habilitadas */
  notificationsEnabled: boolean;
}

/**
 * Estado atual do bot
 */
export interface BotState {
  /** Status do bot */
  status: BotStatus;
  /** Estado da estratégia */
  strategyState: StrategyState;
  /** Preço do último topo registrado */
  lastTop: number;
  /** Timestamp da última atualização */
  lastUpdate: number;
}

/**
 * Dados de mercado em tempo real
 */
export interface MarketData {
  /** Símbolo do par */
  symbol: string;
  /** Preço atual */
  price: number;
  /** EMA 99 */
  ema99: number;
  /** RSI atual */
  rsi: number;
  /** Volume */
  volume: number;
  /** Timestamp */
  timestamp: number;
}

/**
 * Registro de operação
 */
export interface Operation {
  /** ID único da operação */
  id: string;
  /** Tipo de operação */
  type: OperationType;
  /** Preço da operação */
  price: number;
  /** RSI no momento da operação */
  rsi: number;
  /** EMA99 no momento da operação */
  ema99: number;
  /** Percentual de variação (para recompra) */
  changePercent?: number;
  /** Timestamp da operação */
  timestamp: number;
}

/**
 * Indicadores técnicos
 */
export interface TechnicalIndicators {
  /** EMA 99 períodos */
  ema99: number;
  /** RSI 14 períodos */
  rsi: number;
  /** Volume */
  volume: number;
}

/**
 * Resposta da API da Binance para ticker de preço
 */
export interface BinanceTicker {
  symbol: string;
  price: string;
}

/**
 * Resposta da API da Binance para klines (candlesticks)
 */
export type BinanceKline = [
  number, // Open time
  string, // Open
  string, // High
  string, // Low
  string, // Close
  string, // Volume
  number, // Close time
  string, // Quote asset volume
  number, // Number of trades
  string, // Taker buy base asset volume
  string, // Taker buy quote asset volume
  string  // Ignore
];
