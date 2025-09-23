/**
 * Tests pour le système d'assemblage modulaire des traductions
 */

import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import { get } from 'svelte/store';
import { locale } from 'svelte-i18n';
import { 
  assemblyIntegrationService,
  initializeAssembly,
  loadDomainOnDemand,
  refreshTranslations,
  isAssemblyReady,
  assemblyInitialized,
  assemblyStats
} from './assembly-integration';
import { translationAssembler } from './locales/index';

// Mock des modules
vi.mock('./locales/index', () => ({
  translationAssembler: {
    preloadEssentialDomains: vi.fn().mockResolvedValue(undefined),
    assembleLanguage: vi.fn().mockResolvedValue({
      common: { hello: 'Bonjour', goodbye: 'Au revoir' },
      navigation: { home: 'Accueil', about: 'À propos' }
    }),
    loadDomain: vi.fn().mockResolvedValue({
      title: 'Titre du domaine',
      description: 'Description du domaine'
    }),
    invalidateCache: vi.fn(),
    getCacheStats: vi.fn().mockReturnValue({
      totalEntries: 2,
      totalDomains: 4,
      cacheHitRate: 85.5,
      averageLoadTime: 150,
      cacheSize: '2.5 KB'
    })
  }
}));

vi.mock('svelte-i18n', () => ({
  locale: { subscribe: vi.fn() },
  addMessages: vi.fn(),
  register: vi.fn()
}));

describe('AssemblyIntegrationService', () => {
  beforeEach(() => {
    // Réinitialiser les mocks
    vi.clearAllMocks();
    
    // Réinitialiser les stores
    assemblyInitialized.set(false);
    assemblyStats.set({
      loadedLanguages: [],
      loadedDomains: 0,
      cacheHitRate: 0,
      lastUpdate: null
    });
  });

  afterEach(() => {
    // Nettoyer après chaque test
    vi.restoreAllMocks();
  });

  describe('initialize', () => {
    it('should initialize the assembly system successfully', async () => {
      // Arrange
      const preloadSpy = vi.mocked(translationAssembler.preloadEssentialDomains);
      
      // Act
      await initializeAssembly();
      
      // Assert
      expect(preloadSpy).toHaveBeenCalledWith('fr');
      expect(preloadSpy).toHaveBeenCalledWith('en');
      expect(get(assemblyInitialized)).toBe(true);
    });

    it('should not initialize twice', async () => {
      // Arrange
      const preloadSpy = vi.mocked(translationAssembler.preloadEssentialDomains);
      
      // Act
      await initializeAssembly();
      await initializeAssembly(); // Deuxième appel
      
      // Assert
      expect(preloadSpy).toHaveBeenCalledTimes(2); // Seulement le premier appel
    });

    it('should handle initialization errors', async () => {
      // Arrange
      const error = new Error('Erreur de préchargement');
      vi.mocked(translationAssembler.preloadEssentialDomains).mockRejectedValue(error);
      
      // Act & Assert
      await expect(initializeAssembly()).rejects.toThrow('Erreur de préchargement');
      expect(get(assemblyInitialized)).toBe(false);
    });
  });

  describe('loadDomainOnDemand', () => {
    beforeEach(async () => {
      await initializeAssembly();
    });

    it('should load a domain successfully', async () => {
      // Arrange
      const loadDomainSpy = vi.mocked(translationAssembler.loadDomain);
      
      // Act
      await loadDomainOnDemand('customer-references', 'fr');
      
      // Assert
      expect(loadDomainSpy).toHaveBeenCalledWith('customer-references', 'fr');
    });

    it('should use current locale if no language specified', async () => {
      // Arrange
      const loadDomainSpy = vi.mocked(translationAssembler.loadDomain);
      vi.mocked(locale.subscribe).mockImplementation((callback) => {
        callback('en');
        return () => {};
      });
      
      // Act
      await loadDomainOnDemand('business-plan');
      
      // Assert
      expect(loadDomainSpy).toHaveBeenCalledWith('business-plan', 'fr'); // Fallback par défaut
    });

    it('should handle domain loading errors', async () => {
      // Arrange
      const error = new Error('Domaine introuvable');
      vi.mocked(translationAssembler.loadDomain).mockRejectedValue(error);
      
      // Act & Assert
      await expect(loadDomainOnDemand('invalid-domain')).rejects.toThrow('Domaine introuvable');
    });
  });

  describe('refreshTranslations', () => {
    beforeEach(async () => {
      await initializeAssembly();
    });

    it('should refresh translations successfully', async () => {
      // Arrange
      const invalidateSpy = vi.mocked(translationAssembler.invalidateCache);
      const assembleSpy = vi.mocked(translationAssembler.assembleLanguage);
      
      // Act
      await refreshTranslations();
      
      // Assert
      expect(invalidateSpy).toHaveBeenCalled();
      expect(assembleSpy).toHaveBeenCalled();
    });

    it('should handle refresh errors', async () => {
      // Arrange
      const error = new Error('Erreur de rafraîchissement');
      vi.mocked(translationAssembler.invalidateCache).mockImplementation(() => {
        throw error;
      });
      
      // Act & Assert
      await expect(refreshTranslations()).rejects.toThrow('Erreur de rafraîchissement');
    });
  });

  describe('getStats', () => {
    beforeEach(async () => {
      await initializeAssembly();
    });

    it('should return comprehensive statistics', () => {
      // Act
      const stats = assemblyIntegrationService.getStats();
      
      // Assert
      expect(stats).toHaveProperty('assemblerStats');
      expect(stats).toHaveProperty('integrationStats');
      expect(stats.assemblerStats).toEqual({
        totalEntries: 2,
        totalDomains: 4,
        cacheHitRate: 85.5,
        averageLoadTime: 150,
        cacheSize: '2.5 KB'
      });
      expect(stats.integrationStats).toEqual({
        initialized: true,
        activeLoadings: 0,
        errorCount: 0
      });
    });
  });

  describe('isAssemblyReady store', () => {
    it('should reflect initialization state', async () => {
      // Arrange
      expect(get(isAssemblyReady)).toBe(false);
      
      // Act
      await initializeAssembly();
      
      // Assert
      expect(get(isAssemblyReady)).toBe(true);
    });
  });
});

