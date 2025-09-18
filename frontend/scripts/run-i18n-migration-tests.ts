#!/usr/bin/env node

/**
 * Script pour exécuter la suite complète de tests de non-régression i18n
 * 
 * Ce script orchestre l'exécution de tous les tests de migration et génère
 * un rapport consolidé avec recommandations.
 */

import { execSync } from 'child_process';
import { promises as fs } from 'fs';
import * as path from 'path';

interface TestExecutionResult {
  success: boolean;
  duration: number;
  testResults: {
    total: number;
    passed: number;
    failed: number;
    skipped: number;
  };
  compilationResults: {
    typescript: boolean;
    svelte: boolean;
    build: boolean;
  };
  coverage: number;
  artifacts: string[];
  recommendations: string[];
}

class I18nMigrationTestRunner {
  private outputDir: string;
  private startTime: number;

  constructor() {
    this.outputDir = path.join(process.cwd(), 'test-results', 'i18n-migration');
    this.startTime = Date.now();
  }

  async runCompleteTestSuite(): Promise<TestExecutionResult> {
    console.log('🚀 Démarrage de la suite de tests de non-régression i18n...\n');

    const result: TestExecutionResult = {
      success: true,
      duration: 0,
      testResults: { total: 0, passed: 0, failed: 0, skipped: 0 },
      compilationResults: { typescript: false, svelte: false, build: false },
      coverage: 0,
      artifacts: [],
      recommendations: []
    };

    try {
      // Créer le dossier de sortie
      await this.createOutputDirectory();

      // 1. Exécuter les tests de migration
      console.log('📋 Exécution des tests de migration...');
      const testResults = await this.runMigrationTests();
      result.testResults = testResults;
      result.success = result.success && testResults.failed === 0;

      // 2. Valider la compilation TypeScript
      console.log('🔍 Validation TypeScript...');
      result.compilationResults.typescript = await this.validateTypeScript();
      result.success = result.success && result.compilationResults.typescript;

      // 3. Valider la compilation Svelte
      console.log('⚡ Validation Svelte...');
      result.compilationResults.svelte = await this.validateSvelte();
      result.success = result.success && result.compilationResults.svelte;

      // 4. Valider le build
      console.log('🏗️ Validation du build...');
      result.compilationResults.build = await this.validateBuild();
      result.success = result.success && result.compilationResults.build;

      // 5. Générer le rapport de couverture
      console.log('📊 Génération du rapport de couverture...');
      result.coverage = await this.generateCoverageReport();

      // 6. Générer les artefacts
      console.log('📄 Génération des artefacts...');
      result.artifacts = await this.generateArtifacts(result);

      // 7. Générer les recommandations
      result.recommendations = this.generateRecommendations(result);

      result.duration = Date.now() - this.startTime;

      // Afficher le résumé
      this.printSummary(result);

    } catch (error) {
      console.error('❌ Erreur lors de l\'exécution des tests:', error);
      result.success = false;
      result.duration = Date.now() - this.startTime;
    }

    return result;
  }

  private async createOutputDirectory(): Promise<void> {
    try {
      await fs.mkdir(this.outputDir, { recursive: true });
    } catch (error) {
      console.warn('⚠️ Impossible de créer le dossier de sortie:', error);
    }
  }

  private async runMigrationTests(): Promise<TestExecutionResult['testResults']> {
    try {
      const output = execSync('npm run test:i18n-migration:ci', { 
        encoding: 'utf-8',
        cwd: process.cwd()
      });

      // Parser la sortie des tests
      const testMatch = output.match(/Tests:\s+(\d+)\s+passed,\s+(\d+)\s+failed,\s+(\d+)\s+total/);
      if (testMatch) {
        const [, passed, failed, total] = testMatch.map(Number);
        return {
          total,
          passed,
          failed,
          skipped: total - passed - failed
        };
      }

      return { total: 0, passed: 0, failed: 0, skipped: 0 };
    } catch (error) {
      console.error('❌ Échec des tests de migration:', error);
      return { total: 1, passed: 0, failed: 1, skipped: 0 };
    }
  }

  private async validateTypeScript(): Promise<boolean> {
    try {
      execSync('npm run check', { 
        encoding: 'utf-8',
        cwd: process.cwd(),
        stdio: 'pipe'
      });
      console.log('✅ TypeScript: Aucune erreur');
      return true;
    } catch (error) {
      console.error('❌ TypeScript: Erreurs détectées');
      return false;
    }
  }

  private async validateSvelte(): Promise<boolean> {
    try {
      execSync('npx svelte-check --tsconfig ./tsconfig.json', { 
        encoding: 'utf-8',
        cwd: process.cwd(),
        stdio: 'pipe'
      });
      console.log('✅ Svelte: Aucune erreur');
      return true;
    } catch (error) {
      console.error('❌ Svelte: Erreurs détectées');
      return false;
    }
  }

