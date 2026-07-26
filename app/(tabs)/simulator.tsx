/**
 * Tela de Simulador - Testar estratégia com dados históricos
 */

import {
  ScrollView,
  Text,
  View,
  TouchableOpacity,
  TextInput,
  ActivityIndicator,
  Alert,
} from "react-native";
import { ScreenContainer } from "@/components/screen-container";
import { useBot } from "@/hooks/use-bot";
import { FavoritesList } from "@/components/favorites-list";
import { SaveFavoriteModal } from "@/components/save-favorite-modal";
import { useState, useEffect } from "react";
import { cn } from "@/lib/utils";
import { createSimulatorService } from "@/lib/simulator-service";
import { ExportService } from "@/lib/export-service";
import { getFavoritesService } from "@/lib/favorites-service";
import type { SimulationResult } from "@/lib/simulator-service";
import type { SimulationFavorite } from "@/types/favorites";

export default function SimulatorScreen() {
  const { config } = useBot();
  const [days, setDays] = useState("30");
  const [isRunning, setIsRunning] = useState(false);
  const [isExporting, setIsExporting] = useState(false);
  const [result, setResult] = useState<SimulationResult | null>(null);
  const [favorites, setFavorites] = useState<SimulationFavorite[]>([]);
  const [showSaveModal, setShowSaveModal] = useState(false);
  const [showFavorites, setShowFavorites] = useState(false);

  const favoritesService = getFavoritesService();

  // Carregar favoritos ao iniciar
  useEffect(() => {
    loadFavorites();
    const unsubscribe = favoritesService.addListener(loadFavorites);
    return unsubscribe;
  }, []);

  const loadFavorites = () => {
    const recentFavorites = favoritesService.getRecentFavorites(10);
    setFavorites(recentFavorites);
  };

  const handleRunSimulation = async () => {
    if (!config?.apiKey || !config?.secretKey) {
      Alert.alert(
        "Configuração Necessária",
        "Configure suas credenciais da Binance API na aba Configurações antes de executar a simulação.",
        [{ text: "OK" }]
      );
      return;
    }

    const daysNum = parseInt(days) || 30;
    if (daysNum < 1 || daysNum > 365) {
      Alert.alert("Erro", "Digite um número de dias entre 1 e 365", [{ text: "OK" }]);
      return;
    }

    setIsRunning(true);
    try {
      const simulator = createSimulatorService(config.apiKey, config.secretKey);
      const simulationResult = await simulator.runSimulation(config, daysNum);
      setResult(simulationResult);

      Alert.alert(
        "Simulação Concluída",
        `${simulationResult.totalOperations} operações | Lucro: ${simulationResult.profitPercent.toFixed(2)}%`,
        [{ text: "OK" }]
      );
    } catch (error) {
      Alert.alert("Erro", `Erro na simulação: ${String(error)}`, [{ text: "OK" }]);
    } finally {
      setIsRunning(false);
    }
  };

  const handleSaveFavorite = async (name: string, description: string) => {
    try {
      await favoritesService.addFavorite(
        name,
        parseInt(days) || 30,
        config?.symbol || "ETHUSDT",
        config?.rsiThreshold || 70,
        config?.emaMultiplier || 1.03,
        config?.dropPercentage || 2.0,
        description
      );
      setShowSaveModal(false);
      Alert.alert("Sucesso", "Favorito salvo com sucesso!", [{ text: "OK" }]);
      loadFavorites();
    } catch (error) {
      Alert.alert("Erro", `Erro ao salvar favorito: ${String(error)}`, [{ text: "OK" }]);
    }
  };

  const handleLoadFavorite = (favorite: SimulationFavorite) => {
    setDays(favorite.days.toString());
    setShowFavorites(false);
    favoritesService.setLastUsed(favorite.id);
    Alert.alert("Sucesso", `Configuração "${favorite.name}" carregada!`, [{ text: "OK" }]);
  };

  const handleDeleteFavorite = async (id: string) => {
    try {
      await favoritesService.deleteFavorite(id);
      loadFavorites();
      Alert.alert("Sucesso", "Favorito deletado!", [{ text: "OK" }]);
    } catch (error) {
      Alert.alert("Erro", `Erro ao deletar favorito: ${String(error)}`, [{ text: "OK" }]);
    }
  };

  const handleDuplicateFavorite = async (favorite: SimulationFavorite) => {
    try {
      const newName = `${favorite.name} (Cópia)`;
      await favoritesService.duplicateFavorite(favorite.id, newName);
      loadFavorites();
      Alert.alert("Sucesso", "Favorito duplicado!", [{ text: "OK" }]);
    } catch (error) {
      Alert.alert("Erro", `Erro ao duplicar favorito: ${String(error)}`, [{ text: "OK" }]);
    }
  };

  const handleExportCSV = async () => {
    if (!result) {
      Alert.alert("Erro", "Execute uma simulação primeiro", [{ text: "OK" }]);
      return;
    }

    setIsExporting(true);
    try {
      const fileUri = await ExportService.exportToCSV(result, config?.symbol || "ETHUSDT");
      await ExportService.shareFile(fileUri, fileUri.split("/").pop() || "simulacao.csv");
      Alert.alert("Sucesso", "Arquivo CSV exportado com sucesso!", [{ text: "OK" }]);
    } catch (error) {
      Alert.alert("Erro", `Erro ao exportar CSV: ${String(error)}`, [{ text: "OK" }]);
    } finally {
      setIsExporting(false);
    }
  };

  const handleExportPDF = async () => {
    if (!result) {
      Alert.alert("Erro", "Execute uma simulação primeiro", [{ text: "OK" }]);
      return;
    }

    setIsExporting(true);
    try {
      const fileUri = await ExportService.exportToPDF(result, config?.symbol || "ETHUSDT");
      await ExportService.shareFile(fileUri, fileUri.split("/").pop() || "simulacao.pdf");
      Alert.alert("Sucesso", "Arquivo PDF exportado com sucesso!", [{ text: "OK" }]);
    } catch (error) {
      Alert.alert("Erro", `Erro ao exportar PDF: ${String(error)}`, [{ text: "OK" }]);
    } finally {
      setIsExporting(false);
    }
  };

  const formatDate = (timestamp: number) => {
    return new Date(timestamp).toLocaleDateString("pt-BR");
  };

  return (
    <ScreenContainer className="p-4">
      <ScrollView contentContainerStyle={{ flexGrow: 1, paddingBottom: 24 }}>
        <View className="gap-6">
          {/* Título */}
          <View className="mb-2">
            <Text className="text-3xl font-bold text-foreground">Simulador</Text>
            <Text className="text-sm text-muted mt-1">Teste a estratégia com dados históricos</Text>
          </View>

          {/* Abas */}
          <View className="flex-row gap-2 bg-surface rounded-lg p-1 border border-border">
            <TouchableOpacity
              onPress={() => setShowFavorites(false)}
              className={cn(
                "flex-1 py-2 rounded-lg items-center",
                !showFavorites ? "bg-primary" : "bg-transparent"
              )}
            >
              <Text
                className={cn(
                  "font-semibold",
                  !showFavorites ? "text-white" : "text-foreground"
                )}
              >
                Simular
              </Text>
            </TouchableOpacity>
            <TouchableOpacity
              onPress={() => setShowFavorites(true)}
              className={cn(
                "flex-1 py-2 rounded-lg items-center",
                showFavorites ? "bg-primary" : "bg-transparent"
              )}
            >
              <Text
                className={cn(
                  "font-semibold",
                  showFavorites ? "text-white" : "text-foreground"
                )}
              >
                ⭐ Favoritos ({favorites.length})
              </Text>
            </TouchableOpacity>
          </View>

          {/* Aba de Simulação */}
          {!showFavorites && (
            <>
              {/* Configuração */}
              <View className="bg-surface rounded-2xl p-6 border border-border">
                <Text className="text-lg font-semibold text-foreground mb-4">Configuração</Text>

                <View className="gap-4">
                  <View>
                    <Text className="text-sm text-muted mb-2">Número de Dias</Text>
                    <TextInput
                      value={days}
                      onChangeText={setDays}
                      placeholder="30"
                      keyboardType="number-pad"
                      placeholderTextColor="#9BA1A6"
                      className="bg-background border border-border rounded-xl px-4 py-3 text-foreground"
                    />
                    <Text className="text-xs text-muted mt-1">Máximo: 365 dias</Text>
                  </View>

                  <View className="bg-primary/10 rounded-lg p-3 border border-primary/20">
                    <Text className="text-xs text-primary font-semibold mb-1">ℹ️ Sobre a Simulação</Text>
                    <Text className="text-xs text-muted leading-relaxed">
                      A simulação usa dados históricos de 1 hora do par {config?.symbol || "ETHUSDT"} e aplica a estratégia do bot para calcular resultados teóricos.
                    </Text>
                  </View>

                  <TouchableOpacity
                    onPress={handleRunSimulation}
                    disabled={isRunning}
                    activeOpacity={0.8}
                    className={cn(
                      "bg-primary rounded-xl py-4 items-center flex-row justify-center gap-2",
                      isRunning && "opacity-50"
                    )}
                  >
                    {isRunning ? (
                      <>
                        <ActivityIndicator color="white" />
                        <Text className="text-white font-semibold">Executando...</Text>
                      </>
                    ) : (
                      <>
                        <Text className="text-2xl">▶</Text>
                        <Text className="text-white font-semibold">Executar Simulação</Text>
                      </>
                    )}
                  </TouchableOpacity>
                </View>
              </View>

              {/* Resultados */}
              {result && (
                <View className="bg-surface rounded-2xl p-6 border border-border">
                  <Text className="text-lg font-semibold text-foreground mb-4">Resultados</Text>

                  <View className="gap-3">
                    {/* Período */}
                    <View className="bg-background rounded-lg p-4 border border-border">
                      <Text className="text-xs text-muted mb-2">Período Analisado</Text>
                      <View className="flex-row justify-between">
                        <Text className="text-sm text-foreground">
                          {formatDate(result.startDate)}
                        </Text>
                        <Text className="text-sm text-foreground">
                          {formatDate(result.endDate)}
                        </Text>
                      </View>
                    </View>

                    {/* Operações */}
                    <View className="flex-row gap-3">
                      <View className="flex-1 bg-background rounded-lg p-4 border border-border">
                        <Text className="text-xs text-muted mb-1">Total de Operações</Text>
                        <Text className="text-2xl font-bold text-foreground">
                          {result.totalOperations}
                        </Text>
                      </View>
                      <View className="flex-1 bg-success/10 rounded-lg p-4 border border-success">
                        <Text className="text-xs text-muted mb-1">Compras</Text>
                        <Text className="text-2xl font-bold text-success">
                          {result.buyOperations}
                        </Text>
                      </View>
                      <View className="flex-1 bg-error/10 rounded-lg p-4 border border-error">
                        <Text className="text-xs text-muted mb-1">Vendas</Text>
                        <Text className="text-2xl font-bold text-error">
                          {result.sellOperations}
                        </Text>
                      </View>
                    </View>

                    {/* Lucro */}
                    <View
                      className={cn(
                        "rounded-lg p-4 border",
                        result.profitPercent >= 0
                          ? "bg-success/10 border-success"
                          : "bg-error/10 border-error"
                      )}
                    >
                      <Text className="text-xs text-muted mb-2">Lucro/Prejuízo</Text>
                      <View className="flex-row items-baseline gap-2">
                        <Text
                          className={cn(
                            "text-3xl font-bold",
                            result.profitPercent >= 0 ? "text-success" : "text-error"
                          )}
                        >
                          {result.profitPercent >= 0 ? "+" : ""}{result.profitPercent.toFixed(2)}%
                        </Text>
                        <Text className="text-sm text-muted">
                          (${result.totalProfit.toFixed(2)})
                        </Text>
                      </View>
                    </View>

                    {/* Métricas */}
                    <View className="flex-row gap-3">
                      <View className="flex-1 bg-background rounded-lg p-4 border border-border">
                        <Text className="text-xs text-muted mb-1">Taxa de Acerto</Text>
                        <Text className="text-xl font-bold text-foreground">
                          {result.winRate.toFixed(1)}%
                        </Text>
                      </View>
                      <View className="flex-1 bg-background rounded-lg p-4 border border-border">
                        <Text className="text-xs text-muted mb-1">Drawdown Máximo</Text>
                        <Text className="text-xl font-bold text-error">
                          {result.maxDrawdown.toFixed(2)}%
                        </Text>
                      </View>
                    </View>

                    {/* Aviso */}
                    <View className="bg-warning/10 rounded-lg p-3 border border-warning">
                      <Text className="text-xs text-warning font-semibold mb-1">⚠️ Importante</Text>
                      <Text className="text-xs text-muted leading-relaxed">
                        Resultados históricos não garantem desempenho futuro. Use como referência apenas.
                      </Text>
                    </View>

                    {/* Botões de Ação */}
                    <View className="gap-3">
                      {/* Salvar como Favorito */}
                      <TouchableOpacity
                        onPress={() => setShowSaveModal(true)}
                        className="bg-primary/20 border border-primary rounded-lg py-3 items-center"
                      >
                        <Text className="text-primary font-semibold">⭐ Salvar como Favorito</Text>
                      </TouchableOpacity>

                      {/* Exportação */}
                      <Text className="text-xs font-semibold text-muted uppercase">Exportar Relatório</Text>
                      <View className="flex-row gap-3">
                        <TouchableOpacity
                          onPress={handleExportCSV}
                          disabled={isExporting}
                          activeOpacity={0.8}
                          className={cn(
                            "flex-1 bg-primary/20 border border-primary rounded-lg py-3 items-center",
                            isExporting && "opacity-50"
                          )}
                        >
                          {isExporting ? (
                            <ActivityIndicator color="#0a7ea4" />
                          ) : (
                            <Text className="text-primary font-semibold">📊 CSV</Text>
                          )}
                        </TouchableOpacity>
                        <TouchableOpacity
                          onPress={handleExportPDF}
                          disabled={isExporting}
                          activeOpacity={0.8}
                          className={cn(
                            "flex-1 bg-primary rounded-lg py-3 items-center",
                            isExporting && "opacity-50"
                          )}
                        >
                          {isExporting ? (
                            <ActivityIndicator color="white" />
                          ) : (
                            <Text className="text-white font-semibold">📄 PDF</Text>
                          )}
                        </TouchableOpacity>
                      </View>
                    </View>
                  </View>
                </View>
              )}

              {/* Sem Resultados */}
              {!result && !isRunning && (
                <View className="bg-muted/10 rounded-2xl p-8 items-center justify-center border border-border">
                  <Text className="text-5xl mb-4">📊</Text>
                  <Text className="text-lg font-semibold text-foreground mb-2">
                    Nenhuma simulação executada
                  </Text>
                  <Text className="text-sm text-muted text-center">
                    Configure os parâmetros e clique em "Executar Simulação" para começar
                  </Text>
                </View>
              )}
            </>
          )}

          {/* Aba de Favoritos */}
          {showFavorites && (
            <View className="bg-surface rounded-2xl p-6 border border-border">
              <Text className="text-lg font-semibold text-foreground mb-4">Favoritos Salvos</Text>
              <FavoritesList
                favorites={favorites}
                onSelect={handleLoadFavorite}
                onDelete={handleDeleteFavorite}
                onDuplicate={handleDuplicateFavorite}
              />
            </View>
          )}
        </View>
      </ScrollView>

      {/* Modal de Salvar Favorito */}
      <SaveFavoriteModal
        visible={showSaveModal}
        onClose={() => setShowSaveModal(false)}
        onSave={handleSaveFavorite}
      />
    </ScreenContainer>
  );
}
