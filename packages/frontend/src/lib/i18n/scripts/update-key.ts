#!/usr/bin/env node

/**
 * Script simplifié pour modifier une clé de traduction
 * Usage: npm run i18n:update domains.section.key "Nouveau français" "New English"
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
  french: string;
  english: string;
}

function parseArgs(): Args {
  const args = process.argv.slice(2);
  
  if (args.length !== 3) {
    console.error('❌ Usage: npm run i18n:update <key> <french> <english>');
    console.error('   Exemple: npm run i18n:update domains.test.title "Nouveau titre" "New title"');
    process.exit(1);
  }

  return {
    key: args[0],
    french: args[1],
    english: args[2]
  };
}

function updateKeyInFile(filePath: string, key: string, newValue: string): void {
  let content = fs.readFileSync(filePath, 'utf8');
  
  // Chercher la clé existante
  const keyPattern = new RegExp(`("${key.replace(/\./g, '\\.')}":\\s*)"[^"]*"`);
  const match = content.match(keyPattern);
  
  if (!match) {
    throw new Error(`Clé "${key}" non trouvée dans ${path.basename(filePath)}`);
  }

  // Remplacer la valeur
  const newContent = content.replace(keyPattern, `$1"${newValue.replace(/"/g, '\\"')}"`);
  
  // Écrire le fichier
  fs.writeFileSync(filePath, newContent, 'utf8');
}

function main(): void {
  try {
    const { key, french, english } = parseArgs();

    console.log('🔄 Modification d\'une clé de traduction...');
    console.log(`📝 Clé: ${key}`);
    console.log(`🇫🇷 Nouveau français: ${french}`);
    console.log(`🇬🇧 Nouveau anglais: ${english}`);

    // Vérifier que les fichiers existent
    if (!fs.existsSync(FR_FILE)) {
      throw new Error(`Fichier français non trouvé: ${FR_FILE}`);
    }
    if (!fs.existsSync(EN_FILE)) {
      throw new Error(`Fichier anglais non trouvé: ${EN_FILE}`);
    }

    // Modifier la clé dans les deux fichiers
    updateKeyInFile(FR_FILE, key, french);
    updateKeyInFile(EN_FILE, key, english);

    console.log('✅ Clé modifiée avec succès dans les deux langues!');

  } catch (error: any) {
    console.error(`❌ Erreur: ${error.message}`);
    process.exit(1);
  }
}

main();