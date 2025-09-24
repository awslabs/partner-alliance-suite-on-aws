#!/usr/bin/env node

const fs = require('fs');
const path = require('path');

// Mode dry-run par défaut pour la sécurité
const DRY_RUN = process.argv.includes('--dry-run') || !process.argv.includes('--execute');

// Fonction pour trouver tous les fichiers TypeScript qui utilisent $_ sans import
function findFilesWithMissing$_() {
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
          
          // Vérifier si le fichier utilise $_ mais n'importe pas _
          const uses$_ = content.includes('$_("');
          const hasUnderscoreImport = content.includes('import { _, ') || 
                                    content.includes('import { _ }') ||
                                    content.includes('import {_, ') ||
                                    content.includes('import {_}');
          
          if (uses$_ && !hasUnderscoreImport) {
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
  const backupPath = filePath + '.backup-' + Date.now();
  fs.copyFileSync(filePath, backupPath);
  return backupPath;
}

function fixFile(filePath) {
  try {
    const originalContent = fs.readFileSync(filePath, 'utf8');
    let content = originalContent;
    let changes = [];
    
    // Vérifier si le fichier utilise $_ mais n'importe pas _
    const uses$_ = content.includes('$_("');
    const hasUnderscoreImport = content.includes('import { _, ') || 
                              content.includes('import { _ }') ||
                              content.includes('import {_, ') ||
                              content.includes('import {_}');
    
    if (!uses$_) {
      console.log(`⏭️  Skipped: ${filePath} - No $_ usage found`);
      return;
    }
    
    if (hasUnderscoreImport) {
      console.log(`⏭️  Skipped: ${filePath} - Already has _ import`);
      return;
    }

    // Dans les fichiers TypeScript, on ne peut pas utiliser $_ directement
    // Il faut utiliser get(_) à la place
    // D'abord, ajouter les imports nécessaires
    
    // Chercher l'import existant de i18n
    const i18nImportPatterns = [
      { pattern: /import\s*{\s*t\s*}\s*from\s*['"`]\$lib\/i18n['"`]/g, replacement: "import { _, t } from '$lib/i18n';" },
      { pattern: /import\s*{\s*t,\s*([^}]+)\s*}\s*from\s*['"`]\$lib\/i18n['"`]/g, replacement: "import { _, t, $1 } from '$lib/i18n';" },
      { pattern: /import\s*{\s*([^}]+),\s*t\s*}\s*from\s*['"`]\$lib\/i18n['"`]/g, replacement: "import { _, $1, t } from '$lib/i18n';" }
    ];

    let foundExistingImport = false;
    
    for (const { pattern, replacement } of i18nImportPatterns) {
      if (pattern.test(content)) {
        content = content.replace(pattern, replacement);
        changes.push(`Modified existing i18n import to include _`);
        foundExistingImport = true;
        break;
      }
    }

    // Si aucun import i18n existant, ajouter un nouvel import
    if (!foundExistingImport) {
      // Trouver la position après les imports existants
      const lines = content.split('\n');
      let insertIndex = 0;
      
      // Trouver la dernière ligne d'import
      for (let i = 0; i < lines.length; i++) {
        if (lines[i].trim().startsWith('import ')) {
          insertIndex = i + 1;
        } else if (lines[i].trim() === '' && insertIndex > 0) {
          // Ligne vide après les imports
          break;
        } else if (insertIndex > 0 && !lines[i].trim().startsWith('import ') && lines[i].trim() !== '') {
          // Première ligne non-import après les imports
          break;
        }
      }
      
      // Ajouter les imports nécessaires
      const importsToAdd = [
        "import { _ } from '$lib/i18n';",
        "import { get } from 'svelte/store';"
      ];
      
      lines.splice(insertIndex, 0, ...importsToAdd);
      content = lines.join('\n');
      changes.push(`Added new i18n and svelte/store imports`);
    } else {
      // Ajouter l'import get si pas déjà présent
      if (!content.includes("import { get }") && !content.includes("import {get}")) {
        const lines = content.split('\n');
        let insertIndex = 0;
        
        for (let i = 0; i < lines.length; i++) {
          if (lines[i].trim().startsWith('import ')) {
            insertIndex = i + 1;
          }
        }
        
        lines.splice(insertIndex, 0, "import { get } from 'svelte/store';");
        content = lines.join('\n');
        changes.push(`Added svelte/store import`);
      }
    }
    
    // Remplacer toutes les occurrences de $_ par get(_)
    const $_occurrences = (content.match(/\$_\(/g) || []).length;
    content = content.replace(/\$_\(/g, 'get(_)(');
    changes.push(`Replaced ${$_occurrences} occurrences of $_ with get(_)`);

    // Vérifier que les changements sont valides
    if (content === originalContent) {
      console.log(`⏭️  Skipped: ${filePath} - No changes made`);
      return;
    }

    if (DRY_RUN) {
      console.log(`🔍 DRY RUN: ${filePath}`);
      console.log(`   Changes: ${changes.join(', ')}`);
      console.log(`   $_ occurrences: ${$_occurrences}`);
    } else {
      // Créer une sauvegarde
      const backupPath = createBackup(filePath);
      
      // Appliquer les changements
      fs.writeFileSync(filePath, content, 'utf8');
      console.log(`✅ Fixed: ${filePath}`);
      console.log(`   Changes: ${changes.join(', ')}`);
      console.log(`   Backup: ${backupPath}`);
    }
    
  } catch (error) {
    console.error(`❌ Error fixing ${filePath}:`, error.message);
  }
}

console.log('🔧 TypeScript i18n Import Fixer');
console.log(`Mode: ${DRY_RUN ? 'DRY RUN (preview only)' : 'EXECUTE (will modify files)'}`);

if (DRY_RUN) {
  console.log('\n⚠️  Running in DRY RUN mode. No files will be modified.');
  console.log('   Use --execute to actually apply changes.');
  console.log('   Use --dry-run to explicitly run in preview mode.\n');
}

console.log('🔍 Scanning for TypeScript files with missing $_ imports...');
const filesToFix = findFilesWithMissing$_();

console.log(`📁 Found ${filesToFix.length} files to fix:`);
filesToFix.forEach(file => console.log(`   - ${file}`));
console.log('');

filesToFix.forEach(fixFile);

console.log('\n✨ Done!');
if (!DRY_RUN) {
  console.log('💡 Backup files created with .backup-[timestamp] extension');
  console.log('💡 You can restore with: mv file.backup-[timestamp] file');
}