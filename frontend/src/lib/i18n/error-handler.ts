/**
 * Gestionnaire d'erreurs pour le système de traduction
 * Implémente la logique de fallback et la gestion des erreurs
 */

import { get } from 'svelte/store';
import { locale, _ } from 'svelte-i18n';
import { translationErrors } from './index';
import { I18N_CONFIG } from './config';
import type { TranslationError } from './types';
  // Note: Using direct svelte-i18n import to avoid circular dependency
  import { _ as t } from 'svelte-i18n';

/**
 * Classe pour gérer les erreurs de traduction et les fallbacks
 */
export class TranslationErrorHandler {
  private static instance: TranslationErrorHandler;
  private missingKeys = new Set<string>();
  private errorCount = 0;

  private constructor() {}

  /**
   * Obtient l'instance singleton du gestionnaire d'erreurs
   */
  public static getInstance(): TranslationErrorHandler {
    if (!TranslationErrorHandler.instance) {
      TranslationErrorHandler.instance = new TranslationErrorHandler();
    }
    return TranslationErrorHandler.instance;
  }

  /**
   * Gère une clé de traduction manquante
   */
  public handleMissingKey(key: string, currentLocale?: string): string {
    const targetLocale = currentLocale || get(locale) || I18N_CONFIG.defaultLocale;
    
    // Éviter les doublons dans les logs
    const errorKey = `${key}-${targetLocale}`;
    if (!this.missingKeys.has(errorKey)) {
      this.missingKeys.add(errorKey);
      
      console.warn(`🔍 Clé de traduction manquante: "${key}" pour la langue: ${targetLocale}`);
      
      // Ajouter l'erreur au store
      this.addError({
        type: 'missing_key',
        key,
        locale: targetLocale,
        message: `Clé de traduction manquante: ${key}`,
        timestamp: new Date().toISOString(),
        context: { locale: targetLocale, key }
      });
    }

    // Essayer la langue de fallback si différente
    if (targetLocale !== I18N_CONFIG.fallbackLocale) {

      try {
        // Tenter d'obtenir la traduction dans la langue de fallback
        const fallbackTranslation = this.getFallbackTranslation(key, I18N_CONFIG.fallbackLocale);
        if (fallbackTranslation && fallbackTranslation !== key) {
          console.info(`✅ Fallback utilisé pour "${key}": ${I18N_CONFIG.fallbackLocale}`);
          return fallbackTranslation;
        }
      } catch (error) {
        console.warn(`❌ Échec du fallback pour "${key}":`, error);
      }
    }

    // Retourner un indicateur visuel en mode développement
    if (I18N_CONFIG.devMode) {
      return `[MISSING: ${key}]`;
    }

    // En production, retourner la dernière partie de la clé ou la clé complète
    const keyParts = key.split('.');
    return keyParts[keyParts.length - 1] || key;
  }

  /**
   * Gère les erreurs d'interpolation
   */
  public handleInterpolationError(key: string, params: any, error: Error): string {
    const currentLocale = get(locale) || I18N_CONFIG.defaultLocale;
    
    console.error(`🔧 Erreur d'interpolation pour "${key}":`, error, { params });
    
    // Ajouter l'erreur au store
    this.addError({
      type: 'interpolation_error',
      key,
      locale: currentLocale,
      message: `Erreur d'interpolation: ${error.message}`,
      timestamp: new Date().toISOString(),
      context: { error: error.message, params, key }
    });

    // Essayer d'obtenir la traduction de base sans interpolation
    try {
      const baseTranslation = this.getFallbackTranslation(key, currentLocale);
      if (baseTranslation) {
        return baseTranslation;
      }
    } catch (fallbackError) {
      console.warn(`❌ Échec du fallback d'interpolation pour "${key}":`, fallbackError);
    }

    // Fallback final
    return I18N_CONFIG?.devMode ? `[INTERPOLATION_ERROR: ${key}]` : key;
  }

