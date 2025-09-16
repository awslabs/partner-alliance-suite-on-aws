#!/usr/bin/env tsx

/**
 * Test de structure des traductions
 * Vérifie que la structure des fichiers de traduction est cohérente
 */

import { readFileSync, existsSync } from 'fs';
import { join } from 'path';

interface TranslationFile {
  [key: string]: any;
}

/**
 * Vérifie la structure d'un fichier de traduction
 */
function validateTranslationStructure(filePath: string, locale: string): boolean {
  console.log(`🔍 Validation de la structure: ${filePath}`);
  
  if (!existsSync(filePath)) {
    console.error(`❌ Fichier non trouvé: ${filePath}`);
    return false;
  }

  try {
    const content = readFileSync(filePath, 'utf-8');
    const translations: TranslationFile = JSON.parse(content);

    // Vérifier les sections obligatoires
    const requiredSections = ['common', 'navigation', 'domains'];
    
    for (const section of requiredSections) {
      if (!translations[section]) {
        console.error(`❌ Section manquante '${section}' dans ${locale}`);
        return false;
      }
    }

    // Vérifier les métadonnées
    if (!translations._metadata && !translations.meta) {
      console.warn(`⚠️ Métadonnées manquantes dans ${locale}`);
    }

    // Vérifier les domaines requis
    const requiredDomains = ['businessPlan', 'swot', 'cvp', 'solutionMatrix', 'customerReferences', 'apnDesignations'];
    
    for (const domain of requiredDomains) {
      if (!translations.domains[domain]) {
        console.error(`❌ Domaine manquant '${domain}' dans ${locale}`);
        return false;
      }
      
      if (!translations.domains[domain].title) {
        console.error(`❌ Titre manquant pour le domaine '${domain}' dans ${locale}`);
        return false;
      }
    }

    console.log(`✅ Structure valide pour ${locale}`);
    return true;

  } catch (error) {
    console.error(`❌ Erreur lors de la validation de ${filePath}:`, error);
    return false;
  }
}

/**
 * Fonction principale de test
 */
async function testTranslationStructure(): Promise<void> {
  console.log('🚀 TEST DE STRUCTURE DES TRADUCTIONS');
  console.log('=' .repeat(50));

  const locales = ['fr', 'en'];
  let allValid = true;

  for (const locale of locales) {
    const filePath = join('src/lib/i18n/locales', `${locale}.json`);
    const isValid = validateTranslationStructure(filePath, locale);
    
    if (!isValid) {
      allValid = false;
    }
  }

  console.log('\n📊 RÉSULTAT FINAL');
  console.log('=' .repeat(50));
  
  if (allValid) {
    console.log('✅ Toutes les structures de traduction sont valides');
    process.exit(0);
  } else {
    console.log('❌ Des erreurs de structure ont été détectées');
    process.exit(1);
  }
}

// Exécuter le test
testTranslationStructure().catch(console.error);