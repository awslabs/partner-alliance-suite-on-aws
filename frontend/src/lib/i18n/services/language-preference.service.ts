/**
 * Service de gestion des préférences de langue
 * Gère la persistance, la restauration et la synchronisation des préférences utilisateur
 */

import { writable, derived, get } from 'svelte/store';
import { browser } from '$app/environment';
import { locale, setLocale, getCurrentLocale, isLocaleAvailable } from '$lib/i18n';
import { I18N_CONFIG } from '../config';
import type { LocaleConfig } from '../types';

// Types
export interface LanguagePreference {
  locale: string;
  timestamp: string;
  source: 'user' | 'browser' | 'default';
  persistent: boolean;
}

export interface LanguageChangeEvent {
  from: string;
  to: string;
  timestamp: string;
  source: 'user' | 'system';
  success: boolean;
  error?: string;
}

// Stores
export const languagePreference = writable<LanguagePreference | null>(null);
export const languageChangeHistory = writable<LanguageChangeEvent[]>([]);
export const isLanguageChanging = writable<boolean>(false);

// Store dérivé pour obtenir la langue préférée
export const preferredLocale = derived(
  languagePreference,
  ($preference) => $preference?.locale || I18N_CONFIG.defaultLocale
);

// Clés de stockage
const STORAGE_KEYS = {
  PREFERENCE: I18N_CONFIG.storageKey,
  HISTORY: `${I18N_CONFIG.storageKey}_history`,
  SETTINGS: `${I18N_CONFIG.storageKey}_settings`
} as const;

/**
 * Service de gestion des préférences de langue
 */
export class LanguagePreferenceService {
  private static instance: LanguagePreferenceService;
  private initialized = false;
  private changeListeners: ((event: LanguageChangeEvent) => void)[] = [];

  static getInstance(): LanguagePreferenceService {
    if (!LanguagePreferenceService.instance) {
      LanguagePreferenceService.instance = new LanguagePreferenceService();
    }
    return LanguagePreferenceService.instance;
  }

  /**
   * Initialise le service de préférences
   */
  async initialize(): Promise<void> {
    if (this.initialized) return;

    try {
      // Restaurer les préférences sauvegardées
      await this.restorePreferences();
      
      // Écouter les changements de locale
      this.setupLocaleListener();
      
      // Écouter les événements de changement de langue
      this.setupLanguageChangeListener();
      
      this.initialized = true;
      console.log('✅ Service de préférences de langue initialisé');
    } catch (error) {
      console.error('❌ Erreur lors de l\'initialisation du service de préférences:', error);
      throw error;
    }
  }

  /**
   * Restaure les préférences sauvegardées
   */
  private async restorePreferences(): Promise<void> {
    if (!browser) return;

    try {
      // Charger la préférence sauvegardée
      const savedPreference = this.loadPreferenceFromStorage();
      
      if (savedPreference && isLocaleAvailable(savedPreference.locale)) {
        // Appliquer la préférence sauvegardée
        await this.applyLanguagePreference(savedPreference.locale, 'system');
        languagePreference.set(savedPreference);
        
        console.log(`🔄 Préférence de langue restaurée: ${savedPreference.locale}`);
      } else {
        // Détecter la langue du navigateur ou utiliser la langue par défaut
        const detectedLocale = this.detectBrowserLanguage();
        await this.applyLanguagePreference(detectedLocale, 'system');
        
        const newPreference: LanguagePreference = {
          locale: detectedLocale,
          timestamp: new Date().toISOString(),
          source: detectedLocale === I18N_CONFIG.defaultLocale ? 'default' : 'browser',
          persistent: true
        };
        
        languagePreference.set(newPreference);
        this.savePreferenceToStorage(newPreference);
      }
    } catch (error) {
      console.error('❌ Erreur lors de la restauration des préférences:', error);
      
      // Fallback vers la langue par défaut
      const fallbackPreference: LanguagePreference = {
        locale: I18N_CONFIG.defaultLocale,
        timestamp: new Date().toISOString(),
        source: 'default',
        persistent: false
      };
      
      languagePreference.set(fallbackPreference);
    }
  }

