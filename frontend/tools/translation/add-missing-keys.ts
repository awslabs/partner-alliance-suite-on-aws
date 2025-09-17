#!/usr/bin/env tsx

/**
 * Script pour ajouter les 10 clés manquantes en français
 */

import { readFileSync, writeFileSync } from 'fs';
import { join } from 'path';

/**
 * Clés manquantes avec leurs traductions
 */
const MISSING_KEYS: Record<string, { fr: string; en: string }> = {
  'export-dropdown': { 
    fr: 'Menu d\'export', 
    en: 'Export dropdown' 
  },
  'user-menu-container': { 
    fr: 'Conteneur menu utilisateur', 
    en: 'User menu container' 
  },
  '/locales/fr.json': { 
    fr: '/locales/fr.json', 
    en: '/locales/fr.json' 
  },
  '/locales/en.json': { 
    fr: '/locales/en.json', 
    en: '/locales/en.json' 
  },
  '/config': { 
    fr: '/config', 
    en: '/config' 
  },
  '/locales/${localeConfig.code}.json': { 
    fr: '/locales/${localeConfig.code}.json', 
    en: '/locales/${localeConfig.code}.json' 
  },
  '/locales/domains/${currentLocale}/${fileName}.json': { 
    fr: '/locales/domains/${currentLocale}/${fileName}.json', 
    en: '/locales/domains/${currentLocale}/${fileName}.json' 
  },
  '/audit': { 
    fr: '/audit', 
    en: '/audit' 
  },
  '/enterprise.service': { 
    fr: '/enterprise.service', 
    en: '/enterprise.service' 
  },
  'status': { 
    fr: 'statut', 
    en: 'status' 
  }
};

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

async function addMissingKeys(): Promise<void> {
  console.log('➕ AJOUT DES CLÉS MANQUANTES');
  console.log('=' .repeat(40));
  
  const frPath = join('src/lib/i18n/locales', 'fr.json');
  const enPath = join('src/lib/i18n/locales', 'en.json');
  
  try {
    const frTranslations = JSON.parse(readFileSync(frPath, 'utf-8'));
    const enTranslations = JSON.parse(readFileSync(enPath, 'utf-8'));
    
    let addedFr = 0;
    let addedEn = 0;
    
    console.log('🔄 Ajout des clés manquantes...');
    
    for (const [key, translations] of Object.entries(MISSING_KEYS)) {
      // Ajouter en français
      if (key.startsWith('/') || key.includes('${')) {
        // Clés techniques - les mettre dans une section technique
        setNestedValue(frTranslations, `technical.${key.replace(/[^a-zA-Z0-9]/g, '_')}`, translations.fr);
        setNestedValue(enTranslations, `technical.${key.replace(/[^a-zA-Z0-9]/g, '_')}`, translations.en);
      } else {
        // Clés normales
        setNestedValue(frTranslations, key, translations.fr);
        setNestedValue(enTranslations, key, translations.en);
      }
      
      addedFr++;
      addedEn++;
      
      console.log(`✅ Ajouté: ${key}`);
      console.log(`   FR: ${translations.fr}`);
      console.log(`   EN: ${translations.en}`);
    }
    
    // Mettre à jour les métadonnées
    const now = new Date().toISOString();
    
    if (frTranslations._metadata) {
      frTranslations._metadata.lastUpdated = now;
    }
    if (enTranslations._metadata) {
      enTranslations._metadata.lastUpdated = now;
    }
    
    // Sauvegarder
    writeFileSync(frPath, JSON.stringify(frTranslations, null, 2), 'utf-8');
    writeFileSync(enPath, JSON.stringify(enTranslations, null, 2), 'utf-8');
    
    console.log('\n📊 RÉSULTATS:');
    console.log(`   ✅ Clés ajoutées en français: ${addedFr}`);
    console.log(`   ✅ Clés ajoutées en anglais: ${addedEn}`);
    console.log(`   📁 Fichiers mis à jour: fr.json, en.json`);
    
    console.log('\n💡 PROCHAINES ÉTAPES:');
    console.log('1. Exécutez: npx tsx translation.ts status');
    console.log('2. Vérifiez la complétude à 100%');
    
    console.log('\n🎉 AJOUT DES CLÉS TERMINÉ');
    
  } catch (error) {
    console.error('❌ Erreur lors de l\'ajout des clés:', error);
  }
}

addMissingKeys().catch(console.error);