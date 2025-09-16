/**
 * Fonctions de traduction personnalisées avec gestion d'erreur intégrée
 * Remplace les fonctions standard de svelte-i18n avec fallback robuste
 */

import { derived, get } from 'svelte/store';
import { locale, _ as svelteTranslate } from 'svelte-i18n';
import { translationErrorHandler } from './error-handler';
import { I18N_CONFIG } from './config';

/**
 * Store dérivé pour les traductions avec gestion d'erreur
 */
export const t = derived(
  [locale, svelteTranslate],
  ([$locale, $translate]) => {
    return (key: string, params?: any, options?: { locale?: string }) => {
      const targetLocale = options?.locale || $locale || I18N_CONFIG.defaultLocale;
      
      try {
        // Essayer la traduction normale
        const translation = $translate(key, { ...params, locale: targetLocale });
        
        // Vérifier si on a obtenu une vraie traduction
        if (translation && translation !== key) {
          return translation;
        }
        
        // Si pas de traduction, utiliser le gestionnaire d'erreur
        return translationErrorHandler.handleMissingKey(key, targetLocale);
      } catch (error) {
        // En cas d'erreur (interpolation, etc.), utiliser le gestionnaire
        if (params) {
          return translationErrorHandler.handleInterpolationError(key, params, error as Error);
        } else {
          return translationErrorHandler.handleMissingKey(key, targetLocale);
        }
      }
    };
  }
);

/**
 * Fonction de traduction synchrone avec gestion d'erreur
 */
export function translate(key: string, params?: any, options?: { locale?: string }): string {
  const currentLocale = options?.locale || get(locale) || I18N_CONFIG.defaultLocale;
  
  try {
    // Utiliser la fonction de traduction de svelte-i18n
    const translation = get(svelteTranslate)(key, { ...params, locale: currentLocale });
    
    // Vérifier si on a obtenu une vraie traduction
    if (translation && translation !== key) {
      return translation;
    }
    
    // Si pas de traduction, utiliser le gestionnaire d'erreur
    return translationErrorHandler.handleMissingKey(key, currentLocale);
  } catch (error) {
    // En cas d'erreur, utiliser le gestionnaire approprié
    if (params) {
      return translationErrorHandler.handleInterpolationError(key, params, error as Error);
    } else {
      return translationErrorHandler.handleMissingKey(key, currentLocale);
    }
  }
}

/**
 * Fonction pour vérifier si une clé de traduction existe
 */
export function hasTranslation(key: string, targetLocale?: string): boolean {
  return translationErrorHandler.keyExists(key, targetLocale);
}

/**
 * Fonction pour obtenir une traduction avec fallback personnalisé
 */
export function translateWithFallback(
  key: string, 
  fallbackText: string, 
  params?: any, 
  options?: { locale?: string }
): string {
  const currentLocale = options?.locale || get(locale) || I18N_CONFIG.defaultLocale;
  
  try {
    const translation = get(svelteTranslate)(key, { ...params, locale: currentLocale });
    
    // Si on a une vraie traduction, la retourner
    if (translation && translation !== key) {
      return translation;
    }
    
    // Sinon, utiliser le fallback fourni
    return fallbackText;
  } catch (error) {
    console.warn(`Erreur de traduction pour "${key}":`, error);
    return fallbackText;
  }
}

/**
 * Fonction pour obtenir des traductions multiples en une fois
 */
export function translateMultiple(
  keys: string[], 
  params?: any, 
  options?: { locale?: string }
): Record<string, string> {
  const result: Record<string, string> = {};
  
  keys.forEach(key => {
    result[key] = translate(key, params, options);
  });
  
  return result;
}

/**
 * Fonction pour formater des nombres selon la locale courante
 */
export function formatNumber(
  value: number, 
  options?: Intl.NumberFormatOptions, 
  targetLocale?: string
): string {
  const currentLocale = targetLocale || get(locale) || I18N_CONFIG.defaultLocale;
  
  try {
    return new Intl.NumberFormat(currentLocale, options).format(value);
  } catch (error) {
    console.warn(`Erreur de formatage de nombre pour la locale ${currentLocale}:`, error);
    // Fallback vers le formatage par défaut
    return value.toString();
  }
}

/**
 * Fonction pour formater des dates selon la locale courante
 */
export function formatDate(
  date: Date | string | number, 
  options?: Intl.DateTimeFormatOptions, 
  targetLocale?: string
): string {
  const currentLocale = targetLocale || get(locale) || I18N_CONFIG.defaultLocale;
  
  try {
    const dateObj = typeof date === 'string' || typeof date === 'number' ? new Date(date) : date;
    return new Intl.DateTimeFormat(currentLocale, options).format(dateObj);
  } catch (error) {
    console.warn(`Erreur de formatage de date pour la locale ${currentLocale}:`, error);
    // Fallback vers toString
    return date.toString();
  }
}

/**
 * Fonction pour obtenir le texte pluralisé selon la locale
 */
export function pluralize(
  key: string, 
  count: number, 
  params?: any, 
  options?: { locale?: string }
): string {
  const pluralKey = count === 1 ? `${key}.singular` : `${key}.plural`;
  
  // Essayer d'abord la clé pluralisée
  if (hasTranslation(pluralKey, options?.locale)) {
    return translate(pluralKey, { count, ...params }, options);
  }
  
  // Fallback vers la clé de base avec le count
  return translate(key, { count, ...params }, options);
}

// Export de la fonction de traduction principale pour compatibilité
export { t as _ };