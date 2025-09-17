#!/usr/bin/env tsx

/**
 * Outil unifié pour la gestion des traductions
 * Combine tous les scripts de traduction en un seul outil
 */

import { readFileSync, writeFileSync, readdirSync, statSync } from 'fs';
import { join, extname } from 'path';

interface Command {
  name: string;
  description: string;
  action: () => Promise<void>;
}

/**
 * Commandes disponibles
 */
const COMMANDS: Command[] = [
  {
    name: 'status',
    description: 'Affiche l\'état actuel des traductions avec statistiques détaillées',
    action: checkStatus
  },
  {
    name: 'extract-french',
    description: 'Extrait le texte français en dur et crée les clés de traduction',
    action: extractFrenchHardcoded
  },
  {
    name: 'auto-translate',
    description: 'Traduit automatiquement les clés marquées [FR] en anglais',
    action: autoTranslateFrench
  },
  {
    name: 'clean',
    description: 'Nettoie les fichiers de traduction (supprime [À TRADUIRE], etc.)',
    action: cleanTranslations
  },
  {
    name: 'fix-hardcoded',
    description: 'Remplace le texte en dur par des clés de traduction',
    action: fixHardcodedText
  },
  {
    name: 'migrate-priority',
    description: 'Migre automatiquement les fichiers prioritaires',
    action: migratePriorityFiles
  },
  {
    name: 'validate',
    description: 'Valide la cohérence des fichiers de traduction',
    action: validateTranslations
  },
  {
    name: 'help',
    description: 'Affiche cette aide',
    action: showHelp
  }
];

/**
 * Affiche l'aide
 */
async function showHelp(): Promise<void> {
  console.log('🛠️ OUTILS DE TRADUCTION');
  console.log('=' .repeat(50));
  console.log('\nUtilisation: npx tsx translation-tools.ts <commande>\n');
  
  console.log('Commandes disponibles:');
  COMMANDS.forEach(cmd => {
    console.log(`  ${cmd.name.padEnd(15)} ${cmd.description}`);
  });
  
  console.log('\nExemples:');
  console.log('  npx tsx translation-tools.ts status');
  console.log('  npx tsx translation-tools.ts clean');
  console.log('  npx tsx translation-tools.ts fix-hardcoded');
  
  console.log('\n📚 Documentation:');
  console.log('  - Guide complet: TRANSLATION_MIGRATION_GUIDE.md');
  console.log('  - Scripts individuels: fix-translations.ts, fix-hardcoded-text.ts');
}

/**
 * Vérifie l'état des traductions avec statistiques détaillées
 */
