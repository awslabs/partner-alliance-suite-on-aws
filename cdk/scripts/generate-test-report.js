#!/usr/bin/env node

/**
 * Générateur de rapport HTML complet pour les tests backend
 * - Coverage détaillé
 * - Erreurs de compilation TypeScript
 * - Tests échoués
 * - Sauvegarde en HTML dans reports/
 */

const fs = require('fs');
const path = require('path');
const { execSync } = require('child_process');

// Configuration
const REPORTS_DIR = path.join(__dirname, '..', 'reports');
const COVERAGE_DIR = path.join(__dirname, '..', 'coverage');

// Couleurs pour le terminal
const colors = {
  reset: '\x1b[0m',
  bright: '\x1b[1m',
  red: '\x1b[31m',
  green: '\x1b[32m',
  yellow: '\x1b[33m',
  blue: '\x1b[34m',
  cyan: '\x1b[36m'
};

class TestReportGenerator {
  constructor() {
    this.reportData = {
      timestamp: new Date().toISOString(),
      coverage: null,
      compilationErrors: [],
      testFailures: [],
      globalScore: null,
      errorCount: 0
    };
  }

  ensureReportsDirectory() {
    if (!fs.existsSync(REPORTS_DIR)) {
      fs.mkdirSync(REPORTS_DIR, { recursive: true });
    }
  }

  async runTests() {
    console.log(`${colors.blue}🧪 Exécution des tests avec coverage...${colors.reset}`);

    try {
      // Exécuter Jest avec capture de sortie
      const result = execSync('npx jest --coverage --verbose=false --silent=false --json', {
        cwd: path.join(__dirname, '..'),
        encoding: 'utf8',
        stdio: ['pipe', 'pipe', 'pipe']
      });

      const testResults = JSON.parse(result);
      this.processTestResults(testResults);

    } catch (error) {
      // Jest retourne un code d'erreur même avec des tests qui échouent
      if (error.stdout) {
        try {
          const testResults = JSON.parse(error.stdout);
          this.processTestResults(testResults);
        } catch (parseError) {
          console.error(`${colors.red}❌ Erreur lors du parsing des résultats de test${colors.reset}`);
          // Essayer de parser les erreurs depuis stderr
          this.parseTestErrorsFromOutput(error.stderr || error.stdout || error.message);
        }
      } else {
        // Pas de sortie JSON, essayer de parser les erreurs textuelles
        this.parseTestErrorsFromOutput(error.stderr || error.stdout || error.message);
      }
    }
  }

  processTestResults(testResults) {
    // Traiter les échecs de tests
    if (testResults.testResults) {
      testResults.testResults.forEach(suiteResult => {
        if (suiteResult.assertionResults) {
          suiteResult.assertionResults.forEach(testResult => {
            if (testResult.status === 'failed') {
              this.reportData.testFailures.push({
                suite: path.basename(suiteResult.name),
                test: testResult.title,
                error: testResult.failureMessages.join('\n'),
                duration: testResult.duration
              });
            }
          });
        }
      });
    }

    // Traiter les erreurs de compilation
    if (testResults.startTime && testResults.numFailedTests > 0) {
      // Les erreurs de compilation sont souvent dans les messages d'erreur
      this.extractCompilationErrors(testResults);
    }
  }

  extractCompilationErrors(testResults) {
    if (testResults.testResults) {
      testResults.testResults.forEach(suiteResult => {
        if (suiteResult.message && suiteResult.message.includes('TypeScript')) {
          this.reportData.compilationErrors.push({
            file: suiteResult.name,
            error: suiteResult.message
          });
        }
      });
    }
  }

  parseTestErrorsFromOutput(output) {
    if (!output) return;

    // Nettoyer les codes ANSI de toute la sortie d'abord
    const cleanOutput = this.cleanAnsiCodes(output);
    const lines = cleanOutput.split('\n');
    let currentFile = null;
    let currentError = null;

    lines.forEach(line => {
      const cleanLine = line.trim();

      // Détecter les fichiers de test en échec
      if (cleanLine.includes('FAIL') && cleanLine.includes('.test.ts')) {
        const match = cleanLine.match(/FAIL\s+\w+\s+(.+\.test\.ts)/);
        if (match) {
          currentFile = match[1];
        }
      }

      // Détecter les erreurs TypeScript avec pattern amélioré
      if (cleanLine.includes('error TS') && currentFile) {
        // Pattern pour capturer les erreurs TypeScript avec ou sans codes ANSI
        const tsMatch = cleanLine.match(/(.+?):(\d+):(\d+)\s*-\s*error\s+(TS\d+):\s*(.+)/);
        if (tsMatch) {
          this.reportData.compilationErrors.push({
            file: this.cleanAnsiCodes(tsMatch[1]),
            line: parseInt(tsMatch[2]),
            column: parseInt(tsMatch[3]),
            code: tsMatch[4],
            message: this.cleanAnsiCodes(tsMatch[5])
          });
        }
      }

      // Détecter les tests qui échouent
      if (cleanLine.includes('● ') && currentFile) {
        currentError = cleanLine.replace('● ', '').trim();
      }

      // Détecter les messages d'erreur de test
      if (currentError && cleanLine && !cleanLine.includes('●') && !cleanLine.includes('FAIL')) {
        this.reportData.testFailures.push({
          suite: path.basename(currentFile || 'Unknown'),
          test: this.cleanAnsiCodes(currentError),
          error: this.cleanAnsiCodes(cleanLine),
          file: currentFile
        });
        currentError = null;
      }
    });
  }

