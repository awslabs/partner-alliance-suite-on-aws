/**
 * Service principal de gestion multi-langue
 * Coordonne tous les services i18n pour une expérience utilisateur complète
 */

import { writable, derived, get } from 'svelte/store';
import { browser } from '$app/environment';
import { 
  initializeI18nRobust, 
  isI18nReady, 
  isInFallbackMode,
  getCurrentLocale,
  getAvailableLocales
} from '$lib/i18n';
import { 
  languagePreferenceService, 
  initializeLanguagePreferences,
  type LanguageChangeEvent 
} from './language-preference.service';
import { fallbackService } from './fallback.service';
import { formTranslationService } from './form-translation.service';
import { 
  navigationConsistencyService, 
  initializeNavigationConsistency 
} from './navigation-consistency.service';

// Types
export interface MultiLanguageConfig {
  enablePreferences: boolean;
  enableFallbacks: boolean;
  enableFormTranslations: boolean;
  enableNavigationConsistency: boolean;
  enableRealTimeUpdates: boolean;
  enablePerformanceMonitoring: boolean;
}

export interface MultiLanguageState {
  initialized: boolean;
  ready: boolean;
  currentLocale: string;
  availableLocales: string[];
  fallbackMode: boolean;
  servicesStatus: {
    preferences: boolean;
    fallbacks: boolean;
    forms: boolean;
    navigation: boolean;
  };
  lastUpdate: string;
}

export interface PerformanceMetrics {
  initializationTime: number;
  languageChangeTime: number;
  translationCacheHits: number;
  translationCacheMisses: number;
  fallbacksUsed: number;
  totalTranslations: number;
}

// Stores
export const multiLanguageConfig = writable<MultiLanguageConfig>({
  enablePreferences: true,
  enableFallbacks: true,
  enableFormTranslations: true,
  enableNavigationConsistency: true,
  enableRealTimeUpdates: true,
  enablePerformanceMonitoring: true
});

export const multiLanguageState = writable<MultiLanguageState>({
  initialized: false,
  ready: false,
  currentLocale: 'fr',
  availableLocales: ['fr', 'en'],
  fallbackMode: false,
  servicesStatus: {
    preferences: false,
    fallbacks: false,
    forms: false,
    navigation: false
  },
  lastUpdate: new Date().toISOString()
});

export const performanceMetrics = writable<PerformanceMetrics>({
  initializationTime: 0,
  languageChangeTime: 0,
  translationCacheHits: 0,
  translationCacheMisses: 0,
  fallbacksUsed: 0,
  totalTranslations: 0
});

// Store dérivé pour l'état global
export const isMultiLanguageReady = derived(
  [multiLanguageState, isI18nReady],
  ([$state, $i18nReady]) => $state.initialized && $state.ready && $i18nReady
);

/**
 * Service principal de gestion multi-langue
 */
export class MultiLanguageService {
  private static instance: MultiLanguageService;
  private config: MultiLanguageConfig;
  private initialized = false;
  private initStartTime = 0;
  private eventListeners: ((event: LanguageChangeEvent) => void)[] = [];

  static getInstance(): MultiLanguageService {
    if (!MultiLanguageService.instance) {
      MultiLanguageService.instance = new MultiLanguageService();
    }
    return MultiLanguageService.instance;
  }

  constructor() {
    this.config = get(multiLanguageConfig);
    
    // Écouter les changements de configuration
    multiLanguageConfig.subscribe(newConfig => {
      this.config = newConfig;
    });
  }

