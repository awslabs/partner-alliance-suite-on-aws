#!/usr/bin/env node

/**
 * Script de démonstration des outils i18n
 * Montre comment utiliser les outils programmatiquement
 */

import { TranslationAuditor } from './audit';
import { TranslationValidator } from './validate';
import { TranslationManager } from './translation-manager';
import { TranslationExtractor } from './extract';
  import { t } from '$lib/utils/temp-i18n';

async function runDemo(...args: any[]): any {
  console.log('🌐 Démonstration des outils i18n');
  console.log('=' .repeat(50));

  try {
    // 1. Démonstration de l'audit
    console.log('\n1. 🔍 Test de détection de texte français');
    console.log('-' .repeat(30));
    
    // Simuler la détection de texte français
    const testTexts = [
      'Créer un nouveau business plan',
      'https://example.com/api',
      'Modifier les paramètres',
      'const API_URL = "test"',
      'Sauvegarder les modifications'
    ];

    for (const text of testTexts) {
      // Utiliser les patterns de détection
      const patterns = [
        /\b(?:créer|modifier|sauvegarder|nouveau|paramètres|business|plan)\b/gi,
        /\b\w*[àâäéèêëïîôöùûüÿçÀÂÄÉÈÊËÏÎÔÖÙÛÜŸÇ]\w*\b/g
      ];
      
      const isFrench = patterns.some(pattern => pattern.test(text));
      const isTechnical = /^https?:\/\/|^const |^[A-Z_]+\s*=/.test(text);
      
      console.log(`   "${text}" -> ${isFrench && !isTechnical ? '✅ Français détecté' : '❌ Non détecté'}`);
    }

    // 2. Démonstration de génération de clés
    console.log('\n2. 🔧 Test de génération de clés');
    console.log('-' .repeat(30));
    
    const generateKey = (text: string, domain: string, type: string): string => {
      const cleanText = text
        .toLowerCase()
        .replace(/[àâäéèêëïîôöùûüÿç]/g, (char: any) => {
          const map: Record<string, string> = {
            'à': 'a', 'â': 'a', 'ä': 'a',
            'é': 'e', 'è': 'e', 'ê': 'e', 'ë': 'e',
            'ï': 'i', 'î': 'i',
            'ô': 'o', 'ö': 'o',
            'ù': 'u', 'û': 'u', 'ü': 'u',
            'ÿ': 'y',
            'ç': 'c'
          };
          return map[char] || char;
        })
        .replace(/[^a-z0-9\s]/g, '')
        .replace(/\s+/g, '_')
        .substring(0, 25);

      return `${domain}.${type}.${cleanText}`;
    };

    const keyExamples = [
      { text: 'Créer un élément', domain: 'common', type: 'action' },
      { text: 'Titre du business plan', domain: 'businessPlan', type: 'field' },
      { text: 'Analyse SWOT complète', domain: 'swot', type: 'title' }
    ];

    for (const example of keyExamples) {
      const key = generateKey(example.text, example.domain, example.type);
      console.log(`   "${example.text}" -> ${key}`);
    }

    // 3. Démonstration d'extraction de paramètres
    console.log('\n3. 🔍 Test d\'extraction de paramètres');
    console.log('-' .repeat(30));
    
    const extractParams = (text: string): string[] => {
      const params: string[] = [];
      const pattern = /\{([^}]+)\}/g;
      let match;
      
      while ((match = pattern.exec(text)) !== null) {
        params.push(match[1]);
      }
      
      return params;
    };

    const paramExamples = [
      'Bonjour {name}, vous avez {count} messages',
      'Créé le {date} par {author}',
      'Progression: {current}/{total}'
    ];

    for (const example of paramExamples) {
      const params = extractParams(example);
      console.log(`   "${example}" -> Paramètres: [${params.join(', ')}]`);
    }

    // 4. Démonstration de validation de structure
    console.log('\n4. ✅ Test de validation de structure');
    console.log('-' .repeat(30));
    
    const validateKeyPath = (obj: any, keyPath: string): boolean => {
      const parts = keyPath.split('.');
      let current = obj;
      
      for (const part of parts) {
        if (current && typeof current === 'object' && part in current) {
          current = current[part];
        } else {
          return false;
        }
      }
      
      return current !== undefined;
    };

    const testStructure = {
      common: {
        actions: {
          save: 'Sauvegarder',
          cancel: 'Annuler'
        }
      },
      navigation: {
        breadcrumbs: {
          home: 'Accueil'
        }
      }
    };

    const testKeys = [
      'common.actions.save',
      'common.actions.delete',
      'navigation.breadcrumbs.home',
      'navigation.menu.profile'
    ];

    for (const key of testKeys) {
      const exists = validateKeyPath(testStructure, key);
      console.log(`   ${key} -> ${exists ? '✅ Existe' : '❌ Manquante'}`);
    }

    // 5. Démonstration de suggestions de traduction
    console.log('\n5. 🌐 Test de suggestions de traduction');
    console.log('-' .repeat(30));
    
    const commonTranslations: Record<string, string> = {
      'Créer': 'Create',
      'Modifier': 'Edit',
      'Supprimer': 'Delete',
      'Sauvegarder': 'Save',
      'Annuler': 'Cancel',
      'Retour': 'Back'
    };

    const frenchTexts = ['Créer', 'Modifier', 'Supprimer', 'Valider'];
    
    for (const text of frenchTexts) {
      const suggestion = commonTranslations[text] || `[TO_TRANSLATE] ${text}`;
      console.log(`   "${text}" -> "${suggestion}"`);
    }

    console.log('\n🎉 Démonstration terminée avec succès !');
    console.log('\n💡 Les outils sont prêts à être utilisés :');
    console.log('   • npm run i18n:audit     - Auditer les textes codés en dur');
    console.log('   • npm run i18n:validate  - Valider les traductions');
    console.log('   • npm run i18n:generate  - Générer les clés manquantes');
    console.log('   • npm run i18n:extract   - Extraire les clés utilisées');
    console.log('   • npm run i18n:workflow  - Exécuter le workflow complet');

  } catch (error) {
    console.error('❌ Erreur lors de la démonstration:', error);
  }
}

// Exécution de la démonstration
runDemo();

export { runDemo };