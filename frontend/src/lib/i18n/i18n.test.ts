import { describe, it, expect, beforeEach, vi } from 'vitest';
import { get } from 'svelte/store';
import { locale } from 'svelte-i18n';
// Note: Using direct svelte-i18n import to avoid circular dependency
import { _ as t } from 'svelte-i18n';
import {
  initI18n, 
  setLocale, 
  translate, 
  hasTranslation, 
  translationErrorHandler,
  getCurrentLocale,
  isLocaleAvailable,
  getAvailableLocales

} from './index';

// Mock localStorage pour les tests
const localStorageMock = {
  getItem: vi.fn(),
  setItem: vi.fn(),
  removeItem: vi.fn(),
  clear: vi.fn(),
};

// Mock window.navigator pour les tests
const navigatorMock = {
  language: 'fr-FR',
  languages: ['fr-FR', 'fr', 'en-US', 'en']
};

// Appliquer les mocks seulement si on est dans un environnement de test
if (typeof window !== 'undefined') {
  Object.defineProperty(window, 'localStorage', {
    value: localStorageMock,
    writable: true
  });
  Object.defineProperty(window, 'navigator', {
    value: navigatorMock,
    writable: true
  });
}

describe('Internationalisation Enhanced System', () => {
  beforeEach(async () => {
    // Nettoyer les mocks avant chaque test
    if (typeof window !== 'undefined') {
      localStorageMock.getItem.mockClear();
      localStorageMock.setItem.mockClear();
    }
    
    // Nettoyer les erreurs avant chaque test
    translationErrorHandler.clearErrorStats();
  });

  describe('Translation Files Structure', () => {
    it('should have valid translation files structure', async () => {
      const frTranslations = await import('./locales/fr.json');
      const enTranslations = await import('./locales/en.json');
      
      // Vérifier que les structures sont cohérentes
      expect(frTranslations.default).toHaveProperty('dashboard');
      expect(enTranslations.default).toHaveProperty('dashboard');
      expect(frTranslations.default).toHaveProperty('common');
      expect(enTranslations.default).toHaveProperty('common');
      expect(frTranslations.default).toHaveProperty('navigation');
      expect(enTranslations.default).toHaveProperty('navigation');
    });

    it('should have correct key translations', async () => {
      const frTranslations = await import('./locales/fr.json');
      const enTranslations = await import('./locales/en.json');
      
      // Vérifier quelques traductions clés
      expect(frTranslations.default.dashboard.title).toBe('Tableau de bord');
      expect(enTranslations.default.dashboard.title).toBe('Dashboard');
      
      expect(frTranslations.default.common.save).toBe('Sauvegarder');
      expect(enTranslations.default.common.save).toBe('Save');
    });
  });

  describe('Locale Management', () => {
    it('should check if locale is available', () => {
      expect(isLocaleAvailable('fr')).toBe(true);
      expect(isLocaleAvailable('en')).toBe(true);
      expect(isLocaleAvailable('es')).toBe(false);
    });

    it('should return available locales', () => {
      const locales = getAvailableLocales();
      expect(locales).toHaveLength(2);
      expect(locales.map(l => l.code)).toEqual(['fr', 'en']);
    });

    it('should validate supported locale codes', () => {
      const locales = getAvailableLocales();
      locales.forEach(locale => {
        expect(locale).toHaveProperty('code');
        expect(locale).toHaveProperty('name');
        expect(locale).toHaveProperty('flag');
        expect(locale.enabled).toBe(true);
      });
    });
  });

  describe('Translation Functions', () => {
    it('should handle missing keys with development fallback', () => {
      const translation = translate('missing.key.test');
      // En mode développement, devrait retourner un indicateur
      expect(translation).toMatch(/\[MISSING:|missing\.key\.test/);
    });

    it('should track missing keys in error handler', () => {
      translate('missing.key.1');
      translate('missing.key.2');
      
      const stats = translationErrorHandler.getErrorStats();
      expect(stats.missingKeysCount).toBeGreaterThan(0);
    });

    it('should clear error stats', () => {
      translate('missing.key');
      translationErrorHandler.clearErrorStats();
      
      const stats = translationErrorHandler.getErrorStats();
      expect(stats.missingKeysCount).toBe(0);
      expect(stats.totalErrors).toBe(0);
    });

    it('should check translation existence', () => {
      // Ces clés devraient exister dans nos fichiers de traduction
      expect(hasTranslation('dashboard.title')).toBe(true);
      expect(hasTranslation('common.save')).toBe(true);
      expect(hasTranslation('nonexistent.key')).toBe(false);
    });
  });

  describe('Error Handling', () => {
    it('should handle interpolation errors gracefully', () => {
      // Tester avec des paramètres qui pourraient causer des erreurs
      const result = translate('common.save', { invalidParam: null });
      expect(typeof result).toBe('string');
      expect(result.length).toBeGreaterThan(0);
    });

    it('should provide error statistics', () => {
      // Générer quelques erreurs
      translate('error.key.1');
      translate('error.key.2');
      
      const stats = translationErrorHandler.getErrorStats();
      expect(stats).toHaveProperty('totalErrors');
      expect(stats).toHaveProperty('missingKeysCount');
      expect(stats).toHaveProperty('errorsByType');
      expect(typeof stats.totalErrors).toBe('number');
      expect(typeof stats.missingKeysCount).toBe('number');
    });
  });

  describe('Configuration', () => {
    it('should have proper i18n configuration', async () => {
      const { I18N_CONFIG } = await import('./config');
      
      expect(I18N_CONFIG).toHaveProperty('defaultLocale');
      expect(I18N_CONFIG).toHaveProperty('fallbackLocale');
      expect(I18N_CONFIG).toHaveProperty('supportedLocales');
      expect(I18N_CONFIG.defaultLocale).toBe('fr');
      expect(I18N_CONFIG.fallbackLocale).toBe('fr');
      expect(Array.isArray(I18N_CONFIG.supportedLocales)).toBe(true);
    });

    it('should have valid locale configurations', async () => {
      const { SUPPORTED_LOCALES } = await import('./config');
      
      SUPPORTED_LOCALES.forEach(locale => {
        expect(locale).toHaveProperty('code');
        expect(locale).toHaveProperty('name');
        expect(locale).toHaveProperty('flag');
        expect(typeof locale.code).toBe('string');
        expect(typeof locale.name).toBe('string');
        expect(typeof locale.flag).toBe('string');
      });
    });
  });
});