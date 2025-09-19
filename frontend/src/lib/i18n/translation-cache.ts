/**
 * Système de cache avancé pour les traductions
 * Gère la mise en cache côté client avec persistance et invalidation intelligente
 */

import { writable, derived, get } from 'svelte/store';
import type { TranslationDomain, DomainTranslations } from './lazy-loader';
  // Note: Using direct svelte-i18n import to avoid circular dependency
  import { _ as t } from 'svelte-i18n';

/**
 * Interface pour les métadonnées de cache
 */
export interface CacheMetadata {
  /** Timestamp de création du cache */
  createdAt: number;
  /** Timestamp de dernière utilisation */
  lastAccessed: number;
  /** Nombre d'accès au cache */
  accessCount: number;
  /** Taille approximative en bytes */
  size: number;
  /** Version des traductions */
  version: string;
  /** TTL (Time To Live) en millisecondes */
  ttl: number;
}

/**
 * Interface pour une entrée de cache
 */
export interface CacheEntry {
  /** Données de traduction */
  data: DomainTranslations;
  /** Métadonnées de cache */
  metadata: CacheMetadata;
}

/**
 * Interface pour les statistiques de cache
 */
export interface CacheStats {
  /** Nombre total d'entrées */
  totalEntries: number;
  /** Taille totale du cache en bytes */
  totalSize: number;
  /** Nombre de hits */
  hits: number;
  /** Nombre de miss */
  misses: number;
  /** Ratio de hit (hits / (hits + misses)) */
  hitRatio: number;
  /** Nombre d'évictions */
  evictions: number;
  /** Entrées par domaine */
  entriesByDomain: Record<string, number>;
  /** Entrées par locale */
  entriesByLocale: Record<string, number>;
}

/**
 * Configuration du cache
 */
export interface CacheConfig {
  /** Taille maximale du cache en bytes */
  maxSize: number;
  /** Nombre maximum d'entrées */
  maxEntries: number;
  /** TTL par défaut en millisecondes */
  defaultTtl: number;
  /** Activer la persistance dans localStorage */
  enablePersistence: boolean;
  /** Clé de stockage dans localStorage */
  storageKey: string;
  /** Activer la compression */
  enableCompression: boolean;
  /** Stratégie d'éviction */
  evictionStrategy: 'lru' | 'lfu' | 'ttl';
}

/**
 * Configuration par défaut du cache
 */
const DEFAULT_CACHE_CONFIG: CacheConfig = {
  maxSize: 5 * 1024 * 1024, // 5MB
  maxEntries: 100,
  defaultTtl: 24 * 60 * 60 * 1000, // 24 heures
  enablePersistence: true,
  storageKey: 'i18n-translation-cache',
  enableCompression: false, // Désactivé par défaut pour la compatibilité
  evictionStrategy: 'lru'
};

/**
 * Classe de cache avancé pour les traductions
 */
export class TranslationCache {
  private cache = new Map<string, CacheEntry>();
  private config: CacheConfig;
  private stats: CacheStats;

  constructor(config: Partial<CacheConfig> = {}) {
    this.config = { ...DEFAULT_CACHE_CONFIG, ...config };
    this.stats = {
      totalEntries: 0,
      totalSize: 0,
      hits: 0,
      misses: 0,
      hitRatio: 0,
      evictions: 0,
      entriesByDomain: {},
      entriesByLocale: {}
    };

    // Charger le cache depuis localStorage si activé
    if (this.config.enablePersistence) {
      this.loadFromStorage();
    }
  }

  /**
   * Génère une clé de cache
   */
  private generateKey(domain: TranslationDomain, locale: string): string {
    return `${locale}-${domain}`;
  }

  /**
   * Calcule la taille approximative d'un objet en bytes
   */
  private calculateSize(data: any): number {
    return new Blob([JSON.stringify(data)]).size;
  }

  /**
   * Vérifie si une entrée est expirée
   */
  private isExpired(entry: CacheEntry): boolean {
    const now = Date.now();
    return now - entry.metadata.createdAt > entry.metadata.ttl;
  }

  /**
   * Met à jour les métadonnées d'accès
   */
  private updateAccessMetadata(entry: CacheEntry): void {
    entry.metadata.lastAccessed = Date.now();
    entry.metadata.accessCount++;
  }

  /**
   * Trouve l'entrée à évincer selon la stratégie configurée
   */
  private findEvictionCandidate(): string | null {
    if (this.cache.size === 0) return null;

    let candidateKey: string | null = null;
    let candidateValue: number | null = null;

    for (const [key, entry] of this.cache.entries()) {
      let value: number;

      switch (this.config.evictionStrategy) {
        case 'lru':
          value = entry.metadata.lastAccessed;
          if (candidateKey === null || value < candidateValue!) {
            candidateKey = key;
            candidateValue = value;
          }
          break;

        case 'lfu':
          value = entry.metadata.accessCount;
          if (candidateKey === null || value < candidateValue!) {
            candidateKey = key;
            candidateValue = value;
          }
          break;

        case 'ttl':
          value = entry.metadata.createdAt + entry.metadata.ttl;
          if (candidateKey === null || value < candidateValue!) {
            candidateKey = key;
            candidateValue = value;
          }
          break;
      }
    }

    return candidateKey;
  }

