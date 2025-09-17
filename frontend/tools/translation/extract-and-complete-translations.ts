#!/usr/bin/env tsx

/**
 * Script pour extraire toutes les clés de traduction utilisées dans le code
 * et identifier celles qui manquent dans les fichiers de traduction
 */

import { readFileSync, writeFileSync, readdirSync, statSync } from 'fs';
import { join, extname } from 'path';

interface ExtractedKey {
  key: string;
  file: string;
  line: number;
  context: string;
}

/**
 * Patterns pour détecter les clés de traduction
 */
const TRANSLATION_PATTERNS = [
  // Svelte patterns
  /\$_\s*\(\s*['"`]([^'"`]+)['"`]/g,
  /\$t\s*\(\s*['"`]([^'"`]+)['"`]/g,
  
  // TypeScript/JavaScript patterns
  /_\s*\(\s*['"`]([^'"`]+)['"`]/g,
  /t\s*\(\s*['"`]([^'"`]+)['"`]/g,
  /translate\s*\(\s*['"`]([^'"`]+)['"`]/g,
  
  // Template patterns
  /\{\s*\$_\s*\(\s*['"`]([^'"`]+)['"`]\s*\)\s*\}/g,
  /\{\s*\$t\s*\(\s*['"`]([^'"`]+)['"`]\s*\)\s*\}/g,
];

/**
 * Obtient tous les fichiers d'un répertoire
 */
function getAllFiles(dirPath: string, extensions: string[]): string[] {
  const files: string[] = [];
  const excludeDirs = ['node_modules', '.git', '.svelte-kit', 'build', 'dist', '.generated'];

  try {
    const items = readdirSync(dirPath);

    for (const item of items) {
      const fullPath = join(dirPath, item);
      const stat = statSync(fullPath);

      if (stat.isDirectory()) {
        if (!excludeDirs.includes(item)) {
          files.push(...getAllFiles(fullPath, extensions));
        }
      } else if (stat.isFile()) {
        const ext = extname(fullPath);
        if (extensions.includes(ext)) {
          files.push(fullPath);
        }
      }
    }
  } catch (error) {
    console.warn(`Impossible de lire le répertoire ${dirPath}:`, error);
  }

  return files;
}

/**
 * Extrait les clés de traduction d'un fichier
 */
function extractKeysFromFile(filePath: string): ExtractedKey[] {
  const keys: ExtractedKey[] = [];
  
  try {
    const content = readFileSync(filePath, 'utf-8');
    const lines = content.split('\n');

    for (let lineIndex = 0; lineIndex < lines.length; lineIndex++) {
      const line = lines[lineIndex];
      
      for (const pattern of TRANSLATION_PATTERNS) {
        pattern.lastIndex = 0; // Reset regex
        let match;
        
        while ((match = pattern.exec(line)) !== null) {
          keys.push({
            key: match[1],
            file: filePath,
            line: lineIndex + 1,
            context: line.trim()
          });
        }
      }
    }
  } catch (error) {
    console.warn(`Erreur lors de l'extraction de ${filePath}:`, error);
  }

  return keys;
}/**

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
 * Traduit automatiquement une clé anglaise vers le français
 */
function autoTranslate(key: string): string {
  const translations: Record<string, string> = {
    // Dashboard
    'dashboard.title': 'Tableau de bord',
    'dashboard.subtitle': 'Vos outils de gestion',
    'dashboard.description': 'Accédez rapidement à tous vos modules de travail',
    
    // Navigation
    'nav.home': 'Accueil',
    'nav.dashboard': 'Tableau de bord',
    'nav.portfolio': 'Portfolio',
    'nav.plan': 'Plan',
    
    // Actions communes
    'actions.create': 'Créer',
    'actions.edit': 'Modifier',
    'actions.delete': 'Supprimer',
    'actions.save': 'Sauvegarder',
    'actions.cancel': 'Annuler',
    'actions.back': 'Retour',
    'actions.close': 'Fermer',
    'actions.confirm': 'Confirmer',
    'actions.export': 'Exporter',
    'actions.import': 'Importer',
    
    // États
    'states.loading': 'Chargement...',
    'states.saving': 'Sauvegarde...',
    'states.error': 'Erreur',
    'states.success': 'Succès',
    'states.empty': 'Aucun élément',
    'states.notFound': 'Non trouvé',
    
    // Messages
    'messages.success': 'Opération réussie',
    'messages.error': 'Une erreur est survenue',
    'messages.confirm': 'Êtes-vous sûr ?',
    'messages.unsavedChanges': 'Modifications non sauvegardées',
    
    // Formulaires
    'forms.required': 'Requis',
    'forms.optional': 'Optionnel',
    'forms.invalid': 'Format invalide',
    'forms.save': 'Sauvegarder',
    'forms.cancel': 'Annuler',
    
    // Business domains
    'cvp.title': 'Customer Value Proposition',
    'cvp.create': 'Nouvelle CVP',
    'cvp.edit': 'Modifier CVP',
    
    'businessPlan.title': 'Business Plan',
    'businessPlan.create': 'Nouveau Business Plan',
    'businessPlan.edit': 'Modifier Business Plan',
    
    'swot.title': 'Analyse SWOT',
    'swot.create': 'Nouvelle Analyse SWOT',
    'swot.edit': 'Modifier Analyse SWOT',
    
    'solutionMatrix.title': 'Matrice de Solutions',
    'solutionMatrix.create': 'Nouvelle Matrice',
    'solutionMatrix.edit': 'Modifier Matrice',
    
    'customerReferences.title': 'Références Clients',
    'customerReferences.create': 'Nouvelle Référence',
    'customerReferences.edit': 'Modifier Référence',
    
    'packagedOfferings.title': 'Offres Packagées',
    'packagedOfferings.create': 'Nouvelle Offre',
    'packagedOfferings.edit': 'Modifier Offre',
    
    'apnDesignations.title': 'Désignations APN',
    'apnDesignations.create': 'Nouvelle Désignation',
    'apnDesignations.edit': 'Modifier Désignation'
  };
  
  if (translations[key]) {
    return translations[key];
  }
  
  // Traduction basée sur les patterns
  const parts = key.split('.');
  const lastPart = parts[parts.length - 1];
  
  // Traductions communes basées sur le nom de la clé
  const commonTranslations: Record<string, string> = {
    'title': 'Titre',
    'subtitle': 'Sous-titre',
    'description': 'Description',
    'name': 'Nom',
    'create': 'Créer',
    'edit': 'Modifier',
    'delete': 'Supprimer',
    'save': 'Sauvegarder',
    'cancel': 'Annuler',
    'back': 'Retour',
    'loading': 'Chargement...',
    'error': 'Erreur',
    'success': 'Succès',
    'confirm': 'Confirmer',
    'status': 'Statut',
    'actions': 'Actions',
    'settings': 'Paramètres',
    'help': 'Aide',
    'home': 'Accueil',
    'dashboard': 'Tableau de bord',
    'portfolio': 'Portfolio',
    'plan': 'Plan'
  };
  
  if (commonTranslations[lastPart]) {
    return commonTranslations[lastPart];
  }
  
  // Si aucune traduction trouvée, générer une traduction basique
  return `[À TRADUIRE] ${key}`;
}

/**
 * Fonction principale
 */
async function extractAndCompleteTranslations(): Promise<void> {
  console.log('🔍 EXTRACTION ET COMPLÉTION DES TRADUCTIONS');
  console.log('=' .repeat(60));
  
  // 1. Extraire toutes les clés utilisées dans le code
  console.log('📁 Extraction des clés du code source...');
  const files = getAllFiles('src', ['.svelte', '.ts', '.js']);
  const extractedKeys: ExtractedKey[] = [];
  
  for (const file of files) {
    const keys = extractKeysFromFile(file);
    extractedKeys.push(...keys);
  }
  
  // Dédupliquer les clés
  const uniqueKeys = Array.from(new Set(extractedKeys.map(k => k.key)));
  console.log(`🔑 Clés uniques trouvées dans le code: ${uniqueKeys.length}`);
  
  // 2. Charger les fichiers de traduction existants
  const frPath = join('src/lib/i18n/locales', 'fr.json');
  const enPath = join('src/lib/i18n/locales', 'en.json');
  
  const frTranslations = JSON.parse(readFileSync(frPath, 'utf-8'));
  const enTranslations = JSON.parse(readFileSync(enPath, 'utf-8'));
  
  // 3. Identifier les clés manquantes
  const missingInFr: string[] = [];
  const missingInEn: string[] = [];
  
  for (const key of uniqueKeys) {
    const frValue = getNestedValue(frTranslations, key);
    const enValue = getNestedValue(enTranslations, key);
    
    if (!frValue) {
      missingInFr.push(key);
    }
    if (!enValue) {
      missingInEn.push(key);
    }
  }
  
  console.log(`❌ Clés manquantes en français: ${missingInFr.length}`);
  console.log(`❌ Clés manquantes en anglais: ${missingInEn.length}`);
  
  // 4. Ajouter les traductions manquantes
  let addedFr = 0;
  let addedEn = 0;
  
  for (const key of missingInFr) {
    const translation = autoTranslate(key);
    setNestedValue(frTranslations, key, translation);
    addedFr++;
    console.log(`✅ FR ajouté: ${key} = "${translation}"`);
  }
  
  for (const key of missingInEn) {
    // Pour l'anglais, essayer de deviner ou utiliser la clé comme fallback
    const translation = key.split('.').pop() || key;
    setNestedValue(enTranslations, key, translation);
    addedEn++;
    console.log(`✅ EN ajouté: ${key} = "${translation}"`);
  }
  
  // 5. Mettre à jour les métadonnées
  const now = new Date().toISOString();
  
  if (frTranslations._metadata) {
    frTranslations._metadata.lastUpdated = now;
  }
  if (frTranslations.meta) {
    frTranslations.meta.lastUpdated = now;
  }
  
  if (enTranslations._metadata) {
    enTranslations._metadata.lastUpdated = now;
  }
  if (enTranslations.meta) {
    enTranslations.meta.lastUpdated = now;
  }
  
  // 6. Sauvegarder les fichiers
  writeFileSync(frPath, JSON.stringify(frTranslations, null, 2), 'utf-8');
  writeFileSync(enPath, JSON.stringify(enTranslations, null, 2), 'utf-8');
  
  console.log('\n📊 RÉSUMÉ');
  console.log('=' .repeat(60));
  console.log(`✅ Clés ajoutées en français: ${addedFr}`);
  console.log(`✅ Clés ajoutées en anglais: ${addedEn}`);
  console.log(`📁 Fichiers mis à jour: fr.json, en.json`);
  
  if (addedFr > 0 || addedEn > 0) {
    console.log('\n⚠️ ATTENTION:');
    console.log('Certaines traductions ont été générées automatiquement.');
    console.log('Recherchez "[À TRADUIRE]" pour les réviser manuellement.');
  }
  
  // 7. Afficher quelques exemples d'utilisation trouvés
  console.log('\n📝 EXEMPLES D\'UTILISATION TROUVÉS:');
  const examples = extractedKeys.slice(0, 10);
  for (const example of examples) {
    console.log(`   ${example.key} dans ${example.file}:${example.line}`);
    console.log(`   → ${example.context}`);
  }
}

// Exécuter le script
extractAndCompleteTranslations().catch(console.error);