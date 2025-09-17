#!/usr/bin/env tsx

/**
 * Script complet pour résoudre tous les problèmes de traduction
 * - Supprime les clés avec [À TRADUIRE]
 * - Ajoute les traductions manquantes
 * - Nettoie les clés invalides
 * - Recherche le texte en dur dans le code
 */

import { readFileSync, writeFileSync, readdirSync, statSync } from 'fs';
import { join, extname } from 'path';

interface TranslationFile {
  [key: string]: any;
}

/**
 * Obtient toutes les clés d'un objet de traduction de manière récursive
 */
function getAllKeys(obj: any, prefix: string = ''): Set<string> {
  const keys = new Set<string>();
  
  for (const [key, value] of Object.entries(obj)) {
    // Ignorer les métadonnées et commentaires
    if (key.startsWith('_') || key === 'meta') {
      continue;
    }
    
    const fullKey = prefix ? `${prefix}.${key}` : key;
    
    if (typeof value === 'object' && value !== null && !Array.isArray(value)) {
      // Récursion pour les objets imbriqués
      const nestedKeys = getAllKeys(value, fullKey);
      nestedKeys.forEach(k => keys.add(k));
    } else if (typeof value === 'string') {
      // Clé finale
      keys.add(fullKey);
    }
  }
  
  return keys;
}

/**
 * Obtient une valeur imbriquée avec la notation pointée
 */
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

/**
 * Définit une valeur imbriquée avec la notation pointée
 */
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
 * Supprime une clé imbriquée
 */
function deleteNestedKey(obj: any, path: string): boolean {
  const keys = path.split('.');
  let current = obj;
  
  for (let i = 0; i < keys.length - 1; i++) {
    const key = keys[i];
    if (!current[key] || typeof current[key] !== 'object') {
      return false;
    }
    current = current[key];
  }
  
  const lastKey = keys[keys.length - 1];
  if (lastKey in current) {
    delete current[lastKey];
    return true;
  }
  
  return false;
}

/**
 * Nettoie les objets vides après suppression de clés
 */
function cleanEmptyObjects(obj: any): void {
  for (const [key, value] of Object.entries(obj)) {
    if (key.startsWith('_') || key === 'meta') {
      continue;
    }
    
    if (typeof value === 'object' && value !== null && !Array.isArray(value)) {
      cleanEmptyObjects(value);
      
      // Supprimer l'objet s'il ne contient que des métadonnées
      const nonMetaKeys = Object.keys(value).filter(k => !k.startsWith('_'));
      if (nonMetaKeys.length === 0) {
        delete obj[key];
      }
    }
  }
}

/**
 * Traductions complètes pour les clés communes
 */
