#!/usr/bin/env node

import { readFileSync, writeFileSync, readdirSync, statSync } from 'fs';
import { join, extname } from 'path';

/**
 * Script d'extraction des textes hardcodés pour l'internationalisation
 * Usage: node scripts/extract-translations.js
 */

const FRENCH_TEXT_REGEX = /["'`]([A-ZÀÂÄÉÈÊËÏÎÔÖÙÛÜŸÇ][a-zàâäéèêëïîôöùûüÿç\s,.:!?-]+)["'`]/g;
const SRC_DIR = 'src';
const EXTENSIONS = ['.svelte', '.ts', '.js'];

function extractFromFile(filePath) {
  try {
    const content = readFileSync(filePath, 'utf-8');
    const matches = [];
    let match;
    
    while ((match = FRENCH_TEXT_REGEX.exec(content)) !== null) {
      const text = match[1];
      // Filtrer les faux positifs (URLs, codes, etc.)
      if (text.length > 3 && !text.includes('http') && !text.includes('www')) {
        matches.push({
          text,
          file: filePath,
          line: content.substring(0, match.index).split('\n').length
        });
      }
    }
    
    return matches;
  } catch (error) {
    console.error(`Erreur lecture ${filePath}:`, error.message);
    return [];
  }
}

function scanDirectory(dir) {
  const results = [];
  
  try {
    const items = readdirSync(dir);
    
    for (const item of items) {
      const fullPath = join(dir, item);
      const stat = statSync(fullPath);
      
      if (stat.isDirectory() && !item.startsWith('.') && item !== 'node_modules') {
        results.push(...scanDirectory(fullPath));
      } else if (stat.isFile() && EXTENSIONS.includes(extname(item))) {
        results.push(...extractFromFile(fullPath));
      }
    }
  } catch (error) {
    console.error(`Erreur scan ${dir}:`, error.message);
  }
  
  return results;
}

function generateTranslationKey(text) {
  return text
    .toLowerCase()
    .replace(/[àâäéèêëïîôöùûüÿç]/g, char => {
      const map = {
        'à': 'a', 'â': 'a', 'ä': 'a',
        'é': 'e', 'è': 'e', 'ê': 'e', 'ë': 'e',
        'ï': 'i', 'î': 'i',
        'ô': 'o', 'ö': 'o',
        'ù': 'u', 'û': 'u', 'ü': 'u',
        'ÿ': 'y', 'ç': 'c'
      };
      return map[char] || char;
    })
    .replace(/[^a-z0-9]/g, '_')
    .replace(/_+/g, '_')
    .replace(/^_|_$/g, '');
}

function main() {
  console.log('🔍 Extraction des textes français...');
  
  const matches = scanDirectory(SRC_DIR);
  
  if (matches.length === 0) {
    console.log('✅ Aucun texte hardcodé trouvé !');
    return;
  }
  
  console.log(`📝 ${matches.length} textes trouvés :`);
  
  const translations = {};
  const report = [];
  
  matches.forEach(match => {
    const key = generateTranslationKey(match.text);
    translations[key] = match.text;
    
    report.push({
      file: match.file,
      line: match.line,
      text: match.text,
      key: key
    });
    
    console.log(`  ${match.file}:${match.line} - "${match.text}" → ${key}`);
  });
  
  // Sauvegarder les traductions extraites
  const outputPath = 'src/lib/i18n/extracted-translations.json';
  writeFileSync(outputPath, JSON.stringify(translations, null, 2));
  
  // Sauvegarder le rapport
  const reportPath = 'src/lib/i18n/extraction-report.json';
  writeFileSync(reportPath, JSON.stringify(report, null, 2));
  
  console.log(`\n📄 Traductions sauvées dans ${outputPath}`);
  console.log(`📊 Rapport sauvé dans ${reportPath}`);
  console.log('\n🚀 Prochaines étapes :');
  console.log('1. Réviser les traductions extraites');
  console.log('2. Organiser les clés par domaine');
  console.log('3. Remplacer les textes hardcodés par $_("key")');
}

main();