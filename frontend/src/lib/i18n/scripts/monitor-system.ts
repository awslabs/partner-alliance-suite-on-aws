#!/usr/bin/env tsx
/**
 * Script de Monitoring Continu du Système i18n - Task 10.1
 * 
 * Ce script surveille en continu la santé du système i18n et génère
 * des alertes en cas de problèmes détectés.
 */

import { promises as fs } from 'fs';
import path from 'path';
import { CompleteSystemValidator } from './validate-complete-system';
import { TranslationFileManager } from './utils/file-manager';
import { TranslationValidator } from './utils/validation';
import { TranslationAssembler } from '../locales/index';

interface MonitoringConfig {
  interval: number; // en millisecondes
  thresholds: {
    performance: number; // temps max en ms
    memory: number; // mémoire max en MB
    coverage: number; // pourcentage min de couverture
    errorRate: number; // taux d'erreur max en %
  };
  alerts: {
    email?: string[];
    webhook?: string;
    logFile: string;
  };
}

interface MonitoringMetrics {
  timestamp: Date;
  systemHealth: {
    overall: string;
    score: number;
  };
  performance: {
    validationTime: number;
    assemblyTime: number;
    memoryUsage: number;
  };
  coverage: {
    overall: number;
    byDomain: Record<string, number>;
    inconsistencies: number;
  };
  errors: {
    count: number;
    types: string[];
    critical: boolean;
  };
  trends: {
    performanceTrend: 'improving' | 'stable' | 'degrading';
    coverageTrend: 'improving' | 'stable' | 'degrading';
  };
}

class I18nSystemMonitor {
  private config: MonitoringConfig;
  private validator: CompleteSystemValidator;
  private fileManager: TranslationFileManager;
  private translationValidator: TranslationValidator;
  private translationAssembler: TranslationAssembler;
  private metrics: MonitoringMetrics[] = [];
  private isRunning = false;

  constructor(config?: Partial<MonitoringConfig>) {
    this.config = {
      interval: 5 * 60 * 1000, // 5 minutes par défaut
      thresholds: {
        performance: 10000, // 10 secondes
        memory: 200, // 200MB
        coverage: 90, // 90%
        errorRate: 5 // 5%
      },
      alerts: {
        logFile: path.join(process.cwd(), 'logs/i18n-monitoring.log')
      },
      ...config
    };

    this.validator = new CompleteSystemValidator();
    this.fileManager = new TranslationFileManager();
    this.translationValidator = new TranslationValidator();
    this.translationAssembler = new TranslationAssembler();
  }

  async startMonitoring(): Promise<void> {
    console.log('🔍 Démarrage du monitoring i18n...');
    console.log(`📊 Intervalle: ${this.config.interval / 1000}s`);
    console.log(`📋 Seuils configurés:`);
    console.log(`   Performance: ${this.config.thresholds.performance}ms`);
    console.log(`   Mémoire: ${this.config.thresholds.memory}MB`);
    console.log(`   Couverture: ${this.config.thresholds.coverage}%`);
    console.log();

    this.isRunning = true;

    // Première vérification immédiate
    await this.performCheck();

    // Monitoring continu
    while (this.isRunning) {
      await new Promise(resolve => setTimeout(resolve, this.config.interval));
      if (this.isRunning) {
        await this.performCheck();
      }
    }
  }

  stopMonitoring(): void {
    console.log('⏹️  Arrêt du monitoring...');
    this.isRunning = false;
  }

  private async performCheck(): Promise<void> {
    const startTime = Date.now();
    console.log(`🔍 Vérification système - ${new Date().toLocaleTimeString()}`);

    try {
      // Collecter les métriques
      const metrics = await this.collectMetrics();
      this.metrics.push(metrics);

      // Maintenir seulement les 100 dernières métriques
      if (this.metrics.length > 100) {
        this.metrics = this.metrics.slice(-100);
      }

      // Analyser et alerter si nécessaire
      await this.analyzeMetrics(metrics);

      // Logger les métriques
      await this.logMetrics(metrics);

      const duration = Date.now() - startTime;
      console.log(`✅ Vérification terminée (${duration}ms)`);

    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : String(error);
      console.error('❌ Erreur lors de la vérification:', errorMessage);
      await this.logError(error instanceof Error ? error : new Error(String(error)));
    }

    console.log(); // Ligne vide pour la lisibilité
  }

