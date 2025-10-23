#!/usr/bin/env node

const fs = require('fs');
const path = require('path');

/**
 * Script pour nettoyer tous les fichiers générés avant un commit
 */

function removeDirectory(dirPath) {
  if (fs.existsSync(dirPath)) {
    const files = fs.readdirSync(dirPath);
    let removedCount = 0;
    
    files.forEach(file => {
      const filePath = path.join(dirPath, file);
      const stats = fs.statSync(filePath);
      
      if (stats.isDirectory()) {
        const subCount = removeDirectory(filePath);
        removedCount += subCount;
      } else {
        fs.unlinkSync(filePath);
        removedCount++;
      }
    });
    
    // Supprimer le répertoire vide
    try {
      fs.rmdirSync(dirPath);
      console.log(`  📁 Répertoire supprimé: ${path.basename(dirPath)}`);
    } catch (error) {
      // Ignorer les erreurs de suppression de répertoire
    }
    
    return removedCount;
  }
  return 0;
}

function cleanForCommit() {
  console.log('🧹 Nettoyage complet avant commit...');
  
  const rootDir = path.join(__dirname, '..');
  const dirsToClean = [
    'cdk.out',
    'dist', 
    'coverage',
    'test/output'
  ];
  
  let totalCleaned = 0;
  
  dirsToClean.forEach(dir => {
    const dirPath = path.join(rootDir, dir);
    console.log(`\n🔍 Nettoyage de ${dir}...`);
    
    if (fs.existsSync(dirPath)) {
      const cleaned = removeDirectory(dirPath);
      totalCleaned += cleaned;
      console.log(`  ✅ ${cleaned} fichiers supprimés dans ${dir}`);
    } else {
      console.log(`  ℹ️  ${dir} n'existe pas`);
    }
  });
  
  console.log(`\n🎉 Nettoyage terminé: ${totalCleaned} fichiers supprimés au total`);
  console.log('✨ Prêt pour le commit !');
}

if (require.main === module) {
  cleanForCommit();
}

module.exports = { cleanForCommit };