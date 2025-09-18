/**
 * Tests pour le service d'initialisation robuste i18n
 */

import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import { get } from 'svelte/store';
import { 
  I18nInitializationService, 
  InitializationState,
  initializationState,
  initializationStats,
  isI18nReady,
  isInFallbackMode,
  waitForI18nReady
} from './initialization.service';

// Mocks
vi.mock('svelte-i18n', () => ({
  init: vi.fn(),
  register: vi.fn(),
  locale: { set: vi.fn(), subscribe: vi.fn(() => () => {}) },
  waitLocale: vi.fn().mockResolvedValue(undefined),
  _: { subscribe: vi.fn(() => () => {}) }
}));

vi.mock('./config', () => ({
  I18N_CONFIG: {
    defaultLocale: 'fr',
    fallbackLocale: 'fr',
    autoDetect: true,
    persistLocale: true,
    storageKey: 'locale'
  },
  SUPPORTED_LOCALES: [
    { code: 'fr', name: 'Français', enabled: true },
    { code: 'en', name: 'English', enabled: true }
  ],
  detectPreferredLocale: vi.fn().mockReturnValue('fr'),
  isSupportedLocale: vi.fn().mockReturnValue(true)
}));

vi.mock('./lazy-loader', () => ({
  preloadEssentialDomains: vi.fn().mockResolvedValue(undefined),
  loadDomainTranslations: vi.fn().mockResolvedValue({}),
  TranslationDomain: {
    COMMON: 'common',
    NAVIGATION: 'navigation'
  }
}));

vi.mock('./error-handler', () => ({
  translationErrorHandler: {
    keyExists: vi.fn().mockReturnValue(true)
  }
}));

vi.mock('./translator', () => ({
  t: { subscribe: vi.fn(() => () => {}) },
  translate: vi.fn(),
  hasTranslation: vi.fn().mockReturnValue(true),
  translateWithFallback: vi.fn(),
  translateMultiple: vi.fn(),
  formatNumber: vi.fn(),
  formatDate: vi.fn(),
  pluralize: vi.fn()
}));

vi.mock('./index', () => ({
  translationErrors: { update: vi.fn(), subscribe: vi.fn(() => () => {}) }
}));

// Mock localStorage
const localStorageMock = {
  getItem: vi.fn(),
  setItem: vi.fn(),
  removeItem: vi.fn(),
  clear: vi.fn()
};
Object.defineProperty(window, 'localStorage', {
  value: localStorageMock
});

