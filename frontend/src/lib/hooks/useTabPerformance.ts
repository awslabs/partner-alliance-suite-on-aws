import { writable, derived, get } from 'svelte/store';
// import { browser } from '$app/environment'; // TODO: Add proper SvelteKit setup
import { logger } from '$lib/utils/logger';
  import { t } from '$lib/utils/temp-i18n';

// Types
export interface TabPerformanceOptions {
  businessPlanId?: string;
  enablePreloading?: boolean;
  preloadDelay?: number;
  cacheTimeout?: number;
  enableMemoization?: boolean;
  maxRetries?: number;
  retryDelay?: number;
  debounceDelay?: number;
  performanceTarget?: number;
}

export interface PerformanceMetrics {
  loadTime: number;
  cacheHit: boolean;
  retryCount: number;
  timestamp: number;
}

export interface TabPerformanceState {
  isLoading: boolean;
  loadingProgress: number;
  estimatedTime: number;
  currentMetrics: Record<string, number>;
  preloadStatus: Record<string, 'idle' | 'loading' | 'loaded' | 'error'>;
  metrics: Record<string, PerformanceMetrics>;
  preloadedTabs: Set<string>;
  memoizedResults: Map<string, any>;
  errors: Record<string, string>;
}

const DEFAULT_OPTIONS = {
  businessPlanId: '',
  enablePreloading: true,
  preloadDelay: 500,
  cacheTimeout: 300000, // 5 minutes
  enableMemoization: true,
  maxRetries: 3,
  retryDelay: 1000,
  debounceDelay: 300,
  performanceTarget: 2000
};

/**
 * Hook pour optimiser les performances des onglets Business Plan
 */
