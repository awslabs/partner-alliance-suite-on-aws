/**
 * Tests pour le système de lazy loading des traductions
 */

import { describe, it, expect, beforeEach, vi } from 'vitest';
import { get } from 'svelte/store';
import {
  TranslationDomain,
  loadDomainTranslations,
  loadMultipleDomains,
  preloadEssentialDomains,
  loadTranslationsForRoute,
  clearTranslationCache,
  getCacheStats,
  getDomainTranslation,
  translationCache,
  loadedDomains,
  isDomainLoaded
} from '../lazy-loader';

// Mock des imports dynamiques
vi.mock('../locales/domains/fr/common.json', () => ({
  default: {
    actions: {
      create: 'Créer',
      edit: 'Modifier',
      delete: 'Supprimer'
    },
    states: {
      loading: 'Chargement...',
      success: 'Succès'
    }
  }
}));

vi.mock('../locales/domains/en/common.json', () => ({
  default: {
    actions: {
      create: 'Create',
      edit: 'Edit',
      delete: 'Delete'
    },
    states: {
      loading: 'Loading...',
      success: 'Success'
    }
  }
}));

vi.mock('../locales/domains/fr/navigation.json', () => ({
  default: {
    main: {
      dashboard: 'Tableau de bord',
      portfolio: 'Portfolio'
    },
    breadcrumbs: {
      dashboard: 'Tableau de bord',
      detail: 'Détail'
    }
  }
}));

vi.mock('../locales/domains/en/navigation.json', () => ({
  default: {
    main: {
      dashboard: 'Dashboard',
      portfolio: 'Portfolio'
    },
    breadcrumbs: {
      dashboard: 'Dashboard',
      detail: 'Detail'
    }
  }
}));

vi.mock('../locales/domains/fr/cvp.json', () => ({
  default: {
    title: 'Proposition de Valeur Client (CVP)',
    create: 'Nouvelle CVP',
    fields: {
      name: 'Nom de la CVP',
      description: 'Description'
    }
  }
}));

vi.mock('../locales/domains/fr/dashboard.json', () => ({
  default: {
    title: 'Tableau de bord',
    subtitle: 'Vos outils de gestion',
    metrics: {
      cvp: {
        title: 'CVP',
        description: 'Développez vos propositions de valeur client'
      }
    }
  }
}));

vi.mock('../locales/domains/en/dashboard.json', () => ({
  default: {
    title: 'Dashboard',
    subtitle: 'Your management tools',
    metrics: {
      cvp: {
        title: 'CVP',
        description: 'Develop your customer value propositions'
      }
    }
  }
}));

