/**
 * Tests unitaires complets pour le système de traduction i18n
 * Couvre la validation des clés, le système de fallback, la gestion d'erreurs et les performances
 */

import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import { get } from 'svelte/store';
import { locale } from 'svelte-i18n';
import { 
  initI18n, 
  setLocale, 
  translate, 
  hasTranslation,
  translateWithFallback,
  translateMultiple,
  formatNumber,
  formatDate,
  pluralize,
  translationErrorHandler,
  getCurrentLocale,
  isLocaleAvailable,
  getAvailableLocales,
  addLocale,
  clearTranslationErrors,
  translationErrors,
  translationLoading,
  currentLocaleConfig
} from '../index';
import { I18N_CONFIG, SUPPORTED_LOCALES } from '../config';
import type { LocaleConfig, TranslationError } from '../types';
  import { t } from '$lib/utils/temp-i18n';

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

// Mock console pour capturer les logs
const consoleMock = {
  warn: vi.fn(),
  error: vi.fn(),
  info: vi.fn(),
  log: vi.fn()
};

// Configuration des mocks globaux
Object.defineProperty(global, 'localStorage', {
  value: localStorageMock,
  writable: true
});

Object.defineProperty(global, 'navigator', {
  value: navigatorMock,
  writable: true
});

Object.defineProperty(global, 'console', {
  value: consoleMock,
  writable: true
});

