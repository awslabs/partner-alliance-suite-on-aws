/**
 * Service multi-langue simplifié
 * Version de compatibilité pour le système i18n ultra-simple
 */

import { changeLanguage, getCurrentLanguage } from '../index';

export interface MultiLanguageConfig {
  defaultLanguage: string;
  supportedLanguages: string[];
}

export interface LanguageChangeEvent {
  locale: string;
  source: 'user' | 'browser' | 'default';
}

// États pour la compatibilité
export const isMultiLanguageReady = { subscribe: (fn: any) => fn(true) };
export const multiLanguageState = { subscribe: (fn: any) => fn({ ready: true }) };
export const performanceMetrics = { subscribe: (fn: any) => fn({}) };

export function getMultiLanguageHealth() {
  return {
    status: 'healthy',
    languages: ['fr', 'en'],
    currentLanguage: getCurrentLanguage()
  };
}

export function addMultiLanguageListener(callback: (event: LanguageChangeEvent) => void) {
  // Dans le système simplifié, pas de listeners complexes
  return () => {}; // Retourne une fonction de cleanup
}

export function removeMultiLanguageListener(callback: (event: LanguageChangeEvent) => void) {
  // Dans le système simplifié, pas de listeners complexes
}

export const multiLanguageService = {
  /**
   * Change la langue
   */
  async setLanguage(locale: string): Promise<void> {
    changeLanguage(locale);
  },

  /**
   * Obtient la langue actuelle
   */
  getCurrentLanguage(): string {
    return getCurrentLanguage();
  },

  /**
   * Obtient les langues supportées
   */
  getSupportedLanguages(): string[] {
    return ['fr', 'en'];
  }
};