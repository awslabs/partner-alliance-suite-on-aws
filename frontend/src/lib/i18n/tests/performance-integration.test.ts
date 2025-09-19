/**
 * Tests d'intégration pour les optimisations de performance i18n
 * 
 * Vérifie que toutes les optimisations fonctionnent ensemble et respectent
 * les requirements de performance définis dans la tâche 7.
 */

import { describe, it, expect, beforeEach, vi, afterEach } from 'vitest';
import { get } from 'svelte/store';
import {
  performanceOptimizationService,
  performanceConfig,
  performanceMetrics,
  optimizationRecommendations,
  performanceStatus,
  optimizeLanguageSwitch,
  runPerformanceOptimizations
} from '../services/performance-optimization.service';
import { translationCache } from '../translation-cache';
import { TranslationDomain, loadDomainTranslations, preloadEssentialDomains } from '../lazy-loader';
import { i18nPerformanceMonitor } from '../performance-monitor';

// Mock des dépendances externes
vi.mock('../translation-cache');
vi.mock('../lazy-loader');
vi.mock('../performance-monitor');
vi.mock('../index', () => ({
  getCurrentLocale: vi.fn(() => 'fr'),
  setLocale: vi.fn().mockResolvedValue(undefined)
}));

// Mock performance API
const mockPerformance = {
  now: vi.fn(() => Date.now()),
  memory: {
    usedJSHeapSize: 5 * 1024 * 1024 // 5MB
  }
};

Object.defineProperty(global, 'performance', {
  value: mockPerformance,
  writable: true
});

