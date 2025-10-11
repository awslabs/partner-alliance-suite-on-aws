#!/usr/bin/env node

/**
 * Script de migration automatique des tests Jest vers Vitest
 * 
 * Ce script parcourt tous les fichiers de test et effectue les remplacements suivants :
 * - jest.mock() → vi.mock()
 * - jest.fn() → vi.fn()
 * - jest.spyOn() → vi.spyOn()
 * - jest.clearAllMocks() → vi.clearAllMocks()
 * - jest.resetAllMocks() → vi.resetAllMocks()
 * - jest.restoreAllMocks() → vi.restoreAllMocks()
 * - Ajoute les imports Vitest nécessaires
 */

const fs = require('fs');
const path = require('path');
const glob = require('glob');

// Couleurs pour la console
const colors = {
  reset: '\x1b[0m',
  green: '\x1b[32m',
  yellow: '\x1b[33m',
  blue: '\x1b[34m',
  red: '\x1b[31m'
};

function log(message, color = 'reset') {
  console.log(`${colors[color]}${message}${colors.reset}`);
}

// Patterns de remplacement
const replacements = [
  // Mock functions
  { pattern: /jest\.mock\(/g, replacement: 'vi.mock(' },
  { pattern: /jest\.unmock\(/g, replacement: 'vi.unmock(' },
  { pattern: /jest\.doMock\(/g, replacement: 'vi.doMock(' },
  { pattern: /jest\.dontMock\(/g, replacement: 'vi.dontMock(' },
  
  // Mock utilities
  { pattern: /jest\.fn\(/g, replacement: 'vi.fn(' },
  { pattern: /jest\.spyOn\(/g, replacement: 'vi.spyOn(' },
  { pattern: /jest\.mocked\(/g, replacement: 'vi.mocked(' },
  
  // Mock management
  { pattern: /jest\.clearAllMocks\(/g, replacement: 'vi.clearAllMocks(' },
  { pattern: /jest\.resetAllMocks\(/g, replacement: 'vi.resetAllMocks(' },
  { pattern: /jest\.restoreAllMocks\(/g, replacement: 'vi.restoreAllMocks(' },
  { pattern: /jest\.clearAllTimers\(/g, replacement: 'vi.clearAllTimers(' },
  { pattern: /jest\.resetModules\(/g, replacement: 'vi.resetModules(' },
  
  // Timers
  { pattern: /jest\.useFakeTimers\(/g, replacement: 'vi.useFakeTimers(' },
  { pattern: /jest\.useRealTimers\(/g, replacement: 'vi.useRealTimers(' },
  { pattern: /jest\.runAllTimers\(/g, replacement: 'vi.runAllTimers(' },
  { pattern: /jest\.runOnlyPendingTimers\(/g, replacement: 'vi.runOnlyPendingTimers(' },
  { pattern: /jest\.advanceTimersByTime\(/g, replacement: 'vi.advanceTimersByTime(' },
  
  // Imports
  { pattern: /from ['"]@types\/jest['"]/g, replacement: 'from "vitest"' },
  { pattern: /import \{ jest \} from ['"]@jest\/globals['"]/g, replacement: 'import { vi } from "vitest"' }
];

// Fonction pour vérifier si un fichier a besoin d'imports Vitest
function needsVitestImports(content) {
  // Vérifie si le fichier utilise des fonctions de test
  const hasTestFunctions = /\b(describe|it|test|expect|beforeEach|afterEach|beforeAll|afterAll|vi\.)\b/.test(content);
  // Vérifie si les imports Vitest sont déjà présents
  const hasVitestImports = /from ['"]vitest['"]/.test(content);
  
  return hasTestFunctions && !hasVitestImports;
}

// Fonction pour ajouter les imports Vitest
function addVitestImports(content) {
  // Déterminer quels imports sont nécessaires
  const imports = new Set();
  
  if (/\b(describe|it|test)\b/.test(content)) {
    imports.add('describe');
    imports.add('it');
    imports.add('test');
  }
  if (/\bexpect\b/.test(content)) {
    imports.add('expect');
  }
  if (/\bbeforeEach\b/.test(content)) {
    imports.add('beforeEach');
  }
  if (/\bafterEach\b/.test(content)) {
    imports.add('afterEach');
  }
  if (/\bbeforeAll\b/.test(content)) {
    imports.add('beforeAll');
  }
  if (/\bafterAll\b/.test(content)) {
    imports.add('afterAll');
  }
  if (/\bvi\.\b/.test(content)) {
    imports.add('vi');
  }
  
  if (imports.size === 0) {
    return content;
  }
  
  // Créer l'import statement
  const importStatement = `import { ${Array.from(imports).sort().join(', ')} } from 'vitest';\n`;
  
  // Trouver où insérer l'import (après les autres imports ou au début)
  const lines = content.split('\n');
  let insertIndex = 0;
  
  // Chercher la dernière ligne d'import
  for (let i = 0; i < lines.length; i++) {
    if (lines[i].trim().startsWith('import ') || lines[i].trim().startsWith('//')) {
      insertIndex = i + 1;
    } else if (lines[i].trim() !== '') {
      break;
    }
  }
  
  lines.splice(insertIndex, 0, importStatement);
  return lines.join('\n');
}

// Fonction pour migrer un fichier
function migrateFile(filePath) {
  try {
    let content = fs.readFileSync(filePath, 'utf8');
    let modified = false;
    
    // Appliquer tous les remplacements
    replacements.forEach(({ pattern, replacement }) => {
      if (pattern.test(content)) {
        content = content.replace(pattern, replacement);
        modified = true;
      }
    });
    
    // Ajouter les imports Vitest si nécessaire
    if (needsVitestImports(content)) {
      content = addVitestImports(content);
      modified = true;
    }
    
    // Écrire le fichier modifié
    if (modified) {
      fs.writeFileSync(filePath, content, 'utf8');
      return true;
    }
    
    return false;
  } catch (error) {
    log(`❌ Erreur lors de la migration de ${filePath}: ${error.message}`, 'red');
    return false;
  }
}

// Fonction principale
function main() {
  log('\n🚀 Migration des tests Jest vers Vitest\n', 'blue');
  
  // Trouver tous les fichiers de test
  const testFiles = glob.sync('test/**/*.test.ts', { cwd: path.join(__dirname, '..') });
  
  log(`📁 ${testFiles.length} fichiers de test trouvés\n`, 'yellow');
  
  let migratedCount = 0;
  let skippedCount = 0;
  
  testFiles.forEach((file) => {
    const fullPath = path.join(__dirname, '..', file);
    const relativePath = path.relative(process.cwd(), fullPath);
    
    if (migrateFile(fullPath)) {
      log(`✅ ${relativePath}`, 'green');
      migratedCount++;
    } else {
      skippedCount++;
    }
  });
  
  log(`\n📊 Résumé de la migration:`, 'blue');
  log(`   ✅ Fichiers migrés: ${migratedCount}`, 'green');
  log(`   ⏭️  Fichiers ignorés: ${skippedCount}`, 'yellow');
  log(`   📁 Total: ${testFiles.length}\n`, 'blue');
  
  if (migratedCount > 0) {
    log('✨ Migration terminée avec succès!', 'green');
    log('\n💡 Prochaines étapes:', 'yellow');
    log('   1. Installer les dépendances: npm install', 'yellow');
    log('   2. Exécuter les tests: npm test', 'yellow');
    log('   3. Vérifier les résultats et corriger les erreurs éventuelles\n', 'yellow');
  } else {
    log('ℹ️  Aucun fichier n\'a nécessité de migration', 'blue');
  }
}

// Exécuter le script
main();
