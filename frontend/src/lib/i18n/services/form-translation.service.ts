/**
 * Service de traduction des formulaires et messages d'erreur
 * Gère la traduction dynamique des éléments de formulaire et des messages de validation
 */

import { writable, derived, get } from 'svelte/store';
import { locale } from 'svelte-i18n';
import { _ } from '$lib/i18n';
import { fallbackService } from './fallback.service';
import type { LocaleConfig } from '../types';

// Types
export interface FormField {
  name: string;
  label: string;
  placeholder?: string;
  helpText?: string;
  errorMessage?: string;
  required?: boolean;
}

export interface ValidationRule {
  type: 'required' | 'minLength' | 'maxLength' | 'pattern' | 'email' | 'url' | 'number' | 'custom';
  value?: any;
  message?: string;
  messageKey?: string;
}

export interface FormTranslation {
  title?: string;
  description?: string;
  fields: Record<string, FormField>;
  buttons: Record<string, string>;
  messages: Record<string, string>;
}

export interface ValidationError {
  field: string;
  rule: ValidationRule;
  message: string;
  value?: any;
}

// Stores
export const formTranslations = writable<Record<string, FormTranslation>>({});
export const validationErrors = writable<ValidationError[]>([]);
export const formLanguage = derived(locale, ($locale) => $locale || 'fr');

/**
 * Service de traduction des formulaires
 */
export class FormTranslationService {
  private static instance: FormTranslationService;
  private translationCache = new Map<string, string>();
  private validationRules = new Map<string, ValidationRule[]>();

  static getInstance(): FormTranslationService {
    if (!FormTranslationService.instance) {
      FormTranslationService.instance = new FormTranslationService();
    }
    return FormTranslationService.instance;
  }

  /**
   * Traduit un champ de formulaire
   */
  async translateField(
    fieldName: string,
    type: 'label' | 'placeholder' | 'helpText' = 'label',
    formContext?: string
  ): Promise<string> {
    const cacheKey = `${get(formLanguage)}:${formContext || 'default'}:${fieldName}:${type}`;
    
    // Vérifier le cache
    if (this.translationCache.has(cacheKey)) {
      return this.translationCache.get(cacheKey)!;
    }

    let translationKey: string;
    
    // Construire la clé de traduction
    if (formContext) {
      translationKey = `forms.${formContext}.fields.${fieldName}.${type}`;
    } else {
      translationKey = `common.forms.fields.${fieldName}.${type}`;
    }

    try {
      // Essayer la traduction directe
      let translation = get(_)(translationKey);
      
      // Si la traduction n'existe pas, utiliser le service de fallback
      if (!translation || translation === translationKey) {
        const fallbackResult = await fallbackService.resolveWithFallback(
          translationKey,
          get(formLanguage),
          undefined,
          `form-field-${type}`
        );
        translation = fallbackResult.value;
      }

      // Mettre en cache
      this.translationCache.set(cacheKey, translation);
      
      return translation;
    } catch (error) {
      console.error(`❌ Erreur lors de la traduction du champ ${fieldName}:`, error);
      
      // Fallback d'urgence
      const fallback = this.getFieldFallback(fieldName, type);
      this.translationCache.set(cacheKey, fallback);
      return fallback;
    }
  }

  /**
   * Traduit un message d'erreur de validation
   */
  async translateValidationError(
    rule: ValidationRule,
    fieldName: string,
    value?: any,
    formContext?: string
  ): Promise<string> {
    const cacheKey = `${get(formLanguage)}:validation:${rule.type}:${fieldName}`;
    
    // Vérifier le cache
    if (this.translationCache.has(cacheKey)) {
      return this.interpolateMessage(this.translationCache.get(cacheKey)!, rule, value);
    }

    let translationKey: string;
    let translation: string;

    try {
      // 1. Essayer avec le message personnalisé
      if (rule.messageKey) {
        translationKey = rule.messageKey;
        translation = get(_)(translationKey);
        
        if (translation && translation !== translationKey) {
          this.translationCache.set(cacheKey, translation);
          return this.interpolateMessage(translation, rule, value);
        }
      }

      // 2. Essayer avec le contexte de formulaire
      if (formContext) {
        translationKey = `forms.${formContext}.validation.${rule.type}`;
        translation = get(_)(translationKey);
        
        if (translation && translation !== translationKey) {
          this.translationCache.set(cacheKey, translation);
          return this.interpolateMessage(translation, rule, value);
        }
      }

      // 3. Essayer avec les messages de validation génériques
      translationKey = `common.forms.validation.${rule.type}`;
      translation = get(_)(translationKey);
      
      if (translation && translation !== translationKey) {
        this.translationCache.set(cacheKey, translation);
        return this.interpolateMessage(translation, rule, value);
      }

      // 4. Utiliser le service de fallback
      const fallbackResult = await fallbackService.resolveWithFallback(
        translationKey,
        get(formLanguage),
        { fieldName, value, ...rule },
        'validation-error'
      );
      
      translation = fallbackResult.value;
      this.translationCache.set(cacheKey, translation);
      
      return this.interpolateMessage(translation, rule, value);

    } catch (error) {
      console.error(`❌ Erreur lors de la traduction de l'erreur de validation ${rule.type}:`, error);
      
      // Fallback d'urgence
      const fallback = this.getValidationFallback(rule, fieldName);
      this.translationCache.set(cacheKey, fallback);
      return fallback;
    }
  }