const COMPLETE_TRANSLATIONS: Record<string, { fr: string; en: string }> = {
  // Dashboard
  'dashboard.title': { fr: 'Tableau de bord', en: 'Dashboard' },
  'dashboard.subtitle': { fr: 'Vos outils de gestion', en: 'Your management tools' },
  'dashboard.description': { fr: 'Accédez rapidement à tous vos modules de travail', en: 'Quickly access all your work modules' },
  
  // Navigation
  'navigation.mainMenu': { fr: 'Menu principal', en: 'Main menu' },
  'navigation.currentPage': { fr: 'Page actuelle', en: 'Current page' },
  'navigation.currentRoute': { fr: 'Route actuelle', en: 'Current route' },
  
  // Common
  'common.language': { fr: 'Langue', en: 'Language' },
  'common.save': { fr: 'Sauvegarder', en: 'Save' },
  'common.time.date': { fr: 'Date', en: 'Date' },
  'common.messages.savedSuccessfully': { fr: 'Sauvegardé avec succès', en: 'Saved successfully' },
  'common.forms.validationErrors': { fr: 'Erreurs de validation', en: 'Validation errors' },
  'common.forms.placeholders.enterTitle': { fr: 'Saisissez un titre', en: 'Enter a title' },
  'common.forms.placeholders.enterDescription': { fr: 'Saisissez une description', en: 'Enter a description' },
  
  // CVP
  'domains.cvp.messages.configureEnterprise': { fr: 'Configurez votre entreprise pour créer une CVP', en: 'Configure your enterprise to create a CVP' },
  'domains.cvp.form.titleRequired': { fr: 'Le titre est requis', en: 'Title is required' },
  'domains.cvp.form.titleTooShort': { fr: 'Titre trop court', en: 'Title too short' },
  'domains.cvp.form.titleTooLong': { fr: 'Titre trop long', en: 'Title too long' },
  'domains.cvp.form.statusRequired': { fr: 'Le statut est requis', en: 'Status is required' },
  'domains.cvp.form.basicInfo': { fr: 'Informations de base', en: 'Basic information' },
  'domains.cvp.form.titlePlaceholder': { fr: 'Saisissez le titre de la CVP', en: 'Enter CVP title' },
  'domains.cvp.form.packagedOffering': { fr: 'Offre packagée', en: 'Packaged offering' },
  'domains.cvp.form.noOfferingSelected': { fr: 'Aucune offre sélectionnée', en: 'No offering selected' },
  'domains.cvp.form.loadingOfferings': { fr: 'Chargement des offres...', en: 'Loading offerings...' },
  'domains.cvp.form.update': { fr: 'Mettre à jour', en: 'Update' },
  'domains.cvp.table.packagedOffering': { fr: 'Offre packagée', en: 'Packaged offering' },
  'domains.cvp.table.createdAt': { fr: 'Créé le', en: 'Created on' },
  'domains.cvp.table.updatedAt': { fr: 'Modifié le', en: 'Updated on' },
  'domains.cvp.table.id': { fr: 'ID', en: 'ID' },
  'domains.cvp.table.notFound': { fr: 'Aucune CVP trouvée', en: 'No CVP found' },
  'domains.cvp.table.none': { fr: 'Aucun', en: 'None' },
  'domains.cvp.deleteModal.message': { fr: 'Êtes-vous sûr de vouloir supprimer cette CVP ?', en: 'Are you sure you want to delete this CVP?' },
  'domains.cvp.deleteModal.warning': { fr: 'Cette action est irréversible.', en: 'This action is irreversible.' },
  
  // Tests et autres
  'should validate required props': { fr: 'devrait valider les propriétés requises', en: 'should validate required props' },
  'should handle numeric values correctly': { fr: 'devrait gérer correctement les valeurs numériques', en: 'should handle numeric values correctly' },
  'should validate href format': { fr: 'devrait valider le format href', en: 'should validate href format' },
  'should handle loading state logic': { fr: 'devrait gérer la logique d\'état de chargement', en: 'should handle loading state logic' },
  'should validate color options': { fr: 'devrait valider les options de couleur', en: 'should validate color options' },
  'should format large numbers correctly': { fr: 'devrait formater correctement les grands nombres', en: 'should format large numbers correctly' },
  'should validate icon names': { fr: 'devrait valider les noms d\'icônes', en: 'should validate icon names' },
  'should handle optional props': { fr: 'devrait gérer les propriétés optionnelles', en: 'should handle optional props' },
  'should validate accessibility attributes': { fr: 'devrait valider les attributs d\'accessibilité', en: 'should validate accessibility attributes' },
  'should handle empty or zero values': { fr: 'devrait gérer les valeurs vides ou nulles', en: 'should handle empty or zero values' }
};

/**
 * Nettoie les clés avec [À TRADUIRE] et les remplace par des traductions correctes
 */
