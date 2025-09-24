#!/usr/bin/env node

/**
 * Script de démonstration des outils i18n
 * Montre comment utiliser les outils programmatiquement
 */

import { TranslationAuditor } from './audit';
import { TranslationValidator } from './validate';
import { TranslationManager } from './translation-manager';
import { TranslationExtractor } from './extract';
import { _ } from '$lib/i18n';
import { get } from 'svelte/store';

async function runDemo(): Promise<void> {

  try {
    // 1. Démonstration de l'audit
    
    // Simuler la détection de texte français
    const testTexts = [
      "Translation: domains.common.general.crErUnNouveauBusinessPlan",
      'https://example.com/api',
      "Translation: domains.common.general.modifierLesParamTres",
      'const API_URL = "test"',
      "Translation: domains.common.general.sauvegarderLesModifications"
    ];

    for (const text of testTexts) {
      // Utiliser les patterns de détection
      const patterns = [
        /\b(?:créer|modifier|sauvegarder|nouveau|paramètres|business|plan)\b/gi,
        /\b\w*[àâäéèêëïîôöùûüÿçÀÂÄÉÈÊËÏÎÔÖÙÛÜŸÇ]\w*\b/g
      ];
      
      const isFrench = patterns.some(pattern => pattern.test(text));
      const isTechnical = /^https?:\/\/|^const |^[A-Z_]+\s*=/.test(text);
      
    }

    // 2. Démonstration de génération de clés
    
    const generateKey = (text: string, domain: string, type: string): string => {
      const cleanText = text
        .toLowerCase()
        .replace(/[àâäéèêëïîôöùûüÿç]/g, (char: string) => {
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
      { text: "Translation: domains.common.general.crErUnLMent", domain: 'common', type: 'action' },
      { text: "Translation: domains.common.general.titreDuBusinessPlan", domain: 'businessPlan', type: 'field' },
      { text: 'Analyse SWOT complète', domain: 'swot', type: 'title' }
    ];

    for (const example of keyExamples) {
      const key = generateKey(example.text, example.domain, example.type);
    }

    // 3. Démonstration d'extraction de paramètres
    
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
      "Translation: domains.common.general.crLeDateParAuthor",
      'Progression: {current}/{total}'
    ];

    for (const example of paramExamples) {
      const params = extractParams(example);
    }

    // 4. Démonstration de validation de structure
    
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
    }

    // 5. Démonstration de suggestions de traduction
    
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
    }


  } catch (error) {
    console.error('❌ Erreur lors de la démonstration:', error);
  }
}

// Exécution de la démonstration
runDemo();

export { runDemo };