/**
 * Serviço de Radar de Oportunidade - Integra análise de volume, preço e baleias
 */

import AsyncStorage from "@react-native-async-storage/async-storage";
import { VolumeAnalyzer } from "./volume-analyzer";
import { MarketAggressionAnalyzer } from "./market-aggression-analyzer";
import type {
  OpportunitySignal,
  RadarState,
  WhaleDetection,
  BreakoutSignal,
  MarketAggression,
} from "@/types/opportunity-radar";

const RADAR_STORAGE_KEY = "@radar/opportunities";

export class OpportunityRadarService {
  private static instance: OpportunityRadarService | null = null;
  private radarState: RadarState = {
    opportunities: [],
    whalePositions: [],
    breakouts: [],
    marketAggression: null,
    lastUpdate: 0,
    symbol: "ETHUSDT",
  };

  private priceHistory: number[] = [];
  private volumeHistory: number[] = [];
  private listeners: Set<() => void> = new Set();

  private constructor() {
    this.loadState();
  }

  static getInstance(): OpportunityRadarService {
    if (!OpportunityRadarService.instance) {
      OpportunityRadarService.instance = new OpportunityRadarService();
    }
    return OpportunityRadarService.instance;
  }

  /**
   * Carrega estado do armazenamento
   */
  private async loadState(): Promise<void> {
    try {
      const data = await AsyncStorage.getItem(RADAR_STORAGE_KEY);
      if (data) {
        this.radarState = JSON.parse(data);
      }
    } catch (error) {
      console.error("Erro ao carregar estado do radar:", error);
    }
  }

  /**
   * Salva estado no armazenamento
   */
  private async saveState(): Promise<void> {
    try {
      await AsyncStorage.setItem(RADAR_STORAGE_KEY, JSON.stringify(this.radarState));
      this.notifyListeners();
    } catch (error) {
      console.error("Erro ao salvar estado do radar:", error);
    }
  }

  /**
   * Atualiza dados de preço e volume
   */
  updateData(price: number, volume: number): void {
    this.priceHistory.push(price);
    this.volumeHistory.push(volume);

    // Manter apenas os últimos 100 candles
    if (this.priceHistory.length > 100) {
      this.priceHistory.shift();
      this.volumeHistory.shift();
    }
  }

  /**
   * Executa análise completa do radar
   */
  async analyzeMarket(): Promise<RadarState> {
    if (this.priceHistory.length < 20) {
      return this.radarState;
    }

    try {
      // 1. Análise de Baleias
      const whalePositions = VolumeAnalyzer.detectWhales(
        this.priceHistory,
        this.volumeHistory
      );

      // 2. Análise de Rompimentos
      const breakouts = MarketAggressionAnalyzer.detectBreakouts(
        this.priceHistory,
        this.volumeHistory
      );

      // 3. Análise de Agressão
      const marketAggression = MarketAggressionAnalyzer.analyzeAggression(
        this.priceHistory,
        this.volumeHistory
      );

      // 4. Gerar sinais de oportunidade
      const opportunities = this.generateOpportunitySignals(
        whalePositions,
        breakouts,
        marketAggression
      );

      this.radarState = {
        opportunities,
        whalePositions,
        breakouts,
        marketAggression,
        lastUpdate: Date.now(),
        symbol: "ETHUSDT",
      };

      await this.saveState();
      return this.radarState;
    } catch (error) {
      console.error("Erro ao analisar mercado:", error);
      return this.radarState;
    }
  }

