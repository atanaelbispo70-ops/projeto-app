/**
 * Componente ComparisonTable - Tabela comparativa de simulações
 */

import { View, Text, FlatList, TouchableOpacity, ScrollView } from "react-native";
import type { SimulationComparison } from "@/types/performance";
import { cn } from "@/lib/utils";

interface ComparisonTableProps {
  comparisons: SimulationComparison[];
  bestPerformerId?: string;
  onDelete?: (id: string) => void;
  className?: string;
}

export function ComparisonTable({
  comparisons,
  bestPerformerId,
  onDelete,
  className,
}: ComparisonTableProps) {
  if (comparisons.length === 0) {
    return (
      <View className={cn("bg-surface rounded-lg p-4 border border-border items-center justify-center py-8", className)}>
        <Text className="text-sm text-muted">Nenhuma simulação para comparar</Text>
      </View>
    );
  }

  const renderRow = ({ item, index }: { item: SimulationComparison; index: number }) => {
    const isBest = item.id === bestPerformerId;

    return (
      <View
        className={cn(
          "border-b border-border py-3 px-4 flex-row justify-between items-center",
          isBest && "bg-success/10"
        )}
      >
        <View className="flex-1">
          <View className="flex-row items-center gap-2 mb-1">
            <Text className="font-semibold text-foreground flex-1">{item.favoriteName}</Text>
            {isBest && (
              <View className="bg-success rounded-full px-2 py-1">
                <Text className="text-xs text-white font-bold">🏆 Melhor</Text>
              </View>
            )}
          </View>
          <View className="flex-row gap-3 flex-wrap">
            <Text className="text-xs text-muted">{item.days}d</Text>
            <Text className="text-xs text-muted">{item.totalOperations} ops</Text>
            <Text className="text-xs text-muted">{item.winRate.toFixed(1)}% WR</Text>
          </View>
        </View>

        <View className="items-end gap-1">
          <Text
            className={cn(
              "font-bold text-sm",
              item.profitPercent >= 0 ? "text-success" : "text-error"
            )}
          >
            {item.profitPercent >= 0 ? "+" : ""}{item.profitPercent.toFixed(2)}%
          </Text>
          <Text className="text-xs text-muted">${item.profitUSDT.toFixed(2)}</Text>
        </View>

        {onDelete && (
          <TouchableOpacity onPress={() => onDelete(item.id)} className="ml-2 p-2">
            <Text className="text-lg">🗑️</Text>
          </TouchableOpacity>
        )}
      </View>
    );
  };

  return (
    <View className={cn("bg-surface rounded-lg border border-border overflow-hidden", className)}>
      {/* Header */}
      <View className="bg-primary/10 border-b border-border px-4 py-3 flex-row justify-between">
        <Text className="font-bold text-foreground flex-1">Configuração</Text>
        <Text className="font-bold text-foreground text-right">Lucro</Text>
      </View>

      {/* Linhas */}
      <FlatList
        data={comparisons}
        renderItem={renderRow}
        keyExtractor={(item) => item.id}
        scrollEnabled={false}
      />

      {/* Resumo */}
      {comparisons.length > 1 && (
        <View className="bg-background border-t border-border px-4 py-3">
          <View className="flex-row justify-between mb-2">
            <Text className="text-xs text-muted">Lucro Médio</Text>
            <Text className="text-sm font-bold text-foreground">
              {(comparisons.reduce((sum, c) => sum + c.profitPercent, 0) / comparisons.length).toFixed(2)}%
            </Text>
          </View>
          <View className="flex-row justify-between">
            <Text className="text-xs text-muted">Taxa de Acerto Média</Text>
            <Text className="text-sm font-bold text-foreground">
              {(comparisons.reduce((sum, c) => sum + c.winRate, 0) / comparisons.length).toFixed(1)}%
            </Text>
          </View>
        </View>
      )}
    </View>
  );
}
