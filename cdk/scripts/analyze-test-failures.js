#!/usr/bin/env node

/**
 * Script simple pour générer le rapport HTML et l'ouvrir
 * 
 * Usage: npm run test:analyze-failures
 */

const fs = require('fs');
const path = require('path');
const { exec } = require('child_process');

const REPORTS_DIR = path.join(__dirname, '..', 'reports');
const FAILURES_FILE = path.join(REPORTS_DIR, 'test-failures.json');
const FAILURES_HTML = path.join(REPORTS_DIR, 'test-failures.html');

// Vérifier si le fichier de rapport existe
if (!fs.existsSync(FAILURES_FILE)) {
  console.error('❌ Aucun rapport d\'échecs trouvé.');
  console.error('💡 Lancez d\'abord: npm test');
  process.exit(1);
}

// Charger le rapport
const report = JSON.parse(fs.readFileSync(FAILURES_FILE, 'utf8'));

console.log('\n📊 Génération du rapport HTML...');

// Générer le HTML
const generateHtml = require('./generate-html-report-inline');
generateHtml(report, REPORTS_DIR);

console.log('✅ Rapport HTML généré:', FAILURES_HTML);
console.log(`\n📊 ${report.summary.totalFailures} tests en échec`);
console.log(`✅ ${report.summary.totalPassed} tests réussis`);
console.log(`📈 Taux de réussite: ${report.summary.successRate}%`);

// Ouvrir le rapport dans le navigateur
console.log('\n🌐 Ouverture du rapport dans le navigateur...');

let openCommand;
if (process.platform === 'win32') {
  openCommand = `start "" "${FAILURES_HTML}"`;
} else if (process.platform === 'darwin') {
  openCommand = `open "${FAILURES_HTML}"`;
} else {
  openCommand = `xdg-open "${FAILURES_HTML}"`;
}

exec(openCommand, (error) => {
  if (error) {
    console.log('💡 Ouvrez manuellement:', FAILURES_HTML);
  } else {
    console.log('✅ Rapport ouvert!');
  }
});
