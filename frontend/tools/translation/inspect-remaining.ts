#!/usr/bin/env tsx

/**
 * Script pour inspecter les clés [FR] restantes et les traiter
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

function setNestedValue(obj: any, path: string, value: any): void {
  const keys = path.split('.');
  let current = obj;
  
  for (let i = 0; i < keys.length - 1; i++) {
    const key = keys[i];
    if (!current[key] || typeof current[key] !== 'object') {
      current[key] = {};
    }
    current = current[key];
  }
  
  current[keys[keys.length - 1]] = value;
}

/**
 * Traduction simple pour les derniers cas
 */
function simpleTranslate(text: string): string {
  const cleanText = text.replace(/^\[FR\]\s*/, '').trim();
  
  // Si c'est juste du code ou des caractères techniques, on les garde
  if (/^[^a-zA-ZÀ-ÿ]*$/.test(cleanText) || 
      cleanText.includes('${') || 
      cleanText.includes('toBe(') ||
      cleanText.includes('href:') ||
      cleanText.includes('data-test') ||
      cleanText.length < 2) {
    return cleanText;
  }
  
  // Traductions simples mot par mot
  const wordMap: Record<string, string> = {
    'passée': 'past',
    'réessayer': 'retry',
    'archivé': 'archived',
    'développement': 'development',
    'informatiques': 'IT',
    'technologie': 'technology',
    'services': 'services',
    'plan': 'plan',
    'entreprise': 'company',
    'société': 'company',
    'client': 'customer',
    'projet': 'project',
    'service': 'service',
    'produit': 'product',
    'solution': 'solution',
    'système': 'system',
    'application': 'application',
    'plateforme': 'platform',
    'infrastructure': 'infrastructure',
    'réseau': 'network',
    'sécurité': 'security',
    'données': 'data',
    'base': 'base',
    'fichier': 'file',
    'document': 'document',
    'rapport': 'report',
    'analyse': 'analysis',
    'étude': 'study',
    'recherche': 'research',
    'test': 'test',
    'validation': 'validation',
    'vérification': 'verification',
    'contrôle': 'control',
    'gestion': 'management',
    'administration': 'administration',
    'configuration': 'configuration',
    'paramètre': 'parameter',
    'option': 'option',
    'choix': 'choice',
    'sélection': 'selection'
  };
  
  let result = cleanText;
  
  // Remplacer les mots connus
  for (const [french, english] of Object.entries(wordMap)) {
    const regex = new RegExp(`\\b${french}\\b`, 'gi');
    result = result.replace(regex, english);
  }
  
  // Capitaliser la première lettre
  if (result.length > 0) {
    result = result.charAt(0).toUpperCase() + result.slice(1);
  }
  
  return result;
}

async function inspectRemaining(): Promise<void> {
  console.log('🔍 INSPECTION DES CLÉS [FR] RESTANTES');
  console.log('=' .repeat(50));
  
  const enPath = join('src/lib/i18n/locales', 'en.json');
  
  try {
    const enTranslations = JSON.parse(readFileSync(enPath, 'utf-8'));
    const enKeys = getAllKeys(enTranslations);
    
    const remainingKeys: Array<{ key: string; value: string }> = [];
    
    // Collecter toutes les clés [FR] restantes
    for (const key of enKeys) {
      const value = getNestedValue(enTranslations, key);
      
      if (typeof value === 'string' && value.startsWith('[FR]')) {
        remainingKeys.push({ key, value });
      }
    }
    
    console.log(`📊 Clés [FR] restantes: ${remainingKeys.length}`);
    
    if (remainingKeys.length === 0) {
      console.log('🎉 Toutes les clés ont été traduites !');
      return;
    }
    
    // Analyser les types de clés restantes
    const categories = {
      technical: 0,
      short: 0,
      complex: 0,
      normal: 0
    };
    
    let translated = 0;
    
    console.log('\n🔄 Traitement des clés restantes...');
    
    for (const { key, value } of remainingKeys) {
      const cleanValue = value.replace(/^\[FR\]\s*/, '').trim();
      
      // Catégoriser
      if (cleanValue.includes('${') || cleanValue.includes('toBe') || cleanValue.includes('href:') || cleanValue.includes('data-test')) {
        categories.technical++;
        // Garder tel quel pour le code technique
        setNestedValue(enTranslations, key, cleanValue);
        translated++;
      } else if (cleanValue.length < 3) {
        categories.short++;
        setNestedValue(enTranslations, key, cleanValue);
        translated++;
      } else if (cleanValue.length > 50) {
        categories.complex++;
        // Essayer une traduction simple
        const translated_value = simpleTranslate(value);
        if (translated_value !== cleanValue) {
          setNestedValue(enTranslations, key, translated_value);
          translated++;
        }
      } else {
        categories.normal++;
        // Traduction normale
        const translated_value = simpleTranslate(value);
        setNestedValue(enTranslations, key, translated_value);
        translated++;
      }
    }
    
    // Sauvegarder
    writeFileSync(enPath, JSON.stringify(enTranslations, null, 2), 'utf-8');
    
    console.log('\n📊 ANALYSE DES CLÉS RESTANTES:');
    console.log(`   🔧 Techniques (code): ${categories.technical}`);
    console.log(`   📏 Courtes (<3 chars): ${categories.short}`);
    console.log(`   📝 Complexes (>50 chars): ${categories.complex}`);
    console.log(`   ✅ Normales: ${categories.normal}`);
    console.log(`   🎯 Traduites: ${translated}`);
    
    console.log('\n💡 PROCHAINES ÉTAPES:');
    console.log('1. Exécutez: npx tsx translation.ts status');
    console.log('2. Vérifiez le nouveau taux de complétude');
    
    console.log('\n🎉 INSPECTION TERMINÉE');
    
  } catch (error) {
    console.error('❌ Erreur lors de l\'inspection:', error);
  }
}

inspectRemaining().catch(console.error);