  /**
   * Traduit un formulaire complet
   */
  async translateForm(
    formId: string,
    formDefinition: Partial<FormTranslation>
  ): Promise<FormTranslation> {
    const currentLocale = get(formLanguage);
    const translation: FormTranslation = {
      fields: {},
      buttons: {},
      messages: {},
      ...formDefinition
    };

    try {
      // Traduire le titre et la description
      if (formDefinition.title) {
        translation.title = await this.translateFormElement(
          `forms.${formId}.title`,
          formDefinition.title
        );
      }

      if (formDefinition.description) {
        translation.description = await this.translateFormElement(
          `forms.${formId}.description`,
          formDefinition.description
        );
      }

      // Traduire les champs
      if (formDefinition.fields) {
        for (const [fieldName, field] of Object.entries(formDefinition.fields)) {
          translation.fields[fieldName] = {
            ...field,
            label: await this.translateField(fieldName, 'label', formId),
            placeholder: field.placeholder ? 
              await this.translateField(fieldName, 'placeholder', formId) : 
              undefined,
            helpText: field.helpText ? 
              await this.translateField(fieldName, 'helpText', formId) : 
              undefined
          };
        }
      }

      // Traduire les boutons
      if (formDefinition.buttons) {
        for (const [buttonName, buttonText] of Object.entries(formDefinition.buttons)) {
          translation.buttons[buttonName] = await this.translateFormElement(
            `forms.${formId}.buttons.${buttonName}`,
            buttonText
          );
        }
      }

      // Traduire les messages
      if (formDefinition.messages) {
        for (const [messageName, messageText] of Object.entries(formDefinition.messages)) {
          translation.messages[messageName] = await this.translateFormElement(
            `forms.${formId}.messages.${messageName}`,
            messageText
          );
        }
      }

      // Sauvegarder dans le store
      formTranslations.update(translations => ({
        ...translations,
        [`${currentLocale}:${formId}`]: translation
      }));

      return translation;

    } catch (error) {
      console.error(`❌ Erreur lors de la traduction du formulaire ${formId}:`, error);
      return formDefinition as FormTranslation;
    }
  }

  /**
   * Valide un champ avec traduction des erreurs
   */
  async validateField(
    fieldName: string,
    value: any,
    rules: ValidationRule[],
    formContext?: string
  ): Promise<ValidationError[]> {
    const errors: ValidationError[] = [];

    for (const rule of rules) {
      const isValid = await this.validateRule(rule, value);
      
      if (!isValid) {
        const message = await this.translateValidationError(rule, fieldName, value, formContext);
        
        errors.push({
          field: fieldName,
          rule,
          message,
          value
        });
      }
    }

    return errors;
  }

  /**
   * Valide une règle spécifique
   */
  private async validateRule(rule: ValidationRule, value: any): Promise<boolean> {
    switch (rule.type) {
      case 'required':
        return value !== null && value !== undefined && value !== '';

      case 'minLength':
        return typeof value === 'string' && value.length >= (rule.value || 0);

      case 'maxLength':
        return typeof value === 'string' && value.length <= (rule.value || Infinity);

      case 'email':
        const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
        return typeof value === 'string' && emailRegex.test(value);

      case 'url':
        try {
          new URL(value);
          return true;
        } catch {
          return false;
        }

      case 'number':
        return !isNaN(Number(value));

      case 'pattern':
        if (rule.value instanceof RegExp) {
          return rule.value.test(String(value));
        }
        return true;

      case 'custom':
        if (typeof rule.value === 'function') {
          return await rule.value(value);
        }
        return true;

      default:
        return true;
    }
  }