describe('I18nInitializationService', () => {
  let service: I18nInitializationService;

  beforeEach(() => {
    // Réinitialiser les mocks
    vi.clearAllMocks();
    
    // Créer une nouvelle instance pour chaque test
    // @ts-ignore - Accès à la propriété privée pour les tests
    I18nInitializationService.instance = undefined;
    service = I18nInitializationService.getInstance();
    service.reset();
  });

  afterEach(() => {
    service.reset();
  });

  describe('getInstance', () => {
    it('should return a singleton instance', () => {
      const instance1 = I18nInitializationService.getInstance();
      const instance2 = I18nInitializationService.getInstance();
      
      expect(instance1).toBe(instance2);
    });

    it('should accept configuration options', () => {
      const config = { initTimeout: 5000 };
      const instance = I18nInitializationService.getInstance(config);
      
      expect(instance).toBeInstanceOf(I18nInitializationService);
    });
  });

  describe('initialize', () => {
    it('should initialize successfully with default configuration', async () => {
      await service.initialize();
      
      expect(get(initializationState)).toBe(InitializationState.READY);
      expect(service.isReady()).toBe(true);
      
      const stats = get(initializationStats);
      expect(stats.validationPassed).toBe(true);
      expect(stats.fallbackUsed).toBe(false);
    });

    it('should handle initialization errors and activate fallback mode', async () => {
      // Mock une erreur lors du préchargement
      const { preloadEssentialDomains } = await import('./lazy-loader');
      vi.mocked(preloadEssentialDomains).mockRejectedValueOnce(new Error('Network error'));

      await service.initialize();
      
      // Devrait être en mode fallback après plusieurs tentatives
      expect(get(initializationState)).toBe(InitializationState.FALLBACK_MODE);
      expect(get(isInFallbackMode)).toBe(true);
      
      const stats = get(initializationStats);
      expect(stats.fallbackUsed).toBe(true);
    });

    it('should not initialize multiple times simultaneously', async () => {
      const promise1 = service.initialize();
      const promise2 = service.initialize();
      
      await Promise.all([promise1, promise2]);
      
      expect(get(initializationState)).toBe(InitializationState.READY);
    });

    it('should persist locale when configured', async () => {
      await service.initialize();
      
      expect(localStorageMock.setItem).toHaveBeenCalledWith('locale', 'fr');
    });
  });

  describe('validation', () => {
    it('should validate essential keys exist', async () => {
      const { translationErrorHandler } = await import('./error-handler');
      vi.mocked(translationErrorHandler.keyExists).mockReturnValue(true);

      await service.initialize();
      
      expect(get(initializationStats).validationPassed).toBe(true);
    });

    it('should handle missing essential keys in non-strict mode', async () => {
      const { translationErrorHandler } = await import('./error-handler');
      vi.mocked(translationErrorHandler.keyExists).mockReturnValue(false);

      await service.initialize();
      
      // En mode non-strict, devrait quand même réussir
      expect(get(initializationState)).toBe(InitializationState.READY);
    });
  });

  describe('fallback mode', () => {
    it('should activate fallback mode on critical errors', async () => {
      // Mock une erreur critique
      const { init } = await import('svelte-i18n');
      vi.mocked(init).mockImplementationOnce(() => {
        throw new Error('Critical initialization error');
      });

      await service.initialize();
      
      expect(get(initializationState)).toBe(InitializationState.FALLBACK_MODE);
      expect(get(isInFallbackMode)).toBe(true);
      expect(localStorageMock.setItem).toHaveBeenCalledWith('i18n_fallback_mode', 'true');
    });
  });

  describe('retry mechanism', () => {
    it('should retry on transient errors', async () => {
      const { preloadEssentialDomains } = await import('./lazy-loader');
      
      // Premier appel échoue, deuxième réussit
      vi.mocked(preloadEssentialDomains)
        .mockRejectedValueOnce(new Error('Transient error'))
        .mockResolvedValueOnce(undefined);

      await service.initialize();
      
      expect(preloadEssentialDomains).toHaveBeenCalledTimes(2);
      expect(get(initializationState)).toBe(InitializationState.READY);
    });
  });

  describe('stores', () => {
    it('should update initialization state correctly', async () => {
      const states: InitializationState[] = [];
      
      const unsubscribe = initializationState.subscribe(state => {
        states.push(state);
      });

      await service.initialize();
      unsubscribe();
      
      expect(states).toContain(InitializationState.NOT_STARTED);
      expect(states).toContain(InitializationState.INITIALIZING);
      expect(states).toContain(InitializationState.PRELOADING_ESSENTIALS);
      expect(states).toContain(InitializationState.VALIDATING);
      expect(states).toContain(InitializationState.READY);
    });

    it('should update statistics during initialization', async () => {
      await service.initialize();
      
      const stats = get(initializationStats);
      expect(stats.startTime).toBeGreaterThan(0);
      expect(stats.endTime).toBeGreaterThan(stats.startTime);
      expect(stats.duration).toBeGreaterThan(0);
      expect(stats.currentLocale).toBe('fr');
    });
  });

  describe('waitForI18nReady', () => {
    it('should resolve when i18n is ready', async () => {
      const readyPromise = waitForI18nReady();
      
      // Initialiser en parallèle
      service.initialize();
      
      await expect(readyPromise).resolves.toBeUndefined();
    });

    it('should resolve immediately if already ready', async () => {
      await service.initialize();
      
      const readyPromise = waitForI18nReady();
      await expect(readyPromise).resolves.toBeUndefined();
    });
  });

  describe('error handling', () => {
    it('should collect errors during initialization', async () => {
      const { preloadEssentialDomains } = await import('./lazy-loader');
      vi.mocked(preloadEssentialDomains).mockRejectedValue(new Error('Test error'));

      await service.initialize();
      
      const stats = get(initializationStats);
      expect(stats.errors.length).toBeGreaterThan(0);
      expect(stats.errors[0].message).toContain('Test error');
    });
  });

  describe('configuration', () => {
    it('should respect custom timeout configuration', async () => {
      const customService = I18nInitializationService.getInstance({
        initTimeout: 100 // Très court timeout
      });

      const { waitLocale } = await import('svelte-i18n');
      vi.mocked(waitLocale).mockImplementation(() => 
        new Promise(resolve => setTimeout(resolve, 200)) // Plus long que le timeout
      );

      await customService.initialize();
      
      // Devrait être en mode fallback à cause du timeout
      expect(get(initializationState)).toBe(InitializationState.FALLBACK_MODE);
    });

    it('should respect custom essential keys configuration', async () => {
      const customKeys = ['custom.key1', 'custom.key2'];
      const customService = I18nInitializationService.getInstance({
        essentialKeys: customKeys
      });

      const { translationErrorHandler } = await import('./error-handler');
      const keyExistsSpy = vi.mocked(translationErrorHandler.keyExists);

      await customService.initialize();
      
      // Vérifier que les clés personnalisées ont été testées
      expect(keyExistsSpy).toHaveBeenCalledWith('custom.key1', 'fr');
      expect(keyExistsSpy).toHaveBeenCalledWith('custom.key2', 'fr');
    });
  });

  describe('reset', () => {
    it('should reset service state', async () => {
      await service.initialize();
      expect(get(initializationState)).toBe(InitializationState.READY);
      
      service.reset();
      
      expect(get(initializationState)).toBe(InitializationState.NOT_STARTED);
      expect(service.isReady()).toBe(false);
    });
  });
});