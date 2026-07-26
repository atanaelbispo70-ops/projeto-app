/**
 * Serviço de análise de performance de simulações
 */

import type { SimulationResult } from "./simulator-service";
import type { PerformanceData, PerformancePoint, SimulationComparison, ComparisonResult } from "@/types/performance";

export class PerformanceAnalyzer {
  /**
   * Calcula dados de performance ao longo do tempo
   */
  static calculatePerformanceData(result: SimulationResult): PerformanceData {
    const points: PerformancePoint[] = [];

    if (result.operations.length === 0) {
      return {
        points: [],
        startPrice: 0,
        endPrice: 0,
        highestProfit: 0,
        lowestProfit: 0,
        averageProfit: 0,
      };
    }

    // Agrupar operações por hora
    const operationsByHour = new Map<number, any[]>();

    for (const op of result.operations) {
      const hour = Math.floor(op.timestamp / (1000 * 60 * 60));
      if (!operationsByHour.has(hour)) {
        operationsByHour.set(hour, []);
      }
      operationsByHour.get(hour)!.push(op);
    }

    // Calcular lucro acumulado por hora
    let cumulativeProfit = 0;
    let operationCount = 0;
    const sortedHours = Array.from(operationsByHour.keys()).sort((a, b) => a - b);

    for (const hour of sortedHours) {
      const operations = operationsByHour.get(hour)!;

      for (const op of operations) {
        if (op.type === "sell_top") {
          cumulativeProfit += op.changePercent || 0;
        }
        operationCount++;
      }

      const timestamp = hour * 1000 * 60 * 60;
      const time = new Date(timestamp).toLocaleTimeString("pt-BR", {
        hour: "2-digit",
        minute: "2-digit",
      });

      points.push({
        timestamp,
        time,
        profitPercent: cumulativeProfit,
        profitUSDT: (200 * cumulativeProfit) / 100, // Capital fixo de 200 USDT
        operationCount,
      });
    }

    // Calcular estatísticas
    const profits = points.map((p) => p.profitPercent);
    const highestProfit = Math.max(...profits, 0);
    const lowestProfit = Math.min(...profits, 0);
    const averageProfit = profits.length > 0 ? profits.reduce((a, b) => a + b, 0) / profits.length : 0;

    return {
      points,
      startPrice: result.operations[0]?.price || 0,
      endPrice: result.operations[result.operations.length - 1]?.price || 0,
      highestProfit,
      lowestProfit,
      averageProfit,
    };
  }

  /**
   * Calcula razão de Sharpe (medida de risco-retorno)
   */
  static calculateSharpeRatio(result: SimulationResult, riskFreeRate: number = 0.02): number {
    if (result.operations.length === 0) {
      return 0;
    }

    // Retornos diários
    const dailyReturns: number[] = [];
    let currentDay = 0;
    let dayProfit = 0;

    for (const op of result.operations) {
      const opDay = Math.floor(op.timestamp / (1000 * 60 * 60 * 24));

      if (opDay !== currentDay && dayProfit !== 0) {
        dailyReturns.push(dayProfit);
        dayProfit = 0;
        currentDay = opDay;
      }

      if (op.type === "sell_top") {
        dayProfit += op.changePercent || 0;
      }
    }

    if (dailyReturns.length === 0) {
      return 0;
    }

    // Média de retorno
    const meanReturn = dailyReturns.reduce((a, b) => a + b, 0) / dailyReturns.length;

    // Desvio padrão
    const variance =
      dailyReturns.reduce((sum, ret) => sum + Math.pow(ret - meanReturn, 2), 0) /
      dailyReturns.length;
    const stdDev = Math.sqrt(variance);

    if (stdDev === 0) {
      return 0;
    }

    // Razão de Sharpe
    return (meanReturn - riskFreeRate / 252) / (stdDev / Math.sqrt(252));
  }

  /**
   * Cria objeto de comparação para uma simulação
   */
  static createComparison(
    result: SimulationResult,
    favoriteName: string,
    days: number
  ): SimulationComparison {
    return {
      id: `comp-${Date.now()}`,
      favoriteName,
      days,
      totalOperations: result.totalOperations,
      winRate: result.winRate,
      profitPercent: result.profitPercent,
      profitUSDT: result.totalProfit,
      maxDrawdown: result.maxDrawdown,
      sharpeRatio: this.calculateSharpeRatio(result),
      timestamp: Date.now(),
    };
  }

  /**
   * Compara múltiplas simulações
   */
  static compareSimulations(comparisons: SimulationComparison[]): ComparisonResult {
    if (comparisons.length === 0) {
      return {
        comparisons: [],
        bestPerformer: null,
        averageProfit: 0,
        averageWinRate: 0,
        totalOperations: 0,
      };
    }

    // Melhor desempenho (maior lucro com menor drawdown)
    const bestPerformer = comparisons.reduce((best, current) => {
      const currentScore = current.profitPercent / (current.maxDrawdown || 1);
      const bestScore = best.profitPercent / (best.maxDrawdown || 1);
      return currentScore > bestScore ? current : best;
    });

    // Médias
    const averageProfit =
      comparisons.reduce((sum, c) => sum + c.profitPercent, 0) / comparisons.length;
    const averageWinRate =
      comparisons.reduce((sum, c) => sum + c.winRate, 0) / comparisons.length;
    const totalOperations = comparisons.reduce((sum, c) => sum + c.totalOperations, 0);

    return {
      comparisons,
      bestPerformer,
      averageProfit,
      averageWinRate,
      totalOperations,
    };
  }

  /**
   * Formata dados para gráfico
   */
  static formatChartData(performanceData: PerformanceData) {
    return {
      labels: performanceData.points.map((p) => p.time),
      datasets: [
        {
          label: "Lucro (%)",
          data: performanceData.points.map((p) => p.profitPercent),
          borderColor: "#22C55E",
          backgroundColor: "rgba(34, 197, 94, 0.1)",
          tension: 0.4,
          fill: true,
        },
      ],
    };
  }

  /**
   * Calcula estatísticas descritivas
   */
  static calculateStats(values: number[]) {
    if (values.length === 0) {
      return { min: 0, max: 0, mean: 0, median: 0, stdDev: 0 };
    }

    const sorted = [...values].sort((a, b) => a - b);
    const min = sorted[0];
    const max = sorted[sorted.length - 1];
    const mean = values.reduce((a, b) => a + b, 0) / values.length;
    const median = sorted[Math.floor(sorted.length / 2)];

    const variance = values.reduce((sum, val) => sum + Math.pow(val - mean, 2), 0) / values.length;
    const stdDev = Math.sqrt(variance);

    return { min, max, mean, median, stdDev };
  }
}

export function createPerformanceAnalyzer() {
  return PerformanceAnalyzer;
}
