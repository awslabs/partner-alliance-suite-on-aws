/**
 * Système d'assemblage modulaire des traductions i18n
 * Assemble automatiquement tous les domaines de traduction en mémoire
 * avec cache et lazy loading pour les performances
 */

import type {
  TranslationFile,
  DomainTranslations,
  LanguageTranslations
} from '../types/translation-types';

// Imports statiques pour Vite/SvelteKit
import frCommon from './fr/common.json';
import frNavigation from './fr/navigation.json';
import frDashboard from './fr/dashboard.json';
import frAuth from './fr/auth.json';

import enCommon from './en/common.json';
import enNavigation from './en/navigation.json';
import enDashboard from './en/dashboard.json';
import enAuth from './en/auth.json';

/**
 * Interface pour les informations de cache
 */
interface CacheInfo {
  timestamp: number;
  size: number;
  domains: string[];
}

/**
 * Interface pour les statistiques de performance
 */
interface PerformanceStats {
  cacheHits: number;
  cacheMisses: number;
  loadTime: number;
  lastAccess: number;
}

/**
 * Classe principale pour l'assemblage des traductions
 */
export class TranslationAssembler {
  private cache: Map<string, LanguageTranslations> = new Map();
  private domainCache: Map<string, TranslationFile> = new Map();
  private cacheInfo: Map<string, CacheInfo> = new Map();
  private performanceStats: Map<string, PerformanceStats> = new Map();
  private readonly maxCacheAge = 5 * 60 * 1000; // 5 minutes
  private readonly maxCacheSize = 50; // Maximum 50 langues en cache

  // Données statiques chargées à l'initialisation
  private staticTranslations = {
    fr: {
      common: frCommon,
      navigation: frNavigation,
      dashboard: frDashboard,
      auth: frAuth
    },
    en: {
      common: enCommon,
      navigation: enNavigation,
      dashboard: enDashboard,
      auth: enAuth
    }
  };

  /**
   * Assemble toutes les traductions pour une langue donnée
   */
  async assembleLanguage(language: string): Promise<DomainTranslations> {
    const startTime = Date.now();
    const cacheKey = `lang-${language}`;

    // Vérifier le cache
    if (this.isCacheValid(cacheKey)) {
      const cached = this.cache.get(cacheKey);
      if (cached && cached[language]) {
        this.updatePerformanceStats(cacheKey, startTime, true);
        return cached[language];
      }
    }

    try {
      // Utiliser les données statiques pré-chargées
      const domainTranslations = this.staticTranslations[language as keyof typeof this.staticTranslations] || {};

      // Mettre en cache
      const languageTranslations: LanguageTranslations = {
        [language]: domainTranslations
      };

      this.updateCache(cacheKey, languageTranslations);
      this.updatePerformanceStats(cacheKey, startTime, false);

      return domainTranslations;

    } catch (error) {
      console.error(`❌ Erreur lors de l'assemblage des traductions ${language}:`, error);
      throw error;
    }
  }

  /**
   * Assemble toutes les traductions pour toutes les langues
   */
  async assembleAllLanguages(): Promise<LanguageTranslations> {
    const cacheKey = 'all-languages';

    // Vérifier le cache
    if (this.isCacheValid(cacheKey)) {
      const cached = this.cache.get(cacheKey);
      if (cached) {
        return cached;
      }
    }

    try {
      const languages = ['fr', 'en'];
      const allTranslations: LanguageTranslations = {};

      // Charger toutes les langues
      for (const lang of languages) {
        const domainTranslations = await this.assembleLanguage(lang);
        allTranslations[lang] = domainTranslations;
      }

      // Mettre en cache
      this.updateCache(cacheKey, allTranslations);

      return allTranslations;

    } catch (error) {
      console.error('❌ Erreur lors de l\'assemblage de toutes les traductions:', error);
      throw error;
    }
  }

  /**
   * Charge un domaine spécifique pour une langue (lazy loading)
   */
  async loadDomain(domain: string, language: string): Promise<TranslationFile> {
    const cacheKey = `${language}-${domain}`;

    // Vérifier le cache des domaines
    if (this.domainCache.has(cacheKey)) {
      return this.domainCache.get(cacheKey)!;
    }

    try {
      // Utiliser les données statiques pré-chargées
      const langData = this.staticTranslations[language as keyof typeof this.staticTranslations];
      const domainFile = langData?.[domain as keyof typeof langData] || {};

      // Mettre en cache
      this.domainCache.set(cacheKey, domainFile);

      return domainFile;

    } catch (error) {
      console.error(`❌ Erreur lors du chargement du domaine ${domain} (${language}):`, error);
      throw error;
    }
  }

  /**
   * Invalide le cache
   */
  invalidateCache(): void {
    this.cache.clear();
    this.domainCache.clear();
    this.cacheInfo.clear();
    this.performanceStats.clear();
  }

  /**
   * Invalide le cache pour une langue spécifique
   */
  invalidateLanguageCache(language: string): void {
    const keysToDelete: string[] = [];

    // Trouver toutes les clés liées à cette langue
    this.cache.forEach((_, key) => {
      if (key.includes(language)) {
        keysToDelete.push(key);
      }
    });

    // Supprimer les clés
    keysToDelete.forEach(key => {
      this.cache.delete(key);
      this.cacheInfo.delete(key);
      this.performanceStats.delete(key);
    });

    // Supprimer les domaines de cette langue
    this.domainCache.forEach((_, key) => {
      if (key.startsWith(`${language}-`)) {
        this.domainCache.delete(key);
      }
    });
  }

