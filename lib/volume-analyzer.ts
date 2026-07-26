/**
 * Analisador de Volume - Detecta padrões de volume, baleias e pressão
 */

import type {
  VolumeAnalysis,
  WhaleDetection,
  VolumeProfile,
  PriceAction,
} from "@/types/opportunity-radar";

export class VolumeAnalyzer {
  /**
   * Analisa volume em um candle
   */
  static analyzeVolume(
    price: number,
    volume: number,
    volumeHistory: number[],
    priceHistory: number[]
  ): VolumeAnalysis {
    const volumeMA = this.calculateMovingAverage(volumeHistory, 20);
    const volumeRatio = volumeMA > 0 ? volume / volumeMA : 1;

    // Estimar volume de compra/venda baseado em mudança de preço
    const priceChange = priceHistory.length > 0 ? price - priceHistory[priceHistory.length - 1] : 0;
    const buyVolume = priceChange > 0 ? volume * (1 + Math.abs(priceChange) / price) : volume * 0.3;
    const sellVolume = priceChange < 0 ? volume * (1 + Math.abs(priceChange) / price) : volume * 0.3;

    // Determinar pressão de volume
    let volumePressure: VolumeAnalysis["volumePressure"] = "neutral";
    if (volumeRatio > 2) {
      volumePressure = priceChange > 0 ? "strong_buy" : "strong_sell";
    } else if (volumeRatio > 1.5) {
      volumePressure = priceChange > 0 ? "buy" : "sell";
    } else if (volumeRatio < 0.5) {
      volumePressure = "neutral";
    }

    return {
      timestamp: Date.now(),
      price,
      volume,
      volumeMA,
      volumeRatio,
      buyVolume,
      sellVolume,
      volumePressure,
    };
  }

  /**
   * Detecta acumulação de baleias em um nível de preço
   */
  static detectWhales(
    priceHistory: number[],
    volumeHistory: number[],
    threshold: number = 75 // Percentil para considerar como baleia
  ): WhaleDetection[] {
    const whales: WhaleDetection[] = [];

    if (priceHistory.length < 20) {
      return whales;
    }

    // Agrupar volumes por nível de preço
    const priceVolumeLevels = new Map<number, number>();
    const priceRangeSize = Math.max(...priceHistory) * 0.01; // 1% de range

    for (let i = 0; i < priceHistory.length; i++) {
      const priceLevel = Math.round(priceHistory[i] / priceRangeSize) * priceRangeSize;
      const currentVolume = priceVolumeLevels.get(priceLevel) || 0;
      priceVolumeLevels.set(priceLevel, currentVolume + volumeHistory[i]);
    }

    // Calcular percentil de volume
    const volumeValues = Array.from(priceVolumeLevels.values()).sort((a, b) => a - b);
    const thresholdVolume = volumeValues[Math.floor((threshold / 100) * volumeValues.length)];

    // Identificar níveis de baleia
    for (const [level, volume] of priceVolumeLevels.entries()) {
      if (volume > thresholdVolume) {
        const concentration = Math.min(100, (volume / Math.max(...volumeValues)) * 100);

        // Determinar se está acumulando ou distribuindo
        const recentPrices = priceHistory.slice(-10);
        const avgRecentPrice = recentPrices.reduce((a, b) => a + b, 0) / recentPrices.length;
        const direction = avgRecentPrice < level ? "accumulation" : "distribution";

        whales.push({
          timestamp: Date.now(),
          level,
          concentration,
          direction,
          strength: concentration,
          estimatedVolume: volume,
        });
      }
    }

    return whales.sort((a, b) => b.concentration - a.concentration);
  }

