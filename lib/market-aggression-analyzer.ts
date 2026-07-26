/**
 * Analisador de Agressão de Mercado - Detecta força de compra/venda e rompimentos
 */

import type {
  MarketAggression,
  BreakoutSignal,
  OpportunitySignal,
} from "@/types/opportunity-radar";
import { VolumeAnalyzer } from "./volume-analyzer";

export class MarketAggressionAnalyzer {
  /**
   * Analisa agressão do mercado
   */
  static analyzeAggression(
    priceHistory: number[],
    volumeHistory: number[],
    rsiValues?: number[]
  ): MarketAggression {
    const { buyPressure, sellPressure } = VolumeAnalyzer.analyzePressure(
      priceHistory,
      volumeHistory
    );

    const netPressure = buyPressure - sellPressure;
    const volatility = this.calculateVolatility(priceHistory);
    const trend = this.determineTrend(priceHistory);

    let aggressionLevel: MarketAggression["aggressionLevel"] = "neutral";

    if (netPressure > 50) {
      aggressionLevel = netPressure > 75 ? "extreme_buy" : netPressure > 60 ? "strong_buy" : "buy";
    } else if (netPressure < -50) {
      aggressionLevel = netPressure < -75 ? "extreme_sell" : netPressure < -60 ? "strong_sell" : "sell";
    }

    return {
      timestamp: Date.now(),
      buyPressure,
      sellPressure,
      netPressure,
      aggressionLevel,
      volatility,
      trend,
    };
  }

  /**
   * Detecta rompimentos de resistência/suporte com confirmação de volume
   */
  static detectBreakouts(
    priceHistory: number[],
    volumeHistory: number[],
    lookbackPeriod: number = 20
  ): BreakoutSignal[] {
    const breakouts: BreakoutSignal[] = [];

    if (priceHistory.length < lookbackPeriod + 5) {
      return breakouts;
    }

    const currentPrice = priceHistory[priceHistory.length - 1];
    const lookbackPrices = priceHistory.slice(-lookbackPeriod);
    const lookbackVolumes = volumeHistory.slice(-lookbackPeriod);

    const resistance = Math.max(...lookbackPrices);
    const support = Math.min(...lookbackPrices);

    // Verificar rompimento de resistência
    if (currentPrice > resistance * 1.001) {
      const volumeConfirmation = this.calculateVolumeConfirmation(
        lookbackVolumes,
        volumeHistory[volumeHistory.length - 1]
      );

      const pressure = volumeHistory[volumeHistory.length - 1] > VolumeAnalyzer["calculateMovingAverage"](lookbackVolumes, 10) ? "positive" : "negative";

      breakouts.push({
        timestamp: Date.now(),
        type: "resistance",
        level: resistance,
        breakoutPrice: currentPrice,
        volumeConfirmation,
        pressure,
        strength: Math.min(100, ((currentPrice - resistance) / resistance) * 1000),
        isConfirmed: volumeConfirmation > 60,
      });
    }

    // Verificar rompimento de suporte
    if (currentPrice < support * 0.999) {
      const volumeConfirmation = this.calculateVolumeConfirmation(
        lookbackVolumes,
        volumeHistory[volumeHistory.length - 1]
      );

      const pressure = volumeHistory[volumeHistory.length - 1] > VolumeAnalyzer["calculateMovingAverage"](lookbackVolumes, 10) ? "positive" : "negative";

      breakouts.push({
        timestamp: Date.now(),
        type: "support",
        level: support,
        breakoutPrice: currentPrice,
        volumeConfirmation,
        pressure,
        strength: Math.min(100, ((support - currentPrice) / support) * 1000),
        isConfirmed: volumeConfirmation > 60,
      });
    }

    return breakouts;
  }

