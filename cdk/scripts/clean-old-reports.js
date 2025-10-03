#!/usr/bin/env node

/**
 * Script pour nettoyer les anciens rapports HTML
 * - Garde les 10 rapports les plus récents
 * - Supprime les rapports plus anciens
 * - Préserve toujours latest-test-report.html
 */

const fs = require('fs');
const path = require('path');

const colors = {
  reset: '\x1b[0m',
  bright: '\x1b[1m',
  red: '\x1b[31m',
  green: '\x1b[32m',
  yellow: '\x1b[33m',
  blue: '\x1b[34m'
};

function cleanOldReports() {
  const reportsDir = path.join(__dirname, '..', 'reports');
  
  if (!fs.existsSync(reportsDir)) {
    console.log(`${colors.yellow}⚠️  Répertoire reports non trouvé${colors.reset}`);
    return;
  }

  try {
    const files = fs.readdirSync(reportsDir);
    
    // Filtrer les rapports horodatés (exclure latest-test-report.html et autres fichiers)
    const reportFiles = files.filter(file => 
      file.startsWith('test-report-') && 
      file.endsWith('.html') && 
      file !== 'latest-test-report.html'
    );

    if (reportFiles.length <= 10) {
      console.log(`${colors.green}✅ Seulement ${reportFiles.length} rapport(s), aucun nettoyage nécessaire${colors.reset}`);
      return;
    }

    // Trier par date de modification (plus récent en premier)
    const reportsWithStats = reportFiles.map(file => {
      const filePath = path.join(reportsDir, file);
      const stats = fs.statSync(filePath);
      return {
        name: file,
        path: filePath,
        mtime: stats.mtime
      };
    }).sort((a, b) => b.mtime - a.mtime);

    // Garder les 10 plus récents, supprimer les autres
    const toKeep = reportsWithStats.slice(0, 10);
    const toDelete = reportsWithStats.slice(10);

    console.log(`${colors.blue}🧹 Nettoyage des rapports anciens...${colors.reset}`);
    console.log(`${colors.green}✅ Conservation de ${toKeep.length} rapports récents${colors.reset}`);
    console.log(`${colors.yellow}🗑️  Suppression de ${toDelete.length} rapports anciens${colors.reset}`);

    let deletedCount = 0;
    toDelete.forEach(report => {
      try {
        fs.unlinkSync(report.path);
        deletedCount++;
        console.log(`   - ${report.name}`);
      } catch (error) {
        console.error(`${colors.red}❌ Erreur suppression ${report.name}:${colors.reset}`, error.message);
      }
    });

    console.log(`${colors.green}✅ ${deletedCount} rapport(s) supprimé(s) avec succès${colors.reset}`);

  } catch (error) {
    console.error(`${colors.red}❌ Erreur lors du nettoyage:${colors.reset}`, error.message);
  }
}

function main() {
  console.log(`${colors.bright}${colors.blue}🧹 Nettoyage des Rapports Anciens${colors.reset}`);
  cleanOldReports();
}

if (require.main === module) {
  main();
}

module.exports = { cleanOldReports };