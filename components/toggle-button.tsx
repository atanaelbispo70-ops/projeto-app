/**
 * Componente ToggleButton - Botão de toggle para iniciar/pausar bot
 */

import { TouchableOpacity, Text, ActivityIndicator, Platform } from "react-native";
import * as Haptics from "expo-haptics";
import type { BotStatus } from "@/types/bot";
import { cn } from "@/lib/utils";

interface ToggleButtonProps {
  status: BotStatus;
  onPress: () => void;
  isLoading?: boolean;
  disabled?: boolean;
  className?: string;
}

export function ToggleButton({ status, onPress, isLoading, disabled, className }: ToggleButtonProps) {
  const isRunning = status === "running";
  const isError = status === "error";

  const handlePress = () => {
    if (Platform.OS !== "web") {
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    }
    onPress();
  };

  const getButtonConfig = () => {
    if (isError) {
      return {
        bgColor: "bg-error",
        label: "Erro - Verificar Config",
        icon: "⚠",
      };
    } else if (isRunning) {
      return {
        bgColor: "bg-warning",
        label: "Pausar Bot",
        icon: "⏸",
      };
    } else {
      return {
        bgColor: "bg-success",
        label: "Iniciar Bot",
        icon: "▶",
      };
    }
  };

  const config = getButtonConfig();

  return (
    <TouchableOpacity
      onPress={handlePress}
      disabled={disabled || isLoading}
      activeOpacity={0.8}
      className={cn(
        "rounded-2xl py-5 px-6 flex-row items-center justify-center gap-3",
        config.bgColor,
        (disabled || isLoading) && "opacity-50",
        className
      )}
    >
      {isLoading ? (
        <ActivityIndicator color="white" />
      ) : (
        <>
          <Text className="text-2xl">{config.icon}</Text>
          <Text className="text-lg font-bold text-white">{config.label}</Text>
        </>
      )}
    </TouchableOpacity>
  );
}