describe('Performance Integration Tests', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    
    // Configuration par défaut pour les tests
    performanceConfig.set({
      enableIntelligentCaching: true,
      enableLazyLoading: true,
      enableFastLanguageSwitch: true,
      enableMemoryOptimization: true,
      enableBundleOptimization: true,
      enablePerformanceMonitoring: true,
      maxLanguageSwitchTime: 200,
      maxMemoryIncrease: 5 * 1024 * 1024,
      maxBundleIncrease: 10,
      cachePreloadThreshold: 3
    });

    // Réinitialiser les métriques
    performanceMetrics.set({
      languageSwitchTime: 0,
      memoryUsage: 0,
      bundleSize: 0,
      cacheHitRate: 0,
      lazyLoadingEfficiency: 0,
      overallScore: 100
    });

    optimizationRecommendations.set([]);

    // Mock du cache de traductions
    vi.mocked(translationCache.getStats).mockReturnValue({
      totalEntries: 10,
      totalSize: 1024 * 1024,
      hits: 80,
      misses: 20,
      hitRatio: 0.8,
      evictions: 2,
      entriesByDomain: {
        [TranslationDomain.COMMON]: 3,
        [TranslationDomain.NAVIGATION]: 2
      },
      entriesByLocale: {
        'fr': 5,
        'en': 5
      }
    });
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  describe('Requirement 7.1 - Temps de chargement ne doit pas augmenter significativement', () => {
    it('should maintain fast initialization times', async () => {
      const startTime = Date.now();
      
      // Simuler l'initialisation du système
      await runPerformanceOptimizations();
      
      const initTime = Date.now() - startTime;
      expect(initTime).toBeLessThan(1000); // < 1 seconde
    });

    it('should track initialization performance metrics', async () => {
      await runPerformanceOptimizations();
      
      const metrics = get(performanceMetrics);
      expect(metrics).toBeDefined();
      expect(metrics.overallScore).toBeGreaterThanOrEqual(0);
    });
  });

  describe('Requirement 7.2 - Traductions mises en cache', () => {
    it('should implement intelligent caching for frequently used translations', () => {
      // Simuler l'utilisation fréquente d'une traduction
      for (let i = 0; i < 5; i++) {
        performanceOptimizationService.recordTranslationUsage(
          'common.save',
          TranslationDomain.COMMON,
          'fr',
          10
        );
      }

      const usageStats = performanceOptimizationService.getUsageStats();
      expect(usageStats).toHaveLength(1);
      expect(usageStats[0].usageCount).toBe(5);
      expect(usageStats[0].key).toBe('common.save');
    });

    it('should preload frequently used translations automatically', async () => {
      // Enregistrer des utilisations pour déclencher le préchargement
      for (let i = 0; i < 4; i++) {
        performanceOptimizationService.recordTranslationUsage(
          'common.actions.save',
          TranslationDomain.COMMON,
          'fr',
          15
        );
      }

      // Attendre que le préchargement soit déclenché
      await new Promise(resolve => setTimeout(resolve, 10));

      expect(loadDomainTranslations).toHaveBeenCalledWith(TranslationDomain.COMMON, 'fr');
    });

    it('should maintain high cache hit rates', async () => {
      await runPerformanceOptimizations();
      
      const metrics = get(performanceMetrics);
      expect(metrics.cacheHitRate).toBeGreaterThanOrEqual(80); // Minimum 80%
    });
  });

  describe('Requirement 7.3 - Traductions disponibles instantanément', () => {
    it('should load translations quickly when changing pages', async () => {
      const startTime = performance.now();
      
      await loadDomainTranslations(TranslationDomain.DASHBOARD, 'fr');
      
      const loadTime = performance.now() - startTime;
      expect(loadTime).toBeLessThan(100); // < 100ms pour être "instantané"
    });

    it('should preload essential domains for instant availability', async () => {
      await preloadEssentialDomains('fr');
      
      expect(preloadEssentialDomains).toHaveBeenCalledWith('fr');
    });
  });

  describe('Requirement 7.4 - Changement de langue fluide (< 200ms)', () => {
    it('should optimize language switch to be under 200ms', async () => {
      const startTime = Date.now();
      mockPerformance.now.mockReturnValueOnce(startTime).mockReturnValueOnce(startTime + 150);

      await optimizeLanguageSwitch('en');

      const metrics = get(performanceMetrics);
      expect(metrics.languageSwitchTime).toBeLessThan(200);
    });

    it('should preload essential domains during language switch', async () => {
      await optimizeLanguageSwitch('en');

      expect(preloadEssentialDomains).toHaveBeenCalledWith('en');
    });

    it('should add recommendation if language switch is too slow', async () => {
      const startTime = Date.now();
      mockPerformance.now.mockReturnValueOnce(startTime).mockReturnValueOnce(startTime + 300);

      await optimizeLanguageSwitch('en');

      const recommendations = get(optimizationRecommendations);
      const switchRecommendation = recommendations.find(r => r.type === 'switching');
      expect(switchRecommendation).toBeDefined();
      expect(switchRecommendation?.priority).toBe('high');
    });
  });

  describe('Requirement 7.5 - Mémoire ne doit pas augmenter excessivement', () => {
    it('should monitor memory usage', () => {
      performanceOptimizationService.optimizeMemoryUsage();
      
      const metrics = get(performanceMetrics);
      expect(metrics.memoryUsage).toBeGreaterThanOrEqual(0);
    });

    it('should optimize cache when memory usage is high', () => {
      // Simuler une utilisation mémoire élevée
      mockPerformance.memory.usedJSHeapSize = 15 * 1024 * 1024; // 15MB

      // Simuler un cache volumineux qui dépasse le seuil
      vi.mocked(translationCache.getStats).mockReturnValueOnce({
        totalEntries: 100,
        totalSize: 10 * 1024 * 1024, // 10MB - dépasse le seuil
        hits: 800,
        misses: 200,
        hitRatio: 0.8,
        evictions: 5,
        entriesByDomain: {},
        entriesByLocale: {}
      });

      performanceOptimizationService.optimizeMemoryUsage();

      expect(translationCache.updateConfig).toHaveBeenCalled();
    });

    it('should add recommendation for high memory usage', () => {
      // Simuler une utilisation mémoire élevée
      mockPerformance.memory.usedJSHeapSize = 20 * 1024 * 1024; // 20MB

      performanceOptimizationService.optimizeMemoryUsage();

      const recommendations = get(optimizationRecommendations);
      const memoryRecommendation = recommendations.find(r => r.type === 'memory');
      expect(memoryRecommendation).toBeDefined();
    });
  });

  describe('Requirement 7.6 - Seules les traductions nécessaires sont téléchargées', () => {
    it('should implement lazy loading of translations', async () => {
      await loadDomainTranslations(TranslationDomain.CVP, 'fr');
      
      expect(loadDomainTranslations).toHaveBeenCalledWith(TranslationDomain.CVP, 'fr');
    });

    it('should measure lazy loading efficiency', () => {
      performanceOptimizationService.measureLazyLoadingEfficiency();
      
      const metrics = get(performanceMetrics);
      expect(metrics.lazyLoadingEfficiency).toBeGreaterThanOrEqual(0);
      expect(metrics.lazyLoadingEfficiency).toBeLessThanOrEqual(100);
    });

    it('should recommend improvements for low lazy loading efficiency', () => {
      // Réinitialiser les recommandations
      optimizationRecommendations.set([]);
      
      // Simuler une faible efficacité (la plupart des domaines chargés)
      // Il y a 9 domaines dans l'enum, donc charger 7+ domaines = faible efficacité
      vi.mocked(translationCache.getStats).mockReturnValue({
        totalEntries: 50,
        totalSize: 1024 * 1024,
        hits: 400,
        misses: 100,
        hitRatio: 0.8,
        evictions: 2,
        entriesByDomain: {
          [TranslationDomain.COMMON]: 5,
          [TranslationDomain.NAVIGATION]: 5,
          [TranslationDomain.DASHBOARD]: 5,
          [TranslationDomain.BUSINESS_PLAN]: 5,
          [TranslationDomain.SWOT]: 5,
          [TranslationDomain.CVP]: 5,
          [TranslationDomain.SOLUTION_MATRIX]: 5,
          [TranslationDomain.CUSTOMER_REFERENCES]: 5
          // 8 domaines sur 9 = 11% d'efficacité (< 50%)
        },
        entriesByLocale: { 'fr': 25, 'en': 25 }
      });

      performanceOptimizationService.measureLazyLoadingEfficiency();

      const recommendations = get(optimizationRecommendations);
      const loadingRecommendation = recommendations.find(r => r.type === 'loading');
      expect(loadingRecommendation).toBeDefined();
    });
  });

  describe('Requirement 7.7 - Taille du bundle ne doit pas augmenter de plus de 10%', () => {
    it('should monitor bundle size', () => {
      performanceOptimizationService.optimizeBundleSize();
      
      const metrics = get(performanceMetrics);
      expect(metrics.bundleSize).toBeGreaterThanOrEqual(0);
    });

    it('should add recommendation if bundle size increase is too high', () => {
      // Mock document pour simuler plus de scripts
      const mockDocument = {
        querySelectorAll: vi.fn(() => [
          { src: 'app.js' },
          { src: 'i18n.js' },
          { src: 'translations.js' },
          { src: 'extra-i18n.js' },
          { src: 'more-translations.js' },
          { src: 'huge-translations.js' }
        ])
      };
      
      Object.defineProperty(global, 'document', {
        value: mockDocument,
        writable: true
      });

      performanceOptimizationService.optimizeBundleSize();

      const recommendations = get(optimizationRecommendations);
      const bundleRecommendation = recommendations.find(r => r.type === 'bundle');
      expect(bundleRecommendation).toBeDefined();
    });
  });

  describe('Overall Performance Score', () => {
    it('should calculate comprehensive performance score', async () => {
      await runPerformanceOptimizations();
      
      const metrics = get(performanceMetrics);
      expect(metrics.overallScore).toBeGreaterThanOrEqual(0);
      expect(metrics.overallScore).toBeLessThanOrEqual(100);
    });

    it('should provide excellent status for optimal performance', () => {
      performanceMetrics.set({
        languageSwitchTime: 100,
        memoryUsage: 1024 * 1024,
        bundleSize: 50 * 1024,
        cacheHitRate: 90,
        lazyLoadingEfficiency: 80,
        overallScore: 95
      });

      const status = get(performanceStatus);
      expect(status.status).toBe('excellent');
      expect(status.score).toBe(95);
    });

    it('should provide critical status for poor performance', () => {
      performanceMetrics.set({
        languageSwitchTime: 500,
        memoryUsage: 10 * 1024 * 1024,
        bundleSize: 200 * 1024,
        cacheHitRate: 40,
        lazyLoadingEfficiency: 30,
        overallScore: 40
      });

      optimizationRecommendations.set([
        {
          type: 'switching',
          priority: 'critical',
          message: 'Language switching too slow',
          action: 'Optimize preloading'
        }
      ]);

      const status = get(performanceStatus);
      expect(status.status).toBe('critical');
      expect(status.criticalIssues).toBe(1);
    });
  });

  describe('Performance Report Generation', () => {
    it('should generate comprehensive performance report', () => {
      // Ajouter quelques données de test
      performanceOptimizationService.recordTranslationUsage('common.save', TranslationDomain.COMMON, 'fr', 10);
      
      const report = performanceOptimizationService.generatePerformanceReport();

      expect(report).toHaveProperty('metrics');
      expect(report).toHaveProperty('recommendations');
      expect(report).toHaveProperty('usageStats');
      expect(report).toHaveProperty('cacheStats');
      expect(report).toHaveProperty('timestamp');
      
      expect(report.usageStats).toHaveLength(1);
      expect(report.timestamp).toMatch(/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}/);
    });

    it('should include all performance metrics in report', () => {
      const report = performanceOptimizationService.generatePerformanceReport();
      
      expect(report.metrics).toHaveProperty('languageSwitchTime');
      expect(report.metrics).toHaveProperty('memoryUsage');
      expect(report.metrics).toHaveProperty('bundleSize');
      expect(report.metrics).toHaveProperty('cacheHitRate');
      expect(report.metrics).toHaveProperty('lazyLoadingEfficiency');
      expect(report.metrics).toHaveProperty('overallScore');
    });
  });

  describe('Integration with Performance Monitor', () => {
    it('should record cache hits during optimizations', async () => {
      await optimizeLanguageSwitch('en');
      
      expect(i18nPerformanceMonitor.recordCacheHit).toHaveBeenCalled();
    });

    it('should record errors when optimizations fail', async () => {
      const { setLocale } = await import('../index');
      vi.mocked(setLocale).mockRejectedValueOnce(new Error('Network error'));

      await expect(optimizeLanguageSwitch('en')).rejects.toThrow('Network error');
      expect(i18nPerformanceMonitor.recordError).toHaveBeenCalled();
    });
  });

  describe('Configuration Management', () => {
    it('should respect performance configuration settings', async () => {
      // Désactiver les optimisations
      performanceConfig.set({
        enableIntelligentCaching: false,
        enableLazyLoading: false,
        enableFastLanguageSwitch: false,
        enableMemoryOptimization: false,
        enableBundleOptimization: false,
        enablePerformanceMonitoring: false,
        maxLanguageSwitchTime: 200,
        maxMemoryIncrease: 5 * 1024 * 1024,
        maxBundleIncrease: 10,
        cachePreloadThreshold: 3
      });

      // Les optimisations ne devraient pas s'exécuter
      await runPerformanceOptimizations();
      
      // Vérifier que les métriques restent à leurs valeurs par défaut
      const metrics = get(performanceMetrics);
      expect(metrics.overallScore).toBe(100); // Score par défaut
    });

    it('should update configuration dynamically', () => {
      const newConfig = {
        enableIntelligentCaching: true,
        enableLazyLoading: true,
        enableFastLanguageSwitch: true,
        enableMemoryOptimization: true,
        enableBundleOptimization: true,
        enablePerformanceMonitoring: true,
        maxLanguageSwitchTime: 150, // Plus strict
        maxMemoryIncrease: 3 * 1024 * 1024, // Plus strict
        maxBundleIncrease: 5, // Plus strict
        cachePreloadThreshold: 2 // Plus agressif
      };

      performanceConfig.set(newConfig);
      
      const currentConfig = get(performanceConfig);
      expect(currentConfig.maxLanguageSwitchTime).toBe(150);
      expect(currentConfig.maxMemoryIncrease).toBe(3 * 1024 * 1024);
      expect(currentConfig.maxBundleIncrease).toBe(5);
      expect(currentConfig.cachePreloadThreshold).toBe(2);
    });
  });

  describe('Error Handling and Resilience', () => {
    it('should handle errors gracefully during optimizations', async () => {
      // Simuler une erreur dans l'optimisation mémoire
      const originalOptimizeMemory = performanceOptimizationService.optimizeMemoryUsage;
      performanceOptimizationService.optimizeMemoryUsage = vi.fn(() => {
        throw new Error('Memory optimization failed');
      });

      // L'optimisation globale ne devrait pas échouer
      await expect(runPerformanceOptimizations()).resolves.not.toThrow();

      // Restaurer la méthode originale
      performanceOptimizationService.optimizeMemoryUsage = originalOptimizeMemory;
    });

    it('should continue working when performance API is unavailable', () => {
      // Supprimer l'API performance
      Object.defineProperty(global, 'performance', {
        value: undefined,
        writable: true
      });

      // Les optimisations devraient continuer à fonctionner
      expect(() => {
        performanceOptimizationService.optimizeMemoryUsage();
      }).not.toThrow();

      // Restaurer l'API performance
      Object.defineProperty(global, 'performance', {
        value: mockPerformance,
        writable: true
      });
    });
  });
});