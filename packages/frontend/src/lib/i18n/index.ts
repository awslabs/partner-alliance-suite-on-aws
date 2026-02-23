/**
 * Système i18n simplifié
 * - Un fichier TypeScript par langue (fr.ts, en.ts)
 * - Chargement unique au démarrage de l'application
 * - Rechargement de page pour changer de langue
 * - Scripts CLI pour la gestion des traductions
 */

import { init, register, locale, _, t } from 'svelte-i18n';
import { get } from 'svelte/store';
import { frTranslations } from './fr';
import { enTranslations } from './en';

// Configuration des langues supportées
const SUPPORTED_LOCALES = ['fr', 'en'];
const DEFAULT_LOCALE = 'fr';

/**
 * Initialise le système i18n
 */
export async function initI18n() {
  // Enregistrer les traductions directement
  register('fr', () => Promise.resolve(frTranslations));
  register('en', () => Promise.resolve(enTranslations));

  // Déterminer la langue à utiliser
  const savedLocale = localStorage.getItem('locale');
  const browserLocale = navigator.language.split('-')[0];
  
  let targetLocale = DEFAULT_LOCALE;
  
  if (savedLocale && SUPPORTED_LOCALES.includes(savedLocale)) {
    targetLocale = savedLocale;
  } else if (SUPPORTED_LOCALES.includes(browserLocale)) {
    targetLocale = browserLocale;
  }

  // Initialiser svelte-i18n
  await init({
    fallbackLocale: DEFAULT_LOCALE,
    initialLocale: targetLocale,
  });

}

/**
 * Change la langue de l'application
 * Recharge la page pour appliquer le changement
 */
export function changeLanguage(newLocale: string) {
  if (!SUPPORTED_LOCALES.includes(newLocale)) {
    console.warn(`Langue non supportée: ${newLocale}`);
    return;
  }

  const currentLocale = get(locale);
  if (currentLocale === newLocale) {
    return; // Déjà sur la bonne langue
  }

  // Sauvegarder la préférence
  localStorage.setItem('locale', newLocale);
  
  // Recharger la page pour appliquer la nouvelle langue
  window.location.reload();
}

/**
 * Obtient la langue actuelle
 */
export function getCurrentLanguage(): string {
  return get(locale) || DEFAULT_LOCALE;
}

/**
 * Obtient la liste des langues supportées
 */
export function getSupportedLanguages(): string[] {
  return [...SUPPORTED_LOCALES];
}

// Fonctions de compatibilité avec l'ancien système
export function getCurrentLocale(): string {
  return getCurrentLanguage();
}

export function getAvailableLocales(): Array<{code: string, name: string, flag: string}> {
  return [
    { code: 'fr', name: 'Français', flag: '🇫🇷' },
    { code: 'en', name: 'English', flag: '🇺🇸' }
  ];
}

export function translate(key: string, values?: any): string {
  return get(t)(key, values);
}

export function setLocale(newLocale: string): void {
  changeLanguage(newLocale);
}

// Fonctions pour la compatibilité avec les composants existants
export function loadDomainTranslations(domain: any): Promise<void> {
  // Dans le système simplifié, toutes les traductions sont déjà chargées
  return Promise.resolve();
}

export enum TranslationDomain {
  COMMON = 'common',
  ENTERPRISE = 'enterprise',
  CUSTOMER_REFERENCES = 'customerReferences',
  BUSINESS_PLANS = 'businessPlans'
}

// États pour la compatibilité
export const translationLoading = { subscribe: (fn: any) => fn(false) };
export const currentLocaleConfig = { subscribe: (fn: any) => fn({ code: getCurrentLanguage(), name: getCurrentLanguage() }) };
export const isI18nReady = { subscribe: (fn: any) => fn(true) };
export const isInFallbackMode = { subscribe: (fn: any) => fn(false) };
export const initializationState = { subscribe: (fn: any) => fn('ready') };
export const initializationStats = { subscribe: (fn: any) => fn({}) };

export enum InitializationState {
  IDLE = 'idle',
  LOADING = 'loading',
  READY = 'ready',
  ERROR = 'error',
  NOT_STARTED = 'not_started',
  INITIALIZING = 'initializing',
  PRELOADING_ESSENTIALS = 'preloading_essentials',
  VALIDATING = 'validating',
  FALLBACK_MODE = 'fallback_mode'
}

export function waitForI18nReady(): Promise<void> {
  return Promise.resolve();
}

// Fonctions manquantes pour la compatibilité
export function initializeI18nRobust(): Promise<void> {
  return initI18n();
}

export const translationErrors = { subscribe: (fn: any) => fn([]) };

export function clearTranslationErrors(): void {
  // Pas d'erreurs dans le système simplifié
}

// Re-export des fonctions svelte-i18n
export { locale, _, t };

// Export des traductions pour les scripts CLI
export { frTranslations, enTranslations };