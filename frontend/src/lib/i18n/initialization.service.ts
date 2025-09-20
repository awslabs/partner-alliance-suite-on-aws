/**
 * Service d'initialisation robuste du système i18n
 * Gère l'initialisation automatique, le préchargement, les fallbacks et la validation
 */

import { get } from 'svelte/store';
import { init, register, locale, waitLocale } from 'svelte-i18n';
import { writable, derived } from 'svelte/store';
import { 
  I18N_CONFIG, 
  SUPPORTED_LOCALES, 
  detectPreferredLocale, 
  isSupportedLocale 
} from './config';
import { 
  preloadEssentialDomains,
  TranslationDomain,
  loadDomainTranslations 
} from './lazy-loader';
import { translationErrorHandler } from './error-handler';
import { translationErrors } from './index';
import type { LocaleConfig, TranslationError } from './types';

/**
 * États d'initialisation possibles
 */
export enum InitializationState {
  NOT_STARTED = 'not_started',
  INITIALIZING = 'initializing',
  PRELOADING_ESSENTIALS = 'preloading_essentials',
  VALIDATING = 'validating',
  READY = 'ready',
  ERROR = 'error',
  FALLBACK_MODE = 'fallback_mode'
}

/**
 * Interface pour les statistiques d'initialisation
 */
export interface InitializationStats {
  state: InitializationState;
  currentLocale: string;
  targetLocale: string;
  startTime: number;
  endTime?: number;
  duration?: number;
  essentialDomainsLoaded: string[];
  errors: TranslationError[];
  fallbackUsed: boolean;
  validationPassed: boolean;
}

/**
 * Configuration d'initialisation
 */
export interface InitializationConfig {
  /** Clés essentielles à précharger */
  essentialKeys: string[];
  /** Domaines à précharger */
  essentialDomains: TranslationDomain[];
  /** Timeout pour l'initialisation (ms) */
  initTimeout: number;
  /** Timeout pour le préchargement (ms) */
  preloadTimeout: number;
  /** Nombre de tentatives de retry */
  maxRetries: number;
  /** Délai entre les tentatives (ms) */
  retryDelay: number;
  /** Validation stricte des traductions */
  strictValidation: boolean;
}

/**
 * Configuration par défaut
 */
const DEFAULT_INIT_CONFIG: InitializationConfig = {
  essentialKeys: [
    'common.actions.save',
    'common.actions.cancel',
    'common.actions.back',
    'common.states.loading',
    'common.states.error',
    'common.messages.errorGeneric',
    'navigation.main.dashboard',
    'navigation.breadcrumbs.home'
  ],
  essentialDomains: [
    TranslationDomain.COMMON,
    TranslationDomain.NAVIGATION
  ],
  initTimeout: 10000, // 10 secondes
  preloadTimeout: 5000, // 5 secondes
  maxRetries: 3,
  retryDelay: 1000, // 1 seconde
  strictValidation: false
};

/**
 * Store pour l'état d'initialisation
 */
export const initializationState = writable<InitializationState>(InitializationState.NOT_STARTED);

/**
 * Store pour les statistiques d'initialisation
 */
export const initializationStats = writable<InitializationStats>({
  state: InitializationState.NOT_STARTED,
  currentLocale: I18N_CONFIG.defaultLocale,
  targetLocale: I18N_CONFIG.defaultLocale,
  startTime: 0,
  essentialDomainsLoaded: [],
  errors: [],
  fallbackUsed: false,
  validationPassed: false
});

/**
 * Store pour indiquer si l'initialisation est terminée
 */
export const isI18nReady = derived(
  initializationState,
  ($state) => $state === InitializationState.READY || $state === InitializationState.FALLBACK_MODE
);

/**
 * Store pour indiquer si on est en mode fallback
 */
export const isInFallbackMode = derived(
  initializationState,
  ($state) => $state === InitializationState.FALLBACK_MODE
);

/**
 * Service d'initialisation robuste
 */
export class I18nInitializationService {
  private static instance: I18nInitializationService;
  private config: InitializationConfig;
  private initPromise: Promise<void> | null = null;
  private retryCount = 0;

  private constructor(config: Partial<InitializationConfig> = {}) {
    this.config = { ...DEFAULT_INIT_CONFIG, ...config };
  }

  /**
   * Obtient l'instance singleton du service
   */
  public static getInstance(config?: Partial<InitializationConfig>): I18nInitializationService {
    if (!I18nInitializationService.instance) {
      I18nInitializationService.instance = new I18nInitializationService(config);
    }
    return I18nInitializationService.instance;
  }

