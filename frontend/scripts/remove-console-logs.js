#!/usr/bin/env node

/**
 * Script pour supprimer DÉFINITIVEMENT toutes les lignes contenant console.log, console.warn, console.error, etc.
 * Usage: node scripts/remove-console-logs.js
 */

const fs = require('fs');
const path = require('path');

// Configuration
const TARGET_EXTENSIONS = ['.ts', '.svelte', '.js'];
const CONSOLE_PATTERNS = [
  /^\s*console\.(log|warn|error|info|debug|trace|table|group|groupEnd|groupCollapsed|time|timeEnd|count|countReset|clear|assert)\s*\(/,
  /.*console\.(log|warn|error|info|debug|trace|table|group|groupEnd|groupCollapsed|time|timeEnd|count|countReset|clear|assert)\s*\([^;]*;?\s*$/
];

// Répertoires à exclure
const EXCLUDE_DIRS = ['node_modules', 'dist', 'build', '.svelte-kit', 'test', 'tests', '__tests__'];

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
 * Vérifie si une ligne contient un console statement
 */
function isConsoleLine(line) {
  return CONSOLE_PATTERNS.some(pattern => pattern.test(line));
}

/**
 * Supprime les lignes console d'un fichier
 */
function removeConsoleLines(filePath) {
  try {
    const content = fs.readFileSync(filePath, 'utf8');
    const lines = content.split('\n');
    const originalLineCount = lines.length;
    
    // Filtrer les lignes qui ne contiennent pas de console statements
    const filteredLines = lines.filter(line => !isConsoleLine(line));
    const removedCount = originalLineCount - filteredLines.length;
    
    if (removedCount > 0) {
      // Réécrire le fichier sans les lignes console
      const newContent = filteredLines.join('\n');
      fs.writeFileSync(filePath, newContent, 'utf8');
      
      return removedCount;
    } else {
      return 0;
    }
  } catch (error) {
    return 0;
  }
}

/**
 * Script principal
 */
function main() {
  
  const srcDir = path.join(__dirname, '..');
  
  // Trouver tous les fichiers cibles
  const files = findTargetFiles(srcDir);
  
  let totalFilesModified = 0;
  let totalLinesRemoved = 0;
  
  // Traiter chaque fichier
  for (const file of files) {
    const removedCount = removeConsoleLines(file);
    if (removedCount > 0) {
      totalFilesModified++;
      totalLinesRemoved += removedCount;
    }
  }
  
  
  if (totalLinesRemoved > 0) {
  } else {
  }
}

// Exécuter le script
if (require.main === module) {
  main();
}

module.exports = { removeConsoleLines, findTargetFiles, isConsoleLine };