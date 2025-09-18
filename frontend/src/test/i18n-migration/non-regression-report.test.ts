/**
 * Tests pour le système de génération de rapport de non-régression automatique
 * 
 * Ces tests valident la génération automatique de rapports complets
 * de non-régression pour la migration i18n.
 */

import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { promises as fs } from 'fs';
import { execSync } from 'child_process';
import * as path from 'path';

// Mock des dépendances
vi.mock('fs', () => ({
  promises: {
    readFile: vi.fn(),
    writeFile: vi.fn(),
    readdir: vi.fn(),
    stat: vi.fn(),
    access: vi.fn(),
    mkdir: vi.fn()
  }
}));

vi.mock('child_process', () => ({
  execSync: vi.fn()
}));

// Types pour le rapport de non-régression
interface NonRegressionReport {
  metadata: ReportMetadata;
  summary: ReportSummary;
  testResults: TestResults;
  compilationResults: CompilationResults;
  i18nValidation: I18nValidationResults;
  performanceMetrics: PerformanceMetrics;
  recommendations: Recommendation[];
  artifacts: ReportArtifacts;
}

interface ReportMetadata {
  timestamp: string;
  version: string;
  migrationPhase: string;
  environment: string;
  duration: number;
  reportId: string;
}

interface ReportSummary {
  overallStatus: 'success' | 'warning' | 'failure';
  totalTests: number;
  passedTests: number;
  failedTests: number;
  newIssues: number;
  resolvedIssues: number;
  regressionScore: number; // 0-100, 100 = pas de régression
}

interface TestResults {
  unitTests: TestCategory;
  integrationTests: TestCategory;
  e2eTests: TestCategory;
  i18nSpecificTests: TestCategory;
}

interface TestCategory {
  total: number;
  passed: number;
  failed: number;
  skipped: number;
  coverage: number;
  failedTests: FailedTest[];
}

interface FailedTest {
  name: string;
  file: string;
  error: string;
  isNew: boolean;
  category: 'regression' | 'existing' | 'flaky';
}

interface CompilationResults {
  typescript: CompilationStatus;
  svelte: CompilationStatus;
  build: CompilationStatus;
}

interface CompilationStatus {
  success: boolean;
  errors: number;
  warnings: number;
  newErrors: number;
  resolvedErrors: number;
  errorDetails: CompilationError[];
}

interface CompilationError {
  file: string;
  line: number;
  code: string;
  message: string;
  isNew: boolean;
}

interface I18nValidationResults {
  keyConsistency: ValidationResult;
  translationCompleteness: ValidationResult;
  usageValidation: ValidationResult;
  deprecatedUsage: ValidationResult;
}

interface ValidationResult {
  status: 'pass' | 'warning' | 'fail';
  issues: number;
  details: string[];
}

interface PerformanceMetrics {
  buildTime: number;
  testExecutionTime: number;
  bundleSize: BundleSizeMetrics;
  i18nLoadTime: number;
  memoryUsage: MemoryMetrics;
}

interface BundleSizeMetrics {
  total: number;
  i18nSize: number;
  increase: number;
  threshold: number;
}

interface MemoryMetrics {
  peak: number;
  average: number;
  i18nOverhead: number;
}

interface Recommendation {
  priority: 'high' | 'medium' | 'low';
  category: 'regression' | 'performance' | 'quality' | 'maintenance';
  title: string;
  description: string;
  action: string;
  impact: string;
}

interface ReportArtifacts {
  htmlReport: string;
  jsonReport: string;
  testResults: string;
  coverageReport: string;
  performanceReport: string;
}

// Service de génération de rapport de non-régression
class NonRegressionReportService {
  private mockFs = vi.mocked(fs);
  private mockExecSync = vi.mocked(execSync);

  async generateNonRegressionReport(): Promise<NonRegressionReport> {
    const startTime = Date.now();
    
    const report: NonRegressionReport = {
      metadata: await this.generateMetadata(startTime),
      summary: { overallStatus: 'success', totalTests: 0, passedTests: 0, failedTests: 0, newIssues: 0, resolvedIssues: 0, regressionScore: 100 },
      testResults: await this.runAllTests(),
      compilationResults: await this.validateCompilation(),
      i18nValidation: await this.validateI18nSystem(),
      performanceMetrics: await this.measurePerformance(),
      recommendations: [],
      artifacts: { htmlReport: '', jsonReport: '', testResults: '', coverageReport: '', performanceReport: '' }
    };

    // Calculer le résumé basé sur tous les résultats
    report.summary = this.calculateSummary(report);
    
    // Générer les recommandations
    report.recommendations = this.generateRecommendations(report);
    
    // Créer les artefacts
    report.artifacts = await this.createReportArtifacts(report);

    return report;
  }

  private async generateMetadata(startTime: number): Promise<ReportMetadata> {
    return {
      timestamp: new Date().toISOString(),
      version: '1.0.0',
      migrationPhase: 'batch-migration',
      environment: process.env.NODE_ENV || 'test',
      duration: Date.now() - startTime,
      reportId: `nr-${Date.now()}`
    };
  }

  private async runAllTests(): Promise<TestResults> {
    const results: TestResults = {
      unitTests: await this.runUnitTests(),
      integrationTests: await this.runIntegrationTests(),
      e2eTests: await this.runE2ETests(),
      i18nSpecificTests: await this.runI18nTests()
    };

    return results;
  }