  private async validateBuild(): Promise<boolean> {
    try {
      execSync('npm run build', { 
        encoding: 'utf-8',
        cwd: process.cwd(),
        stdio: 'pipe'
      });
      console.log('✅ Build: Succès');
      return true;
    } catch (error) {
      console.error('❌ Build: Échec');
      return false;
    }
  }

  private async generateCoverageReport(): Promise<number> {
    try {
      const output = execSync('npm run test:i18n-migration:coverage', { 
        encoding: 'utf-8',
        cwd: process.cwd()
      });

      // Parser la couverture
      const coverageMatch = output.match(/All files\s+\|\s+([\d.]+)/);
      if (coverageMatch) {
        return parseFloat(coverageMatch[1]);
      }

      return 0;
    } catch (error) {
      console.warn('⚠️ Impossible de générer le rapport de couverture');
      return 0;
    }
  }

  private async generateArtifacts(result: TestExecutionResult): Promise<string[]> {
    const artifacts: string[] = [];

    try {
      // Rapport JSON
      const jsonReport = path.join(this.outputDir, 'migration-test-report.json');
      await fs.writeFile(jsonReport, JSON.stringify(result, null, 2));
      artifacts.push(jsonReport);

      // Rapport HTML
      const htmlReport = path.join(this.outputDir, 'migration-test-report.html');
      const htmlContent = this.generateHtmlReport(result);
      await fs.writeFile(htmlReport, htmlContent);
      artifacts.push(htmlReport);

      console.log(`📄 Rapports générés dans: ${this.outputDir}`);
    } catch (error) {
      console.warn('⚠️ Erreur lors de la génération des artefacts:', error);
    }

    return artifacts;
  }

  private generateHtmlReport(result: TestExecutionResult): string {
    const statusClass = result.success ? 'success' : 'failure';
    const statusText = result.success ? 'SUCCÈS' : 'ÉCHEC';

    return `
<!DOCTYPE html>
<html lang="fr">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>Rapport de Tests de Non-Régression i18n</title>
    <style>
        body { font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; margin: 0; padding: 20px; background: #f5f5f5; }
        .container { max-width: 1200px; margin: 0 auto; background: white; padding: 30px; border-radius: 8px; box-shadow: 0 2px 10px rgba(0,0,0,0.1); }
        .header { text-align: center; margin-bottom: 30px; }
        .status { font-size: 24px; font-weight: bold; padding: 10px 20px; border-radius: 5px; display: inline-block; }
        .success { background: #d4edda; color: #155724; border: 1px solid #c3e6cb; }
        .failure { background: #f8d7da; color: #721c24; border: 1px solid #f5c6cb; }
        .metrics { display: grid; grid-template-columns: repeat(auto-fit, minmax(200px, 1fr)); gap: 20px; margin: 30px 0; }
        .metric { background: #f8f9fa; padding: 20px; border-radius: 5px; text-align: center; }
        .metric-value { font-size: 32px; font-weight: bold; color: #007bff; }
        .metric-label { font-size: 14px; color: #6c757d; margin-top: 5px; }
        .section { margin: 30px 0; }
        .section h2 { color: #333; border-bottom: 2px solid #007bff; padding-bottom: 10px; }
        .recommendations { background: #fff3cd; border: 1px solid #ffeaa7; border-radius: 5px; padding: 20px; }
        .recommendation { margin: 10px 0; padding: 10px; background: white; border-left: 4px solid #ffc107; }
        .compilation-grid { display: grid; grid-template-columns: repeat(3, 1fr); gap: 15px; }
        .compilation-item { padding: 15px; border-radius: 5px; text-align: center; }
        .compilation-success { background: #d4edda; color: #155724; }
        .compilation-failure { background: #f8d7da; color: #721c24; }
    </style>
</head>
<body>
    <div class="container">
        <div class="header">
            <h1>Rapport de Tests de Non-Régression i18n</h1>
            <div class="status ${statusClass}">${statusText}</div>
            <p>Généré le ${new Date().toLocaleString('fr-FR')}</p>
        </div>

        <div class="metrics">
            <div class="metric">
                <div class="metric-value">${result.testResults.total}</div>
                <div class="metric-label">Tests Total</div>
            </div>
            <div class="metric">
                <div class="metric-value">${result.testResults.passed}</div>
                <div class="metric-label">Tests Réussis</div>
            </div>
            <div class="metric">
                <div class="metric-value">${result.testResults.failed}</div>
                <div class="metric-label">Tests Échoués</div>
            </div>
            <div class="metric">
                <div class="metric-value">${result.coverage.toFixed(1)}%</div>
                <div class="metric-label">Couverture</div>
            </div>
            <div class="metric">
                <div class="metric-value">${(result.duration / 1000).toFixed(1)}s</div>
                <div class="metric-label">Durée</div>
            </div>
        </div>

        <div class="section">
            <h2>Validation de Compilation</h2>
            <div class="compilation-grid">
                <div class="compilation-item ${result.compilationResults.typescript ? 'compilation-success' : 'compilation-failure'}">
                    <strong>TypeScript</strong><br>
                    ${result.compilationResults.typescript ? '✅ Succès' : '❌ Échec'}
                </div>
                <div class="compilation-item ${result.compilationResults.svelte ? 'compilation-success' : 'compilation-failure'}">
                    <strong>Svelte</strong><br>
                    ${result.compilationResults.svelte ? '✅ Succès' : '❌ Échec'}
                </div>
                <div class="compilation-item ${result.compilationResults.build ? 'compilation-success' : 'compilation-failure'}">
                    <strong>Build</strong><br>
                    ${result.compilationResults.build ? '✅ Succès' : '❌ Échec'}
                </div>
            </div>
        </div>

        ${result.recommendations.length > 0 ? `
        <div class="section">
            <h2>Recommandations</h2>
            <div class="recommendations">
                ${result.recommendations.map(rec => `
                    <div class="recommendation">${rec}</div>
                `).join('')}
            </div>
        </div>
        ` : ''}

        <div class="section">
            <h2>Artefacts Générés</h2>
            <ul>
                ${result.artifacts.map(artifact => `<li><code>${artifact}</code></li>`).join('')}
            </ul>
        </div>
    </div>
</body>
</html>
    `;
  }

