/**
 * Intégration du système d'assemblage modulaire avec svelte-i18n
 * Maintient la compatibilité avec l'API existante tout en utilisant l'assemblage automatique
 */

import { writable, derived, get } from 'svelte/store';
import { locale, addMessages, register } from 'svelte-i18n';
import { translationAssembler } from './locales/index';
import type { DomainTranslations, LanguageTranslations } from './types/translation-types';

/**
 * Store pour l'état d'initialisation de l'assemblage
 */
export const assemblyInitialized = writable<boolean>(false);

/**
 * Store pour les erreurs d'assemblage
 */
export const assemblyErrors = writable<string[]>([]);

/**
 * Store pour les statistiques d'assemblage
 */
export const assemblyStats = writable<{
  loadedLanguages: string[];
  loadedDomains: number;
  cacheHitRate: number;
  lastUpdate: Date | null;
}>({
  loadedLanguages: [],
  loadedDomains: 0,
  cacheHitRate: 0,
  lastUpdate: null
});

/**
 * Service d'intégration de l'assemblage
 */
class AssemblyIntegrationService {
  private initialized = false;
  private loadingPromises: Map<string, Promise<void>> = new Map();

  /**
   * Initialise l'intégration de l'assemblage avec svelte-i18n
   */
  async initialize(): Promise<void> {
    if (this.initialized) {
      return;
    }

    try {
      
      // Précharger les domaines essentiels pour la langue par défaut
      await translationAssembler.preloadEssentialDomains('fr');
      await translationAssembler.preloadEssentialDomains('en');
      
      // Enregistrer les langues avec svelte-i18n en utilisant l'assemblage
      await this.registerLanguagesWithAssembly();
      
      // Écouter les changements de langue pour charger automatiquement
      this.setupLanguageChangeListener();
      
      this.initialized = true;
      assemblyInitialized.set(true);
      
      
    } catch (error) {
      console.error('❌ Erreur lors de l\'initialisation de l\'assemblage:', error);
      assemblyErrors.update(errors => [...errors, `Initialisation: ${error}`]);
      throw error;
    }
  }

  /**
   * Charge automatiquement les traductions pour une langue
   */
  async loadLanguageTranslations(language: string): Promise<void> {
    const loadingKey = `load-${language}`;
    
    // Éviter les chargements multiples simultanés
    if (this.loadingPromises.has(loadingKey)) {
      return this.loadingPromises.get(loadingKey);
    }

    const loadingPromise = this.performLanguageLoad(language);
    this.loadingPromises.set(loadingKey, loadingPromise);
    
    try {
      await loadingPromise;
    } finally {
      this.loadingPromises.delete(loadingKey);
    }
  }

  /**
   * Charge un domaine spécifique pour la langue courante
   */
  async loadDomain(domain: string, language?: string): Promise<void> {
    // Utiliser une langue par défaut si locale n'est pas disponible
    let targetLanguage = language || 'fr';
    if (!language) {
      try {
        targetLanguage = get(locale) || 'fr';
      } catch (error) {
        console.warn('Impossible d\'obtenir la locale courante, utilisation de "fr" par défaut');
        targetLanguage = 'fr';
      }
    }
    
    try {
      const domainTranslations = await translationAssembler.loadDomain(domain, targetLanguage);
      
      // Enregistrer les traductions du domaine avec svelte-i18n
      const flattenedMessages = this.flattenDomainTranslations(domain, domainTranslations);
      addMessages(targetLanguage, flattenedMessages);
      
      
    } catch (error) {
      console.error(`❌ Erreur lors du chargement du domaine ${domain}:`, error);
      assemblyErrors.update(errors => [...errors, `Domaine ${domain}: ${error}`]);
      throw error;
    }
  }

  /**
   * Invalide le cache et recharge les traductions
   */
  async refreshTranslations(): Promise<void> {
    try {
      translationAssembler.invalidateCache();
      
      // Utiliser une langue par défaut si locale n'est pas disponible
      let currentLanguage = 'fr';
      try {
        currentLanguage = get(locale) || 'fr';
      } catch (error) {
        console.warn('Impossible d\'obtenir la locale courante, utilisation de "fr" par défaut');
      }
      
      await this.loadLanguageTranslations(currentLanguage);
      
      
    } catch (error) {
      console.error('❌ Erreur lors du rafraîchissement:', error);
      assemblyErrors.update(errors => [...errors, `Rafraîchissement: ${error}`]);
      throw error;
    }
  }

  /**
   * Obtient les statistiques de l'assemblage
   */
  getStats(): {
    assemblerStats: any;
    integrationStats: {
      initialized: boolean;
      activeLoadings: number;
      errorCount: number;
    };
  } {
    return {
      assemblerStats: translationAssembler.getCacheStats(),
      integrationStats: {
        initialized: this.initialized,
        activeLoadings: this.loadingPromises.size,
        errorCount: get(assemblyErrors).length
      }
    };
  }

  // Méthodes privées

