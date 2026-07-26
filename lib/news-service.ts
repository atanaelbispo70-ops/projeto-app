/**
 * Serviço de Notícias - Busca e gerencia notícias em tempo real
 */

import AsyncStorage from "@react-native-async-storage/async-storage";
import { SentimentAnalyzer } from "./sentiment-analyzer";
import type { NewsArticle, NewsFeed, NewsFilter, NewsCorrelation } from "@/types/news";

const NEWS_STORAGE_KEY = "@news/feed";
const CACHE_DURATION = 5 * 60 * 1000; // 5 minutos

export class NewsService {
  private static instance: NewsService | null = null;
  private feed: NewsFeed = {
    articles: [],
    lastUpdate: 0,
    totalCount: 0,
    bullishCount: 0,
    bearishCount: 0,
    neutralCount: 0,
    averageSentiment: 0,
  };

  private listeners: Set<() => void> = new Set();
  private updateInterval: ReturnType<typeof setInterval> | null = null;

  private constructor() {
    this.loadFeed();
  }

  static getInstance(): NewsService {
    if (!NewsService.instance) {
      NewsService.instance = new NewsService();
    }
    return NewsService.instance;
  }

  /**
   * Carrega feed do armazenamento
   */
  private async loadFeed(): Promise<void> {
    try {
      const data = await AsyncStorage.getItem(NEWS_STORAGE_KEY);
      if (data) {
        this.feed = JSON.parse(data);
      }
    } catch (error) {
      console.error("Erro ao carregar feed de notícias:", error);
    }
  }

  /**
   * Salva feed no armazenamento
   */
  private async saveFeed(): Promise<void> {
    try {
      await AsyncStorage.setItem(NEWS_STORAGE_KEY, JSON.stringify(this.feed));
      this.notifyListeners();
    } catch (error) {
      console.error("Erro ao salvar feed de notícias:", error);
    }
  }

  /**
   * Busca notícias da CoinGecko (sem API key necessária)
   */
  async fetchNewsFromCoinGecko(): Promise<NewsArticle[]> {
    try {
      const response = await fetch(
        "https://api.coingecko.com/api/v3/news?category=ethereum&per_page=20"
      );

      if (!response.ok) {
        throw new Error(`HTTP error! status: ${response.status}`);
      }

      const data = await response.json();
      const articles: NewsArticle[] = [];

      for (const item of data.data || []) {
        const sentiment = SentimentAnalyzer.analyzeSentiment(
          `${item.title} ${item.description || ""}`
        );

        const relevance = SentimentAnalyzer.calculateRelevance(
          `${item.title} ${item.description || ""}`
        );

        articles.push({
          id: `coingecko-${item.id}`,
          title: item.title,
          description: item.description || "",
          source: "CoinGecko",
          sourceUrl: "https://coingecko.com",
          imageUrl: item.image_large || item.image,
          publishedAt: new Date(item.published_at).getTime(),
          url: item.url,
          sentiment: sentiment.sentiment,
          sentimentScore: sentiment.score,
          relevanceScore: relevance,
          keywords: sentiment.keywords,
          category: this.categorizeNews(item.title),
        });
      }

      return articles;
    } catch (error) {
      console.error("Erro ao buscar notícias da CoinGecko:", error);
      return [];
    }
  }

  /**
   * Busca notícias de RSS (simulado com dados locais)
   */
  async fetchNewsFromRSS(): Promise<NewsArticle[]> {
    // Simulação de notícias RSS
    const mockNews = [
      {
        title: "Ethereum Layer 2 Solutions See Record Adoption",
        description: "Arbitrum and Optimism hit new milestones with increased user activity",
        source: "CryptoNews",
        category: "adoption",
      },
      {
        title: "ETH Price Rallies on Positive Macro Sentiment",
        description: "Ethereum surges 8% following positive market sentiment",
        source: "MarketWatch",
        category: "price",
      },
      {
        title: "New Security Concerns Raised About Smart Contracts",
        description: "Researchers warn of potential vulnerabilities in DeFi protocols",
        source: "SecurityAlert",
        category: "security",
      },
    ];

    return mockNews.map((item, index) => {
      const sentiment = SentimentAnalyzer.analyzeSentiment(
        `${item.title} ${item.description}`
      );

      return {
        id: `rss-${index}`,
        title: item.title,
        description: item.description,
        source: item.source,
        sourceUrl: "https://example.com",
        publishedAt: Date.now() - Math.random() * 3600000,
        url: "https://example.com",
        sentiment: sentiment.sentiment,
        sentimentScore: sentiment.score,
        relevanceScore: SentimentAnalyzer.calculateRelevance(
          `${item.title} ${item.description}`
        ),
        keywords: sentiment.keywords,
        category: item.category as NewsArticle["category"],
      };
    });
  }

