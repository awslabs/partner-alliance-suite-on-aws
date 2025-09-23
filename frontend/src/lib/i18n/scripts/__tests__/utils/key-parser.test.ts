import { describe, it, expect, beforeEach } from 'vitest';
import { TranslationKeyParser } from '../../utils/key-parser';
import type { TranslationFile } from '../../../types/translation-types';

describe('TranslationKeyParser', () => {
  let parser: TranslationKeyParser;

  beforeEach(() => {
    parser = new TranslationKeyParser();
  });

  describe('parseKeyPath', () => {
    it('should parse valid key path', () => {
      const keyPath = 'domains.customerReferences.card.title';
      const result = parser.parseKeyPath(keyPath);

      expect(result).toEqual({
        path: keyPath,
        domain: 'customerReferences',
        section: ['card', 'title'],
        fullPath: ['domains', 'customerReferences', 'card', 'title']
      });
    });

    it('should parse nested key path', () => {
      const keyPath = 'domains.businessPlans.form.validation.required';
      const result = parser.parseKeyPath(keyPath);

      expect(result).toEqual({
        path: keyPath,
        domain: 'businessPlans',
        section: ['form', 'validation', 'required'],
        fullPath: ['domains', 'businessPlans', 'form', 'validation', 'required']
      });
    });

    it('should throw error for invalid format', () => {
      expect(() => parser.parseKeyPath('invalid.key'))
        .toThrow(/Les clés doivent commencer par "domains"/);
    });

    it('should throw error for key not starting with domains', () => {
      expect(() => parser.parseKeyPath('notdomains.test.key'))
        .toThrow(/Les clés doivent commencer par "domains"/);
    });

    it('should throw error for too short key', () => {
      expect(() => parser.parseKeyPath('domains.test'))
        .toThrow(/Clé trop courte/);
    });
  });

  describe('buildKeyPath', () => {
    it('should build valid key path', () => {
      const result = parser.buildKeyPath('customerReferences', ['card', 'title']);
      expect(result).toBe('domains.customerReferences.card.title');
    });

    it('should build nested key path', () => {
      const result = parser.buildKeyPath('businessPlans', ['form', 'validation', 'required']);
      expect(result).toBe('domains.businessPlans.form.validation.required');
    });

    it('should throw error for empty domain', () => {
      expect(() => parser.buildKeyPath('', ['section']))
        .toThrow(/Domaine et sections requis/);
    });

    it('should throw error for empty sections', () => {
      expect(() => parser.buildKeyPath('domain', []))
        .toThrow(/Domaine et sections requis/);
    });
  });

  describe('extractDomainFromKey', () => {
    it('should extract domain from key', () => {
      const result = parser.extractDomainFromKey('domains.customerReferences.card.title');
      expect(result).toBe('customerReferences');
    });

    it('should extract domain from nested key', () => {
      const result = parser.extractDomainFromKey('domains.businessPlans.form.validation.required');
      expect(result).toBe('businessPlans');
    });
  });

  describe('validateKeyFormat', () => {
    it('should validate correct key format', () => {
      expect(parser.validateKeyFormat('domains.customerReferences.card.title')).toBe(true);
      expect(parser.validateKeyFormat('domains.test.section')).toBe(true);
      expect(parser.validateKeyFormat('domains.a.b.c.d.e')).toBe(true);
    });

    it('should reject invalid formats', () => {
      expect(parser.validateKeyFormat('')).toBe(false);
      expect(parser.validateKeyFormat('notdomains.test.key')).toBe(false);
      expect(parser.validateKeyFormat('domains.test')).toBe(false);
      expect(parser.validateKeyFormat('domains..test.key')).toBe(false);
      expect(parser.validateKeyFormat('domains.test.key with spaces')).toBe(false);
      expect(parser.validateKeyFormat('domains.test.key/with/slashes')).toBe(false);
    });

    it('should reject keys with forbidden characters', () => {
      expect(parser.validateKeyFormat('domains.test.key<with>brackets')).toBe(false);
      expect(parser.validateKeyFormat('domains.test.key:with:colons')).toBe(false);
      expect(parser.validateKeyFormat('domains.test.key"with"quotes')).toBe(false);
      expect(parser.validateKeyFormat('domains.test.key|with|pipes')).toBe(false);
    });

    it('should reject null or non-string input', () => {
      expect(parser.validateKeyFormat(null as any)).toBe(false);
      expect(parser.validateKeyFormat(undefined as any)).toBe(false);
      expect(parser.validateKeyFormat(123 as any)).toBe(false);
    });
  });

  describe('convertFrenchKeyToEnglish', () => {
    it('should convert French domain names', () => {
      const result = parser.convertFrenchKeyToEnglish('domains.referencesClients.carte.titre');
      expect(result).toBe('domains.customerReferences.card.title');
    });

    it('should convert French section names', () => {
      const result = parser.convertFrenchKeyToEnglish('domains.test.formulaire.nom');
      expect(result).toBe('domains.test.form.name');
    });

    it('should convert French action names', () => {
      const result = parser.convertFrenchKeyToEnglish('domains.test.actions.modifier');
      expect(result).toBe('domains.test.actions.edit');
    });

    it('should leave English keys unchanged', () => {
      const englishKey = 'domains.customerReferences.card.title';
      const result = parser.convertFrenchKeyToEnglish(englishKey);
      expect(result).toBe(englishKey);
    });

    it('should handle mixed French/English keys', () => {
      const result = parser.convertFrenchKeyToEnglish('domains.customerReferences.carte.title');
      expect(result).toBe('domains.customerReferences.card.title');
    });
  });

  describe('findKeyInObject', () => {
    const testObject: TranslationFile = {
      title: 'Test Title',
      card: {
        name: 'Card Name',
        description: 'Card Description',
        nested: {
          deep: 'Deep Value'
        }
      },
      list: {
        empty: 'Empty List'
      }
    };

    it('should find top-level key', () => {
      const result = parser.findKeyInObject(testObject, ['title']);
      expect(result).toBe('Test Title');
    });

    it('should find nested key', () => {
      const result = parser.findKeyInObject(testObject, ['card', 'name']);
      expect(result).toBe('Card Name');
    });

    it('should find deeply nested key', () => {
      const result = parser.findKeyInObject(testObject, ['card', 'nested', 'deep']);
      expect(result).toBe('Deep Value');
    });

    it('should return undefined for non-existent key', () => {
      const result = parser.findKeyInObject(testObject, ['nonexistent']);
      expect(result).toBeUndefined();
    });

    it('should return undefined for non-existent nested key', () => {
      const result = parser.findKeyInObject(testObject, ['card', 'nonexistent']);
      expect(result).toBeUndefined();
    });

    it('should return object for partial path', () => {
      const result = parser.findKeyInObject(testObject, ['card']);
      expect(result).toEqual(testObject.card);
    });
  });

  describe('setKeyInObject', () => {
    it('should set top-level key', () => {
      const obj: TranslationFile = {};
      parser.setKeyInObject(obj, ['title'], 'New Title');
      expect(obj.title).toBe('New Title');
    });

    it('should set nested key', () => {
      const obj: TranslationFile = {};
      parser.setKeyInObject(obj, ['card', 'title'], 'Card Title');
      expect(obj).toEqual({
        card: {
          title: 'Card Title'
        }
      });
    });

    it('should set deeply nested key', () => {
      const obj: TranslationFile = {};
      parser.setKeyInObject(obj, ['card', 'nested', 'deep'], 'Deep Value');
      expect(obj).toEqual({
        card: {
          nested: {
            deep: 'Deep Value'
          }
        }
      });
    });

    it('should overwrite existing key', () => {
      const obj: TranslationFile = { title: 'Old Title' };
      parser.setKeyInObject(obj, ['title'], 'New Title');
      expect(obj.title).toBe('New Title');
    });

    it('should create intermediate objects', () => {
      const obj: TranslationFile = { existing: 'value' };
      parser.setKeyInObject(obj, ['new', 'nested', 'key'], 'New Value');
      expect(obj).toEqual({
        existing: 'value',
        new: {
          nested: {
            key: 'New Value'
          }
        }
      });
    });
  });

  describe('removeKeyFromObject', () => {
    it('should remove top-level key', () => {
      const obj: TranslationFile = { title: 'Title', description: 'Description' };
      const result = parser.removeKeyFromObject(obj, ['title']);
      
      expect(result).toBe(true);
      expect(obj).toEqual({ description: 'Description' });
    });

    it('should remove nested key', () => {
      const obj: TranslationFile = {
        card: {
          title: 'Title',
          description: 'Description'
        }
      };
      const result = parser.removeKeyFromObject(obj, ['card', 'title']);
      
      expect(result).toBe(true);
      expect(obj).toEqual({
        card: {
          description: 'Description'
        }
      });
    });

    it('should return false for non-existent key', () => {
      const obj: TranslationFile = { title: 'Title' };
      const result = parser.removeKeyFromObject(obj, ['nonexistent']);
      
      expect(result).toBe(false);
      expect(obj).toEqual({ title: 'Title' });
    });

    it('should return false for non-existent nested key', () => {
      const obj: TranslationFile = { card: { title: 'Title' } };
      const result = parser.removeKeyFromObject(obj, ['card', 'nonexistent']);
      
      expect(result).toBe(false);
      expect(obj).toEqual({ card: { title: 'Title' } });
    });

    it('should return false for empty sections', () => {
      const obj: TranslationFile = { title: 'Title' };
      const result = parser.removeKeyFromObject(obj, []);
      
      expect(result).toBe(false);
    });
  });

  describe('getAllKeysFromObject', () => {
    const testObject: TranslationFile = {
      title: 'Title',
      card: {
        name: 'Name',
        description: 'Description',
        nested: {
          deep: 'Deep'
        }
      },
      list: {
        empty: 'Empty'
      }
    };

    it('should get all keys from object', () => {
      const result = parser.getAllKeysFromObject(testObject);
      const expected = [
        'title',
        'card.name',
        'card.description',
        'card.nested.deep',
        'list.empty'
      ];
      
      expect(result.sort()).toEqual(expected.sort());
    });

    it('should handle empty object', () => {
      const result = parser.getAllKeysFromObject({});
      expect(result).toEqual([]);
    });

    it('should handle object with only nested structures', () => {
      const obj: TranslationFile = {
        level1: {
          level2: {
            value: 'test'
          }
        }
      };
      
      const result = parser.getAllKeysFromObject(obj);
      expect(result).toEqual(['level1.level2.value']);
    });
  });

  describe('validateTranslationStructure', () => {
    it('should validate correct structure', () => {
      const validObject: TranslationFile = {
        title: 'Title',
        card: {
          name: 'Name',
          description: 'Description'
        }
      };
      
      const result = parser.validateTranslationStructure(validObject);
      expect(result).toBe(true);
    });

    it('should reject structure with invalid key names', () => {
      const invalidObject: any = {
        'invalid-key': 'value',
        validKey: 'value'
      };
      
      const result = parser.validateTranslationStructure(invalidObject);
      expect(result).toBe(false);
    });

    it('should reject structure with empty values', () => {
      const invalidObject: TranslationFile = {
        title: '',
        description: 'valid'
      };
      
      const result = parser.validateTranslationStructure(invalidObject);
      expect(result).toBe(false);
    });

    it('should reject structure with non-string/non-object values', () => {
      const invalidObject: any = {
        title: 'valid',
        number: 123,
        array: ['invalid']
      };
      
      const result = parser.validateTranslationStructure(invalidObject);
      expect(result).toBe(false);
    });
  });

  describe('findFrenchKeysInObject', () => {
    const testObject: TranslationFile = {
      titre: 'French Title',
      title: 'English Title',
      carte: {
        nom: 'French Name',
        name: 'English Name',
        description: 'Description'
      },
      referencesClients: {
        liste: 'French List'
      }
    };

    it('should find French keys in object', () => {
      const result = parser.findFrenchKeysInObject(testObject);
      const expected = ['titre', 'carte', 'carte.nom', 'referencesClients', 'referencesClients.liste'];
      
      expect(result.sort()).toEqual(expected.sort());
    });

    it('should return empty array for object with no French keys', () => {
      const englishObject: TranslationFile = {
        title: 'Title',
        card: {
          name: 'Name',
          description: 'Description'
        }
      };
      
      const result = parser.findFrenchKeysInObject(englishObject);
      expect(result).toEqual([]);
    });

    it('should handle empty object', () => {
      const result = parser.findFrenchKeysInObject({});
      expect(result).toEqual([]);
    });
  });
});