  /**
   * Initialise le système i18n de manière robuste
   */
  public async initialize(): Promise<void> {
    // Éviter les initialisations multiples
    if (this.initPromise) {
      return this.initPromise;
    }

    this.initPromise = this.performInitialization();
    return this.initPromise;
  }

  /**
   * Effectue l'initialisation complète
   */
  private async performInitialization(): Promise<void> {
    const startTime = Date.now();
    
    try {
      // Étape 1: Démarrer l'initialisation
      this.updateState(InitializationState.INITIALIZING);
      this.updateStats({
        state: InitializationState.INITIALIZING,
        startTime,
        targetLocale: this.detectTargetLocale(),
        currentLocale: I18N_CONFIG.defaultLocale,
        essentialDomainsLoaded: [],
        errors: [],
        fallbackUsed: false,
        validationPassed: false
      });

      console.log('🚀 Démarrage de l\'initialisation i18n robuste');

      // Étape 2: Enregistrer les locales supportées
      await this.registerSupportedLocales();

      // Étape 3: Initialiser svelte-i18n
      await this.initializeSvelteI18n();

      // Étape 4: Configurer la locale cible
      const targetLocale = this.detectTargetLocale();
      await this.setTargetLocale(targetLocale);

      // Étape 5: Précharger les domaines essentiels
      this.updateState(InitializationState.PRELOADING_ESSENTIALS);
      await this.preloadEssentialContent(targetLocale);

      // Étape 6: Valider l'initialisation
      this.updateState(InitializationState.VALIDATING);
      const validationPassed = await this.validateInitialization(targetLocale);

      // Étape 7: Finaliser
      const endTime = Date.now();
      const finalState = validationPassed ? InitializationState.READY : InitializationState.FALLBACK_MODE;
      
      this.updateState(finalState);
      this.updateStats({
        state: finalState,
        endTime,
        duration: endTime - startTime,
        validationPassed,
        fallbackUsed: !validationPassed
      });

      console.log(`✅ Initialisation i18n terminée en ${endTime - startTime}ms - État: ${finalState}`);

    } catch (error) {
      await this.handleInitializationError(error as Error, startTime);
    }
  }

  /**
   * Enregistre toutes les locales supportées
   */
  private async registerSupportedLocales(): Promise<void> {
    try {
      for (const localeConfig of SUPPORTED_LOCALES) {
        if (localeConfig.enabled) {
          register(localeConfig.code, () => import(`./locales/${localeConfig.code}.json`));
          console.log(`📝 Locale enregistrée: ${localeConfig.code} (${localeConfig.name})`);
        }
      }
    } catch (error) {
      console.error('❌ Erreur lors de l\'enregistrement des locales:', error);
      throw new Error(`Échec de l'enregistrement des locales: ${error}`);
    }
  }

  /**
   * Initialise svelte-i18n avec timeout
   */
  private async initializeSvelteI18n(): Promise<void> {
    return new Promise((resolve, reject) => {
      const timeout = setTimeout(() => {
        reject(new Error(`Timeout d'initialisation svelte-i18n (${this.config.initTimeout}ms)`));
      }, this.config.initTimeout);

      try {
        init({
          fallbackLocale: I18N_CONFIG.fallbackLocale,
          initialLocale: I18N_CONFIG.defaultLocale,
        });

        clearTimeout(timeout);
        resolve();
      } catch (error) {
        clearTimeout(timeout);
        reject(error);
      }
    });
  }

  /**
   * Détecte la locale cible selon la configuration
   */
  private detectTargetLocale(): string {
    if (!I18N_CONFIG.autoDetect) {
      return I18N_CONFIG.defaultLocale;
    }

    try {
      return detectPreferredLocale();
    } catch (error) {
      console.warn('⚠️ Erreur lors de la détection de locale, utilisation de la locale par défaut:', error);
      return I18N_CONFIG.defaultLocale;
    }
  }

  /**
   * Configure la locale cible avec gestion d'erreur
   */
  private async setTargetLocale(targetLocale: string): Promise<void> {
    try {
      // Valider que la locale est supportée
      if (!isSupportedLocale(targetLocale)) {
        console.warn(`⚠️ Locale non supportée: ${targetLocale}, utilisation de ${I18N_CONFIG.fallbackLocale}`);
        targetLocale = I18N_CONFIG.fallbackLocale;
      }

      // Configurer la locale
      locale.set(targetLocale);
      
      // Attendre que la locale soit chargée avec timeout
      await Promise.race([
        waitLocale(),
        new Promise((_, reject) => 
          setTimeout(() => reject(new Error('Timeout de chargement de locale')), this.config.initTimeout)
        )
      ]);

      // Persister la langue si configuré
      if (typeof window !== 'undefined' && I18N_CONFIG.persistLocale) {
        try {
          localStorage.setItem(I18N_CONFIG.storageKey, targetLocale);
        } catch (error) {
          console.warn('⚠️ Impossible de persister la locale:', error);
        }
      }

      this.updateStats({ currentLocale: targetLocale });
      console.log(`🌐 Locale configurée: ${targetLocale}`);

    } catch (error) {
      console.error(`❌ Erreur lors de la configuration de la locale ${targetLocale}:`, error);
      throw error;
    }
  }

