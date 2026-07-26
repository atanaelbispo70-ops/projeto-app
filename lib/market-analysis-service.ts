/**
 * Serviço de análise automática do mercado com múltiplos indicadores
 */

import type { BinanceKline } from "@/types/bot";
import { calculateEMA, calculateRSI, extractClosePrices } from "./indicators";

export type SignalStrength = "strong_buy" | "buy" | "neutral" | "sell" | "strong_sell";

export interface MarketAnalysis {
  signal: SignalStrength;
  confidence: number; // 0-100
  indicators: {
    ema99: number;
    ema20: number;
    rsi: number;
    macd: MACDIndicator;
    bollinger: BollingerBands;
    stochastic: StochasticIndicator;
  };
  trend: "uptrend" | "downtrend" | "sideways";
  momentum: "strong_positive" | "positive" | "neutral" | "negative" | "strong_negative";
  recommendation: string;
}

export interface MACDIndicator {
  macd: number;
  signal: number;
  histogram: number;
  trend: "bullish" | "bearish";
}

export interface BollingerBands {
  upper: number;
  middle: number;
  lower: number;
  position: "above" | "middle" | "below"; // Posição do preço
}

export interface StochasticIndicator {
  k: number;
  d: number;
  signal: "overbought" | "oversold" | "neutral";
}

export class MarketAnalysisService {
  /**
   * Calcula MACD (Moving Average Convergence Divergence)
   */
  private calculateMACD(prices: number[]): MACDIndicator {
    if (prices.length < 26) {
      throw new Error("Dados insuficientes para MACD");
    }

    const ema12 = calculateEMA(prices, 12);
    const ema26 = calculateEMA(prices, 26);
    const macd = ema12 - ema26;

    // Calcular sinal (EMA 9 do MACD)
    const macdValues: number[] = [];
    for (let i = 25; i < prices.length; i++) {
      const e12 = calculateEMA(prices.slice(0, i + 1), 12);
      const e26 = calculateEMA(prices.slice(0, i + 1), 26);
      macdValues.push(e12 - e26);
    }

    const signal = macdValues.length >= 9
      ? calculateEMA(macdValues, 9)
      : macdValues[macdValues.length - 1];

    const histogram = macd - signal;

    return {
      macd,
      signal,
      histogram,
      trend: histogram > 0 ? "bullish" : "bearish",
    };
  }

  /**
   * Calcula Bandas de Bollinger
   */
  private calculateBollingerBands(
    prices: number[],
    period: number = 20,
    stdDev: number = 2
  ): BollingerBands {
    if (prices.length < period) {
      throw new Error("Dados insuficientes para Bandas de Bollinger");
    }

    const lastPrices = prices.slice(-period);
    const middle = lastPrices.reduce((sum, p) => sum + p, 0) / period;

    // Calcular desvio padrão
    const variance =
      lastPrices.reduce((sum, p) => sum + Math.pow(p - middle, 2), 0) / period;
    const std = Math.sqrt(variance);

    const upper = middle + stdDev * std;
    const lower = middle - stdDev * std;
    const currentPrice = prices[prices.length - 1];

    let position: "above" | "middle" | "below" = "middle";
    if (currentPrice > upper) position = "above";
    if (currentPrice < lower) position = "below";

    return { upper, middle, lower, position };
  }

  /**
   * Calcula Estocástico
   */
  private calculateStochastic(prices: number[], period: number = 14): StochasticIndicator {
    if (prices.length < period) {
      throw new Error("Dados insuficientes para Estocástico");
    }

    const lastPrices = prices.slice(-period);
    const lowest = Math.min(...lastPrices);
    const highest = Math.max(...lastPrices);
    const currentPrice = prices[prices.length - 1];

    const k = ((currentPrice - lowest) / (highest - lowest)) * 100;

    // D é a média móvel de 3 períodos do K
    const d = k; // Simplificado para demo

    let signal: "overbought" | "oversold" | "neutral" = "neutral";
    if (k > 80) signal = "overbought";
    if (k < 20) signal = "oversold";

    return { k, d, signal };
  }

  /**
   * Detecta tendência do mercado
   */
  private detectTrend(ema20: number, ema99: number, price: number): "uptrend" | "downtrend" | "sideways" {
    if (price > ema20 && ema20 > ema99) {
      return "uptrend";
    } else if (price < ema20 && ema20 < ema99) {
      return "downtrend";
    }
    return "sideways";
  }

