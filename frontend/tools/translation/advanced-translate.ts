#!/usr/bin/env tsx

/**
 * Script de traduction avancée pour traduire toutes les clés [FR] restantes
 */

import { readFileSync, writeFileSync } from 'fs';
import { join } from 'path';

/**
 * Dictionnaire étendu de traductions français → anglais
 */
const EXTENDED_DICTIONARY: Record<string, string> = {
  // Actions étendues
  'Créer': 'Create',
  'Créer un': 'Create a',
  'Créer une': 'Create a',
  'Créer le': 'Create the',
  'Créer la': 'Create the',
  'Créer des': 'Create',
  'Créer un nouveau': 'Create new',
  'Créer une nouvelle': 'Create new',
  'Créer un nouvel': 'Create new',
  
  'Modifier': 'Edit',
  'Modifier le': 'Edit the',
  'Modifier la': 'Edit the',
  'Modifier les': 'Edit the',
  'Modifier l\'': 'Edit the',
  
  'Supprimer': 'Delete',
  'Supprimer le': 'Delete the',
  'Supprimer la': 'Delete the',
  'Supprimer les': 'Delete the',
  'Supprimer l\'': 'Delete the',
  'Supprimer ce': 'Delete this',
  'Supprimer cette': 'Delete this',
  'Supprimer cet': 'Delete this',
  
  'Sauvegarder': 'Save',
  'Sauvegarder le': 'Save the',
  'Sauvegarder la': 'Save the',
  'Sauvegarder les': 'Save the',
  
  'Annuler': 'Cancel',
  'Annuler les': 'Cancel the',
  'Annuler la': 'Cancel the',
  
  'Retour': 'Back',
  'Retour à': 'Back to',
  'Retour au': 'Back to',
  'Retour aux': 'Back to',
  'Retour vers': 'Back to',
  
  'Fermer': 'Close',
  'Fermer le': 'Close the',
  'Fermer la': 'Close the',
  
  'Confirmer': 'Confirm',
  'Confirmer la': 'Confirm the',
  'Confirmer le': 'Confirm the',
  
  'Valider': 'Validate',
  'Ajouter': 'Add',
  'Enlever': 'Remove',
  'Télécharger': 'Download',
  'Exporter': 'Export',
  'Importer': 'Import',
  'Actualiser': 'Refresh',
  'Rechercher': 'Search',
  'Filtrer': 'Filter',
  'Trier': 'Sort'
};/**

 * Patterns de traduction pour les phrases complexes
 */