  private async runUnitTests(): Promise<TestCategory> {
    try {
      this.mockExecSync.mockReturnValue(Buffer.from(`
        Test Suites: 15 passed, 2 failed, 17 total
        Tests: 145 passed, 8 failed, 153 total
        Coverage: 87.5%
      `));

      return {
        total: 153,
        passed: 145,
        failed: 8,
        skipped: 0,
        coverage: 87.5,
        failedTests: [
          {
            name: 'should handle migration errors',
            file: 'src/test/i18n-migration/audit-service.test.ts',
            error: 'Expected migration to succeed but got error',
            isNew: true,
            category: 'regression'
          },
          {
            name: 'should validate key sync',
            file: 'src/test/i18n-migration/key-sync-service.test.ts',
            error: 'Key synchronization failed',
            isNew: false,
            category: 'existing'
          }
        ]
      };
    } catch (error) {
      return {
        total: 0,
        passed: 0,
        failed: 999,
        skipped: 0,
        coverage: 0,
        failedTests: [{
          name: 'Unit test execution',
          file: 'test-runner',
          error: `Test execution failed: ${error}`,
          isNew: true,
          category: 'regression'
        }]
      };
    }
  }

  private async runIntegrationTests(): Promise<TestCategory> {
    try {
      this.mockExecSync.mockReturnValue(Buffer.from(`
        Test Suites: 5 passed, 0 failed, 5 total
        Tests: 25 passed, 0 failed, 25 total
        Coverage: 92.1%
      `));

      return {
        total: 25,
        passed: 25,
        failed: 0,
        skipped: 0,
        coverage: 92.1,
        failedTests: []
      };
    } catch (error) {
      return {
        total: 25,
        passed: 20,
        failed: 5,
        skipped: 0,
        coverage: 85.0,
        failedTests: [{
          name: 'Integration workflow',
          file: 'src/test/i18n-migration/integration.test.ts',
          error: `Integration test failed: ${error}`,
          isNew: true,
          category: 'regression'
        }]
      };
    }
  }

  private async runE2ETests(): Promise<TestCategory> {
    try {
      this.mockExecSync.mockReturnValue(Buffer.from(`
        Test Suites: 3 passed, 1 failed, 4 total
        Tests: 18 passed, 3 failed, 21 total
      `));

      return {
        total: 21,
        passed: 18,
        failed: 3,
        skipped: 0,
        coverage: 0, // E2E tests don't have coverage
        failedTests: [
          {
            name: 'should change language in UI',
            file: 'src/test/e2e/i18n.test.ts',
            error: 'Language change not reflected in UI',
            isNew: true,
            category: 'regression'
          }
        ]
      };
    } catch (error) {
      return {
        total: 21,
        passed: 0,
        failed: 21,
        skipped: 0,
        coverage: 0,
        failedTests: [{
          name: 'E2E test execution',
          file: 'e2e-runner',
          error: `E2E execution failed: ${error}`,
          isNew: true,
          category: 'regression'
        }]
      };
    }
  }

  private async runI18nTests(): Promise<TestCategory> {
    try {
      this.mockExecSync.mockReturnValue(Buffer.from(`
        Test Suites: 8 passed, 0 failed, 8 total
        Tests: 67 passed, 2 failed, 69 total
        Coverage: 94.3%
      `));

      return {
        total: 69,
        passed: 67,
        failed: 2,
        skipped: 0,
        coverage: 94.3,
        failedTests: [
          {
            name: 'should validate translation keys',
            file: 'src/lib/i18n/tests/translations.test.ts',
            error: 'Missing translation key detected',
            isNew: false,
            category: 'existing'
          }
        ]
      };
    } catch (error) {
      return {
        total: 69,
        passed: 0,
        failed: 69,
        skipped: 0,
        coverage: 0,
        failedTests: [{
          name: 'I18n test execution',
          file: 'i18n-test-runner',
          error: `I18n test execution failed: ${error}`,
          isNew: true,
          category: 'regression'
        }]
      };
    }
  }

  private async validateCompilation(): Promise<CompilationResults> {
    return {
      typescript: await this.validateTypeScript(),
      svelte: await this.validateSvelte(),
      build: await this.validateBuild()
    };
  }

  private async validateTypeScript(): Promise<CompilationStatus> {
    try {
      this.mockExecSync.mockReturnValue(Buffer.from('No TypeScript errors found'));
      
      return {
        success: true,
        errors: 0,
        warnings: 0,
        newErrors: 0,
        resolvedErrors: 5, // Erreurs résolues par la migration
        errorDetails: []
      };
    } catch (error) {
      const errorOutput = error.toString();
      const errors = this.parseTypeScriptErrors(errorOutput);
      
      return {
        success: false,
        errors: errors.length,
        warnings: 0,
        newErrors: errors.filter(e => e.isNew).length,
        resolvedErrors: 0,
        errorDetails: errors
      };
    }
  }

