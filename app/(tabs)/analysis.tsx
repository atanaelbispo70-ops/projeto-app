/**
 * Tela de Análise - Gráficos de performance e comparação de simulações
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
import { PerformanceChart } from "@/components/performance-chart";
import { ComparisonTable } from "@/components/comparison-table";
import { useState, useEffect } from "react";
import { cn } from "@/lib/utils";
import { PerformanceAnalyzer } from "@/lib/performance-analyzer";
import { getFavoritesService } from "@/lib/favorites-service";
import { createSimulatorService } from "@/lib/simulator-service";
import { useBot } from "@/hooks/use-bot";
import type { SimulationComparison, PerformanceData } from "@/types/performance";

export default function AnalysisScreen() {
  const { config } = useBot();
  const [performanceData, setPerformanceData] = useState<PerformanceData | null>(null);
  const [comparisons, setComparisons] = useState<SimulationComparison[]>([]);
  const [isRunning, setIsRunning] = useState(false);
  const [selectedTab, setSelectedTab] = useState<"performance" | "comparison">("performance");

  const favoritesService = getFavoritesService();

  const handleRunComparison = async () => {
    if (!config?.apiKey || !config?.secretKey) {
      Alert.alert(
        "Configuração Necessária",
        "Configure suas credenciais da Binance API na aba Configurações.",
        [{ text: "OK" }]
      );
      return;
    }

    const favorites = favoritesService.getFavoritesByUsage().slice(0, 5); // Top 5 favoritos

    if (favorites.length === 0) {
      Alert.alert("Sem Favoritos", "Crie alguns favoritos primeiro para comparar.", [
        { text: "OK" },
      ]);
      return;
    }

    setIsRunning(true);
    const newComparisons: SimulationComparison[] = [];

    try {
      for (const favorite of favorites) {
        const simulator = createSimulatorService(config.apiKey, config.secretKey);
        const result = await simulator.runSimulation(config, favorite.days);
        const comparison = PerformanceAnalyzer.createComparison(
          result,
          favorite.name,
          favorite.days
        );
        newComparisons.push(comparison);
      }

      setComparisons(newComparisons);
      Alert.alert("Sucesso", `${newComparisons.length} simulações concluídas!`, [{ text: "OK" }]);
    } catch (error) {
      Alert.alert("Erro", `Erro na comparação: ${String(error)}`, [{ text: "OK" }]);
    } finally {
      setIsRunning(false);
    }
  };

  const handleDeleteComparison = (id: string) => {
    setComparisons(comparisons.filter((c) => c.id !== id));
  };

  const bestPerformer = comparisons.length > 0
    ? comparisons.reduce((best, current) => {
        const currentScore = current.profitPercent / (current.maxDrawdown || 1);
        const bestScore = best.profitPercent / (best.maxDrawdown || 1);
        return currentScore > bestScore ? current : best;
      })
    : null;

  return (
    <ScreenContainer className="p-4">
      <ScrollView contentContainerStyle={{ flexGrow: 1, paddingBottom: 24 }}>
        <View className="gap-6">
          {/* Título */}
          <View className="mb-2">
            <Text className="text-3xl font-bold text-foreground">Análise</Text>
            <Text className="text-sm text-muted mt-1">Gráficos e comparações de performance</Text>
          </View>

          {/* Abas */}
          <View className="flex-row gap-2 bg-surface rounded-lg p-1 border border-border">
            <TouchableOpacity
              onPress={() => setSelectedTab("performance")}
              className={cn(
                "flex-1 py-2 rounded-lg items-center",
                selectedTab === "performance" ? "bg-primary" : "bg-transparent"
              )}
            >
              <Text
                className={cn(
                  "font-semibold",
                  selectedTab === "performance" ? "text-white" : "text-foreground"
                )}
              >
                📈 Performance
              </Text>
            </TouchableOpacity>
            <TouchableOpacity
              onPress={() => setSelectedTab("comparison")}
              className={cn(
                "flex-1 py-2 rounded-lg items-center",
                selectedTab === "comparison" ? "bg-primary" : "bg-transparent"
              )}
            >
              <Text
                className={cn(
                  "font-semibold",
                  selectedTab === "comparison" ? "text-white" : "text-foreground"
                )}
              >
                ⚖️ Comparação
              </Text>
            </TouchableOpacity>
          </View>

          {/* Aba de Performance */}
          {selectedTab === "performance" && (
            <View className="gap-4">
              <View className="bg-primary/10 rounded-lg p-3 border border-primary/20">
                <Text className="text-xs text-primary font-semibold mb-1">ℹ️ Performance</Text>
                <Text className="text-xs text-muted leading-relaxed">
                  Visualize a curva de lucro/prejuízo ao longo do tempo para entender como sua estratégia se comporta.
                </Text>
              </View>

              {performanceData ? (
                <PerformanceChart performanceData={performanceData} />
              ) : (
                <View className="bg-surface rounded-lg p-8 border border-border items-center justify-center">
                  <Text className="text-5xl mb-4">📊</Text>
                  <Text className="text-lg font-semibold text-foreground mb-2">
                    Nenhum gráfico disponível
                  </Text>
                  <Text className="text-sm text-muted text-center">
                    Execute uma simulação para visualizar a performance
                  </Text>
                </View>
              )}
            </View>
          )}

          {/* Aba de Comparação */}
          {selectedTab === "comparison" && (
            <View className="gap-4">
              <View className="bg-primary/10 rounded-lg p-3 border border-primary/20">
                <Text className="text-xs text-primary font-semibold mb-1">ℹ️ Comparação</Text>
                <Text className="text-xs text-muted leading-relaxed">
                  Compare seus favoritos mais usados para identificar qual configuração oferece melhor relação risco-retorno.
                </Text>
              </View>

              <TouchableOpacity
                onPress={handleRunComparison}
                disabled={isRunning}
                className={cn(
                  "bg-primary rounded-lg py-3 items-center flex-row justify-center gap-2",
                  isRunning && "opacity-50"
                )}
              >
                {isRunning ? (
                  <>
                    <ActivityIndicator color="white" />
                    <Text className="text-white font-semibold">Comparando...</Text>
                  </>
                ) : (
                  <>
                    <Text className="text-2xl">⚖️</Text>
                    <Text className="text-white font-semibold">Comparar Favoritos</Text>
                  </>
                )}
              </TouchableOpacity>

              {comparisons.length > 0 && (
                <View className="gap-3">
                  {/* Resumo */}
                  <View className="grid grid-cols-2 gap-3">
                    <View className="bg-surface rounded-lg p-4 border border-border">
                      <Text className="text-xs text-muted mb-1">Melhor Desempenho</Text>
                      <Text className="text-sm font-bold text-foreground">
                        {bestPerformer?.favoriteName}
                      </Text>
                      <Text className="text-xs text-success mt-1">
                        +{bestPerformer?.profitPercent.toFixed(2)}%
                      </Text>
                    </View>
                    <View className="bg-surface rounded-lg p-4 border border-border">
                      <Text className="text-xs text-muted mb-1">Lucro Médio</Text>
                      <Text className="text-sm font-bold text-foreground">
                        {(comparisons.reduce((sum, c) => sum + c.profitPercent, 0) / comparisons.length).toFixed(2)}%
                      </Text>
                    </View>
                  </View>

                  {/* Tabela */}
                  <ComparisonTable
                    comparisons={comparisons}
                    bestPerformerId={bestPerformer?.id}
                    onDelete={handleDeleteComparison}
                  />
                </View>
              )}

              {comparisons.length === 0 && !isRunning && (
                <View className="bg-surface rounded-lg p-8 border border-border items-center justify-center">
                  <Text className="text-5xl mb-4">⚖️</Text>
                  <Text className="text-lg font-semibold text-foreground mb-2">
                    Nenhuma comparação executada
                  </Text>
                  <Text className="text-sm text-muted text-center">
                    Clique em "Comparar Favoritos" para executar as simulações
                  </Text>
                </View>
              )}
            </View>
          )}
        </View>
      </ScrollView>
    </ScreenContainer>
  );
}
