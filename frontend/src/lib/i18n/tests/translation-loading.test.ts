/**
 * Tests de chargement des traductions
 * Vérifie que les traductions peuvent être chargées et utilisées dans SvelteKit
 */

import { describe, it, expect, beforeAll } from 'vitest';
import { get } from 'svelte/store';
import { locale } from 'svelte-i18n';
import { readFileSync } from 'fs';
import { join } from 'path';
  import { t } from '$lib/utils/temp-i18n';

// Mock du localStorage pour les tests
Object.defineProperty(window, 'localStorage', {
  value: {
    getItem: vi.fn(() => null),
    setItem: vi.fn(),
    removeItem: vi.fn(),
  },
  writable: true,
});

// Mock du navigator pour les tests
Object.defineProperty(window, 'navigator', {
  value: {
    languages: ['fr-FR', 'fr'],
    language: 'fr-FR'
  },
  writable: true,
});

describe('Translation Loading', () => {
  beforeAll(() => {
    // Initialiser la locale par défaut
    locale.set('fr');
  });

  describe('Translation Files', () => {
    it('should load French translation file successfully', () => {
      const frPath = join(process.cwd(), 'src/lib/i18n/locales/fr.json');
      expect(() => {
        const content = readFileSync(frPath, 'utf-8');
        const translations = JSON.parse(content);
        expect(translations).toBeDefined();
        expect(translations.meta).toBeDefined();
        expect(translations.meta.locale).toBe('fr');
      }).not.toThrow();
    });

    it('should load English translation file successfully', () => {
      const enPath = join(process.cwd(), 'src/lib/i18n/locales/en.json');
      expect(() => {
        const content = readFileSync(enPath, 'utf-8');
        const translations = JSON.parse(content);
        expect(translations).toBeDefined();
        expect(translations.meta).toBeDefined();
        expect(translations.meta.locale).toBe('en');
      }).not.toThrow();
    });

    it('should have consistent structure between languages', () => {
      const frPath = join(process.cwd(), 'src/lib/i18n/locales/fr.json');
      const enPath = join(process.cwd(), 'src/lib/i18n/locales/en.json');
      
      const frTranslations = JSON.parse(readFileSync(frPath, 'utf-8'));
      const enTranslations = JSON.parse(readFileSync(enPath, 'utf-8'));

      // Vérifier les sections principales
      const requiredSections = ['meta', 'common', 'navigation', 'domains'];
      
      for (const section of requiredSections) {
        expect(frTranslations[section]).toBeDefined();
        expect(enTranslations[section]).toBeDefined();
      }
    });

    it('should have all required common actions', () => {
      const frPath = join(process.cwd(), 'src/lib/i18n/locales/fr.json');
      const enPath = join(process.cwd(), 'src/lib/i18n/locales/en.json');
      
      const frTranslations = JSON.parse(readFileSync(frPath, 'utf-8'));
      const enTranslations = JSON.parse(readFileSync(enPath, 'utf-8'));

      const requiredActions = ['create', 'edit', 'delete', 'save', 'cancel', 'back', 'close', 'confirm'];
      
      for (const action of requiredActions) {
        expect(frTranslations.common.actions[action]).toBeDefined();
        expect(enTranslations.common.actions[action]).toBeDefined();
        expect(typeof frTranslations.common.actions[action]).toBe('string');
        expect(typeof enTranslations.common.actions[action]).toBe('string');
        expect(frTranslations.common.actions[action].length).toBeGreaterThan(0);
        expect(enTranslations.common.actions[action].length).toBeGreaterThan(0);
      }
    });

    it('should have all required navigation items', () => {
      const frPath = join(process.cwd(), 'src/lib/i18n/locales/fr.json');
      const enPath = join(process.cwd(), 'src/lib/i18n/locales/en.json');
      
      const frTranslations = JSON.parse(readFileSync(frPath, 'utf-8'));
      const enTranslations = JSON.parse(readFileSync(enPath, 'utf-8'));

      const requiredNavItems = ['dashboard', 'portfolio', 'plan'];
      
      for (const navItem of requiredNavItems) {
        expect(frTranslations.navigation.main[navItem]).toBeDefined();
        expect(enTranslations.navigation.main[navItem]).toBeDefined();
        expect(typeof frTranslations.navigation.main[navItem]).toBe('string');
        expect(typeof enTranslations.navigation.main[navItem]).toBe('string');
      }
    });

    it('should have all required business domains', () => {
      const frPath = join(process.cwd(), 'src/lib/i18n/locales/fr.json');
      const enPath = join(process.cwd(), 'src/lib/i18n/locales/en.json');
      
      const frTranslations = JSON.parse(readFileSync(frPath, 'utf-8'));
      const enTranslations = JSON.parse(readFileSync(enPath, 'utf-8'));

      const requiredDomains = ['businessPlan', 'swot', 'cvp', 'solutionMatrix', 'customerReferences', 'apnDesignations'];
      
      for (const domain of requiredDomains) {
        expect(frTranslations.domains[domain]).toBeDefined();
        expect(enTranslations.domains[domain]).toBeDefined();
        expect(frTranslations.domains[domain].title).toBeDefined();
        expect(enTranslations.domains[domain].title).toBeDefined();
      }
    });

    it('should have consistent interpolation parameters', () => {
      const frPath = join(process.cwd(), 'src/lib/i18n/locales/fr.json');
      const enPath = join(process.cwd(), 'src/lib/i18n/locales/en.json');
      
      const frTranslations = JSON.parse(readFileSync(frPath, 'utf-8'));
      const enTranslations = JSON.parse(readFileSync(enPath, 'utf-8'));

      const interpolationKeys = [
        'domains.common.forms.tooShort',
        'domains.common.forms.tooLong', 
        'domains.common.forms.fileTooBig',
        'domains.common.messages.deleteConfirmMultiple'
      ];

      for (const key of interpolationKeys) {
        const frValue = getNestedValue(frTranslations, key);
        const enValue = getNestedValue(enTranslations, key);

        expect(frValue).toBeDefined();
        expect(enValue).toBeDefined();

        const frParams = extractInterpolationParams(frValue);
        const enParams = extractInterpolationParams(enValue);

        expect(frParams.sort()).toEqual(enParams.sort());
      }
    });
  });

  describe('Translation Metadata', () => {
    it('should have valid metadata in both languages', () => {
      const frPath = join(process.cwd(), 'src/lib/i18n/locales/fr.json');
      const enPath = join(process.cwd(), 'src/lib/i18n/locales/en.json');
      
      const frTranslations = JSON.parse(readFileSync(frPath, 'utf-8'));
      const enTranslations = JSON.parse(readFileSync(enPath, 'utf-8'));

      // Vérifier les métadonnées françaises
      expect(frTranslations.meta.version).toBeDefined();
      expect(frTranslations.meta.lastUpdated).toBeDefined();
      expect(frTranslations.meta.completeness).toBeDefined();
      expect(frTranslations.meta.locale).toBe('fr');

      // Vérifier les métadonnées anglaises
      expect(enTranslations.meta.version).toBeDefined();
      expect(enTranslations.meta.lastUpdated).toBeDefined();
      expect(enTranslations.meta.completeness).toBeDefined();
      expect(enTranslations.meta.locale).toBe('en');

      // Vérifier la cohérence des versions
      expect(frTranslations.meta.version).toBe(enTranslations.meta.version);
    });

    it('should have valid date format in metadata', () => {
      const frPath = join(process.cwd(), 'src/lib/i18n/locales/fr.json');
      const enPath = join(process.cwd(), 'src/lib/i18n/locales/en.json');
      
      const frTranslations = JSON.parse(readFileSync(frPath, 'utf-8'));
      const enTranslations = JSON.parse(readFileSync(enPath, 'utf-8'));

      // Vérifier que les dates sont valides
      expect(new Date(frTranslations.meta.lastUpdated).getTime()).not.toBeNaN();
      expect(new Date(enTranslations.meta.lastUpdated).getTime()).not.toBeNaN();
    });

    it('should have valid completeness percentage', () => {
      const frPath = join(process.cwd(), 'src/lib/i18n/locales/fr.json');
      const enPath = join(process.cwd(), 'src/lib/i18n/locales/en.json');
      
      const frTranslations = JSON.parse(readFileSync(frPath, 'utf-8'));
      const enTranslations = JSON.parse(readFileSync(enPath, 'utf-8'));

      expect(typeof frTranslations.meta.completeness).toBe('number');
      expect(typeof enTranslations.meta.completeness).toBe('number');
      expect(frTranslations.meta.completeness).toBeGreaterThanOrEqual(0);
      expect(frTranslations.meta.completeness).toBeLessThanOrEqual(100);
      expect(enTranslations.meta.completeness).toBeGreaterThanOrEqual(0);
      expect(enTranslations.meta.completeness).toBeLessThanOrEqual(100);
    });
  });
});

/**
 * Obtient une valeur imbriquée avec la notation pointée
 */
function getNestedValue(obj: any, path: string): string | undefined {
  const keys = path.split('.');
  let current = obj;

  for (const key of keys) {
    if (current && typeof current === 'object' && key in current) {
      current = current[key];
    } else {
      return undefined;
    }
  }

  return typeof current === 'string' ? current : undefined;
}

/**
 * Extrait les paramètres d'interpolation d'une chaîne
 */
function extractInterpolationParams(text: string): string[] {
  const params: string[] = [];
  const regex = /\{([^}]+)\}/g;
  let match;

  while ((match = regex.exec(text)) !== null) {
    params.push(match[1].trim());
  }

  return params;
}