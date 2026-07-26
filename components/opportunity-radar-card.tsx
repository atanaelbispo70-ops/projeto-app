/**
 * Componente OpportunityRadarCard - Visualização do Radar de Oportunidade
 */

import { View, Text, FlatList, TouchableOpacity, ScrollView } from "react-native";
import type { OpportunitySignal, RadarState } from "@/types/opportunity-radar";
import { cn } from "@/lib/utils";

interface OpportunityRadarCardProps {
  radarState: RadarState | null;
  onOpportunityPress?: (signal: OpportunitySignal) => void;
  className?: string;
}

export function OpportunityRadarCard({
  radarState,
  onOpportunityPress,
  className,
}: OpportunityRadarCardProps) {
  if (!radarState || radarState.opportunities.length === 0) {
    return (
      <View className={cn("bg-surface rounded-lg p-4 border border-border items-center justify-center py-8", className)}>
        <Text className="text-5xl mb-4">🎯</Text>
        <Text className="text-sm text-muted">Nenhuma oportunidade detectada</Text>
      </View>
    );
  }

  const getSignalIcon = (type: OpportunitySignal["type"]): string => {
    const icons: Record<OpportunitySignal["type"], string> = {
      whale_accumulation: "🐋",
      breakout_buy: "📈",
      breakout_sell: "📉",
      volume_surge: "💥",
      pressure_reversal: "🔄",
    };
    return icons[type];
  };

  const getSignalColor = (confidence: number): string => {
    if (confidence >= 85) return "text-success";
    if (confidence >= 70) return "text-warning";
    return "text-error";
  };

  const getConfidenceBackground = (confidence: number): string => {
    if (confidence >= 85) return "bg-success/20";
    if (confidence >= 70) return "bg-warning/20";
    return "bg-error/20";
  };

  const renderSignal = ({ item }: { item: OpportunitySignal }) => (
    <TouchableOpacity
      onPress={() => onOpportunityPress?.(item)}
      className="bg-background rounded-lg p-4 border border-border mb-3 active:opacity-70"
    >
      <View className="flex-row items-start justify-between mb-2">
        <View className="flex-row items-center gap-2 flex-1">
          <Text className="text-2xl">{getSignalIcon(item.type)}</Text>
          <View className="flex-1">
            <Text className="font-semibold text-foreground text-sm">
              {item.type === "whale_accumulation" && "Acumulação de Baleias"}
              {item.type === "breakout_buy" && "Rompimento de Compra"}
              {item.type === "breakout_sell" && "Rompimento de Venda"}
              {item.type === "volume_surge" && "Surto de Volume"}
              {item.type === "pressure_reversal" && "Reversão de Pressão"}
            </Text>
            <Text className="text-xs text-muted mt-1">{item.description}</Text>
          </View>
        </View>

        {/* Confiança */}
        <View className={cn("rounded-lg px-3 py-1", getConfidenceBackground(item.confidence))}>
          <Text className={cn("text-xs font-bold", getSignalColor(item.confidence))}>
            {item.confidence.toFixed(0)}%
          </Text>
        </View>
      </View>

      {/* Scores dos componentes */}
      <View className="grid grid-cols-4 gap-2 mb-3">
        <View className="bg-surface rounded p-2 items-center">
          <Text className="text-xs text-muted mb-1">Vol</Text>
          <Text className="text-sm font-bold text-foreground">
            {item.components.volumeScore.toFixed(0)}
          </Text>
        </View>
        <View className="bg-surface rounded p-2 items-center">
          <Text className="text-xs text-muted mb-1">Preço</Text>
          <Text className="text-sm font-bold text-foreground">
            {item.components.priceScore.toFixed(0)}
          </Text>
        </View>
        <View className="bg-surface rounded p-2 items-center">
          <Text className="text-xs text-muted mb-1">Baleia</Text>
          <Text className="text-sm font-bold text-foreground">
            {item.components.whaleScore.toFixed(0)}
          </Text>
        </View>
        <View className="bg-surface rounded p-2 items-center">
          <Text className="text-xs text-muted mb-1">Agr</Text>
          <Text className="text-sm font-bold text-foreground">
            {item.components.aggressionScore.toFixed(0)}
          </Text>
        </View>
      </View>

      {/* Alvo e Stop Loss */}
      {item.targetPrice && item.stopLoss && (
        <View className="flex-row gap-2">
          <View className="flex-1 bg-success/10 rounded p-2 border border-success/20">
            <Text className="text-xs text-muted mb-1">Alvo</Text>
            <Text className="text-sm font-bold text-success">
              ${item.targetPrice.toFixed(2)}
            </Text>
          </View>
          <View className="flex-1 bg-error/10 rounded p-2 border border-error/20">
            <Text className="text-xs text-muted mb-1">Stop</Text>
            <Text className="text-sm font-bold text-error">
              ${item.stopLoss.toFixed(2)}
            </Text>
          </View>
          <View className="flex-1 bg-primary/10 rounded p-2 border border-primary/20">
            <Text className="text-xs text-muted mb-1">R:R</Text>
            <Text className="text-sm font-bold text-primary">
              1:{item.riskReward.toFixed(1)}
            </Text>
          </View>
        </View>
      )}
    </TouchableOpacity>
  );

  return (
    <View className={className}>
      {/* Resumo */}
      <View className="mb-4">
        <Text className="text-lg font-semibold text-foreground mb-3">🎯 Radar de Oportunidade</Text>

        <View className="grid grid-cols-2 gap-2 mb-4">
          <View className="bg-primary/10 rounded-lg p-3 border border-primary/20">
            <Text className="text-xs text-muted mb-1">Oportunidades</Text>
            <Text className="text-2xl font-bold text-primary">
              {radarState.opportunities.length}
            </Text>
          </View>
          <View className="bg-warning/10 rounded-lg p-3 border border-warning/20">
            <Text className="text-xs text-muted mb-1">Baleias Detectadas</Text>
            <Text className="text-2xl font-bold text-warning">
              {radarState.whalePositions.length}
            </Text>
          </View>
        </View>

        {/* Agressão de Mercado */}
        {radarState.marketAggression && (
          <View className="bg-surface rounded-lg p-3 border border-border mb-4">
            <Text className="text-xs text-muted mb-2">Agressão do Mercado</Text>
            <View className="flex-row items-center gap-2">
              <View className="flex-1 bg-background rounded-full h-2 overflow-hidden">
                <View
                  className={cn(
                    "h-full",
                    radarState.marketAggression.netPressure > 0 ? "bg-success" : "bg-error"
                  )}
                  style={{
                    width: `${Math.abs(radarState.marketAggression.netPressure)}%`,
                  }}
                />
              </View>
              <Text className="text-sm font-bold text-foreground w-16 text-right">
                {radarState.marketAggression.aggressionLevel}
              </Text>
            </View>
          </View>
        )}
      </View>

      {/* Lista de Oportunidades */}
      <FlatList
        data={radarState.opportunities}
        renderItem={renderSignal}
        keyExtractor={(item) => item.id}
        scrollEnabled={false}
      />
    </View>
  );
}
