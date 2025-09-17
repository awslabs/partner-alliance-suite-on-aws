#!/usr/bin/env tsx

/**
 * Script pour corriger les traductions anglaises incorrectes
 * Identifie et corrige les cas où la valeur anglaise est identique à la clé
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
 * Corrections spécifiques pour les traductions incorrectes
 */
const CORRECTIONS: Record<string, string> = {
  // Corrections des clés qui ont été remplacées par leur nom
  'title': 'Title',
  'description': 'Description',
  'status': 'Status',
  'name': 'Name',
  'create': 'Create',
  'edit': 'Edit',
  'delete': 'Delete',
  'save': 'Save',
  'cancel': 'Cancel',
  'back': 'Back',
  'loading': 'Loading',
  'error': 'Error',
  'success': 'Success',
  'confirm': 'Confirm',
  'actions': 'Actions',
  'settings': 'Settings',
  'help': 'Help',
  'home': 'Home',
  'dashboard': 'Dashboard',
  'portfolio': 'Portfolio',
  'plan': 'Plan',
  'date': 'Date',
  'language': 'Language',
  
  // Corrections spécifiques
  'enterTitle': 'Enter title',
  'enterDescription': 'Enter description',
  'validationErrors': 'Validation errors',
  'savedSuccessfully': 'Saved successfully',
  'mainMenu': 'Main menu',
  'currentPage': 'Current page',
  'currentRoute': 'Current route',
  'titleRequired': 'Title is required',
  'titleTooShort': 'Title too short',
  'titleTooLong': 'Title too long',
  'statusRequired': 'Status is required',
  'basicInfo': 'Basic information',
  'titlePlaceholder': 'Enter title',
  'packagedOffering': 'Packaged offering',
  'noOfferingSelected': 'No offering selected',
  'loadingOfferings': 'Loading offerings...',
  'update': 'Update',
  'createdAt': 'Created on',
  'updatedAt': 'Updated on',
  'id': 'ID',
  'notFound': 'Not found',
  'none': 'None',
  'message': 'Message',
  'warning': 'Warning',
  'configureEnterprise': 'Configure your enterprise'
};

async function fixIncorrectTranslations(): Promise<void> {
  console.log('🔧 CORRECTION DES TRADUCTIONS INCORRECTES');
  console.log('=' .repeat(50));
  
  const enPath = join('src/lib/i18n/locales', 'en.json');
  
  try {
    const enTranslations = JSON.parse(readFileSync(enPath, 'utf-8'));
    const enKeys = getAllKeys(enTranslations);
    
    let corrected = 0;
    const corrections: Array<{ key: string; before: string; after: string }> = [];
    
    console.log('🔄 Analyse des traductions incorrectes...');
    
    for (const key of enKeys) {
      const value = getNestedValue(enTranslations, key);
      
      if (typeof value === 'string') {
        // Vérifier si la valeur est identique à la dernière partie de la clé
        const lastKeyPart = key.split('.').pop() || '';
        
        if (value === lastKeyPart && CORRECTIONS[value]) {
          const correctedValue = CORRECTIONS[value];
          setNestedValue(enTranslations, key, correctedValue);
          corrected++;
          
          if (corrections.length < 20) {
            corrections.push({
              key,
              before: value,
              after: correctedValue
            });
          }
        }
        // Vérifier les corrections directes
        else if (CORRECTIONS[value] && value !== CORRECTIONS[value]) {
          const correctedValue = CORRECTIONS[value];
          setNestedValue(enTranslations, key, correctedValue);
          corrected++;
          
          if (corrections.length < 20) {
            corrections.push({
              key,
              before: value,
              after: correctedValue
            });
          }
        }
      }
    }
    
    // Mettre à jour les métadonnées
    if (enTranslations._metadata) {
      enTranslations._metadata.lastUpdated = new Date().toISOString();
    }
    
    // Sauvegarder
    writeFileSync(enPath, JSON.stringify(enTranslations, null, 2), 'utf-8');
    
    console.log('\n📊 RÉSULTATS:');
    console.log(`   ✅ Traductions corrigées: ${corrected}`);
    console.log(`   📁 Fichier mis à jour: en.json`);
    
    if (corrections.length > 0) {
      console.log('\n🔍 EXEMPLES DE CORRECTIONS:');
      corrections.forEach((correction, index) => {
        console.log(`   ${index + 1}. ${correction.key}:`);
        console.log(`      Avant: "${correction.before}"`);
        console.log(`      Après: "${correction.after}"`);
      });
      
      if (corrected > corrections.length) {
        console.log(`   ... et ${corrected - corrections.length} autres corrections`);
      }
    }
    
    console.log('\n💡 PROCHAINES ÉTAPES:');
    console.log('1. Vérifiez les corrections dans l\'interface');
    console.log('2. Testez l\'application en anglais');
    console.log('3. Exécutez: npx tsx translation.ts status');
    
    console.log('\n🎉 CORRECTION TERMINÉE');
    
  } catch (error) {
    console.error('❌ Erreur lors de la correction:', error);
  }
}

fixIncorrectTranslations().catch(console.error);