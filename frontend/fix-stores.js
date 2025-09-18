#!/usr/bin/env node

import fs from 'fs';
import path from 'path';
import { glob } from 'glob';

// Fonction pour ajouter l'import temporaire dans les stores
function fixStore(filePath) {
  const content = fs.readFileSync(filePath, 'utf8');
  
  // Vérifier si le fichier utilise $t( et n'a pas déjà l'import
  if (content.includes('$t(') && !content.includes('temp-i18n')) {
    console.log(`Correction du store: ${filePath}`);
    
    // Trouver la position après les imports existants
    const lines = content.split('\n');
    let insertIndex = 0;
    
    // Trouver la dernière ligne d'import
    for (let i = 0; i < lines.length; i++) {
      if (lines[i].trim().startsWith('import ') && !lines[i].includes('temp-i18n')) {
        insertIndex = i + 1;
      }
    }
    
    // Insérer l'import temporaire
    lines.splice(insertIndex, 0, "import { $t as t } from '$lib/utils/temp-i18n';");
    
    // Remplacer toutes les occurrences de $t( par t(
    const newContent = lines.join('\n').replace(/\$t\(/g, 't(');
    
    fs.writeFileSync(filePath, newContent);
    return true;
  }
  
  return false;
}

async function main() {
  // Trouver tous les fichiers .ts dans src/lib/stores
  const files = await glob('src/lib/stores/**/*.ts', { cwd: process.cwd() });

  let fixedCount = 0;
  files.forEach(file => {
    const fullPath = path.join(process.cwd(), file);
    if (fixStore(fullPath)) {
      fixedCount++;
    }
  });

  console.log(`✅ ${fixedCount} stores corrigés avec l'import temporaire`);
}

main().catch(console.error);