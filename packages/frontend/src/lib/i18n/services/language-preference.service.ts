/**
 * Service de gestion des préférences de langue
 * Version simplifiée pour le système i18n ultra-simple
 */

import { changeLanguage, getCurrentLanguage } from '../index';

export interface LanguageChangeEvent {
  locale: string;
  source: 'user' | 'browser' | 'default';
}

/**
 * Change la langue de l'utilisateur
 */
export async function changeUserLanguage(locale: string): Promise<void> {
  changeLanguage(locale);
}

/**
 * Service de gestion des préférences de langue
 */
export const languagePreferenceService = {
  /**
   * Change la langue
   */
  async changeLanguage(locale: string, persist: boolean = true, source: 'user' | 'system' = 'user'): Promise<void> {
    changeLanguage(locale);
  },

  /**
   * Obtient la langue actuelle
   */
  getCurrentLanguage(): string {
    return getCurrentLanguage();
  },

  /**
   * Initialise les préférences de langue
   */
  async initialize(): Promise<void> {
    // Déjà géré par initI18n()
  }
};