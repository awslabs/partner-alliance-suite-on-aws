#!/usr/bin/env tsx

/**
 * Script pour extraire tout le texte français en dur et créer les clés de traduction
 * Utilise le français comme langue de référence
 */

import { readFileSync, writeFileSync, readdirSync, statSync } from 'fs';
import { join, extname } from 'path';

interface ExtractedText {
  text: string;
  files: Array<{ file: string; line: number; context: string }>;
  suggestedKey: string;
  category: string;
}

interface TranslationStats {
  totalKeys: number;
  toTranslate: number;
  missing: number;
  complete: number;
}

/**
 * Patterns pour détecter le texte français en dur
 */
const FRENCH_PATTERNS = [
  // Texte entre guillemets avec mots français typiques
  /["'`]([^"'`]*(?:Créer|Modifier|Supprimer|Sauvegarder|Annuler|Retour|Fermer|Confirmer|Valider)[^"'`]*)["'`]/g,
  /["'`]([^"'`]*(?:Chargement|Erreur|Succès|Avertissement|Information|Attention)[^"'`]*)["'`]/g,
  /["'`]([^"'`]*(?:Tableau de bord|Accueil|Profil|Paramètres|Aide|À propos|Contact)[^"'`]*)["'`]/g,
  /["'`]([^"'`]*(?:Oui|Non|OK|Annuler|Continuer|Suivant|Précédent|Terminer)[^"'`]*)["'`]/g,
  /["'`]([^"'`]*(?:Non défini|Non spécifié|Non renseigné|Aucun|Vide|Inconnu)[^"'`]*)["'`]/g,
  /["'`]([^"'`]*(?:Entreprise|Client|Projet|Service|Produit|Offre|Référence)[^"'`]*)["'`]/g,
  /["'`]([^"'`]*(?:Nom|Titre|Description|Statut|Date|Version|Type|Catégorie)[^"'`]*)["'`]/g,
  /["'`]([^"'`]*(?:Erreur lors de|Impossible de|Échec de|Problème avec)[^"'`]*)["'`]/g,
  /["'`]([^"'`]*(?:Êtes-vous sûr|Voulez-vous|Souhaitez-vous|Confirmez-vous)[^"'`]*)["'`]/g,
  /["'`]([^"'`]*(?:Business Plan|CVP|SWOT|Matrice|Roadmap|Narrative)[^"'`]*)["'`]/g,
  // Texte avec caractères français spéciaux
  /["'`]([^"'`]*[àáâäçèéêëìíîïñòóôöùúûüÿ][^"'`]*)["'`]/g,
  // Messages d'erreur typiques
  /["'`]([^"'`]*(?:lors de l|lors du|lors des|de la|du |des |d')[^"'`]*)["'`]/g
];

/**
 * Mots à ignorer (trop génériques ou techniques)
 */
const IGNORE_PATTERNS = [
  /^[0-9]+$/,                    // Nombres purs
  /^[a-zA-Z0-9_-]{1,3}$/,       // Codes courts
  /^https?:\/\//,                // URLs
  /^[A-Z_]+$/,                   // Constantes
  /console\.|import |export /,   // Code technique
  /\$\{|\}\$|<%|%>/,            // Templates
  /^(true|false|null|undefined)$/, // Valeurs JS
  /^[A-Z][a-z]*\.[A-Z]/,        // Namespaces
  /\.(ts|js|svelte|json|md)$/,  // Extensions
  /node_modules|\.git|build/,    // Chemins techniques
];

/**
 * Catégorisation automatique des textes
 */
function categorizeText(text: string): string {
  const lowerText = text.toLowerCase();
  
  if (/créer|modifier|supprimer|sauvegarder|annuler|retour|fermer|confirmer|valider/.test(lowerText)) {
    return 'actions';
  }
  if (/chargement|erreur|succès|avertissement|information|attention/.test(lowerText)) {
    return 'states';
  }
  if (/êtes-vous sûr|voulez-vous|souhaitez-vous|confirmez-vous/.test(lowerText)) {
    return 'messages';
  }
  if (/tableau de bord|accueil|profil|paramètres|aide/.test(lowerText)) {
    return 'navigation';
  }
  if (/business plan|cvp|swot|matrice|roadmap|narrative/.test(lowerText)) {
    return 'domains';
  }
  if (/nom|titre|description|statut|date|version|type|catégorie/.test(lowerText)) {
    return 'forms';
  }
  if (/non défini|non spécifié|non renseigné|aucun|vide|inconnu/.test(lowerText)) {
    return 'states';
  }
  
  return 'misc';
}

/**
 * Génère une clé de traduction à partir du texte
 */
function generateTranslationKey(text: string, category: string): string {
  // Nettoyer le texte
  let key = text
    .toLowerCase()
    .replace(/[àáâä]/g, 'a')
    .replace(/[èéêë]/g, 'e')
    .replace(/[ìíîï]/g, 'i')
    .replace(/[òóôö]/g, 'o')
    .replace(/[ùúûü]/g, 'u')
    .replace(/[ç]/g, 'c')
    .replace(/[ñ]/g, 'n')
    .replace(/[ÿ]/g, 'y')
    .replace(/[^a-z0-9\s]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
  
  // Raccourcir si trop long
  const words = key.split(' ');
  if (words.length > 4) {
    key = words.slice(0, 4).join(' ');
  }
  
  // Convertir en camelCase
  const camelKey = words
    .map((word, index) => index === 0 ? word : word.charAt(0).toUpperCase() + word.slice(1))
    .join('');
  
  // Préfixer par catégorie
  const categoryPrefix = category === 'misc' ? 'common' : category;
  return `${categoryPrefix}.${camelKey}`;
}

/**
 * Vérifie si un texte doit être ignoré
 */
function shouldIgnoreText(text: string, context: string): boolean {
  // Ignorer les textes trop courts ou trop longs
  if (text.length < 3 || text.length > 200) {
    return true;
  }
  
  // Ignorer selon les patterns
  for (const pattern of IGNORE_PATTERNS) {
    if (pattern.test(text) || pattern.test(context)) {
      return true;
    }
  }
  
  // Ignorer les commentaires et imports
  if (context.trim().startsWith('//') || 
      context.trim().startsWith('*') || 
      context.includes('import ') ||
      context.includes('console.') ||
      context.includes('throw new') ||
      context.includes('Error(')) {
    return true;
  }
  
  return false;
}

/**
 * Extrait le texte français d'un fichier
 */
function extractFrenchFromFile(filePath: string): Array<{ text: string; line: number; context: string }> {
  const results: Array<{ text: string; line: number; context: string }> = [];
  
  try {
    const content = readFileSync(filePath, 'utf-8');
    const lines = content.split('\n');
    
    for (let lineIndex = 0; lineIndex < lines.length; lineIndex++) {
      const line = lines[lineIndex];
      
      for (const pattern of FRENCH_PATTERNS) {
        pattern.lastIndex = 0; // Reset regex
        let match;
        
        while ((match = pattern.exec(line)) !== null) {
          const text = match[1].trim();
          
          if (!shouldIgnoreText(text, line)) {
            results.push({
              text,
              line: lineIndex + 1,
              context: line.trim()
            });
          }
        }
      }
    }
  } catch (error) {
    console.warn(`Erreur lecture ${filePath}:`, error);
  }
  
  return results;
}

/**
 * Scanne tous les fichiers source
 */
function scanAllFiles(): Map<string, ExtractedText> {
  const extractedTexts = new Map<string, ExtractedText>();
  const extensions = ['.svelte', '.ts', '.js'];
  const excludeDirs = ['node_modules', '.git', '.svelte-kit', 'build', 'dist', '.generated', 'tools'];
  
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
          const fileResults = extractFrenchFromFile(fullPath);
          
          for (const result of fileResults) {
            if (extractedTexts.has(result.text)) {
              // Ajouter cette occurrence
              extractedTexts.get(result.text)!.files.push({
                file: fullPath,
                line: result.line,
                context: result.context
              });
            } else {
              // Nouvelle entrée
              const category = categorizeText(result.text);
              const suggestedKey = generateTranslationKey(result.text, category);
              
              extractedTexts.set(result.text, {
                text: result.text,
                files: [{
                  file: fullPath,
                  line: result.line,
                  context: result.context
                }],
                suggestedKey,
                category
              });
            }
          }
        }
      }
    } catch (error) {
      console.warn(`Erreur scan ${dir}:`, error);
    }
  }
  
  scanDirectory('src');
  return extractedTexts;
}