  /**
   * Enregistre les langues avec svelte-i18n en utilisant l'assemblage
   */
  private async registerLanguagesWithAssembly(): Promise<void> {
    const languages = ['fr', 'en'];
    
    for (const lang of languages) {
      register(lang, async () => {
        try {
          // Utiliser l'assembleur pour obtenir toutes les traductions
          const domainTranslations = await translationAssembler.assembleLanguage(lang);
          
          // Convertir en format plat pour svelte-i18n
          const flattenedTranslations = this.flattenAllDomains(domainTranslations);
          
          return flattenedTranslations;
          
        } catch (error) {
          console.error(`❌ Erreur lors de l'assemblage pour ${lang}:`, error);
          assemblyErrors.update(errors => [...errors, `Assemblage ${lang}: ${error}`]);
          return {}; // Retourner un objet vide en cas d'erreur
        }
      });
    }
  }

  /**
   * Configure l'écoute des changements de langue
   */
  private setupLanguageChangeListener(): void {
    locale.subscribe(async (newLocale) => {
      if (newLocale && this.initialized) {
        try {
          await this.loadLanguageTranslations(newLocale);
          
          // Mettre à jour les statistiques
          this.updateStats();
          
        } catch (error) {
          console.error(`❌ Erreur lors du changement vers ${newLocale}:`, error);
        }
      }
    });
  }

  /**
   * Effectue le chargement d'une langue
   */
  private async performLanguageLoad(language: string): Promise<void> {
    try {
      // Assembler toutes les traductions pour cette langue
      const domainTranslations = await translationAssembler.assembleLanguage(language);
      
      // Convertir et enregistrer avec svelte-i18n
      const flattenedTranslations = this.flattenAllDomains(domainTranslations);
      addMessages(language, flattenedTranslations);
      
      
    } catch (error) {
      console.error(`❌ Erreur lors du chargement de ${language}:`, error);
      throw error;
    }
  }

  /**
   * Aplatit toutes les traductions de domaines en format svelte-i18n
   */
  private flattenAllDomains(domainTranslations: DomainTranslations): Record<string, string> {
    const flattened: Record<string, string> = {};
    
    for (const [domain, translations] of Object.entries(domainTranslations)) {
      const domainFlattened = this.flattenDomainTranslations(domain, translations);
      Object.assign(flattened, domainFlattened);
    }
    
    return flattened;
  }

  /**
   * Aplatit les traductions d'un domaine spécifique
   */
  private flattenDomainTranslations(domain: string, translations: any): Record<string, string> {
    const flattened: Record<string, string> = {};
    
    // Vérifier que translations est un objet valide
    if (!translations || typeof translations !== 'object') {
      console.warn(`Traductions invalides pour le domaine ${domain}:`, translations);
      return flattened;
    }
    
    const flatten = (obj: any, prefix: string) => {
      // Vérifier que obj est un objet valide
      if (!obj || typeof obj !== 'object') {
        return;
      }
      
      for (const [key, value] of Object.entries(obj)) {
        // Ignorer les métadonnées
        if (key === '_metadata') continue;
        
        const fullKey = prefix ? `${prefix}.${key}` : key;
        
        if (typeof value === 'string') {
          flattened[fullKey] = value;
        } else if (typeof value === 'object' && value !== null) {
          flatten(value, fullKey);
        }
      }
    };
    
    // Créer les clés avec préfixe domains.domainName
    flatten(translations, `domains.${domain}`);
    
    // Pour les domaines essentiels, créer aussi des clés sans préfixe pour compatibilité
    if (domain === 'common' || domain === 'navigation') {
      flatten(translations, domain);
    }
    
    return flattened;
  }

  /**
   * Met à jour les statistiques
   */
  private updateStats(): void {
    const stats = translationAssembler.getCacheStats();
    
    assemblyStats.set({
      loadedLanguages: ['fr', 'en'], // Pour l'instant, statique
      loadedDomains: stats.totalDomains,
      cacheHitRate: stats.cacheHitRate,
      lastUpdate: new Date()
    });
  }
}

// Instance singleton du service d'intégration
export const assemblyIntegrationService = new AssemblyIntegrationService();

/**
 * Fonction d'initialisation pour l'assemblage
 */
export async function initializeAssembly(): Promise<void> {
  await assemblyIntegrationService.initialize();
}

/**
 * Fonction pour charger un domaine à la demande
 */
export async function loadDomainOnDemand(domain: string, language?: string): Promise<void> {
  await assemblyIntegrationService.loadDomain(domain, language);
}

/**
 * Fonction pour rafraîchir les traductions
 */
export async function refreshTranslations(): Promise<void> {
  await assemblyIntegrationService.refreshTranslations();
}

/**
 * Store dérivé pour vérifier si l'assemblage est prêt
 */
export const isAssemblyReady = derived(
  [assemblyInitialized],
  ([$initialized]) => $initialized
);

/**
 * Fonction utilitaire pour attendre que l'assemblage soit prêt
 */
export function waitForAssembly(): Promise<void> {
  return new Promise((resolve) => {
    const unsubscribe = assemblyInitialized.subscribe((initialized) => {
      if (initialized) {
        unsubscribe();
        resolve();
      }
    });
  });
}