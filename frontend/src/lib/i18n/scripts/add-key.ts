#!/usr/bin/env node

/**
 * Script simplifié pour ajouter une clé de traduction
 * Usage: npm run i18n:add domains.section.key "Français" "English"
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
    console.error('❌ Usage: npm run i18n:add <key> <french> <english>');
    console.error('   Exemple: npm run i18n:add domains.test.title "Titre" "Title"');
    process.exit(1);
  }

  return {
    key: args[0],
    french: args[1],
    english: args[2]
  };
}

function validateKey(key: string): void {
  if (!key.match(/^[a-zA-Z][a-zA-Z0-9]*(\.[a-zA-Z][a-zA-Z0-9]*)*$/)) {
    throw new Error(`Format de clé invalide: ${key}`);
  }
}

function addKeyToFile(filePath: string, key: string, value: string): void {
  let content = fs.readFileSync(filePath, 'utf8');
  
  // Vérifier si la clé existe déjà
  const keyPattern = new RegExp(`"${key.replace(/\./g, '\\.')}":`);
  if (keyPattern.test(content)) {
    throw new Error(`La clé "${key}" existe déjà dans ${path.basename(filePath)}`);
  }

  // Trouver la position d'insertion (avant la dernière accolade fermante)
  const lastBraceIndex = content.lastIndexOf('};');
  if (lastBraceIndex === -1) {
    throw new Error(`Structure invalide dans ${path.basename(filePath)}`);
  }

  // Insérer la nouvelle clé
  const indent = '    ';
  const newLine = `${indent}"${key}": "${value.replace(/"/g, '\\"')}",\n`;
  const newContent = content.slice(0, lastBraceIndex) + newLine + content.slice(lastBraceIndex);

  // Écrire le fichier
  fs.writeFileSync(filePath, newContent, 'utf8');
}

function main(): void {
  try {
    const { key, french, english } = parseArgs();

    console.log('🚀 Ajout d\'une nouvelle clé de traduction...');
    console.log(`📝 Clé: ${key}`);
    console.log(`🇫🇷 Français: ${french}`);
    console.log(`🇬🇧 Anglais: ${english}`);

    // Valider la clé
    validateKey(key);

    // Vérifier que les fichiers existent
    if (!fs.existsSync(FR_FILE)) {
      throw new Error(`Fichier français non trouvé: ${FR_FILE}`);
    }
    if (!fs.existsSync(EN_FILE)) {
      throw new Error(`Fichier anglais non trouvé: ${EN_FILE}`);
    }

    // Ajouter la clé aux deux fichiers
    addKeyToFile(FR_FILE, key, french);
    addKeyToFile(EN_FILE, key, english);

    console.log('✅ Clé ajoutée avec succès dans les deux langues!');
    console.log(`🔧 Pour supprimer: npm run i18n:remove ${key}`);

  } catch (error: any) {
    console.error(`❌ Erreur: ${error.message}`);
    process.exit(1);
  }
}

main();