  private async collectMetrics(): Promise<MonitoringMetrics> {
    const timestamp = new Date();

    // Métriques de santé système
    const healthStart = Date.now();
    const systemHealth = await this.validator.validateCompleteSystem();
    const validationTime = Date.now() - healthStart;

    // Métriques de performance
    const memoryUsage = process.memoryUsage().heapUsed / 1024 / 1024; // MB

    const assemblyStart = Date.now();
    try {
      const assembler = new (await import('../locales/index')).TranslationAssembler();
      await assembler.assembleAllLanguages();
    } catch (error) {
      // Erreur d'assemblage
    }
    const assemblyTime = Date.now() - assemblyStart;

    // Métriques de couverture
    const coverage = await this.calculateCoverage();
    // Use existing validation method instead of non-existent findInconsistencies
    let inconsistencies: any[] = [];
    try {
      const allLanguages = await this.translationAssembler.assembleAllLanguages();
      const consistencyResult = this.translationValidator.validateLanguageConsistency(allLanguages);
      inconsistencies = consistencyResult.warnings;
    } catch (error) {
      inconsistencies = [];
    }

    // Métriques d'erreurs
    const errors = {
      count: systemHealth.categories.reduce((sum, cat) => sum + cat.errors.length, 0),
      types: systemHealth.categories
        .filter(cat => cat.errors.length > 0)
        .map(cat => cat.category),
      critical: systemHealth.overall === 'CRITICAL'
    };

    // Tendances (basées sur les 10 dernières métriques)
    const trends = this.calculateTrends();

    return {
      timestamp,
      systemHealth: {
        overall: systemHealth.overall,
        score: systemHealth.score
      },
      performance: {
        validationTime,
        assemblyTime,
        memoryUsage
      },
      coverage: {
        overall: coverage.overall,
        byDomain: coverage.byDomain,
        inconsistencies: inconsistencies.length
      },
      errors,
      trends
    };
  }

  private async calculateCoverage(): Promise<{
    overall: number;
    byDomain: Record<string, number>;
  }> {
    try {
      const domains = await this.fileManager.getAllDomains();
      const languages = await this.fileManager.getAllLanguages();

      let totalKeys = 0;
      let consistentKeys = 0;
      const byDomain: Record<string, number> = {};

      for (const domain of domains) {
        const translations: Record<string, any> = {};
        for (const lang of languages) {
          try {
            translations[lang] = await this.fileManager.loadDomainTranslations(domain, lang);
          } catch (error) {
            translations[lang] = {};
          }
        }

        // Calculer la couverture pour ce domaine
        const domainKeys = this.getAllKeys(translations[languages[0]] || {});
        const domainConsistentKeys = domainKeys.filter(key => 
          languages.every(lang => this.hasKey(translations[lang] || {}, key))
        );

        const domainCoverage = domainKeys.length > 0 
          ? (domainConsistentKeys.length / domainKeys.length) * 100 
          : 100;

        byDomain[domain] = Math.round(domainCoverage);
        totalKeys += domainKeys.length;
        consistentKeys += domainConsistentKeys.length;
      }

      const overall = totalKeys > 0 ? (consistentKeys / totalKeys) * 100 : 100;

      return {
        overall: Math.round(overall),
        byDomain
      };

    } catch (error) {
      return { overall: 0, byDomain: {} };
    }
  }

  private calculateTrends(): {
    performanceTrend: 'improving' | 'stable' | 'degrading';
    coverageTrend: 'improving' | 'stable' | 'degrading';
  } {
    if (this.metrics.length < 5) {
      return { performanceTrend: 'stable', coverageTrend: 'stable' };
    }

    const recent = this.metrics.slice(-5);
    const older = this.metrics.slice(-10, -5);

    if (older.length === 0) {
      return { performanceTrend: 'stable', coverageTrend: 'stable' };
    }

    // Tendance performance (temps de validation)
    const recentPerf = recent.reduce((sum, m) => sum + m.performance.validationTime, 0) / recent.length;
    const olderPerf = older.reduce((sum, m) => sum + m.performance.validationTime, 0) / older.length;
    
    let performanceTrend: 'improving' | 'stable' | 'degrading' = 'stable';
    if (recentPerf < olderPerf * 0.9) performanceTrend = 'improving';
    else if (recentPerf > olderPerf * 1.1) performanceTrend = 'degrading';

    // Tendance couverture
    const recentCov = recent.reduce((sum, m) => sum + m.coverage.overall, 0) / recent.length;
    const olderCov = older.reduce((sum, m) => sum + m.coverage.overall, 0) / older.length;
    
    let coverageTrend: 'improving' | 'stable' | 'degrading' = 'stable';
    if (recentCov > olderCov + 1) coverageTrend = 'improving';
    else if (recentCov < olderCov - 1) coverageTrend = 'degrading';

    return { performanceTrend, coverageTrend };
  }

