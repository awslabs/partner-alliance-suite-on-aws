#!/usr/bin/env node

/**
 * Script simplifié pour vérifier la couverture des traductions
 * Usage: npm run i18n:coverage
 */

import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// Chemins vers les fichiers de traduction
const FR_FILE = path.join(__dirname, '..', 'fr.ts');
const EN_FILE = path.join(__dirname, '..', 'en.ts');

function extractKeysFromFile(filePath: string): Set<string> {
  const content = fs.readFileSync(filePath, 'utf8');
  const keys = new Set<string>();
  
  // Regex pour extraire les clés
  const keyPattern = /"([^"]+)":\s*"[^"]*"/g;
  let match;
  
  while ((match = keyPattern.exec(content)) !== null) {
    keys.add(match[1]);
  }
  
  return keys;
}

function main(): void {
  try {
    console.log('📊 Rapport de couverture des traductions\n');

    // Vérifier que les fichiers existent
    if (!fs.existsSync(FR_FILE)) {
      throw new Error(`Fichier français non trouvé: ${FR_FILE}`);
    }
    if (!fs.existsSync(EN_FILE)) {
      throw new Error(`Fichier anglais non trouvé: ${EN_FILE}`);
    }

    // Extraire les clés de chaque fichier
    const frKeys = extractKeysFromFile(FR_FILE);
    const enKeys = extractKeysFromFile(EN_FILE);

    // Calculer les statistiques
    const totalFrKeys = frKeys.size;
    const totalEnKeys = enKeys.size;
    const commonKeys = new Set([...frKeys].filter(key => enKeys.has(key)));
    const onlyFrKeys = new Set([...frKeys].filter(key => !enKeys.has(key)));
    const onlyEnKeys = new Set([...enKeys].filter(key => !frKeys.has(key)));

    // Afficher le rapport
    console.log('📈 Statistiques générales:');
    console.log(`   🇫🇷 Clés françaises: ${totalFrKeys}`);
    console.log(`   🇬🇧 Clés anglaises: ${totalEnKeys}`);
    console.log(`   ✅ Clés communes: ${commonKeys.size}`);
    console.log(`   ❌ Clés manquantes: ${onlyFrKeys.size + onlyEnKeys.size}`);

    if (onlyFrKeys.size === 0 && onlyEnKeys.size === 0) {
      console.log('\n🎉 Parfait! Toutes les clés sont présentes dans les deux langues.');
    } else {
      console.log('\n⚠️ Clés manquantes détectées:');
      
      if (onlyFrKeys.size > 0) {
        console.log(`\n🇫🇷 Clés présentes uniquement en français (${onlyFrKeys.size}):`);
        [...onlyFrKeys].sort().forEach(key => {
          console.log(`   • ${key}`);
        });
      }
      
      if (onlyEnKeys.size > 0) {
        console.log(`\n🇬🇧 Clés présentes uniquement en anglais (${onlyEnKeys.size}):`);
        [...onlyEnKeys].sort().forEach(key => {
          console.log(`   • ${key}`);
        });
      }
    }

    // Calculer le pourcentage de couverture
    const maxKeys = Math.max(totalFrKeys, totalEnKeys);
    const coverage = maxKeys > 0 ? (commonKeys.size / maxKeys) * 100 : 100;
    
    console.log(`\n📊 Taux de couverture: ${coverage.toFixed(1)}%`);
    
    if (coverage < 100) {
      console.log('\n💡 Pour corriger les clés manquantes:');
      console.log('   • Utilisez npm run i18n:add pour ajouter de nouvelles clés');
      console.log('   • Utilisez npm run i18n:remove pour supprimer les clés obsolètes');
    }

  } catch (error: any) {
    console.error(`❌ Erreur: ${error.message}`);
    process.exit(1);
  }
}

main();