#!/usr/bin/env node

/**
 * Script de diagnostic et correction du système de traduction i18n
 * Identifie et corrige les problèmes de consolidation des traductions
 */

import { readFileSync, writeFileSync, existsSync, readdirSync } from 'fs';
import { join, dirname } from 'path';
import { fileURLToPath } from 'url';

// Configuration des chemins
const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);
const localesDir = join(__dirname, '..', 'locales');
const frontendDir = join(__dirname, '..', '..', '..');

interface DiagnosticResult {
  issue: string;
  severity: 'error' | 'warning' | 'info';
  description: string;
  solution?: string;
}

interface TranslationFile {
  [key: string]: any;
}

class I18nDiagnostic {
  private results: DiagnosticResult[] = [];

  /**
   * Lance le diagnostic complet
   */
  async runDiagnostic(): Promise<DiagnosticResult[]> {
    console.log('🔍 Diagnostic du système i18n...\n');

    // 1. Vérifier la structure des fichiers
    this.checkFileStructure();

    // 2. Vérifier le contenu des traductions
    this.checkTranslationContent();

    // 3. Vérifier l'assemblage
    this.checkAssemblySystem();

    // 4. Vérifier l'intégration svelte-i18n
    this.checkSvelteI18nIntegration();

    // 5. Afficher les résultats
    this.displayResults();

    return this.results;
  }

  /**
   * Applique les corrections automatiques
   */
  async applyFixes(): Promise<void> {
    console.log('\n🔧 Application des corrections...\n');

    // 1. Créer un système d'assemblage simplifié
    this.createSimplifiedAssembly();

    // 2. Corriger l'intégration svelte-i18n
    this.fixSvelteI18nIntegration();

    // 3. Créer un fichier de test
    this.createTestFile();

    console.log('✅ Corrections appliquées avec succès !');
  }

  private checkFileStructure(): void {
    console.log('📁 Vérification de la structure des fichiers...');

    const languages = ['fr', 'en'];
    const expectedDomains = [
      'common', 'navigation', 'dashboard', 'businessPlan', 
      'swot', 'cvp', 'solutionMatrix', 'customerReferences',
      'packagedOfferings', 'apnDesignations', 'enterprise', 'narratives'
    ];

    for (const lang of languages) {
      const langDir = join(localesDir, lang);
      
      if (!existsSync(langDir)) {
        this.addResult({
          issue: `missing_language_directory`,
          severity: 'error',
          description: `Répertoire manquant: ${langDir}`,
          solution: `Créer le répertoire ${lang}/`
        });
        continue;
      }

      // Vérifier les domaines
      for (const domain of expectedDomains) {
        const domainFile = join(langDir, `${domain}.json`);
        
        if (!existsSync(domainFile)) {
          this.addResult({
            issue: `missing_domain_file`,
            severity: 'warning',
            description: `Fichier manquant: ${lang}/${domain}.json`
          });
        } else {
          // Vérifier la validité JSON
          try {
            const content = readFileSync(domainFile, 'utf-8');
            JSON.parse(content);
          } catch (error) {
            this.addResult({
              issue: `invalid_json`,
              severity: 'error',
              description: `JSON invalide dans ${lang}/${domain}.json: ${error}`,
              solution: 'Corriger la syntaxe JSON'
            });
          }
        }
      }
    }
  }

  private checkTranslationContent(): void {
    console.log('📝 Vérification du contenu des traductions...');

    const languages = ['fr', 'en'];
    
    for (const lang of languages) {
      const langDir = join(localesDir, lang);
      
      if (!existsSync(langDir)) continue;

      const files = readdirSync(langDir).filter(f => f.endsWith('.json'));
      
      for (const file of files) {
        const filePath = join(langDir, file);
        const domain = file.replace('.json', '');
        
        try {
          const content = readFileSync(filePath, 'utf-8');
          const translations = JSON.parse(content);
          
          // Vérifier que le contenu n'est pas vide
          if (Object.keys(translations).length === 0) {
            this.addResult({
              issue: `empty_translation_file`,
              severity: 'warning',
              description: `Fichier vide: ${lang}/${file}`
            });
          }

          // Vérifier la structure pour dashboard
          if (domain === 'dashboard') {
            this.checkDashboardStructure(translations, lang);
          }

        } catch (error) {
          this.addResult({
            issue: `read_error`,
            severity: 'error',
            description: `Erreur de lecture ${lang}/${file}: ${error}`
          });
        }
      }
    }
  }

