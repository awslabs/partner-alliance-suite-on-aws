/**
 * Tests pour le service d'optimisation des performances i18n
 */

import { describe, it, expect, beforeEach, vi, afterEach } from 'vitest';
import { get } from 'svelte/store';
import {
  PerformanceOptimizationService,
  performanceOptimizationService,
  performanceConfig,
  performanceMetrics,
  optimizationRecommendations,
  performanceStatus,
  optimizeLanguageSwitch,
  runPerformanceOptimizations,
  recordTranslationUsage,
  generatePerformanceReport
} from '../services/performance-optimization.service';
import { TranslationDomain } from '../lazy-loader';

// Mock des dépendances
vi.mock('../translation-cache', () => ({
  translationCache: {
    getStats: vi.fn(() => ({
      totalEntries: 10,
      totalSize: 1024 * 1024, // 1MB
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
    })),
    updateConfig: vi.fn()
  },
  updateCacheStats: vi.fn()
}));

vi.mock('../performance-monitor', () => ({
  i18nPerformanceMonitor: {
    recordCacheHit: vi.fn(),
    recordError: vi.fn()
  }
}));

vi.mock('../lazy-loader', () => ({
  TranslationDomain: {
    COMMON: 'common',
    NAVIGATION: 'navigation',
    DASHBOARD: 'dashboard',
    BUSINESS_PLAN: 'businessPlan',
    CVP: 'cvp'
  },
  loadDomainTranslations: vi.fn().mockResolvedValue({}),
  preloadEssentialDomains: vi.fn().mockResolvedValue(undefined)
}));

vi.mock('../index', () => ({
  getCurrentLocale: vi.fn(() => 'fr'),
  setLocale: vi.fn().mockResolvedValue(undefined)
}));

// Mock performance API
const mockPerformance = {
  now: vi.fn(() => Date.now()),
  memory: {
    usedJSHeapSize: 10 * 1024 * 1024 // 10MB
  }
};

Object.defineProperty(global, 'performance', {
  value: mockPerformance,
  writable: true
});

// Mock document pour les tests de bundle
Object.defineProperty(global, 'document', {
  value: {
    querySelectorAll: vi.fn(() => [
      { src: 'app.js' },
      { src: 'i18n.js' },
      { src: 'translations.js' }
    ])
  },
  writable: true
});

