/**
 * Configuration du système i18n
 * Définit les langues supportées et les paramètres globaux
 */

import type { LocaleConfig, I18nConfig } from './types';

/**
 * Langues supportées par l'application
 */
export const SUPPORTED_LOCALES: LocaleConfig[] = [
  {
    code: 'fr',
    name: 'Français',
    flag: '🇫🇷',
    dateFormat: 'dd/MM/yyyy',
    numberFormat: { 
      style: 'decimal',
      minimumFractionDigits: 0,
      maximumFractionDigits: 2
    },
    enabled: true
  },
  {
    code: 'en',
    name: 'English',
    flag: '🇺🇸',
    fallback: 'fr',
    dateFormat: 'MM/dd/yyyy',
    numberFormat: { 
      style: 'decimal',
      minimumFractionDigits: 0,
      maximumFractionDigits: 2
    },
    enabled: true
  }
];

/**
 * Configuration globale du système i18n
 */
export const I18N_CONFIG: I18nConfig = {
  supportedLocales: SUPPORTED_LOCALES,
  defaultLocale: 'fr',
  fallbackLocale: 'fr',
  autoDetect: true,
  persistLocale: true,
  storageKey: 'locale',
  devMode: process.env.NODE_ENV === 'development' || process.env.NODE_ENV === 'test'
};

/**
 * Obtient la configuration d'une langue par son code
 */
export function getLocaleConfig(localeCode: string): LocaleConfig | undefined {
  return SUPPORTED_LOCALES.find(locale => locale.code === localeCode);
}

/**
 * Vérifie si une langue est supportée
 */
export function isSupportedLocale(localeCode: string): boolean {
  return SUPPORTED_LOCALES.some(locale => locale.code === localeCode && locale.enabled);
}

/**
 * Obtient la liste des codes de langues supportées
 */
export function getSupportedLocaleCodes(): string[] {
  return SUPPORTED_LOCALES
    .filter(locale => locale.enabled)
    .map(locale => locale.code);
}

/**
 * Détecte la langue préférée de l'utilisateur
 */
export function detectPreferredLocale(): string {
  if (typeof window === 'undefined') {
    return I18N_CONFIG.defaultLocale;
  }

  // 1. Vérifier localStorage (support des formats string et JSON)
  try {
    const savedLocale = localStorage.getItem(I18N_CONFIG.storageKey);
    
    if (savedLocale) {
      let localeCode: string;
      
      // Gérer les deux formats : string simple ou objet JSON
      try {
        // Essayer de parser comme JSON (format du service de préférences)
        const parsed = JSON.parse(savedLocale);
        if (parsed && typeof parsed === 'object' && parsed.locale) {
          localeCode = parsed.locale;
        } else {
          localeCode = savedLocale;
        }
      } catch {
        // Si le parsing JSON échoue, c'est probablement une string simple
        localeCode = savedLocale;
      }
      
      if (isSupportedLocale(localeCode)) {
        return localeCode;
      }
    }
  } catch (error) {
    console.warn('Erreur lors de la lecture du localStorage pour la langue:', error);
  }

  // 2. Vérifier la langue du navigateur
  const browserLanguages = navigator.languages || [navigator.language];
  
  for (const browserLang of browserLanguages) {
    // Extraire le code de langue (ex: 'fr-FR' -> 'fr')
    const langCode = browserLang.split('-')[0].toLowerCase();
    
    if (isSupportedLocale(langCode)) {
      return langCode;
    }
  }

  // 3. Fallback vers la langue par défaut
  return I18N_CONFIG.defaultLocale;
}