  /**
   * Calcula momentum do mercado
   */
  private calculateMomentum(rsi: number, macd: MACDIndicator): "strong_positive" | "positive" | "neutral" | "negative" | "strong_negative" {
    const rsiScore = rsi > 70 ? 2 : rsi > 50 ? 1 : rsi < 30 ? -2 : rsi < 50 ? -1 : 0;
    const macdScore = macd.histogram > 0 ? (macd.trend === "bullish" ? 2 : 1) : -2;

    const totalScore = rsiScore + macdScore;

    if (totalScore >= 3) return "strong_positive";
    if (totalScore === 2) return "positive";
    if (totalScore === 1 || totalScore === -1) return "neutral";
    if (totalScore === -2) return "negative";
    return "strong_negative";
  }

  /**
   * Gera recomendação baseada na análise
   */
  private generateRecommendation(
    signal: SignalStrength,
    trend: string,
    momentum: string
  ): string {
    if (signal === "strong_buy") {
      return "🟢 Sinal forte de compra. Tendência positiva com momentum crescente.";
    } else if (signal === "buy") {
      return "🟢 Sinal de compra. Indicadores favoráveis para entrada.";
    } else if (signal === "strong_sell") {
      return "🔴 Sinal forte de venda. Tendência negativa com momentum decrescente.";
    } else if (signal === "sell") {
      return "🔴 Sinal de venda. Indicadores sugerem cautela.";
    }
    return "⚪ Mercado neutro. Aguarde melhores oportunidades.";
  }

  /**
   * Executa análise completa do mercado
   */
  async analyzeMarket(klines: BinanceKline[]): Promise<MarketAnalysis> {
    if (klines.length < 100) {
      throw new Error("Dados históricos insuficientes para análise");
    }

    const prices = extractClosePrices(klines);
    const currentPrice = prices[prices.length - 1];

    // Calcular indicadores
    const ema99 = calculateEMA(prices, 99);
    const ema20 = calculateEMA(prices, 20);
    const rsi = calculateRSI(prices, 14);
    const macd = this.calculateMACD(prices);
    const bollinger = this.calculateBollingerBands(prices);
    const stochastic = this.calculateStochastic(prices);

    // Detectar tendência
    const trend = this.detectTrend(ema20, ema99, currentPrice);

    // Calcular momentum
    const momentum = this.calculateMomentum(rsi, macd);

    // Gerar sinal
    let signal: SignalStrength = "neutral";
    let confidence = 50;

    // Lógica de decisão baseada em múltiplos indicadores
    const buySignals = [
      rsi < 30, // RSI em sobrevenda
      macd.histogram > 0, // MACD bullish
      stochastic.signal === "oversold", // Estocástico em sobrevenda
      currentPrice > ema20 && ema20 > ema99, // Tendência de alta
      bollinger.position === "below", // Preço nas bandas inferiores
    ];

    const sellSignals = [
      rsi > 70, // RSI em sobrecompra
      macd.histogram < 0, // MACD bearish
      stochastic.signal === "overbought", // Estocástico em sobrecompra
      currentPrice < ema20 && ema20 < ema99, // Tendência de baixa
      bollinger.position === "above", // Preço nas bandas superiores
    ];

    const buyCount = buySignals.filter(s => s).length;
    const sellCount = sellSignals.filter(s => s).length;

    if (buyCount >= 4) {
      signal = "strong_buy";
      confidence = 85;
    } else if (buyCount === 3) {
      signal = "buy";
      confidence = 70;
    } else if (sellCount >= 4) {
      signal = "strong_sell";
      confidence = 85;
    } else if (sellCount === 3) {
      signal = "sell";
      confidence = 70;
    } else {
      signal = "neutral";
      confidence = 50;
    }

    const recommendation = this.generateRecommendation(signal, trend, momentum);

    return {
      signal,
      confidence,
      indicators: {
        ema99,
        ema20,
        rsi,
        macd,
        bollinger,
        stochastic,
      },
      trend,
      momentum,
      recommendation,
    };
  }
}

/**
 * Cria instância do MarketAnalysisService
 */
export function createMarketAnalysisService(): MarketAnalysisService {
  return new MarketAnalysisService();
}
