#!/usr/bin/env node

/**
 * Script simplifié pour supprimer une clé de traduction
 * Usage: npm run i18n:remove domains.section.key
 */

import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// Chemins vers les fichiers de traduction
const FR_FILE = path.join(__dirname, '..', 'fr.ts');
const EN_FILE = path.join(__dirname, '..', 'en.ts');

interface Args {
  key: string;
}

function parseArgs(): Args {
  const args = process.argv.slice(2);
  
  if (args.length !== 1) {
    console.error('❌ Usage: npm run i18n:remove <key>');
    console.error('   Exemple: npm run i18n:remove domains.test.title');
    process.exit(1);
  }

  return {
    key: args[0]
  };
}

function removeKeyFromFile(filePath: string, key: string): boolean {
  let content = fs.readFileSync(filePath, 'utf8');
  
  // Chercher la clé existante (avec virgule optionnelle)
  const keyPattern = new RegExp(`\\s*"${key.replace(/\./g, '\\.')}":\\s*"[^"]*",?\\n?`, 'g');
  const originalContent = content;
  
  // Supprimer la clé
  content = content.replace(keyPattern, '');
  
  if (content === originalContent) {
    return false; // Clé non trouvée
  }

  // Écrire le fichier
  fs.writeFileSync(filePath, content, 'utf8');
  return true;
}

function main(): void {
  try {
    const { key } = parseArgs();

    console.log('🗑️ Suppression d\'une clé de traduction...');
    console.log(`📝 Clé: ${key}`);

    // Vérifier que les fichiers existent
    if (!fs.existsSync(FR_FILE)) {
      throw new Error(`Fichier français non trouvé: ${FR_FILE}`);
    }
    if (!fs.existsSync(EN_FILE)) {
      throw new Error(`Fichier anglais non trouvé: ${EN_FILE}`);
    }

    // Supprimer la clé des deux fichiers
    const removedFromFr = removeKeyFromFile(FR_FILE, key);
    const removedFromEn = removeKeyFromFile(EN_FILE, key);

    if (!removedFromFr && !removedFromEn) {
      throw new Error(`Clé "${key}" non trouvée dans aucun fichier`);
    }

    if (!removedFromFr) {
      console.warn(`⚠️ Clé non trouvée dans le fichier français`);
    }
    if (!removedFromEn) {
      console.warn(`⚠️ Clé non trouvée dans le fichier anglais`);
    }

    console.log('✅ Clé supprimée avec succès!');

  } catch (error: any) {
    console.error(`❌ Erreur: ${error.message}`);
    process.exit(1);
  }
}

main();