  /**
   * Gère les erreurs de chargement de fichier
   */
  public handleFileLoadError(localeCode: string, error: Error): void {
    console.error(`📁 Erreur de chargement du fichier de traduction pour ${localeCode}:`, error);
    
    // Ajouter l'erreur au store
    this.addError({
      type: 'file_load_error',
      key: 'file_load',
      locale: localeCode,
      message: `Erreur de chargement du fichier ${localeCode}: ${error.message}`,
      timestamp: new Date().toISOString(),
      context: { error: error.message, locale: localeCode }
    });

    // En cas d'erreur de chargement, les traductions en cache ou la langue de fallback seront utilisées
    if (localeCode !== I18N_CONFIG.fallbackLocale) {
      console.info(`🔄 Utilisation de la langue de fallback: ${I18N_CONFIG.fallbackLocale}`);
    }
  }

  /**
   * Obtient une traduction de fallback
   */
  private getFallbackTranslation(key: string, targetLocale: string): string | null {
    try {
      // Utiliser la fonction de traduction de svelte-i18n avec la locale spécifiée
      // Note: Cette implémentation est simplifiée. En réalité, il faudrait
      // accéder directement aux données de traduction chargées
      const translation = get(_)(key, { locale: targetLocale });
      
      // Vérifier si on a obtenu une vraie traduction ou juste la clé
      if (translation && translation !== key) {
        return translation;
      }
    } catch (error) {
      console.warn(`Erreur lors de la récupération du fallback pour "${key}":`, error);
    }
    
    return null;
  }

  /**
   * Ajoute une erreur au store
   */
  private addError(error: TranslationError): void {
    this.errorCount++;
    
    translationErrors.update(errors => {
      // Limiter le nombre d'erreurs stockées pour éviter les fuites mémoire
      const maxErrors = 100;
      const newErrors = [...errors, error];
      
      if (newErrors.length > maxErrors) {
        return newErrors.slice(-maxErrors);
      }
      
      return newErrors;
    });
  }

  /**
   * Obtient les statistiques d'erreurs
   */
  public getErrorStats(): {
    totalErrors: number;
    missingKeysCount: number;
    errorsByType: Record<string, number>;
  } {
    const errors = get(translationErrors);
    const errorsByType: Record<string, number> = {};
    
    errors.forEach(error => {
      errorsByType[error.type] = (errorsByType[error.type] || 0) + 1;
    });
    
    return {
      totalErrors: this.errorCount,
      missingKeysCount: this.missingKeys.size,
      errorsByType
    };
  }

  /**
   * Efface les statistiques d'erreurs
   */
  public clearErrorStats(): void {
    this.missingKeys.clear();
    this.errorCount = 0;
    translationErrors.set([]);
  }

  /**
   * Vérifie si une clé existe dans les traductions chargées
   */
  public keyExists(key: string, targetLocale?: string): boolean {
    try {
      const currentLocale = targetLocale || get(locale) || I18N_CONFIG.defaultLocale;
      const translation = get(_)(key, { locale: currentLocale });
      
      // Une clé existe si la traduction est différente de la clé elle-même
      return translation !== key;
    } catch (error) {
      return false;
    }
  }
}

/**
 * Instance globale du gestionnaire d'erreurs
 */
export const translationErrorHandler = TranslationErrorHandler.getInstance();

/**
 * Fonction utilitaire pour obtenir une traduction avec gestion d'erreur
 */
export function safeTranslate(key: string, params?: any, options?: { locale?: string }): string {
  try {
    const translation = get(_)(key, { ...params, locale: options?.locale });
    
    // Vérifier si on a obtenu une vraie traduction
    if (translation === key) {
      return translationErrorHandler.handleMissingKey(key, options?.locale);
    }
    
    return translation;
  } catch (error) {
    if (params) {
      return translationErrorHandler.handleInterpolationError(key, params, error as Error);
    } else {
      return translationErrorHandler.handleMissingKey(key, options?.locale);
    }
  }
}

/**
 * Hook pour utiliser les traductions avec gestion d'erreur dans les composants Svelte
 */
export function createSafeTranslator(...args: any[]): any {
  return {
    t: (key: string, params?: any) => safeTranslate(key, params, { locale: I18N_CONFIG.defaultLocale }),
    exists: (key: string) => translationErrorHandler.keyExists(key, I18N_CONFIG.defaultLocale),
    errors: translationErrors
  };
}