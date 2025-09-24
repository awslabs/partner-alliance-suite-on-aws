// Note: Using direct svelte-i18n import to avoid circular dependency
import { _ as t } from 'svelte-i18n';
/**
 * Moniteur de Performance pour le système i18n
 * 
 * Collecte et analyse les métriques de performance du système de traduction
 * pour s'assurer que l'impact reste sous les seuils acceptables.
 */

export interface I18nPerformanceMetrics {
  languageSwitchTime: number;
  translationLoadTime: number;
  componentRenderTime: number;
  memoryUsage?: number;
  cacheHitRate: number;
  errorRate: number;
  timestamp: number;
}

export interface PerformanceThresholds {
  maxLanguageSwitchTime: number; // ms
  maxTranslationLoadTime: number; // ms
  maxComponentRenderTime: number; // ms
  maxMemoryIncrease: number; // bytes
  minCacheHitRate: number; // percentage
  maxErrorRate: number; // percentage
}

export class I18nPerformanceMonitor {
  private static instance: I18nPerformanceMonitor;
  private metrics: I18nPerformanceMetrics[] = [];
  private cacheHits = 0;
  private cacheMisses = 0;
  private errors = 0;
  private totalOperations = 0;
  private isEnabled = false;

  // Seuils de performance par défaut
  private thresholds: PerformanceThresholds = {
    maxLanguageSwitchTime: 100, // 100ms
    maxTranslationLoadTime: 200, // 200ms
    maxComponentRenderTime: 150, // 150ms
    maxMemoryIncrease: 1024 * 1024, // 1MB
    minCacheHitRate: 80, // 80%
    maxErrorRate: 5 // 5%
  };

  private constructor() {
    this.isEnabled = process.env.NODE_ENV === 'development' ||
      process.env.NODE_ENV === 'test';
  }

  static getInstance(): I18nPerformanceMonitor {
    if (!I18nPerformanceMonitor.instance) {
      I18nPerformanceMonitor.instance = new I18nPerformanceMonitor();
    }
    return I18nPerformanceMonitor.instance;
  }

  /**
   * Active ou désactive le monitoring
   */
  setEnabled(enabled: boolean): void {
    this.isEnabled = enabled;
  }

  /**
   * Configure les seuils de performance
   */
  setThresholds(thresholds: Partial<PerformanceThresholds>): void {
    this.thresholds = { ...this.thresholds, ...thresholds };
  }

  /**
   * Mesure le temps d'exécution d'une opération
   */
  async measureOperation<T>(
    operationType: 'languageSwitch' | 'translationLoad' | 'componentRender',
    operation: () => Promise<T>
  ): Promise<T> {
    if (!this.isEnabled) {
      return operation();
    }

    const startTime = performance.now();
    const startMemory = this.getMemoryUsage();

    try {
      const result = await operation();

      const endTime = performance.now();
      const endMemory = this.getMemoryUsage();
      const duration = endTime - startTime;

      this.recordMetric(operationType, duration, startMemory, endMemory);
      this.checkThresholds(operationType, duration);

      return result;
    } catch (error) {
      this.recordError();
      throw error;
    }
  }

  /**
   * Enregistre un hit de cache
   */
  recordCacheHit(): void {
    if (!this.isEnabled) return;
    this.cacheHits++;
    this.totalOperations++;
  }

  /**
   * Enregistre un miss de cache
   */
  recordCacheMiss(): void {
    if (!this.isEnabled) return;
    this.cacheMisses++;
    this.totalOperations++;
  }

  /**
   * Enregistre une erreur
   */
  recordError(): void {
    if (!this.isEnabled) return;
    this.errors++;
    this.totalOperations++;
  }