  private checkDashboardStructure(translations: any, lang: string): void {
    const expectedKeys = [
      'hero.title',
      'hero.description',
      'stats.businessPlans',
      'stats.customerReferences'
    ];

    for (const keyPath of expectedKeys) {
      const keys = keyPath.split('.');
      let current = translations;
      
      for (const key of keys) {
        if (!current || typeof current !== 'object' || !(key in current)) {
          this.addResult({
            issue: `missing_dashboard_key`,
            severity: 'error',
            description: `Clé manquante dans dashboard (${lang}): ${keyPath}`,
            solution: `Ajouter la clé ${keyPath} dans ${lang}/dashboard.json`
          });
          break;
        }
        current = current[key];
      }
    }
  }

  private checkAssemblySystem(): void {
    console.log('🔧 Vérification du système d\'assemblage...');

    const assemblyFile = join(localesDir, 'index.ts');
    
    if (!existsSync(assemblyFile)) {
      this.addResult({
        issue: `missing_assembly_file`,
        severity: 'error',
        description: 'Fichier d\'assemblage manquant: locales/index.ts',
        solution: 'Créer un système d\'assemblage simplifié'
      });
      return;
    }

    // Vérifier le contenu du fichier d'assemblage
    try {
      const content = readFileSync(assemblyFile, 'utf-8');
      
      // Vérifier si le système est trop complexe
      if (content.includes('TranslationAssembler') && content.length > 5000) {
        this.addResult({
          issue: `overly_complex_assembly`,
          severity: 'warning',
          description: 'Système d\'assemblage trop complexe',
          solution: 'Simplifier le système d\'assemblage'
        });
      }

      // Vérifier les imports dynamiques
      if (content.includes('import(`./${language}/${domain}.json`)')) {
        this.addResult({
          issue: `dynamic_import_issue`,
          severity: 'error',
          description: 'Les imports dynamiques peuvent ne pas fonctionner correctement',
          solution: 'Utiliser des imports statiques'
        });
      }

    } catch (error) {
      this.addResult({
        issue: `assembly_read_error`,
        severity: 'error',
        description: `Erreur de lecture du fichier d'assemblage: ${error}`
      });
    }
  }

  private checkSvelteI18nIntegration(): void {
    console.log('🔗 Vérification de l\'intégration svelte-i18n...');

    const i18nIndexFile = join(__dirname, '..', 'index.ts');
    
    if (!existsSync(i18nIndexFile)) {
      this.addResult({
        issue: `missing_i18n_index`,
        severity: 'error',
        description: 'Fichier d\'index i18n manquant'
      });
      return;
    }

    try {
      const content = readFileSync(i18nIndexFile, 'utf-8');
      
      // Vérifier la complexité
      if (content.length > 10000) {
        this.addResult({
          issue: `overly_complex_i18n_setup`,
          severity: 'warning',
          description: 'Configuration i18n trop complexe',
          solution: 'Simplifier la configuration'
        });
      }

    } catch (error) {
      this.addResult({
        issue: `i18n_integration_error`,
        severity: 'error',
        description: `Erreur d'intégration i18n: ${error}`
      });
    }
  }