async function checkStatus(): Promise<void> {
  console.log('📊 ÉTAT DÉTAILLÉ DES TRADUCTIONS');
  console.log('=' .repeat(50));
  
  const frPath = join('src/lib/i18n/locales', 'fr.json');
  const enPath = join('src/lib/i18n/locales', 'en.json');
  
  try {
    const frTranslations = JSON.parse(readFileSync(frPath, 'utf-8'));
    const enTranslations = JSON.parse(readFileSync(enPath, 'utf-8'));
    
    const frKeys = getAllKeys(frTranslations);
    const enKeys = getAllKeys(enTranslations);
    
    // Analyser les traductions anglaises
    let enToTranslate = 0;
    let enMissing = 0;
    let enComplete = 0;
    
    for (const key of frKeys) {
      const enValue = getNestedValue(enTranslations, key);
      if (!enValue) {
        enMissing++;
      } else if (typeof enValue === 'string' && 
                 (enValue.startsWith('[FR]') || 
                  enValue.startsWith('[À TRADUIRE]') || 
                  enValue === getNestedValue(frTranslations, key))) {
        enToTranslate++;
      } else {
        enComplete++;
      }
    }
    
    // Analyser le texte en dur
    const hardcodedCount = countHardcodedText();
    
    console.log(`\n🇫🇷 FRANÇAIS (langue de référence):`);
    console.log(`   Clés totales: ${frKeys.size}`);
    console.log(`   Complètes: ${frKeys.size} (100%)`);
    
    console.log(`\n🇬🇧 ANGLAIS:`);
    console.log(`   Clés totales: ${enKeys.size}`);
    console.log(`   À traduire: ${enToTranslate}`);
    console.log(`   Manquantes: ${enMissing}`);
    console.log(`   Complètes: ${enComplete}`);
    
    const enCompleteness = Math.round((enComplete / frKeys.size) * 100);
    console.log(`   Complétude: ${enCompleteness}%`);
    
    console.log(`\n🔤 TEXTE EN DUR:`);
    console.log(`   Occurrences détectées: ${hardcodedCount}`);
    
    // Score global
    const translationScore = enCompleteness;
    const migrationScore = Math.max(0, 100 - Math.min(100, hardcodedCount / 10));
    const globalScore = Math.round((translationScore + migrationScore) / 2);
    
    console.log(`\n🏆 SCORES:`);
    console.log(`   Traductions: ${translationScore}%`);
    console.log(`   Migration: ${Math.round(migrationScore)}%`);
    console.log(`   Global: ${globalScore}%`);
    
    if (globalScore >= 90) {
      console.log('   ✅ Excellent ! Système mature');
    } else if (globalScore >= 70) {
      console.log('   👍 Bon ! Quelques améliorations possibles');
    } else if (globalScore >= 50) {
      console.log('   ⚠️ Moyen ! Migration en cours');
    } else {
      console.log('   🚨 Faible ! Migration prioritaire nécessaire');
    }
    
    // Recommandations
    console.log(`\n💡 RECOMMANDATIONS:`);
    if (enToTranslate > 0) {
      console.log(`   1. Traduire ${enToTranslate} clés marquées [FR]`);
    }
    if (enMissing > 0) {
      console.log(`   2. Ajouter ${enMissing} clés manquantes en anglais`);
    }
    if (hardcodedCount > 100) {
      console.log(`   3. Extraire le texte en dur: npx tsx extract-french-hardcoded.ts`);
    }
    
  } catch (error) {
    console.error('❌ Erreur lors de l\'analyse:', error);
  }
}

/**
 * Nettoie les fichiers de traduction
 */
async function cleanTranslations(): Promise<void> {
  console.log('🧹 NETTOYAGE DES TRADUCTIONS');
  console.log('=' .repeat(40));
  
  const frPath = join('src/lib/i18n/locales', 'fr.json');
  const enPath = join('src/lib/i18n/locales', 'en.json');
  
  try {
    const frTranslations = JSON.parse(readFileSync(frPath, 'utf-8'));
    const enTranslations = JSON.parse(readFileSync(enPath, 'utf-8'));
    
    let frCleaned = 0;
    let enCleaned = 0;
    
    // Nettoyer les clés françaises
    const frKeys = getAllKeys(frTranslations);
    for (const key of frKeys) {
      const value = getNestedValue(frTranslations, key);
      if (typeof value === 'string' && 
          (value.startsWith('[À TRADUIRE]') || value.startsWith('[MISSING:') || value.includes('${'))) {
        deleteNestedKey(frTranslations, key);
        frCleaned++;
      }
    }
    
    // Nettoyer les clés anglaises
    const enKeys = getAllKeys(enTranslations);
    for (const key of enKeys) {
      const value = getNestedValue(enTranslations, key);
      if (typeof value === 'string' && 
          (value.startsWith('[À TRADUIRE]') || value.startsWith('[MISSING:') || value.includes('${'))) {
        deleteNestedKey(enTranslations, key);
        enCleaned++;
      }
    }
    
    // Sauvegarder
    if (frCleaned > 0) {
      writeFileSync(frPath, JSON.stringify(frTranslations, null, 2), 'utf-8');
    }
    if (enCleaned > 0) {
      writeFileSync(enPath, JSON.stringify(enTranslations, null, 2), 'utf-8');
    }
    
    console.log(`✅ Nettoyé: ${frCleaned} clés FR, ${enCleaned} clés EN`);
    
  } catch (error) {
    console.error('❌ Erreur lors du nettoyage:', error);
  }
}

/**
 * Corrige le texte en dur
 */
