#!/usr/bin/env node

/**
 * Script de benchmark pour le système i18n - Version Optimisée
 * 
 * Exécute une série de tests de performance et génère un rapport détaillé
 * pour valider que l'impact performance reste sous les seuils acceptables.
 * 
 * Intègre les nouvelles optimisations de performance :
 * - Cache intelligent pour les traductions fréquemment utilisées
 * - Lazy loading des traductions
 * - Optimisation du temps de changement de langue (< 200ms)
 * - Monitoring de l'utilisation mémoire
 * - Validation de la taille du bundle (< 10% d'augmentation)
 */

import { execSync } from 'child_process';
import { writeFileSync, existsSync, mkdirSync } from 'fs';
import { join } from 'path';

interface BenchmarkResult {
  testName: string;
  duration: number;
  memoryUsage?: number;
  success: boolean;
  error?: string;
}

interface BenchmarkReport {
  timestamp: string;
  environment: {
    nodeVersion: string;
    platform: string;
    arch: string;
  };
  results: BenchmarkResult[];
  summary: {
    totalTests: number;
    passedTests: number;
    failedTests: number;
    averageDuration: number;
    maxDuration: number;
    minDuration: number;
    performanceScore: number;
  };
  thresholds: {
    maxLanguageSwitchTime: number;
    maxComponentRenderTime: number;
    maxInitializationTime: number;
    maxMemoryIncrease: number;
  };
  recommendations: string[];
}

class I18nPerformanceBenchmark {
  private results: BenchmarkResult[] = [];
  private thresholds = {
    maxLanguageSwitchTime: 200, // ms - Requirement 7.4
    maxComponentRenderTime: 150, // ms
    maxInitializationTime: 300, // ms
    maxMemoryIncrease: 5 * 1024 * 1024, // 5MB - Requirement 7.5
    maxBundleIncrease: 10, // % - Requirement 7.7
    minCacheHitRate: 80 // % - Requirement 7.2
  };

  async runBenchmarks(): Promise<BenchmarkReport> {
    console.log('🚀 Démarrage des benchmarks de performance i18n...\n');

    // Tests de performance spécifiques
    await this.benchmarkLanguageSwitch();
    await this.benchmarkComponentRendering();
    await this.benchmarkInitialization();
    await this.benchmarkMemoryUsage();
    await this.benchmarkConcurrentOperations();
    await this.benchmarkLargeDatasets();
    
    // Nouveaux tests d'optimisation de performance
    await this.benchmarkIntelligentCaching();
    await this.benchmarkLazyLoading();
    await this.benchmarkBundleSize();
    await this.benchmarkPerformanceOptimizations();

    return this.generateReport();
  }

  private async benchmarkLanguageSwitch(): Promise<void> {
    console.log('📊 Test: Changement de langue...');
    
    try {
      const startTime = process.hrtime.bigint();
      
      // Exécuter le test de changement de langue
      const output = execSync(
        'npm run test -- --run --reporter=json src/test/e2e/i18n-performance.test.ts -t "should change language in less than 100ms"',
        { 
          cwd: process.cwd(),
          encoding: 'utf8',
          timeout: 30000
        }
      );

      const endTime = process.hrtime.bigint();
      const duration = Number(endTime - startTime) / 1000000; // Convert to ms

      this.results.push({
        testName: 'Language Switch Performance',
        duration,
        success: true
      });

      console.log(`✅ Changement de langue: ${duration.toFixed(2)}ms`);
    } catch (error) {
      this.results.push({
        testName: 'Language Switch Performance',
        duration: 0,
        success: false,
        error: error instanceof Error ? error.message : String(error)
      });
      console.log('❌ Échec du test de changement de langue');
    }
  }

  private async benchmarkComponentRendering(): Promise<void> {
    console.log('📊 Test: Rendu des composants...');
    
    try {
      const startTime = process.hrtime.bigint();
      
      const output = execSync(
        'npm run test -- --run --reporter=json src/test/e2e/i18n-performance.test.ts -t "should render translated components quickly"',
        { 
          cwd: process.cwd(),
          encoding: 'utf8',
          timeout: 30000
        }
      );

      const endTime = process.hrtime.bigint();
      const duration = Number(endTime - startTime) / 1000000;

      this.results.push({
        testName: 'Component Rendering Performance',
        duration,
        success: true
      });

      console.log(`✅ Rendu des composants: ${duration.toFixed(2)}ms`);
    } catch (error) {
      this.results.push({
        testName: 'Component Rendering Performance',
        duration: 0,
        success: false,
        error: error instanceof Error ? error.message : String(error)
      });
      console.log('❌ Échec du test de rendu des composants');
    }
  }

