import { describe, it, expect, beforeEach } from 'vitest';
import { TranslationValidator } from '../../utils/validation';
import type { TranslationFile, LanguageTranslations } from '../../../types/translation-types';

describe('TranslationValidator', () => {
  let validator: TranslationValidator;

  beforeEach(() => {
    validator = new TranslationValidator();
  });

  describe('validateJsonSyntax', () => {
    it('should validate correct JSON', () => {
      const validJson = '{"title": "Test", "description": "Valid JSON"}';
      const result = validator.validateJsonSyntax(validJson);

      expect(result.isValid).toBe(true);
      expect(result.errors).toHaveLength(0);
    });

    it('should detect syntax errors', () => {
      const invalidJson = '{"title": "Test", "description": "Missing quote}';
      const result = validator.validateJsonSyntax(invalidJson);

      expect(result.isValid).toBe(false);
      expect(result.errors).toHaveLength(1);
      expect(result.errors[0].type).toBe('syntax');
      expect(result.errors[0].message).toContain('Erreur de syntaxe JSON');
    });

    it('should reject non-object JSON', () => {
      const arrayJson = '["not", "an", "object"]';
      const result = validator.validateJsonSyntax(arrayJson);

      expect(result.isValid).toBe(false);
      expect(result.errors).toHaveLength(1);
      expect(result.errors[0].type).toBe('structure');
      expect(result.errors[0].message).toContain('objet racine');
    });

    it('should reject null JSON', () => {
      const nullJson = 'null';
      const result = validator.validateJsonSyntax(nullJson);

      expect(result.isValid).toBe(false);
      expect(result.errors).toHaveLength(1);
      expect(result.errors[0].type).toBe('structure');
    });

    it('should reject primitive JSON', () => {
      const stringJson = '"just a string"';
      const result = validator.validateJsonSyntax(stringJson);

      expect(result.isValid).toBe(false);
      expect(result.errors).toHaveLength(1);
      expect(result.errors[0].type).toBe('structure');
    });
  });

  describe('validateKeyFormat', () => {
    it('should validate correct key formats', () => {
      const validKeys = [
        'domains.customerReferences.card.title',
        'domains.test.section',
        'domains.a.b.c.d.e.f.g.h'
      ];

      validKeys.forEach(key => {
        const result = validator.validateKeyFormat(key);
        expect(result.isValid).toBe(true);
        expect(result.errors).toHaveLength(0);
      });
    });

    it('should reject invalid key formats', () => {
      const invalidKeys = [
        '',
        'notdomains.test.key',
        'domains.test',
        'domains..test.key',
        'domains.123invalid.key'
      ];

      invalidKeys.forEach(key => {
        const result = validator.validateKeyFormat(key);
        expect(result.isValid).toBe(false);
        expect(result.errors.length).toBeGreaterThan(0);
      });
    });

    it('should reject keys with forbidden characters', () => {
      const forbiddenKeys = [
        'domains.test.key with spaces',
        'domains.test.key/with/slashes',
        'domains.test.key\\with\\backslashes',
        'domains.test.key<with>brackets',
        'domains.test.key:with:colons',
        'domains.test.key"with"quotes',
        'domains.test.key|with|pipes',
        'domains.test.key?with?questions',
        'domains.test.key*with*asterisks'
      ];

      forbiddenKeys.forEach(key => {
        const result = validator.validateKeyFormat(key);
        expect(result.isValid).toBe(false);
        expect(result.errors.some(e => e.message.includes('caractères interdits'))).toBe(true);
      });
    });

    it('should reject null or non-string input', () => {
      const invalidInputs = [null, undefined, 123, {}, []];

      invalidInputs.forEach(input => {
        const result = validator.validateKeyFormat(input as any);
        expect(result.isValid).toBe(false);
        expect(result.errors[0].message).toContain('chaîne non vide');
      });
    });

    it('should warn about very long keys', () => {
      const longKey = 'domains.test.' + 'a'.repeat(200);
      const result = validator.validateKeyFormat(longKey);

      expect(result.isValid).toBe(false);
      expect(result.errors.some(e => e.message.includes('trop longue'))).toBe(true);
    });

    it('should warn about double dots', () => {
      const keyWithDoubleDots = 'domains.test..key';
      const result = validator.validateKeyFormat(keyWithDoubleDots);

      expect(result.isValid).toBe(false);
      expect(result.warnings.some(w => w.message.includes('Points doubles'))).toBe(true);
    });

    it('should warn about very deep keys', () => {
      const deepKey = 'domains.test.a.b.c.d.e.f.g.h.i.j.k';
      const result = validator.validateKeyFormat(deepKey);

      expect(result.warnings.some(w => w.message.includes('très profonde'))).toBe(true);
    });
  });

  describe('validateTranslationStructure', () => {
    it('should validate correct translation structure', () => {
      const validTranslations: TranslationFile = {
        title: 'Valid Title',
        card: {
          name: 'Card Name',
          description: 'Card Description'
        },
        list: {
          empty: 'Empty List Message'
        }
      };

      const result = validator.validateTranslationStructure(validTranslations);
      expect(result.isValid).toBe(true);
      expect(result.errors).toHaveLength(0);
    });

    it('should reject structure with invalid key names', () => {
      const invalidTranslations: any = {
        'invalid-key': 'value',
        '123numeric': 'value',
        'valid_key': 'value' // underscores not allowed
      };

      const result = validator.validateTranslationStructure(invalidTranslations);
      expect(result.isValid).toBe(false);
      expect(result.errors.some(e => e.message.includes('Nom de clé invalide'))).toBe(true);
    });

    it('should warn about empty string values', () => {
      const invalidTranslations: TranslationFile = {
        title: 'Valid Title',
        emptyValue: '',
        whitespaceOnly: '   '
      };

      const result = validator.validateTranslationStructure(invalidTranslations);
      expect(result.isValid).toBe(true); // warnings don't make it invalid
      expect(result.warnings.some(w => w.message.includes('Valeur de traduction vide'))).toBe(true);
    });

    it('should reject structure with non-string/non-object values', () => {
      const invalidTranslations: any = {
        title: 'Valid Title',
        number: 123,
        array: ['invalid', 'array'],
        boolean: true,
        nullValue: null
      };

      const result = validator.validateTranslationStructure(invalidTranslations);
      expect(result.isValid).toBe(false);
      expect(result.errors.some(e => e.message.includes('Type de valeur invalide'))).toBe(true);
    });

    it('should reject overly deep structures', () => {
      // Créer une structure très profonde
      let deepStructure: any = {};
      let current = deepStructure;
      
      for (let i = 0; i < 12; i++) {
        current[`level${i}`] = {};
        current = current[`level${i}`];
      }
      current.finalValue = 'too deep';

      const result = validator.validateTranslationStructure(deepStructure);
      expect(result.isValid).toBe(false);
      expect(result.errors.some(e => e.message.includes('Structure trop profonde'))).toBe(true);
    });
  });

  describe('validateLanguageConsistency', () => {
    it('should validate consistent languages', () => {
      const consistentLanguages: LanguageTranslations = {
        fr: {
          customerReferences: {
            title: 'Références Clients',
            card: { name: 'Nom' }
          },
          common: {
            save: 'Sauvegarder',
            cancel: 'Annuler'
          }
        },
        en: {
          customerReferences: {
            title: 'Customer References',
            card: { name: 'Name' }
          },
          common: {
            save: 'Save',
            cancel: 'Cancel'
          }
        }
      };

      const result = validator.validateLanguageConsistency(consistentLanguages);
      expect(result.isValid).toBe(true);
      expect(result.errors).toHaveLength(0);
    });

    it('should detect missing keys in secondary languages', () => {
      const inconsistentLanguages: LanguageTranslations = {
        fr: {
          customerReferences: {
            title: 'Références Clients',
            card: { name: 'Nom', description: 'Description' }
          }
        },
        en: {
          customerReferences: {
            title: 'Customer References',
            card: { name: 'Name' } // missing description
          }
        }
      };

      const result = validator.validateLanguageConsistency(inconsistentLanguages);
      expect(result.isValid).toBe(true); // warnings don't make it invalid
      expect(result.warnings.some(w => w.message.includes('Clé manquante dans en'))).toBe(true);
    });

    it('should detect extra keys in secondary languages', () => {
      const inconsistentLanguages: LanguageTranslations = {
        fr: {
          customerReferences: {
            title: 'Références Clients',
            card: { name: 'Nom' }
          }
        },
        en: {
          customerReferences: {
            title: 'Customer References',
            card: { name: 'Name', extraKey: 'Extra Value' } // extra key
          }
        }
      };

      const result = validator.validateLanguageConsistency(inconsistentLanguages);
      expect(result.isValid).toBe(true);
      expect(result.warnings.some(w => w.message.includes('Clé supplémentaire dans en'))).toBe(true);
    });

    it('should warn about insufficient languages', () => {
      const singleLanguage: LanguageTranslations = {
        fr: {
          customerReferences: {
            title: 'Références Clients'
          }
        }
      };

      const result = validator.validateLanguageConsistency(singleLanguage);
      expect(result.isValid).toBe(true);
      expect(result.warnings.some(w => w.message.includes('Moins de 2 langues'))).toBe(true);
    });
  });

  describe('detectEncodingIssues', () => {
    it('should validate correct UTF-8 content', () => {
      const validContent = '{"title": "Titre avec accents éàü", "emoji": "🚀"}';
      const result = validator.detectEncodingIssues(validContent);

      expect(result.isValid).toBe(true);
      expect(result.errors).toHaveLength(0);
    });

    it('should detect UTF-8 replacement characters', () => {
      const contentWithReplacementChar = '{"title": "Text with replacement \uFFFD char"}';
      const result = validator.detectEncodingIssues(contentWithReplacementChar);

      expect(result.isValid).toBe(false);
      expect(result.errors.some(e => e.message.includes('Caractères de remplacement UTF-8'))).toBe(true);
    });

    it('should warn about incomplete Unicode escapes', () => {
      const contentWithIncompleteEscape = '{"title": "Text with \\u12 incomplete escape"}';
      const result = validator.detectEncodingIssues(contentWithIncompleteEscape);

      expect(result.warnings.some(w => w.message.includes('Séquences d\'échappement Unicode incomplètes'))).toBe(true);
    });

    it('should handle encoding errors gracefully', () => {
      // Simuler une erreur d'encodage en passant un contenu qui pourrait causer des problèmes
      const problematicContent = String.fromCharCode(0xD800); // Surrogate sans paire
      const result = validator.detectEncodingIssues(problematicContent);

      // Le résultat peut être valide ou invalide selon l'implémentation, mais ne doit pas lever d'exception
      expect(typeof result.isValid).toBe('boolean');
    });
  });

  describe('validateTranslationValue', () => {
    it('should validate correct translation values', () => {
      const validValues = [
        'Simple text',
        'Text with {placeholder}',
        'Text with accents éàü',
        'Text with emoji 🚀'
      ];

      validValues.forEach(value => {
        const result = validator.validateTranslationValue(value);
        expect(result.isValid).toBe(true);
        expect(result.errors).toHaveLength(0);
      });
    });

    it('should reject non-string values', () => {
      const invalidValues = [123, null, undefined, {}, []];

      invalidValues.forEach(value => {
        const result = validator.validateTranslationValue(value as any);
        expect(result.isValid).toBe(false);
        expect(result.errors[0].message).toContain('doit être une chaîne');
      });
    });

    it('should warn about empty values', () => {
      const emptyValues = ['', '   ', '\t\n'];

      emptyValues.forEach(value => {
        const result = validator.validateTranslationValue(value);
        expect(result.warnings.some(w => w.message.includes('Valeur de traduction vide'))).toBe(true);
      });
    });

    it('should warn about very long values', () => {
      const longValue = 'a'.repeat(1001);
      const result = validator.validateTranslationValue(longValue);

      expect(result.warnings.some(w => w.message.includes('Traduction très longue'))).toBe(true);
    });

    it('should warn about unclosed placeholders', () => {
      const valuesWithUnclosedPlaceholders = [
        'Text with {unclosed placeholder',
        'Text with {another unclosed',
        'Multiple {closed} and {unclosed'
      ];

      valuesWithUnclosedPlaceholders.forEach(value => {
        const result = validator.validateTranslationValue(value);
        expect(result.warnings.some(w => w.message.includes('Placeholder potentiellement non fermé'))).toBe(true);
      });
    });

    it('should include key in error messages when provided', () => {
      const result = validator.validateTranslationValue(123 as any, 'test.key');
      expect(result.errors[0].message).toContain('pour la clé test.key');
    });
  });
});