/**
 * Tests d'intégration pour le système i18n avec lazy loading et cache
 */

import { describe, it, expect, beforeEach, vi } from 'vitest';
import { get } from 'svelte/store';
import {
  TranslationDomain,
  loadDomainTranslations,
  clearTranslationCache,
  getCacheStats
} from '../lazy-loader';
import { translationCache as advancedCache, updateCacheStats } from '../translation-cache';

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

describe('i18n Integration Tests', () => {
  beforeEach(() => {
    clearTranslationCache();
    vi.clearAllMocks();
  });

  describe('Lazy Loading + Advanced Cache Integration', () => {
    it('should use advanced cache for subsequent loads', async () => {
      // Premier chargement - devrait utiliser l'import dynamique
      const firstLoad = await loadDomainTranslations(TranslationDomain.COMMON, 'fr');
      expect(firstLoad.actions.create).toBe('Créer');

      // Vérifier que l'entrée est dans le cache avancé
      const cachedData = advancedCache.get(TranslationDomain.COMMON, 'fr');
      expect(cachedData).toBeDefined();
      expect(cachedData!.actions.create).toBe('Créer');

      // Deuxième chargement - devrait utiliser le cache avancé
      const secondLoad = await loadDomainTranslations(TranslationDomain.COMMON, 'fr');
      expect(secondLoad).toBe(cachedData); // Même référence d'objet

      // Vérifier les statistiques de cache
      const stats = advancedCache.getStats();
      expect(stats.hits).toBeGreaterThanOrEqual(1); // Au moins un hit lors du deuxième chargement
      expect(stats.totalEntries).toBe(1);
    });

    it('should handle cache eviction gracefully', async () => {
      // Créer un cache avec une limite très petite
      const smallCache = new (advancedCache.constructor as any)({
        maxEntries: 1,
        enablePersistence: false
      });

      // Remplacer temporairement le cache global
      const originalGet = advancedCache.get;
      const originalSet = advancedCache.set;
      
      advancedCache.get = smallCache.get.bind(smallCache);
      advancedCache.set = smallCache.set.bind(smallCache);

      try {
        // Charger deux domaines différents
        await loadDomainTranslations(TranslationDomain.COMMON, 'fr');
        await loadDomainTranslations(TranslationDomain.COMMON, 'en');

        // Le premier devrait avoir été évincé
        const stats = smallCache.getStats();
        expect(stats.totalEntries).toBe(1);
        expect(stats.evictions).toBeGreaterThan(0);
      } finally {
        // Restaurer le cache original
        advancedCache.get = originalGet;
        advancedCache.set = originalSet;
      }
    });

    it('should maintain consistency between simple and advanced cache', async () => {
      // Charger des traductions
      await loadDomainTranslations(TranslationDomain.COMMON, 'fr');

      // Vérifier que les deux caches sont cohérents
      const advancedCacheData = advancedCache.get(TranslationDomain.COMMON, 'fr');
      const simpleCacheStats = getCacheStats();

      expect(advancedCacheData).toBeDefined();
      expect(simpleCacheStats.loadedDomains).toBeGreaterThan(0);
      expect(simpleCacheStats.domainsByLocale.fr).toContain('common');
    });

    it('should clear both caches when clearTranslationCache is called', async () => {
      // Charger des traductions
      await loadDomainTranslations(TranslationDomain.COMMON, 'fr');

      // Vérifier que les caches contiennent des données
      expect(advancedCache.has(TranslationDomain.COMMON, 'fr')).toBe(true);
      expect(getCacheStats().loadedDomains).toBeGreaterThan(0);

      // Vider les caches
      clearTranslationCache();

      // Vérifier que les deux caches sont vides
      expect(advancedCache.has(TranslationDomain.COMMON, 'fr')).toBe(false);
      expect(getCacheStats().loadedDomains).toBe(0);
    });
  });

  describe('Performance Optimization', () => {
    it('should load translations faster on subsequent calls', async () => {
      // Premier chargement (avec import dynamique)
      const start1 = performance.now();
      await loadDomainTranslations(TranslationDomain.COMMON, 'fr');
      const time1 = performance.now() - start1;

      // Deuxième chargement (depuis le cache)
      const start2 = performance.now();
      await loadDomainTranslations(TranslationDomain.COMMON, 'fr');
      const time2 = performance.now() - start2;

      // Le deuxième chargement devrait être significativement plus rapide
      expect(time2).toBeLessThan(time1 * 0.5); // Au moins 50% plus rapide
    });

    it('should handle concurrent loads efficiently', async () => {
      // Lancer plusieurs chargements en parallèle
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
      const stats = advancedCache.getStats();
      expect(stats.totalEntries).toBe(1);
    });
  });

  describe('Memory Management', () => {
    it('should track memory usage accurately', async () => {
      const initialStats = advancedCache.getStats();
      const initialSize = initialStats.totalSize;

      // Charger plusieurs domaines
      await loadDomainTranslations(TranslationDomain.COMMON, 'fr');
      await loadDomainTranslations(TranslationDomain.COMMON, 'en');

      const finalStats = advancedCache.getStats();
      
      // La taille du cache devrait avoir augmenté
      expect(finalStats.totalSize).toBeGreaterThan(initialSize);
      expect(finalStats.totalEntries).toBe(2);
    });

    it('should handle cache invalidation correctly', async () => {
      // Charger des traductions pour plusieurs locales
      await loadDomainTranslations(TranslationDomain.COMMON, 'fr');
      await loadDomainTranslations(TranslationDomain.COMMON, 'en');

      // Invalider une locale spécifique
      advancedCache.invalidateLocale('fr');

      // Vérifier que seule la locale française a été invalidée
      expect(advancedCache.has(TranslationDomain.COMMON, 'fr')).toBe(false);
      expect(advancedCache.has(TranslationDomain.COMMON, 'en')).toBe(true);
    });
  });

  describe('Error Handling', () => {
    it('should fallback gracefully when advanced cache fails', async () => {
      // Simuler une erreur dans le cache avancé
      const originalGet = advancedCache.get;
      advancedCache.get = vi.fn().mockImplementation(() => {
        throw new Error('Cache error');
      });

      try {
        // Le chargement devrait toujours fonctionner via le cache simple
        const result = await loadDomainTranslations(TranslationDomain.COMMON, 'fr');
        expect(result).toBeDefined();
        expect(result.actions.create).toBe('Créer');
      } finally {
        // Restaurer la méthode originale
        advancedCache.get = originalGet;
      }
    });

    it('should handle cache corruption gracefully', async () => {
      // Charger des traductions normalement
      await loadDomainTranslations(TranslationDomain.COMMON, 'fr');

      // Simuler une corruption du cache
      advancedCache.clear();

      // Le rechargement devrait fonctionner
      const result = await loadDomainTranslations(TranslationDomain.COMMON, 'fr');
      expect(result).toBeDefined();
      expect(result.actions.create).toBe('Créer');
    });
  });
});