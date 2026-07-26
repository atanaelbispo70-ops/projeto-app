/**
 * Tela principal - Dashboard do Bot de Trading
 */

import { ScrollView, Text, View, RefreshControl, Alert } from "react-native";
import { ScreenContainer } from "@/components/screen-container";
import { StatusCard } from "@/components/status-card";
import { PriceDisplay } from "@/components/price-display";
import { IndicatorBadge } from "@/components/indicator-badge";
import { ToggleButton } from "@/components/toggle-button";
import { useBot } from "@/hooks/use-bot";
import { MarketAnalysisCard } from "@/components/market-analysis-card";
import { useState, useEffect } from "react";
import { formatPrice, formatPercent } from "@/lib/indicators";

export default function DashboardScreen() {
  const {
    config,
    state,
    marketData,
    marketAnalysis,
    isLoading,
    startBot,
    pauseBot,
    refreshMarketData,
    analyzeMarket,
  } = useBot();

  const [isRefreshing, setIsRefreshing] = useState(false);
  const [isToggling, setIsToggling] = useState(false);

  // Executar análise ao carregar
  useEffect(() => {
    analyzeMarket();
  }, []);

  const handleRefresh = async () => {
    setIsRefreshing(true);
    await refreshMarketData();
    setIsRefreshing(false);
  };

  const handleToggleBot = async () => {
    if (!config?.apiKey || !config?.secretKey) {
      Alert.alert(
        "Configuração Necessária",
        "Configure suas credenciais da Binance API na aba Configurações antes de iniciar o bot.",
        [{ text: "OK" }]
      );
      return;
    }

    setIsToggling(true);
    try {
      if (state?.status === "running") {
        await pauseBot();
      } else {
        await startBot();
      }
    } catch (error) {
      Alert.alert("Erro", String(error), [{ text: "OK" }]);
    } finally {
      setIsToggling(false);
    }
  };

  const calculateDropFromTop = () => {
    if (!state?.lastTop || !marketData?.price || state.lastTop === 0) {
      return 0;
    }
    return ((state.lastTop - marketData.price) / state.lastTop) * 100;
  };

  if (isLoading || !config || !state) {
    return (
      <ScreenContainer className="items-center justify-center">
        <Text className="text-muted">Carregando...</Text>
      </ScreenContainer>
    );
  }

  return (
    <ScreenContainer className="p-4">
      <ScrollView
        contentContainerStyle={{ flexGrow: 1 }}
        refreshControl={
          <RefreshControl refreshing={isRefreshing} onRefresh={handleRefresh} />
        }
      >
        <View className="gap-4 pb-6">
          {/* Título */}
          <View className="mb-2">
            <Text className="text-3xl font-bold text-foreground">Dashboard</Text>
            <Text className="text-sm text-muted mt-1">Bot 3.67 - Gestor de Capital</Text>
          </View>

          {/* Status Card */}
          <StatusCard status={state.status} strategyState={state.strategyState} />

          {/* Preço Atual */}
          {marketData && (
            <PriceDisplay
              symbol={config.symbol}
              price={marketData.price}
              previousPrice={marketData.price * 0.98} // Simulação de variação
            />
          )}

          {/* Capital Gerenciado */}
          <View className="bg-surface rounded-2xl p-6 border border-border">
            <Text className="text-sm text-muted mb-2">Capital Gerenciado</Text>
            <View className="flex-row items-baseline gap-2">
              <Text className="text-3xl font-bold text-primary">
                {config.capitalUSDT}
              </Text>
              <Text className="text-lg text-muted">USDT</Text>
            </View>
          </View>

          {/* Indicadores Técnicos */}
          {marketData && (
            <View>
              <Text className="text-lg font-semibold text-foreground mb-3">
                Indicadores Técnicos
              </Text>
              <View className="flex-row gap-3">
                <View className="flex-1">
                  <IndicatorBadge label="EMA 99" value={marketData.ema99} type="ema" />
                </View>
                <View className="flex-1">
                  <IndicatorBadge
                    label="RSI 14"
                    value={marketData.rsi}
                    type="rsi"
                    threshold={config.rsiThreshold}
                  />
                </View>
              </View>
            </View>
          )}

          {/* Análise de Mercado */}
          {marketAnalysis && (
            <MarketAnalysisCard analysis={marketAnalysis} />
          )}

          {/* Informações de Topo/Fundo */}
          {state.strategyState === "sold" && state.lastTop > 0 && (
            <View className="bg-error/10 rounded-2xl p-6 border border-error">
              <Text className="text-sm text-muted mb-3">Aguardando Recompra</Text>
              <View className="gap-2">
                <View className="flex-row justify-between">
                  <Text className="text-sm text-foreground">Último Topo:</Text>
                  <Text className="text-sm font-semibold text-foreground">
                    ${formatPrice(state.lastTop)}
                  </Text>
                </View>
                <View className="flex-row justify-between">
                  <Text className="text-sm text-foreground">Queda Atual:</Text>
                  <Text className="text-sm font-semibold text-error">
                    {formatPercent(-calculateDropFromTop())}
                  </Text>
                </View>
                <View className="flex-row justify-between">
                  <Text className="text-sm text-foreground">Meta de Queda:</Text>
                  <Text className="text-sm font-semibold text-muted">
                    {formatPercent(-config.dropPercentage)}
                  </Text>
                </View>
              </View>
            </View>
          )}

          {/* Botão de Controle */}
          <ToggleButton
            status={state.status}
            onPress={handleToggleBot}
            isLoading={isToggling}
            className="mt-2"
          />

          {/* Última Atualização */}
          {state.lastUpdate && (
            <Text className="text-xs text-muted text-center">
              Última atualização: {new Date(state.lastUpdate).toLocaleTimeString("pt-BR")}
            </Text>
          )}
        </View>
      </ScrollView>
    </ScreenContainer>
  );
}