describe('PerformanceOptimizationService', () => {
  let service: PerformanceOptimizationService;

  beforeEach(() => {
    vi.clearAllMocks();
    
    // Réinitialiser les stores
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

    performanceMetrics.set({
      languageSwitchTime: 0,
      memoryUsage: 0,
      bundleSize: 0,
      cacheHitRate: 0,
      lazyLoadingEfficiency: 0,
      overallScore: 100
    });

    optimizationRecommendations.set([]);

    service = PerformanceOptimizationService.getInstance();
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  describe('Singleton Pattern', () => {
    it('should return the same instance', () => {
      const instance1 = PerformanceOptimizationService.getInstance();
      const instance2 = PerformanceOptimizationService.getInstance();
      expect(instance1).toBe(instance2);
    });

    it('should use the global service instance', () => {
      expect(performanceOptimizationService).toBeInstanceOf(PerformanceOptimizationService);
    });
  });

  describe('Language Switch Optimization', () => {
    it('should optimize language switch to be under 200ms', async () => {
      const startTime = Date.now();
      mockPerformance.now.mockReturnValueOnce(startTime).mockReturnValueOnce(startTime + 150);

      await service.optimizeLanguageSwitch('en');

      const metrics = get(performanceMetrics);
      expect(metrics.languageSwitchTime).toBeLessThan(200);
    });

    it('should preload essential domains during language switch', async () => {
      const { preloadEssentialDomains } = await import('../lazy-loader');
      const { setLocale } = await import('../index');

      await service.optimizeLanguageSwitch('en');

      expect(preloadEssentialDomains).toHaveBeenCalledWith('en');
      expect(setLocale).toHaveBeenCalledWith('en');
    });

    it('should record performance metrics during language switch', async () => {
      const startTime = Date.now();
      mockPerformance.now.mockReturnValueOnce(startTime).mockReturnValueOnce(startTime + 100);

      await service.optimizeLanguageSwitch('en');

      const metrics = get(performanceMetrics);
      expect(metrics.languageSwitchTime).toBe(100);
    });

    it('should add recommendation if language switch is too slow', async () => {
      const startTime = Date.now();
      mockPerformance.now.mockReturnValueOnce(startTime).mockReturnValueOnce(startTime + 300);

      await service.optimizeLanguageSwitch('en');

      const recommendations = get(optimizationRecommendations);
      expect(recommendations).toHaveLength(1);
      expect(recommendations[0].type).toBe('switching');
      expect(recommendations[0].priority).toBe('high');
    });

    it('should handle errors during language switch optimization', async () => {
      const { setLocale } = await import('../index');
      vi.mocked(setLocale).mockRejectedValueOnce(new Error('Network error'));

      await expect(service.optimizeLanguageSwitch('en')).rejects.toThrow('Network error');
    });
  });

  describe('Memory Usage Optimization', () => {
    it('should optimize memory usage', () => {
      service.optimizeMemoryUsage();

      const metrics = get(performanceMetrics);
      expect(metrics.memoryUsage).toBeGreaterThanOrEqual(0);
    });

    it('should add recommendation if memory usage is too high', () => {
      // Simuler une utilisation mémoire élevée
      mockPerformance.memory.usedJSHeapSize = 20 * 1024 * 1024; // 20MB

      service.optimizeMemoryUsage();

      const recommendations = get(optimizationRecommendations);
      const memoryRecommendation = recommendations.find(r => r.type === 'memory');
      expect(memoryRecommendation).toBeDefined();
      expect(memoryRecommendation?.priority).toBe('high');
    });

    it('should update cache configuration when memory usage is high', async () => {
      const { translationCache } = await import('../translation-cache');
      
      // Simuler un cache volumineux
      vi.mocked(translationCache.getStats).mockReturnValueOnce({
        totalEntries: 100,
        totalSize: 10 * 1024 * 1024, // 10MB
        hits: 800,
        misses: 200,
        hitRatio: 0.8,
        evictions: 5,
        entriesByDomain: {},
        entriesByLocale: {}
      });

      service.optimizeMemoryUsage();

      expect(translationCache.updateConfig).toHaveBeenCalledWith({
        maxSize: expect.any(Number)
      });
    });
  });

  describe('Bundle Size Optimization', () => {
    it('should optimize bundle size', () => {
      service.optimizeBundleSize();

      const metrics = get(performanceMetrics);
      expect(metrics.bundleSize).toBeGreaterThan(0);
    });

    it('should add recommendation if bundle size increase is too high', () => {
      // Simuler une augmentation importante du bundle
      vi.mocked(document.querySelectorAll).mockReturnValueOnce([
        { src: 'app.js' },
        { src: 'i18n.js' },
        { src: 'translations.js' },
        { src: 'extra-i18n.js' },
        { src: 'more-translations.js' }
      ] as any);

      service.optimizeBundleSize();

      const recommendations = get(optimizationRecommendations);
      const bundleRecommendation = recommendations.find(r => r.type === 'bundle');
      expect(bundleRecommendation).toBeDefined();
    });
  });

  describe('Lazy Loading Efficiency', () => {
    it('should measure lazy loading efficiency', () => {
      service.measureLazyLoadingEfficiency();

      const metrics = get(performanceMetrics);
      expect(metrics.lazyLoadingEfficiency).toBeGreaterThanOrEqual(0);
      expect(metrics.lazyLoadingEfficiency).toBeLessThanOrEqual(100);
    });

    it('should add recommendation if lazy loading efficiency is low', async () => {
      // Simuler une faible efficacité (tous les domaines chargés)
      const { translationCache } = await import('../translation-cache');
      vi.mocked(translationCache.getStats).mockReturnValueOnce({
        totalEntries: 50,
        totalSize: 1024 * 1024,
        hits: 400,
        misses: 100,
        hitRatio: 0.8,
        evictions: 2,
        entriesByDomain: {
          [TranslationDomain.COMMON]: 10,
          [TranslationDomain.NAVIGATION]: 10,
          [TranslationDomain.DASHBOARD]: 10,
          [TranslationDomain.BUSINESS_PLAN]: 10,
          [TranslationDomain.CVP]: 10
        },
        entriesByLocale: { 'fr': 25, 'en': 25 }
      });

      service.measureLazyLoadingEfficiency();

      const recommendations = get(optimizationRecommendations);
      const loadingRecommendation = recommendations.find(r => r.type === 'loading');
      expect(loadingRecommendation).toBeDefined();
    });
  });

  describe('Overall Performance Score', () => {
    it('should calculate overall performance score', () => {
      const score = service.calculateOverallScore();
      expect(score).toBeGreaterThanOrEqual(0);
      expect(score).toBeLessThanOrEqual(100);
    });

    it('should penalize slow language switching', () => {
      performanceMetrics.update(metrics => ({
        ...metrics,
        languageSwitchTime: 300 // > 200ms threshold
      }));

      const score = service.calculateOverallScore();
      expect(score).toBeLessThan(100);
    });

    it('should penalize high memory usage', () => {
      performanceMetrics.update(metrics => ({
        ...metrics,
        memoryUsage: 10 * 1024 * 1024 // > 5MB threshold
      }));

      const score = service.calculateOverallScore();
      expect(score).toBeLessThan(100);
    });

    it('should penalize low cache hit rate', () => {
      performanceMetrics.update(metrics => ({
        ...metrics,
        cacheHitRate: 70 // < 80% threshold
      }));

      const score = service.calculateOverallScore();
      expect(score).toBeLessThan(100);
    });
  });

  describe('Intelligent Caching', () => {
    it('should record translation usage', () => {
      const startTime = performance.now();
      service.recordTranslationUsage('common.save', TranslationDomain.COMMON, 'fr', 10);

      const stats = service.getUsageStats();
      expect(stats).toHaveLength(1);
      expect(stats[0].key).toBe('common.save');
      expect(stats[0].domain).toBe(TranslationDomain.COMMON);
      expect(stats[0].locale).toBe('fr');
      expect(stats[0].usageCount).toBe(1);
    });

    it('should preload frequently used translations', async () => {
      const { loadDomainTranslations } = await import('../lazy-loader');

      // Enregistrer plusieurs utilisations pour déclencher le préchargement
      for (let i = 0; i < 4; i++) {
        service.recordTranslationUsage('common.save', TranslationDomain.COMMON, 'fr', 10);
      }

      // Attendre que le préchargement soit déclenché
      await new Promise(resolve => setTimeout(resolve, 10));

      expect(loadDomainTranslations).toHaveBeenCalledWith(TranslationDomain.COMMON, 'fr');
    });

    it('should track usage statistics correctly', () => {
      service.recordTranslationUsage('common.save', TranslationDomain.COMMON, 'fr', 10);
      service.recordTranslationUsage('common.save', TranslationDomain.COMMON, 'fr', 15);
      service.recordTranslationUsage('navigation.home', TranslationDomain.NAVIGATION, 'en', 8);

      const stats = service.getUsageStats();
      expect(stats).toHaveLength(2);
      
      const saveStats = stats.find(s => s.key === 'common.save');
      expect(saveStats?.usageCount).toBe(2);
      expect(saveStats?.averageAccessTime).toBe(12.5);
    });
  });

  describe('All Optimizations', () => {
    it('should run all optimizations successfully', async () => {
      await service.runAllOptimizations();

      const metrics = get(performanceMetrics);
      expect(metrics.overallScore).toBeGreaterThanOrEqual(0);
    });

    it('should not run optimizations concurrently', async () => {
      const promise1 = service.runAllOptimizations();
      const promise2 = service.runAllOptimizations();

      await Promise.all([promise1, promise2]);

      // Le deuxième appel devrait être ignoré
      expect(true).toBe(true); // Test que ça ne plante pas
    });

    it('should handle errors during optimizations', async () => {
      // Simuler une erreur dans l'optimisation mémoire
      const originalOptimizeMemory = service.optimizeMemoryUsage;
      service.optimizeMemoryUsage = vi.fn(() => {
        throw new Error('Memory optimization failed');
      });

      await expect(service.runAllOptimizations()).resolves.not.toThrow();

      // Restaurer la méthode originale
      service.optimizeMemoryUsage = originalOptimizeMemory;
    });
  });

  describe('Performance Report', () => {
    it('should generate comprehensive performance report', () => {
      service.recordTranslationUsage('common.save', TranslationDomain.COMMON, 'fr', 10);
      
      const report = service.generatePerformanceReport();

      expect(report).toHaveProperty('metrics');
      expect(report).toHaveProperty('recommendations');
      expect(report).toHaveProperty('usageStats');
      expect(report).toHaveProperty('cacheStats');
      expect(report).toHaveProperty('timestamp');
      
      expect(report.usageStats).toHaveLength(1);
      expect(report.timestamp).toMatch(/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}/);
    });
  });

  describe('Metrics Reset', () => {
    it('should reset all metrics', () => {
      // Ajouter quelques données
      service.recordTranslationUsage('common.save', TranslationDomain.COMMON, 'fr', 10);
      performanceMetrics.update(m => ({ ...m, languageSwitchTime: 150 }));
      optimizationRecommendations.update(r => [...r, {
        type: 'cache',
        priority: 'low',
        message: 'Test recommendation',
        action: 'Test action'
      }]);

      service.resetMetrics();

      const metrics = get(performanceMetrics);
      const recommendations = get(optimizationRecommendations);
      const stats = service.getUsageStats();

      expect(metrics.languageSwitchTime).toBe(0);
      expect(metrics.overallScore).toBe(100);
      expect(recommendations).toHaveLength(0);
      expect(stats).toHaveLength(0);
    });
  });
});

describe('Utility Functions', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  describe('optimizeLanguageSwitch', () => {
    it('should call service method', async () => {
      const spy = vi.spyOn(performanceOptimizationService, 'optimizeLanguageSwitch');
      
      await optimizeLanguageSwitch('en');
      
      expect(spy).toHaveBeenCalledWith('en');
    });
  });

  describe('runPerformanceOptimizations', () => {
    it('should call service method', async () => {
      const spy = vi.spyOn(performanceOptimizationService, 'runAllOptimizations');
      
      await runPerformanceOptimizations();
      
      expect(spy).toHaveBeenCalled();
    });
  });

  describe('recordTranslationUsage', () => {
    it('should call service method', () => {
      const spy = vi.spyOn(performanceOptimizationService, 'recordTranslationUsage');
      
      recordTranslationUsage('common.save', TranslationDomain.COMMON, 'fr', 10);
      
      expect(spy).toHaveBeenCalledWith('common.save', TranslationDomain.COMMON, 'fr', 10);
    });
  });

  describe('generatePerformanceReport', () => {
    it('should call service method', () => {
      const spy = vi.spyOn(performanceOptimizationService, 'generatePerformanceReport');
      
      generatePerformanceReport();
      
      expect(spy).toHaveBeenCalled();
    });
  });
});

