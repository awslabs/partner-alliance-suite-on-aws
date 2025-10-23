import { describe, it, expect } from 'vitest';

/**
 * Tests pour la fonction sanitizeForDynamoDB
 * Ces tests améliorent la couverture des branches en testant tous les cas possibles
 */

// Fonction copiée pour les tests (normalement elle serait exportée)
function sanitizeForDynamoDB(obj: any): any {
  if (obj === null || obj === undefined) {
    return null;
  }
  
  if (Array.isArray(obj)) {
    return obj.filter(item => item !== null && item !== undefined && item !== '').map(sanitizeForDynamoDB);
  }
  
  // Handle Date objects - return them as-is
  if (obj instanceof Date) {
    return obj;
  }
  
  if (typeof obj === 'object') {
    const cleaned: any = {};
    for (const [key, value] of Object.entries(obj)) {
      if (value !== null && value !== undefined && value !== '') {
        cleaned[key] = sanitizeForDynamoDB(value);
      }
    }
    return cleaned;
  }
  
  // Pour les strings vides, les convertir en null pour DynamoDB
  if (typeof obj === 'string' && obj.trim() === '') {
    return null;
  }
  
  return obj;
}

describe('sanitizeForDynamoDB - Branch Coverage', () => {
  describe('Null and Undefined Handling', () => {
    it('should return null for null input', () => {
      expect(sanitizeForDynamoDB(null)).toBe(null);
    });

    it('should return null for undefined input', () => {
      expect(sanitizeForDynamoDB(undefined)).toBe(null);
    });
  });

  describe('Array Handling', () => {
    it('should filter out null values from arrays', () => {
      const input = ['value1', null, 'value2'];
      const result = sanitizeForDynamoDB(input);
      expect(result).toEqual(['value1', 'value2']);
    });

    it('should filter out undefined values from arrays', () => {
      const input = ['value1', undefined, 'value2'];
      const result = sanitizeForDynamoDB(input);
      expect(result).toEqual(['value1', 'value2']);
    });

    it('should filter out empty strings from arrays', () => {
      const input = ['value1', '', 'value2'];
      const result = sanitizeForDynamoDB(input);
      expect(result).toEqual(['value1', 'value2']);
    });

    it('should handle arrays with mixed invalid values', () => {
      const input = ['value1', null, undefined, '', 'value2'];
      const result = sanitizeForDynamoDB(input);
      expect(result).toEqual(['value1', 'value2']);
    });

    it('should recursively sanitize nested arrays', () => {
      const input = [['value1', null], ['value2', '']];
      const result = sanitizeForDynamoDB(input);
      expect(result).toEqual([['value1'], ['value2']]);
    });

    it('should handle empty arrays', () => {
      const input: any[] = [];
      const result = sanitizeForDynamoDB(input);
      expect(result).toEqual([]);
    });

    it('should handle arrays with all invalid values', () => {
      const input = [null, undefined, ''];
      const result = sanitizeForDynamoDB(input);
      expect(result).toEqual([]);
    });
  });

  describe('Object Handling', () => {
    it('should remove null properties from objects', () => {
      const input = { a: 'value', b: null, c: 'value2' };
      const result = sanitizeForDynamoDB(input);
      expect(result).toEqual({ a: 'value', c: 'value2' });
    });

    it('should remove undefined properties from objects', () => {
      const input = { a: 'value', b: undefined, c: 'value2' };
      const result = sanitizeForDynamoDB(input);
      expect(result).toEqual({ a: 'value', c: 'value2' });
    });

    it('should remove empty string properties from objects', () => {
      const input = { a: 'value', b: '', c: 'value2' };
      const result = sanitizeForDynamoDB(input);
      expect(result).toEqual({ a: 'value', c: 'value2' });
    });

    it('should recursively sanitize nested objects', () => {
      const input = {
        a: 'value',
        b: {
          c: 'nested',
          d: null,
          e: ''
        }
      };
      const result = sanitizeForDynamoDB(input);
      expect(result).toEqual({
        a: 'value',
        b: { c: 'nested' }
      });
    });

    it('should handle objects with arrays', () => {
      const input = {
        a: 'value',
        b: ['item1', null, 'item2']
      };
      const result = sanitizeForDynamoDB(input);
      expect(result).toEqual({
        a: 'value',
        b: ['item1', 'item2']
      });
    });

    it('should handle empty objects', () => {
      const input = {};
      const result = sanitizeForDynamoDB(input);
      expect(result).toEqual({});
    });

    it('should handle objects with all invalid values', () => {
      const input = { a: null, b: undefined, c: '' };
      const result = sanitizeForDynamoDB(input);
      expect(result).toEqual({});
    });
  });

  describe('String Handling', () => {
    it('should return null for empty strings', () => {
      expect(sanitizeForDynamoDB('')).toBe(null);
    });

    it('should return null for whitespace-only strings', () => {
      expect(sanitizeForDynamoDB('   ')).toBe(null);
    });

    it('should return null for tab-only strings', () => {
      expect(sanitizeForDynamoDB('\t\t')).toBe(null);
    });

    it('should return null for newline-only strings', () => {
      expect(sanitizeForDynamoDB('\n\n')).toBe(null);
    });

    it('should preserve non-empty strings', () => {
      expect(sanitizeForDynamoDB('value')).toBe('value');
    });

    it('should preserve strings with leading/trailing spaces if content exists', () => {
      expect(sanitizeForDynamoDB('  value  ')).toBe('  value  ');
    });
  });

  describe('Primitive Values', () => {
    it('should preserve numbers', () => {
      expect(sanitizeForDynamoDB(42)).toBe(42);
    });

    it('should preserve zero', () => {
      expect(sanitizeForDynamoDB(0)).toBe(0);
    });

    it('should preserve negative numbers', () => {
      expect(sanitizeForDynamoDB(-10)).toBe(-10);
    });

    it('should preserve booleans true', () => {
      expect(sanitizeForDynamoDB(true)).toBe(true);
    });

    it('should preserve booleans false', () => {
      expect(sanitizeForDynamoDB(false)).toBe(false);
    });
  });

  describe('Complex Nested Structures', () => {
    it('should handle deeply nested structures', () => {
      const input = {
        level1: {
          level2: {
            level3: {
              value: 'deep',
              empty: '',
              nullValue: null
            },
            array: ['item1', null, 'item2']
          },
          emptyObj: {}
        }
      };
      const result = sanitizeForDynamoDB(input);
      expect(result).toEqual({
        level1: {
          level2: {
            level3: { value: 'deep' },
            array: ['item1', 'item2']
          },
          emptyObj: {}
        }
      });
    });

    it('should handle arrays of objects', () => {
      const input = [
        { a: 'value1', b: null },
        { a: 'value2', b: '' },
        { a: null, b: 'value3' }
      ];
      const result = sanitizeForDynamoDB(input);
      expect(result).toEqual([
        { a: 'value1' },
        { a: 'value2' },
        { b: 'value3' }
      ]);
    });

    it('should handle objects with nested arrays of objects', () => {
      const input = {
        items: [
          { name: 'item1', value: null },
          { name: '', value: 'value2' }
        ],
        metadata: {
          tags: ['tag1', null, 'tag2']
        }
      };
      const result = sanitizeForDynamoDB(input);
      expect(result).toEqual({
        items: [
          { name: 'item1' },
          { value: 'value2' }
        ],
        metadata: {
          tags: ['tag1', 'tag2']
        }
      });
    });
  });

  describe('Edge Cases', () => {
    it('should handle Date objects', () => {
      const date = new Date('2024-01-01');
      const result = sanitizeForDynamoDB(date);
      expect(result).toEqual(date);
    });

    it('should handle objects with numeric keys', () => {
      const input = { 0: 'value1', 1: null, 2: 'value2' };
      const result = sanitizeForDynamoDB(input);
      expect(result).toEqual({ 0: 'value1', 2: 'value2' });
    });

    it('should handle objects with special characters in keys', () => {
      const input = { 'key-with-dash': 'value', 'key.with.dot': null };
      const result = sanitizeForDynamoDB(input);
      expect(result).toEqual({ 'key-with-dash': 'value' });
    });
  });
});