async function fixHardcodedText(): Promise<void> {
  console.log('🔧 CORRECTION DU TEXTE EN DUR');
  console.log('=' .repeat(40));
  
  const replacements = [
    { pattern: /["'`]Créer["'`]/g, replacement: '$_("common.actions.create")' },
    { pattern: /["'`]Modifier["'`]/g, replacement: '$_("common.actions.edit")' },
    { pattern: /["'`]Supprimer["'`]/g, replacement: '$_("common.actions.delete")' },
    { pattern: /["'`]Sauvegarder["'`]/g, replacement: '$_("common.actions.save")' },
    { pattern: /["'`]Annuler["'`]/g, replacement: '$_("common.actions.cancel")' },
    { pattern: /["'`]Chargement\.\.\.["'`]/g, replacement: '$_("common.states.loading")' }
  ];
  
  const files = [
    'src/lib/components/ui/GenericList.svelte',
    'src/lib/components/common/ErrorAlert.svelte',
    'src/lib/components/common/LoadingSpinner.svelte'
  ];
  
  let totalReplacements = 0;
  
  for (const filePath of files) {
    try {
      let content = readFileSync(filePath, 'utf-8');
      const originalContent = content;
      let fileReplacements = 0;
      
      for (const replacement of replacements) {
        const matches = content.match(replacement.pattern);
        if (matches) {
          content = content.replace(replacement.pattern, replacement.replacement);
          fileReplacements += matches.length;
        }
      }
      
      if (fileReplacements > 0) {
        // Ajouter l'import i18n si nécessaire
        if (filePath.endsWith('.svelte') && !content.includes('import { _ }')) {
          const scriptMatch = content.match(/(<script[^>]*>)([\s\S]*?)(<\/script>)/);
          if (scriptMatch) {
            const [, openTag, scriptContent, closeTag] = scriptMatch;
            const newScriptContent = `  import { _ } from '$lib/i18n';\n${scriptContent}`;
            content = content.replace(scriptMatch[0], `${openTag}\n${newScriptContent}${closeTag}`);
          }
        }
        
        writeFileSync(filePath, content, 'utf-8');
        console.log(`✅ ${filePath.replace('src/', '')}: ${fileReplacements} remplacements`);
        totalReplacements += fileReplacements;
      }
      
    } catch (error) {
      console.log(`⚠️ Fichier non trouvé: ${filePath}`);
    }
  }
  
  console.log(`\n🎯 Total: ${totalReplacements} remplacements effectués`);
}

/**
 * Migre les fichiers prioritaires
 */
async function migratePriorityFiles(): Promise<void> {
  console.log('🚀 MIGRATION DES FICHIERS PRIORITAIRES');
  console.log('=' .repeat(40));
  
  // Cette fonction appellerait le script migrate-priority-files.ts
  console.log('Pour une migration complète, utilisez:');
  console.log('npx tsx migrate-priority-files.ts');
}

/**
 * Extrait le texte français en dur et crée les clés de traduction
 */
async function extractFrenchHardcoded(): Promise<void> {
  console.log('🇫🇷 EXTRACTION DU TEXTE FRANÇAIS');
  console.log('=' .repeat(40));
  
  console.log('Pour une extraction complète, utilisez:');
  console.log('npx tsx extract-french-hardcoded.ts');
  console.log('');
  console.log('Cette commande va:');
  console.log('- Scanner tout le code source');
  console.log('- Détecter le texte français en dur');
  console.log('- Créer automatiquement les clés de traduction');
  console.log('- Ajouter les traductions aux fichiers fr.json et en.json');
}

/**
 * Traduit automatiquement les clés marquées [FR]
 */
async function autoTranslateFrench(): Promise<void> {
  console.log('🤖 TRADUCTION AUTOMATIQUE');
  console.log('=' .repeat(40));
  
  console.log('Pour une traduction automatique complète, utilisez:');
  console.log('npx tsx auto-translate-french.ts');
  console.log('');
  console.log('Cette commande va:');
  console.log('- Analyser toutes les clés marquées [FR]');
  console.log('- Appliquer des traductions automatiques');
  console.log('- Marquer les traductions nécessitant révision');
}

/**
 * Valide les traductions
 */
async function validateTranslations(): Promise<void> {
  console.log('✅ VALIDATION DES TRADUCTIONS');
  console.log('=' .repeat(40));
  
  const frPath = join('src/lib/i18n/locales', 'fr.json');
  const enPath = join('src/lib/i18n/locales', 'en.json');
  
  try {
    const frTranslations = JSON.parse(readFileSync(frPath, 'utf-8'));
    const enTranslations = JSON.parse(readFileSync(enPath, 'utf-8'));
    
    const frKeys = getAllKeys(frTranslations);
    const enKeys = getAllKeys(enTranslations);
    
    // Analyser les traductions anglaises
    let enToTranslate = 0;
    let enMissing = 0;
    let enComplete = 0;
    const toTranslateKeys: string[] = [];
    const missingKeys: string[] = [];
    
    for (const key of frKeys) {
      const enValue = getNestedValue(enTranslations, key);
      if (!enValue) {
        enMissing++;
        missingKeys.push(key);
      } else if (typeof enValue === 'string' && 
                 (enValue.startsWith('[FR]') || 
                  enValue.startsWith('[À TRADUIRE]'))) {
        enToTranslate++;
        toTranslateKeys.push(key);
      } else {
        enComplete++;
      }
    }
    
    console.log(`\n📊 RÉSULTATS DE VALIDATION:`);
    console.log(`   🇫🇷 Clés françaises: ${frKeys.size}`);
    console.log(`   🇬🇧 Clés anglaises: ${enKeys.size}`);
    console.log(`   ✅ Complètes en anglais: ${enComplete}`);
    console.log(`   🔄 À traduire: ${enToTranslate}`);
    console.log(`   ❌ Manquantes: ${enMissing}`);
    
    const completeness = Math.round((enComplete / frKeys.size) * 100);
    console.log(`   📈 Complétude: ${completeness}%`);
    
    if (toTranslateKeys.length > 0) {
      console.log(`\n🔄 CLÉS À TRADUIRE (marquées [FR]):`);
      toTranslateKeys.slice(0, 10).forEach(key => {
        const frValue = getNestedValue(frTranslations, key);
        console.log(`   - ${key}: "${frValue}"`);
      });
      if (toTranslateKeys.length > 10) {
        console.log(`   ... et ${toTranslateKeys.length - 10} autres`);
      }
    }
    
    if (missingKeys.length > 0) {
      console.log(`\n❌ CLÉS MANQUANTES EN ANGLAIS:`);
      missingKeys.slice(0, 10).forEach(key => console.log(`   - ${key}`));
      if (missingKeys.length > 10) {
        console.log(`   ... et ${missingKeys.length - 10} autres`);
      }
    }
    
    if (enToTranslate === 0 && enMissing === 0) {
      console.log('\n🎉 TOUTES LES TRADUCTIONS SONT COMPLÈTES !');
    } else {
      console.log('\n💡 PROCHAINES ÉTAPES:');
      if (enMissing > 0) {
        console.log(`   1. Ajouter ${enMissing} clés manquantes en anglais`);
      }
      if (enToTranslate > 0) {
        console.log(`   2. Traduire ${enToTranslate} clés marquées [FR]`);
      }
    }
    
  } catch (error) {
    console.error('❌ Erreur lors de la validation:', error);
  }
}

/**
 * Utilitaires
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

function countHardcodedText(): number {
  let count = 0;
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
          count += scanFile(fullPath);
        }
      }
    } catch (error) {
      // Ignorer les erreurs
    }
  }
  
  function scanFile(filePath: string): number {
    try {
      const content = readFileSync(filePath, 'utf-8');
      const frenchPatterns = [
        /["'`]([^"'`]*(?:Créer|Modifier|Supprimer|Sauvegarder|Annuler|Tableau de bord|Chargement|Erreur)[^"'`]*)["'`]/g,
        /["'`]([^"'`]*(?:Accueil|Profil|Paramètres|Aide|À propos|Contact)[^"'`]*)["'`]/g
      ];
      
      let fileCount = 0;
      for (const pattern of frenchPatterns) {
        const matches = content.match(pattern);
        if (matches) {
          fileCount += matches.length;
        }
      }
      
      return fileCount;
    } catch (error) {
      return 0;
    }
  }
  
  scanDirectory('src');
  return count;
}

/**
 * Fonction principale
 */
async function main(): Promise<void> {
  const command = process.argv[2];
  
  if (!command) {
    await showHelp();
    return;
  }
  
  const cmd = COMMANDS.find(c => c.name === command);
  
  if (!cmd) {
    console.error(`❌ Commande inconnue: ${command}`);
    console.log('\nCommandes disponibles:');
    COMMANDS.forEach(c => console.log(`  ${c.name}`));
    return;
  }
  
  try {
    await cmd.action();
  } catch (error) {
    console.error(`❌ Erreur lors de l'exécution de ${command}:`, error);
  }
}

// Exécuter
main().catch(console.error);