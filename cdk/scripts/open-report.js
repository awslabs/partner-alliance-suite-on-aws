#!/usr/bin/env node

/**
 * Script pour ouvrir le dernier rapport HTML dans le navigateur
 */

const fs = require('fs');
const path = require('path');
const { execSync } = require('child_process');

const colors = {
  reset: '\x1b[0m',
  bright: '\x1b[1m',
  red: '\x1b[31m',
  green: '\x1b[32m',
  yellow: '\x1b[33m',
  blue: '\x1b[34m',
  cyan: '\x1b[36m'
};

function openReport() {
  const reportsDir = path.join(__dirname, '..', 'reports');
  const latestReportPath = path.join(reportsDir, 'latest-test-report.html');
  
  if (!fs.existsSync(latestReportPath)) {
    console.log(`${colors.red}❌ Aucun rapport trouvé${colors.reset}`);
    console.log(`${colors.yellow}💡 Exécutez 'npm run test:report' pour générer un rapport${colors.reset}`);
    return;
  }

  try {
    console.log(`${colors.blue}🌐 Ouverture du rapport dans le navigateur...${colors.reset}`);
    
    // Détecter l'OS et utiliser la commande appropriée
    const platform = process.platform;
    let command;
    
    if (platform === 'win32') {
      command = `start "" "${latestReportPath}"`;
    } else if (platform === 'darwin') {
      command = `open "${latestReportPath}"`;
    } else {
      command = `xdg-open "${latestReportPath}"`;
    }
    
    execSync(command, { stdio: 'ignore' });
    
    console.log(`${colors.green}✅ Rapport ouvert avec succès${colors.reset}`);
    console.log(`${colors.cyan}📄 Fichier: ${path.basename(latestReportPath)}${colors.reset}`);
    
  } catch (error) {
    console.error(`${colors.red}❌ Erreur lors de l'ouverture:${colors.reset}`, error.message);
    console.log(`${colors.yellow}💡 Ouvrez manuellement: ${latestReportPath}${colors.reset}`);
  }
}

if (require.main === module) {
  openReport();
}

module.exports = { openReport };