/**
 * Service de validation des traductions
 * Fournit des utilitaires pour vérifier que les traductions sont disponibles
 */

import { get } from 'svelte/store';
import { locale } from 'svelte-i18n';
import { translationErrorHandler } from './error-handler';
import { isI18nReady, isInFallbackMode } from './initialization.service';
import { I18N_CONFIG } from './config';
import type { TranslationError } from './types';

/**
 * Interface pour les résultats de validation
 */
export interface ValidationResult {
  isValid: boolean;
  missingKeys: string[];
  availableKeys: string[];
  errors: TranslationError[];
  locale: string;
  isReady: boolean;
  isInFallbackMode: boolean;
}

/**
 * Interface pour les options de validation
 */
export interface ValidationOptions {
  /** Locale à valider (par défaut: locale courante) */
  locale?: string;
  /** Inclure les clés de fallback dans la validation */
  includeFallback?: boolean;
  /** Mode strict: échoue si une seule clé manque */
  strict?: boolean;
  /** Timeout pour la validation (ms) */
  timeout?: number;
}

/**
 * Service de validation des traductions
 */
export class TranslationValidationService {
  private static instance: TranslationValidationService;

  private constructor() {}

  /**
   * Obtient l'instance singleton du service
   */
  public static getInstance(): TranslationValidationService {
    if (!TranslationValidationService.instance) {
      TranslationValidationService.instance = new TranslationValidationService();
    }
    return TranslationValidationService.instance;
  }

  /**
   * Valide qu'une liste de clés de traduction est disponible
   */
  public validateKeys(
    keys: string[], 
    options: ValidationOptions = {}
  ): ValidationResult {
    const {
      locale: targetLocale = get(locale) || I18N_CONFIG.defaultLocale,
      includeFallback = true,
      strict = false
    } = options;

    const missingKeys: string[] = [];
    const availableKeys: string[] = [];
    const errors: TranslationError[] = [];

    // Vérifier chaque clé
    for (const key of keys) {
      try {
        const exists = translationErrorHandler.keyExists(key, targetLocale);
        
        if (exists) {
          availableKeys.push(key);
        } else {
          missingKeys.push(key);
          
          // Essayer le fallback si configuré
          if (includeFallback && targetLocale !== I18N_CONFIG.fallbackLocale) {
            const fallbackExists = translationErrorHandler.keyExists(key, I18N_CONFIG.fallbackLocale);
            if (fallbackExists) {
              availableKeys.push(key);
              // Retirer de missingKeys car disponible en fallback
              const index = missingKeys.indexOf(key);
              if (index > -1) {
                missingKeys.splice(index, 1);
              }
            }
          }
        }
      } catch (error) {
        errors.push({
          type: 'missing_key',
          key,
          locale: targetLocale,
          message: `Erreur lors de la validation de la clé ${key}: ${error}`,
          timestamp: new Date().toISOString(),
          context: { error, key, locale: targetLocale }
        });
        missingKeys.push(key);
      }
    }

    const isValid = strict ? missingKeys.length === 0 : availableKeys.length > 0;

    return {
      isValid,
      missingKeys,
      availableKeys,
      errors,
      locale: targetLocale,
      isReady: get(isI18nReady),
      isInFallbackMode: get(isInFallbackMode)
    };
  }

  /**
   * Valide qu'un composant peut utiliser ses traductions
   */
  public validateComponent(
    componentName: string,
    requiredKeys: string[],
    options: ValidationOptions = {}
  ): ValidationResult {
    console.log(`🔍 Validation des traductions pour le composant: ${componentName}`);
    
    const result = this.validateKeys(requiredKeys, options);
    
    if (!result.isValid) {
      console.warn(`⚠️ Composant ${componentName}: ${result.missingKeys.length} clés manquantes`, {
        missingKeys: result.missingKeys,
        locale: result.locale
      });
    } else {
      console.log(`✅ Composant ${componentName}: toutes les traductions disponibles`);
    }

    return result;
  }

  /**
   * Valide qu'une page peut utiliser ses traductions
   */
  public validatePage(
    pageName: string,
    requiredKeys: string[],
    options: ValidationOptions = {}
  ): ValidationResult {
    console.log(`🔍 Validation des traductions pour la page: ${pageName}`);
    
    const result = this.validateKeys(requiredKeys, options);
    
    if (!result.isValid) {
      console.warn(`⚠️ Page ${pageName}: ${result.missingKeys.length} clés manquantes`, {
        missingKeys: result.missingKeys,
        locale: result.locale
      });
    } else {
      console.log(`✅ Page ${pageName}: toutes les traductions disponibles`);
    }

    return result;
  }

