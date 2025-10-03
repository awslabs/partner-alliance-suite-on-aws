#!/usr/bin/env node

/**
 * Script ultra-simple pour afficher uniquement le résumé des tests
 * - Score global de coverage
 * - Nombre d'erreurs identifiées
 * - Utilise les données existantes (pas de re-exécution)
 */

const fs = require('fs');
const path = require('path');

// Configuration des couleurs
const colors = {
  reset: '\x1b[0m',
  bright: '\x1b[1m',
  red: '\x1b[31m',
  green: '\x1b[32m',
  yellow: '\x1b[33m',
  blue: '\x1b[34m',
  cyan: '\x1b[36m'
};

class TestSummary {
  constructor() {
    this.coverageDir = path.join(__dirname, '..', 'coverage');
    this.reportsDir = path.join(__dirname, '..', 'reports');
  }

  calculateGlobalScore() {
    const coverageJsonPath = path.join(this.coverageDir, 'coverage-final.json');
    
    if (!fs.existsSync(coverageJsonPath)) {
      return null;
    }
    
    try {
      const coverageData = JSON.parse(fs.readFileSync(coverageJsonPath, 'utf8'));
      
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
    } catch (error) {
      return null;
    }
  }

  countErrors() {
    // Essayer de lire le dernier rapport HTML pour extraire le nombre d'erreurs
    const latestReportPath = path.join(this.reportsDir, 'latest-test-report.html');
    
    if (fs.existsSync(latestReportPath)) {
      try {
        const reportContent = fs.readFileSync(latestReportPath, 'utf8');
        
        // Extraire le nombre d'erreurs du HTML
        const errorMatch = reportContent.match(/<div class="error-count">(\d+)<\/div>/);
        if (errorMatch) {
          return parseInt(errorMatch[1]);
        }
      } catch (error) {
        // Ignore les erreurs de parsing
      }
    }

    // Fallback: compter les erreurs TypeScript basiques
    let errorCount = 0;
    
    try {
      const { execSync } = require('child_process');
      execSync('npx tsc --noEmit', {
        cwd: path.join(__dirname, '..'),
        stdio: 'pipe'
      });
    } catch (error) {
      const errorOutput = error.stdout?.toString() || error.stderr?.toString() || '';
      const lines = errorOutput.split('\n').filter(line => line.includes('error TS'));
      errorCount = lines.length;
    }

    return errorCount;
  }

  getScoreDisplay(score) {
    if (score === null) {
      return {
        color: colors.yellow,
        icon: '⚠️',
        text: 'N/A'
      };
    }

    if (score >= 90) {
      return {
        color: colors.green,
        icon: '✅',
        text: `${score.toFixed(1)}%`
      };
    } else if (score >= 80) {
      return {
        color: colors.cyan,
        icon: '🟢',
        text: `${score.toFixed(1)}%`
      };
    } else if (score >= 70) {
      return {
        color: colors.yellow,
        icon: '🟡',
        text: `${score.toFixed(1)}%`
      };
    } else {
      return {
        color: colors.red,
        icon: '🔴',
        text: `${score.toFixed(1)}%`
      };
    }
  }

  getErrorDisplay(errorCount) {
    if (errorCount === 0) {
      return {
        color: colors.green,
        icon: '✅',
        text: '0'
      };
    } else {
      return {
        color: colors.red,
        icon: '❌',
        text: errorCount.toString()
      };
    }
  }

  display() {
    const globalScore = this.calculateGlobalScore();
    const errorCount = this.countErrors();
    
    const scoreDisplay = this.getScoreDisplay(globalScore);
    const errorDisplay = this.getErrorDisplay(errorCount);

    console.log(`\n${colors.bright}═══════════════════════════════════════════════════════════════${colors.reset}`);
    console.log(`${colors.bright}${colors.blue}                    📊 RÉSUMÉ BACKEND                        ${colors.reset}`);
    console.log(`${colors.bright}═══════════════════════════════════════════════════════════════${colors.reset}`);
    console.log(`${colors.bright}📊 Score Global Coverage: ${scoreDisplay.color}${scoreDisplay.text}${colors.reset} ${scoreDisplay.icon}`);
    console.log(`${colors.bright}🐛 Erreurs Identifiées:   ${errorDisplay.color}${errorDisplay.text}${colors.reset} ${errorDisplay.icon}`);
    console.log(`${colors.bright}═══════════════════════════════════════════════════════════════${colors.reset}`);
    
    // Afficher des conseils selon l'état
    if (globalScore === null) {
      console.log(`${colors.yellow}💡 Exécutez 'npm run test:report' pour générer un rapport complet${colors.reset}`);
    } else if (errorCount > 0) {
      console.log(`${colors.yellow}💡 Consultez le rapport HTML pour voir les détails des erreurs${colors.reset}`);
    } else if (globalScore < 80) {
      console.log(`${colors.yellow}💡 Améliorez le coverage en ajoutant des tests${colors.reset}`);
    } else {
      console.log(`${colors.green}🎉 Excellent travail ! Tests et coverage en bonne santé${colors.reset}`);
    }
    
    console.log('');
  }
}

function main() {
  const summary = new TestSummary();
  summary.display();
}

if (require.main === module) {
  main();
}

module.exports = { TestSummary };