  /**
   * Atualiza feed de notícias
   */
  async updateFeed(): Promise<void> {
    try {
      const [coinGeckoNews, rssNews] = await Promise.all([
        this.fetchNewsFromCoinGecko(),
        this.fetchNewsFromRSS(),
      ]);

      const allNews = [...coinGeckoNews, ...rssNews];

      // Remover duplicatas
      const uniqueNews = Array.from(
        new Map(allNews.map((item) => [item.id, item])).values()
      );

      // Ordenar por data (mais recentes primeiro)
      uniqueNews.sort((a, b) => b.publishedAt - a.publishedAt);

      // Manter apenas últimas 100 notícias
      const articles = uniqueNews.slice(0, 100);

      // Calcular estatísticas
      const bullishCount = articles.filter((a) => a.sentiment === "bullish").length;
      const bearishCount = articles.filter((a) => a.sentiment === "bearish").length;
      const neutralCount = articles.filter((a) => a.sentiment === "neutral").length;

      const averageSentiment = SentimentAnalyzer.aggregateSentiments(
        articles.map((a) => a.sentimentScore)
      );

      this.feed = {
        articles,
        lastUpdate: Date.now(),
        totalCount: articles.length,
        bullishCount,
        bearishCount,
        neutralCount,
        averageSentiment,
      };

      await this.saveFeed();
    } catch (error) {
      console.error("Erro ao atualizar feed de notícias:", error);
    }
  }

  /**
   * Obtém feed filtrado
   */
  getFilteredNews(filter: NewsFilter): NewsArticle[] {
    let filtered = this.feed.articles;

    if (filter.sentiment) {
      filtered = filtered.filter((a) => a.sentiment === filter.sentiment);
    }

    if (filter.category) {
      filtered = filtered.filter((a) => a.category === filter.category);
    }

    if (filter.minRelevance) {
      filtered = filtered.filter((a) => a.relevanceScore >= filter.minRelevance!);
    }

    if (filter.timeRange) {
      const now = Date.now();
      const timeMs = this.parseTimeRange(filter.timeRange);
      filtered = filtered.filter((a) => now - a.publishedAt < timeMs);
    }

    if (filter.keywords && filter.keywords.length > 0) {
      filtered = filtered.filter((a) =>
        filter.keywords!.some((kw) =>
          a.keywords.some((k) => k.includes(kw.toLowerCase()))
        )
      );
    }

    return filtered;
  }

  /**
   * Obtém notícias relacionadas a um sinal
   */
  getNewsForSignal(signalDescription: string): NewsCorrelation {
    const sentiment = SentimentAnalyzer.analyzeSentiment(signalDescription);
    const relevantNews = this.feed.articles.filter(
      (a) => a.relevanceScore > 50
    );

    const bullishNews = relevantNews.filter((a) => a.sentiment === "bullish");
    const bearishNews = relevantNews.filter((a) => a.sentiment === "bearish");
    const neutralNews = relevantNews.filter((a) => a.sentiment === "neutral");

    const correlationStrength = Math.min(
      100,
      (relevantNews.length / Math.max(this.feed.articles.length, 1)) * 100
    );

    return {
      signalId: `signal-${Date.now()}`,
      newsArticles: relevantNews.slice(0, 5),
      averageSentiment: SentimentAnalyzer.aggregateSentiments(
        relevantNews.map((a) => a.sentimentScore)
      ),
      bullishCount: bullishNews.length,
      bearishCount: bearishNews.length,
      neutralCount: neutralNews.length,
      correlationStrength,
    };
  }

  /**
   * Inicia atualização periódica
   */
  startAutoUpdate(intervalMs: number = 300000): void {
    // 5 minutos por padrão
    if (this.updateInterval) {
      return;
    }

    this.updateFeed(); // Atualizar imediatamente

    this.updateInterval = setInterval(() => {
      this.updateFeed();
    }, intervalMs);
  }

  /**
   * Para atualização periódica
   */
  stopAutoUpdate(): void {
    if (this.updateInterval) {
      clearInterval(this.updateInterval);
      this.updateInterval = null;
    }
  }

  /**
   * Obtém feed atual
   */
  getFeed(): NewsFeed {
    return this.feed;
  }

  /**
   * Categoriza notícia
   */
  private categorizeNews(title: string): NewsArticle["category"] {
    const lower = title.toLowerCase();

    if (lower.includes("price") || lower.includes("rally") || lower.includes("crash")) {
      return "price";
    } else if (lower.includes("regulation") || lower.includes("sec") || lower.includes("ban")) {
      return "regulation";
    } else if (lower.includes("upgrade") || lower.includes("layer") || lower.includes("eip")) {
      return "technology";
    } else if (lower.includes("adoption") || lower.includes("partnership")) {
      return "adoption";
    } else if (lower.includes("hack") || lower.includes("exploit") || lower.includes("security")) {
      return "security";
    } else if (lower.includes("market") || lower.includes("trading")) {
      return "market";
    }

    return "other";
  }

  /**
   * Converte time range para ms
   */
  private parseTimeRange(range: string): number {
    const ranges: Record<string, number> = {
      "1h": 60 * 60 * 1000,
      "6h": 6 * 60 * 60 * 1000,
      "24h": 24 * 60 * 60 * 1000,
      "7d": 7 * 24 * 60 * 60 * 1000,
    };
    return ranges[range] || 24 * 60 * 60 * 1000;
  }

  /**
   * Adiciona listener
   */
  addListener(callback: () => void): () => void {
    this.listeners.add(callback);
    return () => this.listeners.delete(callback);
  }

  /**
   * Notifica listeners
   */
  private notifyListeners(): void {
    this.listeners.forEach((callback) => callback());
  }
}

export function getNewsService(): NewsService {
  return NewsService.getInstance();
}
