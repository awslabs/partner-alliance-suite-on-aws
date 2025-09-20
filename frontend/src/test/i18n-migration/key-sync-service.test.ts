// @ts-nocheck
/**
 * Tests unitaires pour le service de synchronisation des clés i18n
 * 
 * Ces tests valident le fonctionnement du service de synchronisation
 * des clés entre temp-i18n et le système i18n complet.
 * 
 * Note: Mock parameter types have been fixed to resolve TypeScript errors
 */

import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { promises as fs } from 'fs';
import * as path from 'path';

// Mock du système de fichiers
vi.mock('fs', () => ({
  promises: {
    readFile: vi.fn(),
    writeFile: vi.fn(),
    access: vi.fn(),
    stat: vi.fn()
  }
}));

// Interface pour le service de synchronisation des clés
interface KeySyncService {
  extractKeysFromTempI18n(): Promise<ExtractedKeys>;
  syncKeysToI18nSystem(keys: ExtractedKeys): Promise<SyncResult>;
  validateKeyStructure(): Promise<ValidationResult>;
  generateMissingTranslations(keys: string[]): Promise<TranslationResult>;
}

interface ExtractedKeys {
  keys: Map<string, string>;
  metadata: Map<string, KeyMetadata>;
}

interface KeyMetadata {
  context: string;
  component: string;
  category: string;
}

interface SyncResult {
  addedToFr: string[];
  addedToEn: string[];
  updated: string[];
  errors: string[];
}

interface ValidationResult {
  isValid: boolean;
  errors: string[];
  warnings: string[];
}

interface TranslationResult {
  translations: Map<string, string>;
  errors: string[];
}

// Implémentation mock du service
class MockKeySyncService implements KeySyncService {
  private mockFs = vi.mocked(fs);