  /**
   * Calcula perfil de volume (Volume Profile)
   */
  static calculateVolumeProfile(
    priceHistory: number[],
    volumeHistory: number[],
    bins: number = 20
  ): VolumeProfile[] {
    const profile: VolumeProfile[] = [];

    if (priceHistory.length === 0) {
      return profile;
    }

    const minPrice = Math.min(...priceHistory);
    const maxPrice = Math.max(...priceHistory);
    const binSize = (maxPrice - minPrice) / bins;

    // Inicializar bins
    for (let i = 0; i < bins; i++) {
      profile.push({
        priceLevel: minPrice + binSize * i,
        volume: 0,
        buyVolume: 0,
        sellVolume: 0,
        ratio: 1,
      });
    }

    // Distribuir volumes nos bins
    for (let i = 0; i < priceHistory.length; i++) {
      const price = priceHistory[i];
      const volume = volumeHistory[i];
      const binIndex = Math.floor((price - minPrice) / binSize);

      if (binIndex >= 0 && binIndex < bins) {
        const priceChange = i > 0 ? price - priceHistory[i - 1] : 0;
        const buyVol = priceChange >= 0 ? volume : volume * 0.3;
        const sellVol = priceChange < 0 ? volume : volume * 0.3;

        profile[binIndex].volume += volume;
        profile[binIndex].buyVolume += buyVol;
        profile[binIndex].sellVolume += sellVol;
        profile[binIndex].ratio = profile[binIndex].buyVolume / Math.max(profile[binIndex].sellVolume, 1);
      }
    }

    return profile;
  }

  /**
   * Detecta surtos de volume anormais
   */
  static detectVolumeSurge(
    volumeHistory: number[],
    threshold: number = 2.5 // 2.5x da média
  ): boolean {
    if (volumeHistory.length < 20) {
      return false;
    }

    const recentVolume = volumeHistory[volumeHistory.length - 1];
    const avgVolume = this.calculateMovingAverage(volumeHistory.slice(0, -1), 20);

    return recentVolume > avgVolume * threshold;
  }

  /**
   * Analisa pressão de compra vs venda
   */
  static analyzePressure(
    priceHistory: number[],
    volumeHistory: number[]
  ): { buyPressure: number; sellPressure: number } {
    let buyPressure = 0;
    let sellPressure = 0;

    for (let i = 1; i < priceHistory.length; i++) {
      const priceChange = priceHistory[i] - priceHistory[i - 1];
      const volume = volumeHistory[i];

      if (priceChange > 0) {
        buyPressure += volume * (priceChange / priceHistory[i - 1]);
      } else if (priceChange < 0) {
        sellPressure += volume * (Math.abs(priceChange) / priceHistory[i - 1]);
      }
    }

    // Normalizar para 0-100
    const totalPressure = buyPressure + sellPressure;
    if (totalPressure === 0) {
      return { buyPressure: 50, sellPressure: 50 };
    }

    return {
      buyPressure: (buyPressure / totalPressure) * 100,
      sellPressure: (sellPressure / totalPressure) * 100,
    };
  }

  /**
   * Calcula média móvel
   */
  private static calculateMovingAverage(values: number[], period: number): number {
    if (values.length < period) {
      return values.reduce((a, b) => a + b, 0) / values.length;
    }

    const recentValues = values.slice(-period);
    return recentValues.reduce((a, b) => a + b, 0) / period;
  }

  /**
   * Detecta mudanças de volume
   */
  static detectVolumeChange(
    volumeHistory: number[],
    threshold: number = 0.5 // 50% de mudança
  ): "increasing" | "decreasing" | "stable" {
    if (volumeHistory.length < 5) {
      return "stable";
    }

    const oldAvg = this.calculateMovingAverage(volumeHistory.slice(-10, -5), 5);
    const newAvg = this.calculateMovingAverage(volumeHistory.slice(-5), 5);

    const change = (newAvg - oldAvg) / oldAvg;

    if (change > threshold) {
      return "increasing";
    } else if (change < -threshold) {
      return "decreasing";
    }

    return "stable";
  }
}

export function createVolumeAnalyzer() {
  return VolumeAnalyzer;
}
