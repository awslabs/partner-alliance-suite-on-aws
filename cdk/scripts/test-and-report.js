#!/usr/bin/env node

/**
 * Script optimisé pour exécuter les tests avec sortie minimale
 * Affiche uniquement le résumé final et les métriques clés
 */

const { spawn, exec } = require('child_process');
const path = require('path');
const fs = require('fs');

// Forcer l'encodage UTF-8 pour Windows
if (process.platform === 'win32') {
  process.stdout.setDefaultEncoding('utf8');
  process.stderr.setDefaultEncoding('utf8');
}

const colors = {
  reset: '\x1b[0m',
  green: '\x1b[32m',
  yellow: '\x1b[33m',
  blue: '\x1b[34m',
  cyan: '\x1b[36m',
  red: '\x1b[31m'
};

function log(message, color = 'reset') {
  console.log(`${colors[color]}${message}${colors.reset}`);
}

// Chemins
const COVERAGE_HTML = path.join(__dirname, '..', 'coverage', 'index.html');
const COVERAGE_FINAL = path.join(__dirname, '..', 'coverage', 'coverage-final.json');
const REPORTS_DIR = path.join(__dirname, '..', 'reports');

// Créer le répertoire reports s'il n'existe pas
if (!fs.existsSync(REPORTS_DIR)) {
  fs.mkdirSync(REPORTS_DIR, { recursive: true });
}

log('\n========================================', 'blue');
log('  TESTS BACKEND - VITEST + COVERAGE', 'blue');
log('========================================\n', 'blue');

log('⏳ Exécution en cours...', 'cyan');

const vitest = spawn(
  'npx',
  [
    'vitest',
    'run',
    '--coverage',
    '--reporter=basic',
    '--reporter=json',
    '--outputFile.json=./reports/test-results.json'
  ],
  {
    cwd: path.join(__dirname, '..'),
    stdio: ['ignore', 'pipe', 'pipe'],
    shell: true
  }
);

// Capturer la sortie pour extraire le résumé
let outputBuffer = '';
vitest.stdout.on('data', (data) => {
  outputBuffer += data.toString();
});

vitest.stderr.on('data', (data) => {
  outputBuffer += data.toString();
});

