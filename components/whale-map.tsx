/**
 * Componente WhaleMap - Visualização de posições de baleias
 */

import { View, Text, FlatList } from "react-native";
import type { WhaleDetection } from "@/types/opportunity-radar";
import { cn } from "@/lib/utils";

interface WhaleMapProps {
  whales: WhaleDetection[];
  currentPrice?: number;
  className?: string;
}

export function WhaleMap({ whales, currentPrice, className }: WhaleMapProps) {
  if (whales.length === 0) {
    return (
      <View className={cn("bg-surface rounded-lg p-4 border border-border items-center justify-center py-8", className)}>
        <Text className="text-4xl mb-2">🐋</Text>
        <Text className="text-sm text-muted">Nenhuma baleia detectada</Text>
      </View>
    );
  }

  const maxConcentration = Math.max(...whales.map((w) => w.concentration));
  const minPrice = Math.min(...whales.map((w) => w.level));
  const maxPrice = Math.max(...whales.map((w) => w.level));
  const priceRange = maxPrice - minPrice || 1;

  const renderWhale = ({ item, index }: { item: WhaleDetection; index: number }) => {
    const isAbovePrice = currentPrice ? item.level > currentPrice : false;
    const isNearPrice = currentPrice ? Math.abs(item.level - currentPrice) < priceRange * 0.05 : false;

    const barWidth = (item.concentration / maxConcentration) * 100;
    const positionPercent = ((item.level - minPrice) / priceRange) * 100;

    return (
      <View key={item.level} className="mb-4">
        <View className="flex-row items-center justify-between mb-2">
          <View className="flex-1">
            <View className="flex-row items-center gap-2">
              <Text className="text-lg">🐋</Text>
              <View>
                <Text className="text-sm font-semibold text-foreground">
                  ${item.level.toFixed(2)}
                </Text>
                <Text className="text-xs text-muted">
                  {item.direction === "accumulation" ? "📥 Acumulando" : "📤 Distribuindo"}
                </Text>
              </View>
            </View>
          </View>

          <View className="items-end">
            <Text className={cn("text-sm font-bold", item.direction === "accumulation" ? "text-success" : "text-error")}>
              {item.concentration.toFixed(0)}%
            </Text>
            <Text className="text-xs text-muted">{item.strength.toFixed(0)} força</Text>
          </View>
        </View>

        {/* Barra de concentração */}
        <View className="bg-background rounded-full h-2 overflow-hidden border border-border">
          <View
            className={cn(
              "h-full rounded-full",
              item.direction === "accumulation" ? "bg-success" : "bg-error"
            )}
            style={{ width: `${barWidth}%` }}
          />
        </View>

        {/* Indicador de posição relativa ao preço */}
        {currentPrice && (
          <View className="mt-2 flex-row items-center gap-1">
            <Text className="text-xs text-muted">
              {isNearPrice && "🎯 Próximo"}
              {isAbovePrice && !isNearPrice && "📈 Acima"}
              {!isAbovePrice && !isNearPrice && "📉 Abaixo"}
            </Text>
            <Text className="text-xs text-muted">
              ({Math.abs(item.level - currentPrice).toFixed(2)} de distância)
            </Text>
          </View>
        )}
      </View>
    );
  };

  const totalConcentration = whales.reduce((sum, w) => sum + w.concentration, 0);
  const accumulatingWhales = whales.filter((w) => w.direction === "accumulation").length;

  return (
    <View className={className}>
      {/* Título */}
      <Text className="text-lg font-semibold text-foreground mb-3">🐋 Mapa de Baleias</Text>

      {/* Resumo */}
      <View className="grid grid-cols-3 gap-2 mb-4">
        <View className="bg-surface rounded-lg p-3 border border-border items-center">
          <Text className="text-xs text-muted mb-1">Total</Text>
          <Text className="text-xl font-bold text-foreground">{whales.length}</Text>
        </View>
        <View className="bg-success/10 rounded-lg p-3 border border-success/20 items-center">
          <Text className="text-xs text-muted mb-1">Acumulando</Text>
          <Text className="text-xl font-bold text-success">{accumulatingWhales}</Text>
        </View>
        <View className="bg-primary/10 rounded-lg p-3 border border-primary/20 items-center">
          <Text className="text-xs text-muted mb-1">Concentração</Text>
          <Text className="text-xl font-bold text-primary">
            {(totalConcentration / whales.length).toFixed(0)}%
          </Text>
        </View>
      </View>

      {/* Legenda de preço */}
      {currentPrice && (
        <View className="bg-background rounded-lg p-3 border border-border mb-4 flex-row items-center justify-between">
          <Text className="text-xs text-muted">Preço Atual</Text>
          <Text className="text-sm font-bold text-foreground">${currentPrice.toFixed(2)}</Text>
        </View>
      )}

      {/* Lista de Baleias */}
      <FlatList
        data={whales}
        renderItem={renderWhale}
        keyExtractor={(item) => `whale-${item.level}`}
        scrollEnabled={false}
      />

      {/* Insights */}
      <View className="mt-4 bg-primary/10 rounded-lg p-3 border border-primary/20">
        <Text className="text-xs font-semibold text-primary mb-2">💡 Insights</Text>
        <Text className="text-xs text-muted leading-relaxed">
          {accumulatingWhales > whales.length / 2
            ? "🟢 Baleias estão principalmente acumulando - sinal bullish"
            : "🔴 Baleias estão principalmente distribuindo - sinal bearish"}
        </Text>
      </View>
    </View>
  );
}
