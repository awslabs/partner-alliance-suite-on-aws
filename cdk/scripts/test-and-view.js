#!/usr/bin/env node

/**
 * Script ultime : génère le rapport et l'ouvre automatiquement
 */

const { execSync } = require('child_process');
const path = require('path');

const colors = {
  reset: '\x1b[0m',
  bright: '\x1b[1m',
  red: '\x1b[31m',
  green: '\x1b[32m',
  yellow: '\x1b[33m',
  blue: '\x1b[34m',
  cyan: '\x1b[36m'
};

async function testAndView() {
  console.log(`${colors.bright}${colors.blue}🚀 Génération et Ouverture du Rapport${colors.reset}\n`);

  try {
    // 1. Générer le rapport
    console.log(`${colors.blue}📊 Génération du rapport complet...${colors.reset}`);
    execSync('node scripts/generate-test-report.js', {
      cwd: path.join(__dirname, '..'),
      stdio: 'inherit'
    });

    // 2. Ouvrir le rapport
    console.log(`${colors.blue}🌐 Ouverture automatique du rapport...${colors.reset}`);
    execSync('node scripts/open-report.js', {
      cwd: path.join(__dirname, '..'),
      stdio: 'inherit'
    });

    console.log(`${colors.green}🎉 Rapport généré et ouvert avec succès !${colors.reset}\n`);

  } catch (error) {
    console.error(`${colors.red}❌ Erreur durant le processus:${colors.reset}`, error.message);
    process.exit(1);
  }
}

if (require.main === module) {
  testAndView();
}