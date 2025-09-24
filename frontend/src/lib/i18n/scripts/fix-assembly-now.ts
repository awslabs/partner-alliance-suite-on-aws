#!/usr/bin/env node

/**
 * Script de correction immédiate du système d'assemblage i18n
 * Remplace le système complexe par une version simple et fonctionnelle
 */

import { writeFileSync, readFileSync, existsSync } from 'fs';
import { join, dirname } from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);
const localesDir = join(__dirname, '..', 'locales');
const i18nDir = join(__dirname, '..');

console.log('🔧 Correction immédiate du système d\'assemblage i18n...\n');

// 1. Créer un système d'assemblage simplifié
console.log('📦 Création du système d\'assemblage simplifié...');

const assemblyContent = `/**
 * Système d'assemblage simplifié des traductions i18n
 * Assemble statiquement toutes les traductions pour svelte-i18n
 */

// Imports statiques de toutes les traductions françaises
import frCommon from './fr/common.json';
import frNavigation from './fr/navigation.json';
import frDashboard from './fr/dashboard.json';
import frAuth from './fr/auth.json';

// Imports statiques de toutes les traductions anglaises  
import enCommon from './en/common.json';
import enNavigation from './en/navigation.json';
import enDashboard from './en/dashboard.json';
import enAuth from './en/auth.json';

// Imports conditionnels pour les autres domaines (s'ils existent)
let frBusinessPlan = {};
let frSwot = {};
let frCvp = {};
let frSolutionMatrix = {};
let frCustomerReferences = {};
let frPackagedOfferings = {};
let frApnDesignations = {};
let frEnterprise = {};
let frNarratives = {};

let enBusinessPlan = {};
let enSwot = {};
let enCvp = {};
let enSolutionMatrix = {};
let enCustomerReferences = {};
let enPackagedOfferings = {};
let enApnDesignations = {};
let enEnterprise = {};
let enNarratives = {};

try { frBusinessPlan = (await import('./fr/businessPlan.json')).default; } catch {}
try { frSwot = (await import('./fr/swot.json')).default; } catch {}
try { frCvp = (await import('./fr/cvp.json')).default; } catch {}
try { frSolutionMatrix = (await import('./fr/solutionMatrix.json')).default; } catch {}
try { frCustomerReferences = (await import('./fr/customerReferences.json')).default; } catch {}
try { frPackagedOfferings = (await import('./fr/packagedOfferings.json')).default; } catch {}
try { frApnDesignations = (await import('./fr/apnDesignations.json')).default; } catch {}
try { frEnterprise = (await import('./fr/enterprise.json')).default; } catch {}
try { frNarratives = (await import('./fr/narratives.json')).default; } catch {}

try { enBusinessPlan = (await import('./en/businessPlan.json')).default; } catch {}
try { enSwot = (await import('./en/swot.json')).default; } catch {}
try { enCvp = (await import('./en/cvp.json')).default; } catch {}
try { enSolutionMatrix = (await import('./en/solutionMatrix.json')).default; } catch {}
try { enCustomerReferences = (await import('./en/customerReferences.json')).default; } catch {}
try { enPackagedOfferings = (await import('./en/packagedOfferings.json')).default; } catch {}
try { enApnDesignations = (await import('./en/apnDesignations.json')).default; } catch {}
try { enEnterprise = (await import('./en/enterprise.json')).default; } catch {}
try { enNarratives = (await import('./en/narratives.json')).default; } catch {}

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
  auth: frAuth,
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
  auth: enAuth,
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

// Log pour debug
console.log('✅ Traductions assemblées:', {
  fr: Object.keys(translations.fr).length + ' clés',
  en: Object.keys(translations.en).length + ' clés'
});

// Log des clés dashboard pour debug
const dashboardKeys = Object.keys(translations.fr).filter(k => k.startsWith('domains.dashboard'));
console.log('🏠 Clés dashboard disponibles:', dashboardKeys.slice(0, 10));
`;

writeFileSync(join(localesDir, 'index.ts'), assemblyContent, 'utf-8');
console.log('✅ Système d\'assemblage simplifié créé');

// 2. Créer une configuration i18n simplifiée
console.log('🔗 Création de la configuration i18n simplifiée...');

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

writeFileSync(join(i18nDir, 'index.ts'), simplifiedI18nContent, 'utf-8');
console.log('✅ Configuration i18n simplifiée créée');

// 3. Vérifier les fichiers de traduction dashboard
console.log('📝 Vérification des fichiers dashboard...');

const dashboardFrPath = join(localesDir, 'fr', 'dashboard.json');
const dashboardEnPath = join(localesDir, 'en', 'dashboard.json');

if (existsSync(dashboardFrPath)) {
  try {
    const content = readFileSync(dashboardFrPath, 'utf-8');
    const dashboard = JSON.parse(content);
    console.log('✅ Dashboard FR trouvé avec', Object.keys(dashboard).length, 'clés principales');
    
    // Vérifier la structure hero
    if (dashboard.hero) {
      console.log('  - Section hero:', Object.keys(dashboard.hero));
    } else {
      console.log('  ⚠️  Section hero manquante');
    }
  } catch (error) {
    console.log('❌ Erreur lecture dashboard FR:', error);
  }
} else {
  console.log('❌ Fichier dashboard FR manquant');
}

if (existsSync(dashboardEnPath)) {
  try {
    const content = readFileSync(dashboardEnPath, 'utf-8');
    const dashboard = JSON.parse(content);
    console.log('✅ Dashboard EN trouvé avec', Object.keys(dashboard).length, 'clés principales');
  } catch (error) {
    console.log('❌ Erreur lecture dashboard EN:', error);
  }
} else {
  console.log('❌ Fichier dashboard EN manquant');
}

console.log('\n🎉 Correction terminée !');
console.log('\n📋 Prochaines étapes:');
console.log('1. Redémarrer le serveur de développement');
console.log('2. Vérifier que les traductions s\\'affichent correctement');
console.log('3. Ouvrir la console pour voir les logs de debug');

export {};