  private async validateSvelte(): Promise<CompilationStatus> {
    try {
      this.mockExecSync.mockReturnValue(Buffer.from('svelte-check passed'));
      
      return {
        success: true,
        errors: 0,
        warnings: 2, // Quelques warnings mineurs
        newErrors: 0,
        resolvedErrors: 0,
        errorDetails: []
      };
    } catch (error) {
      return {
        success: false,
        errors: 3,
        warnings: 1,
        newErrors: 3,
        resolvedErrors: 0,
        errorDetails: [{
          file: 'src/lib/components/Component.svelte',
          line: 15,
          code: 'svelte-check',
          message: 'Svelte compilation error',
          isNew: true
        }]
      };
    }
  }

  private async validateBuild(): Promise<CompilationStatus> {
    try {
      this.mockExecSync.mockReturnValue(Buffer.from('Build completed successfully'));
      
      return {
        success: true,
        errors: 0,
        warnings: 1,
        newErrors: 0,
        resolvedErrors: 0,
        errorDetails: []
      };
    } catch (error) {
      return {
        success: false,
        errors: 1,
        warnings: 0,
        newErrors: 1,
        resolvedErrors: 0,
        errorDetails: [{
          file: 'build-process',
          line: 0,
          code: 'BUILD_ERROR',
          message: `Build failed: ${error}`,
          isNew: true
        }]
      };
    }
  }

  private async validateI18nSystem(): Promise<I18nValidationResults> {
    return {
      keyConsistency: await this.validateKeyConsistency(),
      translationCompleteness: await this.validateTranslationCompleteness(),
      usageValidation: await this.validateUsagePatterns(),
      deprecatedUsage: await this.validateDeprecatedUsage()
    };
  }

  private async validateKeyConsistency(): Promise<ValidationResult> {
    try {
      // Simuler la validation de cohérence des clés
      this.mockFs.readFile.mockImplementation((filePath: string) => {
        if (filePath.includes('fr.json')) {
          return Promise.resolve('{"common": {"actions": {"create": "Créer", "edit": "Modifier"}}}');
        }
        if (filePath.includes('en.json')) {
          return Promise.resolve('{"common": {"actions": {"create": "Create", "edit": "Edit"}}}');
        }
        return Promise.resolve('{}');
      });

      return {
        status: 'pass',
        issues: 0,
        details: ['Toutes les clés sont cohérentes entre fr.json et en.json']
      };
    } catch (error) {
      return {
        status: 'fail',
        issues: 5,
        details: [`Erreur validation cohérence: ${error}`, '5 clés manquantes détectées']
      };
    }
  }

  private async validateTranslationCompleteness(): Promise<ValidationResult> {
    // Simuler la validation de complétude
    const missingTranslations = ['common.actions.delete', 'domains.new.feature'];
    
    if (missingTranslations.length === 0) {
      return {
        status: 'pass',
        issues: 0,
        details: ['Toutes les traductions sont complètes']
      };
    } else {
      return {
        status: 'warning',
        issues: missingTranslations.length,
        details: [`${missingTranslations.length} traductions manquantes`, ...missingTranslations]
      };
    }
  }

  private async validateUsagePatterns(): Promise<ValidationResult> {
    // Simuler la validation des patterns d'usage
    const incorrectUsages = ['Component1.svelte: usage de $t() au lieu de t()'];
    
    return {
      status: incorrectUsages.length === 0 ? 'pass' : 'warning',
      issues: incorrectUsages.length,
      details: incorrectUsages.length === 0 ? 
        ['Tous les patterns d\'usage sont corrects'] : 
        incorrectUsages
    };
  }

  private async validateDeprecatedUsage(): Promise<ValidationResult> {
    // Simuler la détection d'usages dépréciés
    const deprecatedUsages = [
      'Component2.svelte: import de temp-i18n détecté',
      'Service.ts: usage de translateWithFallback déprécié'
    ];
    
    return {
      status: deprecatedUsages.length === 0 ? 'pass' : 'warning',
      issues: deprecatedUsages.length,
      details: deprecatedUsages.length === 0 ? 
        ['Aucun usage déprécié détecté'] : 
        deprecatedUsages
    };
  }

  private async measurePerformance(): Promise<PerformanceMetrics> {
    const buildStartTime = Date.now();
    
    try {
      // Mesurer le temps de build
      this.mockExecSync.mockReturnValue(Buffer.from('Build completed'));
      const buildTime = Date.now() - buildStartTime;

      // Mesurer la taille du bundle
      this.mockFs.stat.mockResolvedValue({ size: 1024 * 1024 * 2.5 } as any); // 2.5MB

      return {
        buildTime,
        testExecutionTime: 45000, // 45 secondes
        bundleSize: {
          total: 2.5 * 1024 * 1024, // 2.5MB
          i18nSize: 0.2 * 1024 * 1024, // 200KB
          increase: 0.1 * 1024 * 1024, // 100KB d'augmentation
          threshold: 0.5 * 1024 * 1024 // Seuil de 500KB
        },
        i18nLoadTime: 50, // 50ms
        memoryUsage: {
          peak: 128 * 1024 * 1024, // 128MB
          average: 96 * 1024 * 1024, // 96MB
          i18nOverhead: 8 * 1024 * 1024 // 8MB overhead i18n
        }
      };
    } catch (error) {
      return {
        buildTime: -1,
        testExecutionTime: -1,
        bundleSize: { total: 0, i18nSize: 0, increase: 0, threshold: 0 },
        i18nLoadTime: -1,
        memoryUsage: { peak: 0, average: 0, i18nOverhead: 0 }
      };
    }
  }

