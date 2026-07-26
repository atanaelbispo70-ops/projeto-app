/**
 * Componente MarketAnalysisCard - Exibe análise automática do mercado
 */

import { View, Text } from "react-native";
import type { MarketAnalysis } from "@/lib/market-analysis-service";
import { cn } from "@/lib/utils";

interface MarketAnalysisCardProps {
  analysis: MarketAnalysis;
  className?: string;
}

export function MarketAnalysisCard({ analysis, className }: MarketAnalysisCardProps) {
  const getSignalConfig = () => {
    switch (analysis.signal) {
      case "strong_buy":
        return { color: "text-success", bg: "bg-success/10", icon: "🟢" };
      case "buy":
        return { color: "text-success", bg: "bg-success/10", icon: "🟢" };
      case "strong_sell":
        return { color: "text-error", bg: "bg-error/10", icon: "🔴" };
      case "sell":
        return { color: "text-error", bg: "bg-error/10", icon: "🔴" };
      default:
        return { color: "text-warning", bg: "bg-warning/10", icon: "⚪" };
    }
  };

  const getTrendIcon = () => {
    switch (analysis.trend) {
      case "uptrend":
        return "📈";
      case "downtrend":
        return "📉";
      default:
        return "➡️";
    }
  };

  const signalConfig = getSignalConfig();

  return (
    <View className={cn("rounded-2xl border border-border p-6", signalConfig.bg, className)}>
      {/* Cabeçalho com Sinal */}
      <View className="flex-row items-center justify-between mb-4">
        <View className="flex-row items-center gap-2">
          <Text className="text-3xl">{signalConfig.icon}</Text>
          <View>
            <Text className={cn("text-lg font-bold capitalize", signalConfig.color)}>
              {analysis.signal.replace(/_/g, " ")}
            </Text>
            <Text className="text-xs text-muted">Confiança: {analysis.confidence}%</Text>
          </View>
        </View>
        <Text className="text-2xl">{getTrendIcon()}</Text>
      </View>

      {/* Recomendação */}
      <View className="bg-background rounded-lg p-3 mb-4 border border-border">
        <Text className="text-sm text-foreground leading-relaxed">
          {analysis.recommendation}
        </Text>
      </View>

      {/* Indicadores em Grid */}
      <View className="gap-3">
        <Text className="text-xs font-semibold text-muted uppercase">Indicadores</Text>

        {/* Linha 1: EMA e RSI */}
        <View className="flex-row gap-3">
          <View className="flex-1 bg-background rounded-lg p-3 border border-border">
            <Text className="text-xs text-muted mb-1">EMA 99</Text>
            <Text className="text-sm font-semibold text-foreground">
              ${analysis.indicators.ema99.toFixed(2)}
            </Text>
          </View>
          <View className="flex-1 bg-background rounded-lg p-3 border border-border">
            <Text className="text-xs text-muted mb-1">RSI 14</Text>
            <Text className={cn(
              "text-sm font-semibold",
              analysis.indicators.rsi > 70 ? "text-error" :
              analysis.indicators.rsi < 30 ? "text-success" :
              "text-warning"
            )}>
              {analysis.indicators.rsi.toFixed(1)}
            </Text>
          </View>
        </View>

        {/* Linha 2: MACD e Estocástico */}
        <View className="flex-row gap-3">
          <View className="flex-1 bg-background rounded-lg p-3 border border-border">
            <Text className="text-xs text-muted mb-1">MACD</Text>
            <Text className={cn(
              "text-sm font-semibold",
              analysis.indicators.macd.trend === "bullish" ? "text-success" : "text-error"
            )}>
              {analysis.indicators.macd.trend === "bullish" ? "📈" : "📉"} {analysis.indicators.macd.histogram.toFixed(4)}
            </Text>
          </View>
          <View className="flex-1 bg-background rounded-lg p-3 border border-border">
            <Text className="text-xs text-muted mb-1">Estocástico</Text>
            <Text className={cn(
              "text-sm font-semibold",
              analysis.indicators.stochastic.signal === "overbought" ? "text-error" :
              analysis.indicators.stochastic.signal === "oversold" ? "text-success" :
              "text-warning"
            )}>
              {analysis.indicators.stochastic.k.toFixed(1)}
            </Text>
          </View>
        </View>

        {/* Linha 3: Bandas de Bollinger */}
        <View className="bg-background rounded-lg p-3 border border-border">
          <Text className="text-xs text-muted mb-2">Bandas de Bollinger</Text>
          <View className="flex-row justify-between">
            <Text className="text-xs text-muted">
              Superior: ${analysis.indicators.bollinger.upper.toFixed(2)}
            </Text>
            <Text className={cn(
              "text-xs font-semibold",
              analysis.indicators.bollinger.position === "above" ? "text-error" :
              analysis.indicators.bollinger.position === "below" ? "text-success" :
              "text-warning"
            )}>
              {analysis.indicators.bollinger.position.toUpperCase()}
            </Text>
          </View>
          <View className="flex-row justify-between mt-1">
            <Text className="text-xs text-muted">
              Inferior: ${analysis.indicators.bollinger.lower.toFixed(2)}
            </Text>
          </View>
        </View>

        {/* Tendência e Momentum */}
        <View className="flex-row gap-3">
          <View className="flex-1 bg-background rounded-lg p-3 border border-border">
            <Text className="text-xs text-muted mb-1">Tendência</Text>
            <Text className="text-sm font-semibold text-foreground capitalize">
              {analysis.trend}
            </Text>
          </View>
          <View className="flex-1 bg-background rounded-lg p-3 border border-border">
            <Text className="text-xs text-muted mb-1">Momentum</Text>
            <Text className={cn(
              "text-sm font-semibold capitalize",
              analysis.momentum.includes("positive") ? "text-success" :
              analysis.momentum.includes("negative") ? "text-error" :
              "text-warning"
            )}>
              {analysis.momentum.replace(/_/g, " ")}
            </Text>
          </View>
        </View>
      </View>
    </View>
  );
}