const TRANSLATION_PATTERNS = [
  // Messages d'erreur
  { pattern: /^Erreur lors de (.+)$/i, replacement: 'Error during $1' },
  { pattern: /^Erreur de (.+)$/i, replacement: '$1 error' },
  { pattern: /^Impossible de (.+)$/i, replacement: 'Unable to $1' },
  { pattern: /^Échec de (.+)$/i, replacement: 'Failed to $1' },
  { pattern: /^Problème avec (.+)$/i, replacement: 'Problem with $1' },
  
  // Questions de confirmation
  { pattern: /^Êtes-vous sûr de vouloir (.+)\s*\?$/i, replacement: 'Are you sure you want to $1?' },
  { pattern: /^Voulez-vous (.+)\s*\?$/i, replacement: 'Do you want to $1?' },
  { pattern: /^Souhaitez-vous (.+)\s*\?$/i, replacement: 'Do you wish to $1?' },
  { pattern: /^Confirmez-vous (.+)\s*\?$/i, replacement: 'Do you confirm $1?' },
  
  // Actions avec objets
  { pattern: /^(.+) le (.+)$/i, replacement: '$1 the $2' },
  { pattern: /^(.+) la (.+)$/i, replacement: '$1 the $2' },
  { pattern: /^(.+) les (.+)$/i, replacement: '$1 the $2' },
  { pattern: /^(.+) l'(.+)$/i, replacement: '$1 the $2' },
  { pattern: /^(.+) ce (.+)$/i, replacement: '$1 this $2' },
  { pattern: /^(.+) cette (.+)$/i, replacement: '$1 this $2' },
  { pattern: /^(.+) cet (.+)$/i, replacement: '$1 this $2' },
  { pattern: /^(.+) un (.+)$/i, replacement: '$1 a $2' },
  { pattern: /^(.+) une (.+)$/i, replacement: '$1 a $2' },
  { pattern: /^(.+) des (.+)$/i, replacement: '$1 $2' },
  
  // Négations
  { pattern: /^Non (.+)$/i, replacement: 'Not $1' },
  { pattern: /^Pas de (.+)$/i, replacement: 'No $1' },
  { pattern: /^Pas (.+)$/i, replacement: 'Not $1' },
  { pattern: /^Aucun (.+)$/i, replacement: 'No $1' },
  { pattern: /^Aucune (.+)$/i, replacement: 'No $1' },
  
  // États avec prépositions
  { pattern: /^(.+) en (.+)$/i, replacement: '$1 in $2' },
  { pattern: /^(.+) de (.+)$/i, replacement: '$1 of $2' },
  { pattern: /^(.+) pour (.+)$/i, replacement: '$1 for $2' },
  { pattern: /^(.+) avec (.+)$/i, replacement: '$1 with $2' },
  { pattern: /^(.+) sans (.+)$/i, replacement: '$1 without $2' },
  { pattern: /^(.+) sur (.+)$/i, replacement: '$1 on $2' },
  { pattern: /^(.+) dans (.+)$/i, replacement: '$1 in $2' }
];

/**
 * Mots de liaison et prépositions
 */
const WORD_MAPPINGS: Record<string, string> = {
  'le': 'the', 'la': 'the', 'les': 'the', 'l\'': 'the',
  'un': 'a', 'une': 'a', 'des': '', 'du': 'of the', 'de la': 'of the', 'de l\'': 'of the',
  'ce': 'this', 'cette': 'this', 'cet': 'this', 'ces': 'these',
  'mon': 'my', 'ma': 'my', 'mes': 'my',
  'ton': 'your', 'ta': 'your', 'tes': 'your',
  'son': 'his', 'sa': 'her', 'ses': 'his',
  'notre': 'our', 'nos': 'our',
  'votre': 'your', 'vos': 'your',
  'leur': 'their', 'leurs': 'their',
  'et': 'and', 'ou': 'or', 'mais': 'but', 'donc': 'so', 'car': 'because',
  'dans': 'in', 'sur': 'on', 'avec': 'with', 'sans': 'without',
  'pour': 'for', 'par': 'by', 'vers': 'towards', 'chez': 'at',
  'depuis': 'since', 'pendant': 'during', 'avant': 'before', 'après': 'after',
  'très': 'very', 'plus': 'more', 'moins': 'less', 'assez': 'enough', 'trop': 'too',
  'bien': 'well', 'mal': 'badly', 'mieux': 'better', 'pire': 'worse'
};

/**
 * Domaines métier spécifiques
 */
const BUSINESS_TERMS: Record<string, string> = {
  'Business Plan': 'Business Plan',
  'CVP': 'CVP',
  'Customer Value Proposition': 'Customer Value Proposition',
  'SWOT': 'SWOT',
  'Matrice': 'Matrix',
  'Matrice de solutions': 'Solution Matrix',
  'Roadmap': 'Roadmap',
  'Feuille de route': 'Roadmap',
  'Narrative': 'Narrative',
  'Working Backwards': 'Working Backwards',
  'Analyse Working Backwards': 'Working Backwards Analysis',
  'Post-it': 'Post-it',
  'Entreprise': 'Company',
  'Client': 'Customer',
  'Référence client': 'Customer reference',
  'Références clients': 'Customer references',
  'Offre packagée': 'Packaged offering',
  'Offres packagées': 'Packaged offerings',
  'Désignation APN': 'APN Designation',
  'Désignations APN': 'APN Designations',
  'Partenaire': 'Partner',
  'Alliance': 'Alliance',
  'AWS': 'AWS',
  'Amazon': 'Amazon',
  'Cloud': 'Cloud',
  'Service': 'Service',
  'Solution': 'Solution',
  'Produit': 'Product',
  'Technologie': 'Technology',
  'Infrastructure': 'Infrastructure',
  'Architecture': 'Architecture',
  'Sécurité': 'Security',
  'Performance': 'Performance',
  'Scalabilité': 'Scalability',
  'Disponibilité': 'Availability',
  'Fiabilité': 'Reliability'
};

/**
 * Traduit un texte français complexe en anglais
 */
function translateComplexText(frenchText: string): string {
  let text = frenchText.replace(/^\[FR\]\s*/, '').trim();
  
  // 1. Vérifier les termes métier d'abord
  for (const [french, english] of Object.entries(BUSINESS_TERMS)) {
    const regex = new RegExp(`\\b${french.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}\\b`, 'gi');
    text = text.replace(regex, english);
  }
  
  // 2. Appliquer les patterns de phrases
  for (const pattern of TRANSLATION_PATTERNS) {
    if (pattern.pattern.test(text)) {
      text = text.replace(pattern.pattern, pattern.replacement);
      break; // Prendre le premier pattern qui match
    }
  }
  
  // 3. Traduire les mots individuels du dictionnaire étendu
  for (const [french, english] of Object.entries(EXTENDED_DICTIONARY)) {
    const regex = new RegExp(`\\b${french.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}\\b`, 'gi');
    text = text.replace(regex, english);
  }
  
  // 4. Traduire les mots de liaison
  for (const [french, english] of Object.entries(WORD_MAPPINGS)) {
    if (english) { // Ignorer les mappings vides
      const regex = new RegExp(`\\b${french.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}\\b`, 'gi');
      text = text.replace(regex, english);
    }
  }
  
  // 5. Nettoyer les espaces multiples
  text = text.replace(/\s+/g, ' ').trim();
  
  // 6. Capitaliser la première lettre
  if (text.length > 0) {
    text = text.charAt(0).toUpperCase() + text.slice(1);
  }
  
  return text;
}

/**
 * Utilitaires
 */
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
 * Fonction principale
 */
async function advancedTranslate(): Promise<void> {
  console.log('🚀 TRADUCTION AVANCÉE DES CLÉS [FR]');
  console.log('=' .repeat(50));
  
  const enPath = join('src/lib/i18n/locales', 'en.json');
  
  try {
    const enTranslations = JSON.parse(readFileSync(enPath, 'utf-8'));
    const enKeys = getAllKeys(enTranslations);
    
    let translated = 0;
    let improved = 0;
    let manual = 0;
    let skipped = 0;
    
    console.log('🔄 Traduction avancée en cours...');
    
    const examples: Array<{ key: string; before: string; after: string }> = [];
    
    for (const key of enKeys) {
      const value = getNestedValue(enTranslations, key);
      
      if (typeof value === 'string' && value.startsWith('[FR]')) {
        const originalValue = value;
        const translatedValue = translateComplexText(value);
        
        if (translatedValue !== originalValue && !translatedValue.startsWith('[FR]')) {
          setNestedValue(enTranslations, key, translatedValue);
          translated++;
          
          // Garder quelques exemples
          if (examples.length < 10) {
            examples.push({
              key,
              before: originalValue,
              after: translatedValue
            });
          }
        } else if (translatedValue.startsWith('[FR]')) {
          manual++;
        } else {
          skipped++;
        }
      } else if (typeof value === 'string' && !value.startsWith('[FR]') && 
                 (value.includes('é') || value.includes('è') || value.includes('à') || 
                  value.includes('ç') || value.includes('ù'))) {
        // Améliorer les traductions existantes avec des accents français
        const improvedValue = translateComplexText(`[FR] ${value}`);
        if (improvedValue !== value && !improvedValue.startsWith('[FR]')) {
          setNestedValue(enTranslations, key, improvedValue);
          improved++;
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
    console.log(`   ✅ Nouvelles traductions: ${translated}`);
    console.log(`   🔧 Traductions améliorées: ${improved}`);
    console.log(`   ⚠️ Nécessitent révision manuelle: ${manual}`);
    console.log(`   ⚪ Ignorées: ${skipped}`);
    console.log(`   📁 Fichier mis à jour: en.json`);
    
    if (examples.length > 0) {
      console.log('\n🔍 EXEMPLES DE TRADUCTIONS:');
      examples.forEach((example, index) => {
        console.log(`   ${index + 1}. ${example.key}:`);
        console.log(`      Avant: ${example.before}`);
        console.log(`      Après: ${example.after}`);
      });
    }
    
    if (manual > 0) {
      console.log('\n⚠️ ATTENTION:');
      console.log(`${manual} traductions nécessitent encore une révision manuelle.`);
    }
    
    console.log('\n💡 PROCHAINES ÉTAPES:');
    console.log('1. Vérifiez les nouvelles traductions');
    console.log('2. Exécutez: npx tsx translation.ts status');
    console.log('3. Testez l\'application');
    
    console.log('\n🎉 TRADUCTION AVANCÉE TERMINÉE');
    
  } catch (error) {
    console.error('❌ Erreur lors de la traduction:', error);
  }
}

// Exécuter le script
advancedTranslate().catch(console.error);