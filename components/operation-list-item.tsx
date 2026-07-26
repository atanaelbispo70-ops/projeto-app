/**
 * Componente OperationListItem - Item de lista para histórico de operações
 */

import { View, Text } from "react-native";
import type { Operation } from "@/types/bot";
import { formatPrice, formatPercent } from "@/lib/indicators";
import { cn } from "@/lib/utils";

interface OperationListItemProps {
  operation: Operation;
}

export function OperationListItem({ operation }: OperationListItemProps) {
  const isSell = operation.type === "sell_top";

  const getOperationConfig = () => {
    if (isSell) {
      return {
        bgColor: "bg-error/10",
        borderColor: "border-error",
        iconBg: "bg-error",
        icon: "↓",
        label: "Venda no Topo",
        textColor: "text-error",
      };
    } else {
      return {
        bgColor: "bg-success/10",
        borderColor: "border-success",
        iconBg: "bg-success",
        icon: "↑",
        label: "Recompra no Fundo",
        textColor: "text-success",
      };
    }
  };

  const config = getOperationConfig();

  const formatDate = (timestamp: number) => {
    const date = new Date(timestamp);
    return date.toLocaleDateString("pt-BR", {
      day: "2-digit",
      month: "short",
      year: "numeric",
    });
  };

  const formatTime = (timestamp: number) => {
    const date = new Date(timestamp);
    return date.toLocaleTimeString("pt-BR", {
      hour: "2-digit",
      minute: "2-digit",
    });
  };

  return (
    <View
      className={cn(
        "rounded-xl p-4 border mb-3",
        config.bgColor,
        config.borderColor
      )}
    >
      {/* Cabeçalho */}
      <View className="flex-row items-center justify-between mb-3">
        <View className="flex-row items-center gap-3">
          <View className={cn("w-10 h-10 rounded-full items-center justify-center", config.iconBg)}>
            <Text className="text-white text-xl font-bold">{config.icon}</Text>
          </View>
          <View>
            <Text className={cn("text-base font-bold", config.textColor)}>
              {config.label}
            </Text>
            <Text className="text-xs text-muted">
              {formatDate(operation.timestamp)} às {formatTime(operation.timestamp)}
            </Text>
          </View>
        </View>
      </View>

      {/* Detalhes */}
      <View className="gap-2">
        <View className="flex-row justify-between">
          <Text className="text-sm text-muted">Preço:</Text>
          <Text className="text-sm font-semibold text-foreground">
            ${formatPrice(operation.price)}
          </Text>
        </View>

        <View className="flex-row justify-between">
          <Text className="text-sm text-muted">RSI:</Text>
          <Text className="text-sm font-semibold text-foreground">
            {operation.rsi.toFixed(1)}
          </Text>
        </View>

        <View className="flex-row justify-between">
          <Text className="text-sm text-muted">EMA99:</Text>
          <Text className="text-sm font-semibold text-foreground">
            ${formatPrice(operation.ema99)}
          </Text>
        </View>

        {operation.changePercent !== undefined && (
          <View className="flex-row justify-between">
            <Text className="text-sm text-muted">Variação:</Text>
            <Text className={cn("text-sm font-semibold", config.textColor)}>
              {formatPercent(operation.changePercent)}
            </Text>
          </View>
        )}
      </View>
    </View>
  );
}
