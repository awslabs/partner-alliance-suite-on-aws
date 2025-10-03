#!/usr/bin/env node

/**
 * Script complet pour un cycle de test complet
 * 1. Génère le rapport HTML complet
 * 2. Nettoie les anciens rapports
 * 3. Affiche le résumé terminal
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

async function runFullTestCycle() {
  console.log(`${colors.bright}${colors.blue}🚀 Cycle Complet de Tests Backend${colors.reset}\n`);

  try {
    // 1. Générer le rapport complet
    console.log(`${colors.blue}📊 Étape 1: Génération du rapport HTML...${colors.reset}`);
    execSync('node scripts/generate-test-report.js', {
      cwd: path.join(__dirname, '..'),
      stdio: 'inherit'
    });

    // 2. Nettoyer les anciens rapports
    console.log(`\n${colors.blue}🧹 Étape 2: Nettoyage des anciens rapports...${colors.reset}`);
    execSync('node scripts/clean-old-reports.js', {
      cwd: path.join(__dirname, '..'),
      stdio: 'inherit'
    });

    // 3. Afficher le résumé final
    console.log(`\n${colors.blue}📋 Étape 3: Résumé final...${colors.reset}`);
    execSync('node scripts/test-summary.js', {
      cwd: path.join(__dirname, '..'),
      stdio: 'inherit'
    });

    console.log(`${colors.green}🎉 Cycle de tests terminé avec succès !${colors.reset}`);
    console.log(`${colors.cyan}💡 Consultez le rapport HTML pour les détails complets${colors.reset}\n`);

  } catch (error) {
    console.error(`${colors.red}❌ Erreur durant le cycle de tests:${colors.reset}`, error.message);
    process.exit(1);
  }
}

if (require.main === module) {
  runFullTestCycle();
}