  checkTypeScriptErrors() {
    console.log(`${colors.blue}🔍 Vérification des erreurs TypeScript...${colors.reset}`);

    try {
      execSync('npx tsc --noEmit', {
        cwd: path.join(__dirname, '..'),
        stdio: 'pipe'
      });
    } catch (error) {
      const errorOutput = error.stdout?.toString() || error.stderr?.toString() || '';
      const cleanOutput = this.cleanAnsiCodes(errorOutput);
      const lines = cleanOutput.split('\n').filter(line => line.trim());

      lines.forEach(line => {
        if (line.includes('error TS')) {
          // Pattern pour les erreurs TypeScript standard
          const match = line.match(/^(.+?)\((\d+),(\d+)\): error (TS\d+): (.+)$/);
          if (match) {
            this.reportData.compilationErrors.push({
              file: this.cleanAnsiCodes(match[1]),
              line: parseInt(match[2]),
              column: parseInt(match[3]),
              code: match[4],
              message: this.cleanAnsiCodes(match[5])
            });
          } else {
            // Pattern alternatif pour les erreurs avec format différent
            const altMatch = line.match(/(.+?):(\d+):(\d+)\s*-\s*error\s+(TS\d+):\s*(.+)/);
            if (altMatch) {
              this.reportData.compilationErrors.push({
                file: this.cleanAnsiCodes(altMatch[1]),
                line: parseInt(altMatch[2]),
                column: parseInt(altMatch[3]),
                code: altMatch[4],
                message: this.cleanAnsiCodes(altMatch[5])
              });
            }
          }
        }
      });
    }
  }

  loadCoverageData() {
    console.log(`${colors.blue}📊 Chargement des données de coverage...${colors.reset}`);

    const coverageJsonPath = path.join(COVERAGE_DIR, 'coverage-final.json');

    if (!fs.existsSync(coverageJsonPath)) {
      console.log(`${colors.yellow}⚠️  Pas de données de coverage trouvées${colors.reset}`);
      return;
    }

    try {
      const coverageData = JSON.parse(fs.readFileSync(coverageJsonPath, 'utf8'));
      this.reportData.coverage = this.processCoverageData(coverageData);
      this.reportData.globalScore = this.calculateGlobalScore(coverageData);
    } catch (error) {
      console.error(`${colors.red}❌ Erreur lors du chargement du coverage:${colors.reset}`, error.message);
    }
  }

