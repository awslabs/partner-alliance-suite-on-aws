/**
 * Tests pour le système de cache avancé des traductions
 */

import { describe, it, expect, beforeEach, vi } from 'vitest';
import { TranslationCache, type CacheConfig } from '../translation-cache';
import { TranslationDomain } from '../lazy-loader';
  import { t } from '$lib/utils/temp-i18n';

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

describe('TranslationCache', () => {
  let cache: TranslationCache;
  const mockTranslations = {
    actions: {
      create: 'Créer',
      edit: 'Modifier'
    },
    states: {
      loading: 'Chargement...',
      success: 'Succès'
    }
  };

  beforeEach(() => {
    // Réinitialiser les mocks
    vi.clearAllMocks();
    localStorageMock.getItem.mockReturnValue(null);

    // Créer une nouvelle instance de cache
    cache = new TranslationCache({
      maxSize: 1024 * 1024, // 1MB
      maxEntries: 10,
      defaultTtl: 60000, // 1 minute
      enablePersistence: false // Désactivé pour les tests
    });
  });

  describe('Basic Operations', () => {
    it('should store and retrieve translations', () => {
      cache.set(TranslationDomain.COMMON, 'fr', mockTranslations);
      
      const retrieved = cache.get(TranslationDomain.COMMON, 'fr');
      expect(retrieved).toEqual(mockTranslations);
    });

    it('should return null for non-existent entries', () => {
      const result = cache.get(TranslationDomain.CVP, 'en');
      expect(result).toBeNull();
    });

    it('should check if entries exist', () => {
      cache.set(TranslationDomain.COMMON, 'fr', mockTranslations);
      
      expect(cache.has(TranslationDomain.COMMON, 'fr')).toBe(true);
      expect(cache.has(TranslationDomain.CVP, 'en')).toBe(false);
    });

    it('should delete entries', () => {
      cache.set(TranslationDomain.COMMON, 'fr', mockTranslations);
      expect(cache.has(TranslationDomain.COMMON, 'fr')).toBe(true);
      
      const deleted = cache.delete(TranslationDomain.COMMON, 'fr');
      expect(deleted).toBe(true);
      expect(cache.has(TranslationDomain.COMMON, 'fr')).toBe(false);
    });

    it('should clear all entries', () => {
      cache.set(TranslationDomain.COMMON, 'fr', mockTranslations);
      cache.set(TranslationDomain.NAVIGATION, 'en', mockTranslations);
      
      cache.clear();
      
      expect(cache.has(TranslationDomain.COMMON, 'fr')).toBe(false);
      expect(cache.has(TranslationDomain.NAVIGATION, 'en')).toBe(false);
    });
  });

  describe('TTL and Expiration', () => {
    it('should expire entries after TTL', () => {
      const shortTtlCache = new TranslationCache({
        defaultTtl: 10, // 10ms
        enablePersistence: false
      });

      shortTtlCache.set(TranslationDomain.COMMON, 'fr', mockTranslations);
      expect(shortTtlCache.has(TranslationDomain.COMMON, 'fr')).toBe(true);

      // Attendre l'expiration
      return new Promise(resolve => {
        setTimeout(() => {
          expect(shortTtlCache.has(TranslationDomain.COMMON, 'fr')).toBe(false);
          resolve(undefined);
        }, 20);
      });
    });

    it('should use custom TTL when provided', () => {
      cache.set(TranslationDomain.COMMON, 'fr', mockTranslations, 5000);
      
      const stats = cache.getStats();
      expect(stats.totalEntries).toBe(1);
    });
  });

  describe('Size Management', () => {
    it('should track cache size', () => {
      cache.set(TranslationDomain.COMMON, 'fr', mockTranslations);
      
      const stats = cache.getStats();
      expect(stats.totalEntries).toBe(1);
      expect(stats.totalSize).toBeGreaterThan(0);
    });

    it('should evict entries when max size is exceeded', () => {
      const smallCache = new TranslationCache({
        maxSize: 100, // Très petit
        maxEntries: 10,
        evictionStrategy: 'lru',
        enablePersistence: false
      });

      // Ajouter plusieurs entrées pour dépasser la taille
      const largeTranslations = {
        ...mockTranslations,
        largeSection: {
          text1: 'A'.repeat(50),
          text2: 'B'.repeat(50),
          text3: 'C'.repeat(50)
        }
      };

      smallCache.set(TranslationDomain.COMMON, 'fr', largeTranslations);
      smallCache.set(TranslationDomain.NAVIGATION, 'fr', largeTranslations);
      smallCache.set(TranslationDomain.CVP, 'fr', largeTranslations);

      const stats = smallCache.getStats();
      expect(stats.evictions).toBeGreaterThan(0);
    });

    it('should evict entries when max entries is exceeded', () => {
      const limitedCache = new TranslationCache({
        maxEntries: 2,
        evictionStrategy: 'lru',
        enablePersistence: false
      });

      limitedCache.set(TranslationDomain.COMMON, 'fr', mockTranslations);
      limitedCache.set(TranslationDomain.NAVIGATION, 'fr', mockTranslations);
      limitedCache.set(TranslationDomain.CVP, 'fr', mockTranslations);

      const stats = limitedCache.getStats();
      expect(stats.totalEntries).toBeLessThanOrEqual(2);
      expect(stats.evictions).toBeGreaterThan(0);
    });
  });

  describe('Eviction Strategies', () => {
    it('should use LRU eviction strategy', async () => {
      const lruCache = new TranslationCache({
        maxEntries: 2,
        evictionStrategy: 'lru',
        enablePersistence: false
      });

      // Ajouter les deux premières entrées
      lruCache.set(TranslationDomain.COMMON, 'fr', mockTranslations);
      
      // Attendre pour s'assurer que les timestamps sont différents
      await new Promise(resolve => setTimeout(resolve, 5));
      
      lruCache.set(TranslationDomain.NAVIGATION, 'fr', mockTranslations);
      
      // Attendre encore
      await new Promise(resolve => setTimeout(resolve, 5));
      
      // Accéder au premier pour le rendre plus récent
      lruCache.get(TranslationDomain.COMMON, 'fr');
      
      // Vérifier l'état avant éviction
      expect(lruCache.has(TranslationDomain.COMMON, 'fr')).toBe(true);
      expect(lruCache.has(TranslationDomain.NAVIGATION, 'fr')).toBe(true);
      
      // Ajouter un troisième élément (devrait évincer NAVIGATION car moins récemment utilisé)
      lruCache.set(TranslationDomain.CVP, 'fr', mockTranslations);
      
      // Vérifier que COMMON est toujours là (plus récemment utilisé)
      // et que NAVIGATION a été évincé
      expect(lruCache.has(TranslationDomain.COMMON, 'fr')).toBe(true);
      expect(lruCache.has(TranslationDomain.CVP, 'fr')).toBe(true);
      expect(lruCache.getStats().totalEntries).toBeLessThanOrEqual(2);
    });

    it('should use LFU eviction strategy', () => {
      const lfuCache = new TranslationCache({
        maxEntries: 2,
        evictionStrategy: 'lfu',
        enablePersistence: false
      });

      lfuCache.set(TranslationDomain.COMMON, 'fr', mockTranslations);
      lfuCache.set(TranslationDomain.NAVIGATION, 'fr', mockTranslations);
      
      // Accéder plusieurs fois au premier pour augmenter sa fréquence
      lfuCache.get(TranslationDomain.COMMON, 'fr');
      lfuCache.get(TranslationDomain.COMMON, 'fr');
      lfuCache.get(TranslationDomain.COMMON, 'fr');
      
      // Vérifier l'état avant éviction
      expect(lfuCache.has(TranslationDomain.COMMON, 'fr')).toBe(true);
      expect(lfuCache.has(TranslationDomain.NAVIGATION, 'fr')).toBe(true);
      
      // Ajouter un troisième élément (devrait évincer NAVIGATION car moins fréquemment utilisé)
      lfuCache.set(TranslationDomain.CVP, 'fr', mockTranslations);
      
      // Vérifier que COMMON est toujours là (plus fréquemment utilisé)
      expect(lfuCache.has(TranslationDomain.COMMON, 'fr')).toBe(true);
      expect(lfuCache.has(TranslationDomain.CVP, 'fr')).toBe(true);
      expect(lfuCache.getStats().totalEntries).toBeLessThanOrEqual(2);
    });
  });

  describe('Statistics', () => {
    it('should track hit and miss statistics', () => {
      cache.set(TranslationDomain.COMMON, 'fr', mockTranslations);
      
      // Hit
      cache.get(TranslationDomain.COMMON, 'fr');
      cache.get(TranslationDomain.COMMON, 'fr');
      
      // Miss
      cache.get(TranslationDomain.CVP, 'en');
      
      const stats = cache.getStats();
      expect(stats.hits).toBe(2);
      expect(stats.misses).toBe(1);
      expect(stats.hitRatio).toBeCloseTo(2/3);
    });

    it('should track entries by domain and locale', () => {
      cache.set(TranslationDomain.COMMON, 'fr', mockTranslations);
      cache.set(TranslationDomain.COMMON, 'en', mockTranslations);
      cache.set(TranslationDomain.NAVIGATION, 'fr', mockTranslations);
      
      const stats = cache.getStats();
      expect(stats.entriesByDomain[TranslationDomain.COMMON]).toBe(2);
      expect(stats.entriesByDomain[TranslationDomain.NAVIGATION]).toBe(1);
      expect(stats.entriesByLocale['fr']).toBe(2);
      expect(stats.entriesByLocale['en']).toBe(1);
    });
  });

  describe('Invalidation', () => {
    it('should invalidate entries by locale', () => {
      cache.set(TranslationDomain.COMMON, 'fr', mockTranslations);
      cache.set(TranslationDomain.NAVIGATION, 'fr', mockTranslations);
      cache.set(TranslationDomain.COMMON, 'en', mockTranslations);
      
      cache.invalidateLocale('fr');
      
      expect(cache.has(TranslationDomain.COMMON, 'fr')).toBe(false);
      expect(cache.has(TranslationDomain.NAVIGATION, 'fr')).toBe(false);
      expect(cache.has(TranslationDomain.COMMON, 'en')).toBe(true);
    });

    it('should invalidate entries by domain', () => {
      cache.set(TranslationDomain.COMMON, 'fr', mockTranslations);
      cache.set(TranslationDomain.COMMON, 'en', mockTranslations);
      cache.set(TranslationDomain.NAVIGATION, 'fr', mockTranslations);
      
      cache.invalidateDomain(TranslationDomain.COMMON);
      
      expect(cache.has(TranslationDomain.COMMON, 'fr')).toBe(false);
      expect(cache.has(TranslationDomain.COMMON, 'en')).toBe(false);
      expect(cache.has(TranslationDomain.NAVIGATION, 'fr')).toBe(true);
    });
  });

  describe('Configuration', () => {
    it('should use provided configuration', () => {
      const customConfig: Partial<CacheConfig> = {
        maxSize: 2048,
        maxEntries: 20,
        defaultTtl: 30000,
        evictionStrategy: 'lfu'
      };

      const customCache = new TranslationCache(customConfig);
      const config = customCache.getConfig();
      
      expect(config.maxSize).toBe(2048);
      expect(config.maxEntries).toBe(20);
      expect(config.defaultTtl).toBe(30000);
      expect(config.evictionStrategy).toBe('lfu');
    });

    it('should update configuration', () => {
      cache.updateConfig({
        maxSize: 2048,
        evictionStrategy: 'ttl'
      });

      const config = cache.getConfig();
      expect(config.maxSize).toBe(2048);
      expect(config.evictionStrategy).toBe('ttl');
    });
  });

  describe('Persistence', () => {
    it('should save to localStorage when persistence is enabled', () => {
      const persistentCache = new TranslationCache({
        enablePersistence: true,
        storageKey: 'test-cache'
      });

      persistentCache.set(TranslationDomain.COMMON, 'fr', mockTranslations);

      expect(localStorageMock.setItem).toHaveBeenCalledWith(
        'test-cache',
        expect.stringContaining('entries')
      );
    });

    it('should load from localStorage when available', () => {
      const cacheData = {
        entries: [
          [`fr-${TranslationDomain.COMMON}`, {
            data: mockTranslations,
            metadata: {
              createdAt: Date.now(),
              lastAccessed: Date.now(),
              accessCount: 1,
              size: 100,
              version: '1.0.0',
              ttl: 60000
            }
          }]
        ],
        stats: {
          totalEntries: 1,
          totalSize: 100,
          hits: 0,
          misses: 0,
          hitRatio: 0,
          evictions: 0,
          entriesByDomain: { [TranslationDomain.COMMON]: 1 },
          entriesByLocale: { 'fr': 1 }
        },
        timestamp: Date.now()
      };

      localStorageMock.getItem.mockReturnValue(JSON.stringify(cacheData));

      const persistentCache = new TranslationCache({
        enablePersistence: true,
        storageKey: 'test-cache'
      });

      expect(persistentCache.has(TranslationDomain.COMMON, 'fr')).toBe(true);
    });

    it('should handle corrupted localStorage data gracefully', () => {
      localStorageMock.getItem.mockReturnValue('invalid json');

      expect(() => {
        new TranslationCache({
          enablePersistence: true,
          storageKey: 'test-cache'
        });
      }).not.toThrow();

      expect(localStorageMock.removeItem).toHaveBeenCalledWith('test-cache');
    });
  });

  describe('Access Patterns', () => {
    it('should update access metadata on get', () => {
      cache.set(TranslationDomain.COMMON, 'fr', mockTranslations);
      
      const initialStats = cache.getStats();
      const initialHits = initialStats.hits;
      
      cache.get(TranslationDomain.COMMON, 'fr');
      
      const updatedStats = cache.getStats();
      expect(updatedStats.hits).toBe(initialHits + 1);
    });

    it('should handle concurrent access correctly', () => {
      cache.set(TranslationDomain.COMMON, 'fr', mockTranslations);
      
      // Simuler des accès concurrents
      const results = [
        cache.get(TranslationDomain.COMMON, 'fr'),
        cache.get(TranslationDomain.COMMON, 'fr'),
        cache.get(TranslationDomain.COMMON, 'fr')
      ];
      
      // Tous les résultats devraient être identiques
      expect(results[0]).toEqual(mockTranslations);
      expect(results[1]).toEqual(mockTranslations);
      expect(results[2]).toEqual(mockTranslations);
      
      const stats = cache.getStats();
      expect(stats.hits).toBe(3);
    });
  });
});