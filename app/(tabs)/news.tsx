/**
 * Tela de Notícias - Feed de notícias com análise de sentimento
 */

import {
  ScrollView,
  Text,
  View,
  TouchableOpacity,
  ActivityIndicator,
} from "react-native";
import { ScreenContainer } from "@/components/screen-container";
import { NewsFeedCard } from "@/components/news-feed-card";
import { useState, useEffect } from "react";
import { cn } from "@/lib/utils";
import { getNewsService } from "@/lib/news-service";
import type { NewsFilter } from "@/types/news";

export default function NewsScreen() {
  const [feed, setFeed] = useState(getNewsService().getFeed());
  const [isLoading, setIsLoading] = useState(false);
  const [selectedFilter, setSelectedFilter] = useState<NewsFilter["sentiment"]>(undefined);
  const [autoRefresh, setAutoRefresh] = useState(true);

  const newsService = getNewsService();

  useEffect(() => {
    // Iniciar auto-update
    newsService.startAutoUpdate(300000); // 5 minutos

    // Listener para atualizações
    const unsubscribe = newsService.addListener(() => {
      setFeed(newsService.getFeed());
    });

    return () => {
      unsubscribe();
      newsService.stopAutoUpdate();
    };
  }, []);

  const handleRefresh = async () => {
    setIsLoading(true);
    try {
      await newsService.updateFeed();
      setFeed(newsService.getFeed());
    } catch (error) {
      console.error("Erro ao atualizar notícias:", error);
    } finally {
      setIsLoading(false);
    }
  };

  const getFilteredFeed = () => {
    const filter: NewsFilter = {
      sentiment: selectedFilter,
      minRelevance: 40,
    };
    return newsService.getFilteredNews(filter);
  };

  const filteredArticles = getFilteredFeed();

  return (
    <ScreenContainer className="p-4">
      <ScrollView contentContainerStyle={{ flexGrow: 1, paddingBottom: 24 }}>
        <View className="gap-4">
          {/* Título */}
          <View className="mb-2">
            <Text className="text-3xl font-bold text-foreground">📰 Notícias</Text>
            <Text className="text-sm text-muted mt-1">Feed de notícias cripto em tempo real</Text>
          </View>

          {/* Controles */}
          <View className="flex-row gap-2 items-center">
            <TouchableOpacity
              onPress={handleRefresh}
              disabled={isLoading}
              className={cn(
                "flex-1 bg-primary rounded-lg py-2 items-center flex-row justify-center gap-2",
                isLoading && "opacity-50"
              )}
            >
              {isLoading ? (
                <>
                  <ActivityIndicator color="white" />
                  <Text className="text-white font-semibold">Atualizando...</Text>
                </>
              ) : (
                <>
                  <Text className="text-xl">🔄</Text>
                  <Text className="text-white font-semibold">Atualizar</Text>
                </>
              )}
            </TouchableOpacity>

            <TouchableOpacity
              onPress={() => setAutoRefresh(!autoRefresh)}
              className={cn(
                "px-4 py-2 rounded-lg border",
                autoRefresh
                  ? "bg-success/20 border-success"
                  : "bg-surface border-border"
              )}
            >
              <Text className={cn("font-semibold text-sm", autoRefresh ? "text-success" : "text-muted")}>
                {autoRefresh ? "🔄 Auto" : "⏸ Manual"}
              </Text>
            </TouchableOpacity>
          </View>

          {/* Filtros de Sentimento */}
          <View className="flex-row gap-2">
            <TouchableOpacity
              onPress={() => setSelectedFilter(undefined)}
              className={cn(
                "flex-1 py-2 rounded-lg items-center border",
                selectedFilter === undefined
                  ? "bg-primary border-primary"
                  : "bg-surface border-border"
              )}
            >
              <Text
                className={cn(
                  "font-semibold text-sm",
                  selectedFilter === undefined ? "text-white" : "text-foreground"
                )}
              >
                Todos
              </Text>
            </TouchableOpacity>

            <TouchableOpacity
              onPress={() => setSelectedFilter("bullish")}
              className={cn(
                "flex-1 py-2 rounded-lg items-center border",
                selectedFilter === "bullish"
                  ? "bg-success border-success"
                  : "bg-surface border-border"
              )}
            >
              <Text
                className={cn(
                  "font-semibold text-sm",
                  selectedFilter === "bullish" ? "text-white" : "text-foreground"
                )}
              >
                📈 Bullish
              </Text>
            </TouchableOpacity>

            <TouchableOpacity
              onPress={() => setSelectedFilter("bearish")}
              className={cn(
                "flex-1 py-2 rounded-lg items-center border",
                selectedFilter === "bearish"
                  ? "bg-error border-error"
                  : "bg-surface border-border"
              )}
            >
              <Text
                className={cn(
                  "font-semibold text-sm",
                  selectedFilter === "bearish" ? "text-white" : "text-foreground"
                )}
              >
                📉 Bearish
              </Text>
            </TouchableOpacity>

            <TouchableOpacity
              onPress={() => setSelectedFilter("neutral")}
              className={cn(
                "flex-1 py-2 rounded-lg items-center border",
                selectedFilter === "neutral"
                  ? "bg-muted border-muted"
                  : "bg-surface border-border"
              )}
            >
              <Text
                className={cn(
                  "font-semibold text-sm",
                  selectedFilter === "neutral" ? "text-white" : "text-foreground"
                )}
              >
                ➖ Neutro
              </Text>
            </TouchableOpacity>
          </View>

          {/* Feed de Notícias */}
          <NewsFeedCard
            feed={{
              ...feed,
              articles: filteredArticles,
              totalCount: filteredArticles.length,
            }}
            isLoading={isLoading}
            onRefresh={handleRefresh}
          />

          {/* Info */}
          {feed.articles.length > 0 && (
            <View className="bg-primary/10 rounded-lg p-3 border border-primary/20 mt-4">
              <Text className="text-xs font-semibold text-primary mb-1">💡 Dica</Text>
              <Text className="text-xs text-muted leading-relaxed">
                Clique em qualquer notícia para ler o artigo completo. O sentimento é analisado automaticamente.
              </Text>
            </View>
          )}
        </View>
      </ScrollView>
    </ScreenContainer>
  );
}