  private createSimplifiedAssembly(): void {
    console.log('📦 Création d\'un système d\'assemblage simplifié...');

    const assemblyContent = `/**
 * Système d'assemblage simplifié des traductions i18n
 * Assemble statiquement toutes les traductions pour svelte-i18n
 */

// Imports statiques de toutes les traductions
import frCommon from './fr/common.json';
import frNavigation from './fr/navigation.json';
import frDashboard from './fr/dashboard.json';
import frBusinessPlan from './fr/businessPlan.json';
import frSwot from './fr/swot.json';
import frCvp from './fr/cvp.json';
import frSolutionMatrix from './fr/solutionMatrix.json';
import frCustomerReferences from './fr/customerReferences.json';
import frPackagedOfferings from './fr/packagedOfferings.json';
import frApnDesignations from './fr/apnDesignations.json';
import frEnterprise from './fr/enterprise.json';
import frNarratives from './fr/narratives.json';

import enCommon from './en/common.json';
import enNavigation from './en/navigation.json';
import enDashboard from './en/dashboard.json';
import enBusinessPlan from './en/businessPlan.json';
import enSwot from './en/swot.json';
import enCvp from './en/cvp.json';
import enSolutionMatrix from './en/solutionMatrix.json';
import enCustomerReferences from './en/customerReferences.json';
import enPackagedOfferings from './en/packagedOfferings.json';
import enApnDesignations from './en/apnDesignations.json';
import enEnterprise from './en/enterprise.json';
import enNarratives from './en/narratives.json';

/**
 * Fonction pour aplatir les traductions avec préfixe domains
 */
function flattenTranslations(domainTranslations: Record<string, any>): Record<string, string> {
  const flattened: Record<string, string> = {};
  
  for (const [domain, translations] of Object.entries(domainTranslations)) {
    if (!translations || typeof translations !== 'object') continue;
    
    const flatten = (obj: any, prefix: string) => {
      for (const [key, value] of Object.entries(obj)) {
        if (key === '_metadata') continue;
        
        const fullKey = prefix ? \`\${prefix}.\${key}\` : key;
        
        if (typeof value === 'string') {
          flattened[fullKey] = value;
        } else if (typeof value === 'object' && value !== null) {
          flatten(value, fullKey);
        }
      }
    };
    
    // Créer les clés avec préfixe domains.domainName
    flatten(translations, \`domains.\${domain}\`);
    
    // Pour les domaines essentiels, créer aussi des clés sans préfixe
    if (domain === 'common' || domain === 'navigation') {
      flatten(translations, domain);
    }
  }
  
  return flattened;
}

/**
 * Assemblage des traductions françaises
 */
const frDomains = {
  common: frCommon,
  navigation: frNavigation,
  dashboard: frDashboard,
  businessPlan: frBusinessPlan,
  swot: frSwot,
  cvp: frCvp,
  solutionMatrix: frSolutionMatrix,
  customerReferences: frCustomerReferences,
  packagedOfferings: frPackagedOfferings,
  apnDesignations: frApnDesignations,
  enterprise: frEnterprise,
  narratives: frNarratives
};

/**
 * Assemblage des traductions anglaises
 */
const enDomains = {
  common: enCommon,
  navigation: enNavigation,
  dashboard: enDashboard,
  businessPlan: enBusinessPlan,
  swot: enSwot,
  cvp: enCvp,
  solutionMatrix: enSolutionMatrix,
  customerReferences: enCustomerReferences,
  packagedOfferings: enPackagedOfferings,
  apnDesignations: enApnDesignations,
  enterprise: enEnterprise,
  narratives: enNarratives
};

/**
 * Export des traductions assemblées et aplaties
 */
export const translations = {
  fr: flattenTranslations(frDomains),
  en: flattenTranslations(enDomains)
};

/**
 * Export des traductions par domaine (pour usage avancé)
 */
export const domainTranslations = {
  fr: frDomains,
  en: enDomains
};

/**
 * Fonction utilitaire pour obtenir une traduction spécifique
 */
export function getTranslation(key: string, locale: string = 'fr'): string | undefined {
  return translations[locale as keyof typeof translations]?.[key];
}

/**
 * Fonction utilitaire pour vérifier si une clé existe
 */
export function hasTranslation(key: string, locale: string = 'fr'): boolean {
  return key in (translations[locale as keyof typeof translations] || {});
}

console.log('✅ Traductions assemblées:', {
  fr: Object.keys(translations.fr).length + ' clés',
  en: Object.keys(translations.en).length + ' clés'
});
`;

    writeFileSync(join(localesDir, 'index.ts'), assemblyContent, 'utf-8');
    console.log('✅ Système d\'assemblage simplifié créé');
  }