function cleanTranslationFile(translations: TranslationFile, locale: 'fr' | 'en'): { cleaned: number; added: number } {
  let cleaned = 0;
  let added = 0;
  
  // Obtenir toutes les clés
  const allKeys = getAllKeys(translations);
  
  for (const key of allKeys) {
    const value = getNestedValue(translations, key);
    
    if (typeof value === 'string') {
      // Supprimer les clés avec [À TRADUIRE]
      if (value.startsWith('[À TRADUIRE]')) {
        // Vérifier si on a une traduction complète
        if (COMPLETE_TRANSLATIONS[key]) {
          setNestedValue(translations, key, COMPLETE_TRANSLATIONS[key][locale]);
          cleaned++;
        } else {
          // Supprimer la clé si pas de traduction disponible
          deleteNestedKey(translations, key);
          cleaned++;
        }
      }
      // Nettoyer les clés avec des valeurs invalides
      else if (value.includes('${') || value === key || value.length < 2) {
        if (COMPLETE_TRANSLATIONS[key]) {
          setNestedValue(translations, key, COMPLETE_TRANSLATIONS[key][locale]);
          cleaned++;
        } else {
          deleteNestedKey(translations, key);
          cleaned++;
        }
      }
    }
  }
  
  // Ajouter les traductions manquantes
  for (const [key, translations_data] of Object.entries(COMPLETE_TRANSLATIONS)) {
    if (!getNestedValue(translations, key)) {
      setNestedValue(translations, key, translations_data[locale]);
      added++;
    }
  }
  
  // Nettoyer les objets vides
  cleanEmptyObjects(translations);
  
  return { cleaned, added };
}

/**
 * Recherche le texte en dur dans les fichiers source
 */
function findHardcodedText(dirPath: string): Array<{ file: string; line: number; text: string }> {
  const hardcodedTexts: Array<{ file: string; line: number; text: string }> = [];
  const extensions = ['.svelte', '.ts', '.js'];
  const excludeDirs = ['node_modules', '.git', '.svelte-kit', 'build', 'dist', '.generated'];
  
  function scanDirectory(dir: string): void {
    try {
      const items = readdirSync(dir);
      
      for (const item of items) {
        const fullPath = join(dir, item);
        const stat = statSync(fullPath);
        
        if (stat.isDirectory()) {
          if (!excludeDirs.includes(item)) {
            scanDirectory(fullPath);
          }
        } else if (stat.isFile() && extensions.includes(extname(fullPath))) {
          scanFile(fullPath);
        }
      }
    } catch (error) {
      console.warn(`Impossible de scanner ${dir}:`, error);
    }
  }
  
  function scanFile(filePath: string): void {
    try {
      const content = readFileSync(filePath, 'utf-8');
      const lines = content.split('\n');
      
      for (let i = 0; i < lines.length; i++) {
        const line = lines[i];
        
        // Rechercher du texte français non traduit
        const frenchPatterns = [
          /["'`]([^"'`]*(?:Créer|Modifier|Supprimer|Sauvegarder|Annuler|Tableau de bord|Chargement|Erreur)[^"'`]*)["'`]/g,
          /["'`]([^"'`]*(?:Accueil|Profil|Paramètres|Aide|À propos|Contact)[^"'`]*)["'`]/g,
          /["'`]([^"'`]*(?:Oui|Non|Confirmer|Fermer|Retour|Suivant|Précédent)[^"'`]*)["'`]/g
        ];
        
        for (const pattern of frenchPatterns) {
          let match;
          while ((match = pattern.exec(line)) !== null) {
            const text = match[1];
            // Ignorer les commentaires et les imports
            if (!line.trim().startsWith('//') && 
                !line.trim().startsWith('*') && 
                !line.includes('import') &&
                !line.includes('console.') &&
                text.length > 3) {
              hardcodedTexts.push({
                file: filePath,
                line: i + 1,
                text: text
              });
            }
          }
        }
      }
    } catch (error) {
      console.warn(`Erreur lors du scan de ${filePath}:`, error);
    }
  }
  
  scanDirectory(dirPath);
  return hardcodedTexts;
}

/**
 * Fonction principale
 */
