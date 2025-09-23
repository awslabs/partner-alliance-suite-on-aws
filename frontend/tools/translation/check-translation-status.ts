#!/usr/bin/env tsx

/**
 * Script pour vérifier l'état actuel des traductions
 * Affiche un rapport complet sur les traductions manquantes et le texte en dur
 */

import { readFileSync, readdirSync, statSync } from 'fs';
import { join, extname } from 'path';

interface TranslationStats {
  totalKeys: number;
  missingKeys: number;
  invalidKeys: number;
  completeness: number;
}

interface HardcodedTextStats {
  totalOccurrences: number;
  fileCount: number;
  topFiles: Array<{ file: string; count: number }>;
  commonPatterns: Array<{ pattern: string; count: number }>;
}

/**
 * Obtient toutes les clés d'un objet de traduction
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

/**
 * Analyse les fichiers de traduction
 */
function analyzeTranslations(): { fr: TranslationStats; en: TranslationStats } {
  const frPath = join('src/lib/i18n/locales', 'fr.json');
  const enPath = join('src/lib/i18n/locales', 'en.json');
  
  const frTranslations = JSON.parse(readFileSync(frPath, 'utf-8'));
  const enTranslations = JSON.parse(readFileSync(enPath, 'utf-8'));
  
  const frKeys = getAllKeys(frTranslations);
  const enKeys = getAllKeys(enTranslations);
  
  // Analyser les clés françaises
  let frMissing = 0;
  let frInvalid = 0;
  
  for (const key of frKeys) {
    const value = getNestedValue(frTranslations, key);
    if (typeof value === 'string') {
      if (value.startsWith('[À TRADUIRE]') || value.startsWith('[MISSING:')) {
        frMissing++;
      } else if (value.length < 2 || value === key || value.includes('${')) {
        frInvalid++;
      }
    }
  }
  
  // Analyser les clés anglaises
  let enMissing = 0;
  let enInvalid = 0;
  
  for (const key of enKeys) {
    const value = getNestedValue(enTranslations, key);
    if (typeof value === 'string') {
      if (value.startsWith('[À TRADUIRE]') || value.startsWith('[MISSING:')) {
        enMissing++;
      } else if (value.length < 2 || value === key || value.includes('${')) {
        enInvalid++;
      }
    }
  }
  
  return {
    fr: {
      totalKeys: frKeys.size,
      missingKeys: frMissing,
      invalidKeys: frInvalid,
      completeness: Math.round(((frKeys.size - frMissing - frInvalid) / frKeys.size) * 100)
    },
    en: {
      totalKeys: enKeys.size,
      missingKeys: enMissing,
      invalidKeys: enInvalid,
      completeness: Math.round(((enKeys.size - enMissing - enInvalid) / enKeys.size) * 100)
    }
  };
}

/**
 * Obtient une valeur imbriquée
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
 * Analyse le texte en dur dans le code source
 */
function analyzeHardcodedText(): HardcodedTextStats {
  const hardcodedTexts: Array<{ file: string; text: string }> = [];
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
      // Ignorer les erreurs de lecture
    }
  }
  
  function scanFile(filePath: string): void {
    try {
      const content = readFileSync(filePath, 'utf-8');
      const lines = content.split('\n');
      
      for (let i = 0; i < lines.length; i++) {
        const line = lines[i];
        
        // Patterns pour détecter le texte français
        const frenchPatterns = [
          /["'`]([^"'`]*(?:Créer|Modifier|Supprimer|Sauvegarder|Annuler|Tableau de bord|Chargement|Erreur)[^"'`]*)["'`]/g,
          /["'`]([^"'`]*(?:Accueil|Profil|Paramètres|Aide|À propos|Contact)[^"'`]*)["'`]/g,
          /["'`]([^"'`]*(?:Oui|Non|Confirmer|Fermer|Retour|Suivant|Précédent)[^"'`]*)["'`]/g,
          /["'`]([^"'`]*(?:Non défini|Non spécifié|Non renseigné)[^"'`]*)["'`]/g
        ];
        
        for (const pattern of frenchPatterns) {
          let match;
          while ((match = pattern.exec(line)) !== null) {
            const text = match[1];
            if (!line.trim().startsWith('//') && 
                !line.trim().startsWith('*') && 
                !line.includes('import') &&
                !line.includes('console.') &&
                text.length > 3) {
              hardcodedTexts.push({ file: filePath, text });
            }
          }
        }
      }
    } catch (error) {
      // Ignorer les erreurs de lecture
    }
  }
  
  scanDirectory('src');
  
  // Analyser les résultats
  const fileCount = new Set(hardcodedTexts.map(item => item.file)).size;
  
  // Compter par fichier
  const fileCounts = hardcodedTexts.reduce((acc, item) => {
    acc[item.file] = (acc[item.file] || 0) + 1;
    return acc;
  }, {} as Record<string, number>);
  
  const topFiles = Object.entries(fileCounts)
    .sort(([, a], [, b]) => b - a)
    .slice(0, 10)
    .map(([file, count]) => ({ file, count }));
  
  // Compter les patterns communs
  const patternCounts = hardcodedTexts.reduce((acc, item) => {
    acc[item.text] = (acc[item.text] || 0) + 1;
    return acc;
  }, {} as Record<string, number>);
  
  const commonPatterns = Object.entries(patternCounts)
    .sort(([, a], [, b]) => b - a)
    .slice(0, 10)
    .map(([pattern, count]) => ({ pattern, count }));
  
  return {
    totalOccurrences: hardcodedTexts.length,
    fileCount,
    topFiles,
    commonPatterns
  };
}

/**
 * Génère un rapport de progression
 */
function generateProgressReport(): void {
  
  // 1. Analyser les fichiers de traduction
  
  const translationStats = analyzeTranslations();
  
  
  
  // 2. Analyser le texte en dur
  
  const hardcodedStats = analyzeHardcodedText();
  
  
  hardcodedStats.topFiles.forEach((item, index) => {
  });
  
  hardcodedStats.commonPatterns.forEach((item, index) => {
  });
  
  // 3. Recommandations
  
  if (translationStats.fr.completeness < 95 || translationStats.en.completeness < 95) {
  } else {
  }
  
  if (hardcodedStats.totalOccurrences > 100) {
  } else if (hardcodedStats.totalOccurrences > 0) {
  } else {
  }
  
  // 4. Score global
  
  const translationScore = Math.min(translationStats.fr.completeness, translationStats.en.completeness);
  const hardcodedScore = Math.max(0, 100 - Math.min(100, hardcodedStats.totalOccurrences / 10));
  const globalScore = Math.round((translationScore + hardcodedScore) / 2);
  
  
  if (globalScore >= 90) {
  } else if (globalScore >= 70) {
  } else if (globalScore >= 50) {
  } else {
  }
  
}

// Exécuter le rapport
generateProgressReport();