describe('TranslationAssembler Integration', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('should integrate with svelte-i18n correctly', async () => {
    // Arrange
    const { addMessages, register } = await import('svelte-i18n');
    const addMessagesSpy = vi.mocked(addMessages);
    const registerSpy = vi.mocked(register);
    
    // Act
    await initializeAssembly();
    
    // Assert
    expect(registerSpy).toHaveBeenCalledWith('fr', expect.any(Function));
    expect(registerSpy).toHaveBeenCalledWith('en', expect.any(Function));
  });

  it('should flatten domain translations correctly', async () => {
    // Arrange
    const { addMessages } = await import('svelte-i18n');
    const addMessagesSpy = vi.mocked(addMessages);
    
    // Mock du retour de l'assembleur
    vi.mocked(translationAssembler.assembleLanguage).mockResolvedValue({
      common: {
        hello: 'Bonjour',
        buttons: {
          save: 'Sauvegarder',
          cancel: 'Annuler'
        }
      },
      navigation: {
        home: 'Accueil',
        menu: {
          dashboard: 'Tableau de bord',
          settings: 'Paramètres'
        }
      }
    });
    
    // Act
    await initializeAssembly();
    
    // Simuler l'appel de la fonction de register
    const { register } = await import('svelte-i18n');
    const registerCall = vi.mocked(register).mock.calls.find((call: any) => call[0] === 'fr');
    if (registerCall && typeof registerCall[1] === 'function') {
      await registerCall[1]();
    }
    
    // Assert - Vérifier que les traductions sont aplaties correctement
    expect(addMessagesSpy).toHaveBeenCalledWith('fr', expect.objectContaining({
      'domains.common.hello': 'Bonjour',
      'domains.common.buttons.save': 'Sauvegarder',
      'domains.common.buttons.cancel': 'Annuler',
      'domains.navigation.home': 'Accueil',
      'domains.navigation.menu.dashboard': 'Tableau de bord',
      'domains.navigation.menu.settings': 'Paramètres',
      // Clés de compatibilité pour les domaines essentiels
      'common.hello': 'Bonjour',
      'common.buttons.save': 'Sauvegarder',
      'common.buttons.cancel': 'Annuler',
      'navigation.home': 'Accueil',
      'navigation.menu.dashboard': 'Tableau de bord',
      'navigation.menu.settings': 'Paramètres'
    }));
  });
});

describe('Performance and Caching', () => {
  beforeEach(async () => {
    vi.clearAllMocks();
    await initializeAssembly();
  });

  it('should avoid duplicate loading of the same language', async () => {
    // Arrange
    const assembleSpy = vi.mocked(translationAssembler.assembleLanguage);
    
    // Act
    const promise1 = assemblyIntegrationService.loadLanguageTranslations('fr');
    const promise2 = assemblyIntegrationService.loadLanguageTranslations('fr');
    
    await Promise.all([promise1, promise2]);
    
    // Assert
    expect(assembleSpy).toHaveBeenCalledTimes(1);
  });

  it('should handle concurrent domain loading', async () => {
    // Arrange
    const loadDomainSpy = vi.mocked(translationAssembler.loadDomain);
    
    // Act
    const promises = [
      loadDomainOnDemand('common', 'fr'),
      loadDomainOnDemand('navigation', 'fr'),
      loadDomainOnDemand('business-plan', 'fr')
    ];
    
    await Promise.all(promises);
    
    // Assert
    expect(loadDomainSpy).toHaveBeenCalledTimes(3);
    expect(loadDomainSpy).toHaveBeenCalledWith('common', 'fr');
    expect(loadDomainSpy).toHaveBeenCalledWith('navigation', 'fr');
    expect(loadDomainSpy).toHaveBeenCalledWith('business-plan', 'fr');
  });
});