  private generateRecommendations(result: TestExecutionResult): string[] {
    const recommendations: string[] = [];

    if (result.testResults.failed > 0) {
      recommendations.push(`🔴 Corriger ${result.testResults.failed} test(s) en échec avant de continuer la migration`);
    }

    if (!result.compilationResults.typescript) {
      recommendations.push('🔴 Résoudre les erreurs TypeScript - elles bloquent la migration');
    }

    if (!result.compilationResults.svelte) {
      recommendations.push('🔴 Corriger les erreurs Svelte - vérifier les composants migrés');
    }

    if (!result.compilationResults.build) {
      recommendations.push('🔴 Le build échoue - vérifier la configuration et les dépendances');
    }

    if (result.coverage < 70) {
      recommendations.push(`🟡 Améliorer la couverture de tests (${result.coverage.toFixed(1)}% < 70%)`);
    }

    if (result.duration > 300000) { // 5 minutes
      recommendations.push('🟡 Les tests sont lents - optimiser les mocks et la configuration');
    }

    if (recommendations.length === 0) {
      recommendations.push('✅ Tous les tests passent - la migration peut continuer en toute sécurité');
    }

    return recommendations;
  }

  private printSummary(result: TestExecutionResult): void {
    console.log('\n' + '='.repeat(60));
    console.log('📊 RÉSUMÉ DES TESTS DE NON-RÉGRESSION');
    console.log('='.repeat(60));
    
    const statusIcon = result.success ? '✅' : '❌';
    const statusText = result.success ? 'SUCCÈS' : 'ÉCHEC';
    console.log(`${statusIcon} Statut Global: ${statusText}`);
    console.log(`⏱️ Durée: ${(result.duration / 1000).toFixed(1)}s`);
    console.log(`📋 Tests: ${result.testResults.passed}/${result.testResults.total} réussis`);
    console.log(`📊 Couverture: ${result.coverage.toFixed(1)}%`);
    
    console.log('\n🔍 Compilation:');
    console.log(`   TypeScript: ${result.compilationResults.typescript ? '✅' : '❌'}`);
    console.log(`   Svelte: ${result.compilationResults.svelte ? '✅' : '❌'}`);
    console.log(`   Build: ${result.compilationResults.build ? '✅' : '❌'}`);

    if (result.recommendations.length > 0) {
      console.log('\n💡 Recommandations:');
      result.recommendations.forEach(rec => {
        console.log(`   ${rec}`);
      });
    }

    console.log('\n📄 Rapports générés:');
    result.artifacts.forEach(artifact => {
      console.log(`   ${artifact}`);
    });

    console.log('='.repeat(60));
  }
}

// Exécution du script
async function main() {
  const runner = new I18nMigrationTestRunner();
  
  try {
    const result = await runner.runCompleteTestSuite();
    
    // Code de sortie basé sur le succès
    process.exit(result.success ? 0 : 1);
  } catch (error) {
    console.error('💥 Erreur fatale:', error);
    process.exit(1);
  }
}

// Exécuter si appelé directement
if (import.meta.url === `file://${process.argv[1]}`) {
  main();
}

export { I18nMigrationTestRunner };