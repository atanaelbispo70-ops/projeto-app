/**
 * Serviço de gestão de favoritos de simulação
 */

import AsyncStorage from "@react-native-async-storage/async-storage";
import type { SimulationFavorite, FavoritesState } from "@/types/favorites";

const STORAGE_KEY = "@simulator/favorites";

export class FavoritesService {
  private static instance: FavoritesService | null = null;
  private state: FavoritesState = { favorites: [] };
  private listeners: Set<() => void> = new Set();

  private constructor() {
    this.loadFavorites();
  }

  static getInstance(): FavoritesService {
    if (!FavoritesService.instance) {
      FavoritesService.instance = new FavoritesService();
    }
    return FavoritesService.instance;
  }

  /**
   * Carrega favoritos do armazenamento
   */
  private async loadFavorites(): Promise<void> {
    try {
      const data = await AsyncStorage.getItem(STORAGE_KEY);
      if (data) {
        this.state = JSON.parse(data);
      }
    } catch (error) {
      console.error("Erro ao carregar favoritos:", error);
    }
  }

  /**
   * Salva favoritos no armazenamento
   */
  private async saveFavorites(): Promise<void> {
    try {
      await AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(this.state));
      this.notifyListeners();
    } catch (error) {
      console.error("Erro ao salvar favoritos:", error);
    }
  }

  /**
   * Obtém todos os favoritos
   */
  getFavorites(): SimulationFavorite[] {
    return this.state.favorites;
  }

  /**
   * Obtém um favorito por ID
   */
  getFavoriteById(id: string): SimulationFavorite | undefined {
    return this.state.favorites.find((f) => f.id === id);
  }

  /**
   * Adiciona um novo favorito
   */
  async addFavorite(
    name: string,
    days: number,
    symbol: string,
    rsiThreshold: number,
    emaMultiplier: number,
    dropPercentage: number,
    description?: string
  ): Promise<SimulationFavorite> {
    const id = `fav-${Date.now()}`;
    const now = Date.now();

    const favorite: SimulationFavorite = {
      id,
      name,
      description,
      days,
      symbol,
      rsiThreshold,
      emaMultiplier,
      dropPercentage,
      createdAt: now,
      updatedAt: now,
      usageCount: 0,
    };

    this.state.favorites.push(favorite);
    await this.saveFavorites();

    return favorite;
  }

  /**
   * Atualiza um favorito existente
   */
  async updateFavorite(
    id: string,
    updates: Partial<SimulationFavorite>
  ): Promise<SimulationFavorite | null> {
    const index = this.state.favorites.findIndex((f) => f.id === id);
    if (index === -1) {
      return null;
    }

    this.state.favorites[index] = {
      ...this.state.favorites[index],
      ...updates,
      updatedAt: Date.now(),
    };

    await this.saveFavorites();
    return this.state.favorites[index];
  }

  /**
   * Deleta um favorito
   */
  async deleteFavorite(id: string): Promise<boolean> {
    const index = this.state.favorites.findIndex((f) => f.id === id);
    if (index === -1) {
      return false;
    }

    this.state.favorites.splice(index, 1);
    await this.saveFavorites();

    return true;
  }

  /**
   * Incrementa contador de uso
   */
  async incrementUsageCount(id: string): Promise<void> {
    const favorite = this.getFavoriteById(id);
    if (favorite) {
      await this.updateFavorite(id, {
        usageCount: favorite.usageCount + 1,
      });
    }
  }

  /**
   * Obtém favoritos ordenados por uso
   */
  getFavoritesByUsage(): SimulationFavorite[] {
    return [...this.state.favorites].sort((a, b) => b.usageCount - a.usageCount);
  }

  /**
   * Obtém favoritos recentes
   */
  getRecentFavorites(limit: number = 5): SimulationFavorite[] {
    return [...this.state.favorites]
      .sort((a, b) => b.updatedAt - a.updatedAt)
      .slice(0, limit);
  }

  /**
   * Define último favorito usado
   */
  async setLastUsed(id: string): Promise<void> {
    this.state.lastUsedId = id;
    await this.incrementUsageCount(id);
    await this.saveFavorites();
  }

  /**
   * Obtém último favorito usado
   */
  getLastUsed(): SimulationFavorite | undefined {
    if (!this.state.lastUsedId) {
      return undefined;
    }
    return this.getFavoriteById(this.state.lastUsedId);
  }

  /**
   * Duplica um favorito
   */
  async duplicateFavorite(id: string, newName: string): Promise<SimulationFavorite | null> {
    const favorite = this.getFavoriteById(id);
    if (!favorite) {
      return null;
    }

    return this.addFavorite(
      newName,
      favorite.days,
      favorite.symbol,
      favorite.rsiThreshold,
      favorite.emaMultiplier,
      favorite.dropPercentage,
      `Cópia de ${favorite.description || favorite.name}`
    );
  }

  /**
   * Exporta favoritos como JSON
   */
  exportFavorites(): string {
    return JSON.stringify(this.state.favorites, null, 2);
  }

  /**
   * Importa favoritos de JSON
   */
  async importFavorites(jsonData: string): Promise<boolean> {
    try {
      const imported = JSON.parse(jsonData) as SimulationFavorite[];
      if (!Array.isArray(imported)) {
        return false;
      }

      // Validar estrutura básica
      for (const fav of imported) {
        if (!fav.id || !fav.name || typeof fav.days !== "number") {
          return false;
        }
      }

      // Adicionar IDs únicos aos importados se necessário
      const newFavorites = imported.map((fav) => ({
        ...fav,
        id: `fav-${Date.now()}-${Math.random()}`,
        createdAt: Date.now(),
        updatedAt: Date.now(),
      }));

      this.state.favorites = [...this.state.favorites, ...newFavorites];
      await this.saveFavorites();

      return true;
    } catch (error) {
      console.error("Erro ao importar favoritos:", error);
      return false;
    }
  }

  /**
   * Adiciona listener para mudanças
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

/**
 * Obtém instância singleton do FavoritesService
 */
export function getFavoritesService(): FavoritesService {
  return FavoritesService.getInstance();
}
