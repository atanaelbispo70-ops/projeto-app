/**
 * Componente StatusCard - Exibe o status atual do bot
 */

import { View, Text } from "react-native";
import type { BotStatus, StrategyState } from "@/types/bot";
import { cn } from "@/lib/utils";

interface StatusCardProps {
  status: BotStatus;
  strategyState: StrategyState;
  className?: string;
}

export function StatusCard({ status, strategyState, className }: StatusCardProps) {
  const getStatusConfig = () => {
    if (status === "running") {
      return {
        bgColor: "bg-success/10",
        borderColor: "border-success",
        textColor: "text-success",
        icon: "●",
        label: "Bot Ativo",
      };
    } else if (status === "error") {
      return {
        bgColor: "bg-error/10",
        borderColor: "border-error",
        textColor: "text-error",
        icon: "⚠",
        label: "Erro",
      };
    } else {
      return {
        bgColor: "bg-muted/10",
        borderColor: "border-muted",
        textColor: "text-muted",
        icon: "○",
        label: "Bot Pausado",
      };
    }
  };

  const getStrategyConfig = () => {
    if (strategyState === "sold") {
      return {
        bgColor: "bg-error/10",
        textColor: "text-error",
        label: "Vendido (aguardando fundo)",
      };
    } else {
      return {
        bgColor: "bg-success/10",
        textColor: "text-success",
        label: "Comprado (aguardando topo)",
      };
    }
  };

  const statusConfig = getStatusConfig();
  const strategyConfig = getStrategyConfig();

  return (
    <View
      className={cn(
        "rounded-2xl border-2 p-6",
        statusConfig.bgColor,
        statusConfig.borderColor,
        className
      )}
    >
      {/* Status do Bot */}
      <View className="flex-row items-center gap-3 mb-4">
        <Text className={cn("text-3xl", statusConfig.textColor)}>{statusConfig.icon}</Text>
        <View className="flex-1">
          <Text className={cn("text-lg font-bold", statusConfig.textColor)}>
            {statusConfig.label}
          </Text>
          <Text className="text-sm text-muted">Status do Sistema</Text>
        </View>
      </View>

      {/* Estado da Estratégia */}
      <View
        className={cn("rounded-lg p-3 border", strategyConfig.bgColor, "border-border")}
      >
        <Text className="text-xs text-muted mb-1">Estado da Estratégia</Text>
        <Text className={cn("text-base font-semibold", strategyConfig.textColor)}>
          {strategyConfig.label}
        </Text>
      </View>
    </View>
  );
}