  /**
   * Précharge le contenu essentiel avec timeout et retry
   */
  private async preloadEssentialContent(targetLocale: string): Promise<void> {
    let attempt = 0;
    const maxAttempts = this.config.maxRetries + 1;

    while (attempt < maxAttempts) {
      try {
        console.log(`📦 Préchargement des domaines essentiels (tentative ${attempt + 1}/${maxAttempts})`);

        // Précharger les domaines essentiels avec timeout
        await Promise.race([
          preloadEssentialDomains(targetLocale),
          new Promise((_, reject) => 
            setTimeout(() => reject(new Error('Timeout de préchargement')), this.config.preloadTimeout)
          )
        ]);

        // Mettre à jour les statistiques
        this.updateStats({
          essentialDomainsLoaded: this.config.essentialDomains.map(d => d.toString())
        });

        console.log('✅ Domaines essentiels préchargés avec succès');
        return;

      } catch (error) {
        attempt++;
        console.warn(`⚠️ Échec du préchargement (tentative ${attempt}/${maxAttempts}):`, error);

        if (attempt >= maxAttempts) {
          console.error('❌ Échec définitif du préchargement des domaines essentiels');
          throw new Error(`Échec du préchargement après ${maxAttempts} tentatives: ${error}`);
        }

        // Attendre avant la prochaine tentative
        await new Promise(resolve => setTimeout(resolve, this.config.retryDelay));
      }
    }
  }

  /**
   * Valide que l'initialisation s'est bien déroulée
   */
  private async validateInitialization(targetLocale: string): Promise<boolean> {
    try {
      console.log('🔍 Validation de l\'initialisation i18n');

      // Vérifier que la locale est correctement configurée
      const currentLocale = get(locale);
      if (currentLocale !== targetLocale) {
        console.warn(`⚠️ Locale incorrecte: attendue ${targetLocale}, actuelle ${currentLocale}`);
        // En mode non-strict, on accepte la locale actuelle si elle est supportée
        if (this.config.strictValidation) {
          return false;
        } else if (isSupportedLocale(currentLocale)) {
          console.log(`✅ Locale actuelle ${currentLocale} acceptée (mode permissif)`);
          // Mettre à jour la locale cible pour correspondre à la locale actuelle
          this.updateStats({ targetLocale: currentLocale });
        }
      }

      // Vérifier que les clés essentielles sont disponibles
      const missingKeys: string[] = [];
      for (const key of this.config.essentialKeys) {
        if (!translationErrorHandler.keyExists(key, targetLocale)) {
          missingKeys.push(key);
        }
      }

      if (missingKeys.length > 0) {
        console.warn('⚠️ Clés essentielles manquantes:', missingKeys);
        if (this.config.strictValidation) {
          return false;
        }
      }

      // Vérifier que les domaines essentiels sont chargés
      for (const domain of this.config.essentialDomains) {
        try {
          await loadDomainTranslations(domain, targetLocale);
        } catch (error) {
          console.warn(`⚠️ Domaine essentiel non chargé: ${domain}`, error);
          if (this.config.strictValidation) {
            return false;
          }
        }
      }

      console.log('✅ Validation de l\'initialisation réussie');
      return true;

    } catch (error) {
      console.error('❌ Erreur lors de la validation:', error);
      return false;
    }
  }

