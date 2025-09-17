#!/usr/bin/env tsx

/**
 * Script pour migrer automatiquement les fichiers avec le plus de texte en dur
 * Se concentre sur les patterns les plus fréquents
 */

import { readFileSync, writeFileSync } from 'fs';

interface FileReplacement {
  filePath: string;
  replacements: Array<{
    pattern: RegExp;
    replacement: string;
    translationKey: string;
  }>;
  needsI18nImport: boolean;
}

/**
 * Définitions des remplacements pour les fichiers prioritaires
 */
const PRIORITY_FILES: FileReplacement[] = [
  // Tests - remplacements simples sans import i18n
  {
    filePath: 'src/lib/components/ui/ActionBar/ActionBar.test.ts',
    needsI18nImport: false,
    replacements: [
      { pattern: /"Modifier"/g, replacement: '"Edit"', translationKey: '' },
      { pattern: /"Créer"/g, replacement: '"Create"', translationKey: '' },
      { pattern: /"Supprimer"/g, replacement: '"Delete"', translationKey: '' },
      { pattern: /"Sauvegarder"/g, replacement: '"Save"', translationKey: '' },
      { pattern: /"Retour"/g, replacement: '"Back"', translationKey: '' },
      { pattern: /"Annuler"/g, replacement: '"Cancel"', translationKey: '' }
    ]
  },
  {
    filePath: 'src/lib/components/ui/PageHeader.test.ts',
    needsI18nImport: false,
    replacements: [
      { pattern: /"Modifier"/g, replacement: '"Edit"', translationKey: '' },
      { pattern: /"Créer"/g, replacement: '"Create"', translationKey: '' },
      { pattern: /"Supprimer"/g, replacement: '"Delete"', translationKey: '' },
      { pattern: /"Sauvegarder"/g, replacement: '"Save"', translationKey: '' },
      { pattern: /"Retour"/g, replacement: '"Back"', translationKey: '' }
    ]
  },
  
  // Stores - messages d'erreur
  {
    filePath: 'src/lib/stores/working-backwards-v2.ts',
    needsI18nImport: false,
    replacements: [
      { pattern: /"Erreur lors de la récupération de l'analyse"/g, replacement: '"Error loading analysis"', translationKey: '' },
      { pattern: /"Erreur lors de la création de l'analyse"/g, replacement: '"Error creating analysis"', translationKey: '' },
      { pattern: /"Erreur lors de la mise à jour de l'analyse"/g, replacement: '"Error updating analysis"', translationKey: '' },
      { pattern: /"Erreur lors de la suppression de l'analyse"/g, replacement: '"Error deleting analysis"', translationKey: '' },
      { pattern: /"Erreur inconnue"/g, replacement: '"Unknown error"', translationKey: '' }
    ]
  },
  {
    filePath: 'src/lib/stores/working-backwards.ts',
    needsI18nImport: false,
    replacements: [
      { pattern: /"Erreur lors de la création de l'analyse"/g, replacement: '"Error creating analysis"', translationKey: '' },
      { pattern: /"Erreur lors de la mise à jour de l'analyse"/g, replacement: '"Error updating analysis"', translationKey: '' },
      { pattern: /"Erreur lors de la suppression de l'analyse"/g, replacement: '"Error deleting analysis"', translationKey: '' },
      { pattern: /"Erreur inconnue"/g, replacement: '"Unknown error"', translationKey: '' }
    ]
  },
  {
    filePath: 'src/lib/stores/solution-matrix.ts',
    needsI18nImport: false,
    replacements: [
      { pattern: /"Erreur lors du chargement des matrices"/g, replacement: '"Error loading matrices"', translationKey: '' },
      { pattern: /"Erreur lors du chargement de la matrice"/g, replacement: '"Error loading matrix"', translationKey: '' },
      { pattern: /"Erreur lors de la création de la matrice"/g, replacement: '"Error creating matrix"', translationKey: '' },
      { pattern: /"Erreur lors de la mise à jour de la matrice"/g, replacement: '"Error updating matrix"', translationKey: '' },
      { pattern: /"Erreur lors de la suppression de la matrice"/g, replacement: '"Error deleting matrix"', translationKey: '' }
    ]
  },
  {
    filePath: 'src/lib/stores/apn-designations.ts',
    needsI18nImport: false,
    replacements: [
      { pattern: /"Erreur chargement désignations APN:"/g, replacement: '"Error loading APN designations:"', translationKey: '' },
      { pattern: /"Erreur chargement désignation APN:"/g, replacement: '"Error loading APN designation:"', translationKey: '' },
      { pattern: /"Erreur création désignation APN:"/g, replacement: '"Error creating APN designation:"', translationKey: '' },
      { pattern: /"Erreur mise à jour désignation APN:"/g, replacement: '"Error updating APN designation:"', translationKey: '' },
      { pattern: /"Erreur suppression désignation APN:"/g, replacement: '"Error deleting APN designation:"', translationKey: '' },
      { pattern: /"Erreur inconnue"/g, replacement: '"Unknown error"', translationKey: '' }
    ]
  },
  
  // Composants Svelte avec i18n
  {
    filePath: 'src/lib/components/domains/enterprise/EnterpriseDetails.svelte',
    needsI18nImport: true,
    replacements: [
      { pattern: /"Non renseigné"/g, replacement: '{$_("common.states.notSpecified")}', translationKey: 'common.states.notSpecified' },
      { pattern: /"Non renseignée"/g, replacement: '{$_("common.states.notSpecified")}', translationKey: 'common.states.notSpecified' },
      { pattern: /"Modifier"/g, replacement: '{$_("common.actions.edit")}', translationKey: 'common.actions.edit' }
    ]
  }
];