  /**
   * Change la langue avec gestion des préférences
   */
  async changeLanguage(
    newLocale: string, 
    persistent = true, 
    source: 'user' | 'system' = 'user'
  ): Promise<void> {
    const currentLocale = getCurrentLocale();
    
    if (newLocale === currentLocale) {
      console.log(`🔄 Langue déjà active: ${newLocale}`);
      return;
    }

    if (!isLocaleAvailable(newLocale)) {
      throw new Error(`Langue non supportée: ${newLocale}`);
    }

    const changeEvent: LanguageChangeEvent = {
      from: currentLocale,
      to: newLocale,
      timestamp: new Date().toISOString(),
      source,
      success: false
    };

    try {
      isLanguageChanging.set(true);
      
      // Appliquer le changement de langue
      await this.applyLanguagePreference(newLocale, source);
      
      // Créer et sauvegarder la nouvelle préférence
      const newPreference: LanguagePreference = {
        locale: newLocale,
        timestamp: new Date().toISOString(),
        source,
        persistent
      };
      
      languagePreference.set(newPreference);
      
      if (persistent) {
        this.savePreferenceToStorage(newPreference);
      }
      
      // Marquer le changement comme réussi
      changeEvent.success = true;
      this.addToHistory(changeEvent);
      
      // Notifier les listeners
      this.notifyChangeListeners(changeEvent);
      
      console.log(`✅ Langue changée avec succès: ${currentLocale} → ${newLocale}`);
      
    } catch (error) {
      changeEvent.success = false;
      changeEvent.error = error instanceof Error ? error.message : String(error);
      
      this.addToHistory(changeEvent);
      this.notifyChangeListeners(changeEvent);
      
      console.error(`❌ Erreur lors du changement de langue vers ${newLocale}:`, error);
      throw error;
      
    } finally {
      isLanguageChanging.set(false);
    }
  }

  /**
   * Applique une préférence de langue
   */
  private async applyLanguagePreference(locale: string, source: 'user' | 'system'): Promise<void> {
    try {
      await setLocale(locale);
      
      // Émettre un événement global pour notifier le changement
      if (browser) {
        window.dispatchEvent(new CustomEvent('languagePreferenceChanged', {
          detail: { locale, source, timestamp: new Date().toISOString() }
        }));
      }
    } catch (error) {
      console.error(`❌ Erreur lors de l'application de la langue ${locale}:`, error);
      throw error;
    }
  }

  /**
   * Détecte la langue préférée du navigateur
   */
  private detectBrowserLanguage(): string {
    if (!browser) return I18N_CONFIG.defaultLocale;

    // Vérifier les langues du navigateur
    const browserLanguages = navigator.languages || [navigator.language];
    
    for (const browserLang of browserLanguages) {
      // Extraire le code de langue (ex: 'fr-FR' -> 'fr')
      const langCode = browserLang.split('-')[0].toLowerCase();
      if (isLocaleAvailable(langCode)) {
        return langCode;
      }
    }
    
    return I18N_CONFIG.defaultLocale;
  }

  /**
   * Charge la préférence depuis le stockage local
   */
  private loadPreferenceFromStorage(): LanguagePreference | null {
    if (!browser) return null;

    try {
      const stored = localStorage.getItem(STORAGE_KEYS.PREFERENCE);
      if (!stored) return null;

      // Support de l'ancien format (string simple)
      if (typeof stored === 'string' && !stored.startsWith('{')) {
        return {
          locale: stored,
          timestamp: new Date().toISOString(),
          source: 'user',
          persistent: true
        };
      }

      // Nouveau format (objet JSON)
      const preference = JSON.parse(stored) as LanguagePreference;
      
      // Validation de base
      if (!preference.locale || typeof preference.locale !== 'string') {
        return null;
      }
      
      return preference;
    } catch (error) {
      console.warn('⚠️ Erreur lors du chargement de la préférence de langue:', error);
      return null;
    }
  }

  /**
   * Sauvegarde la préférence dans le stockage local
   */
  private savePreferenceToStorage(preference: LanguagePreference): void {
    if (!browser || !preference.persistent) return;

    try {
      localStorage.setItem(STORAGE_KEYS.PREFERENCE, JSON.stringify(preference));
    } catch (error) {
      console.warn('⚠️ Erreur lors de la sauvegarde de la préférence de langue:', error);
    }
  }

  /**
   * Ajoute un événement à l'historique
   */
  private addToHistory(event: LanguageChangeEvent): void {
    languageChangeHistory.update(history => {
      const newHistory = [...history, event];
      
      // Limiter l'historique à 50 entrées
      if (newHistory.length > 50) {
        newHistory.splice(0, newHistory.length - 50);
      }
      
      // Sauvegarder l'historique
      if (browser) {
        try {
          localStorage.setItem(STORAGE_KEYS.HISTORY, JSON.stringify(newHistory));
        } catch (error) {
          console.warn('⚠️ Erreur lors de la sauvegarde de l\'historique:', error);
        }
      }
      
      return newHistory;
    });
  }