  private fixSvelteI18nIntegration(): void {
    console.log('🔗 Correction de l\'intégration svelte-i18n...');

    const simplifiedI18nContent = `/**
 * Configuration i18n simplifiée et fonctionnelle
 * Utilise le système d'assemblage statique pour garantir le fonctionnement
 */

import { init, register, locale, waitLocale, getLocaleFromNavigator } from 'svelte-i18n';
import { writable, derived } from 'svelte/store';
import { translations } from './locales/index';

// Configuration de base
const I18N_CONFIG = {
  defaultLocale: 'fr',
  fallbackLocale: 'fr',
  supportedLocales: ['fr', 'en'],
  autoDetect: true,
  persistLocale: true,
  storageKey: 'preferred-locale'
};

// Vérifier si on est côté client
const isBrowser = typeof window !== 'undefined';

// Store pour les erreurs de traduction
export const translationErrors = writable<string[]>([]);

// Store pour l'état de chargement
export const translationLoading = writable<boolean>(false);

/**
 * Enregistrement des traductions avec svelte-i18n
 */
function registerTranslations() {
  // Enregistrer le français
  register('fr', () => Promise.resolve(translations.fr));
  
  // Enregistrer l'anglais
  register('en', () => Promise.resolve(translations.en));
  
  console.log('✅ Traductions enregistrées:', {
    fr: Object.keys(translations.fr).length + ' clés',
    en: Object.keys(translations.en).length + ' clés'
  });
}

/**
 * Détection de la langue préférée
 */
function detectPreferredLocale(): string {
  // 1. Vérifier le localStorage
  if (isBrowser && I18N_CONFIG.persistLocale) {
    const stored = localStorage.getItem(I18N_CONFIG.storageKey);
    if (stored && I18N_CONFIG.supportedLocales.includes(stored)) {
      return stored;
    }
  }
  
  // 2. Vérifier la langue du navigateur
  if (isBrowser && I18N_CONFIG.autoDetect) {
    const browserLocale = getLocaleFromNavigator();
    if (browserLocale) {
      const shortLocale = browserLocale.split('-')[0];
      if (I18N_CONFIG.supportedLocales.includes(shortLocale)) {
        return shortLocale;
      }
    }
  }
  
  // 3. Utiliser la langue par défaut
  return I18N_CONFIG.defaultLocale;
}

/**
 * Initialisation du système i18n
 */
async function initializeI18n(): Promise<void> {
  try {
    translationLoading.set(true);
    
    // Enregistrer les traductions
    registerTranslations();
    
    // Détecter la langue initiale
    const initialLocale = detectPreferredLocale();
    
    // Initialiser svelte-i18n
    init({
      fallbackLocale: I18N_CONFIG.fallbackLocale,
      initialLocale: initialLocale,
    });
    
    // Attendre que les traductions soient chargées
    await waitLocale();
    
    console.log(\`✅ i18n initialisé avec la langue: \${initialLocale}\`);
    
  } catch (error) {
    console.error('❌ Erreur lors de l\\'initialisation i18n:', error);
    translationErrors.update(errors => [...errors, \`Initialisation: \${error}\`]);
    throw error;
  } finally {
    translationLoading.set(false);
  }
}

/**
 * Changement de langue
 */
export async function setLocale(newLocale: string): Promise<void> {
  if (!I18N_CONFIG.supportedLocales.includes(newLocale)) {
    console.warn(\`Langue non supportée: \${newLocale}\`);
    return;
  }

  try {
    translationLoading.set(true);
    
    // Changer la langue
    locale.set(newLocale);
    
    // Persister si configuré
    if (isBrowser && I18N_CONFIG.persistLocale) {
      localStorage.setItem(I18N_CONFIG.storageKey, newLocale);
    }
    
    // Attendre le chargement
    await waitLocale();
    
    console.log(\`✅ Langue changée vers: \${newLocale}\`);
    
  } catch (error) {
    console.error(\`❌ Erreur lors du changement vers \${newLocale}:\`, error);
    translationErrors.update(errors => [...errors, \`Changement: \${error}\`]);
    throw error;
  } finally {
    translationLoading.set(false);
  }
}

/**
 * Obtenir la langue courante
 */
export function getCurrentLocale(): string {
  let currentLocale: string = I18N_CONFIG.defaultLocale;
  locale.subscribe(value => currentLocale = value || I18N_CONFIG.defaultLocale)();
  return currentLocale;
}

// Initialiser automatiquement
initializeI18n().catch(error => {
  console.error('❌ Échec de l\\'initialisation automatique i18n:', error);
});

// Export des stores et fonctions de svelte-i18n
export { locale, _ } from 'svelte-i18n';
export { t, translate } from 'svelte-i18n';

// Export de la configuration
export { I18N_CONFIG };

// Export des traductions pour usage direct si nécessaire
export { translations, getTranslation, hasTranslation } from './locales/index';
`;

    writeFileSync(join(__dirname, '..', 'index.ts'), simplifiedI18nContent, 'utf-8');
    console.log('✅ Intégration svelte-i18n corrigée');
  }

