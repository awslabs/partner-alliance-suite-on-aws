#!/usr/bin/env node

const fs = require('fs');
const path = require('path');

// Mode dry-run par défaut pour la sécurité
const DRY_RUN = process.argv.includes('--dry-run') || !process.argv.includes('--execute');

// Mapping des clés de traduction vers des chaînes temporaires
const translationMap = {
  "domains.common.general.timeoutDeChargementDeLocal": "Timeout de chargement de locale",
  "domains.common.general.timeoutDePrChargement": "Timeout de préchargement",
  "domains.common.general.timeoutDeValidation": "Timeout de validation",
  "domains.common.general.tauxDeFallbackLevVRifier_": "Taux de fallback élevé - vérifier",
  "domains.common.general.tempsDeChangementDeLangue_": "Temps de changement de langue élevé",
  "domains.common.form.optimiserLeTempsDeChangeme": "Optimiser le temps de changement",
  "domains.common.form.optimiserLeChargementDesTr": "Optimiser le chargement des traductions",
  "domains.common.form.optimiserLesComposantsAvec_": "Optimiser les composants avec traductions",
  "domains.common.form.amLiorerLaStratGieDeCach": "Améliorer la stratégie de cache",
  "domains.common.form.investiguerEtCorrigerLesEr": "Investiguer et corriger les erreurs",
  "domains.common.form.changementDeLangue": "Changement de langue",
  "domains.common.form.chargementDesTraductions": "Chargement des traductions",
  "domains.common.form.renduDesComposants": "Rendu des composants",
  "domains.common.form.considRerLePrChargementDe": "Considérer le préchargement",
  "domains.common.form.rDuireLaTailleDuCacheOu_": "Réduire la taille du cache",
  "domains.common.form.considRerLaCompressionDes_": "Considérer la compression",
  "domains.common.form.rViserLaStratGieDeCharge": "Réviser la stratégie de charge"
};

// Fonction pour trouver tous les fichiers TypeScript qui utilisent get(_)
function findFilesWithGet$_() {
  const files = [];
  
  function scanDirectory(dir) {
    const entries = fs.readdirSync(dir, { withFileTypes: true });
    
    for (const entry of entries) {
      const fullPath = path.join(dir, entry.name);
      
      if (entry.isDirectory() && !entry.name.startsWith('.') && entry.name !== 'node_modules') {
        scanDirectory(fullPath);
      } else if (entry.isFile() && (entry.name.endsWith('.ts') || entry.name.endsWith('.tsx'))) {
        try {
          const content = fs.readFileSync(fullPath, 'utf8');
          
          // Vérifier si le fichier utilise get(_)(
          if (content.includes('get(_)(')) {
            files.push(fullPath);
          }
        } catch (error) {
          console.error(`Erreur lecture ${fullPath}:`, error.message);
        }
      }
    }
  }
  
  scanDirectory('frontend/src');
  return files;
}

function createBackup(filePath) {
  const backupPath = filePath + '.backup-get-' + Date.now();
  fs.copyFileSync(filePath, backupPath);
  return backupPath;
}

function fixFile(filePath) {
  try {
    const originalContent = fs.readFileSync(filePath, 'utf8');
    let content = originalContent;
    let changes = [];
    
    // Remplacer toutes les occurrences de get(_)("key") par des chaînes
    let replacements = 0;
    
    for (const [key, translation] of Object.entries(translationMap)) {
      const pattern = new RegExp(`get\\(_\\)\\("${key.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}"\\)`, 'g');
      const matches = content.match(pattern);
      if (matches) {
        content = content.replace(pattern, `"${translation}"`);
        replacements += matches.length;
        changes.push(`Replaced ${matches.length} occurrences of get(_)("${key}")`);
      }
    }
    
    // Remplacer les get(_)( restants par des chaînes génériques
    const remainingPattern = /get\(_\)\("([^"]+)"\)/g;
    const remainingMatches = content.match(remainingPattern);
    if (remainingMatches) {
      content = content.replace(remainingPattern, (match, key) => {
        replacements++;
        return `"Translation: ${key}"`;
      });
      changes.push(`Replaced ${remainingMatches.length} remaining get(_)() calls with generic strings`);
    }

    // Vérifier que les changements sont valides
    if (content === originalContent) {
      console.log(`⏭️  Skipped: ${filePath} - No changes made`);
      return;
    }

    if (DRY_RUN) {
      console.log(`🔍 DRY RUN: ${filePath}`);
      console.log(`   Changes: ${changes.join(', ')}`);
      console.log(`   Total replacements: ${replacements}`);
    } else {
      // Créer une sauvegarde
      const backupPath = createBackup(filePath);
      
      // Appliquer les changements
      fs.writeFileSync(filePath, content, 'utf8');
      console.log(`✅ Fixed: ${filePath}`);
      console.log(`   Changes: ${changes.join(', ')}`);
      console.log(`   Total replacements: ${replacements}`);
      console.log(`   Backup: ${backupPath}`);
    }
    
  } catch (error) {
    console.error(`❌ Error fixing ${filePath}:`, error.message);
  }
}

console.log('🔧 get(_) Replacement Tool');
console.log(`Mode: ${DRY_RUN ? 'DRY RUN (preview only)' : 'EXECUTE (will modify files)'}`);

if (DRY_RUN) {
  console.log('\n⚠️  Running in DRY RUN mode. No files will be modified.');
  console.log('   Use --execute to actually apply changes.');
  console.log('   Use --dry-run to explicitly run in preview mode.\n');
}

console.log('🔍 Scanning for TypeScript files with get(_)() calls...');
const filesToFix = findFilesWithGet$_();

console.log(`📁 Found ${filesToFix.length} files to fix:`);
filesToFix.forEach(file => console.log(`   - ${file}`));
console.log('');

filesToFix.forEach(fixFile);

console.log('\n✨ Done!');
if (!DRY_RUN) {
  console.log('💡 Backup files created with .backup-get-[timestamp] extension');
  console.log('💡 You can restore with: mv file.backup-get-[timestamp] file');
}