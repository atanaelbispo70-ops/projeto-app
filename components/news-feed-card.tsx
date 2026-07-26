/**
 * Componente NewsFeedCard - Exibe feed de notícias com sentimento
 */

import {
  View,
  Text,
  FlatList,
  TouchableOpacity,
  Image,
  Linking,
  ActivityIndicator,
} from "react-native";
import type { NewsArticle, NewsFeed } from "@/types/news";
import { cn } from "@/lib/utils";

interface NewsFeedCardProps {
  feed: NewsFeed | null;
  isLoading?: boolean;
  onRefresh?: () => void;
  className?: string;
}

export function NewsFeedCard({ feed, isLoading = false, onRefresh, className }: NewsFeedCardProps) {
  const getSentimentColor = (sentiment: string): string => {
    switch (sentiment) {
      case "bullish":
        return "text-success";
      case "bearish":
        return "text-error";
      default:
        return "text-muted";
    }
  };

  const getSentimentBackground = (sentiment: string): string => {
    switch (sentiment) {
      case "bullish":
        return "bg-success/20 border-success/30";
      case "bearish":
        return "bg-error/20 border-error/30";
      default:
        return "bg-surface border-border";
    }
  };

  const getSentimentIcon = (sentiment: string): string => {
    switch (sentiment) {
      case "bullish":
        return "📈";
      case "bearish":
        return "📉";
      default:
        return "📰";
    }
  };

  const getCategoryIcon = (category: string): string => {
    const icons: Record<string, string> = {
      price: "💰",
      regulation: "⚖️",
      technology: "🔧",
      adoption: "🚀",
      security: "🔒",
      market: "📊",
      other: "📰",
    };
    return icons[category] || "📰";
  };

  const formatTime = (timestamp: number): string => {
    const now = Date.now();
    const diff = now - timestamp;

    const minutes = Math.floor(diff / 60000);
    const hours = Math.floor(diff / 3600000);
    const days = Math.floor(diff / 86400000);

    if (minutes < 60) return `${minutes}m atrás`;
    if (hours < 24) return `${hours}h atrás`;
    if (days < 7) return `${days}d atrás`;

    return new Date(timestamp).toLocaleDateString("pt-BR");
  };

  const renderNewsItem = ({ item }: { item: NewsArticle }) => (
    <TouchableOpacity
      onPress={() => Linking.openURL(item.url)}
      className="bg-background rounded-lg p-4 border border-border mb-3 active:opacity-70"
    >
      <View className="flex-row gap-3">
        {/* Imagem */}
        {item.imageUrl && (
          <Image
            source={{ uri: item.imageUrl }}
            className="w-16 h-16 rounded-lg bg-surface"
          />
        )}

        {/* Conteúdo */}
        <View className="flex-1">
          {/* Header */}
          <View className="flex-row items-start justify-between mb-2">
            <View className="flex-1 pr-2">
              <Text className="text-sm font-semibold text-foreground leading-tight">
                {item.title}
              </Text>
            </View>
            <Text className="text-lg">{getSentimentIcon(item.sentiment)}</Text>
          </View>

          {/* Descrição */}
          <Text
            className="text-xs text-muted mb-2 leading-relaxed"
            numberOfLines={2}
          >
            {item.description}
          </Text>

          {/* Footer */}
          <View className="flex-row items-center justify-between">
            <View className="flex-row items-center gap-2">
              <Text className="text-xs text-muted">{getCategoryIcon(item.category)}</Text>
              <Text className="text-xs text-muted">{item.source}</Text>
              <Text className="text-xs text-muted">•</Text>
              <Text className="text-xs text-muted">{formatTime(item.publishedAt)}</Text>
            </View>

            {/* Sentimento Badge */}
            <View
              className={cn(
                "rounded-full px-2 py-1 border",
                getSentimentBackground(item.sentiment)
              )}
            >
              <Text
                className={cn(
                  "text-xs font-bold",
                  getSentimentColor(item.sentiment)
                )}
              >
                {item.sentimentScore > 0 ? "+" : ""}{(item.sentimentScore * 100).toFixed(0)}%
              </Text>
            </View>
          </View>
        </View>
      </View>
    </TouchableOpacity>
  );

  if (!feed) {
    return (
      <View className={cn("bg-surface rounded-lg p-4 border border-border items-center justify-center py-8", className)}>
        <Text className="text-5xl mb-4">📰</Text>
        <Text className="text-sm text-muted">Carregando notícias...</Text>
      </View>
    );
  }

  return (
    <View className={className}>
      {/* Título e Controles */}
      <View className="flex-row items-center justify-between mb-4">
        <View>
          <Text className="text-lg font-semibold text-foreground">📰 Feed de Notícias</Text>
          <Text className="text-xs text-muted mt-1">
            {feed.totalCount} notícias • Atualizado há {formatTime(feed.lastUpdate)}
          </Text>
        </View>

        <TouchableOpacity
          onPress={onRefresh}
          disabled={isLoading}
          className={cn("p-2", isLoading && "opacity-50")}
        >
          {isLoading ? (
            <ActivityIndicator color="#0a7ea4" />
          ) : (
            <Text className="text-xl">🔄</Text>
          )}
        </TouchableOpacity>
      </View>

      {/* Resumo de Sentimento */}
      <View className="grid grid-cols-3 gap-2 mb-4">
        <View className="bg-success/10 rounded-lg p-3 border border-success/20 items-center">
          <Text className="text-xs text-muted mb-1">Bullish</Text>
          <Text className="text-lg font-bold text-success">{feed.bullishCount}</Text>
        </View>
        <View className="bg-error/10 rounded-lg p-3 border border-error/20 items-center">
          <Text className="text-xs text-muted mb-1">Bearish</Text>
          <Text className="text-lg font-bold text-error">{feed.bearishCount}</Text>
        </View>
        <View className="bg-primary/10 rounded-lg p-3 border border-primary/20 items-center">
          <Text className="text-xs text-muted mb-1">Neutro</Text>
          <Text className="text-lg font-bold text-primary">{feed.neutralCount}</Text>
        </View>
      </View>

      {/* Barra de Sentimento Geral */}
      <View className="bg-surface rounded-lg p-3 border border-border mb-4">
        <View className="flex-row items-center justify-between mb-2">
          <Text className="text-xs text-muted font-semibold">Sentimento Geral</Text>
          <Text
            className={cn(
              "text-sm font-bold",
              feed.averageSentiment > 0.1
                ? "text-success"
                : feed.averageSentiment < -0.1
                  ? "text-error"
                  : "text-muted"
            )}
          >
            {feed.averageSentiment > 0 ? "+" : ""}{(feed.averageSentiment * 100).toFixed(1)}%
          </Text>
        </View>

        <View className="bg-background rounded-full h-2 overflow-hidden">
          <View
            className={cn(
              "h-full",
              feed.averageSentiment > 0 ? "bg-success" : "bg-error"
            )}
            style={{
              width: `${Math.abs(feed.averageSentiment) * 100}%`,
            }}
          />
        </View>
      </View>

      {/* Lista de Notícias */}
      {feed.articles.length > 0 ? (
        <FlatList
          data={feed.articles}
          renderItem={renderNewsItem}
          keyExtractor={(item) => item.id}
          scrollEnabled={false}
        />
      ) : (
        <View className="items-center justify-center py-8">
          <Text className="text-4xl mb-2">📰</Text>
          <Text className="text-sm text-muted">Nenhuma notícia disponível</Text>
        </View>
      )}
    </View>
  );
}