  processCoverageData(coverageData) {
    const processedData = {
      files: [],
      summary: {
        totalFiles: 0,
        statements: { total: 0, covered: 0, percent: 0 },
        functions: { total: 0, covered: 0, percent: 0 },
        branches: { total: 0, covered: 0, percent: 0 },
        lines: { total: 0, covered: 0, percent: 0 }
      }
    };

    Object.entries(coverageData).forEach(([filePath, fileCoverage]) => {
      const normalizedPath = filePath.replace(/\\/g, '/');

      // Calculer les métriques pour ce fichier
      const statements = Object.keys(fileCoverage.s || {});
      const coveredStmts = Object.values(fileCoverage.s || {}).filter(count => count > 0);
      const stmtsPercent = statements.length > 0 ? (coveredStmts.length / statements.length) * 100 : 0;

      const functions = Object.keys(fileCoverage.f || {});
      const coveredFuncs = Object.values(fileCoverage.f || {}).filter(count => count > 0);
      const funcsPercent = functions.length > 0 ? (coveredFuncs.length / functions.length) * 100 : 0;

      const branches = Object.keys(fileCoverage.b || {});
      let branchCount = 0, coveredBranchCount = 0;
      branches.forEach(branchKey => {
        const branchArray = fileCoverage.b[branchKey];
        branchCount += branchArray.length;
        coveredBranchCount += branchArray.filter(count => count > 0).length;
      });
      const branchesPercent = branchCount > 0 ? (coveredBranchCount / branchCount) * 100 : 0;

      // Les lignes sont dans statementMap, pas dans 'l'
      const lines = Object.keys(fileCoverage.statementMap || {});
      const coveredLns = Object.values(fileCoverage.s || {}).filter(count => count > 0);
      const linesPercent = lines.length > 0 ? (coveredLns.length / lines.length) * 100 : 0;

      // Ajouter aux données processées
      processedData.files.push({
        path: normalizedPath,
        name: path.basename(normalizedPath),
        statements: { total: statements.length, covered: coveredStmts.length, percent: stmtsPercent },
        functions: { total: functions.length, covered: coveredFuncs.length, percent: funcsPercent },
        branches: { total: branchCount, covered: coveredBranchCount, percent: branchesPercent },
        lines: { total: lines.length, covered: coveredLns.length, percent: linesPercent }
      });

      // Accumuler les totaux
      processedData.summary.statements.total += statements.length;
      processedData.summary.statements.covered += coveredStmts.length;
      processedData.summary.functions.total += functions.length;
      processedData.summary.functions.covered += coveredFuncs.length;
      processedData.summary.branches.total += branchCount;
      processedData.summary.branches.covered += coveredBranchCount;
      processedData.summary.lines.total += lines.length;
      processedData.summary.lines.covered += coveredLns.length;
    });

    // Calculer les pourcentages globaux
    processedData.summary.totalFiles = processedData.files.length;
    processedData.summary.statements.percent = processedData.summary.statements.total > 0
      ? (processedData.summary.statements.covered / processedData.summary.statements.total) * 100 : 0;
    processedData.summary.functions.percent = processedData.summary.functions.total > 0
      ? (processedData.summary.functions.covered / processedData.summary.functions.total) * 100 : 0;
    processedData.summary.branches.percent = processedData.summary.branches.total > 0
      ? (processedData.summary.branches.covered / processedData.summary.branches.total) * 100 : 0;
    processedData.summary.lines.percent = processedData.summary.lines.total > 0
      ? (processedData.summary.lines.covered / processedData.summary.lines.total) * 100 : 0;

    return processedData;
  }

  calculateGlobalScore(coverageData) {
    let totalStatements = 0, coveredStatements = 0;
    let totalFunctions = 0, coveredFunctions = 0;
    let totalBranches = 0, coveredBranches = 0;
    let totalLines = 0, coveredLines = 0;

    Object.values(coverageData).forEach(fileCoverage => {
      totalStatements += Object.keys(fileCoverage.s || {}).length;
      coveredStatements += Object.values(fileCoverage.s || {}).filter(count => count > 0).length;

      totalFunctions += Object.keys(fileCoverage.f || {}).length;
      coveredFunctions += Object.values(fileCoverage.f || {}).filter(count => count > 0).length;

      const branches = Object.keys(fileCoverage.b || {});
      branches.forEach(branchKey => {
        const branchArray = fileCoverage.b[branchKey];
        totalBranches += branchArray.length;
        coveredBranches += branchArray.filter(count => count > 0).length;
      });

      totalLines += Object.keys(fileCoverage.statementMap || {}).length;
      coveredLines += Object.values(fileCoverage.s || {}).filter(count => count > 0).length;
    });

    const statementsPercent = totalStatements > 0 ? (coveredStatements / totalStatements) * 100 : 0;
    const functionsPercent = totalFunctions > 0 ? (coveredFunctions / totalFunctions) * 100 : 0;
    const branchesPercent = totalBranches > 0 ? (coveredBranches / totalBranches) * 100 : 0;
    const linesPercent = totalLines > 0 ? (coveredLines / totalLines) * 100 : 0;

    return (statementsPercent + functionsPercent + branchesPercent + linesPercent) / 4;
  }

  generateHtmlReport() {
    console.log(`${colors.blue}📝 Génération du rapport HTML...${colors.reset}`);

    const html = this.buildHtmlContent();
    const timestamp = new Date().toISOString().replace(/[:.]/g, '-').slice(0, 19);
    const reportPath = path.join(REPORTS_DIR, `test-report-${timestamp}.html`);
    const latestReportPath = path.join(REPORTS_DIR, 'latest-test-report.html');

    fs.writeFileSync(reportPath, html, 'utf8');
    fs.writeFileSync(latestReportPath, html, 'utf8');

    return { reportPath, latestReportPath };
  }