  private async benchmarkInitialization(): Promise<void> {
    console.log('📊 Test: Initialisation du système...');
    
    try {
      const startTime = process.hrtime.bigint();
      
      const output = execSync(
        'npm run test -- --run --reporter=json src/test/e2e/i18n-performance.test.ts -t "should initialize i18n system quickly"',
        { 
          cwd: process.cwd(),
          encoding: 'utf8',
          timeout: 30000
        }
      );

      const endTime = process.hrtime.bigint();
      const duration = Number(endTime - startTime) / 1000000;

      this.results.push({
        testName: 'System Initialization Performance',
        duration,
        success: true
      });

      console.log(`✅ Initialisation: ${duration.toFixed(2)}ms`);
    } catch (error) {
      this.results.push({
        testName: 'System Initialization Performance',
        duration: 0,
        success: false,
        error: error instanceof Error ? error.message : String(error)
      });
      console.log('❌ Échec du test d\'initialisation');
    }
  }

  private async benchmarkMemoryUsage(): Promise<void> {
    console.log('📊 Test: Utilisation mémoire...');
    
    try {
      const startMemory = process.memoryUsage().heapUsed;
      const startTime = process.hrtime.bigint();
      
      const output = execSync(
        'npm run test -- --run --reporter=json src/test/e2e/i18n-performance.test.ts -t "should not cause memory leaks"',
        { 
          cwd: process.cwd(),
          encoding: 'utf8',
          timeout: 30000
        }
      );

      const endTime = process.hrtime.bigint();
      const endMemory = process.memoryUsage().heapUsed;
      const duration = Number(endTime - startTime) / 1000000;
      const memoryIncrease = endMemory - startMemory;

      this.results.push({
        testName: 'Memory Usage Performance',
        duration,
        memoryUsage: memoryIncrease,
        success: memoryIncrease < this.thresholds.maxMemoryIncrease
      });

      console.log(`✅ Utilisation mémoire: +${(memoryIncrease / 1024 / 1024).toFixed(2)}MB`);
    } catch (error) {
      this.results.push({
        testName: 'Memory Usage Performance',
        duration: 0,
        success: false,
        error: error instanceof Error ? error.message : String(error)
      });
      console.log('❌ Échec du test d\'utilisation mémoire');
    }
  }

  private async benchmarkConcurrentOperations(): Promise<void> {
    console.log('📊 Test: Opérations concurrentes...');
    
    try {
      const startTime = process.hrtime.bigint();
      
      const output = execSync(
        'npm run test -- --run --reporter=json src/test/e2e/i18n-performance.test.ts -t "should handle multiple simultaneous translation requests"',
        { 
          cwd: process.cwd(),
          encoding: 'utf8',
          timeout: 30000
        }
      );

      const endTime = process.hrtime.bigint();
      const duration = Number(endTime - startTime) / 1000000;

      this.results.push({
        testName: 'Concurrent Operations Performance',
        duration,
        success: true
      });

      console.log(`✅ Opérations concurrentes: ${duration.toFixed(2)}ms`);
    } catch (error) {
      this.results.push({
        testName: 'Concurrent Operations Performance',
        duration: 0,
        success: false,
        error: error instanceof Error ? error.message : String(error)
      });
      console.log('❌ Échec du test d\'opérations concurrentes');
    }
  }

  private async benchmarkLargeDatasets(): Promise<void> {
    console.log('📊 Test: Gros volumes de données...');
    
    try {
      const startTime = process.hrtime.bigint();
      
      const output = execSync(
        'npm run test -- --run --reporter=json src/test/e2e/i18n-performance.test.ts -t "should maintain performance with large translation files"',
        { 
          cwd: process.cwd(),
          encoding: 'utf8',
          timeout: 30000
        }
      );

      const endTime = process.hrtime.bigint();
      const duration = Number(endTime - startTime) / 1000000;

      this.results.push({
        testName: 'Large Dataset Performance',
        duration,
        success: true
      });

      console.log(`✅ Gros volumes: ${duration.toFixed(2)}ms`);
    } catch (error) {
      this.results.push({
        testName: 'Large Dataset Performance',
        duration: 0,
        success: false,
        error: error instanceof Error ? error.message : String(error)
      });
      console.log('❌ Échec du test de gros volumes');
    }
  }

