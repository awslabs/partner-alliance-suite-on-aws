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

// Import du système de lazy loading
// Note: Using direct svelte-i18n import to avoid circular dependency
import { _ as t } from 'svelte-i18n';
import { 
  preloadEssentialDomains,
  loadTranslationsForRoute,
  clearTranslationCache,
  TranslationDomain
} from './lazy-loader';

// Import du nouveau système d'assemblage modulaire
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

// Enregistrement initial des locales supportées avec assemblage modulaire
function registerSupportedLocales(...args: any[]): any {
  // L'enregistrement est maintenant géré par le système d'assemblage
  // Garder cette fonction pour compatibilité mais elle ne fait plus rien
}

// Initialiser l'enregistrement des locales (maintenant via assemblage)
registerSupportedLocales();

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

// Fonction initI18n supprimée car dépréciée et causait des conflits d'imports
// Utiliser initializeI18nRobust() à la place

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
  t,
  translate, 
  hasTranslation, 
  translateMultiple,
  formatNumber,
  formatDate,
  pluralize
} from './translator';

// Export du gestionnaire d'erreurs
export { translationErrorHandler, safeTranslate, createSafeTranslator } from './error-handler';

// Export du système de lazy loading
export { 
  TranslationDomain,
  loadDomainTranslations,
  loadMultipleDomains,
  loadTranslationsForRoute,
  preloadEssentialDomains,
  clearTranslationCache,
  getCacheStats,
  getDomainTranslation,
  translationCache,
  loadingDomains,
  loadedDomains,
  isDomainLoaded,
  isDomainLoading
} from './lazy-loader';

// Export du service d'initialisation robuste
export { 
  I18nInitializationService,
  i18nInitService,
  initializeI18nRobust,
  waitForI18nReady,
  InitializationState,
  initializationState,
  initializationStats,
  isI18nReady,
  isInFallbackMode
} from './initialization.service';

// Export du service de validation
export {
  TranslationValidationService,
  translationValidator,
  useTranslationValidation,
  validateTranslationKeys,
  hasTranslationKey,
  getMissingTranslationKeys
} from './validation.service';

// Export du service de préférences de langue
export {
  LanguagePreferenceService,
  languagePreferenceService,
  languagePreference,
  languageChangeHistory,
  isLanguageChanging,
  preferredLocale,
  initializeLanguagePreferences,
  changeUserLanguage,
  addLanguageChangeListener,
  removeLanguageChangeListener
} from './services/language-preference.service';

// Export du service de fallback
export {
  FallbackService,
  fallbackService,
  missingTranslations,
  fallbackStats,
  missingByLocale,
  translateWithFallback,
  clearFallbackCache,
  clearMissingTranslations,
  getFallbackStats
} from './services/fallback.service';

// Export du service de traduction des formulaires
export {
  FormTranslationService,
  formTranslationService,
  formTranslations,
  validationErrors,
  formLanguage,
  translateField,
  translateValidationError,
  validateFieldWithTranslation,
  clearFormTranslationCache
} from './services/form-translation.service';

// Export du service de cohérence de navigation
export {
  NavigationConsistencyService,
  navigationConsistencyService,
  navigationState,
  inconsistencyEvents,
  navigationRules,
  isNavigationConsistent,
  initializeNavigationConsistency,
  addNavigationRule,
  removeNavigationRule,
  checkNavigationConsistency,
  getNavigationStats
} from './services/navigation-consistency.service';

// Export du service multi-langue principal
export {
  MultiLanguageService,
  multiLanguageService,
  multiLanguageConfig,
  multiLanguageState,
  performanceMetrics,
  isMultiLanguageReady,
  initializeMultiLanguage,
  changeLanguage,
  getMultiLanguageState,
  getMultiLanguageHealth,
  addMultiLanguageListener,
  removeMultiLanguageListener
} from './services/multi-language.service';

// Export du service d'optimisation des performances
export {
  PerformanceOptimizationService,
  performanceOptimizationService,
  performanceConfig,
  performanceMetrics as performanceOptimizationMetrics,
  optimizationRecommendations,
  performanceStatus,
  optimizeLanguageSwitch,
  runPerformanceOptimizations,
  recordTranslationUsage,
  generatePerformanceReport
} from './services/performance-optimization.service';

// Export du système d'assemblage modulaire
export {
  TranslationAssembler,
  translationAssembler,
  translations
} from './locales/index';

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

// Export des configurations et types
export { I18N_CONFIG, SUPPORTED_LOCALES } from './config';
export type * from './types';
export type { InitializationConfig, InitializationStats } from './initialization.service';
export type { ValidationResult, ValidationOptions } from './validation.service';
export type { LanguagePreference, LanguageChangeEvent } from './services/language-preference.service';
export type { FallbackStrategy, FallbackResult, MissingTranslation } from './services/fallback.service';
export type { FormField, ValidationRule, FormTranslation, ValidationError } from './services/form-translation.service';
export type { NavigationState, InconsistencyEvent, NavigationRule } from './services/navigation-consistency.service';
export type { MultiLanguageConfig, MultiLanguageState, PerformanceMetrics } from './services/multi-language.service';