  /**
   * Initialise le système multi-langue complet
   */
  async initialize(config?: Partial<MultiLanguageConfig>): Promise<void> {
    if (this.initialized) {
      console.log('🔄 Système multi-langue déjà initialisé');
      return;
    }

    this.initStartTime = Date.now();
    
    try {
      console.log('🚀 Initialisation du système multi-langue...');
      
      // Mettre à jour la configuration si fournie
      if (config) {
        multiLanguageConfig.update(current => ({ ...current, ...config }));
        this.config = get(multiLanguageConfig);
      }

      // 1. Initialiser le système i18n de base
      console.log('📚 Initialisation du système i18n de base...');
      await initializeI18nRobust();

      // 2. Initialiser les services selon la configuration
      const servicesStatus = {
        preferences: false,
        fallbacks: false,
        forms: false,
        navigation: false
      };

      // Service de préférences
      if (this.config.enablePreferences) {
        try {
          console.log('👤 Initialisation du service de préférences...');
          await initializeLanguagePreferences();
          servicesStatus.preferences = true;
          console.log('✅ Service de préférences initialisé');
        } catch (error) {
          console.error('❌ Erreur lors de l\'initialisation des préférences:', error);
        }
      }

      // Service de fallback (toujours activé pour la robustesse)
      try {
        console.log('🔄 Initialisation du service de fallback...');
        // Le service de fallback n'a pas besoin d'initialisation explicite
        servicesStatus.fallbacks = true;
        console.log('✅ Service de fallback prêt');
      } catch (error) {
        console.error('❌ Erreur lors de l\'initialisation du fallback:', error);
      }

      // Service de traduction des formulaires
      if (this.config.enableFormTranslations) {
        try {
          console.log('📝 Initialisation du service de formulaires...');
          // Le service de formulaires n'a pas besoin d'initialisation explicite
          servicesStatus.forms = true;
          console.log('✅ Service de formulaires prêt');
        } catch (error) {
          console.error('❌ Erreur lors de l\'initialisation des formulaires:', error);
        }
      }

      // Service de cohérence de navigation
      if (this.config.enableNavigationConsistency && browser) {
        try {
          console.log('🧭 Initialisation du service de navigation...');
          await initializeNavigationConsistency();
          servicesStatus.navigation = true;
          console.log('✅ Service de navigation initialisé');
        } catch (error) {
          console.error('❌ Erreur lors de l\'initialisation de la navigation:', error);
        }
      }

      // 3. Configurer les listeners d'événements
      if (this.config.enableRealTimeUpdates) {
        this.setupEventListeners();
      }

      // 4. Mettre à jour l'état
      const initializationTime = Date.now() - this.initStartTime;
      
      multiLanguageState.set({
        initialized: true,
        ready: true,
        currentLocale: getCurrentLocale(),
        availableLocales: getAvailableLocales().map(l => l.code),
        fallbackMode: get(isInFallbackMode),
        servicesStatus,
        lastUpdate: new Date().toISOString()
      });

      performanceMetrics.update(metrics => ({
        ...metrics,
        initializationTime
      }));

      this.initialized = true;
      
      console.log(`✅ Système multi-langue initialisé en ${initializationTime}ms`);
      console.log('📊 Services activés:', servicesStatus);

    } catch (error) {
      console.error('❌ Erreur lors de l\'initialisation du système multi-langue:', error);
      
      // Mettre à jour l'état d'erreur
      multiLanguageState.update(state => ({
        ...state,
        initialized: false,
        ready: false,
        lastUpdate: new Date().toISOString()
      }));
      
      throw error;
    }
  }

  /**
   * Configure les listeners d'événements
   */
  private setupEventListeners(): void {
    // Écouter les changements de langue
    languagePreferenceService.addChangeListener((event: LanguageChangeEvent) => {
      this.handleLanguageChange(event);
    });

    // Écouter les changements d'état i18n
    isI18nReady.subscribe(ready => {
      multiLanguageState.update(state => ({
        ...state,
        ready,
        lastUpdate: new Date().toISOString()
      }));
    });

    isInFallbackMode.subscribe(fallbackMode => {
      multiLanguageState.update(state => ({
        ...state,
        fallbackMode,
        lastUpdate: new Date().toISOString()
      }));
    });
  }

  /**
   * Gère un changement de langue
   */
  private handleLanguageChange(event: LanguageChangeEvent): void {
    const changeStartTime = Date.now();
    
    console.log(`🌐 Changement de langue détecté: ${event.from} → ${event.to}`);
    
    // Mettre à jour l'état
    multiLanguageState.update(state => ({
      ...state,
      currentLocale: event.to,
      lastUpdate: new Date().toISOString()
    }));

    // Mesurer les performances
    const changeTime = Date.now() - changeStartTime;
    performanceMetrics.update(metrics => ({
      ...metrics,
      languageChangeTime: changeTime
    }));

    // Notifier les listeners externes
    this.notifyLanguageChangeListeners(event);

    // Effacer les caches si nécessaire
    if (this.config.enableFormTranslations) {
      formTranslationService.clearCache();
    }

    if (this.config.enableFallbacks) {
      // Ne pas effacer complètement le cache de fallback pour les performances
      // fallbackService.clearCache();
    }

    console.log(`✅ Changement de langue traité en ${changeTime}ms`);
  }

  /**
   * Change la langue utilisateur
   */
  async changeLanguage(locale: string): Promise<void> {
    if (!this.initialized) {
      throw new Error('Le système multi-langue n\'est pas initialisé');
    }

    const changeStartTime = Date.now();
    
    try {
      console.log(`🔄 Changement de langue demandé: ${locale}`);
      
      if (this.config.enablePreferences) {
        await languagePreferenceService.changeLanguage(locale, true, 'user');
      } else {
        // Fallback si les préférences sont désactivées
        const { setLocale } = await import('$lib/i18n');
        await setLocale(locale);
      }
      
      const changeTime = Date.now() - changeStartTime;
      console.log(`✅ Langue changée en ${changeTime}ms`);
      
    } catch (error) {
      console.error(`❌ Erreur lors du changement de langue vers ${locale}:`, error);
      throw error;
    }
  }

  /**
   * Obtient l'état actuel du système
   */
  getState(): MultiLanguageState {
    return get(multiLanguageState);
  }

  /**
   * Obtient les métriques de performance
   */
  getPerformanceMetrics(): PerformanceMetrics {
    const baseMetrics = get(performanceMetrics);
    
    // Ajouter les métriques des services
    const fallbackStats = fallbackService.getDetailedStats();
    const formStats = formTranslationService.getStats();
    
    return {
      ...baseMetrics,
      fallbacksUsed: fallbackStats.performance.fallbacksUsed,
      totalTranslations: fallbackStats.performance.totalRequests,
      translationCacheHits: Math.max(0, fallbackStats.performance.totalRequests - fallbackStats.performance.fallbacksUsed),
      translationCacheMisses: fallbackStats.performance.fallbacksUsed
    };
  }

