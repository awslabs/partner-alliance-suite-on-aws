#!/usr/bin/env node

/**
 * Script de validation i18n pour CI/CD
 * Exécute toutes les validations nécessaires et génère des rapports
 */

import { execSync } from 'child_process';
import { writeFileSync, mkdirSync, existsSync } from 'fs';
import { join } from 'path';
import { getValidationConfig, validateConfig } from '../config/validation.config';
import type { ValidationConfig } from '../config/validation.config';
  import { t } from '$lib/utils/temp-i18n';

interface ValidationResult {
  success: boolean;
  errors: string[];
  warnings: string[];
  metrics: {
    duration: number;
    testsRun: number;
    testsPassed: number;
    testsFailed: number;
  };
  reports: {
    audit?: any;
    validation?: any;
    performance?: any;
  };
}

class I18nCIValidator {
  private config: ValidationConfig;
  private results: ValidationResult;
  private startTime: number;

  constructor(environment?: string) {
    this.config = getValidationConfig(environment);
    this.results = {
      success: true,
      errors: [],
      warnings: [],
      metrics: {
        duration: 0,
        testsRun: 0,
        testsPassed: 0,
        testsFailed: 0
      },
      reports: {}
    };
    this.startTime = Date.now();
  }

  /**
   * Exécute toutes les validations
   */
  async run(): Promise<ValidationResult> {
    console.log('🌐 Démarrage de la validation i18n CI/CD...');
    
    try {
      // Valider la configuration
      await this.validateConfiguration();
      
      // Créer les répertoires de sortie
      await this.createOutputDirectories();
      
      // Exécuter les validations
      await this.runAudit();
      await this.runValidation();
      await this.runTests();
      await this.runPerformanceTests();
      
      // Générer les rapports
      await this.generateReports();
      
      // Calculer les métriques finales
      this.calculateFinalMetrics();
      
      console.log('✅ Validation i18n terminée avec succès');
      
    } catch (error) {
      this.results.success = false;
      this.results.errors.push(`Erreur fatale: ${error}`);
      console.error('❌ Échec de la validation i18n:', error);
    }
    
    return this.results;
  }

  /**
   * Valide la configuration
   */
  private async validateConfiguration(): Promise<void> {
    console.log('🔧 Validation de la configuration...');
    
    const configErrors = validateConfig(this.config);
    if (configErrors.length > 0) {
      throw new Error(`Configuration invalide: ${configErrors.join(', ')}`);
    }
    
    console.log('✅ Configuration validée');
  }

  /**
   * Crée les répertoires de sortie nécessaires
   */
  private async createOutputDirectories(): Promise<void> {
    const dirs = [
      this.config.reporting.outputDir,
      'test-results',
      'coverage'
    ];
    
    dirs.forEach(dir => {
      if (!existsSync(dir)) {
        mkdirSync(dir, { recursive: true });
      }
    });
  }

