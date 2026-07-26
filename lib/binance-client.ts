/**
 * Cliente da Binance API
 */

import axios from "axios";
import type { BinanceTicker, BinanceKline, TechnicalIndicators } from "@/types/bot";
import { calculateEMA, calculateRSI, extractClosePrices, extractVolume } from "./indicators";

const BINANCE_API_BASE = "https://api.binance.com";

export class BinanceClient {
  private apiKey: string;
  private secretKey: string;

  constructor(apiKey: string, secretKey: string) {
    this.apiKey = apiKey;
    this.secretKey = secretKey;
  }

  /**
   * Obtém o preço atual de um símbolo
   * @param symbol Símbolo do par (ex: ETHUSDT)
   * @returns Preço atual
   */
  async getPrice(symbol: string): Promise<number> {
    try {
      const response = await axios.get<BinanceTicker>(
        `${BINANCE_API_BASE}/api/v3/ticker/price`,
        {
          params: { symbol },
        }
      );
      return parseFloat(response.data.price);
    } catch (error) {
      throw new Error(`Erro ao obter preço: ${error}`);
    }
  }

  /**
   * Obtém klines (candlesticks) para um símbolo
   * @param symbol Símbolo do par
   * @param interval Intervalo (ex: 1h, 4h, 1d)
   * @param limit Número de klines (padrão: 100)
   * @returns Array de klines
   */
  async getKlines(
    symbol: string,
    interval: string = "1h",
    limit: number = 100
  ): Promise<BinanceKline[]> {
    try {
      const response = await axios.get<BinanceKline[]>(
        `${BINANCE_API_BASE}/api/v3/klines`,
        {
          params: {
            symbol,
            interval,
            limit,
          },
        }
      );
      return response.data;
    } catch (error) {
      throw new Error(`Erro ao obter klines: ${error}`);
    }
  }

  /**
   * Calcula indicadores técnicos para um símbolo
   * @param symbol Símbolo do par
   * @returns Indicadores técnicos (EMA99, RSI, Volume)
   */
  async getIndicators(symbol: string): Promise<TechnicalIndicators> {
    try {
      // Obter klines de 1 hora com limite suficiente para EMA99
      const klines = await this.getKlines(symbol, "1h", 150);
      
      // Extrair preços de fechamento
      const closePrices = extractClosePrices(klines);
      
      // Calcular indicadores
      const ema99 = calculateEMA(closePrices, 99);
      const rsi = calculateRSI(closePrices, 14);
      const volume = extractVolume(klines.slice(-24)); // Volume das últimas 24h

      return {
        ema99,
        rsi,
        volume,
      };
    } catch (error) {
      throw new Error(`Erro ao calcular indicadores: ${error}`);
    }
  }

  /**
   * Valida as credenciais da API
   * @returns true se as credenciais são válidas
   */
  async validateCredentials(): Promise<boolean> {
    try {
      // Tentar obter informações da conta
      const response = await axios.get(
        `${BINANCE_API_BASE}/api/v3/account`,
        {
          headers: {
            "X-MBX-APIKEY": this.apiKey,
          },
          params: {
            timestamp: Date.now(),
          },
        }
      );
      return response.status === 200;
    } catch (error) {
      return false;
    }
  }
}

/**
 * Cria uma instância do cliente Binance
 * @param apiKey API Key
 * @param secretKey Secret Key
 * @returns Instância do BinanceClient
 */
export function createBinanceClient(apiKey: string, secretKey: string): BinanceClient {
  return new BinanceClient(apiKey, secretKey);
}