vitest.on('close', () => {
  log('\n========================================', 'blue');
  log('  RÉSUMÉ DES TESTS', 'blue');
  log('========================================\n', 'blue');

  // Lire les statistiques depuis le fichier JSON
  const testResultsFile = path.join(REPORTS_DIR, 'test-results.json');
  let testStats = null;

  if (fs.existsSync(testResultsFile)) {
    try {
      const testResults = JSON.parse(fs.readFileSync(testResultsFile, 'utf8'));

      const totalTests = testResults.numTotalTests || 0;
      const passedTests = testResults.numPassedTests || 0;
      const failedTests = testResults.numFailedTests || 0;
      const totalFiles = testResults.numTotalTestSuites || 0;
      const passedFiles = testResults.numPassedTestSuites || 0;
      const successRate = totalTests > 0 ? ((passedTests / totalTests) * 100).toFixed(1) : '0.0';

      testStats = {
        totalTests,
        passedTests,
        failedTests,
        totalFiles,
        passedFiles,
        successRate
      };

      log('📊 TESTS:', 'cyan');
      log(`   Total:    ${totalTests} tests`, 'cyan');
      log(`   Passés:   ${passedTests} tests`, passedTests === totalTests ? 'green' : 'cyan');
      if (failedTests > 0) {
        log(`   Échoués:  ${failedTests} tests`, 'red');
      }
      log(`   Taux:     ${successRate}%`, parseFloat(successRate) >= 90 ? 'green' : 'yellow');
      log(`   Fichiers: ${passedFiles}/${totalFiles}`, 'cyan');
    } catch (error) {
      log('⚠️  Impossible de lire les statistiques de tests', 'yellow');
    }
  } else {
    log('⚠️  Fichier de résultats non trouvé', 'yellow');
  }

  // Lire le coverage depuis le fichier JSON
  if (fs.existsSync(COVERAGE_FINAL)) {
    try {
      const coverageData = JSON.parse(fs.readFileSync(COVERAGE_FINAL, 'utf8'));

      // Calculer les totaux depuis coverage-final.json
      let totalStatements = 0, coveredStatements = 0;
      let totalBranches = 0, coveredBranches = 0;
      let totalFunctions = 0, coveredFunctions = 0;
      let totalLines = 0, coveredLines = 0;

      Object.values(coverageData).forEach(file => {
        // Statements
        if (file.s) {
          totalStatements += Object.keys(file.s).length;
          coveredStatements += Object.values(file.s).filter(v => v > 0).length;
        }
        // Branches
        if (file.b) {
          Object.values(file.b).forEach(branches => {
            totalBranches += branches.length;
            coveredBranches += branches.filter(v => v > 0).length;
          });
        }
        // Functions
        if (file.f) {
          totalFunctions += Object.keys(file.f).length;
          coveredFunctions += Object.values(file.f).filter(v => v > 0).length;
        }
        // Lines (utiliser statementMap pour compter les lignes)
        if (file.statementMap) {
          const lines = new Set();
          Object.values(file.statementMap).forEach(stmt => {
            if (stmt.start && stmt.start.line) {
              lines.add(stmt.start.line);
            }
          });
          totalLines += lines.size;

          // Compter les lignes couvertes
          Object.entries(file.s || {}).forEach(([key, count]) => {
            if (count > 0 && file.statementMap[key] && file.statementMap[key].start) {
              coveredLines++;
            }
          });
        }
      });

      const statementsPct = totalStatements > 0 ? (coveredStatements / totalStatements * 100).toFixed(1) : '0.0';
      const branchesPct = totalBranches > 0 ? (coveredBranches / totalBranches * 100).toFixed(1) : '0.0';
      const functionsPct = totalFunctions > 0 ? (coveredFunctions / totalFunctions * 100).toFixed(1) : '0.0';
      const linesPct = totalLines > 0 ? (coveredLines / totalLines * 100).toFixed(1) : '0.0';

      log('\n📈 COVERAGE:', 'cyan');
      log(`   Statements: ${statementsPct}%`, parseFloat(statementsPct) >= 80 ? 'green' : 'yellow');
      log(`   Branches:   ${branchesPct}%`, parseFloat(branchesPct) >= 75 ? 'green' : 'yellow');
      log(`   Functions:  ${functionsPct}%`, parseFloat(functionsPct) >= 80 ? 'green' : 'yellow');
      log(`   Lines:      ${linesPct}%`, parseFloat(linesPct) >= 80 ? 'green' : 'yellow');
    } catch (error) {
      log('\n⚠️  Coverage non disponible', 'yellow');
    }
  } else {
    log('\n⚠️  Fichier de coverage non trouvé', 'yellow');
  }

  // Générer les rapports détaillés (silencieusement)
  if (testStats && fs.existsSync(testResultsFile)) {
    try {
      const testResults = JSON.parse(fs.readFileSync(testResultsFile, 'utf8'));

      // Extraire les échecs
      const failures = [];
      if (testResults.testResults) {
        testResults.testResults.forEach(fileResult => {
          if (fileResult.assertionResults) {
            fileResult.assertionResults.forEach(test => {
              if (test.status === 'failed') {
                failures.push({
                  file: fileResult.name,
                  testName: test.fullName || test.title,
                  error: test.failureMessages ? test.failureMessages.join('\n') : 'Unknown error',
                  stackTrace: []
                });
              }
            });
          }
        });
      }

      // Créer le rapport des échecs
      const failuresReport = {
        timestamp: new Date().toISOString(),
        summary: {
          totalFailures: failures.length,
          totalPassed: testResults.numPassedTests || 0,
          totalTests: testResults.numTotalTests || ((testResults.numPassedTests || 0) + failures.length),
          successRate: failures.length === 0 ? '100.00' :
            (((testResults.numPassedTests || 0) / (testResults.numTotalTests || 1)) * 100).toFixed(2),
          failedFiles: new Set(failures.map(f => f.file)).size,
          byFile: {},
          errorTypes: {}
        },
        failures
      };

      // Grouper par fichier
      failures.forEach(failure => {
        if (!failuresReport.summary.byFile[failure.file]) {
          failuresReport.summary.byFile[failure.file] = [];
        }
        failuresReport.summary.byFile[failure.file].push(failure);
      });

      const failuresFile = path.join(REPORTS_DIR, 'test-failures.json');
      fs.writeFileSync(failuresFile, JSON.stringify(failuresReport, null, 2));

      // Générer le rapport HTML (silencieusement)
      try {
        require('./generate-html-report-inline')(failuresReport, REPORTS_DIR);
      } catch (error) {
        // Ignorer les erreurs de génération HTML
      }
    } catch (error) {
      // Ignorer les erreurs d'analyse
    }
  }

  // Afficher les rapports disponibles
  log('\n📄 RAPPORTS GÉNÉRÉS:', 'cyan');
  if (fs.existsSync(COVERAGE_HTML)) {
    log('   ✓ Coverage HTML: coverage/index.html', 'green');
  }
  if (fs.existsSync(COVERAGE_FINAL)) {
    log('   ✓ Coverage JSON: coverage/coverage-final.json', 'green');
  }
  if (fs.existsSync(testResultsFile)) {
    log('   ✓ Tests JSON: reports/test-results.json', 'green');
  }
  if (fs.existsSync(path.join(REPORTS_DIR, 'test-failures.json'))) {
    log('   ✓ Échecs: reports/test-failures.json', 'green');
  }
  if (fs.existsSync(path.join(REPORTS_DIR, 'test-failures.html'))) {
    log('   ✓ Rapport HTML: reports/test-failures.html', 'green');
  }

  // Ouvrir le rapport de coverage dans le navigateur
  if (fs.existsSync(COVERAGE_HTML)) {
    log('\n🌐 Ouverture du rapport de coverage...', 'cyan');

    let openCommand;
    if (process.platform === 'win32') {
      openCommand = `start "" "${COVERAGE_HTML}"`;
    } else if (process.platform === 'darwin') {
      openCommand = `open "${COVERAGE_HTML}"`;
    } else {
      openCommand = `xdg-open "${COVERAGE_HTML}"`;
    }

    exec(openCommand, (error) => {
      if (error) {
        log('   ⚠️  Ouverture automatique impossible', 'yellow');
        log(`   💡 Ouvrez manuellement: ${COVERAGE_HTML}`, 'yellow');
      }
    });
  }

  // Lancer l'analyse Kiro
  log('\n🤖 Génération du rapport Kiro...', 'cyan');
  
  const kiroAnalysis = spawn(
    'node',
    [path.join(__dirname, 'analyze-coverage-for-kiro.js')],
    {
      cwd: path.join(__dirname, '..'),
      stdio: 'inherit',
      shell: true
    }
  );

  kiroAnalysis.on('close', (code) => {
    // Mettre à jour les priorités de coverage pour Kiro
    const updatePriorities = spawn(
      'node',
      [path.join(__dirname, 'update-coverage-priorities.js')],
      {
        cwd: path.join(__dirname, '..'),
        stdio: 'inherit',
        shell: true
      }
    );

    updatePriorities.on('close', () => {
      log('\n========================================', 'blue');
      log('  ✓ TESTS TERMINÉS', 'green');
      log('========================================\n', 'blue');

      process.exit(code || 0);
    });

    updatePriorities.on('error', () => {
      log('\n========================================', 'blue');
      log('  ✓ TESTS TERMINÉS', 'green');
      log('========================================\n', 'blue');
      process.exit(code || 0);
    });
  });

  kiroAnalysis.on('error', (error) => {
    log('⚠️  Erreur lors de la génération du rapport Kiro', 'yellow');
    log('\n========================================', 'blue');
    log('  ✓ TESTS TERMINÉS', 'green');
    log('========================================\n', 'blue');
    process.exit(0);
  });
});

vitest.on('error', (error) => {
  log('\n❌ Erreur lors de l\'exécution des tests:', 'red');
  console.error(error);
  process.exit(1);
});
