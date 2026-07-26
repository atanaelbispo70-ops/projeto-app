/**
 * Utilitários para cálculo de indicadores técnicos
 */

import type { BinanceKline } from "@/types/bot";

/**
 * Calcula a Média Móvel Exponencial (EMA)
 * @param prices Array de preços de fechamento
 * @param period Período da EMA (padrão: 99)
 * @returns Valor da EMA
 */
export function calculateEMA(prices: number[], period: number = 99): number {
  if (prices.length < period) {
    throw new Error(`Dados insuficientes para calcular EMA${period}. Necessário: ${period}, Disponível: ${prices.length}`);
  }

  // Calcular SMA inicial
  const sma = prices.slice(0, period).reduce((sum, price) => sum + price, 0) / period;
  
  // Multiplicador para EMA
  const multiplier = 2 / (period + 1);
  
  // Calcular EMA
  let ema = sma;
  for (let i = period; i < prices.length; i++) {
    ema = (prices[i] - ema) * multiplier + ema;
  }
  
  return ema;
}

/**
 * Calcula o Índice de Força Relativa (RSI)
 * @param prices Array de preços de fechamento
 * @param period Período do RSI (padrão: 14)
 * @returns Valor do RSI (0-100)
 */
export function calculateRSI(prices: number[], period: number = 14): number {
  if (prices.length < period + 1) {
    throw new Error(`Dados insuficientes para calcular RSI${period}. Necessário: ${period + 1}, Disponível: ${prices.length}`);
  }

  // Calcular mudanças de preço
  const changes: number[] = [];
  for (let i = 1; i < prices.length; i++) {
    changes.push(prices[i] - prices[i - 1]);
  }

  // Separar ganhos e perdas
  const gains = changes.map(change => change > 0 ? change : 0);
  const losses = changes.map(change => change < 0 ? Math.abs(change) : 0);

  // Calcular média inicial de ganhos e perdas
  let avgGain = gains.slice(0, period).reduce((sum, gain) => sum + gain, 0) / period;
  let avgLoss = losses.slice(0, period).reduce((sum, loss) => sum + loss, 0) / period;

  // Calcular RSI usando média móvel suavizada
  for (let i = period; i < changes.length; i++) {
    avgGain = (avgGain * (period - 1) + gains[i]) / period;
    avgLoss = (avgLoss * (period - 1) + losses[i]) / period;
  }

  // Evitar divisão por zero
  if (avgLoss === 0) {
    return 100;
  }

  const rs = avgGain / avgLoss;
  const rsi = 100 - (100 / (1 + rs));

  return rsi;
}

/**
 * Extrai preços de fechamento de klines da Binance
 * @param klines Array de klines da Binance
 * @returns Array de preços de fechamento
 */
export function extractClosePrices(klines: BinanceKline[]): number[] {
  return klines.map(kline => parseFloat(kline[4])); // Index 4 é o preço de fechamento
}

/**
 * Extrai volume de klines da Binance
 * @param klines Array de klines da Binance
 * @returns Volume total
 */
export function extractVolume(klines: BinanceKline[]): number {
  return klines.reduce((sum, kline) => sum + parseFloat(kline[5]), 0);
}

/**
 * Formata número para exibição de preço
 * @param price Preço
 * @param decimals Casas decimais (padrão: 2)
 * @returns Preço formatado
 */
export function formatPrice(price: number, decimals: number = 2): string {
  return price.toFixed(decimals);
}

/**
 * Formata percentual
 * @param value Valor percentual
 * @param decimals Casas decimais (padrão: 2)
 * @returns Percentual formatado com sinal
 */
export function formatPercent(value: number, decimals: number = 2): string {
  const sign = value >= 0 ? "+" : "";
  return `${sign}${value.toFixed(decimals)}%`;
}

/**
 * Calcula percentual de variação entre dois preços
 * @param oldPrice Preço antigo
 * @param newPrice Preço novo
 * @returns Percentual de variação
 */
export function calculateChangePercent(oldPrice: number, newPrice: number): number {
  return ((newPrice - oldPrice) / oldPrice) * 100;
}