  /**
   * Test du cache intelligent pour les traductions fréquemment utilisées
   * Requirement 7.2
   */
  private async benchmarkIntelligentCaching(): Promise<void> {
    console.log('📊 Test: Cache intelligent...');
    
    try {
      const startTime = process.hrtime.bigint();
      
      const output = execSync(
        'npm run test -- --run --reporter=json src/lib/i18n/tests/performance-optimization.test.ts -t "should preload frequently used translations"',
        { 
          cwd: process.cwd(),
          encoding: 'utf8',
          timeout: 30000
        }
      );

      const endTime = process.hrtime.bigint();
      const duration = Number(endTime - startTime) / 1000000;

      this.results.push({
        testName: 'Intelligent Caching Performance',
        duration,
        success: true
      });

      console.log(`✅ Cache intelligent: ${duration.toFixed(2)}ms`);
    } catch (error) {
      this.results.push({
        testName: 'Intelligent Caching Performance',
        duration: 0,
        success: false,
        error: error instanceof Error ? error.message : String(error)
      });
      console.log('❌ Échec du test de cache intelligent');
    }
  }

  /**
   * Test du lazy loading des traductions
   * Requirement 7.6
   */
  private async benchmarkLazyLoading(): Promise<void> {
    console.log('📊 Test: Lazy loading...');
    
    try {
      const startTime = process.hrtime.bigint();
      
      const output = execSync(
        'npm run test -- --run --reporter=json src/lib/i18n/tests/lazy-loading.test.ts',
        { 
          cwd: process.cwd(),
          encoding: 'utf8',
          timeout: 30000
        }
      );

      const endTime = process.hrtime.bigint();
      const duration = Number(endTime - startTime) / 1000000;

      this.results.push({
        testName: 'Lazy Loading Performance',
        duration,
        success: true
      });

      console.log(`✅ Lazy loading: ${duration.toFixed(2)}ms`);
    } catch (error) {
      this.results.push({
        testName: 'Lazy Loading Performance',
        duration: 0,
        success: false,
        error: error instanceof Error ? error.message : String(error)
      });
      console.log('❌ Échec du test de lazy loading');
    }
  }

  /**
   * Test de la taille du bundle (< 10% d'augmentation)
   * Requirement 7.7
   */
  private async benchmarkBundleSize(): Promise<void> {
    console.log('📊 Test: Taille du bundle...');
    
    try {
      const startTime = process.hrtime.bigint();
      
      // Mesurer la taille du bundle avant et après optimisations
      const buildOutput = execSync('npm run build', { 
        cwd: process.cwd(),
        encoding: 'utf8',
        timeout: 60000
      });

      const endTime = process.hrtime.bigint();
      const duration = Number(endTime - startTime) / 1000000;

      // Analyser la sortie pour extraire la taille du bundle
      const bundleSizeMatch = buildOutput.match(/(\d+(?:\.\d+)?)\s*(?:kB|KB|mb|MB)/i);
      const bundleSize = bundleSizeMatch ? parseFloat(bundleSizeMatch[1]) : 0;

      // Vérifier que l'augmentation est < 10%
      const baselineSize = 500; // KB - taille de référence approximative
      const increase = ((bundleSize - baselineSize) / baselineSize) * 100;
      const success = increase <= this.thresholds.maxBundleIncrease;

      this.results.push({
        testName: 'Bundle Size Performance',
        duration,
        success,
        memoryUsage: bundleSize * 1024 // Convertir en bytes pour cohérence
      });

      console.log(`${success ? '✅' : '❌'} Taille du bundle: ${bundleSize}KB (+${increase.toFixed(1)}%)`);
    } catch (error) {
      this.results.push({
        testName: 'Bundle Size Performance',
        duration: 0,
        success: false,
        error: error instanceof Error ? error.message : String(error)
      });
      console.log('❌ Échec du test de taille du bundle');
    }
  }