  /**
   * Évince une entrée du cache
   */
  private evict(key: string): void {
    const entry = this.cache.get(key);
    if (entry) {
      this.stats.totalSize -= entry.metadata.size;
      this.stats.totalEntries--;
      this.stats.evictions++;

      // Mettre à jour les statistiques par domaine/locale
      const [locale, domain] = key.split('-');
      if (this.stats.entriesByLocale[locale]) {
        this.stats.entriesByLocale[locale]--;
      }
      if (this.stats.entriesByDomain[domain]) {
        this.stats.entriesByDomain[domain]--;
      }

      this.cache.delete(key);
    }
  }

  /**
   * Nettoie les entrées expirées
   */
  private cleanupExpired(): void {
    const expiredKeys: string[] = [];

    for (const [key, entry] of this.cache.entries()) {
      if (this.isExpired(entry)) {
        expiredKeys.push(key);
      }
    }

    expiredKeys.forEach(key => this.evict(key));
  }

  /**
   * Assure que le cache respecte les limites de taille
   */
  private enforceSize(): void {
    // Nettoyer d'abord les entrées expirées
    this.cleanupExpired();

    // Évincer des entrées si nécessaire
    while (
      (this.stats.totalSize > this.config.maxSize || 
       this.stats.totalEntries > this.config.maxEntries) &&
      this.cache.size > 0
    ) {
      const candidateKey = this.findEvictionCandidate();
      if (candidateKey) {
        this.evict(candidateKey);
      } else {
        break;
      }
    }
  }

  /**
   * Compresse les données si activé
   */
  private compress(data: DomainTranslations): DomainTranslations {
    if (!this.config.enableCompression) {
      return data;
    }

    // Implémentation simple de compression (suppression des espaces)
    // En production, on pourrait utiliser une vraie bibliothèque de compression
    try {
      const compressed = JSON.parse(JSON.stringify(data, (key, value) => {
        if (typeof value === 'string') {
          return value.trim();
        }
        return value;
      }));
      return compressed;
    } catch (error) {
      console.warn('Erreur de compression, utilisation des données originales:', error);
      return data;
    }
  }

  /**
   * Décompresse les données si nécessaire
   */
  private decompress(data: DomainTranslations): DomainTranslations {
    // Pour cette implémentation simple, pas de décompression nécessaire
    return data;
  }

  /**
   * Sauvegarde le cache dans localStorage
   */
  private saveToStorage(): void {
    if (!this.config.enablePersistence || typeof window === 'undefined') {
      return;
    }

    try {
      const cacheData = {
        entries: Array.from(this.cache.entries()),
        stats: this.stats,
        timestamp: Date.now()
      };

      localStorage.setItem(this.config.storageKey, JSON.stringify(cacheData));
    } catch (error) {
      console.warn('Erreur lors de la sauvegarde du cache:', error);
    }
  }

  /**
   * Charge le cache depuis localStorage
   */
  private loadFromStorage(): void {
    if (typeof window === 'undefined') {
      return;
    }

    try {
      const stored = localStorage.getItem(this.config.storageKey);
      if (!stored) return;

      const cacheData = JSON.parse(stored);
      
      // Vérifier que les données ne sont pas trop anciennes (7 jours)
      const maxAge = 7 * 24 * 60 * 60 * 1000;
      if (Date.now() - cacheData.timestamp > maxAge) {
        localStorage.removeItem(this.config.storageKey);
        return;
      }

      // Restaurer les entrées
      this.cache = new Map(cacheData.entries);
      this.stats = { ...this.stats, ...cacheData.stats };

      // Nettoyer les entrées expirées
      this.cleanupExpired();

      console.log(`✅ Cache i18n restauré: ${this.cache.size} entrées`);
    } catch (error) {
      console.warn('Erreur lors du chargement du cache:', error);
      localStorage.removeItem(this.config.storageKey);
    }
  }

  /**
   * Récupère une traduction du cache
   */
  get(domain: TranslationDomain, locale: string): DomainTranslations | null {
    const key = this.generateKey(domain, locale);
    const entry = this.cache.get(key);

    if (!entry) {
      this.stats.misses++;
      this.updateHitRatio();
      return null;
    }

    if (this.isExpired(entry)) {
      this.evict(key);
      this.stats.misses++;
      this.updateHitRatio();
      return null;
    }

    this.updateAccessMetadata(entry);
    this.stats.hits++;
    this.updateHitRatio();

    return this.decompress(entry.data);
  }

