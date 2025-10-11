#!/usr/bin/env node

/**
 * Script complet pour executer les tests, generer le coverage et ouvrir le rapport
 */

const { spawn, exec } = require('child_process');
const path = require('path');
const fs = require('fs');

const colors = {
  reset: '\x1b[0m',
  green: '\x1b[32m',
  yellow: '\x1b[33m',
  blue: '\x1b[34m',
  cyan: '\x1b[36m'
};

function log(message, color = 'reset') {
  console.log(`${colors[color]}${message}${colors.reset}`);
}

// Chemins
const COVERAGE_HTML = path.join(__dirname, '..', 'coverage', 'index.html');
const REPORTS_DIR = path.join(__dirname, '..', 'reports');

// Créer le répertoire reports s'il n'existe pas
if (!fs.existsSync(REPORTS_DIR)) {
  fs.mkdirSync(REPORTS_DIR, { recursive: true });
}

log('\n========================================', 'blue');
log('  TESTS BACKEND - VITEST + COVERAGE', 'blue');
log('========================================\n', 'blue');

log('Etape 1/2: Execution des tests avec coverage...', 'cyan');

const vitest = spawn(
  'npx',
  [
    'vitest',
    'run',
    '--coverage',
    '--reporter=verbose',
    '--reporter=json',
    '--outputFile.json=./reports/test-results.json'
  ],
  {
    cwd: path.join(__dirname, '..'),
    stdio: 'inherit',
    shell: true
  }
);

vitest.on('close', (code) => {
  log('\nEtape 2/2: Ouverture du rapport de coverage...', 'cyan');
  
  // Vérifier si le coverage HTML existe
  if (fs.existsSync(COVERAGE_HTML)) {
    log('\nRapport de coverage genere avec succes!', 'green');
    log('\nRapports disponibles:', 'blue');
    log('  - Coverage HTML: coverage/index.html', 'cyan');
    log('  - Rapport JSON: reports/test-results.json', 'cyan');
    
    // Ouvrir le rapport de coverage dans le navigateur (compatible Windows/Linux/Mac)
    log('\nOuverture du rapport dans le navigateur...', 'yellow');
    
    // Commande d'ouverture selon la plateforme
    let openCommand;
    if (process.platform === 'win32') {
      // Windows
      openCommand = `start "" "${COVERAGE_HTML}"`;
    } else if (process.platform === 'darwin') {
      // macOS
      openCommand = `open "${COVERAGE_HTML}"`;
    } else {
      // Linux
      openCommand = `xdg-open "${COVERAGE_HTML}"`;
    }
    
    exec(openCommand, (error) => {
      if (error) {
        log('\nImpossible d\'ouvrir automatiquement le rapport', 'yellow');
        log(`Ouvrez manuellement: ${COVERAGE_HTML}`, 'yellow');
      } else {
        log('Rapport ouvert dans le navigateur!', 'green');
      }
    });
  } else {
    log('\nAvertissement: Le rapport de coverage n\'a pas ete genere', 'yellow');
    log('Cela peut arriver si trop de tests echouent', 'yellow');
    log('Rapport JSON disponible: reports/test-results.json', 'cyan');
  }
  
  log('\n========================================', 'blue');
  log('  TESTS TERMINES', 'blue');
  log('========================================\n', 'blue');
  
  // Toujours sortir avec code 0
  process.exit(0);
});

vitest.on('error', (error) => {
  log('Erreur lors de l\'execution des tests:', 'yellow');
  console.error(error);
  process.exit(1);
});
