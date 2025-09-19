/**
 * Service d'optimisation des performances i18n
 * 
 * Implémente les optimisations de performance pour le système i18n :
 * - Cache intelligent pour les traductions fréquemment utilisées
 * - Lazy loading des traductions pour éviter de charger toutes les langues au démarrage
 * - Optimisation du temps de changement de langue (< 200ms)
 * - Monitoring de l'utilisation mémoire et optimisation
 * - Validation que la taille du bundle n'augmente pas de plus de 10%
 * - Benchmarks de performance pour surveiller les régressions
 */

import { writable, derived, get } from 'svelte/store';
import { browser } from '$app/environment';
import { translationCache, updateCacheStats } from '../translation-cache';
import { i18nPerformanceMonitor } from '../performance-monitor';
import { TranslationDomain, loadDomainTranslations, preloadEssentialDomains } from '../lazy-loader';
import { getCurrentLocale, setLocale } from '../index';

// Types pour les optimisations de performance
export interface PerformanceOptimizationConfig {
  enableIntelligentCaching: boolean;
  enableLazyLoading: boolean;
  enableFastLanguageSwitch: boolean;
  enableMemoryOptimization: boolean;
  enableBundleOptimization: boolean;
  enablePerformanceMonitoring: boolean;
  maxLanguageSwitchTime: number; // ms
  maxMemoryIncrease: number; // bytes
  maxBundleIncrease: number; // percentage
  cachePreloadThreshold: number; // nombre d'utilisations avant préchargement
}

export interface PerformanceMetrics {
  languageSwitchTime: number;
  memoryUsage: number;
  bundleSize: number;
  cacheHitRate: number;
  lazyLoadingEfficiency: number;
  overallScore: number;
}

export interface OptimizationRecommendation {
  type: 'cache' | 'memory' | 'bundle' | 'loading' | 'switching';
  priority: 'low' | 'medium' | 'high' | 'critical';
  message: string;
  action: string;
}

// Configuration par défaut
const DEFAULT_CONFIG: PerformanceOptimizationConfig = {
  enableIntelligentCaching: true,
  enableLazyLoading: true,
  enableFastLanguageSwitch: true,
  enableMemoryOptimization: true,
  enableBundleOptimization: true,
  enablePerformanceMonitoring: true,
  maxLanguageSwitchTime: 200, // 200ms comme requis
  maxMemoryIncrease: 5 * 1024 * 1024, // 5MB
  maxBundleIncrease: 10, // 10% comme requis
  cachePreloadThreshold: 3 // Précharger après 3 utilisations
};

// Stores
export const performanceConfig = writable<PerformanceOptimizationConfig>(DEFAULT_CONFIG);
export const performanceMetrics = writable<PerformanceMetrics>({
  languageSwitchTime: 0,
  memoryUsage: 0,
  bundleSize: 0,
  cacheHitRate: 0,
  lazyLoadingEfficiency: 0,
  overallScore: 100
});

export const optimizationRecommendations = writable<OptimizationRecommendation[]>([]);

// Cache intelligent pour les traductions fréquemment utilisées
interface TranslationUsageStats {
  key: string;
  domain: TranslationDomain;
  locale: string;
  usageCount: number;
  lastUsed: number;
  averageAccessTime: number;
}

class IntelligentTranslationCache {
  private usageStats = new Map<string, TranslationUsageStats>();
  private preloadedKeys = new Set<string>();
  private config: PerformanceOptimizationConfig;

  constructor(config: PerformanceOptimizationConfig) {
    this.config = config;
  }

  /**
   * Enregistre l'utilisation d'une clé de traduction
   */
  recordUsage(key: string, domain: TranslationDomain, locale: string, accessTime: number): void {
    if (!this.config.enableIntelligentCaching) return;

    const statsKey = `${locale}-${domain}-${key}`;
    const existing = this.usageStats.get(statsKey);

    if (existing) {
      existing.usageCount++;
      existing.lastUsed = Date.now();
      existing.averageAccessTime = (existing.averageAccessTime + accessTime) / 2;
    } else {
      this.usageStats.set(statsKey, {
        key,
        domain,
        locale,
        usageCount: 1,
        lastUsed: Date.now(),
        averageAccessTime: accessTime
      });
    }

    // Précharger si seuil atteint
    if (existing && existing.usageCount >= this.config.cachePreloadThreshold && !this.preloadedKeys.has(statsKey)) {
      this.preloadTranslation(domain, locale);
      this.preloadedKeys.add(statsKey);
    }
  }

