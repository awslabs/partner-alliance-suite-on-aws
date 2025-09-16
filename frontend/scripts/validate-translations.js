#!/usr/bin/env node

import { readFileSync, existsSync } from 'fs';
import { join } from 'path';

/**
 * Script de validation des traductions
 * Vérifie la cohérence entre les fichiers de traduction
 */

const LOCALES_DIR = 'src/lib/i18n/locales';
const SUPPORTED_LOCALES = ['fr', 'en'];

function loadTranslations(locale) {
  const filePath = join(LOCALES_DIR, `${locale}.json`);
  
  if (!existsSync(filePath)) {
    console.error(`❌ Fichier de traduction manquant: ${filePath}`);
    return null;
  }
  
  try {
    const content = readFileSync(filePath, 'utf-8');
    return JSON.parse(content);
  } catch (error) {
    console.error(`❌ Erreur parsing ${filePath}:`, error.message);
    return null;
  }
}

function flattenObject(obj, prefix = '') {
  const flattened = {};
  
  for (const [key, value] of Object.entries(obj)) {
    const newKey = prefix ? `${prefix}.${key}` : key;
    
    if (typeof value === 'object' && value !== null) {
      Object.assign(flattened, flattenObject(value, newKey));
    } else {
      flattened[newKey] = value;
    }
  }
  
  return flattened;
}

function validateTranslations() {
  console.log('🔍 Validation des traductions...\n');
  
  const translations = {};
  let hasErrors = false;
  
  // Charger toutes les traductions
  for (const locale of SUPPORTED_LOCALES) {
    const data = loadTranslations(locale);
    if (!data) {
      hasErrors = true;
      continue;
    }
    translations[locale] = flattenObject(data);
  }
  
  if (hasErrors) {
    console.log('❌ Erreurs de chargement détectées');
    return false;
  }
  
  // Obtenir toutes les clés uniques
  const allKeys = new Set();
  Object.values(translations).forEach(trans => {
    Object.keys(trans).forEach(key => allKeys.add(key));
  });
  
  console.log(`📊 Statistiques:`);
  console.log(`   Locales: ${SUPPORTED_LOCALES.join(', ')}`);
  console.log(`   Clés totales: ${allKeys.size}\n`);
  
  // Vérifier les clés manquantes
  const missingKeys = {};
  let totalMissing = 0;
  
  for (const locale of SUPPORTED_LOCALES) {
    missingKeys[locale] = [];
    
    for (const key of allKeys) {
      if (!(key in translations[locale])) {
        missingKeys[locale].push(key);
        totalMissing++;
      }
    }
  }
  
  // Rapport des clés manquantes
  if (totalMissing > 0) {
    console.log('⚠️  Clés manquantes:');
    for (const [locale, keys] of Object.entries(missingKeys)) {
      if (keys.length > 0) {
        console.log(`   ${locale}: ${keys.length} clés manquantes`);
        keys.forEach(key => console.log(`     - ${key}`));
      }
    }
    console.log();
    hasErrors = true;
  }
  
  // Vérifier les valeurs vides
  const emptyValues = {};
  let totalEmpty = 0;
  
  for (const [locale, trans] of Object.entries(translations)) {
    emptyValues[locale] = [];
    
    for (const [key, value] of Object.entries(trans)) {
      if (!value || value.trim() === '') {
        emptyValues[locale].push(key);
        totalEmpty++;
      }
    }
  }
  
  if (totalEmpty > 0) {
    console.log('⚠️  Valeurs vides:');
    for (const [locale, keys] of Object.entries(emptyValues)) {
      if (keys.length > 0) {
        console.log(`   ${locale}: ${keys.length} valeurs vides`);
        keys.forEach(key => console.log(`     - ${key}`));
      }
    }
    console.log();
    hasErrors = true;
  }
  
  // Rapport final
  if (!hasErrors) {
    console.log('✅ Toutes les traductions sont valides !');
    console.log(`   ${allKeys.size} clés traduites dans ${SUPPORTED_LOCALES.length} langues`);
    return true;
  } else {
    console.log('❌ Problèmes détectés dans les traductions');
    console.log('   Corrigez les erreurs ci-dessus avant de continuer');
    return false;
  }
}

// Exécution
const isValid = validateTranslations();
process.exit(isValid ? 0 : 1);