  /**
   * Configure l'écoute des changements de locale
   */
  private setupLocaleListener(): void {
    locale.subscribe((currentLocale) => {
      if (currentLocale && this.initialized) {
        // Mettre à jour la préférence si elle a changé
        const currentPreference = get(languagePreference);
        if (currentPreference && currentPreference.locale !== currentLocale) {
          const updatedPreference: LanguagePreference = {
            ...currentPreference,
            locale: currentLocale,
            timestamp: new Date().toISOString()
          };
          
          languagePreference.set(updatedPreference);
          
          if (updatedPreference.persistent) {
            this.savePreferenceToStorage(updatedPreference);
          }
        }
      }
    });
  }

  /**
   * Configure l'écoute des événements de changement de langue
   */
  private setupLanguageChangeListener(): void {
    if (!browser) return;

    // Écouter les événements personnalisés de changement de langue
    window.addEventListener('languageChanged', (event: any) => {
      const { from, to, timestamp } = event.detail;
      
      const changeEvent: LanguageChangeEvent = {
        from,
        to,
        timestamp,
        source: 'user',
        success: true
      };
      
      this.addToHistory(changeEvent);
      this.notifyChangeListeners(changeEvent);
    });

    window.addEventListener('languageChangeError', (event: any) => {
      const { targetLocale, error } = event.detail;
      const currentLocale = getCurrentLocale();
      
      const changeEvent: LanguageChangeEvent = {
        from: currentLocale,
        to: targetLocale,
        timestamp: new Date().toISOString(),
        source: 'user',
        success: false,
        error
      };
      
      this.addToHistory(changeEvent);
      this.notifyChangeListeners(changeEvent);
    });
  }

  /**
   * Ajoute un listener pour les changements de langue
   */
  addChangeListener(listener: (event: LanguageChangeEvent) => void): void {
    this.changeListeners.push(listener);
  }

  /**
   * Supprime un listener pour les changements de langue
   */
  removeChangeListener(listener: (event: LanguageChangeEvent) => void): void {
    const index = this.changeListeners.indexOf(listener);
    if (index > -1) {
      this.changeListeners.splice(index, 1);
    }
  }

  /**
   * Notifie tous les listeners des changements
   */
  private notifyChangeListeners(event: LanguageChangeEvent): void {
    this.changeListeners.forEach(listener => {
      try {
        listener(event);
      } catch (error) {
        console.error('❌ Erreur dans un listener de changement de langue:', error);
      }
    });
  }

  /**
   * Obtient les statistiques des préférences
   */
  getPreferenceStats(): {
    currentLocale: string;
    totalChanges: number;
    successfulChanges: number;
    failedChanges: number;
    lastChange?: LanguageChangeEvent;
  } {
    const history = get(languageChangeHistory);
    const currentLocale = getCurrentLocale();
    
    return {
      currentLocale,
      totalChanges: history.length,
      successfulChanges: history.filter(e => e.success).length,
      failedChanges: history.filter(e => !e.success).length,
      lastChange: history[history.length - 1]
    };
  }

  /**
   * Efface l'historique des changements
   */
  clearHistory(): void {
    languageChangeHistory.set([]);
    
    if (browser) {
      try {
        localStorage.removeItem(STORAGE_KEYS.HISTORY);
      } catch (error) {
        console.warn('⚠️ Erreur lors de l\'effacement de l\'historique:', error);
      }
    }
  }

  /**
   * Réinitialise les préférences
   */
  resetPreferences(): void {
    if (!browser) return;

    try {
      // Supprimer du stockage local
      localStorage.removeItem(STORAGE_KEYS.PREFERENCE);
      localStorage.removeItem(STORAGE_KEYS.HISTORY);
      localStorage.removeItem(STORAGE_KEYS.SETTINGS);
      
      // Réinitialiser les stores
      languagePreference.set(null);
      languageChangeHistory.set([]);
      
      console.log('🔄 Préférences de langue réinitialisées');
    } catch (error) {
      console.error('❌ Erreur lors de la réinitialisation des préférences:', error);
    }
  }
}

// Instance singleton
export const languagePreferenceService = LanguagePreferenceService.getInstance();

// Fonctions utilitaires
export async function initializeLanguagePreferences(): Promise<void> {
  return languagePreferenceService.initialize();
}

export async function changeUserLanguage(locale: string): Promise<void> {
  return languagePreferenceService.changeLanguage(locale, true, 'user');
}

export function addLanguageChangeListener(listener: (event: LanguageChangeEvent) => void): void {
  languagePreferenceService.addChangeListener(listener);
}

export function removeLanguageChangeListener(listener: (event: LanguageChangeEvent) => void): void {
  languagePreferenceService.removeChangeListener(listener);
}