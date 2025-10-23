#!/usr/bin/env node

/**
 * Script pour mettre à jour toutes les URLs business plan vers les nouvelles routes dédiées
 */

const fs = require('fs');
const path = require('path');
const glob = require('glob');

// Patterns de remplacement
const replacements = [
  // URLs avec paramètres tab
  {
    pattern: /\/dashboard\/business-plan\/([^?]+)\?tab=swot/g,
    replacement: '/dashboard/business-plan/$1/swot'
  },
  {
    pattern: /\/dashboard\/business-plan\/([^?]+)\?tab=matrix/g,
    replacement: '/dashboard/business-plan/$1/matrix'
  },
  {
    pattern: /\/dashboard\/business-plan\/([^?]+)\?tab=roadmap/g,
    replacement: '/dashboard/business-plan/$1/roadmap'
  },
  {
    pattern: /\/dashboard\/business-plan\/([^?]+)\?tab=narrative/g,
    replacement: '/dashboard/business-plan/$1/narratives'
  },
  {
    pattern: /\/dashboard\/business-plan\/([^?]+)\?tab=narratives/g,
    replacement: '/dashboard/business-plan/$1/narratives'
  },
  // URLs dans les tests avec variables
  {
    pattern: /\/dashboard\/business-plan\/\$\{([^}]+)\}\?tab=([^`'"]+)/g,
    replacement: '/dashboard/business-plan/${$1}/$2'
  },
  // URLs avec template literals
  {
    pattern: /`\/dashboard\/business-plan\/\$\{([^}]+)\}\?tab=([^`]+)`/g,
    replacement: '`/dashboard/business-plan/${$1}/$2`'
  }
];

// Fichiers à traiter
const testFiles = glob.sync('frontend/src/**/*.test.{ts,js}');
const serviceFiles = glob.sync('frontend/src/lib/services/**/*.{ts,js}');

const allFiles = [...testFiles, ...serviceFiles];

console.log(`🔄 Mise à jour de ${allFiles.length} fichiers...`);

let totalReplacements = 0;

allFiles.forEach(filePath => {
  try {
    let content = fs.readFileSync(filePath, 'utf8');
    let fileReplacements = 0;
    
    replacements.forEach(({ pattern, replacement }) => {
      const matches = content.match(pattern);
      if (matches) {
        content = content.replace(pattern, replacement);
        fileReplacements += matches.length;
      }
    });
    
    if (fileReplacements > 0) {
      fs.writeFileSync(filePath, content, 'utf8');
      console.log(`✅ ${path.relative('frontend', filePath)}: ${fileReplacements} remplacements`);
      totalReplacements += fileReplacements;
    }
  } catch (error) {
    console.error(`❌ Erreur avec ${filePath}:`, error.message);
  }
});

console.log(`\n🎉 Terminé ! ${totalReplacements} URLs mises à jour au total.`);

// Vérification finale
console.log('\n🔍 Vérification des URLs restantes...');
const remainingUrls = [];

allFiles.forEach(filePath => {
  try {
    const content = fs.readFileSync(filePath, 'utf8');
    const matches = content.match(/\/dashboard\/business-plan\/[^?]+\?tab=/g);
    if (matches) {
      remainingUrls.push({
        file: path.relative('frontend', filePath),
        matches: matches
      });
    }
  } catch (error) {
    // Ignorer les erreurs de lecture
  }
});

if (remainingUrls.length > 0) {
  console.log('\n⚠️  URLs restantes à vérifier manuellement:');
  remainingUrls.forEach(({ file, matches }) => {
    console.log(`  ${file}: ${matches.join(', ')}`);
  });
} else {
  console.log('✅ Aucune URL restante trouvée !');
}