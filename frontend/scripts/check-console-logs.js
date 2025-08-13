#!/usr/bin/env node

/**
 * Script pour vérifier s'il reste des console.log dans le frontend
 * Usage: node scripts/check-console-logs.js
 */

const fs = require('fs');
const path = require('path');

// Configuration
const TARGET_EXTENSIONS = ['.ts', '.svelte', '.js'];
const CONSOLE_PATTERNS = [
  /console\.(log|warn|error|info|debug|trace|table|group|groupEnd|groupCollapsed|time|timeEnd|count|countReset|clear|assert)\s*\(/
];

// Répertoires à exclure
const EXCLUDE_DIRS = ['node_modules', 'dist', 'build', '.svelte-kit', 'test', 'tests', '__tests__', 'scripts'];

/**
 * Trouve tous les fichiers TypeScript et Svelte récursivement
 */
function findTargetFiles(dir, files = []) {
  const entries = fs.readdirSync(dir, { withFileTypes: true });
  
  for (const entry of entries) {
    const fullPath = path.join(dir, entry.name);
    
    if (entry.isDirectory()) {
      // Ignorer les répertoires exclus
      if (!EXCLUDE_DIRS.includes(entry.name)) {
        findTargetFiles(fullPath, files);
      }
    } else if (entry.isFile()) {
      // Vérifier l'extension
      const ext = path.extname(entry.name);
      if (TARGET_EXTENSIONS.includes(ext)) {
        files.push(fullPath);
      }
    }
  }
  
  return files;
}

/**
 * Vérifie s'il reste des console statements dans un fichier
 */
function checkConsoleInFile(filePath) {
  try {
    const content = fs.readFileSync(filePath, 'utf8');
    const lines = content.split('\n');
    const consoleLines = [];
    
    lines.forEach((line, index) => {
      if (CONSOLE_PATTERNS.some(pattern => pattern.test(line))) {
        consoleLines.push({
          lineNumber: index + 1,
          content: line.trim()
        });
      }
    });
    
    return consoleLines;
  } catch (error) {
    console.error(`❌ Erreur lors de la lecture de ${filePath}:`, error.message);
    return [];
  }
}

/**
 * Script principal
 */
function main() {
  console.log('🔍 VÉRIFICATION DES CONSOLE STATEMENTS RESTANTS\n');
  
  const srcDir = path.join(__dirname, '..');
  console.log(`📁 Vérification dans: ${srcDir}\n`);
  
  // Trouver tous les fichiers cibles
  const files = findTargetFiles(srcDir);
  console.log(`📋 ${files.length} fichiers à vérifier\n`);
  
  let totalConsoleLines = 0;
  let filesWithConsole = 0;
  
  // Vérifier chaque fichier
  for (const file of files) {
    const consoleLines = checkConsoleInFile(file);
    if (consoleLines.length > 0) {
      filesWithConsole++;
      totalConsoleLines += consoleLines.length;
      
      console.log(`❌ ${file}:`);
      consoleLines.forEach(({ lineNumber, content }) => {
        console.log(`   Ligne ${lineNumber}: ${content}`);
      });
      console.log('');
    }
  }
  
  console.log('🎯 RÉSULTATS DE LA VÉRIFICATION:');
  console.log(`   - ${files.length} fichiers vérifiés`);
  console.log(`   - ${filesWithConsole} fichiers avec console statements`);
  console.log(`   - ${totalConsoleLines} lignes console trouvées`);
  
  if (totalConsoleLines === 0) {
    console.log('\n🎉 PARFAIT ! AUCUN CONSOLE STATEMENT TROUVÉ !');
    console.log('✅ Frontend 100% propre !');
    console.log('🚀 Prêt pour la production !');
  } else {
    console.log(`\n⚠️  ${totalConsoleLines} console statements trouvés dans ${filesWithConsole} fichiers`);
    console.log('💡 Exécutez: node scripts/remove-console-logs.js pour les supprimer');
  }
}

// Exécuter le script
if (require.main === module) {
  main();
}

module.exports = { checkConsoleInFile, findTargetFiles };