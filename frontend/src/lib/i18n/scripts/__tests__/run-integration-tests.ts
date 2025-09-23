#!/usr/bin/env tsx
/**
 * Script de lancement des tests d'intégration complets - Task 10
 * 
 * Ce script exécute tous les tests d'intégration et de validation finale
 * pour le système i18n, incluant les tests de performance et de robustesse.
 */

import { execSync } from 'child_process';
import { promises as fs } from 'fs';
import path from 'path';

interface TestResult {
  name: string;
  passed: boolean;
  duration: number;
  errors: string[];
  warnings: string[];
}

interface TestSuite {
  name: string;
  description: string;
  testFile: string;
  timeout: number;
}

class IntegrationTestRunner {
  private results: TestResult[] = [];
  private startTime: number = 0;

  private testSuites: TestSuite[] = [
    {
      name: 'Integration Final',
      description: 'Tests d\'intégration complets du workflow',
      testFile: 'integration-final.test.ts',
      timeout: 60000 // 1 minute
    },
    {
      name: 'Performance Benchmark',
      description: 'Tests de performance et de scalabilité',
      testFile: 'performance-benchmark.test.ts',
      timeout: 120000 // 2 minutes
    },
    {
      name: 'System Validation',
      description: 'Validation complète du système',
      testFile: 'system-validation.test.ts',
      timeout: 90000 // 1.5 minutes
    }
  ];

  async runAllTests(): Promise<void> {
    console.log('🚀 Démarrage des tests d\'intégration i18n - Task 10');
    console.log('=' .repeat(60));
    
    this.startTime = Date.now();
    
    // Préparer l'environnement de test
    await this.prepareTestEnvironment();
    
    // Exécuter chaque suite de tests
    for (const suite of this.testSuites) {
      await this.runTestSuite(suite);
    }
    
    // Générer le rapport final
    await this.generateFinalReport();
    
    // Nettoyer l'environnement
    await this.cleanupTestEnvironment();
    
    // Déterminer le code de sortie
    const hasFailures = this.results.some(r => !r.passed);
    if (hasFailures) {
      console.log('\n❌ Certains tests ont échoué');
      process.exit(1);
    } else {
      console.log('\n✅ Tous les tests d\'intégration ont réussi');
      process.exit(0);
    }
  }

  private async prepareTestEnvironment(): Promise<void> {
    console.log('📋 Préparation de l\'environnement de test...');
    
    // Créer les répertoires de test temporaires
    const tempDir = path.join(process.cwd(), 'frontend/src/lib/i18n/scripts/__tests__/temp');
    await fs.rm(tempDir, { recursive: true, force: true });
    await fs.mkdir(tempDir, { recursive: true });
    
    // Vérifier les dépendances
    await this.checkDependencies();
    
    console.log('✅ Environnement de test préparé');
  }

  private async checkDependencies(): Promise<void> {
    const requiredFiles = [
      'frontend/src/lib/i18n/scripts/utils/file-manager.ts',
      'frontend/src/lib/i18n/scripts/utils/key-parser.ts',
      'frontend/src/lib/i18n/scripts/utils/validation.ts',
      'frontend/src/lib/i18n/scripts/utils/backup-manager.ts'
    ];

    for (const file of requiredFiles) {
      try {
        await fs.access(file);
      } catch (error) {
        throw new Error(`Fichier requis manquant: ${file}`);
      }
    }
  }

  private async runTestSuite(suite: TestSuite): Promise<void> {
    console.log(`\n🧪 Exécution: ${suite.name}`);
    console.log(`📝 ${suite.description}`);
    console.log('-'.repeat(40));
    
    const startTime = Date.now();
    let passed = false;
    const errors: string[] = [];
    const warnings: string[] = [];
    
    try {
      // Construire la commande vitest
      const testPath = path.join(
        'frontend/src/lib/i18n/scripts/__tests__',
        suite.testFile
      );
      
      const command = `npx vitest run "${testPath}" --reporter=verbose --timeout=${suite.timeout}`;
      
      console.log(`⚡ Commande: ${command}`);
      
      // Exécuter les tests
      const output = execSync(command, {
        encoding: 'utf-8',
        cwd: process.cwd(),
        timeout: suite.timeout + 10000 // Timeout légèrement plus long
      });
      
      console.log(output);
      passed = true;
      
    } catch (error: any) {
      console.error(`❌ Erreur lors de l'exécution de ${suite.name}:`);
      console.error(error.message);
      
      if (error.stdout) {
        console.log('📤 Sortie standard:');
        console.log(error.stdout);
      }
      
      if (error.stderr) {
        console.error('📤 Sortie d\'erreur:');
        console.error(error.stderr);
        errors.push(error.stderr);
      }
      
      errors.push(error.message);
    }
    
    const duration = Date.now() - startTime;
    
    // Enregistrer le résultat
    this.results.push({
      name: suite.name,
      passed,
      duration,
      errors,
      warnings
    });
    
    // Afficher le résultat
    const status = passed ? '✅ RÉUSSI' : '❌ ÉCHOUÉ';
    const durationStr = `${(duration / 1000).toFixed(2)}s`;
    console.log(`${status} - ${suite.name} (${durationStr})`);
  }

