/**
 * Componente PerformanceChart - Gráfico de lucro/prejuízo ao longo do tempo
 */

import { View, Text, Dimensions } from "react-native";
import { LineChart } from "react-native-chart-kit";
import { useColors } from "@/hooks/use-colors";
import type { PerformanceData } from "@/types/performance";

interface PerformanceChartProps {
  performanceData: PerformanceData;
  className?: string;
}

export function PerformanceChart({ performanceData, className }: PerformanceChartProps) {
  const colors = useColors();
  const screenWidth = Dimensions.get("window").width;
  const chartWidth = screenWidth - 32; // 16px padding em cada lado

  if (performanceData.points.length === 0) {
    return (
      <View className={`bg-surface rounded-lg p-4 border border-border items-center justify-center py-8 ${className || ""}`}>
        <Text className="text-sm text-muted">Sem dados de performance</Text>
      </View>
    );
  }

  // Preparar dados para o gráfico
  const chartData = {
    labels: performanceData.points.map((p) => p.time).slice(0, 10), // Limitar a 10 labels
    datasets: [
      {
        data: performanceData.points.map((p) => p.profitPercent),
        color: (opacity = 1) => `rgba(34, 197, 94, ${opacity})`, // Verde para lucro
        strokeWidth: 2,
      },
    ],
  };

  return (
    <View className={className}>
      {/* Título */}
      <View className="mb-4">
        <Text className="text-lg font-semibold text-foreground mb-2">Curva de Performance</Text>
        <View className="flex-row gap-4">
          <View>
            <Text className="text-xs text-muted">Lucro Máximo</Text>
            <Text className={`text-sm font-bold ${performanceData.highestProfit >= 0 ? "text-success" : "text-error"}`}>
              +{performanceData.highestProfit.toFixed(2)}%
            </Text>
          </View>
          <View>
            <Text className="text-xs text-muted">Lucro Mínimo</Text>
            <Text className={`text-sm font-bold ${performanceData.lowestProfit >= 0 ? "text-success" : "text-error"}`}>
              {performanceData.lowestProfit.toFixed(2)}%
            </Text>
          </View>
          <View>
            <Text className="text-xs text-muted">Média</Text>
            <Text className={`text-sm font-bold ${performanceData.averageProfit >= 0 ? "text-success" : "text-error"}`}>
              {performanceData.averageProfit >= 0 ? "+" : ""}{performanceData.averageProfit.toFixed(2)}%
            </Text>
          </View>
        </View>
      </View>

      {/* Gráfico */}
      <View className="bg-background rounded-lg p-4 border border-border overflow-hidden">
        <LineChart
          data={chartData}
          width={chartWidth - 32}
          height={220}
          chartConfig={{
            backgroundColor: colors.background,
            backgroundGradientFrom: colors.background,
            backgroundGradientTo: colors.background,
            decimalPlaces: 2,
            color: (opacity = 1) => `rgba(34, 197, 94, ${opacity})`,
            labelColor: (opacity = 1) => `rgba(107, 114, 128, ${opacity})`,
            style: {
              borderRadius: 8,
            },
            propsForDots: {
              r: "4",
              strokeWidth: "2",
              stroke: "#22C55E",
            },
            propsForBackgroundLines: {
              strokeDasharray: "0",
              stroke: `${colors.border}`,
              strokeWidth: 0.5,
            },
          }}
          bezier
          style={{
            borderRadius: 8,
          }}
        />
      </View>

      {/* Estatísticas */}
      <View className="mt-4 grid grid-cols-2 gap-3">
        <View className="bg-surface rounded-lg p-3 border border-border">
          <Text className="text-xs text-muted mb-1">Preço Inicial</Text>
          <Text className="text-sm font-bold text-foreground">
            ${performanceData.startPrice.toFixed(2)}
          </Text>
        </View>
        <View className="bg-surface rounded-lg p-3 border border-border">
          <Text className="text-xs text-muted mb-1">Preço Final</Text>
          <Text className="text-sm font-bold text-foreground">
            ${performanceData.endPrice.toFixed(2)}
          </Text>
        </View>
      </View>
    </View>
  );
}
