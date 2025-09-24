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
      // Charger tous les domaines pour cette langue
      const domainTranslations = await this.loadDomainFiles(language);
      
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
      const languages = await this.getAvailableLanguages();
      const allTranslations: LanguageTranslations = {};
      
      // Charger toutes les langues en parallèle
      const loadPromises = languages.map(async (lang) => {
        const domainTranslations = await this.assembleLanguage(lang);
        return { lang, domainTranslations };
      });
      
      const results = await Promise.all(loadPromises);
      
      // Assembler les résultats
      results.forEach(({ lang, domainTranslations }) => {
        allTranslations[lang] = domainTranslations;
      });
      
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
      // Charger le fichier de domaine
      const domainFile = await this.loadDomainFile(domain, language);
      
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
    for (const key of this.cache.keys()) {
      if (key.includes(language)) {
        keysToDelete.push(key);
      }
    }
    
    // Supprimer les clés
    keysToDelete.forEach(key => {
      this.cache.delete(key);
      this.cacheInfo.delete(key);
      this.performanceStats.delete(key);
    });
    
    // Supprimer les domaines de cette langue
    for (const key of this.domainCache.keys()) {
      if (key.startsWith(`${language}-`)) {
        this.domainCache.delete(key);
      }
    }
    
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
    const essentialDomains = ['common', 'navigation'];
    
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
   * Charge tous les fichiers de domaine pour une langue
   */
  private async loadDomainFiles(language: string): Promise<DomainTranslations> {
    try {
      const domains = await this.getAvailableDomains(language);
      const domainTranslations: DomainTranslations = {};
      
      // Charger tous les domaines en parallèle
      const loadPromises = domains.map(async (domain) => {
        const translations = await this.loadDomainFile(domain, language);
        return { domain, translations };
      });
      
      const results = await Promise.all(loadPromises);
      
      // Assembler les résultats
      results.forEach(({ domain, translations }) => {
        domainTranslations[domain] = translations;
      });
      
      return domainTranslations;
      
    } catch (error) {
      console.error(`❌ Erreur lors du chargement des domaines pour ${language}:`, error);
      throw error;
    }
  }

  /**
   * Charge un fichier de domaine spécifique
   */
  private async loadDomainFile(domain: string, language: string): Promise<TranslationFile> {
    try {
      // Import dynamique du fichier de domaine
      const module = await import(`./${language}/${domain}.json`);
      const translations = module.default || module;
      
      // Valider la structure
      if (!translations || typeof translations !== 'object') {
        throw new Error(`Structure invalide pour ${domain}.json`);
      }
      
      return translations;
      
    } catch (error) {
      console.error(`❌ Erreur lors du chargement de ${domain}.json (${language}):`, error);
      throw error;
    }
  }

  /**
   * Obtient la liste des langues disponibles
   */
  private async getAvailableLanguages(): Promise<string[]> {
    // Pour l'instant, retourner les langues connues
    // Dans une implémentation plus avancée, on pourrait scanner le système de fichiers
    return ['fr', 'en'];
  }

  /**
   * Obtient la liste des domaines disponibles pour une langue
   */
  private async getAvailableDomains(language: string): Promise<string[]> {
    // Liste des domaines connus (standardisés en camelCase)
    // Dans une implémentation plus avancée, on pourrait scanner le répertoire
    return [
      'common',
      'navigation',
      'dashboard',
      'businessPlan',
      'swot',
      'cvp',
      'solutionMatrix',
      'customerReferences',
      'packagedOfferings',
      'apnDesignations',
      'enterprise',
      'narratives'
    ];
  }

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
    
    for (const [key, info] of this.cacheInfo.entries()) {
      if (info.timestamp < oldestTime) {
        oldestTime = info.timestamp;
        oldestKey = key;
      }
    }
    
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
    
    for (const info of this.cacheInfo.values()) {
      totalSize += info.size;
    }
    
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

// Export pour compatibilité avec le système existant
export const translations = await translationAssembler.assembleAllLanguages();

// Export des fonctions utilitaires
export {
  type TranslationFile,
  type DomainTranslations,
  type LanguageTranslations
} from '../types/translation-types';