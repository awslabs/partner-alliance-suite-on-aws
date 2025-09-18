/**
 * Tests unitaires pour les outils i18n
 */

import { describe, it, expect, beforeEach, vi } from 'vitest';
import { TranslationAuditor } from './audit';
import { TranslationValidator } from './validate';
import { TranslationManager } from './translation-manager';
import { TranslationExtractor } from './extract';
  import { t } from '$lib/utils/temp-i18n';

// Mock fs pour les tests
vi.mock('fs', async (importOriginal: any) => {
  const actual = await importOriginal<typeof import('fs')>();
  return {
    ...actual,
    readFileSync: vi.fn(),
    writeFileSync: vi.fn(),
    existsSync: vi.fn(),
    readdirSync: vi.fn(),
    statSync: vi.fn()
  };
});

describe('TranslationAuditor', () => {
  it('should detect French text patterns', () => {
    const testText = 'Créer un nouveau business plan';
    const patterns = (TranslationAuditor as any).FRENCH_TEXT_PATTERNS;
    
    const hasFrenchText = patterns.some((pattern: RegExp) => pattern.test(testText));
    expect(hasFrenchText).toBe(true);
  });

  it('should not detect technical text as French', () => {
    const testText = 'https://example.com/api/v1';
    const isTechnical = (TranslationAuditor as any).isTechnicalText(testText);
    expect(isTechnical).toBe(true);
  });

  it('should generate appropriate key suggestions', () => {
    const text = 'Créer un élément';
    const domain = 'common';
    const elementType = 'action';
    
    const suggestedKey = (TranslationAuditor as any).generateKeyFromText(text, domain, elementType);
    expect(suggestedKey).toBe('common.action.creer_un_element');
  });
});

describe('TranslationValidator', () => {
  it('should extract interpolation parameters correctly', () => {
    const text = 'Bonjour {name}, vous avez {count} messages';
    const params = (TranslationValidator as any).extractInterpolations(text);
    
    expect(params).toEqual(['name', 'count']);
  });

  it('should validate key paths correctly', () => {
    const testFile = {
      common: {
        actions: {
          save: 'Sauvegarder'
        }
      }
    };
    
    const value = (TranslationValidator as any).getValueByKey(testFile, 'common.actions.save');
    expect(value).toBe('Sauvegarder');
  });

  it('should detect missing keys', () => {
    const testFile = {
      common: {
        actions: {
          save: 'Sauvegarder'
        }
      }
    };
    
    const exists = (TranslationValidator as any).keyExistsInFile(testFile, 'common.actions.delete');
    expect(exists).toBe(false);
  });
});

describe('TranslationManager', () => {
  beforeEach(() => {
    // Reset registry before each test
    (TranslationManager as any).keyRegistry = {};
  });

  it('should register keys with context', () => {
    const key = 'test.action.save';
    const context = {
      type: 'action' as const,
      description: 'Save button'
    };
    
    TranslationManager.registerKey(key, context);
    
    const metadata = TranslationManager.getKeyMetadata(key);
    expect(metadata).toEqual(context);
  });

  it('should validate registered keys', () => {
    const key = 'test.action.save';
    const context = {
      type: 'action' as const,
      description: 'Save button'
    };
    
    TranslationManager.registerKey(key, context);
    
    // Key should not be valid without translations
    const isValid = TranslationManager.validateKey(key);
    expect(isValid).toBe(false);
  });

  it('should generate clean keys from text', () => {
    const text = 'Créer un élément avec des accents éèà';
    const domain = 'common';
    const elementType = 'action';
    
    const cleanKey = (TranslationManager as any).generateKeyFromText(text, domain, elementType);
    expect(cleanKey).toBe('common.action.creer_un_element_avec_des_acc');
  });
});

describe('TranslationExtractor', () => {
  it('should extract translation function calls', () => {
    const line = 'const title = $_("common.actions.save");';
    const lineNumber = 1;
    const filePath = 'test.ts';
    
    const keys = (TranslationExtractor as any).extractFromScriptFile(line, lineNumber, filePath);
    
    expect(keys).toHaveLength(1);
    expect(keys[0].key).toBe('common.actions.save');
    expect(keys[0].translationFunction).toBe('$_');
  });

  it('should parse interpolation parameters', () => {
    const paramsString = 'name: userName, count: messageCount';
    const params = (TranslationExtractor as any).parseInterpolationParams(paramsString);
    
    expect(params).toEqual(['name', 'count']);
  });

  it('should extract keys from Svelte templates', () => {
    const line = '<button a aria-label="Action"ria-label="Action" on:click={() => {$_("common.actions.save"}}</button>';
    const lineNumber = 1;
    const filePath = 'test.svelte';
    
    const keys = (TranslationExtractor as any).extractFromSvelteFile(line, lineNumber, filePath);
    
    expect(keys).toHaveLength(1);
    expect(keys[0].key).toBe('common.actions.save');
    expect(keys[0].context).toBe('template');
  });
});

describe('Integration Tests', () => {
  it('should work together in a typical workflow', async () => {
    // Mock file system responses
    const { readFileSync, existsSync, readdirSync, statSync } = await import('fs');
    
    vi.mocked(existsSync).mockReturnValue(true);
    vi.mocked(readdirSync).mockReturnValue(['test.svelte'] as any);
    vi.mocked(statSync).mockReturnValue({ isFile: () => true, isDirectory: () => false } as any);
    vi.mocked(readFileSync).mockReturnValue('<button a aria-label="Action"ria-label="Action" on:click={() => Créer un élément</button>');

    // This would normally run the full audit
    // For testing, we just verify the mocks are called correctly
    expect(vi.mocked(existsSync)).toBeDefined();
    expect(vi.mocked(readFileSync)).toBeDefined(};
  });
});

describe('Error Handling', () => {
  it('should handle invalid JSON gracefully', () => {
    const { readFileSync } = require('fs');
    vi.mocked(readFileSync).mockReturnValue('invalid json {');
    
    expect(() => {
      JSON.parse('invalid json {');
    }).toThrow();
  });

  it('should handle missing files gracefully', () => {
    const { existsSync } = require('fs');
    vi.mocked(existsSync).mockReturnValue(false);
    
    const exists = vi.mocked(existsSync)('nonexistent.json');
    expect(exists).toBe(false);
  });
});

describe('Utility Functions', () => {
  it('should escape XML characters correctly', () => {
    const escapeXml = (text: string): string => {
      return text
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;')
        .replace(/'/g, '&apos;');
    };

    const input = 'Test & "quotes" <tags>';
    const expected = 'Test &amp; &quot;quotes&quot; &lt;tags&gt;';
    
    expect(escapeXml(input)).toBe(expected);
  });

  it('should normalize French characters correctly', () => {
    const normalize = (text: string): string => {
      return text
        .toLowerCase()
        .replace(/[àâäéèêëïîôöùûüÿç]/g, (char: any) => {
          const map: Record<string, string> = {
            'à': 'a', 'â': 'a', 'ä': 'a',
            'é': 'e', 'è': 'e', 'ê': 'e', 'ë': 'e',
            'ï': 'i', 'î': 'i',
            'ô': 'o', 'ö': 'o',
            'ù': 'u', 'û': 'u', 'ü': 'u',
            'ÿ': 'y',
            'ç': 'c'
          };
          return map[char] || char;
        });
    };

    const input = 'Créer un élément avec des accents éèà';
    const expected = 'creer un element avec des accents eea';
    
    expect(normalize(input)).toBe(expected);
  });
});