  /**
   * Obtient un rapport de santé du système
   */
  getHealthReport(): {
    overall: 'healthy' | 'degraded' | 'critical';
    services: Record<string, 'ok' | 'warning' | 'error'>;
    metrics: PerformanceMetrics;
    recommendations: string[];
  } {
    const state = this.getState();
    const metrics = this.getPerformanceMetrics();
    const recommendations: string[] = [];
    
    // Évaluer la santé des services
    const services: Record<string, 'ok' | 'warning' | 'error'> = {
      core: state.ready ? 'ok' : 'error',
      preferences: state.servicesStatus.preferences ? 'ok' : 'warning',
      fallbacks: state.servicesStatus.fallbacks ? 'ok' : 'error',
      forms: state.servicesStatus.forms ? 'ok' : 'warning',
      navigation: state.servicesStatus.navigation ? 'ok' : 'warning'
    };

    // Vérifier les métriques
    if (metrics.fallbacksUsed / Math.max(1, metrics.totalTranslations) > 0.1) {
      services.fallbacks = 'warning';
      recommendations.push('Taux de fallback élevé - vérifier les traductions manquantes');
    }

    if (metrics.languageChangeTime > 1000) {
      services.core = 'warning';
      recommendations.push('Temps de changement de langue élevé - optimiser les performances');
    }

    // Déterminer la santé globale
    const errorCount = Object.values(services).filter(s => s === 'error').length;
    const warningCount = Object.values(services).filter(s => s === 'warning').length;
    
    let overall: 'healthy' | 'degraded' | 'critical';
    if (errorCount > 0) {
      overall = 'critical';
    } else if (warningCount > 2) {
      overall = 'degraded';
    } else {
      overall = 'healthy';
    }

    return {
      overall,
      services,
      metrics,
      recommendations
    };
  }

  /**
   * Ajoute un listener pour les changements de langue
   */
  addLanguageChangeListener(listener: (event: LanguageChangeEvent) => void): void {
    this.eventListeners.push(listener);
  }

  /**
   * Supprime un listener pour les changements de langue
   */
  removeLanguageChangeListener(listener: (event: LanguageChangeEvent) => void): void {
    const index = this.eventListeners.indexOf(listener);
    if (index > -1) {
      this.eventListeners.splice(index, 1);
    }
  }

  /**
   * Notifie tous les listeners des changements de langue
   */
  private notifyLanguageChangeListeners(event: LanguageChangeEvent): void {
    this.eventListeners.forEach(listener => {
      try {
        listener(event);
      } catch (error) {
        console.error('❌ Erreur dans un listener de changement de langue:', error);
      }
    });
  }

  /**
   * Réinitialise le système
   */
  async reset(): Promise<void> {
    console.log('🔄 Réinitialisation du système multi-langue...');
    
    // Nettoyer les services
    if (this.config.enablePreferences) {
      languagePreferenceService.resetPreferences();
    }
    
    if (this.config.enableFallbacks) {
      fallbackService.clearCache();
      fallbackService.clearMissingTranslations();
    }
    
    if (this.config.enableFormTranslations) {
      formTranslationService.clearCache();
    }
    
    if (this.config.enableNavigationConsistency) {
      navigationConsistencyService.clearInconsistencyHistory();
    }

    // Réinitialiser l'état
    this.initialized = false;
    multiLanguageState.update(state => ({
      ...state,
      initialized: false,
      ready: false,
      servicesStatus: {
        preferences: false,
        fallbacks: false,
        forms: false,
        navigation: false
      },
      lastUpdate: new Date().toISOString()
    }));

    performanceMetrics.set({
      initializationTime: 0,
      languageChangeTime: 0,
      translationCacheHits: 0,
      translationCacheMisses: 0,
      fallbacksUsed: 0,
      totalTranslations: 0
    });

    console.log('✅ Système multi-langue réinitialisé');
  }
}

// Instance singleton
export const multiLanguageService = MultiLanguageService.getInstance();

// Fonctions utilitaires
export async function initializeMultiLanguage(config?: Partial<MultiLanguageConfig>): Promise<void> {
  return multiLanguageService.initialize(config);
}

export async function changeLanguage(locale: string): Promise<void> {
  return multiLanguageService.changeLanguage(locale);
}

export function getMultiLanguageState(): MultiLanguageState {
  return multiLanguageService.getState();
}

export function getMultiLanguageHealth() {
  return multiLanguageService.getHealthReport();
}

export function addMultiLanguageListener(listener: (event: LanguageChangeEvent) => void): void {
  multiLanguageService.addLanguageChangeListener(listener);
}

export function removeMultiLanguageListener(listener: (event: LanguageChangeEvent) => void): void {
  multiLanguageService.removeLanguageChangeListener(listener);
}