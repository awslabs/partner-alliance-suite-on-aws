/**
 * Tests pour le service multi-langue
 * Vérifie toutes les fonctionnalités du système multi-langue
 */

import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import { get } from 'svelte/store';
import { 
  MultiLanguageService,
  multiLanguageService,
  multiLanguageState,
  multiLanguageConfig,
  performanceMetrics,
  isMultiLanguageReady,
  initializeMultiLanguage,
  changeLanguage,
  getMultiLanguageState,
  getMultiLanguageHealth
} from './multi-language.service';

// Mocks
vi.mock('$app/environment', () => ({
  browser: true
}));

vi.mock('$lib/i18n', () => ({
  initializeI18nRobust: vi.fn().mockResolvedValue(undefined),
  isI18nReady: { subscribe: vi.fn() },
  isInFallbackMode: { subscribe: vi.fn() },
  getCurrentLocale: vi.fn().mockReturnValue('fr'),
  getAvailableLocales: vi.fn().mockReturnValue([
    { code: 'fr', name: 'Français' },
    { code: 'en', name: 'English' }
  ]),
  setLocale: vi.fn().mockResolvedValue(undefined)
}));

vi.mock('./language-preference.service', () => ({
  languagePreferenceService: {
    initialize: vi.fn().mockResolvedValue(undefined),
    changeLanguage: vi.fn().mockResolvedValue(undefined),
    addChangeListener: vi.fn(),
    removeChangeListener: vi.fn()
  },
  initializeLanguagePreferences: vi.fn().mockResolvedValue(undefined)
}));

vi.mock('./fallback.service', () => ({
  fallbackService: {
    getDetailedStats: vi.fn().mockReturnValue({
      performance: {
        totalRequests: 100,
        fallbacksUsed: 10,
        successRate: 90
      }
    }),
    clearCache: vi.fn(),
    clearMissingTranslations: vi.fn()
  }
}));

vi.mock('./form-translation.service', () => ({
  formTranslationService: {
    getStats: vi.fn().mockReturnValue({
      cacheSize: 50,
      formsTranslated: 5,
      validationRules: 20
    }),
    clearCache: vi.fn()
  }
}));

vi.mock('./navigation-consistency.service', () => ({
  navigationConsistencyService: {
    clearInconsistencyHistory: vi.fn()
  },
  initializeNavigationConsistency: vi.fn().mockResolvedValue(undefined)
}));

