/**
 * Service de gestion des fallbacks pour les traductions manquantes
 * Implémente une stratégie de fallback robuste vers le français
 */

import { writable, derived, get } from 'svelte/store';
import { locale } from 'svelte-i18n';
import { I18N_CONFIG, getLocaleConfig } from '../config';
import { translationErrors } from '../index';
import type { TranslationError } from '../types';

// Types
export interface FallbackStrategy {
  type: 'locale' | 'key' | 'default';
  value: string;
  priority: number;
}

export interface FallbackResult {
  value: string;
  strategy: FallbackStrategy;
  originalKey: string;
  originalLocale: string;
  fallbackUsed: boolean;
}

export interface MissingTranslation {
  key: string;
  locale: string;
  timestamp: string;
  context?: string;
  fallbackValue?: string;
}

// Stores
export const missingTranslations = writable<MissingTranslation[]>([]);
export const fallbackStats = writable<{
  totalRequests: number;
  fallbacksUsed: number;
  successRate: number;
  lastUpdate: string;
}>({
  totalRequests: 0,
  fallbacksUsed: 0,
  successRate: 100,
  lastUpdate: new Date().toISOString()
});

// Store dérivé pour les traductions manquantes par locale
export const missingByLocale = derived(
  missingTranslations,
  ($missing) => {
    const byLocale: Record<string, MissingTranslation[]> = {};
    
    $missing.forEach(translation => {
      if (!byLocale[translation.locale]) {
        byLocale[translation.locale] = [];
      }
      byLocale[translation.locale].push(translation);
    });
    
    return byLocale;
  }
);

/**
 * Service de gestion des fallbacks
 */
export class FallbackService {
  private static instance: FallbackService;
  private strategies: FallbackStrategy[] = [];
  private cache = new Map<string, FallbackResult>();
  private maxCacheSize = 1000;
  private maxMissingTranslations = 500;

  static getInstance(): FallbackService {
    if (!FallbackService.instance) {
      FallbackService.instance = new FallbackService();
    }
    return FallbackService.instance;
  }

  constructor() {
    this.initializeStrategies();
  }

  /**
   * Initialise les stratégies de fallback
   */
  private initializeStrategies(): void {
    this.strategies = [
      // 1. Fallback vers la locale de fallback (français)
      {
        type: 'locale',
        value: I18N_CONFIG.fallbackLocale,
        priority: 1
      },
      // 2. Fallback vers une clé similaire (sans namespace)
      {
        type: 'key',
        value: 'simplified',
        priority: 2
      },
      // 3. Fallback vers une valeur par défaut
      {
        type: 'default',
        value: 'missing_translation',
        priority: 3
      }
    ];
  }

  /**
   * Résout une traduction avec fallback
   */
  async resolveWithFallback(
    key: string,
    locale: string,
    values?: Record<string, any>,
    context?: string
  ): Promise<FallbackResult> {
    const cacheKey = `${locale}:${key}:${JSON.stringify(values)}`;
    
    // Vérifier le cache
    if (this.cache.has(cacheKey)) {
      return this.cache.get(cacheKey)!;
    }

    let result: FallbackResult;

    try {
      // Tenter de récupérer la traduction directement
      const directTranslation = await this.getDirectTranslation(key, locale, values);
      
      if (directTranslation) {
        result = {
          value: directTranslation,
          strategy: { type: 'locale', value: locale, priority: 0 },
          originalKey: key,
          originalLocale: locale,
          fallbackUsed: false
        };
      } else {
        // Utiliser les stratégies de fallback
        result = await this.applyFallbackStrategies(key, locale, values, context);
      }

      // Mettre en cache le résultat
      this.addToCache(cacheKey, result);
      
      // Mettre à jour les statistiques
      this.updateStats(result.fallbackUsed);
      
      return result;

    } catch (error) {
      console.error(`❌ Erreur lors de la résolution de la traduction ${key}:`, error);
      
      // Fallback d'urgence
      result = {
        value: this.getEmergencyFallback(key),
        strategy: { type: 'default', value: 'emergency', priority: 999 },
        originalKey: key,
        originalLocale: locale,
        fallbackUsed: true
      };
      
      this.updateStats(true);
      return result;
    }
  }

