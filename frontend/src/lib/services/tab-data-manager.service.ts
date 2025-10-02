import { SolutionMatrixService } from './solution-matrix.service';
import { SwotService } from './swot.service';
import type { SolutionMatrix, RoadmapConfig } from '$lib/types/solution-matrix';
import type { SwotItem } from '$lib/types/domains.types';
import { logger } from '$lib/utils/logger';
  import { _, t } from '$lib/i18n';;
import { get } from 'svelte/store';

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
    swot?: CachedData<{
      businessPlanId: string;
      items: SwotItem[];
      itemsByCategory: {
        strengths: SwotItem[];
        weaknesses: SwotItem[];
        opportunities: SwotItem[];
        threats: SwotItem[];
      };
    }>;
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
  
  // Track ongoing requests to prevent duplicate calls
  private ongoingRequests = new Map<string, Promise<any>>();

  /**
   * Récupère les données de matrice pour un Business Plan
   */
  async getMatrixData(businessPlanId: string): Promise<SolutionMatrix | null> {
    const cacheKey = `${businessPlanId}-matrix`;
    
    // Check cache first
    const cached = this.getCachedData(businessPlanId, 'matrix');
    if (cached && !this.isStale(cached)) {
      return cached.data as SolutionMatrix | null;
    }

    // Check if request is already ongoing
    if (this.ongoingRequests.has(cacheKey)) {
      return this.ongoingRequests.get(cacheKey);
    }

    // Create and track the request
    const requestPromise = this.fetchMatrixData(businessPlanId);
    this.ongoingRequests.set(cacheKey, requestPromise);

    try {
      const data = await requestPromise;
      this.setCachedData(businessPlanId, 'matrix', data);
      return data;
    } finally {
      this.ongoingRequests.delete(cacheKey);
    }
  }

  private async fetchMatrixData(businessPlanId: string): Promise<SolutionMatrix | null> {
    try {
      const data = await SolutionMatrixService.getByBusinessPlanId(businessPlanId);
      return data;
    } catch (error) {
      logger.error("TabDataManager: Error fetching matrix data:", error);
      
      // Si c'est une erreur 404 ou pas de données, retourner null au lieu de throw
      if (error && typeof error === 'object' && 'status' in error && error.status === 404) {
        return null;
      }
      
      // Pour les erreurs CORS ou réseau, retourner null au lieu de throw pour éviter de casser l'UI
      if (error && typeof error === 'object' && 'code' in error && 
          (error.code === 'ERR_NETWORK' || error.code === 'NETWORK_ERROR')) {
        logger.warn("Erreur réseau lors de la récupération des données matrix - probablement CORS");
        return null;
      }
      
      this.handleError(error, businessPlanId, 'matrix');
      // Retourner null au lieu de throw pour éviter de casser l'interface
      return null;
    }
  }

  /**
   * Récupère les données de roadmap pour un Business Plan
   */
  async getRoadmapData(businessPlanId: string): Promise<RoadmapConfig | null> {
    const cacheKey = `${businessPlanId}-roadmap`;
    
    // Check cache first
    const cached = this.getCachedData(businessPlanId, 'roadmap');
    if (cached && !this.isStale(cached)) {
      return cached.data as RoadmapConfig | null;
    }

    // Check if request is already ongoing
    if (this.ongoingRequests.has(cacheKey)) {
      return this.ongoingRequests.get(cacheKey);
    }

    // Create and track the request
    const requestPromise = this.fetchRoadmapData(businessPlanId);
    this.ongoingRequests.set(cacheKey, requestPromise);

    try {
      const data = await requestPromise;
      this.setCachedData(businessPlanId, 'roadmap', data);
      return data;
    } finally {
      this.ongoingRequests.delete(cacheKey);
    }
  }

  private async fetchRoadmapData(businessPlanId: string): Promise<RoadmapConfig | null> {
    try {
      // La roadmap est récupérée via la matrice
      const matrix = await this.getMatrixData(businessPlanId);
      return matrix?.roadmap || null;
    } catch (error) {
      logger.error("TabDataManager: Error fetching roadmap data:", error);
      
      // Si c'est une erreur 404 ou pas de données, retourner null au lieu de throw
      if (error && typeof error === 'object' && 'status' in error && error.status === 404) {
        return null;
      }
      
      // Pour les erreurs CORS ou réseau, retourner null au lieu de throw
      if (error && typeof error === 'object' && 'code' in error && 
          (error.code === 'ERR_NETWORK' || error.code === 'NETWORK_ERROR')) {
        logger.warn("Erreur réseau lors de la récupération des données roadmap - probablement CORS");
        return null;
      }
      
      this.handleError(error, businessPlanId, 'roadmap');
      // Retourner null au lieu de throw pour éviter de casser l'interface
      return null;
    }
  }

  /**
   * Récupère les données SWOT pour un Business Plan
   */
  async getSwotData(businessPlanId: string): Promise<{
    businessPlanId: string;
    items: SwotItem[];
    itemsByCategory: {
      strengths: SwotItem[];
      weaknesses: SwotItem[];
      opportunities: SwotItem[];
      threats: SwotItem[];
    };
  }> {
    const cacheKey = `${businessPlanId}-swot`;
    
    // Check cache first
    const cached = this.getCachedData(businessPlanId, 'swot');
    if (cached && !this.isStale(cached)) {
      return cached.data as {
        businessPlanId: string;
        items: SwotItem[];
        itemsByCategory: {
          strengths: SwotItem[];
          weaknesses: SwotItem[];
          opportunities: SwotItem[];
          threats: SwotItem[];
        };
      };
    }

    // Check if request is already ongoing
    if (this.ongoingRequests.has(cacheKey)) {
      return this.ongoingRequests.get(cacheKey);
    }

    // Create and track the request
    const requestPromise = this.fetchSwotData(businessPlanId);
    this.ongoingRequests.set(cacheKey, requestPromise);

    try {
      const data = await requestPromise;
      this.setCachedData(businessPlanId, 'swot', data);
      return data;
    } finally {
      this.ongoingRequests.delete(cacheKey);
    }
  }

  private async fetchSwotData(businessPlanId: string): Promise<{
    businessPlanId: string;
    items: SwotItem[];
    itemsByCategory: {
      strengths: SwotItem[];
      weaknesses: SwotItem[];
      opportunities: SwotItem[];
      threats: SwotItem[];
    };
  }> {
    try {
      const response = await SwotService.getByBusinessPlanId(businessPlanId);
      return response;
    } catch (error) {
      logger.error("Erreur lors de la récupération des données SWOT:", error);
      
      // Si c'est une erreur 404 ou pas de données, retourner un objet vide au lieu de throw
      if (error && typeof error === 'object' && 'status' in error && error.status === 404) {
        return {
          businessPlanId,
          items: [],
          itemsByCategory: {
            strengths: [],
            weaknesses: [],
            opportunities: [],
            threats: []
          }
        };
      }
      
      this.handleError(error, businessPlanId, 'swot');
      throw error;
    }
  }

  /**
   * Sauvegarde les données de roadmap pour un Business Plan
   */
  async saveRoadmapData(businessPlanId: string, roadmapData: RoadmapConfig): Promise<void> {
    try {
      // Récupérer la matrice existante ou créer une nouvelle
      let matrix = await this.getMatrixData(businessPlanId);
      
      if (!matrix) {
        // Créer une nouvelle matrice avec la roadmap
        matrix = {
          id: '', // Will be set by the service
          businessPlanId,
          name: 'Matrice de solutions',
          description: 'Matrice générée automatiquement',
          elements: [],
          roadmap: roadmapData,
          createdAt: new Date().toISOString(),
          updatedAt: new Date().toISOString()
        };
        
        // Créer la nouvelle matrice
        await SolutionMatrixService.create(matrix);
      } else {
        // Mettre à jour la roadmap dans la matrice existante
        matrix.roadmap = roadmapData;
        matrix.updatedAt = new Date().toISOString();
        
        // Sauvegarder la matrice mise à jour
        await SolutionMatrixService.update(matrix.id, matrix);
      }
      
      // Invalider le cache pour forcer le rechargement
      this.invalidateCache(businessPlanId, 'roadmap');
      this.invalidateCache(businessPlanId, 'matrix');
      
    } catch (error) {
      logger.error("TabDataManager: Error saving roadmap data:", error);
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
      // Clear ongoing request for this specific type
      const cacheKey = `${businessPlanId}-${type}`;
      this.ongoingRequests.delete(cacheKey);
    } else {
      // Invalider tout le cache pour ce Business Plan
      this.cache.delete(businessPlanId);
      // Clear all ongoing requests for this business plan
      for (const key of this.ongoingRequests.keys()) {
        if (key.startsWith(`${businessPlanId}-`)) {
          this.ongoingRequests.delete(key);
        }
      }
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
      logger.warn("Preload failed for business plan", { businessPlanId, error });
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
    for (let i: number = 0; i < toRemove; i++) {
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
            message = 'Vous n\'êtes pas autorisé à accéder à cette ressource';
            break;
          case 400:
            errorType = 'VALIDATION_ERROR';
            message = 'Les données fournies ne sont pas valides';
            break;
          case 500:
          case 502:
          case 503:
            errorType = 'SERVER_ERROR';
            message = "Translation: domains.common.general.erreurDuServeurVeuillezRE";
            break;
          default:
            if (error.status >= 500) {
              errorType = 'SERVER_ERROR';
            } else if (error.status >= 400) {
              errorType = 'VALIDATION_ERROR';
            }
        }
      } else if (error.name === 'NetworkError' || error?.message.includes('network')) {
        errorType = 'NETWORK_ERROR';
        message = "Translation: domains.common.general.erreurDeConnexionVRifiezV";
      }
    }

    // Log de l'erreur pour le debugging
    logger.error("TabDataManager Error [${errorType}]:", {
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