/**
 * Obtient les statistiques des traductions existantes
 */
function getTranslationStats(): { fr: TranslationStats; en: TranslationStats } {
  const frPath = join('src/lib/i18n/locales', 'fr.json');
  const enPath = join('src/lib/i18n/locales', 'en.json');
  
  const frTranslations = JSON.parse(readFileSync(frPath, 'utf-8'));
  const enTranslations = JSON.parse(readFileSync(enPath, 'utf-8'));
  
  const frKeys = getAllKeys(frTranslations);
  const enKeys = getAllKeys(enTranslations);
  
  // Analyser les clés anglaises
  let enToTranslate = 0;
  let enMissing = 0;
  
  for (const key of frKeys) {
    const enValue = getNestedValue(enTranslations, key);
    if (!enValue) {
      enMissing++;
    } else if (typeof enValue === 'string' && 
               (enValue.startsWith('[FR]') || 
                enValue.startsWith('[À TRADUIRE]') || 
                enValue === getNestedValue(frTranslations, key))) {
      enToTranslate++;
    }
  }
  
  return {
    fr: {
      totalKeys: frKeys.size,
      toTranslate: 0, // Le français est la référence
      missing: 0,
      complete: frKeys.size
    },
    en: {
      totalKeys: enKeys.size,
      toTranslate: enToTranslate,
      missing: enMissing,
      complete: enKeys.size - enToTranslate - enMissing
    }
  };
}

