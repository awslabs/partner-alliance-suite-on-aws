#!/usr/bin/env node

/**
 * Script pour nettoyer les anciens rapports Jest du repertoire reports
 */

const fs = require('fs');
const path = require('path');

const REPORTS_DIR = path.join(__dirname, '..', 'reports');

// Fichiers a conserver (Vitest)
const KEEP_FILES = [
  '.gitignore',
  'latest-test-report.html',
  'test-results.json'
];

// Patterns de fichiers a supprimer (Jest)
const DELETE_PATTERNS = [
  /^test-report-\d{4}-\d{2}-\d{2}T\d{2}-\d{2}-\d{2}\.html$/,  // test-report-2025-10-03T11-31-28.html
  /^test-report-en-\d{4}-\d{2}-\d{2}T\d{2}-\d{2}-\d{2}\.html$/,  // test-report-en-2025-10-03T15-52-08.html
  /^latest-test-report-en\.html$/,  // latest-test-report-en.html
  /^jest-output-debug\.txt$/,  // jest-output-debug.txt
  /^RAPPORT_GENERATION_AMELIORE\.md$/,  // RAPPORT_GENERATION_AMELIORE.md
  /^README\.md$/  // README.md (ancien)
];

console.log('\nNettoyage des anciens rapports Jest...\n');

let deletedCount = 0;
let keptCount = 0;

// Lire tous les fichiers du repertoire
const files = fs.readdirSync(REPORTS_DIR);

files.forEach(file => {
  const filePath = path.join(REPORTS_DIR, file);
  
  // Verifier si c'est un fichier (pas un dossier)
  if (!fs.statSync(filePath).isFile()) {
    return;
  }
  
  // Garder les fichiers Vitest
  if (KEEP_FILES.includes(file)) {
    console.log(`Conserve: ${file}`);
    keptCount++;
    return;
  }
  
  // Supprimer si correspond a un pattern Jest
  const shouldDelete = DELETE_PATTERNS.some(pattern => pattern.test(file));
  
  if (shouldDelete) {
    try {
      fs.unlinkSync(filePath);
      console.log(`Supprime: ${file}`);
      deletedCount++;
    } catch (error) {
      console.error(`Erreur suppression ${file}:`, error.message);
    }
  } else {
    console.log(`Conserve: ${file}`);
    keptCount++;
  }
});

console.log(`\nNettoyage termine!`);
console.log(`  Fichiers supprimes: ${deletedCount}`);
console.log(`  Fichiers conserves: ${keptCount}\n`);