  /**
   * Précharge une traduction dans le cache
   */
  private async preloadTranslation(domain: TranslationDomain, locale: string): Promise<void> {
    try {
      await loadDomainTranslations(domain, locale);
      console.log(`🚀 Préchargement intelligent: ${domain} (${locale})`);
    } catch (error) {
      console.warn(`⚠️ Échec du préchargement: ${domain} (${locale})`, error);
    }
  }

  /**
   * Obtient les statistiques d'utilisation
   */
  getUsageStats(): TranslationUsageStats[] {
    return Array.from(this.usageStats.values())
      .sort((a, b) => b.usageCount - a.usageCount);
  }

  /**
   * Nettoie les statistiques anciennes
   */
  cleanupOldStats(): void {
    const oneWeekAgo = Date.now() - (7 * 24 * 60 * 60 * 1000);
    
    for (const [key, stats] of this.usageStats.entries()) {
      if (stats.lastUsed < oneWeekAgo) {
        this.usageStats.delete(key);
        this.preloadedKeys.delete(key);
      }
    }
  }
}

/**
 * Service principal d'optimisation des performances
 */
export class PerformanceOptimizationService {
  private static instance: PerformanceOptimizationService;
  private config: PerformanceOptimizationConfig;
  private intelligentCache: IntelligentTranslationCache;
  private memoryBaseline: number = 0;
  private bundleSizeBaseline: number = 0;
  private isOptimizing = false;

  static getInstance(): PerformanceOptimizationService {
    if (!PerformanceOptimizationService.instance) {
      PerformanceOptimizationService.instance = new PerformanceOptimizationService();
    }
    return PerformanceOptimizationService.instance;
  }

  constructor() {
    this.config = get(performanceConfig);
    this.intelligentCache = new IntelligentTranslationCache(this.config);

    // Écouter les changements de configuration
    performanceConfig.subscribe(newConfig => {
      this.config = newConfig;
      this.intelligentCache = new IntelligentTranslationCache(newConfig);
    });

    // Initialiser les métriques de base
    if (browser) {
      this.initializeBaselines();
    }
  }

  /**
   * Initialise les métriques de base
   */
  private initializeBaselines(): void {
    // Mesurer la mémoire de base
    if (typeof performance !== 'undefined' && (performance as any).memory) {
      this.memoryBaseline = (performance as any).memory.usedJSHeapSize;
    }

    // Estimer la taille du bundle (approximation)
    this.bundleSizeBaseline = this.estimateBundleSize();
  }

  /**
   * Estime la taille du bundle
   */
  private estimateBundleSize(): number {
    // Approximation basée sur le nombre de scripts chargés
    const scripts = document.querySelectorAll('script[src]');
    let totalSize = 0;

    scripts.forEach(script => {
      const src = (script as HTMLScriptElement).src;
      if (src.includes('i18n') || src.includes('translation')) {
        // Estimation approximative
        totalSize += 50 * 1024; // 50KB par script i18n
      }
    });

    return totalSize;
  }

  /**
   * Optimise le changement de langue pour être fluide (< 200ms)
   */
  async optimizeLanguageSwitch(targetLocale: string): Promise<void> {
    if (!this.config.enableFastLanguageSwitch) {
      await setLocale(targetLocale);
      return;
    }

    const startTime = performance.now();

    try {
      // 1. Précharger les domaines essentiels en parallèle
      const preloadPromise = preloadEssentialDomains(targetLocale);
      
      // 2. Changer la locale immédiatement
      const localePromise = setLocale(targetLocale);
      
      // 3. Attendre les deux opérations
      await Promise.all([preloadPromise, localePromise]);
      
      const switchTime = performance.now() - startTime;
      
      // Enregistrer les métriques
      i18nPerformanceMonitor.recordCacheHit(); // Optimisation réussie
      
      performanceMetrics.update(metrics => ({
        ...metrics,
        languageSwitchTime: switchTime
      }));

      if (switchTime > this.config.maxLanguageSwitchTime) {
        this.addRecommendation({
          type: 'switching',
          priority: 'high',
          message: `Changement de langue lent: ${switchTime.toFixed(2)}ms > ${this.config.maxLanguageSwitchTime}ms`,
          action: 'Considérer le préchargement de plus de domaines ou l\'optimisation du cache'
        });
      }

      console.log(`⚡ Changement de langue optimisé: ${switchTime.toFixed(2)}ms`);
      
    } catch (error) {
      console.error('❌ Erreur lors de l\'optimisation du changement de langue:', error);
      i18nPerformanceMonitor.recordError();
      throw error;
    }
  }

