import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import { promises as fs } from 'fs';
import path from 'path';
import { MissingKeyDetector } from '../find-missing.js';
import { _ } from '$lib/i18n';
import { get } from 'svelte/store';

// Mock des dépendances
vi.mock('fs', async (importOriginal) => {
  const actual = await importOriginal<typeof import('fs')>();
  return {
    ...actual,
    promises: {
      readFile: vi.fn(),
      writeFile: vi.fn(),
      mkdir: vi.fn(),
      readdir: vi.fn(),
      access: vi.fn()
    }
  };
});

vi.mock('glob', () => ({
  glob: vi.fn()
}));

vi.mock('../utils/file-manager.js', () => ({
  TranslationFileManager: vi.fn().mockImplementation(() => ({
    getAllLanguages: vi.fn().mockResolvedValue(['en', 'fr']),
    getAllDomains: vi.fn().mockResolvedValue(['test', 'common']),
    loadDomainTranslations: vi.fn().mockResolvedValue({}),
    saveDomainTranslations: vi.fn().mockResolvedValue(undefined)
  }))
}));

vi.mock('../utils/key-parser.js', () => ({
  TranslationKeyParser: vi.fn().mockImplementation(() => ({
    validateKeyFormat: vi.fn().mockReturnValue(true),
    parseKeyPath: vi.fn().mockReturnValue({
      domain: 'test',
      section: ['title'],
      path: 'domains.test.title',
      fullPath: ['domains', 'test', 'title']
    }),
    findKeyInObject: vi.fn().mockReturnValue(undefined),
    setKeyInObject: vi.fn()
  }))
}));

vi.mock('../utils/backup-manager.js', () => ({
  BackupManager: vi.fn().mockImplementation(() => ({
    createBackup: vi.fn().mockResolvedValue('backup-id')
  }))
}));

