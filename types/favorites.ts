/**
 * Tipos para sistema de favoritos de simulação
 */

export interface SimulationFavorite {
  id: string;
  name: string;
  description?: string;
  days: number;
  symbol: string;
  rsiThreshold: number;
  emaMultiplier: number;
  dropPercentage: number;
  createdAt: number;
  updatedAt: number;
  usageCount: number; // Número de vezes que foi usado
}

export interface FavoritesState {
  favorites: SimulationFavorite[];
  lastUsedId?: string;
}