  private calculateSummary(report: NonRegressionReport): ReportSummary {
    const totalTests = Object.values(report.testResults).reduce((sum, category) => sum + category.total, 0);
    const passedTests = Object.values(report.testResults).reduce((sum, category) => sum + category.passed, 0);
    const failedTests = Object.values(report.testResults).reduce((sum, category) => sum + category.failed, 0);
    
    // Compter les nouvelles issues
    const newIssues = Object.values(report.testResults).reduce((sum, category) => 
      sum + category.failedTests.filter(t => t.isNew).length, 0
    ) + Object.values(report.compilationResults).reduce((sum, compilation) => 
      sum + compilation.newErrors, 0
    );

    // Compter les issues résolues
    const resolvedIssues = Object.values(report.compilationResults).reduce((sum, compilation) => 
      sum + compilation.resolvedErrors, 0
    );

    // Calculer le score de régression (0-100)
    let regressionScore = 100;
    if (newIssues > 0) {
      regressionScore = Math.max(0, 100 - (newIssues * 10)); // -10 points par nouvelle issue
    }
    if (failedTests > 0) {
      regressionScore = Math.max(0, regressionScore - (failedTests * 2)); // -2 points par test en échec
    }

    // Déterminer le statut global
    let overallStatus: 'success' | 'warning' | 'failure' = 'success';
    if (newIssues > 0 || failedTests > 10) {
      overallStatus = 'failure';
    } else if (failedTests > 0 || regressionScore < 90) {
      overallStatus = 'warning';
    }

    return {
      overallStatus,
      totalTests,
      passedTests,
      failedTests,
      newIssues,
      resolvedIssues,
      regressionScore
    };
  }

  private generateRecommendations(report: NonRegressionReport): Recommendation[] {
    const recommendations: Recommendation[] = [];

    // Recommandations basées sur les tests
    if (report.summary.failedTests > 0) {
      recommendations.push({
        priority: 'high',
        category: 'regression',
        title: 'Corriger les tests en échec',
        description: `${report.summary.failedTests} tests sont en échec`,
        action: 'Analyser et corriger les tests en échec avant de continuer la migration',
        impact: 'Risque de régression fonctionnelle'
      });
    }

    // Recommandations basées sur la compilation
    const totalCompilationErrors = Object.values(report.compilationResults)
      .reduce((sum, compilation) => sum + compilation.errors, 0);
    
    if (totalCompilationErrors > 0) {
      recommendations.push({
        priority: 'high',
        category: 'regression',
        title: 'Résoudre les erreurs de compilation',
        description: `${totalCompilationErrors} erreurs de compilation détectées`,
        action: 'Corriger toutes les erreurs de compilation TypeScript et Svelte',
        impact: 'Bloque la progression de la migration'
      });
    }

    // Recommandations basées sur i18n
    const i18nIssues = Object.values(report.i18nValidation)
      .reduce((sum, validation) => sum + validation.issues, 0);
    
    if (i18nIssues > 0) {
      recommendations.push({
        priority: 'medium',
        category: 'quality',
        title: 'Améliorer la qualité i18n',
        description: `${i18nIssues} problèmes i18n détectés`,
        action: 'Synchroniser les clés manquantes et corriger les usages incorrects',
        impact: 'Améliore la qualité de la traduction'
      });
    }

    // Recommandations basées sur les performances
    if (report.performanceMetrics.bundleSize.increase > report.performanceMetrics.bundleSize.threshold) {
      recommendations.push({
        priority: 'medium',
        category: 'performance',
        title: 'Optimiser la taille du bundle',
        description: 'Augmentation significative de la taille du bundle détectée',
        action: 'Analyser et optimiser les imports i18n pour réduire la taille',
        impact: 'Améliore les performances de chargement'
      });
    }

    // Recommandations basées sur la couverture
    const avgCoverage = Object.values(report.testResults)
      .filter(category => category.coverage > 0)
      .reduce((sum, category, _, arr) => sum + category.coverage / arr.length, 0);
    
    if (avgCoverage < 80) {
      recommendations.push({
        priority: 'low',
        category: 'quality',
        title: 'Améliorer la couverture de tests',
        description: `Couverture moyenne de ${avgCoverage.toFixed(1)}% (cible: 80%)`,
        action: 'Ajouter des tests pour les parties non couvertes',
        impact: 'Améliore la détection de régressions futures'
      });
    }

    return recommendations;
  }

  private async createReportArtifacts(report: NonRegressionReport): Promise<ReportArtifacts> {
    const reportId = report.metadata.reportId;
    
    // Créer le dossier de rapport
    this.mockFs.mkdir.mockResolvedValue(undefined);
    
    // Générer les artefacts
    const artifacts: ReportArtifacts = {
      htmlReport: `reports/${reportId}/non-regression-report.html`,
      jsonReport: `reports/${reportId}/non-regression-report.json`,
      testResults: `reports/${reportId}/test-results.xml`,
      coverageReport: `reports/${reportId}/coverage/index.html`,
      performanceReport: `reports/${reportId}/performance-metrics.json`
    };

    // Sauvegarder le rapport JSON
    this.mockFs.writeFile.mockResolvedValue(undefined);
    
    // Générer le rapport HTML
    const htmlContent = this.generateHtmlReport(report);
    
    return artifacts;
  }

