/**
 * Componente IndicatorBadge - Exibe indicador técnico com código de cores
 */

import { View, Text } from "react-native";
import { formatPrice } from "@/lib/indicators";
import { cn } from "@/lib/utils";

interface IndicatorBadgeProps {
  label: string;
  value: number;
  type: "ema" | "rsi" | "volume";
  threshold?: number;
  className?: string;
}

export function IndicatorBadge({ label, value, type, threshold, className }: IndicatorBadgeProps) {
  const getColorClass = () => {
    if (type === "rsi") {
      if (value > 70) return "text-error";
      if (value < 30) return "text-success";
      return "text-warning";
    }
    return "text-primary";
  };

  const getBgClass = () => {
    if (type === "rsi") {
      if (value > 70) return "bg-error/10";
      if (value < 30) return "bg-success/10";
      return "bg-warning/10";
    }
    return "bg-primary/10";
  };

  const formatValue = () => {
    if (type === "rsi") {
      return value.toFixed(1);
    } else if (type === "volume") {
      return (value / 1000000).toFixed(2) + "M";
    } else {
      return formatPrice(value);
    }
  };

  return (
    <View className={cn("rounded-xl p-4 border border-border", getBgClass(), className)}>
      <Text className="text-xs text-muted mb-1">{label}</Text>
      <Text className={cn("text-2xl font-bold", getColorClass())}>
        {formatValue()}
      </Text>
      {threshold && type === "rsi" && (
        <Text className="text-xs text-muted mt-1">
          Limiar: {threshold}
        </Text>
      )}
    </View>
  );
}