  buildHtmlContent() {
    const globalScore = this.reportData.globalScore || 0;
    const errorCount = this.reportData.compilationErrors.length + this.reportData.testFailures.length;

    return `<!DOCTYPE html>
<html lang="fr">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>Rapport de Tests Backend - ${new Date(this.reportData.timestamp).toLocaleString('fr-FR')}</title>
    <style>
        * { margin: 0; padding: 0; box-sizing: border-box; }
        body { font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; line-height: 1.6; color: #333; background: #f5f5f5; }
        .container { max-width: 1200px; margin: 0 auto; padding: 20px; }
        .header { background: white; padding: 30px; border-radius: 10px; margin-bottom: 20px; box-shadow: 0 2px 10px rgba(0,0,0,0.1); }
        .header h1 { color: #2563eb; margin-bottom: 10px; }
        .header .meta { color: #666; font-size: 14px; }
        .summary { display: grid; grid-template-columns: repeat(auto-fit, minmax(250px, 1fr)); gap: 20px; margin-bottom: 30px; }
        .summary-card { background: white; padding: 25px; border-radius: 10px; box-shadow: 0 2px 10px rgba(0,0,0,0.1); text-align: center; }
        .summary-card h3 { margin-bottom: 15px; color: #374151; }
        .score { font-size: 3em; font-weight: bold; margin: 10px 0; }
        .score.excellent { color: #10b981; }
        .score.good { color: #06b6d4; }
        .score.warning { color: #f59e0b; }
        .score.danger { color: #ef4444; }
        .error-count { font-size: 2em; font-weight: bold; color: #ef4444; }
        .section { background: white; margin-bottom: 20px; border-radius: 10px; overflow: hidden; box-shadow: 0 2px 10px rgba(0,0,0,0.1); }
        .section-header { background: #f8fafc; padding: 20px; border-bottom: 1px solid #e5e7eb; }
        .section-header h2 { color: #374151; }
        .section-content { padding: 20px; }
        table { width: 100%; border-collapse: collapse; background: white; }
        .coverage-table { box-shadow: 0 1px 3px rgba(0,0,0,0.1); border-radius: 8px; overflow: hidden; }
        .coverage-table tbody tr:hover { background-color: #f9fafb; }
        th, td { padding: 12px; text-align: left; border-bottom: 1px solid #e5e7eb; }
        th { background: #f8fafc; font-weight: 600; color: #374151; }
        .percent-cell { 
          font-family: 'Monaco', 'Menlo', 'Consolas', monospace; 
          font-weight: bold; 
          text-align: right; 
          padding: 12px;
          color: #1f2937;
        }
        .percent-cell.excellent { background-color: #d1fae5; border-left: 4px solid #10b981; }
        .percent-cell.good { background-color: #e0f2fe; border-left: 4px solid #06b6d4; }
        .percent-cell.warning { background-color: #fef3c7; border-left: 4px solid #f59e0b; }
        .percent-cell.danger { background-color: #fee2e2; border-left: 4px solid #ef4444; }
        .file-name { font-family: 'Monaco', 'Menlo', 'Consolas', monospace; font-size: 13px; }
        .coverage-table th:first-child { text-align: left; }
        .coverage-table th:not(:first-child) { text-align: right; }
        .summary-percent { 
          font-family: 'Monaco', 'Menlo', 'Consolas', monospace; 
          font-weight: bold; 
          padding: 4px 8px;
          border-radius: 4px;
          color: #1f2937;
        }
        .summary-percent.excellent { background-color: #d1fae5; border: 1px solid #10b981; }
        .summary-percent.good { background-color: #e0f2fe; border: 1px solid #06b6d4; }
        .summary-percent.warning { background-color: #fef3c7; border: 1px solid #f59e0b; }
        .summary-percent.danger { background-color: #fee2e2; border: 1px solid #ef4444; }
        .error-item { background: #fef2f2; border: 1px solid #fecaca; border-radius: 6px; padding: 15px; margin-bottom: 15px; }
        .error-item h4 { color: #dc2626; margin-bottom: 8px; }
        .error-item .error-details { font-family: 'Monaco', 'Menlo', monospace; font-size: 13px; color: #666; background: #f9fafb; padding: 10px; border-radius: 4px; margin-top: 8px; overflow-x: auto; }
        .no-data { text-align: center; color: #6b7280; padding: 40px; }
        .badge { display: inline-block; padding: 4px 8px; border-radius: 4px; font-size: 12px; font-weight: 500; }
        .badge.success { background: #d1fae5; color: #065f46; }
        .badge.warning { background: #fef3c7; color: #92400e; }
        .badge.danger { background: #fee2e2; color: #991b1b; }
        .progress-bar { width: 100%; height: 8px; background: #e5e7eb; border-radius: 4px; overflow: hidden; }
        .progress-fill { height: 100%; transition: width 0.3s ease; }
        .progress-fill.excellent { background: #10b981; }
        .progress-fill.good { background: #06b6d4; }
        .progress-fill.warning { background: #f59e0b; }
        .progress-fill.danger { background: #ef4444; }
    </style>
</head>
<body>
    <div class="container">
        <div class="header">
            <h1>🧪 Rapport de Tests Backend</h1>
            <div class="meta">
                Généré le ${new Date(this.reportData.timestamp).toLocaleString('fr-FR')} • 
                AWS Partner Alliance Suite
            </div>
        </div>

        <div class="summary">
            <div class="summary-card">
                <h3>📊 Score Global Coverage</h3>
                <div class="score ${this.getScoreClass(globalScore)}">${globalScore.toFixed(1)}%</div>
                <div class="progress-bar">
                    <div class="progress-fill ${this.getScoreClass(globalScore)}" style="width: ${globalScore}%"></div>
                </div>
            </div>
            <div class="summary-card">
                <h3>🐛 Erreurs Identifiées</h3>
                <div class="error-count">${errorCount}</div>
                <div style="margin-top: 10px;">
                    <span class="badge ${errorCount === 0 ? 'success' : 'danger'}">
                        ${errorCount === 0 ? 'Aucune erreur' : errorCount + ' erreur(s)'}
                    </span>
                </div>
            </div>
        </div>

        ${this.buildCoverageSection()}
        ${this.buildCompilationErrorsSection()}
        ${this.buildTestFailuresSection()}
    </div>
</body>
</html>`;
  }