  /**
   * Gère les erreurs d'initialisation avec fallback
   */
  private async handleInitializationError(error: Error, startTime: number): Promise<void> {
    console.error('❌ Erreur critique lors de l\'initialisation i18n:', error);

    // Ajouter l'erreur aux statistiques
    const translationError: TranslationError = {
      type: 'file_load_error',
      key: 'initialization',
      message: `Erreur d'initialisation: ${error.message}`,
      timestamp: new Date().toISOString(),
      context: { error: error.message, retryCount: this.retryCount }
    };

    this.updateStats({
      errors: [...get(initializationStats).errors, translationError]
    });

    // Tentative de retry si possible
    if (this.retryCount < this.config.maxRetries) {
      this.retryCount++;
      console.log(`🔄 Tentative de retry ${this.retryCount}/${this.config.maxRetries}`);
      
      await new Promise(resolve => setTimeout(resolve, this.config.retryDelay));
      
      // Réinitialiser la promesse pour permettre un nouveau try
      this.initPromise = null;
      return this.initialize();
    }

    // Fallback vers le mode dégradé
    try {
      console.log('🆘 Activation du mode fallback');
      await this.activateFallbackMode();
      
      const endTime = Date.now();
      this.updateState(InitializationState.FALLBACK_MODE);
      this.updateStats({
        state: InitializationState.FALLBACK_MODE,
        endTime,
        duration: endTime - startTime,
        fallbackUsed: true,
        validationPassed: false
      });

    } catch (fallbackError) {
      console.error('❌ Échec du mode fallback:', fallbackError);
      
      const endTime = Date.now();
      this.updateState(InitializationState.ERROR);
      this.updateStats({
        state: InitializationState.ERROR,
        endTime,
        duration: endTime - startTime,
        fallbackUsed: false,
        validationPassed: false
      });

      throw new Error(`Échec complet de l'initialisation i18n: ${error.message}`);
    }
  }

  /**
   * Active le mode fallback avec configuration minimale
   */
  private async activateFallbackMode(): Promise<void> {
    try {
      // Forcer la locale par défaut
      locale.set(I18N_CONFIG.fallbackLocale);
      
      // Essayer de charger au moins les traductions de base
      try {
        await waitLocale();
      } catch (error) {
        console.warn('⚠️ Impossible de charger la locale de fallback, mode dégradé activé');
      }

      // Persister le mode fallback
      if (typeof window !== 'undefined') {
        try {
          localStorage.setItem(I18N_CONFIG.storageKey, I18N_CONFIG.fallbackLocale);
          localStorage.setItem('i18n_fallback_mode', 'true');
        } catch (error) {
          console.warn('⚠️ Impossible de persister le mode fallback');
        }
      }

      console.log('🆘 Mode fallback activé avec succès');
    } catch (error) {
      console.error('❌ Erreur lors de l\'activation du mode fallback:', error);
      throw error;
    }
  }

  /**
   * Met à jour l'état d'initialisation
   */
  private updateState(state: InitializationState): void {
    initializationState.set(state);
  }

  /**
   * Met à jour les statistiques d'initialisation
   */
  private updateStats(updates: Partial<InitializationStats>): void {
    initializationStats.update(current => ({ ...current, ...updates }));
  }

  /**
   * Vérifie si l'initialisation est terminée
   */
  public isReady(): boolean {
    const state = get(initializationState);
    return state === InitializationState.READY || state === InitializationState.FALLBACK_MODE;
  }

  /**
   * Obtient les statistiques actuelles
   */
  public getStats(): InitializationStats {
    return get(initializationStats);
  }

  /**
   * Réinitialise le service (pour les tests)
   */
  public reset(): void {
    this.initPromise = null;
    this.retryCount = 0;
    this.updateState(InitializationState.NOT_STARTED);
    this.updateStats({
      state: InitializationState.NOT_STARTED,
      currentLocale: I18N_CONFIG.defaultLocale,
      targetLocale: I18N_CONFIG.defaultLocale,
      startTime: 0,
      essentialDomainsLoaded: [],
      errors: [],
      fallbackUsed: false,
      validationPassed: false
    });
  }
}

/**
 * Instance globale du service d'initialisation
 */
export const i18nInitService = I18nInitializationService.getInstance();

/**
 * Fonction d'initialisation simplifiée pour l'usage externe
 */
export async function initializeI18nRobust(config?: Partial<InitializationConfig>): Promise<void> {
  const service = I18nInitializationService.getInstance(config);
  return service.initialize();
}

/**
 * Hook pour attendre que l'i18n soit prêt
 */
export function waitForI18nReady(): Promise<void> {
  return new Promise((resolve) => {
    // Check if already ready
    const currentState = get(isI18nReady);
    if (currentState) {
      resolve();
      return;
    }

    // Subscribe to changes
    let unsubscribe: (() => void) | undefined;
    
    try {
      unsubscribe = isI18nReady.subscribe((ready) => {
        if (ready && unsubscribe) {
          unsubscribe();
          resolve();
        }
      });
    } catch (error) {
      console.error('Erreur lors de l\'abonnement à isI18nReady:', error);
      // Fallback: resolve immediately to avoid blocking
      resolve();
    }
  });
}