  /**
   * Attend que l'i18n soit prêt et valide les clés
   */
  public async validateKeysWhenReady(
    keys: string[],
    options: ValidationOptions = {}
  ): Promise<ValidationResult> {
    const { timeout = 10000 } = options;

    // Attendre que l'i18n soit prêt avec timeout
    await Promise.race([
      new Promise<void>((resolve) => {
        const unsubscribe = isI18nReady.subscribe((ready) => {
          if (ready) {
            unsubscribe();
            resolve();
          }
        });
      }),
      new Promise<void>((_, reject) => 
        setTimeout(() => reject(new Error('Timeout de validation')), timeout)
      )
    ]);

    return this.validateKeys(keys, options);
  }

  /**
   * Crée un validateur pour un composant spécifique
   */
  public createComponentValidator(
    componentName: string,
    requiredKeys: string[],
    options: ValidationOptions = {}
  ) {
    return {
      /**
       * Valide les traductions du composant
       */
      validate: (): ValidationResult => {
        return this.validateComponent(componentName, requiredKeys, options);
      },

      /**
       * Valide les traductions de manière asynchrone
       */
      validateAsync: async (): Promise<ValidationResult> => {
        return this.validateKeysWhenReady(requiredKeys, options);
      },

      /**
       * Vérifie si toutes les clés sont disponibles
       */
      isReady: (): boolean => {
        const result = this.validateKeys(requiredKeys, options);
        return result.isValid;
      },

      /**
       * Obtient les clés manquantes
       */
      getMissingKeys: (): string[] => {
        const result = this.validateKeys(requiredKeys, options);
        return result.missingKeys;
      }
    };
  }

  /**
   * Valide les traductions essentielles du système
   */
  public validateEssentialTranslations(): ValidationResult {
    const essentialKeys = [
      'common.actions.save',
      'common.actions.cancel',
      'common.actions.back',
      'common.states.loading',
      'common.states.error',
      'common.messages.errorGeneric',
      'navigation.main.dashboard'
    ];

    return this.validateKeys(essentialKeys, {
      strict: false,
      includeFallback: true
    });
  }

  /**
   * Génère un rapport de validation complet
   */
  public generateValidationReport(
    keysByComponent: Record<string, string[]>,
    options: ValidationOptions = {}
  ): {
    overall: ValidationResult;
    byComponent: Record<string, ValidationResult>;
    summary: {
      totalComponents: number;
      validComponents: number;
      totalKeys: number;
      availableKeys: number;
      missingKeys: number;
    };
  } {
    const byComponent: Record<string, ValidationResult> = {};
    let totalKeys = 0;
    let totalAvailableKeys = 0;
    let totalMissingKeys = 0;
    let validComponents = 0;

    // Valider chaque composant
    for (const [componentName, keys] of Object.entries(keysByComponent)) {
      const result = this.validateComponent(componentName, keys, options);
      byComponent[componentName] = result;
      
      totalKeys += keys.length;
      totalAvailableKeys += result.availableKeys.length;
      totalMissingKeys += result.missingKeys.length;
      
      if (result.isValid) {
        validComponents++;
      }
    }

    // Créer une validation globale
    const allKeys = Object.values(keysByComponent).flat();
    const overall = this.validateKeys(allKeys, options);

    return {
      overall,
      byComponent,
      summary: {
        totalComponents: Object.keys(keysByComponent).length,
        validComponents,
        totalKeys,
        availableKeys: totalAvailableKeys,
        missingKeys: totalMissingKeys
      }
    };
  }
}

/**
 * Instance globale du service de validation
 */
export const translationValidator = TranslationValidationService.getInstance();

/**
 * Hook pour valider les traductions d'un composant
 */
export function useTranslationValidation(
  componentName: string,
  requiredKeys: string[],
  options: ValidationOptions = {}
) {
  return translationValidator.createComponentValidator(componentName, requiredKeys, options);
}

/**
 * Fonction utilitaire pour valider rapidement des clés
 */
export function validateTranslationKeys(
  keys: string[],
  options: ValidationOptions = {}
): ValidationResult {
  return translationValidator.validateKeys(keys, options);
}

/**
 * Fonction utilitaire pour vérifier si une clé existe
 */
export function hasTranslationKey(key: string, locale?: string): boolean {
  const result = translationValidator.validateKeys([key], { locale, strict: true });
  return result.isValid;
}

/**
 * Fonction utilitaire pour obtenir les clés manquantes
 */
export function getMissingTranslationKeys(keys: string[], locale?: string): string[] {
  const result = translationValidator.validateKeys(keys, { locale });
  return result.missingKeys;
}