  buildCoverageSection() {
    if (!this.reportData.coverage) {
      return `
        <div class="section">
            <div class="section-header">
                <h2>📊 Coverage des Tests</h2>
            </div>
            <div class="section-content">
                <div class="no-data">Aucune donnée de coverage disponible</div>
            </div>
        </div>`;
    }

    const coverage = this.reportData.coverage;
    const summary = coverage.summary;

    let filesTable = '';
    coverage.files.forEach(file => {
      filesTable += `
        <tr>
            <td class="file-name">${file.name}</td>
            <td class="percent-cell ${this.getPercentClass(file.statements.percent)}">${file.statements.percent.toFixed(1)}%</td>
            <td class="percent-cell ${this.getPercentClass(file.functions.percent)}">${file.functions.percent.toFixed(1)}%</td>
            <td class="percent-cell ${this.getPercentClass(file.branches.percent)}">${file.branches.percent.toFixed(1)}%</td>
            <td class="percent-cell ${this.getPercentClass(file.lines.percent)}">${file.lines.percent.toFixed(1)}%</td>
        </tr>`;
    });

    return `
        <div class="section">
            <div class="section-header">
                <h2>📊 Coverage des Tests</h2>
            </div>
            <div class="section-content">
                <div style="margin-bottom: 30px;">
                    <h3 style="margin-bottom: 15px;">Résumé Global</h3>
                    <div style="display: grid; grid-template-columns: repeat(auto-fit, minmax(220px, 1fr)); gap: 20px;">
                        <div style="background: #f9fafb; padding: 15px; border-radius: 8px; border: 1px solid #e5e7eb;">
                            <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 8px;">
                                <strong>Statements:</strong> 
                                <span class="summary-percent ${this.getPercentClass(summary.statements.percent)}">${summary.statements.percent.toFixed(1)}%</span>
                            </div>
                            <div style="font-size: 13px; color: #6b7280; margin-bottom: 8px;">${summary.statements.covered}/${summary.statements.total} couverts</div>
                            <div class="progress-bar">
                                <div class="progress-fill ${this.getPercentClass(summary.statements.percent)}" style="width: ${summary.statements.percent}%"></div>
                            </div>
                        </div>
                        <div style="background: #f9fafb; padding: 15px; border-radius: 8px; border: 1px solid #e5e7eb;">
                            <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 8px;">
                                <strong>Functions:</strong>
                                <span class="summary-percent ${this.getPercentClass(summary.functions.percent)}">${summary.functions.percent.toFixed(1)}%</span>
                            </div>
                            <div style="font-size: 13px; color: #6b7280; margin-bottom: 8px;">${summary.functions.covered}/${summary.functions.total} couvertes</div>
                            <div class="progress-bar">
                                <div class="progress-fill ${this.getPercentClass(summary.functions.percent)}" style="width: ${summary.functions.percent}%"></div>
                            </div>
                        </div>
                        <div style="background: #f9fafb; padding: 15px; border-radius: 8px; border: 1px solid #e5e7eb;">
                            <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 8px;">
                                <strong>Branches:</strong>
                                <span class="summary-percent ${this.getPercentClass(summary.branches.percent)}">${summary.branches.percent.toFixed(1)}%</span>
                            </div>
                            <div style="font-size: 13px; color: #6b7280; margin-bottom: 8px;">${summary.branches.covered}/${summary.branches.total} couvertes</div>
                            <div class="progress-bar">
                                <div class="progress-fill ${this.getPercentClass(summary.branches.percent)}" style="width: ${summary.branches.percent}%"></div>
                            </div>
                        </div>
                        <div style="background: #f9fafb; padding: 15px; border-radius: 8px; border: 1px solid #e5e7eb;">
                            <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 8px;">
                                <strong>Lines:</strong>
                                <span class="summary-percent ${this.getPercentClass(summary.lines.percent)}">${summary.lines.percent.toFixed(1)}%</span>
                            </div>
                            <div style="font-size: 13px; color: #6b7280; margin-bottom: 8px;">${summary.lines.covered}/${summary.lines.total} couvertes</div>
                            <div class="progress-bar">
                                <div class="progress-fill ${this.getPercentClass(summary.lines.percent)}" style="width: ${summary.lines.percent}%"></div>
                            </div>
                        </div>
                    </div>
                </div>

                <h3 style="margin-bottom: 15px;">Détail par Fichier</h3>
                <table class="coverage-table">
                    <thead>
                        <tr>
                            <th style="text-align: left;">Fichier</th>
                            <th style="text-align: right;">Statements</th>
                            <th style="text-align: right;">Functions</th>
                            <th style="text-align: right;">Branches</th>
                            <th style="text-align: right;">Lines</th>
                        </tr>
                    </thead>
                    <tbody>
                        ${filesTable}
                    </tbody>
                </table>
            </div>
        </div>`;
  }