  /**
   * Stocke une traduction dans le cache
   */
  set(domain: TranslationDomain, locale: string, data: DomainTranslations, ttl?: number): void {
    const key = this.generateKey(domain, locale);
    const compressedData = this.compress(data);
    const size = this.calculateSize(compressedData);

    const entry: CacheEntry = {
      data: compressedData,
      metadata: {
        createdAt: Date.now(),
        lastAccessed: Date.now(),
        accessCount: 1,
        size,
        version: '1.0.0',
        ttl: ttl || this.config.defaultTtl
      }
    };

    // Supprimer l'ancienne entrée si elle existe
    if (this.cache.has(key)) {
      this.evict(key);
    }

    // Ajouter la nouvelle entrée
    this.cache.set(key, entry);
    this.stats.totalEntries++;
    this.stats.totalSize += size;

    // Mettre à jour les statistiques par domaine/locale
    this.stats.entriesByLocale[locale] = (this.stats.entriesByLocale[locale] || 0) + 1;
    this.stats.entriesByDomain[domain] = (this.stats.entriesByDomain[domain] || 0) + 1;

    // Assurer les limites de taille
    this.enforceSize();

    // Sauvegarder si persistance activée
    if (this.config.enablePersistence) {
      this.saveToStorage();
    }
  }

  /**
   * Vérifie si une traduction est en cache
   */
  has(domain: TranslationDomain, locale: string): boolean {
    const key = this.generateKey(domain, locale);
    const entry = this.cache.get(key);
    return entry !== undefined && !this.isExpired(entry);
  }

  /**
   * Supprime une traduction du cache
   */
  delete(domain: TranslationDomain, locale: string): boolean {
    const key = this.generateKey(domain, locale);
    if (this.cache.has(key)) {
      this.evict(key);
      return true;
    }
    return false;
  }

  /**
   * Vide complètement le cache
   */
  clear(): void {
    this.cache.clear();
    this.stats = {
      totalEntries: 0,
      totalSize: 0,
      hits: 0,
      misses: 0,
      hitRatio: 0,
      evictions: 0,
      entriesByDomain: {},
      entriesByLocale: {}
    };

    if (this.config.enablePersistence && typeof window !== 'undefined') {
      localStorage.removeItem(this.config.storageKey);
    }
  }

  /**
   * Met à jour le ratio de hit
   */
  private updateHitRatio(): void {
    const total = this.stats.hits + this.stats.misses;
    this.stats.hitRatio = total > 0 ? this.stats.hits / total : 0;
  }

  /**
   * Obtient les statistiques du cache
   */
  getStats(): CacheStats {
    return { ...this.stats };
  }

  /**
   * Obtient la configuration du cache
   */
  getConfig(): CacheConfig {
    return { ...this.config };
  }

  /**
   * Met à jour la configuration du cache
   */
  updateConfig(newConfig: Partial<CacheConfig>): void {
    this.config = { ...this.config, ...newConfig };
    this.enforceSize();
  }

  /**
   * Invalide le cache pour une locale spécifique
   */
  invalidateLocale(locale: string): void {
    const keysToDelete: string[] = [];
    
    for (const key of this.cache.keys()) {
      if (key.startsWith(`${locale}-`)) {
        keysToDelete.push(key);
      }
    }

    keysToDelete.forEach(key => this.evict(key));
  }

  /**
   * Invalide le cache pour un domaine spécifique
   */
  invalidateDomain(domain: TranslationDomain): void {
    const keysToDelete: string[] = [];
    
    for (const key of this.cache.keys()) {
      if (key.endsWith(`-${domain}`)) {
        keysToDelete.push(key);
      }
    }

    keysToDelete.forEach(key => this.evict(key));
  }

  /**
   * Préchauffe le cache avec des domaines essentiels
   */
  async warmup(domains: TranslationDomain[], locales: string[]): Promise<void> {
    // Cette méthode serait utilisée avec le lazy loader
    // pour précharger les domaines essentiels
    console.log(`🔥 Préchauffage du cache pour ${domains.length} domaines et ${locales.length} locales`);
  }
}

/**
 * Instance globale du cache de traductions
 */
export const translationCache = new TranslationCache();

/**
 * Store Svelte pour les statistiques de cache
 */
export const cacheStats = writable<CacheStats>(translationCache.getStats());

/**
 * Met à jour les statistiques de cache
 */
export function updateCacheStats(): void {
  cacheStats.set(translationCache.getStats());
}

/**
 * Store dérivé pour le ratio de hit formaté
 */
export const formattedHitRatio = derived(
  cacheStats,
  ($stats: any) => `${($stats.hitRatio * 100).toFixed(1)}%`
);

/**
 * Store dérivé pour la taille formatée du cache
 */
export const formattedCacheSize = derived(
  cacheStats,
  ($stats: any) => {
    const size = $stats.totalSize;
    if (size < 1024) return `${size} B`;
    if (size < 1024 * 1024) return `${(size / 1024).toFixed(1)} KB`;
    return `${(size / (1024 * 1024)).toFixed(1)} MB`;
  }
);