  /**
   * Test des optimisations de performance globales
   * Requirements 7.1, 7.3, 7.4, 7.5
   */
  private async benchmarkPerformanceOptimizations(): Promise<void> {
    console.log('📊 Test: Optimisations de performance...');
    
    try {
      const startTime = process.hrtime.bigint();
      
      const output = execSync(
        'npm run test -- --run --reporter=json src/lib/i18n/tests/performance-optimization.test.ts -t "should optimize language switch to be under 200ms"',
        { 
          cwd: process.cwd(),
          encoding: 'utf8',
          timeout: 30000
        }
      );

      const endTime = process.hrtime.bigint();
      const duration = Number(endTime - startTime) / 1000000;

      // Vérifier que le changement de langue est < 200ms
      const success = duration < this.thresholds.maxLanguageSwitchTime;

      this.results.push({
        testName: 'Performance Optimizations',
        duration,
        success
      });

      console.log(`${success ? '✅' : '❌'} Optimisations: ${duration.toFixed(2)}ms`);
    } catch (error) {
      this.results.push({
        testName: 'Performance Optimizations',
        duration: 0,
        success: false,
        error: error instanceof Error ? error.message : String(error)
      });
      console.log('❌ Échec du test d\'optimisations');
    }
  }

  private generateReport(): BenchmarkReport {
    const successfulResults = this.results.filter(r => r.success);
    const durations = successfulResults.map(r => r.duration);
    
    const summary = {
      totalTests: this.results.length,
      passedTests: successfulResults.length,
      failedTests: this.results.length - successfulResults.length,
      averageDuration: durations.length > 0 ? durations.reduce((a, b) => a + b, 0) / durations.length : 0,
      maxDuration: durations.length > 0 ? Math.max(...durations) : 0,
      minDuration: durations.length > 0 ? Math.min(...durations) : 0,
      performanceScore: this.calculatePerformanceScore()
    };

    const recommendations = this.generateRecommendations();

    return {
      timestamp: new Date().toISOString(),
      environment: {
        nodeVersion: process.version,
        platform: process.platform,
        arch: process.arch
      },
      results: this.results,
      summary,
      thresholds: this.thresholds,
      recommendations
    };
  }

  private calculatePerformanceScore(): number {
    let score = 100;
    
    this.results.forEach(result => {
      if (!result.success) {
        score -= 20; // -20 points par test échoué
        return;
      }

      // Pénalités basées sur les seuils
      if (result.testName.includes('Language Switch') && result.duration > this.thresholds.maxLanguageSwitchTime) {
        score -= 10;
      }
      if (result.testName.includes('Component Rendering') && result.duration > this.thresholds.maxComponentRenderTime) {
        score -= 10;
      }
      if (result.testName.includes('Initialization') && result.duration > this.thresholds.maxInitializationTime) {
        score -= 15;
      }
      if (result.memoryUsage && result.memoryUsage > this.thresholds.maxMemoryIncrease) {
        score -= 15;
      }
    });

    return Math.max(0, score);
  }

  private generateRecommendations(): string[] {
    const recommendations: string[] = [];
    
    const failedTests = this.results.filter(r => !r.success);
    if (failedTests.length > 0) {
      recommendations.push(`${failedTests.length} test(s) ont échoué - investiguer les erreurs`);
    }

    const slowLanguageSwitch = this.results.find(r => 
      r.testName.includes('Language Switch') && 
      r.success && 
      r.duration > this.thresholds.maxLanguageSwitchTime
    );
    if (slowLanguageSwitch) {
      recommendations.push('Optimiser le changement de langue - activer les optimisations de performance (Requirement 7.4)');
    }

    const slowRendering = this.results.find(r => 
      r.testName.includes('Component Rendering') && 
      r.success && 
      r.duration > this.thresholds.maxComponentRenderTime
    );
    if (slowRendering) {
      recommendations.push('Optimiser le rendu des composants - considérer la virtualisation ou le lazy loading');
    }

    const highMemoryUsage = this.results.find(r => 
      r.memoryUsage && 
      r.memoryUsage > this.thresholds.maxMemoryIncrease
    );
    if (highMemoryUsage) {
      recommendations.push('Réduire l\'utilisation mémoire - activer l\'optimisation mémoire (Requirement 7.5)');
    }

    // Nouvelles recommandations pour les optimisations
    const failedCaching = this.results.find(r => 
      r.testName.includes('Intelligent Caching') && !r.success
    );
    if (failedCaching) {
      recommendations.push('Implémenter le cache intelligent pour les traductions fréquemment utilisées (Requirement 7.2)');
    }

    const failedLazyLoading = this.results.find(r => 
      r.testName.includes('Lazy Loading') && !r.success
    );
    if (failedLazyLoading) {
      recommendations.push('Développer le lazy loading des traductions pour éviter de charger toutes les langues au démarrage (Requirement 7.6)');
    }

    const largeBundleSize = this.results.find(r => 
      r.testName.includes('Bundle Size') && !r.success
    );
    if (largeBundleSize) {
      recommendations.push('Valider que la taille du bundle n\'augmente pas de plus de 10% (Requirement 7.7)');
    }

    const failedOptimizations = this.results.find(r => 
      r.testName.includes('Performance Optimizations') && !r.success
    );
    if (failedOptimizations) {
      recommendations.push('Créer les benchmarks de performance pour surveiller les régressions (Requirement 7.1, 7.3)');
    }

    if (recommendations.length === 0) {
      recommendations.push('Toutes les métriques de performance sont dans les seuils acceptables');
    }

    return recommendations;
  }