export function useTabPerformance(options: any = {}): any {
  const config = { ...DEFAULT_OPTIONS, ...options };
  
  // État initial
  const initialState: TabPerformanceState = {
    isLoading: false,
    loadingProgress: 0,
    estimatedTime: 0,
    currentMetrics: {},
    preloadStatus: {},
    metrics: {},
    preloadedTabs: new Set(),
    memoizedResults: new Map(),
    errors: {}
  };
  
  const state = writable(initialState);
  
  // Timers et cleanup
  const timers = new Set<NodeJS.Timeout>();
  const abortControllers = new Map<string, AbortController>();
  
  // Cleanup function
  const cleanup = () => {
    timers.forEach(timer => clearTimeout(timer));
    timers.clear();
    abortControllers.forEach(controller => controller.abort());
    abortControllers.clear();
  };
  
  // Setup cleanup only in browser environment
  if (typeof window !== 'undefined') {
    try {
      import('svelte').then(({ onDestroy }) => {
        onDestroy(cleanup);
      }).catch(() => {
        // Ignore les erreurs d'import en environnement de test
      });
    } catch (error) {
      // Ignore les erreurs en environnement de test
    }
  }
  
  /**
   * Mesure les performances d'une opération
   */
  async function measureOperation<T>(
    key: string,
    operation: () => Promise<T>,
    options: { useCache?: boolean; retries?: number } = {}
  ): Promise<T> {
    const startTime = performance.now();
    const { useCache = true, retries = config.maxRetries } = options;
    
    // Marquer comme en cours de chargement
    state.update(s => ({ ...s, isLoading: true, errors: { ...s.errors, [key]: '' } }));
    
    try {
      const result = await operation();
      const loadTime = performance.now() - startTime;
      
      // Enregistrer les métriques
      state.update(s => ({
        ...s,
        isLoading: false,
        currentMetrics: {
          ...s.currentMetrics,
          [key]: loadTime
        },
        metrics: {
          ...s.metrics,
          [key]: {
            loadTime,
            cacheHit: false,
            retryCount: 0,
            timestamp: startTime
          }
        }
      }));
      
      return result;
    } catch (error) {
      state.update(s => ({
        ...s,
        isLoading: false,
        errors: {
          ...s.errors,
          [key]: (error as Error)?.message || 'Unknown error'
        }
      }));
      
      throw error;
    }
  }
  
  /**
   * Précharge les données d'un onglet
   */
  async function preloadTab(
    tabKey: string,
    loadFunction: () => Promise<any>,
    priority?: string
  ): Promise<void> {
    if (!config.enablePreloading || get(state).preloadedTabs.has(tabKey)) {
      return;
    }
    
    try {
      state.update(s => ({
        ...s,
        preloadStatus: { ...s.preloadStatus, [tabKey]: 'loading' }
      }));
      
      await measureOperation(`preload_${tabKey}`, loadFunction, { useCache: true });
      
      state.update(s => {
        const newPreloaded = new Set(s.preloadedTabs);
        newPreloaded.add(tabKey);
        return { 
          ...s, 
          preloadedTabs: newPreloaded,
          preloadStatus: { ...s.preloadStatus, [tabKey]: 'loaded' }
        };
      });
    } catch (error) {
      state.update(s => ({
        ...s,
        preloadStatus: { ...s.preloadStatus, [tabKey]: 'error' }
      }));
      logger.warn("Warning");
    }
  }
  
  /**
   * Préchargement intelligent basé sur la priorité
   */
  async function smartPreload(
    currentTab: string,
    availableTabs: string[],
    loadFunctions: Record<string, () => Promise<any>>
  ): Promise<void> {
    if (!config.enablePreloading) return;
    
    // Trier par priorité
    const sortedTabs = availableTabs
      .filter(tab => tab !== currentTab);
    
    // Précharger avec délais échelonnés
    for (const [index, tab] of sortedTabs.entries()) {
      const delay = config.preloadDelay * (index + 1);
      
      const timer = setTimeout(() => {
        preloadTab(tab, loadFunctions[tab]);
        timers.delete(timer);
      }, delay);
      
      timers.add(timer);
    }
  }
  
  /**
   * Suit les transitions entre onglets
   */
  function trackTabTransition(fromTab: string, toTab: string): void {
    const timestamp = performance.now();
    
    state.update(s => ({
      ...s,
      metrics: {
        ...s.metrics,
        [`transition_${fromTab}_to_${toTab}`]: {
          loadTime: 0, // Sera mis à jour lors du chargement
          cacheHit: s.preloadedTabs.has(toTab),
          retryCount: 0,
          timestamp
        }
      }
    }));
  }
  
  /**
   * Complète une transition d'onglet
   */
  function completeTabTransition(fromTab?: string, toTab?: string): void {
    if (!fromTab || !toTab) return;
    
    const transitionKey = `transition_${fromTab}_to_${toTab}`;
    const currentMetrics = get(state).metrics[transitionKey];
    
    if (currentMetrics) {
      const loadTime = performance.now() - currentMetrics.timestamp;
      
      state.update(s => ({
        ...s,
        loadingProgress: 100,
        currentMetrics: {
          ...s.currentMetrics,
          [transitionKey]: loadTime
        },
        metrics: {
          ...s.metrics,
          [transitionKey]: {
            ...currentMetrics,
            loadTime
          }
        }
      }));
    }
  }
  
  /**
   * Estime le temps de chargement d'un onglet
   */
  function estimateLoadingTime(tabKey: string): number {
    const currentState = get(state);
    
    // Si préchargé, temps quasi-instantané
    if (currentState.preloadedTabs.has(tabKey)) {
      return 50; // 50ms
    }
    
    // Basé sur les métriques historiques
    const historicalMetrics = Object.values(currentState.metrics)
      .filter(m => !m.cacheHit)
      .map(m => m.loadTime);
    
    if (historicalMetrics.length > 0) {
      const average = historicalMetrics.reduce((a, b) => a + b, 0) / historicalMetrics.length;
      return Math.round(average);
    }
    
    // Estimation par défaut
    return 1000; // 1 seconde
  }
  
  /**
   * Mémorise une fonction
   */
  function memoize<T extends (...args: any[]) => any>(
    fn: T,
    keyGenerator?: (...args: Parameters<T>) => string
  ): T {
    if (!config.enableMemoization) {
      return fn;
    }
    
    const cache = new Map<string, { result: ReturnType<T>; timestamp: number }>();
    
    return ((...args: Parameters<T>): ReturnType<T> => {
      const key = keyGenerator ? keyGenerator(...args) : JSON.stringify(args);
      const now = performance.now();
      
      const cached = cache.get(key);
      if (cached && (now - cached.timestamp) < config.cacheTimeout) {
        return cached.result;
      }
      
      const result = fn(...args);
      cache.set(key, { result, timestamp: now });
      
      return result;
    }) as T;
  }
  
  /**
   * Calcule les métriques de performance
   */
  const performanceMetrics = derived(state, $state => {
    const metrics = Object.values($state.metrics);
    
    if (metrics.length === 0) {
      return {
        averageLoadTime: 0,
        cacheHitRate: 0,
        totalOperations: 0,
        errorRate: 0,
        isPerformant: true,
        slowestOperation: 0
      };
    }
    
    const totalLoadTime = metrics.reduce((sum, m) => sum + m.loadTime, 0);
    const cacheHits = metrics.filter(m => m.cacheHit).length;
    const errors = Object.values($state.errors).filter(e => e).length;
    const avgLoadTime = Math.round(totalLoadTime / metrics.length);
    
    return {
      averageLoadTime: avgLoadTime,
      cacheHitRate: Math.round((cacheHits / metrics.length) * 100),
      totalOperations: metrics.length,
      errorRate: Math.round((errors / metrics.length) * 100),
      isPerformant: avgLoadTime < config.performanceTarget,
      slowestOperation: Math.max(...metrics.map(m => m.loadTime), 0)
    };
  });
  
  /**
   * Vérifie si un onglet est préchargé
   */
  function isTabPreloaded(tabKey: string): boolean {
    return get(state).preloadedTabs.has(tabKey);
  }
  
  /**
   * Fournit des recommandations de performance
   */
  function getPerformanceRecommendations(): string[] {
    const metrics = get(performanceMetrics);
    const recommendations: string[] = [];
    
    if (metrics.averageLoadTime > 2000) {
      recommendations.push(t('states.considerezActiverLePrechargementPourAmeliorerLesTempsDeChargement'));
    }
    
    if (metrics.cacheHitRate < 50) {
      recommendations.push(t('common.leTauxDeCacheEstFaibleVerifiezLaConfigurationDuCache'));
    }
    
    if (metrics.errorRate > 10) {
      recommendations.push('Taux d\'erreur élevé - optimiser la gestion des erreurs');
    }
    
    return recommendations;
  }

  /**
   * Debounce une fonction de changement d'onglet
   */
  function debouncedTabChange(
    tabId: string,
    changeFunction: (tabId: string) => Promise<void>
  ): () => void {
    let timeoutId: NodeJS.Timeout;
    
    return () => {
      clearTimeout(timeoutId);
      timeoutId = setTimeout(() => changeFunction(tabId), config.debounceDelay);
      timers.add(timeoutId);
    };
  }

  /**
   * Démarre une transition d'onglet
   */
  function startTabTransition(fromTab: string, toTab: string): void {
    trackTabTransition(fromTab, toTab);
    state.update(s => ({ ...s, loadingProgress: 30, estimatedTime: estimateLoadingTime(toTab) }));
  }

  /**
   * Met à jour le progrès de chargement
   */
  function updateLoadingProgress(progress: number): void {
    state.update(s => ({ ...s, loadingProgress: progress }));
  }

  /**
   * Nettoie manuellement les ressources
   */
  function destroy(): void {
    cleanup();
  }
  
  // Store pour les transitions (pour compatibilité avec les tests)
  const transitionState = writable<any>(null);
  
  return {
    // Stores
    state,
    performanceMetrics,
    transitionState,
    
    // Méthodes principales
    measureOperation,
    preloadTab,
    smartPreload,
    trackTabTransition,
    completeTabTransition,
    estimateLoadingTime,
    memoize,
    
    // Méthodes de transition
    debouncedTabChange,
    startTabTransition,
    updateLoadingProgress,
    
    // Utilitaires
    isTabPreloaded,
    getPerformanceRecommendations,
    destroy
  };
}