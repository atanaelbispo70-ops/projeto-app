/**
 * Tela do Radar - Visualização de oportunidades e análise de mercado
 */

import {
  ScrollView,
  Text,
  View,
  TouchableOpacity,
  ActivityIndicator,
  Alert,
} from "react-native";
import { ScreenContainer } from "@/components/screen-container";
import { OpportunityRadarCard } from "@/components/opportunity-radar-card";
import { WhaleMap } from "@/components/whale-map";
import { useState, useEffect } from "react";
import { cn } from "@/lib/utils";
import { getOpportunityRadarService } from "@/lib/opportunity-radar-service";
import { useBot } from "@/hooks/use-bot";
import type { OpportunitySignal, RadarState } from "@/types/opportunity-radar";

export default function RadarScreen() {
  const { marketData } = useBot();
  const price = marketData?.price;
  const volume = marketData?.volume;
  const [radarState, setRadarState] = useState<RadarState | null>(null);
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [selectedTab, setSelectedTab] = useState<"opportunities" | "whales" | "breakouts">(
    "opportunities"
  );
  const [autoRefresh, setAutoRefresh] = useState(true);

  const radarService = getOpportunityRadarService();

  useEffect(() => {
    // Atualizar dados quando preço/volume mudam
    if (price && volume) {
      radarService.updateData(price, volume);
    }
  }, [price, volume]);

  useEffect(() => {
    // Auto-refresh a cada 30 segundos
    if (!autoRefresh) return;

    const interval = setInterval(async () => {
      await performAnalysis();
    }, 30000);

    return () => clearInterval(interval);
  }, [autoRefresh]);

  const performAnalysis = async () => {
    setIsAnalyzing(true);
    try {
      const newState = await radarService.analyzeMarket();
      setRadarState(newState);
    } catch (error) {
      console.error("Erro ao analisar radar:", error);
    } finally {
      setIsAnalyzing(false);
    }
  };

  const handleManualAnalysis = async () => {
    if (!price || !volume) {
      Alert.alert("Dados Indisponíveis", "Aguarde os dados de preço e volume", [{ text: "OK" }]);
      return;
    }

    await performAnalysis();
  };

  const handleOpportunityPress = (signal: OpportunitySignal) => {
    Alert.alert(
      signal.description,
      `Confiança: ${signal.confidence.toFixed(0)}%\nRisco/Recompensa: 1:${signal.riskReward.toFixed(1)}\n\nAlvo: $${signal.targetPrice?.toFixed(2) || "N/A"}\nStop Loss: $${signal.stopLoss?.toFixed(2) || "N/A"}`,
      [{ text: "Fechar" }]
    );
  };

  const opportunities = radarState?.opportunities || [];
  const whales = radarState?.whalePositions || [];
  const breakouts = radarState?.breakouts || [];

  return (
    <ScreenContainer className="p-4">
      <ScrollView contentContainerStyle={{ flexGrow: 1, paddingBottom: 24 }}>
        <View className="gap-6">
          {/* Título */}
          <View className="mb-2">
            <Text className="text-3xl font-bold text-foreground">🎯 Radar</Text>
            <Text className="text-sm text-muted mt-1">Detecção de oportunidades em tempo real</Text>
          </View>

          {/* Controles */}
          <View className="flex-row gap-2 items-center">
            <TouchableOpacity
              onPress={handleManualAnalysis}
              disabled={isAnalyzing}
              className={cn(
                "flex-1 bg-primary rounded-lg py-2 items-center flex-row justify-center gap-2",
                isAnalyzing && "opacity-50"
              )}
            >
              {isAnalyzing ? (
                <>
                  <ActivityIndicator color="white" />
                  <Text className="text-white font-semibold">Analisando...</Text>
                </>
              ) : (
                <>
                  <Text className="text-xl">🔍</Text>
                  <Text className="text-white font-semibold">Analisar Agora</Text>
                </>
              )}
            </TouchableOpacity>

            <TouchableOpacity
              onPress={() => setAutoRefresh(!autoRefresh)}
              className={cn(
                "px-4 py-2 rounded-lg border",
                autoRefresh
                  ? "bg-success/20 border-success"
                  : "bg-surface border-border"
              )}
            >
              <Text className={cn("font-semibold", autoRefresh ? "text-success" : "text-muted")}>
                {autoRefresh ? "🔄 Auto" : "⏸ Manual"}
              </Text>
            </TouchableOpacity>
          </View>

          {/* Abas */}
          <View className="flex-row gap-2 bg-surface rounded-lg p-1 border border-border">
            <TouchableOpacity
              onPress={() => setSelectedTab("opportunities")}
              className={cn(
                "flex-1 py-2 rounded-lg items-center",
                selectedTab === "opportunities" ? "bg-primary" : "bg-transparent"
              )}
            >
              <Text
                className={cn(
                  "font-semibold text-sm",
                  selectedTab === "opportunities" ? "text-white" : "text-foreground"
                )}
              >
                🎯 Oportunidades
              </Text>
            </TouchableOpacity>
            <TouchableOpacity
              onPress={() => setSelectedTab("whales")}
              className={cn(
                "flex-1 py-2 rounded-lg items-center",
                selectedTab === "whales" ? "bg-primary" : "bg-transparent"
              )}
            >
              <Text
                className={cn(
                  "font-semibold text-sm",
                  selectedTab === "whales" ? "text-white" : "text-foreground"
                )}
              >
                🐋 Baleias
              </Text>
            </TouchableOpacity>
            <TouchableOpacity
              onPress={() => setSelectedTab("breakouts")}
              className={cn(
                "flex-1 py-2 rounded-lg items-center",
                selectedTab === "breakouts" ? "bg-primary" : "bg-transparent"
              )}
            >
              <Text
                className={cn(
                  "font-semibold text-sm",
                  selectedTab === "breakouts" ? "text-white" : "text-foreground"
                )}
              >
                📊 Rompimentos
              </Text>
            </TouchableOpacity>
          </View>

          {/* Conteúdo das Abas */}
          {selectedTab === "opportunities" && (
            <OpportunityRadarCard
              radarState={radarState}
              onOpportunityPress={handleOpportunityPress}
            />
          )}

          {selectedTab === "whales" && (
            <WhaleMap whales={whales} currentPrice={price} />
          )}

          {selectedTab === "breakouts" && (
            <View className="bg-surface rounded-lg p-4 border border-border">
              <Text className="text-lg font-semibold text-foreground mb-3">📊 Rompimentos</Text>

              {breakouts.length > 0 ? (
                <View className="gap-3">
                  {breakouts.map((breakout) => (
                    <View
                      key={`${breakout.type}-${breakout.level}`}
                      className="bg-background rounded-lg p-3 border border-border"
                    >
                      <View className="flex-row items-center justify-between mb-2">
                        <View className="flex-row items-center gap-2">
                          <Text className="text-xl">
                            {breakout.type === "resistance" ? "📈" : "📉"}
                          </Text>
                          <View>
                            <Text className="text-sm font-semibold text-foreground">
                              {breakout.type === "resistance" ? "Resistência" : "Suporte"}
                            </Text>
                            <Text className="text-xs text-muted">${breakout.level.toFixed(2)}</Text>
                          </View>
                        </View>
                        <View className="items-end">
                          <Text
                            className={cn(
                              "text-sm font-bold",
                              breakout.isConfirmed ? "text-success" : "text-warning"
                            )}
                          >
                            {breakout.isConfirmed ? "✓ Confirmado" : "⏳ Pendente"}
                          </Text>
                          <Text className="text-xs text-muted">
                            {breakout.volumeConfirmation.toFixed(0)}% vol
                          </Text>
                        </View>
                      </View>

                      <View className="flex-row gap-2">
                        <View className="flex-1 bg-surface rounded p-2">
                          <Text className="text-xs text-muted mb-1">Força</Text>
                          <Text className="text-sm font-bold text-foreground">
                            {breakout.strength.toFixed(0)}
                          </Text>
                        </View>
                        <View className="flex-1 bg-surface rounded p-2">
                          <Text className="text-xs text-muted mb-1">Pressão</Text>
                          <Text
                            className={cn(
                              "text-sm font-bold",
                              breakout.pressure === "positive" ? "text-success" : "text-error"
                            )}
                          >
                            {breakout.pressure === "positive" ? "Positiva" : "Negativa"}
                          </Text>
                        </View>
                      </View>
                    </View>
                  ))}
                </View>
              ) : (
                <View className="items-center justify-center py-8">
                  <Text className="text-4xl mb-2">📊</Text>
                  <Text className="text-sm text-muted">Nenhum rompimento detectado</Text>
                </View>
              )}
            </View>
          )}

          {/* Status da Última Análise */}
          {radarState && (
            <View className="bg-primary/10 rounded-lg p-3 border border-primary/20">
              <Text className="text-xs text-primary font-semibold mb-1">ℹ️ Última Análise</Text>
              <Text className="text-xs text-muted">
                {new Date(radarState.lastUpdate).toLocaleTimeString("pt-BR")}
              </Text>
            </View>
          )}
        </View>
      </ScrollView>
    </ScreenContainer>
  );
}