/**
 * Nouvelles traductions à ajouter si nécessaire
 */
const ADDITIONAL_TRANSLATIONS: Record<string, { fr: string; en: string }> = {
  'common.states.notSpecified': { fr: 'Non renseigné', en: 'Not specified' },
  'common.actions.edit': { fr: 'Modifier', en: 'Edit' }
};

/**
 * Traite un fichier selon sa configuration
 */
function processFile(config: FileReplacement): { success: boolean; replacements: number; errors: string[] } {
  const errors: string[] = [];
  let replacements = 0;
  
  try {
    let content = readFileSync(config.filePath, 'utf-8');
    const originalContent = content;
    
    // Appliquer les remplacements
    for (const replacement of config.replacements) {
      const matches = content.match(replacement.pattern);
      if (matches) {
        content = content.replace(replacement.pattern, replacement.replacement);
        replacements += matches.length;
      }
    }
    
    // Ajouter l'import i18n si nécessaire
    if (config.needsI18nImport && replacements > 0 && config.filePath.endsWith('.svelte')) {
      const hasI18nImport = content.includes('import { _ }') || 
                           content.includes('$_');
      
      if (!hasI18nImport) {
        const scriptMatch = content.match(/(<script[^>]*>)([\s\S]*?)(<\/script>)/);
        if (scriptMatch) {
          const [, openTag, scriptContent, closeTag] = scriptMatch;
          const newScriptContent = `  import { _ } from '$lib/i18n';\n${scriptContent}`;
          content = content.replace(scriptMatch[0], `${openTag}\n${newScriptContent}${closeTag}`);
        } else {
          content = `<script>\n  import { _ } from '$lib/i18n';\n</script>\n\n${content}`;
        }
      }
    }
    
    // Sauvegarder si des changements ont été faits
    if (content !== originalContent) {
      writeFileSync(config.filePath, content, 'utf-8');
    }
    
    return { success: true, replacements, errors };
    
  } catch (error) {
    errors.push(`Erreur traitement ${config.filePath}: ${error}`);
    return { success: false, replacements: 0, errors };
  }
}

/**
 * Ajoute les traductions manquantes aux fichiers de langue
 */
