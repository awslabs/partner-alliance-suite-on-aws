#!/usr/bin/env tsx

/**
 * Script pour recalculer les statistiques de traduction
 */

import { readFileSync, writeFileSync } from 'fs';
import { join } from 'path';

function getAllKeys(obj: any, prefix: string = ''): Set<string> {
  const keys = new Set<string>();
  
  for (const [key, value] of Object.entries(obj)) {
    if (key.startsWith('_') || key === 'meta') continue;
    
    const fullKey = prefix ? `${prefix}.${key}` : key;
    
    if (typeof value === 'object' && value !== null && !Array.isArray(value)) {
      const nestedKeys = getAllKeys(value, fullKey);
      nestedKeys.forEach(k => keys.add(k));
    } else if (typeof value === 'string') {
      keys.add(fullKey);
    }
  }
  
  return keys;
}

function getNestedValue(obj: any, path: string): any {
  const keys = path.split('.');
  let current = obj;
  
  for (const key of keys) {
    if (current && typeof current === 'object' && key in current) {
      current = current[key];
    } else {
      return undefined;
    }
  }
  
  return current;
}

async function recalculateStats(): Promise<void> {
  console.log('🔄 RECALCUL DES STATISTIQUES DE TRADUCTION');
  console.log('=' .repeat(50));
  
  const frPath = join('src/lib/i18n/locales', 'fr.json');
  const enPath = join('src/lib/i18n/locales', 'en.json');
  
  try {
    const frTranslations = JSON.parse(readFileSync(frPath, 'utf-8'));
    const enTranslations = JSON.parse(readFileSync(enPath, 'utf-8'));
    
    const frKeys = getAllKeys(frTranslations);
    const enKeys = getAllKeys(enTranslations);
    
    console.log('📊 ANALYSE DÉTAILLÉE:');
    console.log(`   🇫🇷 Clés françaises: ${frKeys.size}`);
    console.log(`   🇬🇧 Clés anglaises: ${enKeys.size}`);
    
    // Analyser chaque clé française
    let enComplete = 0;
    let enToTranslate = 0;
    let enMissing = 0;
    
    const toTranslateKeys: string[] = [];
    const missingKeys: string[] = [];
    
    for (const key of frKeys) {
      const enValue = getNestedValue(enTranslations, key);
      
      if (!enValue) {
        enMissing++;
        missingKeys.push(key);
      } else if (typeof enValue === 'string' && enValue.startsWith('[FR]')) {
        enToTranslate++;
        toTranslateKeys.push(key);
      } else {
        enComplete++;
      }
    }
    
    console.log('\n📈 STATISTIQUES RECALCULÉES:');
    console.log(`   ✅ Complètes: ${enComplete}`);
    console.log(`   🔄 À traduire ([FR]): ${enToTranslate}`);
    console.log(`   ❌ Manquantes: ${enMissing}`);
    
    const completeness = Math.round((enComplete / frKeys.size) * 100);
    console.log(`   📊 Complétude: ${completeness}%`);
    
    if (toTranslateKeys.length > 0) {
      console.log('\n🔄 CLÉS MARQUÉES [FR]:');
      toTranslateKeys.slice(0, 10).forEach((key, index) => {
        const value = getNestedValue(enTranslations, key);
        console.log(`   ${index + 1}. ${key}: ${value}`);
      });
      if (toTranslateKeys.length > 10) {
        console.log(`   ... et ${toTranslateKeys.length - 10} autres`);
      }
    }
    
    if (missingKeys.length > 0) {
      console.log('\n❌ CLÉS MANQUANTES:');
      missingKeys.slice(0, 10).forEach((key, index) => {
        console.log(`   ${index + 1}. ${key}`);
      });
      if (missingKeys.length > 10) {
        console.log(`   ... et ${missingKeys.length - 10} autres`);
      }
    }
    
    // Vérifier les clés anglaises qui n'existent pas en français
    const extraEnKeys: string[] = [];
    for (const key of enKeys) {
      if (!frKeys.has(key)) {
        extraEnKeys.push(key);
      }
    }
    
    if (extraEnKeys.length > 0) {
      console.log('\n➕ CLÉS ANGLAISES SUPPLÉMENTAIRES:');
      extraEnKeys.slice(0, 10).forEach((key, index) => {
        console.log(`   ${index + 1}. ${key}`);
      });
      if (extraEnKeys.length > 10) {
        console.log(`   ... et ${extraEnKeys.length - 10} autres`);
      }
    }
    
    console.log('\n🎯 RÉSUMÉ FINAL:');
    if (enToTranslate === 0 && enMissing === 0) {
      console.log('🎉 TOUTES LES TRADUCTIONS SONT COMPLÈTES !');
      console.log(`✅ ${enComplete} clés traduites sur ${frKeys.size} clés françaises`);
      console.log(`📊 Taux de complétude: ${completeness}%`);
    } else {
      console.log(`⚠️ Travail restant:`);
      if (enToTranslate > 0) {
        console.log(`   - ${enToTranslate} clés à réviser (marquées [FR])`);
      }
      if (enMissing > 0) {
        console.log(`   - ${enMissing} clés à ajouter`);
      }
    }
    
    console.log('\n🔄 RECALCUL TERMINÉ');
    
  } catch (error) {
    console.error('❌ Erreur lors du recalcul:', error);
  }
}

recalculateStats().catch(console.error);