/**
 * Serviço de simulação de trading com dados históricos
 */

import { BinanceClient } from "./binance-client";
import { calculateEMA, calculateRSI, extractClosePrices } from "./indicators";
import type { BotConfig, Operation } from "@/types/bot";

export interface SimulationResult {
  totalOperations: number;
  buyOperations: number;
  sellOperations: number;
  winRate: number;
  totalProfit: number;
  profitPercent: number;
  maxDrawdown: number;
  operations: Operation[];
  startDate: number;
  endDate: number;
}

export class SimulatorService {
  private client: BinanceClient;

  constructor(apiKey: string, secretKey: string) {
    this.client = new BinanceClient(apiKey, secretKey);
  }

  /**
   * Executa simulação de trading com dados históricos
   * @param config Configuração do bot
   * @param days Número de dias para simular (padrão: 30)
   * @returns Resultado da simulação
   */
  async runSimulation(config: BotConfig, days: number = 30): Promise<SimulationResult> {
    try {
      // Calcular número de klines necessários (1 por hora)
      const klines = await this.client.getKlines(config.symbol, "1h", days * 24);

      if (klines.length < 100) {
        throw new Error("Dados históricos insuficientes para simulação");
      }

      const closePrices = extractClosePrices(klines);
      const operations: Operation[] = [];

      let strategyState = "bought"; // Começa comprado
      let lastTop = 0;
      let totalProfit = 0;
      let maxDrawdown = 0;
      let peakValue = config.capitalUSDT;

      // Simular operações
      for (let i = 99; i < closePrices.length; i++) {
        const price = closePrices[i];
        const ema99 = calculateEMA(closePrices.slice(Math.max(0, i - 98), i + 1), 99);
        const rsi = calculateRSI(closePrices.slice(Math.max(0, i - 13), i + 1), 14);
        const timestamp = parseInt(klines[i][0] as any);

        // Lógica de venda no topo
        if (strategyState === "bought") {
          const isAboveEMA = price > ema99 * config.emaMultiplier;
          const isOverbought = rsi > config.rsiThreshold;

          if (isAboveEMA && isOverbought) {
            strategyState = "sold";
            lastTop = price;

            operations.push({
              id: `sim-sell-${timestamp}`,
              type: "sell_top",
              price,
              rsi,
              ema99,
              timestamp,
            });
          }
        }

        // Lógica de recompra no fundo
        if (strategyState === "sold" && lastTop > 0) {
          const dropPercent = ((lastTop - price) / lastTop) * 100;

          if (dropPercent >= config.dropPercentage) {
            strategyState = "bought";
            const profit = lastTop - price;
            totalProfit += profit;

            operations.push({
              id: `sim-buy-${timestamp}`,
              type: "buy_bottom",
              price,
              rsi,
              ema99,
              changePercent: -dropPercent,
              timestamp,
            });

            // Calcular drawdown
            const currentValue = config.capitalUSDT + totalProfit;
            if (currentValue > peakValue) {
              peakValue = currentValue;
            }
            const drawdown = ((peakValue - currentValue) / peakValue) * 100;
            if (drawdown > maxDrawdown) {
              maxDrawdown = drawdown;
            }
          }
        }
      }

      const profitPercent = (totalProfit / config.capitalUSDT) * 100;
      const winRate = operations.length > 0
        ? (operations.filter(op => op.type === "buy_bottom").length / 
           operations.filter(op => op.type === "sell_top").length) * 100
        : 0;

      return {
        totalOperations: operations.length,
        buyOperations: operations.filter(op => op.type === "buy_bottom").length,
        sellOperations: operations.filter(op => op.type === "sell_top").length,
        winRate,
        totalProfit,
        profitPercent,
        maxDrawdown,
        operations,
        startDate: parseInt(klines[0][0] as any),
        endDate: parseInt(klines[klines.length - 1][0] as any),
      };
    } catch (error) {
      throw new Error(`Erro na simulação: ${error}`);
    }
  }

  /**
   * Executa simulação com período customizado
   * @param config Configuração do bot
   * @param startDate Data de início (timestamp)
   * @param endDate Data de fim (timestamp)
   * @returns Resultado da simulação
   */
  async runSimulationWithDateRange(
    config: BotConfig,
    startDate: number,
    endDate: number
  ): Promise<SimulationResult> {
    const days = Math.ceil((endDate - startDate) / (1000 * 60 * 60 * 24));
    return this.runSimulation(config, Math.min(days, 365)); // Máximo 365 dias
  }
}

/**
 * Cria instância do SimulatorService
 */
export function createSimulatorService(apiKey: string, secretKey: string): SimulatorService {
  return new SimulatorService(apiKey, secretKey);
}