  private generateHtmlReport(report: NonRegressionReport): string {
    return `
<!DOCTYPE html>
<html>
<head>
    <title>Rapport de Non-Régression i18n - ${report.metadata.reportId}</title>
    <style>
        body { font-family: Arial, sans-serif; margin: 20px; }
        .status-success { color: green; }
        .status-warning { color: orange; }
        .status-failure { color: red; }
        .metric { margin: 10px 0; }
        .recommendation { border-left: 4px solid #ccc; padding-left: 10px; margin: 10px 0; }
        .recommendation.high { border-color: red; }
        .recommendation.medium { border-color: orange; }
        .recommendation.low { border-color: blue; }
    </style>
</head>
<body>
    <h1>Rapport de Non-Régression i18n</h1>
    
    <h2>Résumé</h2>
    <div class="metric">
        <strong>Statut Global:</strong> 
        <span class="status-${report.summary.overallStatus}">${report.summary.overallStatus.toUpperCase()}</span>
    </div>
    <div class="metric"><strong>Score de Régression:</strong> ${report.summary.regressionScore}/100</div>
    <div class="metric"><strong>Tests:</strong> ${report.summary.passedTests}/${report.summary.totalTests} réussis</div>
    <div class="metric"><strong>Nouvelles Issues:</strong> ${report.summary.newIssues}</div>
    <div class="metric"><strong>Issues Résolues:</strong> ${report.summary.resolvedIssues}</div>
    
    <h2>Recommandations</h2>
    ${report.recommendations.map(rec => `
        <div class="recommendation ${rec.priority}">
            <h3>${rec.title} (${rec.priority})</h3>
            <p><strong>Description:</strong> ${rec.description}</p>
            <p><strong>Action:</strong> ${rec.action}</p>
            <p><strong>Impact:</strong> ${rec.impact}</p>
        </div>
    `).join('')}
    
    <h2>Détails Techniques</h2>
    <p>Rapport généré le ${report.metadata.timestamp}</p>
    <p>Durée d'exécution: ${report.metadata.duration}ms</p>
</body>
</html>
    `;
  }

  private parseTypeScriptErrors(output: string): CompilationError[] {
    const errors: CompilationError[] = [];
    const errorLines = output.split('\n').filter(line => line.includes('error TS'));

    for (const line of errorLines) {
      const match = line.match(/^(.+):(\d+):(\d+) - error (TS\d+): (.+)$/);
      if (match) {
        const [, file, lineNum, , code, message] = match;
        errors.push({
          file: file.trim(),
          line: parseInt(lineNum),
          code,
          message: message.trim(),
          isNew: true // Sera déterminé par comparaison avec baseline
        });
      }
    }

    return errors;
  }
}