/**
 * Utilitaires pour les traductions imbriquées
 */
function getAllKeys(obj: any, prefix: string = ''): Set<string> {
  const keys = new Set<string>();
  
  for (const [key, value] of Object.entries(obj)) {
    if (key.startsWith('_') || key === 'meta') {
      continue;
    }
    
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
 * Ajoute les nouvelles traductions aux fichiers
 */
function addNewTranslations(extractedTexts: Map<string, ExtractedText>): { addedFr: number; addedEn: number } {
  const frPath = join('src/lib/i18n/locales', 'fr.json');
  const enPath = join('src/lib/i18n/locales', 'en.json');
  
  const frTranslations = JSON.parse(readFileSync(frPath, 'utf-8'));
  const enTranslations = JSON.parse(readFileSync(enPath, 'utf-8'));
  
  let addedFr = 0;
  let addedEn = 0;
  
  // Trier par fréquence (plus utilisé = plus prioritaire)
  const sortedTexts = Array.from(extractedTexts.entries())
    .sort(([, a], [, b]) => b.files.length - a.files.length);
  
  for (const [text, data] of sortedTexts) {
    const key = data.suggestedKey;
    
    // Vérifier si la clé existe déjà
    if (!getNestedValue(frTranslations, key)) {
      // Ajouter en français (langue de référence)
      setNestedValue(frTranslations, key, text);
      addedFr++;
      
      // Ajouter en anglais avec marqueur à traduire
      setNestedValue(enTranslations, key, `[FR] ${text}`);
      addedEn++;
    }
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
  
  return { addedFr, addedEn };
}

/**
 * Fonction principale
 */
async function extractFrenchHardcoded(): Promise<void> {
  console.log('🇫🇷 EXTRACTION DU TEXTE FRANÇAIS EN DUR');
  console.log('=' .repeat(60));
  
  // 1. Scanner tous les fichiers
  console.log('🔍 Scan des fichiers source...');
  const extractedTexts = scanAllFiles();
  
  console.log(`📊 Textes français détectés: ${extractedTexts.size}`);
  
  // 2. Afficher les statistiques par catégorie
  const categories = new Map<string, number>();
  const topTexts: Array<{ text: string; count: number; category: string }> = [];
  
  for (const [text, data] of extractedTexts) {
    categories.set(data.category, (categories.get(data.category) || 0) + 1);
    topTexts.push({ text, count: data.files.length, category: data.category });
  }
  
  topTexts.sort((a, b) => b.count - a.count);
  
  console.log('\n📋 RÉPARTITION PAR CATÉGORIE:');
  for (const [category, count] of Array.from(categories.entries()).sort((a, b) => b[1] - a[1])) {
    console.log(`   ${category}: ${count} textes`);
  }
  
  console.log('\n🔝 TEXTES LES PLUS FRÉQUENTS:');
  topTexts.slice(0, 15).forEach((item, index) => {
    console.log(`   ${index + 1}. "${item.text}" (${item.count}x) [${item.category}]`);
  });
  
  // 3. Ajouter aux fichiers de traduction
  console.log('\n📝 Ajout aux fichiers de traduction...');
  const { addedFr, addedEn } = addNewTranslations(extractedTexts);
  
  // 4. Statistiques finales
  console.log('\n📊 STATISTIQUES FINALES');
  console.log('-' .repeat(40));
  
  const stats = getTranslationStats();
  
  console.log(`🇫🇷 FRANÇAIS (langue de référence):`);
  console.log(`   Clés totales: ${stats.fr.totalKeys}`);
  console.log(`   Complètes: ${stats.fr.complete}`);
  console.log(`   Nouvelles ajoutées: ${addedFr}`);
  
  console.log(`\n🇬🇧 ANGLAIS:`);
  console.log(`   Clés totales: ${stats.en.totalKeys}`);
  console.log(`   À traduire: ${stats.en.toTranslate}`);
  console.log(`   Manquantes: ${stats.en.missing}`);
  console.log(`   Complètes: ${stats.en.complete}`);
  console.log(`   Nouvelles ajoutées: ${addedEn}`);
  
  const enCompleteness = Math.round((stats.en.complete / stats.en.totalKeys) * 100);
  console.log(`   Complétude: ${enCompleteness}%`);
  
  // 5. Exemples de clés générées
  if (addedFr > 0) {
    console.log('\n🔑 EXEMPLES DE CLÉS GÉNÉRÉES:');
    const examples = Array.from(extractedTexts.entries()).slice(0, 5);
    for (const [text, data] of examples) {
      console.log(`   "${text}" → ${data.suggestedKey}`);
    }
  }
  
  // 6. Prochaines étapes
  console.log('\n🎯 PROCHAINES ÉTAPES:');
  if (addedEn > 0) {
    console.log(`1. Traduire ${addedEn} nouvelles clés marquées [FR] en anglais`);
    console.log('2. Remplacer le texte en dur par les clés de traduction');
    console.log('3. Tester l\'application avec les nouvelles traductions');
  } else {
    console.log('✅ Aucune nouvelle clé à ajouter');
  }
  
  console.log('\n💡 COMMANDES UTILES:');
  console.log('   npx tsx translation.ts status     # Vérifier l\'état');
  console.log('   npx tsx translation.ts validate   # Valider les traductions');
  
  console.log('\n🎉 EXTRACTION TERMINÉE');
}

// Exécuter le script
extractFrenchHardcoded().catch(console.error);