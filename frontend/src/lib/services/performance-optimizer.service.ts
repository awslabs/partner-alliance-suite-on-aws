/**
 * Service d'optimisation des performances pour les onglets Business Plan
 */

import { logger } from '$lib/utils/logger';

/**
 * Options pour le debouncing
 */
export interface DebounceOptions {
  delay: number;
  immediate?: boolean;
}

/**
 * Options pour le preloading
 */
export interface PreloadOptions {
  priority: 'high' | 'medium' | 'low';
  delay?: number;
  condition?: () => boolean;
}

/**
 * Contexte de preloading
 */
export interface PreloadContext {
  businessPlanId: string;
  currentTab: string;
  availableTabs: string[];
}

/**
 * Service d'optimisation des performances
 */
export class PerformanceOptimizerService {
  private debounceTimers: Map<string, NodeJS.Timeout> = new Map();
  private preloadQueue: Map<string, Promise<any>> = new Map();
  private performanceMetrics: Map<string, number> = new Map();

  /**
   * Debounce une fonction pour éviter les appels multiples
   */
  public debounce<T extends (...args: any[]) => any>(
    key: string,
    fn: T,
    options: DebounceOptions
  ): (...args: Parameters<T>) => void {
    return (...args: Parameters<T>) => {
      const existingTimer = this.debounceTimers.get(key);
      
      if (existingTimer) {
        clearTimeout(existingTimer);
      }

      if (options.immediate && !existingTimer) {
        fn(...args);
      }

      const timer = setTimeout(() => {
        if (!options.immediate) {
          fn(...args);
        }
        this.debounceTimers.delete(key);
      }, options.delay);

      this.debounceTimers.set(key, timer);
    };
  }

  /**
   * Annule un debounce en cours
   */
  public cancelDebounce(key: string): void {
    const timer = this.debounceTimers.get(key);
    if (timer) {
      clearTimeout(timer);
      this.debounceTimers.delete(key);
    }
  }

  /**
   * Preload des données d'onglet en arrière-plan
   */
  public async preloadTabData<T>(
    key: string,
    loadFunction: () => Promise<T>,
    options: PreloadOptions = { priority: 'medium' }
  ): Promise<T | null> {
    // Vérifier la condition si fournie
    if (options.condition && !options.condition()) {
      return null;
    }

    // Si déjà en cours de preload, retourner la promesse existante
    if (this.preloadQueue.has(key)) {
      try {
        return await this.preloadQueue.get(key);
      } catch (error) {
        // En cas d'erreur, supprimer de la queue et continuer
        this.preloadQueue.delete(key);
      }
    }

    // Créer une nouvelle promesse de preload
    const preloadPromise = this.executePreload(loadFunction, options);
    this.preloadQueue.set(key, preloadPromise);

    try {
      const result = await preloadPromise;
      return result;
    } catch (error) {
      logger.warn("Warning");
      return null;
    } finally {
      this.preloadQueue.delete(key);
    }
  }

  /**
   * Exécute le preload avec gestion de priorité et délai
   */
  private async executePreload<T>(
    loadFunction: () => Promise<T>,
    options: PreloadOptions
  ): Promise<T> {
    // Appliquer un délai si spécifié
    if (options.delay && options.delay > 0) {
      await this.delay(options.delay);
    }

    // Utiliser requestIdleCallback pour les priorités basses
    if (options.priority === 'low' && 'requestIdleCallback' in window) {
      return new Promise((resolve, reject) => {
        requestIdleCallback(async () => {
          try {
            const result = await loadFunction();
            resolve(result);
          } catch (error) {
            reject(error);
          }
        });
      });
    }

    // Exécution normale pour les priorités moyennes et hautes
    return loadFunction();
  }