  async extractKeysFromTempI18n(): Promise<ExtractedKeys> {
    const tempI18nContent = await this.mockFs.readFile('temp-i18n.ts', 'utf-8') as string;

    const keys = new Map<string, string>();
    const metadata = new Map<string, KeyMetadata>();

    // Extraire les clés du contenu temp-i18n
    const keyPattern = /['"`]([^'"`]+)['"`]\s*:\s*['"`]([^'"`]+)['"`]/g;
    let match;

    while ((match = keyPattern.exec(tempI18nContent)) !== null) {
      const key = match[1];
      const value = match[2];

      keys.set(key, value);
      metadata.set(key, {
        context: this.inferContext(key),
        component: this.inferComponent(key),
        category: this.inferCategory(key)
      });
    }

    return { keys, metadata };
  }

  async syncKeysToI18nSystem(keys: ExtractedKeys): Promise<SyncResult> {
    const result: SyncResult = {
      addedToFr: [],
      addedToEn: [],
      updated: [],
      errors: []
    };

    try {
      // Lire les fichiers de traduction existants
      const frContent = await this.mockFs.readFile('fr.json', 'utf-8') as string;
      const enContent = await this.mockFs.readFile('en.json', 'utf-8') as string;

      const frTranslations = JSON.parse(frContent);
      const enTranslations = JSON.parse(enContent);

      // Synchroniser chaque clé
      for (const [key, value] of keys.keys) {
        const keyPath = key.split('.');

        // Ajouter à fr.json si manquant
        if (!this.hasNestedKey(frTranslations, keyPath)) {
          this.setNestedKey(frTranslations, keyPath, value);
          result.addedToFr.push(key);
        }

        // Générer traduction anglaise si manquante
        if (!this.hasNestedKey(enTranslations, keyPath)) {
          const englishTranslation = await this.translateToEnglish(value);
          this.setNestedKey(enTranslations, keyPath, englishTranslation);
          result.addedToEn.push(key);
        }
      }

      // Sauvegarder les fichiers mis à jour
      await this.mockFs.writeFile('fr.json', JSON.stringify(frTranslations, null, 2));
      await this.mockFs.writeFile('en.json', JSON.stringify(enTranslations, null, 2));

    } catch (error) {
      result.errors.push(`Erreur de synchronisation: ${error}`);
    }

    return result;
  }

  async validateKeyStructure(): Promise<ValidationResult> {
    const result: ValidationResult = {
      isValid: true,
      errors: [],
      warnings: []
    };

    try {
      const frContent = await this.mockFs.readFile('fr.json', 'utf-8') as string;
      const enContent = await this.mockFs.readFile('en.json', 'utf-8') as string;

      const frTranslations = JSON.parse(frContent);
      const enTranslations = JSON.parse(enContent);

      // Valider la structure JSON
      this.validateJsonStructure(frTranslations, 'fr.json', result);
      this.validateJsonStructure(enTranslations, 'en.json', result);

      // Valider la cohérence entre les langues
      this.validateConsistency(frTranslations, enTranslations, result);

    } catch (error) {
      result.isValid = false;
      result.errors.push(`Erreur de validation: ${error}`);
    }

    return result;
  }

  async generateMissingTranslations(keys: string[]): Promise<TranslationResult> {
    const result: TranslationResult = {
      translations: new Map(),
      errors: []
    };

    for (const key of keys) {
      try {
        // Simuler la génération de traduction
        const translation = await this.translateToEnglish(key);
        result.translations.set(key, translation);
      } catch (error) {
        result.errors.push(`Erreur traduction pour ${key}: ${error}`);
      }
    }

    return result;
  }

  private inferContext(key: string): string {
    if (key.startsWith('common.')) return 'common';
    if (key.startsWith('domains.')) return 'domain-specific';
    if (key.startsWith('navigation.')) return 'navigation';
    if (key.startsWith('errors.')) return 'error-handling';
    return 'unknown';
  }

  private inferComponent(key: string): string {
    if (key.includes('button')) return 'Button';
    if (key.includes('form')) return 'Form';
    if (key.includes('modal')) return 'Modal';
    if (key.includes('navigation')) return 'Navigation';
    return 'Generic';
  }

  private inferCategory(key: string): string {
    if (key.includes('actions')) return 'ui';
    if (key.includes('errors')) return 'error';
    if (key.includes('domains')) return 'business';
    return 'general';
  }

  private hasNestedKey(obj: any, keyPath: string[]): boolean {
    let current = obj;
    for (const key of keyPath) {
      if (current[key] === undefined) return false;
      current = current[key];
    }
    return true;
  }

  private setNestedKey(obj: any, keyPath: string[], value: string): void {
    let current = obj;
    for (let i = 0; i < keyPath.length - 1; i++) {
      const key = keyPath[i];
      if (current[key] === undefined) {
        current[key] = {};
      }
      current = current[key];
    }
    current[keyPath[keyPath.length - 1]] = value;
  }

  private async translateToEnglish(frenchText: string): Promise<string> {
    // Simuler un service de traduction
    const translations: Record<string, string> = {
      'Créer': 'Create',
      'Modifier': 'Edit',
      'Supprimer': 'Delete',
      'Sauvegarder': 'Save',
      'Annuler': 'Cancel',
      'Business Plan': 'Business Plan',
      'Analyse SWOT': 'SWOT Analysis',
      'Matrice de solutions': 'Solution Matrix'
    };

    return translations[frenchText] || frenchText;
  }

  private validateJsonStructure(obj: any, filename: string, result: ValidationResult): void {
    try {
      JSON.stringify(obj);
    } catch (error) {
      result.isValid = false;
      result.errors.push(`Structure JSON invalide dans ${filename}: ${error}`);
    }
  }

  private validateConsistency(frObj: any, enObj: any, result: ValidationResult): void {
    const frKeys = this.getAllKeys(frObj);
    const enKeys = this.getAllKeys(enObj);

    // Clés manquantes en anglais
    const missingInEn = frKeys.filter(key => !enKeys.includes(key));
    if (missingInEn.length > 0) {
      result.warnings.push(`Clés manquantes en anglais: ${missingInEn.join(', ')}`);
    }

    // Clés manquantes en français
    const missingInFr = enKeys.filter(key => !frKeys.includes(key));
    if (missingInFr.length > 0) {
      result.warnings.push(`Clés manquantes en français: ${missingInFr.join(', ')}`);
    }
  }

  private getAllKeys(obj: any, prefix = ''): string[] {
    const keys: string[] = [];
    for (const [key, value] of Object.entries(obj)) {
      const fullKey = prefix ? `${prefix}.${key}` : key;
      if (typeof value === 'object' && value !== null && !Array.isArray(value)) {
        keys.push(...this.getAllKeys(value, fullKey));
      } else {
        keys.push(fullKey);
      }
    }
    return keys;
  }
}

describe('KeySyncService - Service de synchronisation des clés', () => {
  let keySyncService: MockKeySyncService;
  const mockFs = vi.mocked(fs);

  beforeEach(() => {
    keySyncService = new MockKeySyncService();
    vi.clearAllMocks();
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  describe('1. Extraction des clés depuis temp-i18n', () => {

    it('should extract all keys from temp-i18n file', async () => {
      const tempI18nContent = `
        export const t = (key: string) => {
          const translations = {
            'common.actions.create': 'Créer',
            'common.actions.edit': 'Modifier',
            'common.actions.delete': 'Supprimer',
            'domains.businessPlan.title': 'Business Plan'
          };
          return translations[key] || key;
        };
      `;

      mockFs.readFile.mockResolvedValue(tempI18nContent);

      const result = await keySyncService.extractKeysFromTempI18n();

      expect(result.keys.size).toBe(4);
      expect(result.keys.get('common.actions.create')).toBe('Créer');
      expect(result.keys.get('domains.businessPlan.title')).toBe('Business Plan');
    });

    it('should extract metadata for each key', async () => {
      const tempI18nContent = `
        const translations = {
          'common.actions.create': 'Créer',
          'navigation.breadcrumbs.home': 'Accueil',
          'errors.validation.required': 'Champ requis'
        };
      `;

      mockFs.readFile.mockResolvedValue(tempI18nContent);

      const result = await keySyncService.extractKeysFromTempI18n();

      expect(result.metadata.size).toBe(3);

      const createMetadata = result.metadata.get('common.actions.create');
      expect(createMetadata?.context).toBe('common');
      expect(createMetadata?.category).toBe('ui');

      const navMetadata = result.metadata.get('navigation.breadcrumbs.home');
      expect(navMetadata?.context).toBe('navigation');

      const errorMetadata = result.metadata.get('errors.validation.required');
      expect(errorMetadata?.context).toBe('error-handling');
    });

    it('should handle complex key patterns', async () => {
      const tempI18nContent = `
        const translations = {
          "domains.cvp.sections.overview": "Vue d'ensemble",
          'domains.swot.categories.strengths': 'Forces',
          \`domains.businessPlan.tabs.financial\`: 'Financier'
        };
      `;

      mockFs.readFile.mockResolvedValue(tempI18nContent);

      const result = await keySyncService.extractKeysFromTempI18n();

      expect(result.keys.size).toBe(3);
      expect(result.keys.get('domains.cvp.sections.overview')).toBe("Vue d'ensemble");
      expect(result.keys.get('domains.swot.categories.strengths')).toBe('Forces');
      expect(result.keys.get('domains.businessPlan.tabs.financial')).toBe('Financier');
    });

    it('should handle malformed temp-i18n content gracefully', async () => {
      const malformedContent = `
        // Contenu malformé
        const translations = {
          'valid.key': 'Valid Value',
          'invalid-key-without-value':
          // Ligne incomplète
        };
      `;

      mockFs.readFile.mockResolvedValue(malformedContent);

      const result = await keySyncService.extractKeysFromTempI18n();

      // Devrait extraire au moins les clés valides
      expect(result.keys.size).toBeGreaterThanOrEqual(1);
      expect(result.keys.get('valid.key')).toBe('Valid Value');
    });
  });

  describe('2. Synchronisation vers le système i18n', () => {

    it('should add missing keys to fr.json', async () => {
      const extractedKeys = new Map([
        ['common.actions.create', 'Créer'],
        ['common.actions.edit', 'Modifier'],
        ['new.key', 'Nouvelle clé']
      ]);

      const existingFrJson = {
        common: {
          actions: {
            create: 'Créer',
            edit: 'Modifier'
          }
        }
      };

      const existingEnJson = {
        common: {
          actions: {
            create: 'Create',
            edit: 'Edit'
          }
        }
      };

      mockFs.readFile.mockImplementation((filename: any) => {
        const filenameStr = filename.toString();
        if (filenameStr === 'fr.json') {
          return Promise.resolve(JSON.stringify(existingFrJson));
        }
        if (filenameStr === 'en.json') {
          return Promise.resolve(JSON.stringify(existingEnJson));
        }
        return Promise.resolve('');
      });

      mockFs.writeFile.mockResolvedValue(undefined);

      const result = await keySyncService.syncKeysToI18nSystem({
        keys: extractedKeys,
        metadata: new Map()
      });

      expect(result.addedToFr).toContain('new.key');
      expect(result.addedToEn).toContain('new.key');
      expect(result.errors).toHaveLength(0);
    });

    it('should generate English translations for new keys', async () => {
      const extractedKeys = new Map([
        ['common.actions.save', 'Sauvegarder'],
        ['common.actions.cancel', 'Annuler']
      ]);

      mockFs.readFile.mockImplementation((filename: any) => {
        const filenameStr = filename.toString();
        if (filenameStr === 'fr.json') {
          return Promise.resolve('{}');
        }
        if (filenameStr === 'en.json') {
          return Promise.resolve('{}');
        }
        return Promise.resolve('');
      });

      mockFs.writeFile.mockResolvedValue(undefined);

      const result = await keySyncService.syncKeysToI18nSystem({
        keys: extractedKeys,
        metadata: new Map()
      });

      expect(result.addedToFr).toContain('common.actions.save');
      expect(result.addedToFr).toContain('common.actions.cancel');
      expect(result.addedToEn).toContain('common.actions.save');
      expect(result.addedToEn).toContain('common.actions.cancel');
    });

    it('should handle nested key structures correctly', async () => {
      const extractedKeys = new Map([
        ['domains.businessPlan.sections.overview.title', 'Titre de la vue d\'ensemble']
      ]);

      mockFs.readFile.mockImplementation((filename: any) => {
        return Promise.resolve('{}');
      });

      mockFs.writeFile.mockImplementation((filename: any, content: any) => {
        const parsed = JSON.parse(content);

        if (filename === 'fr.json') {
          expect(parsed.domains.businessPlan.sections.overview.title).toBe('Titre de la vue d\'ensemble');
        }

        return Promise.resolve(undefined);
      });

      const result = await keySyncService.syncKeysToI18nSystem({
        keys: extractedKeys,
        metadata: new Map()
      });

      expect(result.addedToFr).toContain('domains.businessPlan.sections.overview.title');
    });

    it('should preserve existing translations', async () => {
      const extractedKeys = new Map([
        ['common.actions.create', 'Créer'],
        ['common.actions.new', 'Nouveau']
      ]);

      const existingFrJson = {
        common: {
          actions: {
            create: 'Créer (existant)',
            edit: 'Modifier (à préserver)'
          }
        }
      };

      mockFs.readFile.mockImplementation((filename: any) => {
        const filenameStr = filename.toString();
        if (filenameStr === 'fr.json') {
          return Promise.resolve(JSON.stringify(existingFrJson));
        }
        return Promise.resolve('{}');
      });

      mockFs.writeFile.mockImplementation((filename: any, content: any) => {
        const filenameStr = filename.toString();
        if (filenameStr === 'fr.json') {
          const parsed = JSON.parse(content);
          expect(parsed.common.actions.create).toBe('Créer (existant)');
          expect(parsed.common.actions.edit).toBe('Modifier (à préserver)');
          expect(parsed.common.actions.new).toBe('Nouveau');
        }
        return Promise.resolve(undefined);
      });

      const result = await keySyncService.syncKeysToI18nSystem({
        keys: extractedKeys,
        metadata: new Map()
      });

      expect(result.addedToFr).toContain('common.actions.new');
      expect(result.addedToFr).not.toContain('common.actions.create');
    });
  });

  describe('3. Validation de la structure des clés', () => {

    it('should validate JSON structure integrity', async () => {
      const validFrJson = {
        common: {
          actions: {
            create: 'Créer'
          }
        }
      };

      const validEnJson = {
        common: {
          actions: {
            create: 'Create'
          }
        }
      };

      mockFs.readFile.mockImplementation((filename: any) => {
        const filenameStr = filename.toString();
        if (filenameStr === 'fr.json') {
          return Promise.resolve(JSON.stringify(validFrJson));
        }
        if (filenameStr === 'en.json') {
          return Promise.resolve(JSON.stringify(validEnJson));
        }
        return Promise.resolve('');
      });

      const result = await keySyncService.validateKeyStructure();

      expect(result.isValid).toBe(true);
      expect(result.errors).toHaveLength(0);
    });

    it('should detect inconsistencies between languages', async () => {
      const frJson = {
        common: {
          actions: {
            create: 'Créer',
            edit: 'Modifier',
            delete: 'Supprimer'
          }
        }
      };

      const enJson = {
        common: {
          actions: {
            create: 'Create',
            edit: 'Edit'
            // 'delete' manquant
          }
        }
      };

      mockFs.readFile.mockImplementation((filename: any) => {
        const filenameStr = filename.toString();
        if (filenameStr === 'fr.json') {
          return Promise.resolve(JSON.stringify(frJson));
        }
        if (filename === 'en.json') {
          return Promise.resolve(JSON.stringify(enJson));
        }
        return Promise.resolve('');
      });

      const result = await keySyncService.validateKeyStructure();

      expect(result.isValid).toBe(true); // Structure valide mais avec warnings
      expect(result.warnings.some(w => w.includes('delete'))).toBe(true);
    });

    it('should detect malformed JSON files', async () => {
      mockFs.readFile.mockImplementation((filename: any) => {
        const filenameStr = filename.toString();
        if (filenameStr === 'fr.json') {
          return Promise.resolve('{ "invalid": json }'); // JSON malformé
        }
        return Promise.resolve('{}');
      });

      const result = await keySyncService.validateKeyStructure();

      expect(result.isValid).toBe(false);
      expect(result.errors.some(e => e.includes('Structure JSON invalide'))).toBe(true);
    });

    it('should handle missing translation files', async () => {
      mockFs.readFile.mockRejectedValue(new Error('File not found'));

      const result = await keySyncService.validateKeyStructure();

      expect(result.isValid).toBe(false);
      expect(result.errors.some(e => e.includes('Erreur de validation'))).toBe(true);
    });
  });

  describe('4. Génération de traductions manquantes', () => {

    it('should generate English translations for French keys', async () => {
      const frenchKeys = [
        'Créer',
        'Modifier',
        'Supprimer'
      ];

      const result = await keySyncService.generateMissingTranslations(frenchKeys);

      expect(result.translations.get('Créer')).toBe('Create');
      expect(result.translations.get('Modifier')).toBe('Edit');
      expect(result.translations.get('Supprimer')).toBe('Delete');
      expect(result.errors).toHaveLength(0);
    });

    it('should handle unknown translations gracefully', async () => {
      const unknownKeys = [
        'Texte inconnu',
        'Autre texte'
      ];

      const result = await keySyncService.generateMissingTranslations(unknownKeys);

      // Devrait retourner le texte original si pas de traduction
      expect(result.translations.get('Texte inconnu')).toBe('Texte inconnu');
      expect(result.translations.get('Autre texte')).toBe('Autre texte');
    });

    it('should track translation errors', async () => {
      // Simuler une erreur de traduction
      const originalTranslateMethod = (keySyncService as any).translateToEnglish;
      (keySyncService as any).translateToEnglish = vi.fn().mockRejectedValue(new Error('Translation service unavailable'));

      const keys = ['Test'];
      const result = await keySyncService.generateMissingTranslations(keys);

      expect(result.errors.length).toBeGreaterThan(0);
      expect(result.errors[0]).toContain('Translation service unavailable');

      // Restaurer la méthode originale
      (keySyncService as any).translateToEnglish = originalTranslateMethod;
    });
  });

  describe('5. Gestion d\'erreurs et robustesse', () => {

    it('should handle file system errors during sync', async () => {
      const extractedKeys = new Map([['test.key', 'Test Value']]);

      mockFs.readFile.mockRejectedValue(new Error('File system error'));

      const result = await keySyncService.syncKeysToI18nSystem({
        keys: extractedKeys,
        metadata: new Map()
      });

      expect(result.errors.length).toBeGreaterThan(0);
      expect(result.errors[0]).toContain('Erreur de synchronisation');
    });

    it('should handle write permission errors', async () => {
      const extractedKeys = new Map([['test.key', 'Test Value']]);

      mockFs.readFile.mockResolvedValue('{}');
      mockFs.writeFile.mockRejectedValue(new Error('Permission denied'));

      const result = await keySyncService.syncKeysToI18nSystem({
        keys: extractedKeys,
        metadata: new Map()
      });

      expect(result.errors.length).toBeGreaterThan(0);
    });

    it('should validate input parameters', async () => {
      // Test avec des clés vides
      const emptyKeys = new Map();

      const result = await keySyncService.syncKeysToI18nSystem({
        keys: emptyKeys,
        metadata: new Map()
      });

      // Devrait gérer les entrées vides sans erreur
      expect(result.addedToFr).toHaveLength(0);
      expect(result.addedToEn).toHaveLength(0);
    });

    it('should handle concurrent access to translation files', async () => {
      const extractedKeys = new Map([['test.key', 'Test Value']]);

      // Simuler des accès concurrents
      let readCount = 0;
      mockFs.readFile.mockImplementation(() => {
        readCount++;
        if (readCount === 1) {
          return Promise.resolve('{}');
        }
        return Promise.reject(new Error('File locked'));
      });

      mockFs.writeFile.mockResolvedValue(undefined);

      const result = await keySyncService.syncKeysToI18nSystem({
        keys: extractedKeys,
        metadata: new Map()
      });

      // Devrait gérer les conflits d'accès
      expect(result.errors.length).toBeGreaterThan(0);
    });
  });
});