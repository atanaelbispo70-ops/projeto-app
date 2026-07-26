/**
 * Componente FavoritesList - Exibe lista de configurações favoritas
 */

import { View, Text, FlatList, TouchableOpacity, Alert } from "react-native";
import type { SimulationFavorite } from "@/types/favorites";
import { cn } from "@/lib/utils";

interface FavoritesListProps {
  favorites: SimulationFavorite[];
  onSelect: (favorite: SimulationFavorite) => void;
  onDelete: (id: string) => void;
  onDuplicate: (favorite: SimulationFavorite) => void;
  className?: string;
}

export function FavoritesList({
  favorites,
  onSelect,
  onDelete,
  onDuplicate,
  className,
}: FavoritesListProps) {
  const handleDelete = (favorite: SimulationFavorite) => {
    Alert.alert(
      "Deletar Favorito",
      `Tem certeza que deseja deletar "${favorite.name}"?`,
      [
        { text: "Cancelar", style: "cancel" },
        {
          text: "Deletar",
          style: "destructive",
          onPress: () => onDelete(favorite.id),
        },
      ]
    );
  };

  const renderFavorite = ({ item }: { item: SimulationFavorite }) => {
    const daysText = item.days === 1 ? "1 dia" : `${item.days} dias`;
    const usageText = item.usageCount === 0 ? "Nunca usado" : `${item.usageCount}x usado`;

    return (
      <View className="bg-surface rounded-lg border border-border p-4 mb-3">
        <View className="flex-row justify-between items-start mb-2">
          <View className="flex-1">
            <Text className="text-base font-semibold text-foreground">{item.name}</Text>
            {item.description && (
              <Text className="text-xs text-muted mt-1">{item.description}</Text>
            )}
          </View>
          <View className="flex-row gap-2">
            <TouchableOpacity
              onPress={() => onDuplicate(item)}
              className="bg-primary/20 rounded-lg px-3 py-2"
            >
              <Text className="text-xs text-primary font-semibold">📋</Text>
            </TouchableOpacity>
            <TouchableOpacity
              onPress={() => handleDelete(item)}
              className="bg-error/20 rounded-lg px-3 py-2"
            >
              <Text className="text-xs text-error font-semibold">🗑️</Text>
            </TouchableOpacity>
          </View>
        </View>

        {/* Configurações */}
        <View className="bg-background rounded-lg p-3 mb-3 border border-border">
          <View className="flex-row justify-between mb-2">
            <Text className="text-xs text-muted">Período: {daysText}</Text>
            <Text className="text-xs text-muted">Par: {item.symbol}</Text>
          </View>
          <View className="flex-row justify-between">
            <Text className="text-xs text-muted">RSI: {item.rsiThreshold}</Text>
            <Text className="text-xs text-muted">EMA: {(item.emaMultiplier * 100).toFixed(0)}%</Text>
            <Text className="text-xs text-muted">Queda: {item.dropPercentage}%</Text>
          </View>
        </View>

        {/* Uso e Data */}
        <View className="flex-row justify-between items-center">
          <Text className="text-xs text-muted">{usageText}</Text>
          <TouchableOpacity
            onPress={() => onSelect(item)}
            className="bg-primary rounded-lg px-4 py-2"
          >
            <Text className="text-xs text-white font-semibold">Usar</Text>
          </TouchableOpacity>
        </View>
      </View>
    );
  };

  if (favorites.length === 0) {
    return (
      <View className={cn("items-center justify-center py-8", className)}>
        <Text className="text-4xl mb-2">⭐</Text>
        <Text className="text-base font-semibold text-foreground">Nenhum favorito salvo</Text>
        <Text className="text-sm text-muted text-center mt-2">
          Configure uma simulação e clique em "Salvar como Favorito" para começar
        </Text>
      </View>
    );
  }

  return (
    <FlatList
      data={favorites}
      renderItem={renderFavorite}
      keyExtractor={(item) => item.id}
      scrollEnabled={false}
      className={className}
    />
  );
}