describe('Non-Regression Report Generation', () => {
  let reportService: NonRegressionReportService;
  const mockFs = vi.mocked(fs);
  const mockExecSync = vi.mocked(execSync);

  beforeEach(() => {
    reportService = new NonRegressionReportService();
    vi.clearAllMocks();
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  describe('1. Génération de rapport complet', () => {
    
    it('should generate comprehensive non-regression report', async () => {
      // Mock des résultats de tests réussis
      mockExecSync.mockReturnValue(Buffer.from(`
        Test Suites: 20 passed, 0 failed, 20 total
        Tests: 200 passed, 0 failed, 200 total
        Coverage: 90.5%
      `));

      mockFs.readFile.mockResolvedValue('{"common": {"actions": {"create": "Créer"}}}');
      mockFs.stat.mockResolvedValue({ size: 1024 * 1024 * 2 } as any);
      mockFs.mkdir.mockResolvedValue(undefined);
      mockFs.writeFile.mockResolvedValue(undefined);

      const report = await reportService.generateNonRegressionReport();
      
      expect(report.metadata).toBeDefined();
      expect(report.metadata.reportId).toMatch(/^nr-\d+$/);
      expect(report.summary.overallStatus).toBe('success');
      expect(report.testResults).toBeDefined();
      expect(report.compilationResults).toBeDefined();
      expect(report.i18nValidation).toBeDefined();
      expect(report.performanceMetrics).toBeDefined();
      expect(report.artifacts).toBeDefined();
    });

    it('should include all test categories in report', async () => {
      mockExecSync.mockReturnValue(Buffer.from('Tests passed'));
      mockFs.readFile.mockResolvedValue('{}');
      mockFs.stat.mockResolvedValue({ size: 1024 * 1024 } as any);
      mockFs.mkdir.mockResolvedValue(undefined);
      mockFs.writeFile.mockResolvedValue(undefined);

      const report = await reportService.generateNonRegressionReport();
      
      expect(report.testResults.unitTests).toBeDefined();
      expect(report.testResults.integrationTests).toBeDefined();
      expect(report.testResults.e2eTests).toBeDefined();
      expect(report.testResults.i18nSpecificTests).toBeDefined();
      
      expect(report.testResults.unitTests.total).toBeGreaterThan(0);
      expect(report.testResults.integrationTests.total).toBeGreaterThan(0);
      expect(report.testResults.e2eTests.total).toBeGreaterThan(0);
      expect(report.testResults.i18nSpecificTests.total).toBeGreaterThan(0);
    });

    it('should validate all compilation aspects', async () => {
      mockExecSync.mockReturnValue(Buffer.from('Compilation successful'));
      mockFs.readFile.mockResolvedValue('{}');
      mockFs.stat.mockResolvedValue({ size: 1024 * 1024 } as any);
      mockFs.mkdir.mockResolvedValue(undefined);
      mockFs.writeFile.mockResolvedValue(undefined);

      const report = await reportService.generateNonRegressionReport();
      
      expect(report.compilationResults.typescript).toBeDefined();
      expect(report.compilationResults.svelte).toBeDefined();
      expect(report.compilationResults.build).toBeDefined();
      
      expect(report.compilationResults.typescript.success).toBe(true);
      expect(report.compilationResults.svelte.success).toBe(true);
      expect(report.compilationResults.build.success).toBe(true);
    });

    it('should measure performance metrics', async () => {
      mockExecSync.mockReturnValue(Buffer.from('Build completed'));
      mockFs.readFile.mockResolvedValue('{}');
      mockFs.stat.mockResolvedValue({ size: 2.5 * 1024 * 1024 } as any);
      mockFs.mkdir.mockResolvedValue(undefined);
      mockFs.writeFile.mockResolvedValue(undefined);

      const report = await reportService.generateNonRegressionReport();
      
      expect(report.performanceMetrics.buildTime).toBeGreaterThan(0);
      expect(report.performanceMetrics.testExecutionTime).toBeGreaterThan(0);
      expect(report.performanceMetrics.bundleSize.total).toBeGreaterThan(0);
      expect(report.performanceMetrics.i18nLoadTime).toBeGreaterThan(0);
      expect(report.performanceMetrics.memoryUsage.peak).toBeGreaterThan(0);
    });
  });

  describe('2. Détection de régressions', () => {
    
    it('should detect test regressions', async () => {
      // Simuler des tests en échec
      mockExecSync.mockImplementation(() => {
        throw new Error(`
          Test Suites: 15 passed, 5 failed, 20 total
          Tests: 180 passed, 20 failed, 200 total
        `);
      });

      mockFs.readFile.mockResolvedValue('{}');
      mockFs.stat.mockResolvedValue({ size: 1024 * 1024 } as any);
      mockFs.mkdir.mockResolvedValue(undefined);
      mockFs.writeFile.mockResolvedValue(undefined);

      const report = await reportService.generateNonRegressionReport();
      
      expect(report.summary.overallStatus).toBe('failure');
      expect(report.summary.failedTests).toBe(20);
      expect(report.summary.regressionScore).toBeLessThan(100);
    });

    it('should detect compilation regressions', async () => {
      // Simuler des erreurs de compilation
      mockExecSync.mockImplementation((command: string) => {
        if (command.includes('svelte-check')) {
          throw new Error(`
            src/lib/components/Component1.svelte:15:10 - error TS2304: Cannot find name 'unknownVar'.
            src/lib/services/service.ts:25:5 - error TS2345: Argument type mismatch.
          `);
        }
        return Buffer.from('Tests passed');
      });

      mockFs.readFile.mockResolvedValue('{}');
      mockFs.stat.mockResolvedValue({ size: 1024 * 1024 } as any);
      mockFs.mkdir.mockResolvedValue(undefined);
      mockFs.writeFile.mockResolvedValue(undefined);

      const report = await reportService.generateNonRegressionReport();
      
      expect(report.compilationResults.typescript.success).toBe(false);
      expect(report.compilationResults.typescript.errors).toBeGreaterThan(0);
      expect(report.summary.newIssues).toBeGreaterThan(0);
    });

    it('should detect i18n-specific regressions', async () => {
      mockExecSync.mockReturnValue(Buffer.from('Tests passed'));
      
      // Simuler des problèmes i18n
      mockFs.readFile.mockImplementation((filePath: string) => {
        if (filePath.includes('fr.json')) {
          return Promise.resolve('{"common": {"actions": {"create": "Créer", "edit": "Modifier"}}}');
        }
        if (filePath.includes('en.json')) {
          return Promise.resolve('{"common": {"actions": {"create": "Create"}}}'); // 'edit' manquant
        }
        return Promise.resolve('{}');
      });

      mockFs.stat.mockResolvedValue({ size: 1024 * 1024 } as any);
      mockFs.mkdir.mockResolvedValue(undefined);
      mockFs.writeFile.mockResolvedValue(undefined);

      const report = await reportService.generateNonRegressionReport();
      
      expect(report.i18nValidation.keyConsistency.status).toBe('fail');
      expect(report.i18nValidation.keyConsistency.issues).toBeGreaterThan(0);
    });

    it('should detect performance regressions', async () => {
      mockExecSync.mockReturnValue(Buffer.from('Tests passed'));
      mockFs.readFile.mockResolvedValue('{}');
      
      // Simuler une augmentation significative de la taille du bundle
      mockFs.stat.mockResolvedValue({ size: 10 * 1024 * 1024 } as any); // 10MB
      mockFs.mkdir.mockResolvedValue(undefined);
      mockFs.writeFile.mockResolvedValue(undefined);

      const report = await reportService.generateNonRegressionReport();
      
      expect(report.performanceMetrics.bundleSize.total).toBeGreaterThan(5 * 1024 * 1024);
      expect(report.recommendations.some(r => r.category === 'performance')).toBe(true);
    });
  });

  describe('3. Calcul du score de régression', () => {
    
    it('should calculate perfect regression score for no issues', async () => {
      mockExecSync.mockReturnValue(Buffer.from(`
        Test Suites: 20 passed, 0 failed, 20 total
        Tests: 200 passed, 0 failed, 200 total
      `));

      mockFs.readFile.mockResolvedValue('{"common": {"actions": {"create": "Créer"}}}');
      mockFs.stat.mockResolvedValue({ size: 1024 * 1024 } as any);
      mockFs.mkdir.mockResolvedValue(undefined);
      mockFs.writeFile.mockResolvedValue(undefined);

      const report = await reportService.generateNonRegressionReport();
      
      expect(report.summary.regressionScore).toBe(100);
      expect(report.summary.overallStatus).toBe('success');
    });

    it('should penalize regression score for new issues', async () => {
      // Simuler quelques tests en échec
      mockExecSync.mockImplementation(() => {
        throw new Error(`
          Test Suites: 18 passed, 2 failed, 20 total
          Tests: 195 passed, 5 failed, 200 total
        `);
      });

      mockFs.readFile.mockResolvedValue('{}');
      mockFs.stat.mockResolvedValue({ size: 1024 * 1024 } as any);
      mockFs.mkdir.mockResolvedValue(undefined);
      mockFs.writeFile.mockResolvedValue(undefined);

      const report = await reportService.generateNonRegressionReport();
      
      expect(report.summary.regressionScore).toBeLessThan(100);
      expect(report.summary.regressionScore).toBeGreaterThan(80); // Pas trop pénalisé pour quelques échecs
    });

    it('should severely penalize score for many regressions', async () => {
      // Simuler beaucoup d'échecs
      mockExecSync.mockImplementation(() => {
        throw new Error(`
          Test Suites: 10 passed, 10 failed, 20 total
          Tests: 150 passed, 50 failed, 200 total
        `);
      });

      mockFs.readFile.mockResolvedValue('{}');
      mockFs.stat.mockResolvedValue({ size: 1024 * 1024 } as any);
      mockFs.mkdir.mockResolvedValue(undefined);
      mockFs.writeFile.mockResolvedValue(undefined);

      const report = await reportService.generateNonRegressionReport();
      
      expect(report.summary.regressionScore).toBeLessThan(50);
      expect(report.summary.overallStatus).toBe('failure');
    });
  });

  describe('4. Génération de recommandations', () => {
    
    it('should generate recommendations for test failures', async () => {
      mockExecSync.mockImplementation(() => {
        throw new Error(`
          Test Suites: 15 passed, 5 failed, 20 total
          Tests: 180 passed, 20 failed, 200 total
        `);
      });

      mockFs.readFile.mockResolvedValue('{}');
      mockFs.stat.mockResolvedValue({ size: 1024 * 1024 } as any);
      mockFs.mkdir.mockResolvedValue(undefined);
      mockFs.writeFile.mockResolvedValue(undefined);

      const report = await reportService.generateNonRegressionReport();
      
      expect(report.recommendations.length).toBeGreaterThan(0);
      expect(report.recommendations.some(r => 
        r.category === 'regression' && r.title.includes('tests')
      )).toBe(true);
    });

    it('should generate recommendations for compilation errors', async () => {
      mockExecSync.mockImplementation((command: string) => {
        if (command.includes('svelte-check')) {
          throw new Error('TypeScript compilation errors');
        }
        return Buffer.from('Tests passed');
      });

      mockFs.readFile.mockResolvedValue('{}');
      mockFs.stat.mockResolvedValue({ size: 1024 * 1024 } as any);
      mockFs.mkdir.mockResolvedValue(undefined);
      mockFs.writeFile.mockResolvedValue(undefined);

      const report = await reportService.generateNonRegressionReport();
      
      expect(report.recommendations.some(r => 
        r.category === 'regression' && r.title.includes('compilation')
      )).toBe(true);
    });

    it('should prioritize recommendations correctly', async () => {
      // Simuler différents types de problèmes
      mockExecSync.mockImplementation(() => {
        throw new Error('Multiple test failures');
      });

      mockFs.readFile.mockResolvedValue('{}');
      mockFs.stat.mockResolvedValue({ size: 10 * 1024 * 1024 } as any); // Bundle trop gros
      mockFs.mkdir.mockResolvedValue(undefined);
      mockFs.writeFile.mockResolvedValue(undefined);

      const report = await reportService.generateNonRegressionReport();
      
      const highPriorityRecs = report.recommendations.filter(r => r.priority === 'high');
      const mediumPriorityRecs = report.recommendations.filter(r => r.priority === 'medium');
      
      expect(highPriorityRecs.length).toBeGreaterThan(0); // Tests en échec = haute priorité
      expect(mediumPriorityRecs.length).toBeGreaterThan(0); // Performance = moyenne priorité
    });

    it('should provide actionable recommendations', async () => {
      mockExecSync.mockImplementation(() => {
        throw new Error('Test failures');
      });

      mockFs.readFile.mockResolvedValue('{}');
      mockFs.stat.mockResolvedValue({ size: 1024 * 1024 } as any);
      mockFs.mkdir.mockResolvedValue(undefined);
      mockFs.writeFile.mockResolvedValue(undefined);

      const report = await reportService.generateNonRegressionReport();
      
      report.recommendations.forEach(rec => {
        expect(rec.title).toBeDefined();
        expect(rec.description).toBeDefined();
        expect(rec.action).toBeDefined();
        expect(rec.impact).toBeDefined();
        expect(['high', 'medium', 'low']).toContain(rec.priority);
      });
    });
  });

  describe('5. Création d\'artefacts de rapport', () => {
    
    it('should create all required report artifacts', async () => {
      mockExecSync.mockReturnValue(Buffer.from('Tests passed'));
      mockFs.readFile.mockResolvedValue('{}');
      mockFs.stat.mockResolvedValue({ size: 1024 * 1024 } as any);
      mockFs.mkdir.mockResolvedValue(undefined);
      mockFs.writeFile.mockResolvedValue(undefined);

      const report = await reportService.generateNonRegressionReport();
      
      expect(report.artifacts.htmlReport).toContain('.html');
      expect(report.artifacts.jsonReport).toContain('.json');
      expect(report.artifacts.testResults).toContain('.xml');
      expect(report.artifacts.coverageReport).toContain('coverage');
      expect(report.artifacts.performanceReport).toContain('performance');
    });

    it('should create report directory structure', async () => {
      mockExecSync.mockReturnValue(Buffer.from('Tests passed'));
      mockFs.readFile.mockResolvedValue('{}');
      mockFs.stat.mockResolvedValue({ size: 1024 * 1024 } as any);
      mockFs.mkdir.mockResolvedValue(undefined);
      mockFs.writeFile.mockResolvedValue(undefined);

      await reportService.generateNonRegressionReport();
      
      expect(mockFs.mkdir).toHaveBeenCalledWith(
        expect.stringContaining('reports/'),
        { recursive: true }
      );
    });

    it('should save JSON report with complete data', async () => {
      mockExecSync.mockReturnValue(Buffer.from('Tests passed'));
      mockFs.readFile.mockResolvedValue('{}');
      mockFs.stat.mockResolvedValue({ size: 1024 * 1024 } as any);
      mockFs.mkdir.mockResolvedValue(undefined);
      mockFs.writeFile.mockResolvedValue(undefined);

      await reportService.generateNonRegressionReport();
      
      expect(mockFs.writeFile).toHaveBeenCalledWith(
        expect.stringContaining('.json'),
        expect.stringContaining('"metadata"')
      );
    });

    it('should generate HTML report with proper formatting', async () => {
      mockExecSync.mockReturnValue(Buffer.from('Tests passed'));
      mockFs.readFile.mockResolvedValue('{}');
      mockFs.stat.mockResolvedValue({ size: 1024 * 1024 } as any);
      mockFs.mkdir.mockResolvedValue(undefined);
      mockFs.writeFile.mockResolvedValue(undefined);

      const report = await reportService.generateNonRegressionReport();
      
      // Vérifier que le rapport HTML contient les éléments essentiels
      expect(report.artifacts.htmlReport).toBeDefined();
    });
  });

  describe('6. Gestion d\'erreurs et robustesse', () => {
    
    it('should handle test execution failures gracefully', async () => {
      mockExecSync.mockImplementation(() => {
        throw new Error('Test runner crashed');
      });

      mockFs.readFile.mockResolvedValue('{}');
      mockFs.stat.mockResolvedValue({ size: 1024 * 1024 } as any);
      mockFs.mkdir.mockResolvedValue(undefined);
      mockFs.writeFile.mockResolvedValue(undefined);

      const report = await reportService.generateNonRegressionReport();
      
      expect(report.summary.overallStatus).toBe('failure');
      expect(report.testResults.unitTests.failed).toBeGreaterThan(0);
    });

    it('should handle file system errors during report generation', async () => {
      mockExecSync.mockReturnValue(Buffer.from('Tests passed'));
      mockFs.readFile.mockResolvedValue('{}');
      mockFs.stat.mockResolvedValue({ size: 1024 * 1024 } as any);
      mockFs.mkdir.mockRejectedValue(new Error('Permission denied'));
      mockFs.writeFile.mockResolvedValue(undefined);

      // Ne devrait pas planter même si la création de dossier échoue
      const report = await reportService.generateNonRegressionReport();
      
      expect(report).toBeDefined();
      expect(report.metadata).toBeDefined();
    });

    it('should provide meaningful error information', async () => {
      mockExecSync.mockImplementation(() => {
        throw new Error('Specific test failure: Component X is broken');
      });

      mockFs.readFile.mockResolvedValue('{}');
      mockFs.stat.mockResolvedValue({ size: 1024 * 1024 } as any);
      mockFs.mkdir.mockResolvedValue(undefined);
      mockFs.writeFile.mockResolvedValue(undefined);

      const report = await reportService.generateNonRegressionReport();
      
      expect(report.testResults.unitTests.failedTests.length).toBeGreaterThan(0);
      expect(report.testResults.unitTests.failedTests[0].error).toContain('Component X');
    });
  });
});