  /**
   * Obtient les métriques actuelles
   */
  getCurrentMetrics(): {
    averageLanguageSwitchTime: number;
    averageTranslationLoadTime: number;
    averageComponentRenderTime: number;
    cacheHitRate: number;
    errorRate: number;
    totalOperations: number;
    memoryTrend: 'stable' | 'increasing' | 'decreasing';
  } {
    const languageSwitchMetrics = this.metrics.filter(m => m.languageSwitchTime > 0);
    const translationLoadMetrics = this.metrics.filter(m => m.translationLoadTime > 0);
    const componentRenderMetrics = this.metrics.filter(m => m.componentRenderTime > 0);

    const averageLanguageSwitchTime = languageSwitchMetrics.length > 0
      ? languageSwitchMetrics.reduce((sum, m) => sum + m.languageSwitchTime, 0) / languageSwitchMetrics.length
      : 0;

    const averageTranslationLoadTime = translationLoadMetrics.length > 0
      ? translationLoadMetrics.reduce((sum, m) => sum + m.translationLoadTime, 0) / translationLoadMetrics.length
      : 0;

    const averageComponentRenderTime = componentRenderMetrics.length > 0
      ? componentRenderMetrics.reduce((sum, m) => sum + m.componentRenderTime, 0) / componentRenderMetrics.length
      : 0;

    const cacheHitRate = this.totalOperations > 0
      ? (this.cacheHits / this.totalOperations) * 100
      : 0;

    const errorRate = this.totalOperations > 0
      ? (this.errors / this.totalOperations) * 100
      : 0;

    const memoryTrend = this.analyzeMemoryTrend();

    return {
      averageLanguageSwitchTime,
      averageTranslationLoadTime,
      averageComponentRenderTime,
      cacheHitRate,
      errorRate,
      totalOperations: this.totalOperations,
      memoryTrend
    };
  }

  /**
   * Génère un rapport de performance
   */
  generateReport(): {
    summary: {
      averageLanguageSwitchTime: number;
      averageTranslationLoadTime: number;
      averageComponentRenderTime: number;
      cacheHitRate: number;
      errorRate: number;
      totalOperations: number;
      memoryTrend: 'stable' | 'increasing' | 'decreasing';
    };
    thresholdViolations: string[];
    recommendations: string[];
    rawMetrics: I18nPerformanceMetrics[];
  } {
    const summary = this.getCurrentMetrics();
    const thresholdViolations: string[] = [];
    const recommendations: string[] = [];

    // Vérifier les violations de seuils
    if (summary.averageLanguageSwitchTime > this.thresholds.maxLanguageSwitchTime) {
      thresholdViolations.push(
        `Temps de changement de langue trop élevé: ${summary.averageLanguageSwitchTime.toFixed(2)}ms > ${this.thresholds.maxLanguageSwitchTime}ms`
      );
      recommendations.push($_("domains.common.form.optimiserLeTempsDeChangeme"));
    }

    if (summary.averageTranslationLoadTime > this.thresholds.maxTranslationLoadTime) {
      thresholdViolations.push(
        `Temps de chargement des traductions trop élevé: ${summary.averageTranslationLoadTime.toFixed(2)}ms > ${this.thresholds.maxTranslationLoadTime}ms`
      );
      recommendations.push($_("domains.common.form.optimiserLeChargementDesTr"));
    }

    if (summary.averageComponentRenderTime > this.thresholds.maxComponentRenderTime) {
      thresholdViolations.push(
        `Temps de rendu des composants trop élevé: ${summary.averageComponentRenderTime.toFixed(2)}ms > ${this.thresholds.maxComponentRenderTime}ms`
      );
      recommendations.push($_("domains.common.form.optimiserLesComposantsAvec_"));
    }

    if (summary.cacheHitRate < this.thresholds.minCacheHitRate) {
      thresholdViolations.push(
        `Taux de hit du cache trop faible: ${summary.cacheHitRate.toFixed(2)}% < ${this.thresholds.minCacheHitRate}%`
      );
      recommendations.push($_("domains.common.form.amLiorerLaStratGieDeCach"));
    }

    if (summary.errorRate > this.thresholds.maxErrorRate) {
      thresholdViolations.push(
        `Taux d\'erreur trop élevé: ${summary.errorRate.toFixed(2)}% > ${this.thresholds.maxErrorRate}%`
      );
      recommendations.push($_("domains.common.form.investiguerEtCorrigerLesEr"));
    }

    if (summary.memoryTrend === 'increasing') {
      recommendations.push('Surveiller l\'utilisation mémoire croissante');
    }

    return {
      summary,
      thresholdViolations,
      recommendations,
      rawMetrics: [...this.metrics]
    };
  }

  /**
   * Réinitialise les métriques
   */
  reset(): void {
    this.metrics = [];
    this.cacheHits = 0;
    this.cacheMisses = 0;
    this.errors = 0;
    this.totalOperations = 0;
  }

