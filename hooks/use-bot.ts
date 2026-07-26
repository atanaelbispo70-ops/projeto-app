/**
 * Hook React para usar o BotService
 */

import { useEffect, useState } from "react";
import { getBotService } from "@/lib/bot-service";
import { createMarketAnalysisService } from "@/lib/market-analysis-service";
import type { BotConfig, BotState, MarketData, Operation } from "@/types/bot";
import type { MarketAnalysis } from "@/lib/market-analysis-service";

/**
 * Hook para acessar o serviço do bot
 */
export function useBot() {
  const [config, setConfig] = useState<BotConfig | null>(null);
  const [state, setState] = useState<BotState | null>(null);
  const [operations, setOperations] = useState<Operation[]>([]);
  const [marketData, setMarketData] = useState<MarketData | null>(null);
  const [marketAnalysis, setMarketAnalysis] = useState<MarketAnalysis | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  const botService = getBotService();

  // Carregar dados iniciais e configurar listener
  useEffect(() => {
    const loadData = () => {
      setConfig(botService.getConfig());
      setState(botService.getState());
      setOperations(botService.getOperations());
      setIsLoading(false);
    };

    loadData();

    // Adicionar listener para mudanças
    const unsubscribe = botService.addListener(() => {
      setConfig(botService.getConfig());
      setState(botService.getState());
      setOperations(botService.getOperations());
    });

    return unsubscribe;
  }, []);

  // Atualizar dados de mercado periodicamente quando o bot estiver rodando
  useEffect(() => {
    if (state?.status !== "running") {
      return;
    }

    const updateMarketData = async () => {
      const data = await botService.getCurrentMarketData();
      if (data) {
        setMarketData(data);
      }
    };

    updateMarketData();
    const interval = setInterval(updateMarketData, 10000); // Atualizar a cada 10 segundos para UI

    return () => clearInterval(interval);
  }, [state?.status]);

  /**
   * Atualiza configuração do bot
   */
  const updateConfig = async (newConfig: Partial<BotConfig>) => {
    await botService.updateConfig(newConfig);
  };

  /**
   * Inicia o bot
   */
  const startBot = async () => {
    try {
      await botService.start();
    } catch (error) {
      console.error("Erro ao iniciar bot:", error);
      throw error;
    }
  };

  /**
   * Pausa o bot
   */
  const pauseBot = async () => {
    await botService.pause();
  };

  /**
   * Valida credenciais da API
   */
  const validateCredentials = async (): Promise<boolean> => {
    return await botService.validateCredentials();
  };

  /**
   * Obtém dados de mercado atuais
   */
  const refreshMarketData = async () => {
    const data = await botService.getCurrentMarketData();
    if (data) {
      setMarketData(data);
    }
    return data;
  };

  /**
   * Executa análise de mercado
   */
  const analyzeMarket = async () => {
    try {
      const analysisService = createMarketAnalysisService();
      const klines = await botService.getKlinesForAnalysis();
      if (klines && klines.length > 0) {
        const analysis = await analysisService.analyzeMarket(klines);
        setMarketAnalysis(analysis);
      }
    } catch (error) {
      console.error("Erro ao analisar mercado:", error);
    }
  };

  return {
    config,
    state,
    operations,
    marketData,
    marketAnalysis,
    isLoading,
    updateConfig,
    startBot,
    pauseBot,
    validateCredentials,
    refreshMarketData,
    analyzeMarket,
  };
}