  private async generateFinalReport(): Promise<void> {
    console.log('\n📊 RAPPORT FINAL DES TESTS D\'INTÉGRATION');
    console.log('=' .repeat(60));
    
    const totalDuration = Date.now() - this.startTime;
    const passedTests = this.results.filter(r => r.passed).length;
    const totalTests = this.results.length;
    
    console.log(`📈 Résumé: ${passedTests}/${totalTests} suites réussies`);
    console.log(`⏱️  Durée totale: ${(totalDuration / 1000).toFixed(2)}s`);
    console.log();
    
    // Détail par suite
    for (const result of this.results) {
      const status = result.passed ? '✅' : '❌';
      const duration = `${(result.duration / 1000).toFixed(2)}s`;
      
      console.log(`${status} ${result.name.padEnd(20)} ${duration}`);
      
      if (result.errors.length > 0) {
        console.log(`   Erreurs: ${result.errors.length}`);
        for (const error of result.errors.slice(0, 3)) { // Limiter à 3 erreurs
          console.log(`   - ${error.split('\n')[0]}`);
        }
      }
      
      if (result.warnings.length > 0) {
        console.log(`   Avertissements: ${result.warnings.length}`);
      }
    }
    
    // Générer un rapport JSON
    await this.generateJsonReport();
    
    // Recommandations
    await this.generateRecommendations();
  }

  private async generateJsonReport(): Promise<void> {
    const report = {
      timestamp: new Date().toISOString(),
      totalDuration: Date.now() - this.startTime,
      summary: {
        total: this.results.length,
        passed: this.results.filter(r => r.passed).length,
        failed: this.results.filter(r => !r.passed).length,
        successRate: (this.results.filter(r => r.passed).length / this.results.length) * 100
      },
      results: this.results,
      environment: {
        nodeVersion: process.version,
        platform: process.platform,
        cwd: process.cwd()
      }
    };
    
    const reportPath = path.join(
      process.cwd(),
      'frontend/src/lib/i18n/scripts/__tests__/temp/integration-report.json'
    );
    
    await fs.writeFile(reportPath, JSON.stringify(report, null, 2));
    console.log(`📄 Rapport JSON généré: ${reportPath}`);
  }

  private async generateRecommendations(): Promise<void> {
    console.log('\n💡 RECOMMANDATIONS');
    console.log('-'.repeat(30));
    
    const failedTests = this.results.filter(r => !r.passed);
    const slowTests = this.results.filter(r => r.duration > 30000); // Plus de 30s
    
    if (failedTests.length === 0) {
      console.log('✅ Tous les tests d\'intégration passent avec succès');
      console.log('✅ Le système i18n est prêt pour la production');
      console.log('✅ Aucune action corrective requise');
    } else {
      console.log('⚠️  Actions correctives recommandées:');
      
      for (const failed of failedTests) {
        console.log(`   - Corriger les erreurs dans ${failed.name}`);
        if (failed.errors.length > 0) {
          console.log(`     Erreur principale: ${failed.errors[0].split('\n')[0]}`);
        }
      }
    }
    
    if (slowTests.length > 0) {
      console.log('\n⚡ Optimisations de performance suggérées:');
      for (const slow of slowTests) {
        console.log(`   - ${slow.name}: ${(slow.duration / 1000).toFixed(2)}s (considérer l'optimisation)`);
      }
    }
    
    // Recommandations générales
    console.log('\n📋 Maintenance recommandée:');
    console.log('   - Exécuter ces tests avant chaque release');
    console.log('   - Surveiller les performances en continu');
    console.log('   - Mettre à jour les tests avec les nouvelles fonctionnalités');
    console.log('   - Archiver les anciens rapports de test');
  }

  private async cleanupTestEnvironment(): Promise<void> {
    console.log('\n🧹 Nettoyage de l\'environnement de test...');
    
    // Garder les rapports mais nettoyer les fichiers temporaires
    const tempDir = path.join(
      process.cwd(),
      'frontend/src/lib/i18n/scripts/__tests__/temp'
    );
    
    // Sauvegarder le rapport avant nettoyage
    const reportPath = path.join(tempDir, 'integration-report.json');
    const reportsDir = path.join(process.cwd(), 'reports');
    
    try {
      await fs.mkdir(reportsDir, { recursive: true });
      const timestamp = new Date().toISOString().replace(/[:.]/g, '-');
      const savedReportPath = path.join(reportsDir, `i18n-integration-${timestamp}.json`);
      await fs.copyFile(reportPath, savedReportPath);
      console.log(`📄 Rapport sauvegardé: ${savedReportPath}`);
    } catch (error) {
      console.warn('⚠️  Impossible de sauvegarder le rapport:', error instanceof Error ? error.message : String(error));
    }
    
    // Nettoyer les fichiers temporaires (garder seulement les rapports)
    try {
      const entries = await fs.readdir(tempDir);
      for (const entry of entries) {
        if (!entry.endsWith('.json')) {
          await fs.rm(path.join(tempDir, entry), { recursive: true, force: true });
        }
      }
    } catch (error) {
      console.warn('⚠️  Nettoyage partiel:', error instanceof Error ? error.message : String(error));
    }
    
    console.log('✅ Nettoyage terminé');
  }
}

// Point d'entrée principal
async function main() {
  const runner = new IntegrationTestRunner();
  
  try {
    await runner.runAllTests();
  } catch (error) {
    console.error('💥 Erreur fatale lors de l\'exécution des tests:');
    console.error(error instanceof Error ? error.message : String(error));
    console.error(error instanceof Error ? error.stack : 'No stack trace available');
    process.exit(1);
  }
}

// Gestion des signaux pour un nettoyage propre
process.on('SIGINT', () => {
  console.log('\n⚠️  Interruption détectée, nettoyage en cours...');
  process.exit(1);
});

process.on('SIGTERM', () => {
  console.log('\n⚠️  Terminaison détectée, nettoyage en cours...');
  process.exit(1);
});

// Exécuter si appelé directement
if (import.meta.url === `file://${process.argv[1]}`) {
  main();
}

export { IntegrationTestRunner };