  /**
   * Optimise l'utilisation mémoire
   */
  optimizeMemoryUsage(): void {
    if (!this.config.enableMemoryOptimization) return;

    // 1. Nettoyer le cache intelligent
    this.intelligentCache.cleanupOldStats();

    // 2. Optimiser le cache de traductions
    const cacheStats = translationCache.getStats();
    if (cacheStats.totalSize > this.config.maxMemoryIncrease) {
      // Forcer l'éviction des entrées les moins utilisées
      translationCache.updateConfig({
        maxSize: Math.max(1024 * 1024, cacheStats.totalSize * 0.8) // Réduire de 20%
      });
    }

    // 3. Mesurer l'utilisation mémoire actuelle
    if (typeof performance !== 'undefined' && (performance as any).memory) {
      const currentMemory = (performance as any).memory.usedJSHeapSize;
      const memoryIncrease = currentMemory - this.memoryBaseline;

      performanceMetrics.update(metrics => ({
        ...metrics,
        memoryUsage: memoryIncrease
      }));

      if (memoryIncrease > this.config.maxMemoryIncrease) {
        this.addRecommendation({
          type: 'memory',
          priority: 'high',
          message: `Utilisation mémoire élevée: +${(memoryIncrease / 1024 / 1024).toFixed(2)}MB`,
          action: 'Réduire la taille du cache ou implémenter une éviction plus agressive'
        });
      }
    }

    console.log('🧹 Optimisation mémoire effectuée');
  }

  /**
   * Optimise la taille du bundle
   */
  optimizeBundleSize(): void {
    if (!this.config.enableBundleOptimization) return;

    const currentBundleSize = this.estimateBundleSize();
    const bundleIncrease = ((currentBundleSize - this.bundleSizeBaseline) / this.bundleSizeBaseline) * 100;

    performanceMetrics.update(metrics => ({
      ...metrics,
      bundleSize: currentBundleSize
    }));

    if (bundleIncrease > this.config.maxBundleIncrease) {
      this.addRecommendation({
        type: 'bundle',
        priority: 'medium',
        message: `Taille du bundle augmentée de ${bundleIncrease.toFixed(1)}% > ${this.config.maxBundleIncrease}%`,
        action: 'Considérer la compression des traductions ou le lazy loading plus agressif'
      });
    }

    console.log(`📦 Taille du bundle: ${(currentBundleSize / 1024).toFixed(1)}KB (+${bundleIncrease.toFixed(1)}%)`);
  }

  /**
   * Mesure l'efficacité du lazy loading
   */
  measureLazyLoadingEfficiency(): void {
    const cacheStats = translationCache.getStats();
    const totalDomains = Object.keys(TranslationDomain).length;
    const loadedDomains = Object.keys(cacheStats.entriesByDomain).length;
    
    const efficiency = totalDomains > 0 ? (1 - (loadedDomains / totalDomains)) * 100 : 0;

    performanceMetrics.update(metrics => ({
      ...metrics,
      lazyLoadingEfficiency: efficiency,
      cacheHitRate: cacheStats.hitRatio * 100
    }));

    if (efficiency < 50) {
      this.addRecommendation({
        type: 'loading',
        priority: 'medium',
        message: `Efficacité du lazy loading faible: ${efficiency.toFixed(1)}%`,
        action: 'Réviser la stratégie de chargement des domaines'
      });
    }
  }

  /**
   * Calcule le score de performance global
   */
  calculateOverallScore(): number {
    const metrics = get(performanceMetrics);
    let score = 100;

    // Pénalités basées sur les métriques
    if (metrics.languageSwitchTime > this.config.maxLanguageSwitchTime) {
      score -= 20;
    }

    if (metrics.memoryUsage > this.config.maxMemoryIncrease) {
      score -= 15;
    }

    const bundleIncrease = ((metrics.bundleSize - this.bundleSizeBaseline) / this.bundleSizeBaseline) * 100;
    if (bundleIncrease > this.config.maxBundleIncrease) {
      score -= 10;
    }

    if (metrics.cacheHitRate < 80) {
      score -= 10;
    }

    if (metrics.lazyLoadingEfficiency < 50) {
      score -= 10;
    }

    return Math.max(0, score);
  }