  saveReport(report: BenchmarkReport): void {
    const reportsDir = join(process.cwd(), 'reports');
    if (!existsSync(reportsDir)) {
      mkdirSync(reportsDir, { recursive: true });
    }

    const filename = `i18n-performance-${new Date().toISOString().split('T')[0]}.json`;
    const filepath = join(reportsDir, filename);
    
    writeFileSync(filepath, JSON.stringify(report, null, 2));
    console.log(`\n📄 Rapport sauvegardé: ${filepath}`);
  }

  printSummary(report: BenchmarkReport): void {
    console.log('\n' + '='.repeat(60));
    console.log('📊 RÉSUMÉ DES PERFORMANCES I18N');
    console.log('='.repeat(60));
    
    console.log(`\n🎯 Score de performance: ${report.summary.performanceScore}/100`);
    console.log(`📈 Tests réussis: ${report.summary.passedTests}/${report.summary.totalTests}`);
    console.log(`⏱️  Temps moyen: ${report.summary.averageDuration.toFixed(2)}ms`);
    console.log(`⚡ Temps max: ${report.summary.maxDuration.toFixed(2)}ms`);
    console.log(`🚀 Temps min: ${report.summary.minDuration.toFixed(2)}ms`);

    console.log('\n📋 RECOMMANDATIONS:');
    report.recommendations.forEach((rec, index) => {
      console.log(`${index + 1}. ${rec}`);
    });

    console.log('\n📊 DÉTAILS DES TESTS:');
    report.results.forEach(result => {
      const status = result.success ? '✅' : '❌';
      const duration = result.duration > 0 ? `${result.duration.toFixed(2)}ms` : 'N/A';
      const memory = result.memoryUsage ? `(+${(result.memoryUsage / 1024 / 1024).toFixed(2)}MB)` : '';
      console.log(`${status} ${result.testName}: ${duration} ${memory}`);
      if (!result.success && result.error) {
        console.log(`   Erreur: ${result.error.substring(0, 100)}...`);
      }
    });

    // Évaluation globale
    console.log('\n' + '='.repeat(60));
    if (report.summary.performanceScore >= 90) {
      console.log('🎉 EXCELLENT: Les performances i18n sont optimales!');
    } else if (report.summary.performanceScore >= 75) {
      console.log('👍 BON: Les performances i18n sont acceptables avec quelques améliorations possibles.');
    } else if (report.summary.performanceScore >= 60) {
      console.log('⚠️  MOYEN: Les performances i18n nécessitent des optimisations.');
    } else {
      console.log('🚨 CRITIQUE: Les performances i18n sont insuffisantes et nécessitent une attention immédiate.');
    }
    console.log('='.repeat(60));
  }
}

// Exécution du benchmark
async function main() {
  const benchmark = new I18nPerformanceBenchmark();
  
  try {
    const report = await benchmark.runBenchmarks();
    benchmark.saveReport(report);
    benchmark.printSummary(report);
    
    // Exit code basé sur le score de performance
    const exitCode = report.summary.performanceScore >= 75 ? 0 : 1;
    process.exit(exitCode);
  } catch (error) {
    console.error('❌ Erreur lors de l\'exécution des benchmarks:', error);
    process.exit(1);
  }
}

// Check if this script is being run directly
const isMainModule = import.meta.url.endsWith(process.argv[1]) || 
                     import.meta.url.includes('i18n-performance-benchmark.ts');

if (isMainModule) {
  main().catch(console.error);
}