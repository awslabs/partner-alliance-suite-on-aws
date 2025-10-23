#!/usr/bin/env node

/**
 * Script pour corriger les doubles imports créés par la migration
 */

const fs = require('fs');
const path = require('path');
const glob = require('glob');

function fixFile(filePath) {
  let content = fs.readFileSync(filePath, 'utf8');
  let modified = false;
  
  // Pattern pour détecter les doubles imports
  const doubleImportPattern = /import\s*{\s*\nimport\s*{([^}]+)}\s*from\s*['"]vitest['"];?\s*\n/g;
  
  if (doubleImportPattern.test(content)) {
    // Remplacer le double import par un seul import correct
    content = content.replace(
      /import\s*{\s*\nimport\s*{([^}]+)}\s*from\s*['"]vitest['"];?\s*\n/g,
      'import {$1} from \'vitest\';\nimport {\n'
    );
    modified = true;
  }
  
  if (modified) {
    fs.writeFileSync(filePath, content, 'utf8');
    return true;
  }
  
  return false;
}

function main() {
  console.log('\n🔧 Correction des doubles imports...\n');
  
  const testFiles = glob.sync('test/**/*.test.ts', { cwd: path.join(__dirname, '..') });
  let fixedCount = 0;
  
  testFiles.forEach((file) => {
    const fullPath = path.join(__dirname, '..', file);
    if (fixFile(fullPath)) {
      console.log(`✅ ${file}`);
      fixedCount++;
    }
  });
  
  console.log(`\n✨ ${fixedCount} fichiers corrigés\n`);
}

main();
