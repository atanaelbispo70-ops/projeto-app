/**
 * Componente PriceDisplay - Exibe preço em tempo real com formatação
 */

import { View, Text } from "react-native";
import { formatPrice, formatPercent, calculateChangePercent } from "@/lib/indicators";
import { cn } from "@/lib/utils";

interface PriceDisplayProps {
  symbol: string;
  price: number;
  previousPrice?: number;
  className?: string;
}

export function PriceDisplay({ symbol, price, previousPrice, className }: PriceDisplayProps) {
  const changePercent = previousPrice ? calculateChangePercent(previousPrice, price) : 0;
  const isPositive = changePercent >= 0;

  return (
    <View className={cn("bg-surface rounded-2xl p-6 border border-border", className)}>
      {/* Símbolo */}
      <Text className="text-sm text-muted mb-2">{symbol}</Text>

      {/* Preço */}
      <View className="flex-row items-baseline gap-2 mb-2">
        <Text className="text-4xl font-bold text-foreground">
          ${formatPrice(price)}
        </Text>
        <Text className="text-lg text-muted">USDT</Text>
      </View>

      {/* Variação */}
      {previousPrice && (
        <View className="flex-row items-center gap-2">
          <Text className={cn("text-base font-semibold", isPositive ? "text-success" : "text-error")}>
            {isPositive ? "↑" : "↓"} {formatPercent(Math.abs(changePercent))}
          </Text>
          <Text className="text-sm text-muted">nas últimas 24h</Text>
        </View>
      )}
    </View>
  );
}
