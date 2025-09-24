import { init, register, locale, waitLocale, getLocaleFromNavigator } from 'svelte-i18n';
import { writable, derived } from 'svelte/store';
import { 
  I18N_CONFIG, 
  SUPPORTED_LOCALES, 
  detectPreferredLocale, 
  isSupportedLocale,
  getSupportedLocaleCodes,
  getLocaleConfig
} from './config';
import type { LocaleConfig, TranslationError } from './types';

// Import du système d'assemblage modulaire corrigé
import { 
  initializeAssembly,
  loadDomainOnDemand,
  refreshTranslations,
  isAssemblyReady,
  waitForAssembly,
  assemblyInitialized,
  assemblyStats,
  assemblyErrors,
  assemblyIntegrationService
} from './assembly-integration';

// Vérifier si on est côté client
const isBrowser = typeof window !== 'undefined';

// Store pour les erreurs de traduction
export const translationErrors = writable<TranslationError[]>([]);

// Store pour l'état de chargement des traductions
export const translationLoading = writable<boolean>(false);

// Store dérivé pour obtenir la configuration de la langue courante
export const currentLocaleConfig = derived(
  locale,
  ($locale: any) => getLocaleConfig($locale || I18N_CONFIG.defaultLocale)
);

// Configuration initiale avec détection automatique de la langue
const initialLocale = I18N_CONFIG?.autoDetect ? detectPreferredLocale() : I18N_CONFIG.defaultLocale;

init({
  fallbackLocale: I18N_CONFIG.fallbackLocale,
  initialLocale: initialLocale,
});

// Initialiser le système d'assemblage modulaire
initializeAssembly().catch(error => {
  console.error('❌ Erreur lors de l\'initialisation de l\'assemblage:', error);
});

/**
 * Fonction pour changer de langue avec validation et persistance
 * Utilise maintenant le système d'assemblage modulaire pour le chargement
 */
export async function setLocale(newLocale: string): Promise<void> {
  if (!isSupportedLocale(newLocale)) {
    console.warn(`Langue non supportée: ${newLocale}. Utilisation de ${I18N_CONFIG.fallbackLocale}`);
    newLocale = I18N_CONFIG.fallbackLocale;
  }

  try {
    translationLoading.set(true);
    
    // Attendre que l'assemblage soit prêt
    await waitForAssembly();
    
    // Changer la langue
    locale.set(newLocale);
    
    // Persister la langue si configuré
    if (isBrowser && I18N_CONFIG.persistLocale) {
      localStorage.setItem(I18N_CONFIG.storageKey, newLocale);
    }
    
    // Attendre que la nouvelle locale soit chargée
    await waitLocale();
    
    // Le système d'assemblage charge automatiquement les traductions
    // via le listener de changement de langue
    
  } catch (error) {
    console.error(`Erreur lors du changement de langue vers ${newLocale}:`, error);
    
    // Ajouter l'erreur au store
    translationErrors.update(errors => [...errors, {
      type: 'file_load_error',
      key: 'setLocale',
      locale: newLocale,
      message: `Erreur de changement de langue: ${error}`,
      timestamp: new Date().toISOString(),
      context: { error, targetLocale: newLocale }
    }]);
    
    throw error;
  } finally {
    translationLoading.set(false);
  }
}

/**
 * Ajoute dynamiquement une nouvelle langue au système
 */
export async function addLocale(localeConfig: LocaleConfig): Promise<void> {
  if (SUPPORTED_LOCALES.find(l => l.code === localeConfig.code)) {
    console.warn(`La langue ${localeConfig.code} est déjà enregistrée`);
    return;
  }

  try {
    // Ajouter à la configuration
    SUPPORTED_LOCALES.push(localeConfig);
    
    // Enregistrer la nouvelle locale
    register(localeConfig.code, () => import(`./locales/${localeConfig.code}.json`));
    
  } catch (error) {
    console.error(`Erreur lors de l'ajout de la langue ${localeConfig.code}:`, error);
    
    // Retirer de la configuration en cas d'erreur
    const index = SUPPORTED_LOCALES.findIndex(l => l.code === localeConfig.code);
    if (index > -1) {
      SUPPORTED_LOCALES.splice(index, 1);
    }
    
    throw error;
  }
}

/**
 * Obtient la langue courante
 */
export function getCurrentLocale(): string {
  let currentLocale: string = I18N_CONFIG.defaultLocale;
  locale.subscribe(value => currentLocale = value || I18N_CONFIG.defaultLocale)();
  return currentLocale;
}

/**
 * Vérifie si une langue est disponible
 */
export function isLocaleAvailable(localeCode: string): boolean {
  return isSupportedLocale(localeCode);
}

/**
 * Obtient la liste des langues disponibles
 */
export function getAvailableLocales(): LocaleConfig[] {
  return SUPPORTED_LOCALES.filter(locale => locale.enabled);
}

/**
 * Efface les erreurs de traduction
 */
export function clearTranslationErrors(): void {
  translationErrors.set([]);
}

// Export des stores et fonctions utiles de svelte-i18n
export { locale } from 'svelte-i18n';

// Export des fonctions de traduction avec gestion d'erreur
export { 
  t as _, 
  t
} from 'svelte-i18n';

// Export du service d'intégration de l'assemblage
export {
  initializeAssembly,
  loadDomainOnDemand,
  refreshTranslations,
  isAssemblyReady,
  waitForAssembly,
  assemblyInitialized,
  assemblyStats,
  assemblyErrors,
  assemblyIntegrationService
} from './assembly-integration';

// Export du système d'assemblage modulaire
// Note: Éviter le re-export pour éviter les problèmes de résolution de module
// Les imports directs depuis './locales/index' doivent être faits par les consommateurs

// Export des configurations et types
export { I18N_CONFIG, SUPPORTED_LOCALES } from './config';
export type * from './types';