#!/usr/bin/env tsx

/**
 * Script pour identifier rapidement les clés manquantes les plus importantes
 */

import { readFileSync, writeFileSync } from 'fs';
import { join } from 'path';

// Clés communes qui sont souvent utilisées
const COMMON_KEYS = [
  'dashboard.title',
  'dashboard.subtitle', 
  'dashboard.description',
  'navigation.home',
  'navigation.dashboard',
  'navigation.portfolio',
  'navigation.plan',
  'common.loading',
  'common.error',
  'common.success',
  'common.save',
  'common.cancel',
  'common.create',
  'common.edit',
  'common.delete',
  'actions.create',
  'actions.edit',
  'actions.delete',
  'actions.save',
  'actions.cancel',
  'states.loading',
  'states.error',
  'states.success'
];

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

async function findAndAddMissingKeys(): Promise<void> {
  console.log('🔍 RECHERCHE DES CLÉS MANQUANTES COMMUNES');
  console.log('=' .repeat(50));
  
  const frPath = join('src/lib/i18n/locales', 'fr.json');
  const enPath = join('src/lib/i18n/locales', 'en.json');
  
  const frTranslations = JSON.parse(readFileSync(frPath, 'utf-8'));
  const enTranslations = JSON.parse(readFileSync(enPath, 'utf-8'));
  
  const missingFr: string[] = [];
  const missingEn: string[] = [];
  
  // Vérifier les clés communes
  for (const key of COMMON_KEYS) {
    if (!getNestedValue(frTranslations, key)) {
      missingFr.push(key);
    }
    if (!getNestedValue(enTranslations, key)) {
      missingEn.push(key);
    }
  }
  
  console.log(`❌ Clés communes manquantes en FR: ${missingFr.length}`);
  console.log(`❌ Clés communes manquantes en EN: ${missingEn.length}`);
  
  // Traductions pour les clés manquantes
  const translations: Record<string, { fr: string; en: string }> = {
    'dashboard.title': { fr: 'Tableau de bord', en: 'Dashboard' },
    'dashboard.subtitle': { fr: 'Vos outils de gestion', en: 'Your management tools' },
    'dashboard.description': { fr: 'Accédez rapidement à tous vos modules de travail', en: 'Quickly access all your work modules' },
    'navigation.home': { fr: 'Accueil', en: 'Home' },
    'navigation.dashboard': { fr: 'Tableau de bord', en: 'Dashboard' },
    'navigation.portfolio': { fr: 'Portfolio', en: 'Portfolio' },
    'navigation.plan': { fr: 'Plan', en: 'Plan' },
    'common.loading': { fr: 'Chargement...', en: 'Loading...' },
    'common.error': { fr: 'Erreur', en: 'Error' },
    'common.success': { fr: 'Succès', en: 'Success' },
    'common.save': { fr: 'Sauvegarder', en: 'Save' },
    'common.cancel': { fr: 'Annuler', en: 'Cancel' },
    'common.create': { fr: 'Créer', en: 'Create' },
    'common.edit': { fr: 'Modifier', en: 'Edit' },
    'common.delete': { fr: 'Supprimer', en: 'Delete' },
    'actions.create': { fr: 'Créer', en: 'Create' },
    'actions.edit': { fr: 'Modifier', en: 'Edit' },
    'actions.delete': { fr: 'Supprimer', en: 'Delete' },
    'actions.save': { fr: 'Sauvegarder', en: 'Save' },
    'actions.cancel': { fr: 'Annuler', en: 'Cancel' },
    'states.loading': { fr: 'Chargement...', en: 'Loading...' },
    'states.error': { fr: 'Erreur', en: 'Error' },
    'states.success': { fr: 'Succès', en: 'Success' }
  };
  
  // Ajouter les traductions manquantes
  let addedFr = 0;
  let addedEn = 0;
  
  for (const key of missingFr) {
    if (translations[key]) {
      setNestedValue(frTranslations, key, translations[key].fr);
      addedFr++;
      console.log(`✅ FR: ${key} = "${translations[key].fr}"`);
    }
  }
  
  for (const key of missingEn) {
    if (translations[key]) {
      setNestedValue(enTranslations, key, translations[key].en);
      addedEn++;
      console.log(`✅ EN: ${key} = "${translations[key].en}"`);
    }
  }
  
  // Sauvegarder
  if (addedFr > 0) {
    writeFileSync(frPath, JSON.stringify(frTranslations, null, 2), 'utf-8');
    console.log(`💾 Fichier français mis à jour avec ${addedFr} nouvelles clés`);
  }
  
  if (addedEn > 0) {
    writeFileSync(enPath, JSON.stringify(enTranslations, null, 2), 'utf-8');
    console.log(`💾 Fichier anglais mis à jour avec ${addedEn} nouvelles clés`);
  }
  
  if (addedFr === 0 && addedEn === 0) {
    console.log('✅ Toutes les clés communes sont déjà présentes !');
  }
}

findAndAddMissingKeys().catch(console.error);