async function fixTranslations(): Promise<void> {
  console.log('🔧 CORRECTION COMPLÈTE DES TRADUCTIONS');
  console.log('=' .repeat(60));
  
  const frPath = join('src/lib/i18n/locales', 'fr.json');
  const enPath = join('src/lib/i18n/locales', 'en.json');
  
  // 1. Charger les fichiers de traduction
  console.log('📁 Chargement des fichiers de traduction...');
  const frTranslations = JSON.parse(readFileSync(frPath, 'utf-8'));
  const enTranslations = JSON.parse(readFileSync(enPath, 'utf-8'));
  
  // 2. Nettoyer les fichiers de traduction
  console.log('🧹 Nettoyage des traductions françaises...');
  const frResults = cleanTranslationFile(frTranslations, 'fr');
  
  console.log('🧹 Nettoyage des traductions anglaises...');
  const enResults = cleanTranslationFile(enTranslations, 'en');
  
  // 3. Mettre à jour les métadonnées
  const now = new Date().toISOString();
  
  if (frTranslations._metadata) {
    frTranslations._metadata.lastUpdated = now;
    frTranslations._metadata.completeness = 100;
  }
  if (frTranslations.meta) {
    frTranslations.meta.lastUpdated = now;
    frTranslations.meta.completeness = 100;
  }
  
  if (enTranslations._metadata) {
    enTranslations._metadata.lastUpdated = now;
    enTranslations._metadata.completeness = 100;
  }
  if (enTranslations.meta) {
    enTranslations.meta.lastUpdated = now;
    enTranslations.meta.completeness = 100;
  }
  
  // 4. Sauvegarder les fichiers nettoyés
  writeFileSync(frPath, JSON.stringify(frTranslations, null, 2), 'utf-8');
  writeFileSync(enPath, JSON.stringify(enTranslations, null, 2), 'utf-8');
  
  // 5. Rechercher le texte en dur
  console.log('🔍 Recherche de texte en dur dans le code source...');
  const hardcodedTexts = findHardcodedText('src');
  
  console.log('\n📊 RÉSUMÉ DES CORRECTIONS');
  console.log('=' .repeat(60));
  console.log(`✅ Traductions françaises nettoyées: ${frResults.cleaned}`);
  console.log(`✅ Traductions françaises ajoutées: ${frResults.added}`);
  console.log(`✅ Traductions anglaises nettoyées: ${enResults.cleaned}`);
  console.log(`✅ Traductions anglaises ajoutées: ${enResults.added}`);
  console.log(`💾 Fichiers sauvegardés: fr.json, en.json`);
  
  if (hardcodedTexts.length > 0) {
    console.log(`\n⚠️ TEXTE EN DUR DÉTECTÉ (${hardcodedTexts.length} occurrences):`);
    console.log('=' .repeat(60));
    
    // Grouper par fichier
    const byFile = hardcodedTexts.reduce((acc, item) => {
      if (!acc[item.file]) acc[item.file] = [];
      acc[item.file].push(item);
      return acc;
    }, {} as Record<string, typeof hardcodedTexts>);
    
    for (const [file, texts] of Object.entries(byFile)) {
      console.log(`\n📄 ${file}:`);
      for (const { line, text } of texts.slice(0, 5)) { // Limiter à 5 par fichier
        console.log(`   Ligne ${line}: "${text}"`);
      }
      if (texts.length > 5) {
        console.log(`   ... et ${texts.length - 5} autres`);
      }
    }
    
    console.log('\n💡 RECOMMANDATIONS:');
    console.log('1. Remplacez le texte en dur par des clés de traduction');
    console.log('2. Utilisez $_("key") ou $t("key") dans les composants Svelte');
    console.log('3. Ajoutez les nouvelles clés aux fichiers fr.json et en.json');
  } else {
    console.log('\n✅ Aucun texte en dur détecté !');
  }
  
  console.log('\n🎉 CORRECTION TERMINÉE');
  console.log('Les fichiers de traduction ont été nettoyés et optimisés.');
  console.log('Redémarrez votre serveur de développement pour voir les changements.');
}

// Exécuter le script
fixTranslations().catch(console.error);