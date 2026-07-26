/**
 * Analisador de Sentimento - Classifica notícias como bullish/bearish/neutral
 */

import type { SentimentAnalysis } from "@/types/news";

export class SentimentAnalyzer {
  // Palavras-chave bullish
  private static readonly BULLISH_KEYWORDS = [
    "rally", "surge", "pump", "bull", "bullish", "gains", "recovery", "breakout",
    "adoption", "partnership", "integration", "upgrade", "improvement", "positive",
    "growth", "expansion", "record", "high", "success", "approved", "approval",
    "momentum", "strength", "rally", "soar", "jump", "spike", "boom", "bull run",
    "institutional", "investment", "funding", "raised", "milestone", "achievement",
  ];

  // Palavras-chave bearish
  private static readonly BEARISH_KEYWORDS = [
    "crash", "dump", "bear", "bearish", "loss", "decline", "drop", "fall",
    "regulation", "ban", "risk", "concern", "warning", "negative", "weakness",
    "collapse", "plunge", "tumble", "slump", "sell-off", "correction",
    "hack", "exploit", "vulnerability", "security", "breach", "attack",
    "lawsuit", "investigation", "probe", "scandal", "controversy", "criticism",
  ];

  // Palavras-chave neutras
  private static readonly NEUTRAL_KEYWORDS = [
    "update", "news", "announcement", "report", "data", "analysis", "research",
    "study", "survey", "poll", "meeting", "conference", "event", "discussion",
    "statement", "comment", "opinion", "forecast", "prediction", "estimate",
  ];

  // Intensificadores
  private static readonly INTENSIFIERS = {
    strong: 1.5,
    very: 1.3,
    extremely: 1.6,
    significantly: 1.4,
    dramatically: 1.5,
    massive: 1.5,
    huge: 1.4,
    major: 1.3,
    slight: 0.7,
    minor: 0.6,
    modest: 0.7,
  };

  /**
   * Analisa sentimento de um texto
   */
  static analyzeSentiment(text: string): SentimentAnalysis {
    const lowerText = text.toLowerCase();
    const words = lowerText.split(/\s+/);

    // Contar palavras-chave
    let bullishScore = 0;
    let bearishScore = 0;
    let neutralScore = 0;

    const foundKeywords: string[] = [];
    const entities: string[] = [];

    for (let i = 0; i < words.length; i++) {
      const word = words[i].replace(/[^\w]/g, "");
      const nextWord = i + 1 < words.length ? words[i + 1].replace(/[^\w]/g, "") : "";

      // Verificar intensificadores
      let multiplier = 1;
      if (this.INTENSIFIERS[word as keyof typeof this.INTENSIFIERS]) {
        multiplier = this.INTENSIFIERS[word as keyof typeof this.INTENSIFIERS];
      }

      // Contar palavras-chave
      if (this.BULLISH_KEYWORDS.includes(word)) {
        bullishScore += multiplier;
        foundKeywords.push(word);
      } else if (this.BEARISH_KEYWORDS.includes(word)) {
        bearishScore += multiplier;
        foundKeywords.push(word);
      } else if (this.NEUTRAL_KEYWORDS.includes(word)) {
        neutralScore += multiplier;
        foundKeywords.push(word);
      }

      // Detectar entidades
      if (["eth", "ethereum", "bitcoin", "btc", "crypto", "defi", "nft"].includes(word)) {
        entities.push(word);
      }
    }

    // Calcular sentimento geral
    const totalScore = bullishScore + bearishScore + neutralScore;
    let sentiment: SentimentAnalysis["sentiment"] = "neutral";
    let score = 0;

    if (totalScore > 0) {
      const bullishPercent = bullishScore / totalScore;
      const bearishPercent = bearishScore / totalScore;

      if (bullishPercent > 0.4) {
        sentiment = "bullish";
        score = Math.min(1, bullishPercent);
      } else if (bearishPercent > 0.4) {
        sentiment = "bearish";
        score = Math.max(-1, -bearishPercent);
      } else {
        sentiment = "neutral";
        score = 0;
      }
    }

    // Calcular confiança
    const confidence = Math.min(100, (totalScore / words.length) * 100);

    return {
      text,
      sentiment,
      score,
      confidence,
      keywords: [...new Set(foundKeywords)],
      entities: [...new Set(entities)],
    };
  }

  /**
   * Extrai palavras-chave relevantes
   */
  static extractKeywords(text: string, limit: number = 5): string[] {
    const lowerText = text.toLowerCase();
    const words = lowerText.split(/\s+/);

    const keywordFreq = new Map<string, number>();

    for (const word of words) {
      const cleanWord = word.replace(/[^\w]/g, "");

      if (
        cleanWord.length > 3 &&
        !this.isStopWord(cleanWord) &&
        (this.BULLISH_KEYWORDS.includes(cleanWord) ||
          this.BEARISH_KEYWORDS.includes(cleanWord) ||
          this.NEUTRAL_KEYWORDS.includes(cleanWord))
      ) {
        keywordFreq.set(cleanWord, (keywordFreq.get(cleanWord) || 0) + 1);
      }
    }

    return Array.from(keywordFreq.entries())
      .sort((a, b) => b[1] - a[1])
      .slice(0, limit)
      .map(([word]) => word);
  }

  /**
   * Detecta entidades (moedas, exchanges, etc)
   */
  static detectEntities(text: string): string[] {
    const entities = new Set<string>();
    const lowerText = text.toLowerCase();

    const cryptoEntities = [
      "ethereum", "eth", "bitcoin", "btc", "ethereum classic", "etc",
      "cardano", "ada", "solana", "sol", "ripple", "xrp", "dogecoin", "doge",
      "binance", "coinbase", "kraken", "gemini", "ftx", "huobi",
      "defi", "nft", "dao", "web3", "metaverse", "layer2",
    ];

    for (const entity of cryptoEntities) {
      if (lowerText.includes(entity)) {
        entities.add(entity);
      }
    }

    return Array.from(entities);
  }

  /**
   * Calcula relevância de uma notícia
   */
  static calculateRelevance(
    text: string,
    keywords: string[] = ["ethereum", "eth", "crypto", "defi"]
  ): number {
    const lowerText = text.toLowerCase();
    let relevanceScore = 0;

    for (const keyword of keywords) {
      const count = (lowerText.match(new RegExp(keyword, "g")) || []).length;
      relevanceScore += count * 20; // 20 pontos por menção
    }

    // Limitar a 100
    return Math.min(100, relevanceScore);
  }

  /**
   * Verifica se é stop word
   */
  private static isStopWord(word: string): boolean {
    const stopWords = [
      "the", "a", "an", "and", "or", "but", "in", "on", "at", "to", "for",
      "of", "with", "by", "from", "is", "are", "was", "were", "be", "been",
      "being", "have", "has", "had", "do", "does", "did", "will", "would",
      "could", "should", "may", "might", "must", "can", "this", "that",
      "these", "those", "i", "you", "he", "she", "it", "we", "they",
    ];
    return stopWords.includes(word);
  }

  /**
   * Compara dois sentimentos
   */
  static compareSentiments(sentiment1: number, sentiment2: number): number {
    return Math.abs(sentiment1 - sentiment2);
  }

  /**
   * Calcula sentimento agregado
   */
  static aggregateSentiments(sentiments: number[]): number {
    if (sentiments.length === 0) return 0;
    return sentiments.reduce((a, b) => a + b, 0) / sentiments.length;
  }
}

export function createSentimentAnalyzer() {
  return SentimentAnalyzer;
}