  buildCompilationErrorsSection() {
    const errors = this.reportData.compilationErrors;

    if (errors.length === 0) {
      return `
        <div class="section">
            <div class="section-header">
                <h2>🔧 Erreurs de Compilation</h2>
            </div>
            <div class="section-content">
                <div class="no-data">✅ Aucune erreur de compilation TypeScript</div>
            </div>
        </div>`;
    }

    // Grouper les erreurs par fichier pour une meilleure lisibilité
    const errorsByFile = {};
    errors.forEach(error => {
      const fileName = path.basename(error.file || 'Unknown');
      if (!errorsByFile[fileName]) {
        errorsByFile[fileName] = [];
      }
      errorsByFile[fileName].push(error);
    });

    let errorsHtml = '';
    Object.entries(errorsByFile).forEach(([fileName, fileErrors]) => {
      errorsHtml += `
        <div style="margin-bottom: 25px; border: 1px solid #e5e7eb; border-radius: 8px; overflow: hidden;">
          <div style="background: #f8fafc; padding: 15px; border-bottom: 1px solid #e5e7eb;">
            <h4 style="margin: 0; color: #374151;">📄 ${fileName} (${fileErrors.length} erreur${fileErrors.length > 1 ? 's' : ''})</h4>
          </div>
          <div style="padding: 15px;">`;

      fileErrors.forEach((error, index) => {
        const actionableInfo = this.extractCompilationActionableInfo(error);

        errorsHtml += `
          <div class="error-item" style="margin-bottom: ${index < fileErrors.length - 1 ? '15px' : '0'};">
              <h5 style="color: #dc2626; margin-bottom: 8px;">
                ${error.code || 'TS Error'} 
                ${error.line ? `(ligne ${error.line}:${error.column})` : ''}
              </h5>
              
              ${actionableInfo.summary ? `
                <div style="background: #fef3c7; border: 1px solid #f59e0b; border-radius: 4px; padding: 8px; margin: 8px 0; font-size: 14px;">
                  <strong>🎯 Problème:</strong> ${actionableInfo.summary}
                </div>
              ` : ''}
              
              ${actionableInfo.solution ? `
                <div style="background: #d1fae5; border: 1px solid #10b981; border-radius: 4px; padding: 8px; margin: 8px 0; font-size: 14px;">
                  <strong>💡 Solution:</strong> ${actionableInfo.solution}
                </div>
              ` : ''}
              
              <div class="error-details" style="font-size: 13px;">${this.escapeHtml(error.message || error.error)}</div>
          </div>`;
      });

      errorsHtml += `
          </div>
        </div>`;
    });

    return `
        <div class="section">
            <div class="section-header">
                <h2>🔧 Erreurs de Compilation (${errors.length})</h2>
            </div>
            <div class="section-content">
                ${errorsHtml}
            </div>
        </div>`;
  }

