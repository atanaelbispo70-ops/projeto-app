/**
 * Tipos para Radar de Oportunidade com análise de volume e baleias
 */

export interface VolumeAnalysis {
  timestamp: number;
  price: number;
  volume: number;
  volumeMA: number; // Média móvel de volume
  volumeRatio: number; // Volume atual / Volume médio
  buyVolume: number; // Volume de compra estimado
  sellVolume: number; // Volume de venda estimado
  volumePressure: "strong_buy" | "buy" | "neutral" | "sell" | "strong_sell";
}

export interface WhaleDetection {
  timestamp: number;
  level: number; // Nível de preço onde baleias estão
  concentration: number; // Concentração de volume (0-100)
  direction: "accumulation" | "distribution"; // Acumulando ou distribuindo
  strength: number; // Força da posição (0-100)
  estimatedVolume: number; // Volume estimado de baleias
}

export interface BreakoutSignal {
  timestamp: number;
  type: "resistance" | "support";
  level: number;
  breakoutPrice: number;
  volumeConfirmation: number; // % de confirmação por volume (0-100)
  pressure: "positive" | "negative"; // Pressão de compra ou venda
  strength: number; // Força do rompimento (0-100)
  isConfirmed: boolean;
}

export interface MarketAggression {
  timestamp: number;
  buyPressure: number; // 0-100
  sellPressure: number; // 0-100
  netPressure: number; // buyPressure - sellPressure (-100 a 100)
  aggressionLevel: "extreme_buy" | "strong_buy" | "buy" | "neutral" | "sell" | "strong_sell" | "extreme_sell";
  volatility: number; // Volatilidade atual
  trend: "strong_up" | "up" | "neutral" | "down" | "strong_down";
}

export interface OpportunitySignal {
  id: string;
  timestamp: number;
  type: "whale_accumulation" | "breakout_buy" | "breakout_sell" | "volume_surge" | "pressure_reversal";
  confidence: number; // 0-100
  targetPrice?: number;
  stopLoss?: number;
  riskReward: number; // Relação risco/recompensa
  description: string;
  components: {
    volumeScore: number;
    priceScore: number;
    whaleScore: number;
    aggressionScore: number;
  };
}

export interface RadarState {
  opportunities: OpportunitySignal[];
  whalePositions: WhaleDetection[];
  breakouts: BreakoutSignal[];
  marketAggression: MarketAggression | null;
  lastUpdate: number;
  symbol: string;
}

export interface VolumeProfile {
  priceLevel: number;
  volume: number;
  buyVolume: number;
  sellVolume: number;
  ratio: number; // buyVolume / sellVolume
}

export interface PriceAction {
  timestamp: number;
  open: number;
  high: number;
  low: number;
  close: number;
  volume: number;
  bodySize: number; // close - open
  wickSize: number; // high - low
  isGreen: boolean;
}