describe('MissingKeyDetector', () => {
  let detector: MissingKeyDetector;
  const mockFs = vi.mocked(fs);

  beforeEach(() => {
    detector = new MissingKeyDetector();
    vi.clearAllMocks();
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  describe('scanFileForMissingKeys', () => {
    it('should detect get(_)() calls with missing keys', async () => {
      // Mock file content with translation calls
      const fileContent = `
        <script>
          const title = "Translation: domains.test.title";
          const description = "Translation: domains.test.description";
        </script>
      `;

      mockFs.readFile.mockResolvedValue(fileContent);

      // Mock empty translations (all keys missing)
      const detector = new (class extends MissingKeyDetector {
        constructor() {
          super();
          // Override private method for testing
          (this as any).keyExistsInTranslations = () => false;
        }
      })();

      const missingKeys = await (detector as any).scanFileForMissingKeys('/test/file.svelte');

      expect(missingKeys).toHaveLength(2);
      expect(missingKeys[0]).toMatchObject({
        key: 'domains.test.title',
        file: '/test/file.svelte',
        line: 3
      });
      expect(missingKeys[1]).toMatchObject({
        key: 'domains.test.description',
        file: '/test/file.svelte',
        line: 4
      });
    });

    it('should detect t() calls with missing keys', async () => {
      const fileContent = `
        import { t } from 'svelte-i18n';
        const message = t("domains.common.loading");
      `;

      mockFs.readFile.mockResolvedValue(fileContent);

      const detector = new (class extends MissingKeyDetector {
        constructor() {
          super();
          (this as any).keyExistsInTranslations = () => false;
        }
      })();

      const missingKeys = await (detector as any).scanFileForMissingKeys('/test/file.ts');

      expect(missingKeys).toHaveLength(1);
      expect(missingKeys[0]).toMatchObject({
        key: 'domains.common.loading',
        file: '/test/file.ts',
        line: 3
      });
    });

    it('should not detect keys that exist in translations', async () => {
      const fileContent = `
        const title = "Translation: domains.test.existingKey";
      `;

      mockFs.readFile.mockResolvedValue(fileContent);

      const detector = new (class extends MissingKeyDetector {
        constructor() {
          super();
          (this as any).keyExistsInTranslations = (key: string) => key === 'domains.test.existingKey';
        }
      })();

      const missingKeys = await (detector as any).scanFileForMissingKeys('/test/file.svelte');

      expect(missingKeys).toHaveLength(0);
    });

    it('should handle multiple patterns on the same line', async () => {
      const fileContent = `
        const msg = "Translation: domains.test.key1" + t("domains.test.key2");
      `;

      mockFs.readFile.mockResolvedValue(fileContent);

      const detector = new (class extends MissingKeyDetector {
        constructor() {
          super();
          (this as any).keyExistsInTranslations = () => false;
        }
      })();

      const missingKeys = await (detector as any).scanFileForMissingKeys('/test/file.ts');

      expect(missingKeys).toHaveLength(2);
      expect(missingKeys[0].key).toBe('domains.test.key1');
      expect(missingKeys[1].key).toBe('domains.test.key2');
      expect(missingKeys[0].line).toBe(missingKeys[1].line);
    });
  });

  describe('deduplicateMissingKeys', () => {
    it('should remove duplicate keys', () => {
      const missingKeys = [
        { key: 'domains.test.key1', file: '/file1.svelte', line: 1, context: 'context1' },
        { key: 'domains.test.key2', file: '/file2.svelte', line: 2, context: 'context2' },
        { key: 'domains.test.key1', file: '/file3.svelte', line: 3, context: 'context3' }
      ];

      const unique = (detector as any).deduplicateMissingKeys(missingKeys);

      expect(unique).toHaveLength(2);
      expect(unique.map((k: any) => k.key)).toEqual(['domains.test.key1', 'domains.test.key2']);
    });

    it('should sort keys alphabetically', () => {
      const missingKeys = [
        { key: 'domains.test.zebra', file: '/file1.svelte', line: 1, context: 'context1' },
        { key: 'domains.test.alpha', file: '/file2.svelte', line: 2, context: 'context2' },
        { key: 'domains.test.beta', file: '/file3.svelte', line: 3, context: 'context3' }
      ];

      const unique = (detector as any).deduplicateMissingKeys(missingKeys);

      expect(unique.map((k: any) => k.key)).toEqual([
        'domains.test.alpha',
        'domains.test.beta', 
        'domains.test.zebra'
      ]);
    });
  });

  describe('generateDefaultTranslations', () => {
    it('should generate human-readable translations from key', () => {
      const translations = (detector as any).generateDefaultTranslations(
        'domains.test.createButton',
        ['en', 'fr']
      );

      expect(translations).toEqual({
        en: 'Create Button',
        fr: 'Créer Button'
      });
    });

    it('should handle camelCase keys', () => {
      const translations = (detector as any).generateDefaultTranslations(
        'domains.common.saveAndContinue',
        ['en', 'fr']
      );

      expect(translations).toEqual({
        en: 'Save And Continue',
        fr: 'Sauvegarder And Continue'
      });
    });

    it('should fallback to full key on parsing error', () => {
      const translations = (detector as any).generateDefaultTranslations(
        'invalid.key.format',
        ['en', 'fr']
      );

      expect(translations).toEqual({
        en: 'invalid.key.format',
        fr: 'invalid.key.format'
      });
    });
  });

  describe('keyToHumanReadable', () => {
    it('should convert camelCase to readable text', () => {
      const result = (detector as any).keyToHumanReadable('createNewItem');
      expect(result).toBe('Create New Item');
    });

    it('should handle single words', () => {
      const result = (detector as any).keyToHumanReadable('title');
      expect(result).toBe('Title');
    });

    it('should handle already spaced text', () => {
      const result = (detector as any).keyToHumanReadable('already spaced');
      expect(result).toBe('Already spaced');
    });
  });

  describe('translateToFrench', () => {
    it('should translate common English words to French', () => {
      expect((detector as any).translateToFrench('Title')).toBe('Titre');
      expect((detector as any).translateToFrench('Create')).toBe('Créer');
      expect((detector as any).translateToFrench('Delete')).toBe('Supprimer');
    });

    it('should return original text for unknown words', () => {
      expect((detector as any).translateToFrench('UnknownWord')).toBe('UnknownWord');
    });
  });
});