describe('Lazy Loading System', () => {
  beforeEach(() => {
    // Nettoyer le cache avant chaque test
    clearTranslationCache();
    vi.clearAllMocks();
  });

  describe('loadDomainTranslations', () => {
    it('should load domain translations successfully', async () => {
      const translations = await loadDomainTranslations(TranslationDomain.COMMON, 'fr');
      
      expect(translations).toBeDefined();
      expect(translations.actions).toBeDefined();
      expect(translations.actions.create).toBe('Créer');
      expect(translations.states.loading).toBe('Chargement...');
    });

    it('should cache loaded translations', async () => {
      // Premier chargement
      await loadDomainTranslations(TranslationDomain.COMMON, 'fr');
      
      // Vérifier que le domaine est marqué comme chargé
      const isLoaded = get(isDomainLoaded)(TranslationDomain.COMMON, 'fr');
      expect(isLoaded).toBe(true);
      
      // Vérifier le cache
      const cache = get(translationCache);
      expect(cache.fr).toBeDefined();
      expect(cache.fr[TranslationDomain.COMMON]).toBeDefined();
    });

    it('should return cached translations on subsequent calls', async () => {
      // Premier chargement
      const firstLoad = await loadDomainTranslations(TranslationDomain.COMMON, 'fr');
      
      // Deuxième chargement (devrait utiliser le cache)
      const secondLoad = await loadDomainTranslations(TranslationDomain.COMMON, 'fr');
      
      expect(firstLoad).toBe(secondLoad);
    });

    it('should load different locales separately', async () => {
      const frTranslations = await loadDomainTranslations(TranslationDomain.COMMON, 'fr');
      const enTranslations = await loadDomainTranslations(TranslationDomain.COMMON, 'en');
      
      expect(frTranslations.actions.create).toBe('Créer');
      expect(enTranslations.actions.create).toBe('Create');
    });
  });

  describe('loadMultipleDomains', () => {
    it('should load multiple domains in parallel', async () => {
      const domains = [TranslationDomain.COMMON, TranslationDomain.NAVIGATION];
      const results = await loadMultipleDomains(domains, 'fr');
      
      expect(results[TranslationDomain.COMMON]).toBeDefined();
      expect(results[TranslationDomain.NAVIGATION]).toBeDefined();
      expect(results[TranslationDomain.COMMON].actions.create).toBe('Créer');
      expect(results[TranslationDomain.NAVIGATION].main.dashboard).toBe('Tableau de bord');
    });
  });

  describe('preloadEssentialDomains', () => {
    it('should preload common and navigation domains', async () => {
      await preloadEssentialDomains('fr');
      
      const cache = get(translationCache);
      expect(cache.fr[TranslationDomain.COMMON]).toBeDefined();
      expect(cache.fr[TranslationDomain.NAVIGATION]).toBeDefined();
    });
  });

  describe('loadTranslationsForRoute', () => {
    it('should load appropriate domains for CVP route', async () => {
      await loadTranslationsForRoute('/dashboard/cvp', 'fr');
      
      const cache = get(translationCache);
      expect(cache.fr[TranslationDomain.COMMON]).toBeDefined();
      expect(cache.fr[TranslationDomain.NAVIGATION]).toBeDefined();
      expect(cache.fr[TranslationDomain.CVP]).toBeDefined();
    });

    it('should load only essential domains for dashboard route', async () => {
      await loadTranslationsForRoute('/dashboard', 'fr');
      
      const cache = get(translationCache);
      expect(cache.fr[TranslationDomain.COMMON]).toBeDefined();
      expect(cache.fr[TranslationDomain.NAVIGATION]).toBeDefined();
      expect(cache.fr[TranslationDomain.DASHBOARD]).toBeDefined();
    });
  });

  describe('getDomainTranslation', () => {
    it('should retrieve specific translation from loaded domain', async () => {
      await loadDomainTranslations(TranslationDomain.COMMON, 'fr');
      
      const translation = getDomainTranslation(TranslationDomain.COMMON, 'actions.create', 'fr');
      expect(translation).toBe('Créer');
    });

    it('should return null for non-existent key', async () => {
      await loadDomainTranslations(TranslationDomain.COMMON, 'fr');
      
      const translation = getDomainTranslation(TranslationDomain.COMMON, 'nonexistent.key', 'fr');
      expect(translation).toBeNull();
    });

    it('should return null for non-loaded domain', () => {
      const translation = getDomainTranslation(TranslationDomain.CVP, 'title', 'fr');
      expect(translation).toBeNull();
    });

    it('should handle nested keys correctly', async () => {
      await loadDomainTranslations(TranslationDomain.CVP, 'fr');
      
      const translation = getDomainTranslation(TranslationDomain.CVP, 'fields.name', 'fr');
      expect(translation).toBe('Nom de la CVP');
    });
  });

  describe('getCacheStats', () => {
    it('should return correct cache statistics', async () => {
      await loadDomainTranslations(TranslationDomain.COMMON, 'fr');
      await loadDomainTranslations(TranslationDomain.NAVIGATION, 'en');
      
      const stats = getCacheStats();
      
      expect(stats.totalDomains).toBeGreaterThan(0);
      expect(stats.loadedDomains).toBe(2);
      expect(stats.cacheSize).toBe(2);
      expect(stats.domainsByLocale.fr).toContain('common');
      expect(stats.domainsByLocale.en).toContain('navigation');
    });
  });

  describe('clearTranslationCache', () => {
    it('should clear all cached translations', async () => {
      await loadDomainTranslations(TranslationDomain.COMMON, 'fr');
      
      let cache = get(translationCache);
      expect(Object.keys(cache).length).toBeGreaterThan(0);
      
      clearTranslationCache();
      
      cache = get(translationCache);
      expect(Object.keys(cache).length).toBe(0);
      
      const loaded = get(loadedDomains);
      expect(loaded.size).toBe(0);
    });
  });

  describe('Error Handling', () => {
    it('should handle missing domain files gracefully', async () => {
      // Mock d'un domaine qui n'existe pas
      vi.doMock('../locales/domains/fr/nonexistent.json', () => {
        throw new Error('Module not found');
      });

      await expect(
        loadDomainTranslations('nonexistent' as TranslationDomain, 'fr')
      ).rejects.toThrow();
    });
  });

  describe('Concurrent Loading', () => {
    it('should handle concurrent loading of same domain', async () => {
      // Lancer plusieurs chargements du même domaine en parallèle
      const promises = [
        loadDomainTranslations(TranslationDomain.COMMON, 'fr'),
        loadDomainTranslations(TranslationDomain.COMMON, 'fr'),
        loadDomainTranslations(TranslationDomain.COMMON, 'fr')
      ];
      
      const results = await Promise.all(promises);
      
      // Tous les résultats devraient être identiques
      expect(results[0]).toBe(results[1]);
      expect(results[1]).toBe(results[2]);
      
      // Le domaine ne devrait être chargé qu'une seule fois
      const cache = get(translationCache);
      expect(cache.fr[TranslationDomain.COMMON]).toBeDefined();
    });
  });
});