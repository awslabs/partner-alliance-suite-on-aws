#!/usr/bin/env node

/**
 * Script pour afficher des informations sur le dernier rapport généré
 */

const fs = require('fs');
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

function showReportInfo() {
  const reportsDir = path.join(__dirname, '..', 'reports');
  const latestReportPath = path.join(reportsDir, 'latest-test-report.html');
  
  if (!fs.existsSync(latestReportPath)) {
    console.log(`${colors.red}❌ Aucun rapport trouvé${colors.reset}`);
    console.log(`${colors.yellow}💡 Exécutez 'npm run test:report' pour générer un rapport${colors.reset}`);
    return;
  }

  try {
    const stats = fs.statSync(latestReportPath);
    const size = (stats.size / 1024).toFixed(1);
    const lastModified = stats.mtime.toLocaleString('fr-FR');
    
    console.log(`${colors.bright}${colors.blue}📊 Informations du Dernier Rapport${colors.reset}`);
    console.log(`${colors.bright}═══════════════════════════════════════════════════════════════${colors.reset}`);
    console.log(`📄 Fichier: ${colors.cyan}latest-test-report.html${colors.reset}`);
    console.log(`📅 Généré le: ${colors.green}${lastModified}${colors.reset}`);
    console.log(`📏 Taille: ${colors.yellow}${size} KB${colors.reset}`);
    console.log(`📂 Chemin: ${colors.blue}${latestReportPath}${colors.reset}`);
    console.log(`${colors.bright}═══════════════════════════════════════════════════════════════${colors.reset}`);
    
    // Compter les autres rapports
    const files = fs.readdirSync(reportsDir);
    const reportFiles = files.filter(file => 
      file.startsWith('test-report-') && 
      file.endsWith('.html') && 
      file !== 'latest-test-report.html'
    );
    
    if (reportFiles.length > 0) {
      console.log(`📚 Rapports archivés: ${colors.cyan}${reportFiles.length}${colors.reset}`);
    }
    
    console.log(`\n${colors.green}💡 Ouvrez le rapport dans votre navigateur pour voir les détails complets${colors.reset}`);
    console.log(`${colors.yellow}🔄 Utilisez 'npm run test:report' pour générer un nouveau rapport${colors.reset}\n`);
    
  } catch (error) {
    console.error(`${colors.red}❌ Erreur lors de la lecture du rapport:${colors.reset}`, error.message);
  }
}

if (require.main === module) {
  showReportInfo();
}

module.exports = { showReportInfo };