  /**
   * Calcula confirmação de volume para rompimento
   */
  private static calculateVolumeConfirmation(
    lookbackVolumes: number[],
    currentVolume: number
  ): number {
    const avgVolume = lookbackVolumes.reduce((a, b) => a + b, 0) / lookbackVolumes.length;
    const volumeRatio = currentVolume / avgVolume;

    // Quanto maior o volume, maior a confirmação (máximo 100)
    return Math.min(100, volumeRatio * 50);
  }

  /**
   * Detecta reversão de pressão (mudança de direção com volume)
   */
  static detectPressureReversal(
    priceHistory: number[],
    volumeHistory: number[],
    lookbackPeriod: number = 10
  ): boolean {
    if (priceHistory.length < lookbackPeriod * 2) {
      return false;
    }

    const oldPeriod = priceHistory.slice(-lookbackPeriod * 2, -lookbackPeriod);
    const newPeriod = priceHistory.slice(-lookbackPeriod);

    const oldOldVolumes = volumeHistory.slice(-lookbackPeriod * 2, -lookbackPeriod);
    const newVolumes = volumeHistory.slice(-lookbackPeriod);

    const oldTrend = oldPeriod[oldPeriod.length - 1] - oldPeriod[0];
    const newTrend = newPeriod[newPeriod.length - 1] - newPeriod[0];

    const oldVolume = oldOldVolumes.reduce((a, b) => a + b, 0);
    const newVolume = newVolumes.reduce((a, b) => a + b, 0);

    // Reversão: tendência muda de direção com volume aumentado
    return (
      oldTrend * newTrend < 0 && // Sinais opostos
      newVolume > oldVolume * 1.5 // Volume aumentado
    );
  }

  /**
   * Calcula volatilidade
   */
  private static calculateVolatility(priceHistory: number[]): number {
    if (priceHistory.length < 2) {
      return 0;
    }

    const returns: number[] = [];
    for (let i = 1; i < priceHistory.length; i++) {
      const ret = (priceHistory[i] - priceHistory[i - 1]) / priceHistory[i - 1];
      returns.push(ret);
    }

    const mean = returns.reduce((a, b) => a + b, 0) / returns.length;
    const variance = returns.reduce((sum, ret) => sum + Math.pow(ret - mean, 2), 0) / returns.length;

    return Math.sqrt(variance) * 100; // Retorna em percentual
  }

  /**
   * Determina tendência
   */
  private static determineTrend(priceHistory: number[]): MarketAggression["trend"] {
    if (priceHistory.length < 10) {
      return "neutral";
    }

    const shortMA = this.calculateMA(priceHistory.slice(-5), 5);
    const longMA = this.calculateMA(priceHistory.slice(-20), 20);

    const currentPrice = priceHistory[priceHistory.length - 1];
    const change = ((currentPrice - priceHistory[0]) / priceHistory[0]) * 100;

    if (shortMA > longMA && change > 5) {
      return "strong_up";
    } else if (shortMA > longMA) {
      return "up";
    } else if (shortMA < longMA && change < -5) {
      return "strong_down";
    } else if (shortMA < longMA) {
      return "down";
    }

    return "neutral";
  }

  /**
   * Calcula média móvel
   */
  private static calculateMA(values: number[], period: number): number {
    if (values.length < period) {
      return values.reduce((a, b) => a + b, 0) / values.length;
    }

    return values.slice(-period).reduce((a, b) => a + b, 0) / period;
  }

  /**
   * Gera score de oportunidade baseado em múltiplos fatores
   */
  static generateOpportunityScore(
    volumeScore: number,
    priceScore: number,
    whaleScore: number,
    aggressionScore: number
  ): number {
    // Ponderação: 30% volume, 25% preço, 25% baleias, 20% agressão
    return (
      volumeScore * 0.3 +
      priceScore * 0.25 +
      whaleScore * 0.25 +
      aggressionScore * 0.2
    );
  }
}

export function createMarketAggressionAnalyzer() {
  return MarketAggressionAnalyzer;
}
