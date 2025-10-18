#!/usr/bin/env node

/**
 * Script pour extraire un batch de tests à corriger depuis le rapport HTML
 * Usage: node scripts/extract-test-batch.js [nombre] [fichier-optionnel]
 * 
 * Exemples:
 *   node scripts/extract-test-batch.js 5
 *   node scripts/extract-test-batch.js 10 bedrock
 */

const fs = require('fs');
const path = require('path');

const batchSize = parseInt(process.argv[2]) || 5;
const fileFilter = process.argv[3] || '';

const htmlPath = path.join(__dirname, '..', 'reports', 'test-failures.html');

if (!fs.existsSync(htmlPath)) {
  console.error('❌ Fichier test-failures.html non trouvé');
  console.error('💡 Exécutez d\'abord: npm test');
  process.exit(1);
}

const html = fs.readFileSync(htmlPath, 'utf-8');

// Extraire les échecs du HTML de manière plus robuste
const failures = [];

// Trouver tous les blocs failure-item
const itemRegex = /<div class="failure-item"[^>]*>([\s\S]*?)<\/div>\s*(?=<div class="failure-item"|<\/div>\s*<script|$)/g;
let itemMatch;

while ((itemMatch = itemRegex.exec(html)) !== null) {
  const itemContent = itemMatch[1];
  
  // Extraire les informations
  const titleMatch = itemContent.match(/<div class="failure-title">(\d+)\.\s*(.+?)<\/div>/);
  const fileMatch = itemContent.match(/<div class="failure-file">(.+?)<\/div>/);
  const errorMatch = itemContent.match(/<div class="failure-error">([\s\S]+?)<\/div>/);
  
  if (!titleMatch || !fileMatch) continue;
  
  const number = parseInt(titleMatch[1]);
  const title = titleMatch[2].trim();
  const file = fileMatch[1].trim();
  const error = errorMatch ? errorMatch[1].trim() : '';
  
  // Filtrer par fichier si spécifié
  if (fileFilter && !file.toLowerCase().includes(fileFilter.toLowerCase())) {
    continue;
  }
  
  // Extraire le numéro de ligne de l'erreur (gérer les chemins Windows)
  const lineMatch = error.match(/\.test\.ts:(\d+):/);
  const line = lineMatch ? parseInt(lineMatch[1]) : null;
  
  failures.push({
    number,
    title,
    file,
    line,
    error
  });
}

if (failures.length === 0) {
  console.log('✅ Aucun test en échec trouvé !');
  if (fileFilter) {
    console.log(`   (avec filtre: "${fileFilter}")`);
  }
  process.exit(0);
}

// Prendre les N premiers
const batch = failures.slice(0, batchSize);

console.log('\n' + '='.repeat(80));
console.log(`📦 BATCH DE ${batch.length} TESTS À CORRIGER`);
if (fileFilter) {
  console.log(`🔍 Filtre: "${fileFilter}"`);
}
console.log('='.repeat(80) + '\n');

// Grouper par fichier
const byFile = {};
batch.forEach(test => {
  if (!byFile[test.file]) {
    byFile[test.file] = [];
  }
  byFile[test.file].push(test);
});

// Afficher par fichier
Object.entries(byFile).forEach(([file, tests]) => {
  console.log(`\n📄 Fichier: test/domains/narratives/services/${file}`);
  console.log(`   ${tests.length} test(s) à corriger\n`);
  
  tests.forEach(test => {
    console.log(`   ${test.number}. ${test.title}`);
    if (test.line) {
      console.log(`      📍 Ligne ${test.line}`);
    }
  });
});

console.log('\n' + '='.repeat(80));
console.log('📋 PROMPT POUR KIRO');
console.log('='.repeat(80) + '\n');

// Générer le prompt optimisé
const firstFile = Object.keys(byFile)[0];
const testsInFile = byFile[firstFile];
const lines = testsInFile.map(t => t.line).filter(l => l);
const minLine = Math.min(...lines);
const maxLine = Math.max(...lines);

console.log(`Copie-colle ceci pour Kiro:\n`);
console.log('---\n');
console.log(`Peux-tu corriger ces ${testsInFile.length} tests en échec ?\n`);
console.log(`Fichier: cdk/test/domains/narratives/services/${firstFile}`);
console.log(`Tests concernés (lignes ${minLine}-${maxLine}):\n`);

testsInFile.forEach(test => {
  console.log(`- "${test.title}" (ligne ${test.line || '?'})`);
});

console.log(`\nActions:`);
console.log(`1. Lis les tests concernés dans le fichier`);
console.log(`2. Lis UNIQUEMENT les méthodes testées dans le service source`);
console.log(`3. Remplace expect(true).toBe(false) par des assertions réelles`);
console.log(`4. Vérifie que les tests passent\n`);
console.log('---\n');

console.log(`\n💡 Commande de validation après correction:`);
console.log(`   cd cdk`);
console.log(`   npx vitest run test/domains/narratives/services/${firstFile}\n`);

console.log(`📊 Progression: ${batch.length}/${failures.length} tests (${Math.round(batch.length/failures.length*100)}%)\n`);