  /**
   * Obtient les statistiques du cache
   */
  getCacheStats(): {
    totalEntries: number;
    totalDomains: number;
    cacheHitRate: number;
    averageLoadTime: number;
    cacheSize: string;
  } {
    const totalHits = Array.from(this.performanceStats.values())
      .reduce((sum, stats) => sum + stats.cacheHits, 0);
    const totalMisses = Array.from(this.performanceStats.values())
      .reduce((sum, stats) => sum + stats.cacheMisses, 0);
    const totalRequests = totalHits + totalMisses;

    const averageLoadTime = Array.from(this.performanceStats.values())
      .reduce((sum, stats) => sum + stats.loadTime, 0) / this.performanceStats.size || 0;

    // Calculer la taille approximative du cache
    const cacheSize = this.estimateCacheSize();

    return {
      totalEntries: this.cache.size,
      totalDomains: this.domainCache.size,
      cacheHitRate: totalRequests > 0 ? (totalHits / totalRequests) * 100 : 0,
      averageLoadTime: Math.round(averageLoadTime),
      cacheSize: this.formatBytes(cacheSize)
    };
  }

  /**
   * Précharge les domaines essentiels
   */
  async preloadEssentialDomains(language: string = 'fr'): Promise<void> {
    const essentialDomains = ['common', 'navigation', 'dashboard'];

    try {
      const loadPromises = essentialDomains.map(domain =>
        this.loadDomain(domain, language)
      );

      await Promise.all(loadPromises);

    } catch (error) {
      console.error(`❌ Erreur lors du préchargement des domaines essentiels:`, error);
      throw error;
    }
  }

  // Méthodes privées



  /**
   * Vérifie si le cache est valide
   */
  private isCacheValid(cacheKey: string): boolean {
    const cacheInfo = this.cacheInfo.get(cacheKey);
    if (!cacheInfo) return false;

    const now = Date.now();
    return (now - cacheInfo.timestamp) < this.maxCacheAge;
  }

  /**
   * Met à jour le cache
   */
  private updateCache(cacheKey: string, translations: LanguageTranslations): void {
    // Vérifier la taille du cache
    if (this.cache.size >= this.maxCacheSize) {
      this.evictOldestCacheEntry();
    }

    this.cache.set(cacheKey, translations);

    // Mettre à jour les informations de cache
    const domains = Object.keys(translations).flatMap(lang =>
      Object.keys(translations[lang])
    );

    this.cacheInfo.set(cacheKey, {
      timestamp: Date.now(),
      size: this.estimateObjectSize(translations),
      domains
    });
  }

  /**
   * Met à jour les statistiques de performance
   */
  private updatePerformanceStats(cacheKey: string, startTime: number, isHit: boolean): void {
    const loadTime = Date.now() - startTime;
    const existing = this.performanceStats.get(cacheKey) || {
      cacheHits: 0,
      cacheMisses: 0,
      loadTime: 0,
      lastAccess: 0
    };

    this.performanceStats.set(cacheKey, {
      cacheHits: existing.cacheHits + (isHit ? 1 : 0),
      cacheMisses: existing.cacheMisses + (isHit ? 0 : 1),
      loadTime: (existing.loadTime + loadTime) / 2, // Moyenne mobile
      lastAccess: Date.now()
    });
  }

  /**
   * Évince l'entrée de cache la plus ancienne
   */
  private evictOldestCacheEntry(): void {
    let oldestKey = '';
    let oldestTime = Date.now();

    this.cacheInfo.forEach((info, key) => {
      if (info.timestamp < oldestTime) {
        oldestTime = info.timestamp;
        oldestKey = key;
      }
    });

    if (oldestKey) {
      this.cache.delete(oldestKey);
      this.cacheInfo.delete(oldestKey);
      this.performanceStats.delete(oldestKey);
    }
  }

  /**
   * Estime la taille d'un objet en octets
   */
  private estimateObjectSize(obj: any): number {
    return JSON.stringify(obj).length * 2; // Approximation UTF-16
  }

  /**
   * Estime la taille totale du cache
   */
  private estimateCacheSize(): number {
    let totalSize = 0;

    this.cacheInfo.forEach((info) => {
      totalSize += info.size;
    });

    return totalSize;
  }

  /**
   * Formate les octets en format lisible
   */
  private formatBytes(bytes: number): string {
    if (bytes === 0) return '0 B';

    const k = 1024;
    const sizes = ['B', 'KB', 'MB', 'GB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));

    return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
  }
}

// Instance singleton pour l'assembleur
export const translationAssembler = new TranslationAssembler();

// Export pour compatibilité avec le système existant - initialisation différée
let _translations: LanguageTranslations | null = null;

// Fonction pour initialiser les traductions de manière asynchrone
async function initializeTranslations(): Promise<LanguageTranslations> {
  if (!_translations) {
    _translations = await translationAssembler.assembleAllLanguages();
  }
  return _translations;
}

// Export d'une promesse pour les traductions
export const translations = initializeTranslations();

// Export des fonctions utilitaires
export {
  type TranslationFile,
  type DomainTranslations,
  type LanguageTranslations
} from '../types/translation-types';