  /**
   * Récupère une traduction directement
   */
  private async getDirectTranslation(
    key: string,
    locale: string,
    values?: Record<string, any>
  ): Promise<string | null> {
    try {
      // Importer dynamiquement le module de traduction
      const { get } = await import('svelte-i18n');
      const { _ } = get();
      
      // Tenter de récupérer la traduction
      const translation = _(key, { locale, values });
      
      // Vérifier si la traduction est valide (pas la clé elle-même)
      if (translation && translation !== key && !translation.startsWith('Missing translation')) {
        return translation;
      }
      
      return null;
    } catch (error) {
      console.warn(`⚠️ Erreur lors de la récupération directe de ${key}:`, error);
      return null;
    }
  }

  /**
   * Applique les stratégies de fallback
   */
  private async applyFallbackStrategies(
    key: string,
    locale: string,
    values?: Record<string, any>,
    context?: string
  ): Promise<FallbackResult> {
    
    // Enregistrer la traduction manquante
    this.recordMissingTranslation(key, locale, context);

    // Essayer chaque stratégie dans l'ordre de priorité
    for (const strategy of this.strategies.sort((a, b) => a.priority - b.priority)) {
      try {
        const fallbackValue = await this.applyStrategy(strategy, key, locale, values);
        
        if (fallbackValue) {
          return {
            value: fallbackValue,
            strategy,
            originalKey: key,
            originalLocale: locale,
            fallbackUsed: true
          };
        }
      } catch (error) {
        console.warn(`⚠️ Stratégie de fallback ${strategy.type} échouée pour ${key}:`, error);
      }
    }

    // Aucune stratégie n'a fonctionné, utiliser le fallback d'urgence
    return {
      value: this.getEmergencyFallback(key),
      strategy: { type: 'default', value: 'emergency', priority: 999 },
      originalKey: key,
      originalLocale: locale,
      fallbackUsed: true
    };
  }

  /**
   * Applique une stratégie de fallback spécifique
   */
  private async applyStrategy(
    strategy: FallbackStrategy,
    key: string,
    locale: string,
    values?: Record<string, any>
  ): Promise<string | null> {
    
    switch (strategy.type) {
      case 'locale':
        // Fallback vers une autre locale
        if (strategy.value !== locale) {
          return this.getDirectTranslation(key, strategy.value, values);
        }
        break;

      case 'key':
        // Fallback vers une clé simplifiée
        if (strategy.value === 'simplified') {
          const simplifiedKey = this.simplifyKey(key);
          if (simplifiedKey !== key) {
            return this.getDirectTranslation(simplifiedKey, locale, values) ||
                   this.getDirectTranslation(simplifiedKey, I18N_CONFIG.fallbackLocale, values);
          }
        }
        break;

      case 'default':
        // Fallback vers une valeur par défaut
        return this.getDefaultFallback(key, strategy.value);
    }

    return null;
  }

  /**
   * Simplifie une clé de traduction
   */
  private simplifyKey(key: string): string {
    // Supprimer les namespaces profonds (garder seulement le dernier niveau)
    const parts = key.split('.');
    if (parts.length > 2) {
      return parts.slice(-2).join('.');
    }
    
    // Si c'est déjà simple, essayer de trouver une clé commune
    if (parts.length === 2) {
      const [namespace, subkey] = parts;
      
      // Essayer des clés communes
      const commonKeys = [
        `common.${subkey}`,
        `common.actions.${subkey}`,
        `common.states.${subkey}`,
        `common.messages.${subkey}`
      ];
      
      return commonKeys[0]; // Retourner la première clé commune
    }
    
    return key;
  }

  /**
   * Obtient un fallback par défaut
   */
  private getDefaultFallback(key: string, strategyValue: string): string {
    switch (strategyValue) {
      case 'missing_translation':
        return `[${key}]`;
      
      case 'key_name':
        // Extraire le nom de la clé et le formater
        const keyName = key.split('.').pop() || key;
        return keyName.charAt(0).toUpperCase() + keyName.slice(1);
      
      case 'emergency':
        return this.getEmergencyFallback(key);
      
      default:
        return strategyValue;
    }
  }

  /**
   * Obtient un fallback d'urgence
   */
  private getEmergencyFallback(key: string): string {
    // Extraire le dernier segment de la clé et le formater
    const segments = key.split('.');
    const lastSegment = segments[segments.length - 1];
    
    // Convertir camelCase en mots séparés
    const formatted = lastSegment
      .replace(/([A-Z])/g, ' $1')
      .replace(/^./, str => str.toUpperCase())
      .trim();
    
    return formatted || 'Texte non disponible';
  }