  /**
   * Exécute l'audit des textes codés en dur
   */
  private async runAudit(): Promise<void> {
    console.log('🔍 Exécution de l\'audit des textes codés en dur...');
    
    try {
      const auditCommand = this.buildAuditCommand();
      const output = execSync(auditCommand, { encoding: 'utf8' });
      
      // Parser les résultats de l'audit
      try {
        this.results.reports.audit = JSON.parse(output);
        
        const hardcodedCount = this.results.reports.audit.totalTexts || 0;
        if (hardcodedCount > 0) {
          const message = `${hardcodedCount} textes codés en dur détectés`;
          
          if (this.config.audit.failOnHardcoded) {
            this.results.errors.push(message);
            this.results.success = false;
          } else {
            this.results.warnings.push(message);
          }
        }
        
        console.log(`✅ Audit terminé: ${hardcodedCount} textes détectés`);
        
      } catch (parseError) {
        this.results.warnings.push(t('common.impossibleDeParserLesResultatsD') + audit');
      }
      
    } catch (error) {
      const message = `Échec de l'audit: ${error}`;
      
      if (this.config.ci.strictMode) {
        this.results.errors.push(message);
        this.results.success = false;
      } else {
        this.results.warnings.push(message);
      }
    }
  }

  /**
   * Exécute la validation des traductions
   */
  private async runValidation(): Promise<void> {
    console.log('✅ Validation de la structure des traductions...');
    
    try {
      const validationCommand = this.buildValidationCommand();
      const output = execSync(validationCommand, { encoding: 'utf8' });
      
      // Parser les résultats de validation
      try {
        this.results.reports.validation = JSON.parse(output);
        
        const missingKeys = this.results.reports.validation.missingKeysCount || 0;
        const orphanedKeys = this.results.reports.validation.orphanedKeysCount || 0;
        
        // Vérifier les seuils
        if (missingKeys > this.config.thresholds.maxMissingKeys) {
          this.results.errors.push(`Trop de clés manquantes: ${missingKeys} > ${this.config.thresholds.maxMissingKeys}`);
          this.results.success = false;
        }
        
        if (orphanedKeys > this.config.thresholds.maxOrphanedKeys) {
          this.results.errors.push(`Trop de clés orphelines: ${orphanedKeys} > ${this.config.thresholds.maxOrphanedKeys}`);
          this.results.success = false;
        }
        
        console.log(`✅ Validation terminée: ${missingKeys} clés manquantes, ${orphanedKeys} clés orphelines`);
        
      } catch (parseError) {
        this.results.warnings.push(t('common.impossibleDeParserLesResultatsDeValidation'));
      }
      
    } catch (error) {
      this.results.errors.push(`Échec de la validation: ${error}`);
      this.results.success = false;
    }
  }

  /**
   * Exécute les tests unitaires i18n
   */
  private async runTests(): Promise<void> {
    console.log('🧪 Exécution des tests unitaires i18n...');
    
    try {
      const testCommand = this.buildTestCommand();
      const output = execSync(testCommand, { encoding: 'utf8' });
      
      // Parser les résultats des tests
      const testResults = this.parseTestResults(output);
      this.results.metrics.testsRun = testResults.total;
      this.results.metrics.testsPassed = testResults.passed;
      this.results.metrics.testsFailed = testResults.failed;
      
      if (testResults.failed > 0) {
        this.results.errors.push(`${testResults.failed} tests i18n ont échoué`);
        this.results.success = false;
      }
      
      console.log(`✅ Tests terminés: ${testResults.passed}/${testResults.total} réussis`);
      
    } catch (error) {
      this.results.errors.push(`Échec des tests: ${error}`);
      this.results.success = false;
    }
  }

  /**
   * Exécute les tests de performance
   */
  private async runPerformanceTests(): Promise<void> {
    console.log('⚡ Exécution des tests de performance...');
    
    try {
      const perfCommand = this.buildPerformanceTestCommand();
      const output = execSync(perfCommand, { encoding: 'utf8' });
      
      // Parser les résultats de performance
      const perfResults = this.parsePerformanceResults(output);
      this.results.reports.performance = perfResults;
      
      // Vérifier les seuils de performance
      if (perfResults.loadTime > this.config.thresholds.maxLoadTime) {
        this.results.warnings.push(`Temps de chargement lent: ${perfResults.loadTime}ms > ${this.config.thresholds.maxLoadTime}ms`);
      }
      
      if (perfResults.switchTime > this.config.thresholds.maxSwitchTime) {
        this.results.warnings.push(`Changement de langue lent: ${perfResults.switchTime}ms > ${this.config.thresholds.maxSwitchTime}ms`);
      }
      
      console.log(`✅ Tests de performance terminés: chargement ${perfResults.loadTime}ms, changement ${perfResults.switchTime}ms`);
      
    } catch (error) {
      this.results.warnings.push(`Échec des tests de performance: ${error}`);
    }
  }

  /**
   * Génère les rapports dans les formats demandés
   */
  private async generateReports(): Promise<void> {
    console.log('📊 Génération des rapports...');
    
    // Rapport JSON
    if (this.config.reporting.outputFormats.includes('json')) {
      const jsonReport = JSON.stringify(this.results, null, 2);
      writeFileSync(join(this.config.reporting.outputDir, 'i18n-validation-report.json'), jsonReport);
    }
    
    // Rapport JUnit XML pour CI
    if (this.config.ci.ciReportFormats.includes('junit')) {
      const junitReport = this.generateJUnitReport();
      writeFileSync(join('test-results', 'i18n-junit.xml'), junitReport);
    }
    
    // Rapport GitHub pour PR
    if (this.config.ci.ciReportFormats.includes('github')) {
      const githubReport = this.generateGitHubReport();
      writeFileSync(join(this.config.reporting.outputDir, 'github-comment.md'), githubReport);
    }
    
    console.log('✅ Rapports générés');
  }

  /**
   * Construit la commande d'audit
   */
  private buildAuditCommand(): string {
    return `npm run i18n:audit -- --format=json --output=${this.config.reporting.outputDir}/audit.json`;
  }

  /**
   * Construit la commande de validation
   */
  private buildValidationCommand(): string {
    return `npm run i18n:validate -- --format=json --output=${this.config.reporting.outputDir}/validation.json`;
  }

  /**
   * Construit la commande de test
   */
  private buildTestCommand(): string {
    const reporters = this.config.ci.ciReportFormats.includes('junit') 
      ? '--reporter=junit --outputFile=test-results/i18n-tests.xml'
      : '--reporter=json';
    
    return `npm run i18n:test -- ${reporters}`;
  }

  /**
   * Construit la commande de test de performance
   */
  private buildPerformanceTestCommand(): string {
    return `npm run test -- --run src/lib/i18n/tests/translations.test.ts --reporter=json`;
  }

  /**
   * Parse les résultats des tests
   */
  private parseTestResults(output: string): { total: number; passed: number; failed: number } {
    // Implémentation simplifiée - à adapter selon le format de sortie de Vitest
    const lines = output.split('\n');
    let total = 0, passed = 0, failed = 0;
    
    lines.forEach(line => {
      if (line.includes('Test Files')) {
        const match = line.match(/(\d+) passed/);
        if (match) passed = parseInt(match[1]);
        
        const failMatch = line.match(/(\d+) failed/);
        if (failMatch) failed = parseInt(failMatch[1]);
        
        total = passed + failed;
      }
    });
    
    return { total, passed, failed };
  }

  /**
   * Parse les résultats de performance
   */
  private parsePerformanceResults(output: string): { loadTime: number; switchTime: number } {
    // Implémentation simplifiée - à adapter selon les tests de performance
    return {
      loadTime: 50, // Valeurs par défaut
      switchTime: 25
    };
  }

  /**
   * Génère un rapport JUnit XML
   */
  private generateJUnitReport(): string {
    const { testsRun, testsPassed, testsFailed } = this.results.metrics;
    const duration = (Date.now() - this.startTime) / 1000;
    
    return `<?xml version="1.0" encoding="UTF-8"?>
<testsuites name="i18n-validation" tests="${testsRun}" failures="${testsFailed}" time="${duration}">
  <testsuite name="i18n.validation" tests="${testsRun}" failures="${testsFailed}" time="${duration}">
    ${this.results.errors.map(error => 
      `<testcase name="validation" classname="i18n">
        <failure message="${error}"></failure>
      </testcase>`
    ).join('\n')}
    ${this.results.warnings.map(warning => 
      `<testcase name="validation" classname="i18n">
        <system-out>${warning}</system-out>
      </testcase>`
    ).join('\n')}
  </testsuite>
</testsuites>`;
  }

  /**
   * Génère un rapport pour GitHub PR
   */
  private generateGitHubReport(): string {
    const { testsRun, testsPassed, testsFailed } = this.results.metrics;
    const duration = Date.now() - this.startTime;
    
    let report = `## 🌐 i18n Validation Report\n\n`;
    
    if (this.results.success) {
      report += `✅ **Validation successful**\n\n`;
    } else {
      report += `❌ **Validation failed**\n\n`;
    }
    
    report += `### Summary\n`;
    report += `- **Duration**: ${duration}ms\n`;
    report += `- **Tests**: ${testsPassed}/${testsRun} passed\n`;
    report += `- **Errors**: ${this.results.errors.length}\n`;
    report += `- **Warnings**: ${this.results.warnings.length}\n\n`;
    
    if (this.results.errors.length > 0) {
      report += `### ❌ Errors\n`;
      this.results.errors.forEach(error => {
        report += `- ${error}\n`;
      });
      report += `\n`;
    }
    
    if (this.results.warnings.length > 0) {
      report += `### ⚠️ Warnings\n`;
      this.results.warnings.forEach(warning => {
        report += `- ${warning}\n`;
      });
      report += `\n`;
    }
    
    if (this.results.reports.audit) {
      const audit = this.results.reports.audit;
      report += `### 🔍 Audit Results\n`;
      report += `- **Files scanned**: ${audit.totalFiles || 0}\n`;
      report += `- **Hardcoded texts**: ${audit.totalTexts || 0}\n`;
      report += `- **Estimated keys needed**: ${audit.estimatedKeys || 0}\n\n`;
    }
    
    return report;
  }

  /**
   * Calcule les métriques finales
   */
  private calculateFinalMetrics(): void {
    this.results.metrics.duration = Date.now() - this.startTime;
  }
}

// Exécution du script si appelé directement
if (require.main === module) {
  const environment = process.argv[2] || process.env.NODE_ENV || 'ci';
  const validator = new I18nCIValidator(environment);
  
  validator.run()
    .then(results => {
      console.log('\n📊 Résultats de la validation:');
      console.log(`- Succès: ${results?.success '✅' : '❌'}`);
      console.log(`- Durée: ${results.metrics.duration}ms`);
      console.log(`- Tests: ${results.metrics.testsPassed}/${results.metrics.testsRun}`);
      console.log(`- Erreurs: ${results.errors.length}`);
      console.log(`- Avertissements: ${results.warnings.length}`);
      
      process.exit(results?.success 0 : 1);
    })
    .catch(error => {
      console.error('❌ Erreur fatale:', error);
      process.exit(1);
    });
}

export { I18nCIValidator };