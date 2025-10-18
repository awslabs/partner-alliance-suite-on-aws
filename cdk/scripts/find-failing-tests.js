#!/usr/bin/env node

/**
 * Script pour identifier les tests avec expect(true).toBe(false)
 * Usage: node scripts/find-failing-tests.js [fichier-test.ts]
 */

const fs = require('fs');
const path = require('path');

const testFile = process.argv[2];

if (!testFile) {
  console.error('❌ Usage: node scripts/find-failing-tests.js [fichier-test.ts]');
  process.exit(1);
}

const filePath = path.join(__dirname, '..', testFile);

if (!fs.existsSync(filePath)) {
  console.error(`❌ Fichier non trouvé: ${filePath}`);
  process.exit(1);
}

const content = fs.readFileSync(filePath, 'utf-8');
const lines = content.split('\n');

console.log(`\n📋 Analyse de: ${testFile}\n`);

let inTest = false;
let testName = '';
let testStartLine = 0;
let failingTests = [];

lines.forEach((line, index) => {
  const lineNum = index + 1;
  
  // Détecter le début d'un test
  if (line.match(/^\s*it\(['"`](.+)['"`]/)) {
    inTest = true;
    testName = line.match(/it\(['"`](.+)['"`]/)[1];
    testStartLine = lineNum;
  }
  
  // Détecter expect(true).toBe(false)
  if (inTest && line.includes('expect(true).toBe(false)')) {
    failingTests.push({
      name: testName,
      line: lineNum,
      startLine: testStartLine
    });
  }
  
  // Détecter la fin d'un test
  if (inTest && line.match(/^\s*}\);/)) {
    inTest = false;
  }
});

if (failingTests.length === 0) {
  console.log('✅ Aucun test avec expect(true).toBe(false) trouvé !');
  process.exit(0);
}

console.log(`🔍 Trouvé ${failingTests.length} test(s) à implémenter:\n`);

failingTests.forEach((test, index) => {
  console.log(`${index + 1}. "${test.name}"`);
  console.log(`   📍 Ligne ${test.line} (test commence ligne ${test.startLine})`);
  console.log('');
});

console.log(`\n💡 Commande pour traiter les 5 premiers tests:`);
console.log(`   Lignes ${failingTests[0].startLine} à ${failingTests[Math.min(4, failingTests.length - 1)].line + 10}\n`);