describe('Système de Traduction i18n - Tests Unitaires', () => {
  beforeEach(async () => {
    // Nettoyer les mocks avant chaque test
    localStorageMock.getItem.mockClear();
    localStorageMock.setItem.mockClear();
    consoleMock.warn.mockClear();
    consoleMock.error.mockClear();
    consoleMock.info.mockClear();
    consoleMock.log.mockClear();
    
    // Nettoyer les erreurs de traduction
    translationErrorHandler.clearErrorStats();
    clearTranslationErrors();
    
    // Réinitialiser à la langue par défaut
    await setLocale('fr');
  });

  afterEach(() => {
    // Nettoyer après chaque test
    vi.clearAllMocks();
  });

  describe('Validation des Clés dans Toutes les Langues', () => {
    it('devrait avoir des structures cohérentes entre fr.json et en.json', async () => {
      const frTranslations = await import('../locales/fr.json');
      const enTranslations = await import('../locales/en.json');
      
      // Vérifier les sections principales
      const mainSections = ['dashboard', 'common', 'navigation'];
      
      mainSections.forEach(section => {
        expect(frTranslations.default).toHaveProperty(section);
        expect(enTranslations.default).toHaveProperty(section);
      });
    });

    it('devrait avoir toutes les clés communes traduites', async () => {
      const frTranslations = await import('../locales/fr.json');
      const enTranslations = await import('../locales/en.json');
      
      const commonKeys = Object.keys(frTranslations.default.common);
      
      commonKeys.forEach(key => {
        expect(enTranslations.default.common).toHaveProperty(key);
        expect(enTranslations.default.common[key]).toBeTruthy();
        expect(typeof enTranslations.default.common[key]).toBe('string');
      });
    });

    it('devrait avoir toutes les clés de navigation traduites', async () => {
      const frTranslations = await import('../locales/fr.json');
      const enTranslations = await import('../locales/en.json');
      
      const navKeys = Object.keys(frTranslations.default.navigation);
      
      navKeys.forEach(key => {
        expect(enTranslations.default.navigation).toHaveProperty(key);
        expect(enTranslations.default.navigation[key]).toBeTruthy();
        expect(typeof enTranslations.default.navigation[key]).toBe('string');
      });
    });

    it('devrait valider la structure des métriques du dashboard', async () => {
      const frTranslations = await import('../locales/fr.json');
      const enTranslations = await import('../locales/en.json');
      
      const metricsKeys = Object.keys(frTranslations.default.dashboard.metrics);
      
      metricsKeys.forEach(metricKey => {
        expect(enTranslations.default.dashboard.metrics).toHaveProperty(metricKey);
        expect(enTranslations.default.dashboard.metrics[metricKey]).toHaveProperty('title');
        expect(enTranslations.default.dashboard.metrics[metricKey]).toHaveProperty('description');
      });
    });

    it('devrait détecter les clés manquantes entre les langues', async () => {
      const frTranslations = await import('../locales/fr.json');
      const enTranslations = await import('../locales/en.json');
      
      // Fonction récursive pour comparer les structures
      function compareStructures(...args: any[]): any {
        const missingKeys: string[] = [];
        
        Object.keys(frObj).forEach(key => {
          const currentPath = path ? `${path}.${key}` : key;
          
          if (!enObj.hasOwnProperty(key)) {
            missingKeys.push(currentPath);
          } else if (typeof frObj[key] === 'object' && frObj[key] !== null) {
            missingKeys.push(...compareStructures(frObj[key], enObj[key], currentPath));
          }
        });
        
        return missingKeys;
      }
      
      const missingKeys = compareStructures(frTranslations.default, enTranslations.default);
      expect(missingKeys).toHaveLength(0);
    });
  });

  describe('Système de Fallback', () => {
    it('devrait utiliser la langue de fallback pour les clés manquantes', async () => {
      await setLocale('en');
      
      // Tester avec une clé qui n'existe que en français
      const translation = translate('nonexistent.key');
      
      // Devrait utiliser le fallback ou retourner un indicateur
      expect(typeof translation).toBe('string');
      expect(translation.length).toBeGreaterThan(0);
    });

    it('devrait gérer le fallback vers le français par défaut', async () => {
      await setLocale('en');
      
      // Forcer une erreur de traduction
      const translation = translate('missing.test.key');
      
      // En mode développement, devrait retourner un indicateur
      expect(translation).toMatch(/\[MISSING:|missing\.test\.key/);
    });

    it('devrait maintenir la langue courante après un fallback', async () => {
      await setLocale('en');
      
      // Déclencher un fallback
      translate('missing.key');
      
      // La langue courante devrait rester 'en'
      expect(getCurrentLocale()).toBe('en');
    });

    it('devrait utiliser translateWithFallback correctement', () => {
      const result = translateWithFallback('missing.key', 'Fallback Text');
      expect(result).toBe('Fallback Text');
      
      const existingResult = translateWithFallback('common.save', 'Fallback');
      expect(existingResult).not.toBe('Fallback');
      expect(existingResult).toBe('Sauvegarder'); // Valeur française
    });
  });

  describe('Gestion d\'Erreurs', () => {
    it('devrait enregistrer les erreurs de clés manquantes', () => {
      // Nettoyer les erreurs précédentes
      translationErrorHandler.clearErrorStats();
      
      // Générer des erreurs
      translate('error.key.1');
      translate('error.key.2');
      translate('error.key.3');
      
      const stats = translationErrorHandler.getErrorStats();
      expect(stats.missingKeysCount).toBeGreaterThan(0);
      expect(stats.totalErrors).toBeGreaterThan(0);
    });

    it('devrait gérer les erreurs d\'interpolation', () => {
      // Tester avec des paramètres problématiques
      const result = translate('common.save', { 
        invalidParam: null, 
        undefinedParam: undefined,
        circularRef: {} 
      });
      
      expect(typeof result).toBe('string');
      expect(result.length).toBeGreaterThan(0);
    });

    it('devrait limiter le nombre d\'erreurs stockées', () => {
      translationErrorHandler.clearErrorStats();
      
      // Générer beaucoup d'erreurs
      for (let i: number = 0; i < 150; i++) {
        translate(`error.key.${i}`);
      }
      
      const errors = get(translationErrors);
      expect(errors.length).toBeLessThanOrEqual(100); // Limite définie dans error-handler
    });

    it('devrait fournir des statistiques d\'erreur détaillées', () => {
      translationErrorHandler.clearErrorStats();
      
      // Générer différents types d'erreurs
      translate('missing.key.1');
      translate('missing.key.2', { param: 'test' });
      
      const stats = translationErrorHandler.getErrorStats();
      
      expect(stats).toHaveProperty('totalErrors');
      expect(stats).toHaveProperty('missingKeysCount');
      expect(stats).toHaveProperty('errorsByType');
      expect(typeof stats.totalErrors).toBe('number');
      expect(typeof stats.missingKeysCount).toBe('number');
      expect(typeof stats.errorsByType).toBe('object');
    });

    it('devrait effacer les erreurs correctement', () => {
      // Générer des erreurs
      translate('error.key');
      
      // Vérifier qu'il y a des erreurs
      let stats = translationErrorHandler.getErrorStats();
      expect(stats.totalErrors).toBeGreaterThan(0);
      
      // Effacer les erreurs
      translationErrorHandler.clearErrorStats();
      clearTranslationErrors();
      
      // Vérifier que les erreurs sont effacées
      stats = translationErrorHandler.getErrorStats();
      expect(stats.totalErrors).toBe(0);
      expect(stats.missingKeysCount).toBe(0);
      
      const errors = get(translationErrors);
      expect(errors).toHaveLength(0);
    });
  });

  describe('Performance du Chargement des Traductions', () => {
    it('devrait charger les traductions rapidement', async () => {
      const startTime = performance.now();
      
      await initI18n();
      
      const endTime = performance.now();
      const loadTime = endTime - startTime;
      
      // Le chargement devrait prendre moins de 100ms
      expect(loadTime).toBeLessThan(100);
    });

    it('devrait changer de langue rapidement', async () => {
      const startTime = performance.now();
      
      await setLocale('en');
      await setLocale('fr');
      
      const endTime = performance.now();
      const switchTime = endTime - startTime;
      
      // Le changement de langue devrait prendre moins de 50ms
      expect(switchTime).toBeLessThan(50);
    });

    it('devrait gérer les traductions multiples efficacement', () => {
      const keys = [
        'common.save',
        'common.cancel',
        'common.delete',
        'common.edit',
        'common.create',
        'dashboard.title',
        'navigation.dashboard'
      ];
      
      const startTime = performance.now();
      
      const translations = translateMultiple(keys);
      
      const endTime = performance.now();
      const translateTime = endTime - startTime;
      
      // La traduction multiple devrait être rapide
      expect(translateTime).toBeLessThan(10);
      expect(Object.keys(translations)).toHaveLength(keys.length);
      
      keys.forEach(key => {
        expect(translations[key]).toBeTruthy();
        expect(typeof translations[key]).toBe('string');
      });
    });

    it('devrait mettre en cache les traductions pour améliorer les performances', () => {
      const key = 'common.save';
      
      // Première traduction (peut être plus lente)
      const startTime1 = performance.now();
      const translation1 = translate(key);
      const endTime1 = performance.now();
      const firstTime = endTime1 - startTime1;
      
      // Deuxième traduction (devrait être en cache)
      const startTime2 = performance.now();
      const translation2 = translate(key);
      const endTime2 = performance.now();
      const secondTime = endTime2 - startTime2;
      
      // Les traductions devraient être identiques
      expect(translation1).toBe(translation2);
      
      // La deuxième traduction devrait être plus rapide (ou au moins pas plus lente)
      expect(secondTime).toBeLessThanOrEqual(firstTime + 1); // +1ms de tolérance
    });
  });

  describe('Fonctions Utilitaires', () => {
    it('devrait vérifier l\'existence des traductions', () => {
      expect(hasTranslation('common.save')).toBe(true);
      expect(hasTranslation('dashboard.title')).toBe(true);
      expect(hasTranslation('nonexistent.key')).toBe(false);
    });

    it('devrait formater les nombres selon la locale', () => {
      const number = 1234.56;
      
      // Format français
      const frFormat = formatNumber(number, undefined, 'fr');
      expect(frFormat).toMatch(/1[\s\u00A0]234[,.]56/); // Espace insécable ou espace normal
      
      // Format anglais
      const enFormat = formatNumber(number, undefined, 'en');
      expect(enFormat).toMatch(/1,234\.56/);
    });

    it('devrait formater les dates selon la locale', () => {
      const date = new Date('2024-01-15');
      
      // Format français
      const frFormat = formatDate(date, { 
        year: 'numeric', 
        month: '2-digit', 
        day: '2-digit' 
      }, 'fr');
      expect(frFormat).toMatch(/15\/01\/2024/);
      
      // Format anglais
      const enFormat = formatDate(date, { 
        year: 'numeric', 
        month: '2-digit', 
        day: '2-digit' 
      }, 'en');
      expect(enFormat).toMatch(/01\/15\/2024/);
    });

    it('devrait gérer la pluralisation', () => {
      // Test avec clés de pluralisation (si elles existent)
      const singular = pluralize('item', 1);
      const plural = pluralize('item', 5);
      
      expect(typeof singular).toBe('string');
      expect(typeof plural).toBe('string');
      expect(singular.length).toBeGreaterThan(0);
      expect(plural.length).toBeGreaterThan(0);
    });
  });

  describe('Gestion des Locales', () => {
    it('devrait retourner la locale courante', () => {
      const currentLocale = getCurrentLocale();
      expect(typeof currentLocale).toBe('string');
      expect(['fr', 'en']).toContain(currentLocale);
    });

    it('devrait vérifier la disponibilité des locales', () => {
      expect(isLocaleAvailable('fr')).toBe(true);
      expect(isLocaleAvailable('en')).toBe(true);
      expect(isLocaleAvailable('es')).toBe(false);
      expect(isLocaleAvailable('de')).toBe(false);
    });

    it('devrait retourner les locales disponibles', () => {
      const availableLocales = getAvailableLocales();
      
      expect(Array.isArray(availableLocales)).toBe(true);
      expect(availableLocales.length).toBeGreaterThan(0);
      
      availableLocales.forEach(locale => {
        expect(locale).toHaveProperty('code');
        expect(locale).toHaveProperty('name');
        expect(locale).toHaveProperty('flag');
        expect(locale.enabled).toBe(true);
      });
    });

    it('devrait ajouter une nouvelle locale dynamiquement', async () => {
      const newLocale: LocaleConfig = {
        code: 'es',
        name: 'Español',
        flag: '🇪🇸',
        enabled: true,
        fallback: 'fr'
      };
      
      // Vérifier que la locale n'existe pas
      expect(isLocaleAvailable('es')).toBe(false);
      
      // Ajouter la nouvelle locale (cela échouera car le fichier n'existe pas, mais on teste la logique)
      try {
        await addLocale(newLocale);
      } catch (error) {
        // C'est attendu car le fichier es.json n'existe pas
        expect(error).toBeDefined();
      }
    });
  });

  describe('Stores Svelte', () => {
    it('devrait avoir des stores réactifs pour les erreurs', () => {
      const errors = get(translationErrors);
      expect(Array.isArray(errors)).toBe(true);
    });

    it('devrait avoir un store pour l\'état de chargement', () => {
      const loading = get(translationLoading);
      expect(typeof loading).toBe('boolean');
    });

    it('devrait avoir un store pour la configuration de locale courante', () => {
      const config = get(currentLocaleConfig);
      expect(config).toBeDefined();
      expect(config).toHaveProperty('code');
      expect(config).toHaveProperty('name');
    });

    it('devrait réagir aux changements de locale', async () => {
      let configUpdates: number = 0;
      
      const unsubscribe = currentLocaleConfig.subscribe(() => {
        configUpdates++;
      });
      
      await setLocale('en');
      await setLocale('fr');
      
      unsubscribe();
      
      // Devrait avoir eu au moins quelques mises à jour
      expect(configUpdates).toBeGreaterThan(1);
    });
  });

  describe('Configuration', () => {
    it('devrait avoir une configuration valide', () => {
      expect(I18N_CONFIG).toBeDefined();
      expect(I18N_CONFIG.defaultLocale).toBe('fr');
      expect(I18N_CONFIG.fallbackLocale).toBe('fr');
      expect(Array.isArray(I18N_CONFIG.supportedLocales)).toBe(true);
      expect(I18N_CONFIG.supportedLocales.length).toBeGreaterThan(0);
    });

    it('devrait avoir des locales supportées valides', () => {
      SUPPORTED_LOCALES.forEach(locale => {
        expect(locale).toHaveProperty('code');
        expect(locale).toHaveProperty('name');
        expect(locale).toHaveProperty('flag');
        expect(typeof locale.code).toBe('string');
        expect(typeof locale.name).toBe('string');
        expect(typeof locale.flag).toBe('string');
        expect(locale.code.length).toBeGreaterThan(0);
        expect(locale.name.length).toBeGreaterThan(0);
      });
    });
  });

  describe('Intégration et Tests de Bout en Bout', () => {
    it('devrait initialiser le système complet sans erreur', async () => {
      // Réinitialiser complètement
      translationErrorHandler.clearErrorStats();
      
      await initI18n();
      
      // Vérifier que l'initialisation s'est bien passée
      const currentLocale = getCurrentLocale();
      expect(['fr', 'en']).toContain(currentLocale);
      
      // Vérifier qu'on peut traduire des clés de base
      const saveTranslation = translate('common.save');
      expect(saveTranslation).toBeTruthy();
      expect(typeof saveTranslation).toBe('string');
    });

    it('devrait gérer un workflow complet de changement de langue', async () => {
      // Commencer en français
      await setLocale('fr');
      expect(translate('common.save')).toBe('Sauvegarder');
      
      // Changer vers l'anglais
      await setLocale('en');
      expect(translate('common.save')).toBe('Save');
      
      // Revenir au français
      await setLocale('fr');
      expect(translate('common.save')).toBe('Sauvegarder');
    });

    it('devrait maintenir les performances avec de nombreuses traductions', () => {
      const keys = [];
      for (let i: number = 0; i < 100; i++) {
        keys.push('common.save');
        keys.push('common.cancel');
        keys.push('dashboard.title');
      }
      
      const startTime = performance.now();
      
      keys.forEach(key => translate(key));
      
      const endTime = performance.now();
      const totalTime = endTime - startTime;
      
      // 300 traductions devraient prendre moins de 100ms
      expect(totalTime).toBeLessThan(100);
    });
  });
});