  private async analyzeMetrics(metrics: MonitoringMetrics): Promise<void> {
    const alerts: string[] = [];

    // Vérifier les seuils de performance
    if (metrics.performance.validationTime > this.config.thresholds.performance) {
      alerts.push(`⚠️  Performance dégradée: validation ${metrics.performance.validationTime}ms (seuil: ${this.config.thresholds.performance}ms)`);
    }

    if (metrics.performance.memoryUsage > this.config.thresholds.memory) {
      alerts.push(`⚠️  Utilisation mémoire élevée: ${Math.round(metrics.performance.memoryUsage)}MB (seuil: ${this.config.thresholds.memory}MB)`);
    }

    // Vérifier la couverture
    if (metrics.coverage.overall < this.config.thresholds.coverage) {
      alerts.push(`⚠️  Couverture insuffisante: ${metrics.coverage.overall}% (seuil: ${this.config.thresholds.coverage}%)`);
    }

    // Vérifier les incohérences
    if (metrics.coverage.inconsistencies > 0) {
      alerts.push(`⚠️  ${metrics.coverage.inconsistencies} incohérence(s) détectée(s) entre les langues`);
    }

    // Vérifier les erreurs critiques
    if (metrics.errors.critical) {
      alerts.push(`🚨 Erreurs critiques détectées: ${metrics.errors.types.join(', ')}`);
    }

    // Vérifier les tendances
    if (metrics.trends.performanceTrend === 'degrading') {
      alerts.push(`📉 Tendance performance: dégradation détectée`);
    }

    if (metrics.trends.coverageTrend === 'degrading') {
      alerts.push(`📉 Tendance couverture: dégradation détectée`);
    }

    // Afficher les alertes
    if (alerts.length > 0) {
      console.log('🚨 ALERTES DÉTECTÉES:');
      for (const alert of alerts) {
        console.log(`   ${alert}`);
      }
      
      // Envoyer les alertes si configuré
      await this.sendAlerts(alerts, metrics);
    } else {
      console.log(`✅ Système sain - Score: ${metrics.systemHealth.score}%`);
    }

    // Afficher un résumé des métriques
    console.log(`📊 Métriques:`);
    console.log(`   Validation: ${metrics.performance.validationTime}ms`);
    console.log(`   Assemblage: ${metrics.performance.assemblyTime}ms`);
    console.log(`   Mémoire: ${Math.round(metrics.performance.memoryUsage)}MB`);
    console.log(`   Couverture: ${metrics.coverage.overall}%`);
    console.log(`   Incohérences: ${metrics.coverage.inconsistencies}`);
  }

