import { SolutionMatrixService } from './solution-matrix.service';
import { SwotService } from './swot.service';
import type { SolutionMatrix, RoadmapConfig } from '$lib/types/solution-matrix';
import type { SwotItem } from '$lib/types/domains.types';

/**
 * Interface pour les données mises en cache
 */
export interface CachedData<T> {
  data: T;
  timestamp: Date;
  isStale: boolean;
}

/**
 * Interface pour le cache des données d'onglets
 */
export interface TabDataCache {
  businessPlanId: string;
  data: {
    matrix?: CachedData<SolutionMatrix | null>;
    roadmap?: CachedData<RoadmapConfig | null>;
    swot?: CachedData<SwotItem[]>;
  };
  lastUpdated: Date;
}

/**
 * Types d'erreurs pour la gestion des données d'onglets
 */
export type TabDataErrorType = 'NETWORK_ERROR' | 'NOT_FOUND' | 'UNAUTHORIZED' | 'VALIDATION_ERROR' | 'SERVER_ERROR';

/**
 * Interface pour les erreurs de données d'onglets
 */
export interface TabDataError {
  type: TabDataErrorType;
  message: string;
  businessPlanId: string;
  tabType: 'matrix' | 'roadmap' | 'swot';
  timestamp: Date;
}

/**
 * Service de gestion des données d'onglets avec cache intelligent
 */
export class TabDataManager {
  private cache = new Map<string, TabDataCache>();
  private readonly CACHE_DURATION = 5 * 60 * 1000; // 5 minutes en millisecondes
  private readonly MAX_CACHE_SIZE = 50; // Nombre maximum d'entrées en cache

  /**
   * Récupère les données de matrice pour un Business Plan
   */
  async getMatrixData(businessPlanId: string): Promise<SolutionMatrix | null> {
    console.log(`TabDataManager: Getting matrix data for business plan ${businessPlanId}`);
    
    const cached = this.getCachedData(businessPlanId, 'matrix');
    if (cached && !this.isStale(cached)) {
      console.log(`TabDataManager: Using cached matrix data`);
      return cached.data as SolutionMatrix | null;
    }

    try {
      console.log(`TabDataManager: Fetching matrix data from API`);
      const data = await SolutionMatrixService.getByBusinessPlanId(businessPlanId);
      console.log(`TabDataManager: Matrix data received:`, data);
      this.setCachedData(businessPlanId, 'matrix', data);
      return data;
    } catch (error) {
      console.error(`TabDataManager: Error fetching matrix data:`, error);
      
      // Si c'est une erreur 404 ou pas de données, retourner null au lieu de throw
      if (error && typeof error === 'object' && 'status' in error && error.status === 404) {
        console.log(`TabDataManager: No matrix found for business plan ${businessPlanId}, returning null`);
        this.setCachedData(businessPlanId, 'matrix', null);
        return null;
      }
      
      this.handleError(error, businessPlanId, 'matrix');
      throw error;
    }
  }

  /**
   * Récupère les données de roadmap pour un Business Plan
   */
  async getRoadmapData(businessPlanId: string): Promise<RoadmapConfig | null> {
    console.log(`TabDataManager: Getting roadmap data for business plan ${businessPlanId}`);
    
    const cached = this.getCachedData(businessPlanId, 'roadmap');
    if (cached && !this.isStale(cached)) {
      console.log(`TabDataManager: Using cached roadmap data`);
      return cached.data as RoadmapConfig | null;
    }

    try {
      console.log(`TabDataManager: Fetching roadmap data via matrix`);
      // La roadmap est récupérée via la matrice
      const matrix = await this.getMatrixData(businessPlanId);
      const roadmapData = matrix?.roadmap || null;
      console.log(`TabDataManager: Roadmap data received:`, roadmapData);
      
      this.setCachedData(businessPlanId, 'roadmap', roadmapData);
      return roadmapData;
    } catch (error) {
      console.error(`TabDataManager: Error fetching roadmap data:`, error);
      
      // Si c'est une erreur 404 ou pas de données, retourner null au lieu de throw
      if (error && typeof error === 'object' && 'status' in error && error.status === 404) {
        console.log(`TabDataManager: No roadmap found for business plan ${businessPlanId}, returning null`);
        this.setCachedData(businessPlanId, 'roadmap', null);
        return null;
      }
      
      this.handleError(error, businessPlanId, 'roadmap');
      throw error;
    }
  }

  /**
   * Récupère les données SWOT pour un Business Plan
   */
  async getSwotData(businessPlanId: string): Promise<SwotItem[]> {
    console.log(`TabDataManager: Getting SWOT data for business plan ${businessPlanId}`);
    
    const cached = this.getCachedData(businessPlanId, 'swot');
    if (cached && !this.isStale(cached)) {
      console.log(`TabDataManager: Using cached SWOT data`);
      return cached.data as SwotItem[];
    }

    try {
      console.log(`TabDataManager: Fetching SWOT data from API`);
      const response = await SwotService.getByBusinessPlanId(businessPlanId);
      const data = response.items || [];
      console.log(`TabDataManager: SWOT data received:`, data);
      this.setCachedData(businessPlanId, 'swot', data);
      return data;
    } catch (error) {
      console.error(`TabDataManager: Error fetching SWOT data:`, error);
      
      // Si c'est une erreur 404 ou pas de données, retourner un tableau vide au lieu de throw
      if (error && typeof error === 'object' && 'status' in error && error.status === 404) {
        console.log(`TabDataManager: No SWOT data found for business plan ${businessPlanId}, returning empty array`);
        this.setCachedData(businessPlanId, 'swot', []);
        return [];
      }
      
      this.handleError(error, businessPlanId, 'swot');
      throw error;
    }
  }