  /**
   * Preload intelligent basé sur le contexte
   */
  public async smartPreload(
    context: PreloadContext,
    loadFunctions: Record<string, () => Promise<any>>
  ): Promise<void> {
    const { currentTab, availableTabs } = context;
    
    // Déterminer les onglets à preloader selon la priorité
    const preloadPriorities = this.calculatePreloadPriorities(currentTab, availableTabs);
    
    // Lancer les preloads en parallèle avec différentes priorités
    const preloadPromises = preloadPriorities.map(({ tab, priority, delay }) => {
      const loadFunction = loadFunctions[tab];
      if (!loadFunction) return Promise.resolve();
      
      const key = `${context.businessPlanId}-${tab}`;
      return this.preloadTabData(key, loadFunction, { priority, delay });
    });

    // Attendre que tous les preloads soient lancés (pas forcément terminés)
    await Promise.allSettled(preloadPromises);
  }

  /**
   * Calcule les priorités de preload basées sur l'onglet actuel
   */
  private calculatePreloadPriorities(
    currentTab: string,
    availableTabs: string[]
  ): Array<{ tab: string; priority: PreloadOptions['priority']; delay: number }> {
    const tabOrder = ['matrix', 'roadmap', 'swot'];
    const currentIndex = tabOrder.indexOf(currentTab);
    
    return availableTabs
      .filter(tab => tab !== currentTab)
      .map(tab => {
        const tabIndex = tabOrder.indexOf(tab);
        const distance = Math.abs(tabIndex - currentIndex);
        
        // Plus l'onglet est proche, plus la priorité est haute
        let priority: PreloadOptions['priority'] = 'low';
        let delay = 2000;
        
        if (distance === 1) {
          priority = 'high';
          delay = 500;
        } else if (distance === 2) {
          priority = 'medium';
          delay = 1000;
        }
        
        return { tab, priority, delay };
      });
  }

  /**
   * Mesure et enregistre les performances
   */
  public measurePerformance(key: string, startTime: number): number {
    const endTime = performance.now();
    const duration = endTime - startTime;
    
    this.performanceMetrics.set(key, duration);
    
    // Log si le temps dépasse 2 secondes (objectif de performance)
    if (duration > 2000) {
      logger.warn('Performance warning', { key, duration: duration.toFixed(2) });
    }
    
    return duration;
  }

  /**
   * Obtient les métriques de performance
   */
  public getPerformanceMetrics(): Record<string, number> {
    return Object.fromEntries(this.performanceMetrics);
  }

  /**
   * Réinitialise les métriques de performance
   */
  public resetPerformanceMetrics(): void {
    this.performanceMetrics.clear();
  }

  /**
   * Optimise le rendu avec memoization
   */
  public memoize<T extends (...args: any[]) => any>(
    fn: T,
    keyGenerator?: (...args: Parameters<T>) => string
  ): T {
    const cache = new Map<string, ReturnType<T>>();
    
    return ((...args: Parameters<T>) => {
      const key = keyGenerator ? keyGenerator(...args) : JSON.stringify(args);
      
      if (cache.has(key)) {
        return cache.get(key);
      }
      
      const result = fn(...args);
      cache.set(key, result);
      
      // Limiter la taille du cache pour éviter les fuites mémoire
      if (cache.size > 100) {
        const firstKey = cache.keys().next().value;
        if (firstKey !== undefined) {
          cache.delete(firstKey);
        }
      }
      
      return result;
    }) as T;
  }

  /**
   * Nettoie les ressources
   */
  public cleanup(): void {
    // Annuler tous les debounce timers
    this.debounceTimers.forEach(timer => clearTimeout(timer));
    this.debounceTimers.clear();
    
    // Vider la queue de preload
    this.preloadQueue.clear();
    
    // Réinitialiser les métriques
    this.resetPerformanceMetrics();
  }

  /**
   * Utilitaire pour attendre un délai
   */
  private delay(ms: number): Promise<void> {
    return new Promise(resolve => setTimeout(resolve, ms));
  }

  /**
   * Vérifie si le navigateur supporte les optimisations avancées
   */
  public getCapabilities(): {
    supportsRequestIdleCallback: boolean;
    supportsIntersectionObserver: boolean;
    supportsPerformanceObserver: boolean;
  } {
    return {
      supportsRequestIdleCallback: 'requestIdleCallback' in window,
      supportsIntersectionObserver: 'IntersectionObserver' in window,
      supportsPerformanceObserver: 'PerformanceObserver' in window
    };
  }
}

// Instance singleton du service
export const performanceOptimizer = new PerformanceOptimizerService();