  extractCompilationActionableInfo(error) {
    const info = { summary: null, solution: null };
    const message = error.message || error.error || '';

    // Analyser les erreurs TypeScript communes
    if (message.includes('Property') && message.includes('is missing')) {
      const propMatch = message.match(/Property '(\w+)' is missing/);
      if (propMatch) {
        info.summary = `Propriété '${propMatch[1]}' manquante dans le type`;
        info.solution = `Ajouter la propriété '${propMatch[1]}' à l'interface ou au mock`;
      }
    }

    if (message.includes('does not exist on type')) {
      const methodMatch = message.match(/Property '(\w+)' does not exist/);
      if (methodMatch) {
        info.summary = `Propriété '${methodMatch[1]}' inexistante`;
        info.solution = `Vérifier l'orthographe ou ajouter la propriété au type`;
      }
    }

    if (message.includes('is not assignable to parameter of type')) {
      info.summary = 'Types incompatibles';
      info.solution = 'Vérifier les types des paramètres et les ajuster';
    }

    if (message.includes('Cannot find module')) {
      const moduleMatch = message.match(/Cannot find module '([^']+)'/);
      if (moduleMatch) {
        info.summary = `Module '${moduleMatch[1]}' introuvable`;
        info.solution = `Vérifier le chemin d'import ou installer la dépendance`;
      }
    }

    if (message.includes('Argument of type') && message.includes('is not assignable')) {
      info.summary = 'Type d\'argument incorrect';
      info.solution = 'Ajuster le type de l\'argument ou utiliser une assertion de type';
    }