  private createTestFile(): void {
    console.log('🧪 Création d\'un fichier de test...');

    const testContent = `/**
 * Test du système de traduction i18n
 */

import { translations, getTranslation, hasTranslation } from '../locales/index';

console.log('🧪 Test du système de traduction i18n\\n');

// Test 1: Vérifier que les traductions sont chargées
console.log('📊 Statistiques des traductions:');
console.log('- Français:', Object.keys(translations.fr).length, 'clés');
console.log('- Anglais:', Object.keys(translations.en).length, 'clés');

// Test 2: Vérifier des clés spécifiques
const testKeys = [
  'domains.dashboard.hero.title',
  'domains.dashboard.hero.description',
  'domains.common.actions.save',
  'common.actions.save'
];

console.log('\\n🔍 Test des clés spécifiques:');
for (const key of testKeys) {
  const frExists = hasTranslation(key, 'fr');
  const enExists = hasTranslation(key, 'en');
  const frValue = getTranslation(key, 'fr');
  const enValue = getTranslation(key, 'en');
  
  console.log(\`- \${key}:\`);
  console.log(\`  FR: \${frExists ? '✅' : '❌'} \${frValue || 'MANQUANT'}\`);
  console.log(\`  EN: \${enExists ? '✅' : '❌'} \${enValue || 'MANQUANT'}\`);
}

// Test 3: Lister quelques clés disponibles
console.log('\\n📝 Exemples de clés disponibles (FR):');
const frKeys = Object.keys(translations.fr);
const dashboardKeys = frKeys.filter(k => k.startsWith('domains.dashboard')).slice(0, 5);
const commonKeys = frKeys.filter(k => k.startsWith('common.')).slice(0, 5);

console.log('Dashboard:', dashboardKeys);
console.log('Common:', commonKeys);

export { translations };
`;

    writeFileSync(join(__dirname, 'test-translations.ts'), testContent, 'utf-8');
    console.log('✅ Fichier de test créé');
  }

  private addResult(result: DiagnosticResult): void {
    this.results.push(result);
  }

  private displayResults(): void {
    console.log('\n📋 Résultats du diagnostic:\n');

    const errors = this.results.filter(r => r.severity === 'error');
    const warnings = this.results.filter(r => r.severity === 'warning');
    const infos = this.results.filter(r => r.severity === 'info');

    if (errors.length > 0) {
      console.log('❌ ERREURS:');
      errors.forEach(error => {
        console.log(`  - ${error.description}`);
        if (error.solution) {
          console.log(`    💡 Solution: ${error.solution}`);
        }
      });
      console.log();
    }

    if (warnings.length > 0) {
      console.log('⚠️  AVERTISSEMENTS:');
      warnings.forEach(warning => {
        console.log(`  - ${warning.description}`);
        if (warning.solution) {
          console.log(`    💡 Solution: ${warning.solution}`);
        }
      });
      console.log();
    }

    if (infos.length > 0) {
      console.log('ℹ️  INFORMATIONS:');
      infos.forEach(info => {
        console.log(`  - ${info.description}`);
      });
      console.log();
    }

    console.log(`📊 Résumé: ${errors.length} erreurs, ${warnings.length} avertissements, ${infos.length} infos`);
  }
}

// Exécution du script
async function main() {
  const diagnostic = new I18nDiagnostic();
  
  try {
    // Lancer le diagnostic
    const results = await diagnostic.runDiagnostic();
    
    // Demander si on applique les corrections
    const hasErrors = results.some(r => r.severity === 'error');
    
    if (hasErrors) {
      console.log('\n🔧 Des erreurs ont été détectées. Application des corrections...');
      await diagnostic.applyFixes();
    } else {
      console.log('\n✅ Aucune erreur critique détectée !');
    }
    
  } catch (error) {
    console.error('❌ Erreur lors du diagnostic:', error);
    process.exit(1);
  }
}

// Exécuter si appelé directement
if (import.meta.url === `file://${process.argv[1]}`) {
  main();
}

export { I18nDiagnostic };