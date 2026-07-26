/**
 * Tipos para feed de notícias e análise de sentimento
 */

export interface NewsArticle {
  id: string;
  title: string;
  description: string;
  content?: string;
  source: string;
  sourceUrl: string;
  imageUrl?: string;
  publishedAt: number; // timestamp
  url: string;
  sentiment: "bullish" | "bearish" | "neutral";
  sentimentScore: number; // -1 a 1
  relevanceScore: number; // 0 a 100
  keywords: string[];
  category: "price" | "regulation" | "technology" | "adoption" | "security" | "market" | "other";
}

export interface SentimentAnalysis {
  text: string;
  sentiment: "bullish" | "bearish" | "neutral";
  score: number; // -1 a 1
  confidence: number; // 0 a 100
  keywords: string[];
  entities: string[]; // Entidades mencionadas (ETH, Bitcoin, etc)
}

export interface NewsCorrelation {
  signalId: string;
  newsArticles: NewsArticle[];
  averageSentiment: number;
  bullishCount: number;
  bearishCount: number;
  neutralCount: number;
  correlationStrength: number; // 0 a 100
}

export interface NewsFeed {
  articles: NewsArticle[];
  lastUpdate: number;
  totalCount: number;
  bullishCount: number;
  bearishCount: number;
  neutralCount: number;
  averageSentiment: number;
}

export interface NewsFilter {
  sentiment?: "bullish" | "bearish" | "neutral";
  category?: NewsArticle["category"];
  minRelevance?: number;
  timeRange?: "1h" | "6h" | "24h" | "7d";
  keywords?: string[];
}

export interface NewsSource {
  name: string;
  apiKey?: string;
  endpoint: string;
  type: "coingecko" | "newsapi" | "cryptopanic" | "rss";
  enabled: boolean;
}

export interface BulkNewsResponse {
  articles: NewsArticle[];
  source: string;
  timestamp: number;
  count: number;
}