    return info;
  }

  buildTestFailuresSection() {
    const failures = this.reportData.testFailures;

    if (failures.length === 0) {
      return `
        <div class="section">
            <div class="section-header">
                <h2>🧪 Tests Échoués</h2>
            </div>
            <div class="section-content">
                <div class="no-data">✅ Tous les tests sont passés avec succès</div>
            </div>
        </div>`;
    }

    let failuresHtml = '';
    failures.forEach((failure, index) => {
      // Extraire des informations actionables de l'erreur
      const actionableInfo = this.extractActionableInfo(failure.error);

      failuresHtml += `
        <div class="error-item">
            <h4>Test ${index + 1}: ${this.escapeHtml(failure.test)}</h4>
            <div><strong>Fichier:</strong> ${failure.file || failure.suite}</div>
            ${failure.duration ? `<div><strong>Durée:</strong> ${failure.duration}ms</div>` : ''}
            
            ${actionableInfo.summary ? `
              <div style="background: #fef3c7; border: 1px solid #f59e0b; border-radius: 4px; padding: 10px; margin: 10px 0;">
                <strong>🎯 Résumé:</strong> ${actionableInfo.summary}
              </div>
            ` : ''}
            
            ${actionableInfo.solution ? `
              <div style="background: #d1fae5; border: 1px solid #10b981; border-radius: 4px; padding: 10px; margin: 10px 0;">
                <strong>💡 Solution suggérée:</strong> ${actionableInfo.solution}
              </div>
            ` : ''}
            
            <div class="error-details">${this.escapeHtml(failure.error)}</div>
        </div>`;
    });

    return `
        <div class="section">
            <div class="section-header">
                <h2>🧪 Tests Échoués (${failures.length})</h2>
            </div>
            <div class="section-content">
                ${failuresHtml}
            </div>
        </div>`;
  }

  extractActionableInfo(errorMessage) {
    const info = { summary: null, solution: null };

    // Analyser les erreurs TypeScript communes
    if (errorMessage.includes('Property') && errorMessage.includes('is missing')) {
      const propMatch = errorMessage.match(/Property '(\w+)' is missing/);
      if (propMatch) {
        info.summary = `Propriété manquante: ${propMatch[1]}`;
        info.solution = `Ajouter la propriété '${propMatch[1]}' à l'objet mock ou au type`;
      }
    }

    if (errorMessage.includes('does not exist on type')) {
      const methodMatch = errorMessage.match(/Property '(\w+)' does not exist on type/);
      if (methodMatch) {
        info.summary = `Méthode inexistante: ${methodMatch[1]}`;
        info.solution = `Vérifier le nom de la méthode ou ajouter le mock manquant`;
      }
    }

    if (errorMessage.includes('is not assignable to parameter of type')) {
      info.summary = 'Type incompatible dans les paramètres';
      info.solution = 'Vérifier les types des paramètres et ajuster les mocks';
    }

    if (errorMessage.includes('Your test suite must contain at least one test')) {
      info.summary = 'Fichier de test vide';
      info.solution = 'Ajouter au moins un test ou supprimer le fichier';
    }

    return info;
  }

  getScoreClass(score) {
    if (score >= 90) return 'excellent';
    if (score >= 80) return 'good';
    if (score >= 70) return 'warning';
    return 'danger';
  }

  getPercentClass(percent) {
    if (percent >= 90) return 'excellent';
    if (percent >= 80) return 'good';
    if (percent >= 70) return 'warning';
    return 'danger';
  }

  escapeHtml(text) {
    if (!text) return '';

    // Nettoyer les codes d'échappement ANSI (couleurs terminal)
    const cleanText = text.replace(/\x1b\[[0-9;]*m/g, '');

    // Échapper les caractères HTML
    return cleanText.replace(/[&<>"']/g, (m) => ({
      '&': '&amp;',
      '<': '&lt;',
      '>': '&gt;',
      '"': '&quot;',
      "'": '&#39;'
    }[m]));
  }

  cleanAnsiCodes(text) {
    if (!text) return '';
    // Supprimer tous les codes d'échappement ANSI - regex complète
    return text
      .replace(/\x1b\[[0-9;]*[mGKHF]/g, '')  // Codes ESC standard
      .replace(/\[[\d;]*m/g, '')             // Codes sans ESC
      .replace(/\[\d+m/g, '')                // Codes simples
      .replace(/\[0m/g, '')                  // Reset spécifique
      .replace(/\[\d{1,3}m/g, '');           // Codes couleur
  }

  displayTerminalSummary() {
    const globalScore = this.reportData.globalScore || 0;
    const errorCount = this.reportData.compilationErrors.length + this.reportData.testFailures.length;

    let scoreColor = colors.red;
    let scoreIcon = '🔴';

    if (globalScore >= 90) {
      scoreColor = colors.green;
      scoreIcon = '✅';
    } else if (globalScore >= 80) {
      scoreColor = colors.cyan;
      scoreIcon = '🟢';
    } else if (globalScore >= 70) {
      scoreColor = colors.yellow;
      scoreIcon = '🟡';
    }

    let errorColor = colors.green;
    let errorIcon = '✅';

    if (errorCount > 0) {
      errorColor = colors.red;
      errorIcon = '❌';
    }

    console.log(`\n${colors.bright}═══════════════════════════════════════════════════════════════${colors.reset}`);
    console.log(`${colors.bright}${colors.blue}                    📊 RÉSUMÉ DU RAPPORT                     ${colors.reset}`);
    console.log(`${colors.bright}═══════════════════════════════════════════════════════════════${colors.reset}`);
    console.log(`${colors.bright}📊 Score Global Coverage: ${scoreColor}${globalScore.toFixed(1)}%${colors.reset} ${scoreIcon}`);
    console.log(`${colors.bright}🐛 Erreurs Identifiées:   ${errorColor}${errorCount}${colors.reset} ${errorIcon}`);
    console.log(`${colors.bright}═══════════════════════════════════════════════════════════════${colors.reset}\n`);
  }

  async generate() {
    try {
      this.ensureReportsDirectory();

      // Exécuter les tests et collecter les données
      await this.runTests();
      this.checkTypeScriptErrors();
      this.loadCoverageData();

      // Calculer le nombre total d'erreurs
      this.reportData.errorCount = this.reportData.compilationErrors.length + this.reportData.testFailures.length;

      // Générer le rapport HTML
      const { reportPath, latestReportPath } = this.generateHtmlReport();

      // Afficher le résumé dans le terminal
      this.displayTerminalSummary();

      console.log(`${colors.green}✅ Rapport HTML généré:${colors.reset}`);
      console.log(`   📄 ${reportPath}`);
      console.log(`   🔗 ${latestReportPath}`);
      console.log(`\n${colors.cyan}💡 Utilisez 'npm run test:open' pour ouvrir le rapport automatiquement${colors.reset}\n`);

      return {
        success: true,
        reportPath,
        latestReportPath,
        globalScore: this.reportData.globalScore,
        errorCount: this.reportData.errorCount
      };

    } catch (error) {
      console.error(`${colors.red}❌ Erreur lors de la génération du rapport:${colors.reset}`, error.message);
      return {
        success: false,
        error: error.message
      };
    }
  }
}

// Exécution du script
async function main() {
  const generator = new TestReportGenerator();
  const result = await generator.generate();

  if (!result.success) {
    process.exit(1);
  }
}

if (require.main === module) {
  main();
}

module.exports = { TestReportGenerator };