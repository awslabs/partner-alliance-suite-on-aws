#!/usr/bin/env node

const fs = require('fs');
const path = require('path');

/**
 * Script pour nettoyer les fichiers de sortie des tests
 */

const testOutputDir = path.join(__dirname, '..', 'test', 'output');

function cleanTestOutput() {
  console.log('🧹 Nettoyage des fichiers de sortie des tests...');
  
  try {
    if (!fs.existsSync(testOutputDir)) {
      console.log('📁 Répertoire de sortie des tests n\'existe pas');
      return;
    }

    const files = fs.readdirSync(testOutputDir);
    let cleanedCount = 0;

    files.forEach(file => {
      const filePath = path.join(testOutputDir, file);
      const stats = fs.statSync(filePath);
      
      if (stats.isFile() && file.endsWith('.pptx')) {
        fs.unlinkSync(filePath);
        cleanedCount++;
        console.log(`  ✅ Supprimé: ${file}`);
      }
    });

    console.log(`🎉 Nettoyage terminé: ${cleanedCount} fichiers supprimés`);
    
  } catch (error) {
    console.error('❌ Erreur lors du nettoyage:', error.message);
    process.exit(1);
  }
}

if (require.main === module) {
  cleanTestOutput();
}

module.exports = { cleanTestOutput };