  /**
   * Enregistre une traduction manquante
   */
  private recordMissingTranslation(key: string, locale: string, context?: string): void {
    const missing: MissingTranslation = {
      key,
      locale,
      timestamp: new Date().toISOString(),
      context
    };

    missingTranslations.update(translations => {
      // Éviter les doublons
      const exists = translations.some(t => t.key === key && t.locale === locale);
      if (exists) return translations;

      const newTranslations = [...translations, missing];
      
      // Limiter le nombre de traductions manquantes stockées
      if (newTranslations.length > this.maxMissingTranslations) {
        newTranslations.splice(0, newTranslations.length - this.maxMissingTranslations);
      }
      
      return newTranslations;
    });

    // Ajouter aussi aux erreurs de traduction
    translationErrors.update(errors => [...errors, {
      type: 'missing_key',
      key,
      locale,
      message: `Traduction manquante: ${key}`,
      timestamp: new Date().toISOString(),
      context: { context }
    }]);
  }

  /**
   * Met à jour les statistiques
   */
  private updateStats(fallbackUsed: boolean): void {
    fallbackStats.update(stats => ({
      totalRequests: stats.totalRequests + 1,
      fallbacksUsed: stats.fallbacksUsed + (fallbackUsed ? 1 : 0),
      successRate: ((stats.totalRequests + 1 - stats.fallbacksUsed - (fallbackUsed ? 1 : 0)) / (stats.totalRequests + 1)) * 100,
      lastUpdate: new Date().toISOString()
    }));
  }

  /**
   * Ajoute un résultat au cache
   */
  private addToCache(key: string, result: FallbackResult): void {
    // Nettoyer le cache si nécessaire
    if (this.cache.size >= this.maxCacheSize) {
      const keysToDelete = Array.from(this.cache.keys()).slice(0, Math.floor(this.maxCacheSize * 0.2));
      keysToDelete.forEach(k => this.cache.delete(k));
    }
    
    this.cache.set(key, result);
  }

  /**
   * Efface le cache
   */
  clearCache(): void {
    this.cache.clear();
    console.log('🧹 Cache de fallback effacé');
  }

  /**
   * Efface les traductions manquantes
   */
  clearMissingTranslations(): void {
    missingTranslations.set([]);
    console.log('🧹 Liste des traductions manquantes effacée');
  }

  /**
   * Obtient les statistiques détaillées
   */
  getDetailedStats(): {
    cache: { size: number; maxSize: number };
    missing: { total: number; byLocale: Record<string, number> };
    strategies: FallbackStrategy[];
    performance: { totalRequests: number; fallbacksUsed: number; successRate: number };
  } {
    const missing = get(missingTranslations);
    const stats = get(fallbackStats);
    const byLocale = get(missingByLocale);
    
    return {
      cache: {
        size: this.cache.size,
        maxSize: this.maxCacheSize
      },
      missing: {
        total: missing.length,
        byLocale: Object.fromEntries(
          Object.entries(byLocale).map(([locale, translations]) => [locale, translations.length])
        )
      },
      strategies: [...this.strategies],
      performance: stats
    };
  }

  /**
   * Configure les stratégies de fallback
   */
  setStrategies(strategies: FallbackStrategy[]): void {
    this.strategies = strategies.sort((a, b) => a.priority - b.priority);
    this.clearCache(); // Effacer le cache car les stratégies ont changé
  }

  /**
   * Ajoute une stratégie de fallback
   */
  addStrategy(strategy: FallbackStrategy): void {
    this.strategies.push(strategy);
    this.strategies.sort((a, b) => a.priority - b.priority);
    this.clearCache();
  }
}

// Instance singleton
export const fallbackService = FallbackService.getInstance();

// Fonctions utilitaires
export async function translateWithFallback(
  key: string,
  values?: Record<string, any>,
  context?: string
): Promise<string> {
  const currentLocale = get(locale) || I18N_CONFIG.defaultLocale;
  const result = await fallbackService.resolveWithFallback(key, currentLocale, values, context);
  return result.value;
}

export function clearFallbackCache(): void {
  fallbackService.clearCache();
}

export function clearMissingTranslations(): void {
  fallbackService.clearMissingTranslations();
}

export function getFallbackStats() {
  return fallbackService.getDetailedStats();
}