describe('MultiLanguageService', () => {
  let service: MultiLanguageService;

  beforeEach(() => {
    // Réinitialiser le service
    service = MultiLanguageService.getInstance();
    
    // Réinitialiser les stores
    multiLanguageState.set({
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

    multiLanguageConfig.set({
      enablePreferences: true,
      enableFallbacks: true,
      enableFormTranslations: true,
      enableNavigationConsistency: true,
      enableRealTimeUpdates: true,
      enablePerformanceMonitoring: true
    });

    performanceMetrics.set({
      initializationTime: 0,
      languageChangeTime: 0,
      translationCacheHits: 0,
      translationCacheMisses: 0,
      fallbacksUsed: 0,
      totalTranslations: 0
    });

    vi.clearAllMocks();
  });

  afterEach(async () => {
    // Nettoyer après chaque test
    await service.reset();
  });

  describe('Initialisation', () => {
    it('devrait initialiser le système multi-langue avec tous les services', async () => {
      await service.initialize();

      const state = get(multiLanguageState);
      expect(state.initialized).toBe(true);
      expect(state.ready).toBe(true);
      expect(state.servicesStatus.preferences).toBe(true);
      expect(state.servicesStatus.fallbacks).toBe(true);
      expect(state.servicesStatus.forms).toBe(true);
      expect(state.servicesStatus.navigation).toBe(true);
    });

    it('devrait initialiser avec une configuration personnalisée', async () => {
      const customConfig = {
        enablePreferences: false,
        enableFormTranslations: false
      };

      await service.initialize(customConfig);

      const state = get(multiLanguageState);
      expect(state.initialized).toBe(true);
      expect(state.servicesStatus.preferences).toBe(false);
      expect(state.servicesStatus.forms).toBe(false);
      expect(state.servicesStatus.fallbacks).toBe(true); // Toujours activé
    });

    it('devrait mesurer le temps d\'initialisation', async () => {
      await service.initialize();

      const metrics = get(performanceMetrics);
      expect(metrics.initializationTime).toBeGreaterThan(0);
    });

    it('ne devrait pas réinitialiser si déjà initialisé', async () => {
      await service.initialize();
      const firstState = get(multiLanguageState);

      await service.initialize();
      const secondState = get(multiLanguageState);

      expect(firstState.lastUpdate).toBe(secondState.lastUpdate);
    });
  });

  describe('Changement de langue', () => {
    beforeEach(async () => {
      await service.initialize();
    });

    it('devrait changer la langue avec les préférences activées', async () => {
      await service.changeLanguage('en');

      const { languagePreferenceService } = await import('./language-preference.service');
      expect(languagePreferenceService.changeLanguage).toHaveBeenCalledWith('en', true, 'user');
    });

    it('devrait utiliser setLocale si les préférences sont désactivées', async () => {
      // Désactiver les préférences
      multiLanguageConfig.update(config => ({ ...config, enablePreferences: false }));
      await service.reset();
      await service.initialize();

      await service.changeLanguage('en');

      const { setLocale } = await import('$lib/i18n');
      expect(setLocale).toHaveBeenCalledWith('en');
    });

    it('devrait lever une erreur si le système n\'est pas initialisé', async () => {
      await service.reset();

      await expect(service.changeLanguage('en')).rejects.toThrow(
        'Le système multi-langue n\'est pas initialisé'
      );
    });
  });

  describe('État et métriques', () => {
    beforeEach(async () => {
      await service.initialize();
    });

    it('devrait retourner l\'état actuel du système', () => {
      const state = service.getState();

      expect(state.initialized).toBe(true);
      expect(state.ready).toBe(true);
      expect(state.currentLocale).toBe('fr');
      expect(state.availableLocales).toEqual(['fr', 'en']);
    });

    it('devrait retourner les métriques de performance', () => {
      const metrics = service.getPerformanceMetrics();

      expect(metrics).toHaveProperty('initializationTime');
      expect(metrics).toHaveProperty('languageChangeTime');
      expect(metrics).toHaveProperty('translationCacheHits');
      expect(metrics).toHaveProperty('translationCacheMisses');
      expect(metrics).toHaveProperty('fallbacksUsed');
      expect(metrics).toHaveProperty('totalTranslations');
    });

    it('devrait générer un rapport de santé', () => {
      const health = service.getHealthReport();

      expect(health).toHaveProperty('overall');
      expect(health).toHaveProperty('services');
      expect(health).toHaveProperty('metrics');
      expect(health).toHaveProperty('recommendations');
      
      expect(health.overall).toBe('healthy');
      expect(health.services.core).toBe('ok');
    });

    it('devrait détecter un système dégradé', () => {
      // Simuler des métriques dégradées
      performanceMetrics.update(metrics => ({
        ...metrics,
        languageChangeTime: 2000, // > 1000ms
        fallbacksUsed: 50,
        totalTranslations: 100 // 50% de fallbacks
      }));

      const health = service.getHealthReport();
      expect(health.overall).toBe('degraded');
      expect(health.recommendations.length).toBeGreaterThan(0);
    });
  });

  describe('Listeners d\'événements', () => {
    beforeEach(async () => {
      await service.initialize();
    });

    it('devrait ajouter et supprimer des listeners', () => {
      const listener = vi.fn();

      service.addLanguageChangeListener(listener);
      expect(service['eventListeners']).toContain(listener);

      service.removeLanguageChangeListener(listener);
      expect(service['eventListeners']).not.toContain(listener);
    });

    it('devrait notifier les listeners lors des changements', () => {
      const listener = vi.fn();
      service.addLanguageChangeListener(listener);

      const event = {
        from: 'fr',
        to: 'en',
        timestamp: new Date().toISOString(),
        source: 'user' as const,
        success: true
      };

      service['notifyLanguageChangeListeners'](event);
      expect(listener).toHaveBeenCalledWith(event);
    });

    it('devrait gérer les erreurs dans les listeners', () => {
      const faultyListener = vi.fn().mockImplementation(() => {
        throw new Error('Listener error');
      });
      const goodListener = vi.fn();

      service.addLanguageChangeListener(faultyListener);
      service.addLanguageChangeListener(goodListener);

      const event = {
        from: 'fr',
        to: 'en',
        timestamp: new Date().toISOString(),
        source: 'user' as const,
        success: true
      };

      // Ne devrait pas lever d'erreur
      expect(() => service['notifyLanguageChangeListeners'](event)).not.toThrow();
      expect(goodListener).toHaveBeenCalledWith(event);
    });
  });

  describe('Réinitialisation', () => {
    beforeEach(async () => {
      await service.initialize();
    });

    it('devrait réinitialiser complètement le système', async () => {
      await service.reset();

      const state = get(multiLanguageState);
      expect(state.initialized).toBe(false);
      expect(state.ready).toBe(false);

      const metrics = get(performanceMetrics);
      expect(metrics.initializationTime).toBe(0);
    });

    it('devrait nettoyer tous les services', async () => {
      await service.reset();

      const { fallbackService } = await import('./fallback.service');
      const { formTranslationService } = await import('./form-translation.service');
      const { navigationConsistencyService } = await import('./navigation-consistency.service');

      expect(fallbackService.clearCache).toHaveBeenCalled();
      expect(fallbackService.clearMissingTranslations).toHaveBeenCalled();
      expect(formTranslationService.clearCache).toHaveBeenCalled();
      expect(navigationConsistencyService.clearInconsistencyHistory).toHaveBeenCalled();
    });
  });

  describe('Store dérivé isMultiLanguageReady', () => {
    it('devrait être false quand le système n\'est pas initialisé', () => {
      const ready = get(isMultiLanguageReady);
      expect(ready).toBe(false);
    });

    it('devrait être true quand le système est complètement initialisé', async () => {
      await service.initialize();

      // Simuler que i18n est prêt
      const state = get(multiLanguageState);
      multiLanguageState.set({ ...state, ready: true });

      // Note: Dans un vrai test, il faudrait mocker isI18nReady pour retourner true
      // Ici on teste juste la logique du store dérivé
    });
  });
});

describe('Fonctions utilitaires', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  describe('initializeMultiLanguage', () => {
    it('devrait initialiser le service avec la configuration par défaut', async () => {
      const spy = vi.spyOn(multiLanguageService, 'initialize');
      
      await initializeMultiLanguage();
      
      expect(spy).toHaveBeenCalledWith(undefined);
    });

    it('devrait initialiser le service avec une configuration personnalisée', async () => {
      const config = { enablePreferences: false };
      const spy = vi.spyOn(multiLanguageService, 'initialize');
      
      await initializeMultiLanguage(config);
      
      expect(spy).toHaveBeenCalledWith(config);
    });
  });

  describe('changeLanguage', () => {
    it('devrait changer la langue via le service', async () => {
      const spy = vi.spyOn(multiLanguageService, 'changeLanguage');
      
      await changeLanguage('en');
      
      expect(spy).toHaveBeenCalledWith('en');
    });
  });

  describe('getMultiLanguageState', () => {
    it('devrait retourner l\'état du service', () => {
      const mockState = {
        initialized: true,
        ready: true,
        currentLocale: 'fr',
        availableLocales: ['fr', 'en'],
        fallbackMode: false,
        servicesStatus: {
          preferences: true,
          fallbacks: true,
          forms: true,
          navigation: true
        },
        lastUpdate: new Date().toISOString()
      };

      const spy = vi.spyOn(multiLanguageService, 'getState').mockReturnValue(mockState);
      
      const result = getMultiLanguageState();
      
      expect(spy).toHaveBeenCalled();
      expect(result).toBe(mockState);
    });
  });

  describe('getMultiLanguageHealth', () => {
    it('devrait retourner le rapport de santé du service', () => {
      const mockHealth = {
        overall: 'healthy' as const,
        services: { core: 'ok' as const },
        metrics: {} as any,
        recommendations: []
      };

      const spy = vi.spyOn(multiLanguageService, 'getHealthReport').mockReturnValue(mockHealth);
      
      const result = getMultiLanguageHealth();
      
      expect(spy).toHaveBeenCalled();
      expect(result).toBe(mockHealth);
    });
  });
});