  /**
   * Invalide le cache pour un Business Plan spécifique
   */
  invalidateCache(businessPlanId: string, type?: 'matrix' | 'roadmap' | 'swot'): void {
    if (type) {
      const cache = this.cache.get(businessPlanId);
      if (cache && cache.data[type]) {
        cache.data[type]!.isStale = true;
      }
    } else {
      // Invalider tout le cache pour ce Business Plan
      this.cache.delete(businessPlanId);
    }
  }

  /**
   * Invalide tout le cache
   */
  invalidateAllCache(): void {
    this.cache.clear();
  }

  /**
   * Précharge les données pour un Business Plan
   */
  async preloadData(businessPlanId: string): Promise<void> {
    try {
      // Précharger en parallèle sans attendre les résultats
      const promises = [
        this.getMatrixData(businessPlanId).catch(() => null),
        this.getSwotData(businessPlanId).catch(() => [])
      ];

      await Promise.allSettled(promises);
    } catch (error) {
      // Ignorer les erreurs de préchargement
      console.warn('Preload failed for business plan:', businessPlanId, error);
    }
  }

  /**
   * Vérifie si les données sont périmées
   */
  isStale(cached: CachedData<any>): boolean {
    return cached.isStale || (Date.now() - cached.timestamp.getTime()) > this.CACHE_DURATION;
  }

  /**
   * Obtient les données mises en cache
   */
  private getCachedData<T>(businessPlanId: string, type: 'matrix' | 'roadmap' | 'swot'): CachedData<T> | null {
    const cache = this.cache.get(businessPlanId);
    return cache?.data[type] as CachedData<T> || null;
  }

  /**
   * Met en cache les données
   */
  private setCachedData(businessPlanId: string, type: 'matrix' | 'roadmap' | 'swot', data: any): void {
    // Vérifier la taille du cache et nettoyer si nécessaire
    if (this.cache.size >= this.MAX_CACHE_SIZE) {
      this.cleanupOldestEntries();
    }

    let cache = this.cache.get(businessPlanId);
    if (!cache) {
      cache = {
        businessPlanId,
        data: {},
        lastUpdated: new Date()
      };
      this.cache.set(businessPlanId, cache);
    }

    cache.data[type] = {
      data,
      timestamp: new Date(),
      isStale: false
    };
    cache.lastUpdated = new Date();
  }

  /**
   * Nettoie les entrées les plus anciennes du cache
   */
  private cleanupOldestEntries(): void {
    const entries = Array.from(this.cache.entries());
    entries.sort((a, b) => a[1].lastUpdated.getTime() - b[1].lastUpdated.getTime());
    
    // Supprimer les 25% les plus anciennes
    const toRemove = Math.floor(entries.length * 0.25);
    for (let i = 0; i < toRemove; i++) {
      this.cache.delete(entries[i][0]);
    }
  }

  /**
   * Gère les erreurs et les transforme en erreurs typées
   */
  private handleError(error: any, businessPlanId: string, tabType: 'matrix' | 'roadmap' | 'swot'): void {
    let errorType: TabDataErrorType = 'SERVER_ERROR';
    let message = 'Une erreur inattendue s\'est produite';

    if (error && typeof error === 'object') {
      if ('status' in error) {
        switch (error.status) {
          case 404:
            errorType = 'NOT_FOUND';
            message = `Aucune donnée ${tabType} trouvée pour ce Business Plan`;
            break;
          case 401:
          case 403:
            errorType = 'UNAUTHORIZED';
            message = 'Vous n\'êtes pas autorisé à accéder à ces données';
            break;
          case 400:
            errorType = 'VALIDATION_ERROR';
            message = 'Les données fournies ne sont pas valides';
            break;
          case 500:
          case 502:
          case 503:
            errorType = 'SERVER_ERROR';
            message = 'Erreur du serveur, veuillez réessayer plus tard';
            break;
          default:
            if (error.status >= 500) {
              errorType = 'SERVER_ERROR';
            } else if (error.status >= 400) {
              errorType = 'VALIDATION_ERROR';
            }
        }
      } else if (error.name === 'NetworkError' || error.message?.includes('network')) {
        errorType = 'NETWORK_ERROR';
        message = 'Erreur de connexion, vérifiez votre connexion internet';
      }
    }

    // Log de l'erreur pour le debugging
    console.error(`TabDataManager Error [${errorType}]:`, {
      businessPlanId,
      tabType,
      error,
      message
    });
  }

  /**
   * Obtient les statistiques du cache
   */
  getCacheStats(): {
    size: number;
    maxSize: number;
    entries: Array<{
      businessPlanId: string;
      lastUpdated: Date;
      dataTypes: string[];
    }>;
  } {
    const entries = Array.from(this.cache.entries()).map(([businessPlanId, cache]) => ({
      businessPlanId,
      lastUpdated: cache.lastUpdated,
      dataTypes: Object.keys(cache.data)
    }));

    return {
      size: this.cache.size,
      maxSize: this.MAX_CACHE_SIZE,
      entries
    };
  }
}

// Instance singleton du gestionnaire de données d'onglets
export const tabDataManager = new TabDataManager();