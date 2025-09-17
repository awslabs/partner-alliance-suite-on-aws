#!/usr/bin/env tsx

/**
 * Script pour remplacer le texte en dur par des clés de traduction
 * Se concentre sur les textes les plus fréquents et importants
 */

import { readFileSync, writeFileSync } from 'fs';
import { join } from 'path';

interface HardcodedReplacement {
  pattern: RegExp;
  replacement: string;
  translationKey: string;
  frTranslation: string;
  enTranslation: string;
}

/**
 * Définitions des remplacements les plus importants
 */
const HARDCODED_REPLACEMENTS: HardcodedReplacement[] = [
  // Actions communes
  {
    pattern: /["'`]Créer["'`]/g,
    replacement: '$_("common.actions.create")',
    translationKey: 'common.actions.create',
    frTranslation: 'Créer',
    enTranslation: 'Create'
  },
  {
    pattern: /["'`]Modifier["'`]/g,
    replacement: '$_("common.actions.edit")',
    translationKey: 'common.actions.edit',
    frTranslation: 'Modifier',
    enTranslation: 'Edit'
  },
  {
    pattern: /["'`]Supprimer["'`]/g,
    replacement: '$_("common.actions.delete")',
    translationKey: 'common.actions.delete',
    frTranslation: 'Supprimer',
    enTranslation: 'Delete'
  },
  {
    pattern: /["'`]Sauvegarder["'`]/g,
    replacement: '$_("common.actions.save")',
    translationKey: 'common.actions.save',
    frTranslation: 'Sauvegarder',
    enTranslation: 'Save'
  },
  {
    pattern: /["'`]Annuler["'`]/g,
    replacement: '$_("common.actions.cancel")',
    translationKey: 'common.actions.cancel',
    frTranslation: 'Annuler',
    enTranslation: 'Cancel'
  },
  {
    pattern: /["'`]Retour["'`]/g,
    replacement: '$_("common.actions.back")',
    translationKey: 'common.actions.back',
    frTranslation: 'Retour',
    enTranslation: 'Back'
  },
  {
    pattern: /["'`]Fermer["'`]/g,
    replacement: '$_("common.actions.close")',
    translationKey: 'common.actions.close',
    frTranslation: 'Fermer',
    enTranslation: 'Close'
  },
  {
    pattern: /["'`]Confirmer["'`]/g,
    replacement: '$_("common.actions.confirm")',
    translationKey: 'common.actions.confirm',
    frTranslation: 'Confirmer',
    enTranslation: 'Confirm'
  },

  // États
  {
    pattern: /["'`]Chargement\.\.\.["'`]/g,
    replacement: '$_("common.states.loading")',
    translationKey: 'common.states.loading',
    frTranslation: 'Chargement...',
    enTranslation: 'Loading...'
  },
  {
    pattern: /["'`]Chargement en cours["'`]/g,
    replacement: '$_("common.states.loading")',
    translationKey: 'common.states.loading',
    frTranslation: 'Chargement...',
    enTranslation: 'Loading...'
  },
  {
    pattern: /["'`]Erreur["'`]/g,
    replacement: '$_("common.states.error")',
    translationKey: 'common.states.error',
    frTranslation: 'Erreur',
    enTranslation: 'Error'
  },

  // Navigation
  {
    pattern: /["'`]Tableau de bord["'`]/g,
    replacement: '$_("navigation.main.dashboard")',
    translationKey: 'navigation.main.dashboard',
    frTranslation: 'Tableau de bord',
    enTranslation: 'Dashboard'
  },
  {
    pattern: /["'`]Accueil["'`]/g,
    replacement: '$_("navigation.menu.home")',
    translationKey: 'navigation.menu.home',
    frTranslation: 'Accueil',
    enTranslation: 'Home'
  },

  // Messages d'erreur courants
  {
    pattern: /["'`]Non définie?["'`]/g,
    replacement: '$_("common.states.notDefined")',
    translationKey: 'common.states.notDefined',
    frTranslation: 'Non défini',
    enTranslation: 'Not defined'
  },
  {
    pattern: /["'`]Non renseignée?["'`]/g,
    replacement: '$_("common.states.notSpecified")',
    translationKey: 'common.states.notSpecified',
    frTranslation: 'Non renseigné',
    enTranslation: 'Not specified'
  },
  {
    pattern: /["'`]Non spécifiée?["'`]/g,
    replacement: '$_("common.states.notSpecified")',
    translationKey: 'common.states.notSpecified',
    frTranslation: 'Non spécifié',
    enTranslation: 'Not specified'
  },

  // Messages d'erreur avec contexte
  {
    pattern: /["'`]Erreur de connexion["'`]/g,
    replacement: '$_("common.messages.networkError")',
    translationKey: 'common.messages.networkError',
    frTranslation: 'Erreur de connexion réseau',
    enTranslation: 'Network connection error'
  },
  {
    pattern: /["'`]Erreur de connexion réseau["'`]/g,
    replacement: '$_("common.messages.networkError")',
    translationKey: 'common.messages.networkError',
    frTranslation: 'Erreur de connexion réseau',
    enTranslation: 'Network connection error'
  },
  {
    pattern: /["'`]Erreur serveur["'`]/g,
    replacement: '$_("common.messages.serverError")',
    translationKey: 'common.messages.serverError',
    frTranslation: 'Erreur serveur',
    enTranslation: 'Server error'
  },
  {
    pattern: /["'`]Erreur inconnue["'`]/g,
    replacement: '$_("common.messages.unknownError")',
    translationKey: 'common.messages.unknownError',
    frTranslation: 'Erreur inconnue',
    enTranslation: 'Unknown error'
  }
];

/**
 * Nouvelles traductions à ajouter
 */
const NEW_TRANSLATIONS: Record<string, { fr: string; en: string }> = {
  'common.states.notDefined': { fr: 'Non défini', en: 'Not defined' },
  'common.states.notSpecified': { fr: 'Non spécifié', en: 'Not specified' },
  'common.messages.unknownError': { fr: 'Erreur inconnue', en: 'Unknown error' }
};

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
 * Traite un fichier pour remplacer le texte en dur
 */
function processFile(filePath: string): { replacements: number; errors: string[] } {
  let replacements = 0;
  const errors: string[] = [];
  
  try {
    let content = readFileSync(filePath, 'utf-8');
    const originalContent = content;
    
    // Vérifier si le fichier utilise déjà l'i18n
    const hasI18nImport = content.includes('import { _ }') || 
                         content.includes('import { t }') ||
                         content.includes('$_') ||
                         content.includes('$t');
    
    // Appliquer les remplacements
    for (const replacement of HARDCODED_REPLACEMENTS) {
      const matches = content.match(replacement.pattern);
      if (matches) {
        content = content.replace(replacement.pattern, replacement.replacement);
        replacements += matches.length;
      }
    }
    
    // Ajouter l'import i18n si nécessaire et s'il y a eu des remplacements
    if (replacements > 0 && !hasI18nImport && filePath.endsWith('.svelte')) {
      // Chercher la section script
      const scriptMatch = content.match(/(<script[^>]*>)([\s\S]*?)(<\/script>)/);
      if (scriptMatch) {
        const [, openTag, scriptContent, closeTag] = scriptMatch;
        
        // Ajouter l'import au début du script
        const newScriptContent = `  import { _ } from '$lib/i18n';\n${scriptContent}`;
        content = content.replace(scriptMatch[0], `${openTag}\n${newScriptContent}${closeTag}`);
      } else {
        // Ajouter une section script si elle n'existe pas
        content = `<script>\n  import { _ } from '$lib/i18n';\n</script>\n\n${content}`;
      }
    }
    
    // Sauvegarder seulement si des changements ont été faits
    if (content !== originalContent) {
      writeFileSync(filePath, content, 'utf-8');
    }
    
  } catch (error) {
    errors.push(`Erreur traitement ${filePath}: ${error}`);
  }
  
  return { replacements, errors };
}

/**
 * Ajoute les nouvelles traductions aux fichiers de langue
 */
function addNewTranslations(): void {
  const frPath = join('src/lib/i18n/locales', 'fr.json');
  const enPath = join('src/lib/i18n/locales', 'en.json');
  
  // Charger les fichiers existants
  const frTranslations = JSON.parse(readFileSync(frPath, 'utf-8'));
  const enTranslations = JSON.parse(readFileSync(enPath, 'utf-8'));
  
  let addedFr = 0;
  let addedEn = 0;
  
  // Ajouter les nouvelles traductions
  for (const [key, translations] of Object.entries(NEW_TRANSLATIONS)) {
    if (!getNestedValue(frTranslations, key)) {
      setNestedValue(frTranslations, key, translations.fr);
      addedFr++;
    }
    if (!getNestedValue(enTranslations, key)) {
      setNestedValue(enTranslations, key, translations.en);
      addedEn++;
    }
  }
  
  // Sauvegarder si des ajouts ont été faits
  if (addedFr > 0) {
    writeFileSync(frPath, JSON.stringify(frTranslations, null, 2), 'utf-8');
  }
  if (addedEn > 0) {
    writeFileSync(enPath, JSON.stringify(enTranslations, null, 2), 'utf-8');
  }
  
  console.log(`✅ Nouvelles traductions ajoutées: ${addedFr} FR, ${addedEn} EN`);
}

/**
 * Fonction principale
 */
async function fixHardcodedText(): Promise<void> {
  console.log('🔧 REMPLACEMENT DU TEXTE EN DUR');
  console.log('=' .repeat(50));
  
  // 1. Ajouter les nouvelles traductions
  console.log('📝 Ajout des nouvelles traductions...');
  addNewTranslations();
  
  // 2. Traiter les fichiers les plus importants
  const importantFiles = [
    // Composants UI principaux
    'src/lib/components/ui/ActionBar/ActionBar.svelte',
    'src/lib/components/ui/PageHeader.svelte',
    'src/lib/components/ui/GenericList.svelte',
    
    // Composants de navigation
    'src/lib/components/layout/Sidebar.svelte',
    
    // Composants d'erreur et de chargement
    'src/lib/components/common/ErrorAlert.svelte',
    'src/lib/components/common/LoadingSpinner.svelte',
    'src/lib/components/common/EnhancedErrorAlert.svelte',
    'src/lib/components/common/EnhancedLoadingSpinner.svelte',
    
    // Pages principales
    'src/routes/dashboard/+page.svelte',
    'src/routes/dashboard/enterprise/+page.svelte',
    'src/routes/dashboard/enterprise/edit/+page.svelte',
    'src/routes/dashboard/enterprise/setup/+page.svelte'
  ];
  
  let totalReplacements = 0;
  let processedFiles = 0;
  const allErrors: string[] = [];
  
  console.log('🔄 Traitement des fichiers prioritaires...');
  
  for (const filePath of importantFiles) {
    try {
      const fullPath = join(filePath);
      const result = processFile(fullPath);
      
      if (result.replacements > 0) {
        console.log(`✅ ${filePath}: ${result.replacements} remplacements`);
        totalReplacements += result.replacements;
        processedFiles++;
      }
      
      allErrors.push(...result.errors);
    } catch (error) {
      console.log(`⚠️ Fichier non trouvé: ${filePath}`);
    }
  }
  
  console.log('\n📊 RÉSUMÉ');
  console.log('=' .repeat(50));
  console.log(`✅ Fichiers traités: ${processedFiles}`);
  console.log(`✅ Remplacements effectués: ${totalReplacements}`);
  
  if (allErrors.length > 0) {
    console.log(`\n⚠️ ERREURS (${allErrors.length}):`);
    allErrors.forEach(error => console.log(`   ${error}`));
  }
  
  if (totalReplacements > 0) {
    console.log('\n💡 PROCHAINES ÉTAPES:');
    console.log('1. Vérifiez que les imports i18n ont été ajoutés correctement');
    console.log('2. Testez les composants modifiés');
    console.log('3. Redémarrez le serveur de développement');
    console.log('4. Traitez les fichiers restants progressivement');
  } else {
    console.log('\n✅ Aucun remplacement nécessaire dans les fichiers prioritaires');
  }
  
  console.log('\n🎯 FICHIERS RESTANTS À TRAITER:');
  console.log('- Composants de domaines (CVP, Business Plan, etc.)');
  console.log('- Services et stores');
  console.log('- Pages spécifiques');
  console.log('- Tests (optionnel)');
  
  console.log('\n🎉 TRAITEMENT TERMINÉ');
}

// Exécuter le script
fixHardcodedText().catch(console.error);