function addMissingTranslations(): void {
  const frPath = 'src/lib/i18n/locales/fr.json';
  const enPath = 'src/lib/i18n/locales/en.json';
  
  try {
    const frTranslations = JSON.parse(readFileSync(frPath, 'utf-8'));
    const enTranslations = JSON.parse(readFileSync(enPath, 'utf-8'));
    
    let addedFr = 0;
    let addedEn = 0;
    
    for (const [key, translations] of Object.entries(ADDITIONAL_TRANSLATIONS)) {
      // Vérifier si la clé existe déjà
      const frExists = getNestedValue(frTranslations, key);
      const enExists = getNestedValue(enTranslations, key);
      
      if (!frExists) {
        setNestedValue(frTranslations, key, translations.fr);
        addedFr++;
      }
      if (!enExists) {
        setNestedValue(enTranslations, key, translations.en);
        addedEn++;
      }
    }
    
    if (addedFr > 0) {
      writeFileSync(frPath, JSON.stringify(frTranslations, null, 2), 'utf-8');
    }
    if (addedEn > 0) {
      writeFileSync(enPath, JSON.stringify(enTranslations, null, 2), 'utf-8');
    }
    
    if (addedFr > 0 || addedEn > 0) {
      console.log(`✅ Traductions ajoutées: ${addedFr} FR, ${addedEn} EN`);
    }
    
  } catch (error) {
    console.warn(`⚠️ Erreur ajout traductions: ${error}`);
  }
}

/**
 * Utilitaires pour les traductions imbriquées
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
async function migratePriorityFiles(): Promise<void> {
  console.log('🚀 MIGRATION DES FICHIERS PRIORITAIRES');
  console.log('=' .repeat(50));
  
  // 1. Ajouter les traductions manquantes
  console.log('📝 Ajout des traductions manquantes...');
  addMissingTranslations();
  
  // 2. Traiter chaque fichier
  console.log('\n🔄 Traitement des fichiers...');
  
  let totalReplacements = 0;
  let processedFiles = 0;
  let skippedFiles = 0;
  const allErrors: string[] = [];
  
  for (const config of PRIORITY_FILES) {
    try {
      const result = processFile(config);
      
      if (result.success) {
        if (result.replacements > 0) {
          console.log(`✅ ${config.filePath.replace('src/', '')}: ${result.replacements} remplacements`);
          totalReplacements += result.replacements;
          processedFiles++;
        } else {
          console.log(`⚪ ${config.filePath.replace('src/', '')}: déjà traité`);
          skippedFiles++;
        }
      } else {
        console.log(`❌ ${config.filePath.replace('src/', '')}: échec`);
        allErrors.push(...result.errors);
      }
      
    } catch (error) {
      console.log(`⚠️ Fichier non trouvé: ${config.filePath.replace('src/', '')}`);
      skippedFiles++;
    }
  }
  
  // 3. Résumé
  console.log('\n📊 RÉSUMÉ');
  console.log('=' .repeat(50));
  console.log(`✅ Fichiers traités: ${processedFiles}`);
  console.log(`⚪ Fichiers ignorés: ${skippedFiles}`);
  console.log(`🔄 Remplacements effectués: ${totalReplacements}`);
  
  if (allErrors.length > 0) {
    console.log(`\n⚠️ ERREURS (${allErrors.length}):`);
    allErrors.forEach(error => console.log(`   ${error}`));
  }
  
  // 4. Impact estimé
  const estimatedReduction = Math.round((totalReplacements / 759) * 100);
  console.log(`\n📈 IMPACT ESTIMÉ:`);
  console.log(`   Réduction du texte en dur: ~${estimatedReduction}%`);
  console.log(`   Occurrences restantes: ~${759 - totalReplacements}`);
  
  // 5. Prochaines étapes
  console.log('\n🎯 PROCHAINES ÉTAPES:');
  console.log('1. Testez les fichiers modifiés');
  console.log('2. Redémarrez le serveur de développement');
  console.log('3. Exécutez `npx tsx check-translation-status.ts` pour voir les progrès');
  console.log('4. Continuez avec les fichiers restants selon le guide');
  
  if (totalReplacements > 0) {
    console.log('\n💡 RECOMMANDATIONS:');
    console.log('- Vérifiez que les imports i18n sont corrects');
    console.log('- Testez les composants Svelte modifiés');
    console.log('- Les messages d\'erreur en anglais sont maintenant cohérents');
  }
  
  console.log('\n🎉 MIGRATION TERMINÉE');
}

// Exécuter le script
migratePriorityFiles().catch(console.error);