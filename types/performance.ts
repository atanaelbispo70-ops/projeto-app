/**
 * Tipos para gráficos de performance e comparação de simulações
 */

export interface PerformancePoint {
  timestamp: number;
  time: string; // Formato: "HH:mm"
  profitPercent: number;
  profitUSDT: number;
  operationCount: number;
}

export interface PerformanceData {
  points: PerformancePoint[];
  startPrice: number;
  endPrice: number;
  highestProfit: number;
  lowestProfit: number;
  averageProfit: number;
}

export interface SimulationComparison {
  id: string;
  favoriteName: string;
  days: number;
  totalOperations: number;
  winRate: number;
  profitPercent: number;
  profitUSDT: number;
  maxDrawdown: number;
  sharpeRatio: number; // Razão de Sharpe para análise de risco
  timestamp: number;
}

export interface ComparisonResult {
  comparisons: SimulationComparison[];
  bestPerformer: SimulationComparison | null;
  averageProfit: number;
  averageWinRate: number;
  totalOperations: number;
}

export interface AlertTrigger {
  id: string;
  type: "price_above" | "price_below" | "rsi_above" | "rsi_below" | "ema_cross";
  symbol: string;
  value: number;
  isActive: boolean;
  createdAt: number;
  triggeredAt?: number;
  notificationSent: boolean;
}

export interface AlertNotification {
  id: string;
  triggerId: string;
  title: string;
  message: string;
  type: "warning" | "success" | "info";
  timestamp: number;
  read: boolean;
}