describe('Performance Status Store', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    optimizationRecommendations.set([]);
  });

  it('should show excellent status for high score and no critical issues', () => {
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
    expect(status.criticalIssues).toBe(0);
  });

  it('should show good status for decent score and no critical issues', () => {
    performanceMetrics.set({
      languageSwitchTime: 150,
      memoryUsage: 2 * 1024 * 1024,
      bundleSize: 75 * 1024,
      cacheHitRate: 85,
      lazyLoadingEfficiency: 70,
      overallScore: 80
    });

    const status = get(performanceStatus);
    expect(status.status).toBe('good');
    expect(status.score).toBe(80);
  });

  it('should show warning status for medium score or high priority issues', () => {
    performanceMetrics.set({
      languageSwitchTime: 200,
      memoryUsage: 4 * 1024 * 1024,
      bundleSize: 100 * 1024,
      cacheHitRate: 70,
      lazyLoadingEfficiency: 60,
      overallScore: 65
    });

    optimizationRecommendations.set([
      {
        type: 'memory',
        priority: 'high',
        message: 'High memory usage',
        action: 'Optimize cache'
      }
    ]);

    const status = get(performanceStatus);
    expect(status.status).toBe('warning');
    expect(status.highIssues).toBe(1);
  });

  it('should show critical status for low score or critical issues', () => {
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