  /**
   * Interpole les variables dans un message
   */
  private interpolateMessage(message: string, rule: ValidationRule, value?: any): string {
    return message
      .replace(/\{value\}/g, String(value || ''))
      .replace(/\{min\}/g, String(rule.value || ''))
      .replace(/\{max\}/g, String(rule.value || ''))
      .replace(/\{length\}/g, String(typeof value === 'string' ? value.length : 0));
  }

  /**
   * Traduit un élément de formulaire générique
   */
  private async translateFormElement(key: string, fallback: string): Promise<string> {
    try {
      const translation = get(_)(key);
      
      if (translation && translation !== key) {
        return translation;
      }

      // Utiliser le service de fallback
      const fallbackResult = await fallbackService.resolveWithFallback(
        key,
        get(formLanguage),
        undefined,
        'form-element'
      );
      
      return fallbackResult.value;
    } catch (error) {
      console.warn(`⚠️ Impossible de traduire l'élément ${key}:`, error);
      return fallback;
    }
  }

  /**
   * Obtient un fallback pour un champ
   */
  private getFieldFallback(fieldName: string, type: 'label' | 'placeholder' | 'helpText'): string {
    const formatted = fieldName
      .replace(/([A-Z])/g, ' $1')
      .replace(/^./, str => str.toUpperCase())
      .trim();

    switch (type) {
      case 'label':
        return formatted;
      case 'placeholder':
        return `Saisissez ${formatted.toLowerCase()}...`;
      case 'helpText':
        return `Aide pour ${formatted.toLowerCase()}`;
      default:
        return formatted;
    }
  }

  /**
   * Obtient un fallback pour une erreur de validation
   */
  private getValidationFallback(rule: ValidationRule, fieldName: string): string {
    const fieldFormatted = fieldName
      .replace(/([A-Z])/g, ' $1')
      .toLowerCase()
      .trim();

    switch (rule.type) {
      case 'required':
        return `Le champ ${fieldFormatted} est requis`;
      case 'minLength':
        return `Le champ ${fieldFormatted} doit contenir au moins ${rule.value} caractères`;
      case 'maxLength':
        return `Le champ ${fieldFormatted} ne peut pas dépasser ${rule.value} caractères`;
      case 'email':
        return `Le champ ${fieldFormatted} doit être une adresse email valide`;
      case 'url':
        return `Le champ ${fieldFormatted} doit être une URL valide`;
      case 'number':
        return `Le champ ${fieldFormatted} doit être un nombre`;
      case 'pattern':
        return `Le format du champ ${fieldFormatted} est invalide`;
      default:
        return `Le champ ${fieldFormatted} est invalide`;
    }
  }

  /**
   * Efface le cache de traduction
   */
  clearCache(): void {
    this.translationCache.clear();
    console.log('🧹 Cache de traduction des formulaires effacé');
  }

  /**
   * Enregistre des règles de validation pour un formulaire
   */
  setValidationRules(formId: string, rules: Record<string, ValidationRule[]>): void {
    for (const [fieldName, fieldRules] of Object.entries(rules)) {
      this.validationRules.set(`${formId}:${fieldName}`, fieldRules);
    }
  }

  /**
   * Obtient les règles de validation pour un champ
   */
  getValidationRules(formId: string, fieldName: string): ValidationRule[] {
    return this.validationRules.get(`${formId}:${fieldName}`) || [];
  }

  /**
   * Obtient les statistiques du service
   */
  getStats(): {
    cacheSize: number;
    formsTranslated: number;
    validationRules: number;
  } {
    const translations = get(formTranslations);
    
    return {
      cacheSize: this.translationCache.size,
      formsTranslated: Object.keys(translations).length,
      validationRules: this.validationRules.size
    };
  }
}

// Instance singleton
export const formTranslationService = FormTranslationService.getInstance();

// Fonctions utilitaires
export async function translateField(
  fieldName: string,
  type: 'label' | 'placeholder' | 'helpText' = 'label',
  formContext?: string
): Promise<string> {
  return formTranslationService.translateField(fieldName, type, formContext);
}

export async function translateValidationError(
  rule: ValidationRule,
  fieldName: string,
  value?: any,
  formContext?: string
): Promise<string> {
  return formTranslationService.translateValidationError(rule, fieldName, value, formContext);
}

export async function validateFieldWithTranslation(
  fieldName: string,
  value: any,
  rules: ValidationRule[],
  formContext?: string
): Promise<ValidationError[]> {
  return formTranslationService.validateField(fieldName, value, rules, formContext);
}

export function clearFormTranslationCache(): void {
  formTranslationService.clearCache();
}