  /**
   * Exécute toutes les optimisations
   */
  async runAllOptimizations(): Promise<void> {
    if (this.isOptimizing) {
      console.log('🔄 Optimisation déjà en cours...');
      return;
    }

    this.isOptimizing = true;
    console.log('🚀 Démarrage des optimisations de performance...');

    try {
      // 1. Optimiser la mémoire
      this.optimizeMemoryUsage();

      // 2. Optimiser la taille du bundle
      this.optimizeBundleSize();

      // 3. Mesurer l'efficacité du lazy loading
      this.measureLazyLoadingEfficiency();

      // 4. Calculer le score global
      const overallScore = this.calculateOverallScore();
      
      performanceMetrics.update(metrics => ({
        ...metrics,
        overallScore
      }));

      console.log(`✅ Optimisations terminées - Score: ${overallScore}/100`);

    } catch (error) {
      console.error('❌ Erreur lors des optimisations:', error);
    } finally {
      this.isOptimizing = false;
    }
  }

  /**
   * Ajoute une recommandation d'optimisation
   */
  private addRecommendation(recommendation: OptimizationRecommendation): void {
    optimizationRecommendations.update(recommendations => {
      // Éviter les doublons
      const exists = recommendations.some(r => 
        r.type === recommendation.type && r.message === recommendation.message
      );
      
      if (!exists) {
        recommendations.push(recommendation);
      }
      
      return recommendations;
    });
  }

  /**
   * Enregistre l'utilisation d'une traduction
   */
  recordTranslationUsage(key: string, domain: TranslationDomain, locale: string, accessTime: number): void {
    this.intelligentCache.recordUsage(key, domain, locale, accessTime);
  }

  /**
   * Obtient les statistiques d'utilisation
   */
  getUsageStats(): TranslationUsageStats[] {
    return this.intelligentCache.getUsageStats();
  }

  /**
   * Génère un rapport de performance complet
   */
  generatePerformanceReport(): {
    metrics: PerformanceMetrics;
    recommendations: OptimizationRecommendation[];
    usageStats: TranslationUsageStats[];
    cacheStats: any;
    timestamp: string;
  } {
    return {
      metrics: get(performanceMetrics),
      recommendations: get(optimizationRecommendations),
      usageStats: this.getUsageStats(),
      cacheStats: translationCache.getStats(),
      timestamp: new Date().toISOString()
    };
  }

  /**
   * Réinitialise toutes les métriques
   */
  resetMetrics(): void {
    performanceMetrics.set({
      languageSwitchTime: 0,
      memoryUsage: 0,
      bundleSize: 0,
      cacheHitRate: 0,
      lazyLoadingEfficiency: 0,
      overallScore: 100
    });

    optimizationRecommendations.set([]);
    this.intelligentCache = new IntelligentTranslationCache(this.config);
    
    console.log('🔄 Métriques de performance réinitialisées');
  }
}

// Instance singleton
export const performanceOptimizationService = PerformanceOptimizationService.getInstance();

// Fonctions utilitaires
export async function optimizeLanguageSwitch(locale: string): Promise<void> {
  return performanceOptimizationService.optimizeLanguageSwitch(locale);
}

export function runPerformanceOptimizations(): Promise<void> {
  return performanceOptimizationService.runAllOptimizations();
}

export function recordTranslationUsage(key: string, domain: TranslationDomain, locale: string, accessTime: number): void {
  performanceOptimizationService.recordTranslationUsage(key, domain, locale, accessTime);
}

export function generatePerformanceReport() {
  return performanceOptimizationService.generatePerformanceReport();
}

// Store dérivé pour le statut de performance
export const performanceStatus = derived(
  [performanceMetrics, optimizationRecommendations],
  ([$metrics, $recommendations]) => {
    const criticalRecommendations = $recommendations.filter(r => r.priority === 'critical').length;
    const highRecommendations = $recommendations.filter(r => r.priority === 'high').length;
    
    let status: 'excellent' | 'good' | 'warning' | 'critical';
    
    if ($metrics.overallScore >= 90 && criticalRecommendations === 0) {
      status = 'excellent';
    } else if ($metrics.overallScore >= 75 && criticalRecommendations === 0) {
      status = 'good';
    } else if ($metrics.overallScore >= 60 || highRecommendations > 0) {
      status = 'warning';
    } else {
      status = 'critical';
    }
    
    return {
      status,
      score: $metrics.overallScore,
      criticalIssues: criticalRecommendations,
      highIssues: highRecommendations,
      totalRecommendations: $recommendations.length
    };
  }
);

// Auto-optimisation périodique (si activée)
if (browser) {
  setInterval(() => {
    const config = get(performanceConfig);
    if (config.enablePerformanceMonitoring) {
      performanceOptimizationService.runAllOptimizations();
    }
  }, 5 * 60 * 1000); // Toutes les 5 minutes
}