  private async sendAlerts(alerts: string[], metrics: MonitoringMetrics): Promise<void> {
    const alertMessage = {
      timestamp: metrics.timestamp.toISOString(),
      severity: metrics.errors.critical ? 'CRITICAL' : 'WARNING',
      alerts,
      metrics: {
        systemScore: metrics.systemHealth.score,
        performance: metrics.performance,
        coverage: metrics.coverage.overall
      }
    };

    // Log vers fichier
    await this.logAlert(alertMessage);

    // Webhook si configuré
    if (this.config.alerts.webhook) {
      try {
        // Use global fetch if available, otherwise skip webhook
        if (typeof fetch === 'undefined') {
          console.warn('Fetch not available, skipping webhook');
          return;
        }
        await fetch(this.config.alerts.webhook, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(alertMessage)
        });
      } catch (error) {
        console.error('Erreur envoi webhook:', error instanceof Error ? error.message : String(error));
      }
    }
  }

  private async logMetrics(metrics: MonitoringMetrics): Promise<void> {
    const logEntry = {
      timestamp: metrics.timestamp.toISOString(),
      type: 'metrics',
      data: metrics
    };

    await this.writeLog(logEntry);
  }

  private async logAlert(alert: any): Promise<void> {
    const logEntry = {
      timestamp: new Date().toISOString(),
      type: 'alert',
      data: alert
    };

    await this.writeLog(logEntry);
  }

  private async logError(error: Error): Promise<void> {
    const logEntry = {
      timestamp: new Date().toISOString(),
      type: 'error',
      data: {
        message: error.message,
        stack: error.stack
      }
    };

    await this.writeLog(logEntry);
  }

  private async writeLog(entry: any): Promise<void> {
    try {
      const logDir = path.dirname(this.config.alerts.logFile);
      await fs.mkdir(logDir, { recursive: true });
      
      const logLine = JSON.stringify(entry) + '\n';
      await fs.appendFile(this.config.alerts.logFile, logLine);
    } catch (error) {
      console.error('Erreur écriture log:', error instanceof Error ? error.message : String(error));
    }
  }

  // Méthodes utilitaires
  private getAllKeys(obj: any, prefix = ''): string[] {
    const keys: string[] = [];
    for (const [key, value] of Object.entries(obj)) {
      const fullKey = prefix ? `${prefix}.${key}` : key;
      if (typeof value === 'string') {
        keys.push(fullKey);
      } else if (typeof value === 'object' && value !== null) {
        keys.push(...this.getAllKeys(value, fullKey));
      }
    }
    return keys;
  }

  private hasKey(obj: any, keyPath: string): boolean {
    const keys = keyPath.split('.');
    let current = obj;
    
    for (const key of keys) {
      if (!current || typeof current !== 'object' || !(key in current)) {
        return false;
      }
      current = current[key];
    }
    
    return typeof current === 'string';
  }

  // Méthodes de rapport
  async generateDailyReport(): Promise<void> {
    if (this.metrics.length === 0) {
      console.log('Aucune métrique disponible pour le rapport');
      return;
    }

    const today = new Date();
    const todayMetrics = this.metrics.filter(m => 
      m.timestamp.toDateString() === today.toDateString()
    );

    if (todayMetrics.length === 0) {
      console.log('Aucune métrique pour aujourd\'hui');
      return;
    }

    console.log('\n📊 RAPPORT QUOTIDIEN I18N');
    console.log('=' .repeat(40));
    console.log(`📅 Date: ${today.toLocaleDateString()}`);
    console.log(`🔍 Vérifications: ${todayMetrics.length}`);

    // Moyennes de la journée
    const avgScore = todayMetrics.reduce((sum, m) => sum + m.systemHealth.score, 0) / todayMetrics.length;
    const avgValidation = todayMetrics.reduce((sum, m) => sum + m.performance.validationTime, 0) / todayMetrics.length;
    const avgCoverage = todayMetrics.reduce((sum, m) => sum + m.coverage.overall, 0) / todayMetrics.length;

    console.log(`📈 Score moyen: ${Math.round(avgScore)}%`);
    console.log(`⏱️  Validation moyenne: ${Math.round(avgValidation)}ms`);
    console.log(`📊 Couverture moyenne: ${Math.round(avgCoverage)}%`);

    // Alertes de la journée
    const alertCount = todayMetrics.reduce((sum, m) => 
      sum + (m.errors.count > 0 ? 1 : 0), 0
    );
    console.log(`🚨 Alertes: ${alertCount}`);

    // Tendances
    const lastMetric = todayMetrics[todayMetrics.length - 1];
    console.log(`📈 Tendance performance: ${lastMetric.trends.performanceTrend}`);
    console.log(`📈 Tendance couverture: ${lastMetric.trends.coverageTrend}`);
  }
}

// Configuration par défaut pour différents environnements
const configs = {
  development: {
    interval: 30 * 1000, // 30 secondes
    thresholds: {
      performance: 15000, // Plus permissif en dev
      memory: 300,
      coverage: 80,
      errorRate: 10
    }
  },
  production: {
    interval: 5 * 60 * 1000, // 5 minutes
    thresholds: {
      performance: 5000, // Plus strict en prod
      memory: 150,
      coverage: 95,
      errorRate: 2
    }
  }
};

// Point d'entrée principal
async function main() {
  const env = process.env.NODE_ENV || 'development';
  const config = (configs as any)[env] || configs.development;

  const monitor = new I18nSystemMonitor(config);

  // Gestion des signaux pour arrêt propre
  process.on('SIGINT', () => {
    console.log('\n⚠️  Signal d\'interruption reçu');
    monitor.stopMonitoring();
    process.exit(0);
  });

  process.on('SIGTERM', () => {
    console.log('\n⚠️  Signal de terminaison reçu');
    monitor.stopMonitoring();
    process.exit(0);
  });

  // Démarrer le monitoring
  try {
    await monitor.startMonitoring();
  } catch (error) {
    console.error('💥 Erreur fatale du monitoring:', error instanceof Error ? error.message : String(error));
    process.exit(1);
  }
}

// Exécuter si appelé directement
if (import.meta.url === `file://${process.argv[1]}`) {
  main();
}

export { I18nSystemMonitor };
export type { MonitoringConfig, MonitoringMetrics };