  /**
   * Exporte les métriques au format JSON
   */
  exportMetrics(): string {
    return JSON.stringify({
      timestamp: Date.now(),
      thresholds: this.thresholds,
      summary: this.getCurrentMetrics(),
      rawMetrics: this.metrics
    }, null, 2);
  }

  private recordMetric(
    operationType: 'languageSwitch' | 'translationLoad' | 'componentRender',
    duration: number,
    startMemory?: number,
    endMemory?: number
  ): void {
    const metric: I18nPerformanceMetrics = {
      languageSwitchTime: operationType === 'languageSwitch' ? duration : 0,
      translationLoadTime: operationType === 'translationLoad' ? duration : 0,
      componentRenderTime: operationType === 'componentRender' ? duration : 0,
      memoryUsage: endMemory && startMemory ? endMemory - startMemory : undefined,
      cacheHitRate: this.totalOperations > 0 ? (this.cacheHits / this.totalOperations) * 100 : 0,
      errorRate: this.totalOperations > 0 ? (this.errors / this.totalOperations) * 100 : 0,
      timestamp: Date.now()
    };

    this.metrics.push(metric);
    this.totalOperations++;

    // Garder seulement les 100 dernières métriques
    if (this.metrics.length > 100) {
      this.metrics = this.metrics.slice(-100);
    }
  }

  private checkThresholds(
    operationType: 'languageSwitch' | 'translationLoad' | 'componentRender',
    duration: number
  ): void {
    let threshold: number;
    let operationName: string;

    switch (operationType) {
      case 'languageSwitch':
        threshold = this.thresholds.maxLanguageSwitchTime;
        operationName = $_("domains.common.form.changementDeLangue");
        break;
      case 'translationLoad':
        threshold = this.thresholds.maxTranslationLoadTime;
        operationName = $_("domains.common.form.chargementDesTraductions");
        break;
      case 'componentRender':
        threshold = this.thresholds.maxComponentRenderTime;
        operationName = $_("domains.common.form.renduDesComposants");
        break;
      default:
        return;
    }

    if (duration > threshold) {
      console.warn(
        `⚠️ Performance i18n: ${operationName} lent (${duration.toFixed(2)}ms > ${threshold}ms)`
      );
    }
  }

  private getMemoryUsage(): number | undefined {
    if (typeof performance !== 'undefined' && (performance as any).memory) {
      return (performance as any).memory.usedJSHeapSize;
    }
    return undefined;
  }

  private analyzeMemoryTrend(): 'stable' | 'increasing' | 'decreasing' {
    const recentMetrics = this.metrics.slice(-10);
    const memoryMetrics = recentMetrics
      .map(m => m.memoryUsage)
      .filter((m): m is number => m !== undefined);

    if (memoryMetrics.length < 3) {
      return 'stable';
    }

    const first = memoryMetrics[0];
    const last = memoryMetrics[memoryMetrics.length - 1];
    const difference = last - first;
    const threshold = 100 * 1024; // 100KB

    if (difference > threshold) {
      return 'increasing';
    } else if (difference < -threshold) {
      return 'decreasing';
    } else {
      return 'stable';
    }
  }
}

// Instance globale du moniteur
export const i18nPerformanceMonitor = I18nPerformanceMonitor.getInstance();

// Fonction utilitaire pour mesurer les opérations i18n
export async function measureI18nOperation<T>(
  operationType: 'languageSwitch' | 'translationLoad' | 'componentRender',
  operation: () => Promise<T>
): Promise<T> {
  return i18nPerformanceMonitor.measureOperation(operationType, operation);
}

// Hook pour intégrer le monitoring dans les composants Svelte
export function createI18nPerformanceHook(...args: any[]): any {
  return {
    measureLanguageSwitch: <T>(operation: () => Promise<T>) =>
      measureI18nOperation('languageSwitch', operation),

    measureTranslationLoad: <T>(operation: () => Promise<T>) =>
      measureI18nOperation('translationLoad', operation),

    measureComponentRender: <T>(operation: () => Promise<T>) =>
      measureI18nOperation('componentRender', operation),

    recordCacheHit: () => i18nPerformanceMonitor.recordCacheHit(),
    recordCacheMiss: () => i18nPerformanceMonitor.recordCacheMiss(),
    recordError: () => i18nPerformanceMonitor.recordError(),

    getMetrics: () => i18nPerformanceMonitor.getCurrentMetrics(),
    generateReport: () => i18nPerformanceMonitor.generateReport()
  };
}