  /**
   * Gera sinais de oportunidade
   */
  private generateOpportunitySignals(
    whales: WhaleDetection[],
    breakouts: BreakoutSignal[],
    aggression: MarketAggression
  ): OpportunitySignal[] {
    const signals: OpportunitySignal[] = [];

    // Sinal 1: Acumulação de Baleias
    for (const whale of whales) {
      if (whale.direction === "accumulation" && whale.concentration > 70) {
        const volumeScore = whale.concentration;
        const priceScore = 60;
        const whaleScore = 100;
        const aggressionScore = Math.max(0, aggression.netPressure + 50);

        const confidence = MarketAggressionAnalyzer.generateOpportunityScore(
          volumeScore,
          priceScore,
          whaleScore,
          aggressionScore
        );

        signals.push({
          id: `whale-${whale.timestamp}`,
          timestamp: Date.now(),
          type: "whale_accumulation",
          confidence: Math.min(100, confidence),
          targetPrice: whale.level * 1.05,
          stopLoss: whale.level * 0.95,
          riskReward: 2.5,
          description: `Baleias acumulando em $${whale.level.toFixed(2)} com ${whale.concentration.toFixed(0)}% de concentração`,
          components: {
            volumeScore,
            priceScore,
            whaleScore,
            aggressionScore,
          },
        });
      }
    }

    // Sinal 2: Rompimento com Confirmação
    for (const breakout of breakouts) {
      if (breakout.isConfirmed && breakout.pressure === "positive") {
        const volumeScore = breakout.volumeConfirmation;
        const priceScore = breakout.strength;
        const whaleScore = 50;
        const aggressionScore = Math.max(0, aggression.netPressure + 50);

        const confidence = MarketAggressionAnalyzer.generateOpportunityScore(
          volumeScore,
          priceScore,
          whaleScore,
          aggressionScore
        );

        signals.push({
          id: `breakout-${breakout.timestamp}`,
          timestamp: Date.now(),
          type: breakout.type === "resistance" ? "breakout_buy" : "breakout_sell",
          confidence: Math.min(100, confidence),
          targetPrice: breakout.breakoutPrice * (breakout.type === "resistance" ? 1.03 : 0.97),
          stopLoss: breakout.level,
          riskReward: 2,
          description: `Rompimento de ${breakout.type} em $${breakout.level.toFixed(2)} com ${breakout.volumeConfirmation.toFixed(0)}% confirmação`,
          components: {
            volumeScore,
            priceScore,
            whaleScore,
            aggressionScore,
          },
        });
      }
    }

    // Sinal 3: Surto de Volume
    if (VolumeAnalyzer.detectVolumeSurge(this.volumeHistory)) {
      const volumeScore = 90;
      const priceScore = 70;
      const whaleScore = 60;
      const aggressionScore = Math.abs(aggression.netPressure);

      const confidence = MarketAggressionAnalyzer.generateOpportunityScore(
        volumeScore,
        priceScore,
        whaleScore,
        aggressionScore
      );

      signals.push({
        id: `surge-${Date.now()}`,
        timestamp: Date.now(),
        type: "volume_surge",
        confidence: Math.min(100, confidence),
        riskReward: 1.8,
        description: `Surto de volume detectado - pressão de ${aggression.aggressionLevel}`,
        components: {
          volumeScore,
          priceScore,
          whaleScore,
          aggressionScore,
        },
      });
    }

    // Sinal 4: Reversão de Pressão
    if (MarketAggressionAnalyzer.detectPressureReversal(this.priceHistory, this.volumeHistory)) {
      const volumeScore = 80;
      const priceScore = 75;
      const whaleScore = 50;
      const aggressionScore = Math.abs(aggression.netPressure);

      const confidence = MarketAggressionAnalyzer.generateOpportunityScore(
        volumeScore,
        priceScore,
        whaleScore,
        aggressionScore
      );

      signals.push({
        id: `reversal-${Date.now()}`,
        timestamp: Date.now(),
        type: "pressure_reversal",
        confidence: Math.min(100, confidence),
        riskReward: 2.2,
        description: `Reversão de pressão detectada - mudança para ${aggression.aggressionLevel}`,
        components: {
          volumeScore,
          priceScore,
          whaleScore,
          aggressionScore,
        },
      });
    }

    // Ordenar por confiança
    return signals.sort((a, b) => b.confidence - a.confidence);
  }

  /**
   * Obtém estado atual do radar
   */
  getRadarState(): RadarState {
    return this.radarState;
  }

  /**
   * Obtém oportunidades filtradas
   */
  getOpportunities(minConfidence: number = 70): OpportunitySignal[] {
    return this.radarState.opportunities.filter((o) => o.confidence >= minConfidence);
  }

  /**
   * Obtém posições de baleias
   */
  getWhalePositions(): WhaleDetection[] {
    return this.radarState.whalePositions;
  }

  /**
   * Obtém rompimentos
   */
  getBreakouts(): BreakoutSignal[] {
    return this.radarState.breakouts;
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

  /**
   * Limpa dados históricos
   */
  clearHistory(): void {
    this.priceHistory = [];
    this.volumeHistory = [];
  }
}

export function getOpportunityRadarService(): OpportunityRadarService {
  return OpportunityRadarService.getInstance();
}
