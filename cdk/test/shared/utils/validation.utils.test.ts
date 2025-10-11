import { describe, expect, it, test } from 'vitest';
import {
  isValidEmail,
  isValidUrl,
  isNonEmptyString,
  isNonEmptyArray,
  isValidUUID,
  isValidISODate,
  validateRequiredFields,
  validateFieldTypes,
  validateEnumField,
  validateEnumArray,
  validateStringLength,
  validateNumberRange,
  validateContactPerson,
  validateDuration,
  validatePricing,
  validateValidationArray
} from '../../../src/shared/utils/validation.utils';
import { ValidationError } from '../../../src/shared/types';

describe('validation.utils', () => {
  describe('isValidEmail', () => {
    it('should validate correct email', () => {
      expect(isValidEmail('test@example.com')).toBe(true);
      expect(isValidEmail('user.name@domain.co.uk')).toBe(true);
      expect(isValidEmail('user+tag@example.com')).toBe(true);
    });

    it('should reject invalid email', () => {
      expect(isValidEmail('invalid')).toBe(false);
      expect(isValidEmail('invalid@')).toBe(false);
      expect(isValidEmail('@example.com')).toBe(false);
      expect(isValidEmail('test@')).toBe(false);
      expect(isValidEmail('test @example.com')).toBe(false);
    });
  });

  describe('isValidUrl', () => {
    it('should validate correct URL', () => {
      expect(isValidUrl('https://example.com')).toBe(true);
      expect(isValidUrl('http://localhost:3000')).toBe(true);
      expect(isValidUrl('https://sub.domain.com/path?query=value')).toBe(true);
    });

    it('should reject invalid URL', () => {
      expect(isValidUrl('invalid')).toBe(false);
      expect(isValidUrl('not a url')).toBe(false);
      expect(isValidUrl('//example.com')).toBe(false);
    });
  });

  describe('isNonEmptyString', () => {
    it('should validate non-empty string', () => {
      expect(isNonEmptyString('test')).toBe(true);
      expect(isNonEmptyString('  test  ')).toBe(true);
    });

    it('should reject empty or non-string', () => {
      expect(isNonEmptyString('')).toBe(false);
      expect(isNonEmptyString('   ')).toBe(false);
      expect(isNonEmptyString(null)).toBe(false);
      expect(isNonEmptyString(undefined)).toBe(false);
      expect(isNonEmptyString(123)).toBe(false);
    });
  });

  describe('isNonEmptyArray', () => {
    it('should validate non-empty array', () => {
      expect(isNonEmptyArray([1, 2, 3])).toBe(true);
      expect(isNonEmptyArray(['test'])).toBe(true);
    });

    it('should reject empty or non-array', () => {
      expect(isNonEmptyArray([])).toBe(false);
      expect(isNonEmptyArray(null)).toBe(false);
      expect(isNonEmptyArray(undefined)).toBe(false);
      expect(isNonEmptyArray('not array')).toBe(false);
      expect(isNonEmptyArray({})).toBe(false);
    });
  });

  describe('isValidUUID', () => {
    it('should validate correct UUID v4', () => {
      expect(isValidUUID('550e8400-e29b-41d4-a716-446655440000')).toBe(true);
      expect(isValidUUID('123e4567-e89b-42d3-a456-426614174000')).toBe(true);
    });

    it('should reject invalid UUID', () => {
      expect(isValidUUID('invalid')).toBe(false);
      expect(isValidUUID('550e8400-e29b-11d4-a716-446655440000')).toBe(false); // v1 (3rd group starts with 1)
      expect(isValidUUID('550e8400e29b41d4a716446655440000')).toBe(false); // no dashes
      expect(isValidUUID('550e8400-e29b-31d4-a716-446655440000')).toBe(false); // v3
      expect(isValidUUID('550e8400-e29b-51d4-a716-446655440000')).toBe(false); // v5
    });
  });

  describe('isValidISODate', () => {
    it('should validate simple date format YYYY-MM-DD', () => {
      expect(isValidISODate('2024-01-15')).toBe(true);
      expect(isValidISODate('2024-12-31')).toBe(true);
    });

    it('should validate full ISO format', () => {
      expect(isValidISODate('2024-01-15T10:30:00Z')).toBe(true);
      expect(isValidISODate('2024-01-15T10:30:00.123Z')).toBe(true);
      expect(isValidISODate('2024-01-15T10:30:00')).toBe(true);
    });

    it('should reject invalid date format', () => {
      expect(isValidISODate('invalid')).toBe(false);
      expect(isValidISODate('2024-13-01')).toBe(false); // invalid month
      expect(isValidISODate('2024-01-32')).toBe(false); // invalid day
      expect(isValidISODate('01/15/2024')).toBe(false); // wrong format
    });
  });

  describe('validateRequiredFields', () => {
    it('should pass for object with all required fields', () => {
      const obj = { name: 'Test', email: 'test@example.com', age: 25 };
      expect(() => validateRequiredFields(obj, ['name', 'email'])).not.toThrow();
    });

    it('should throw error for missing fields', () => {
      const obj = { name: 'Test' };
      expect(() => validateRequiredFields(obj, ['name', 'email']))
        .toThrow('Missing required fields: email');
    });

    it('should throw error for null fields', () => {
      const obj = { name: 'Test', email: null };
      expect(() => validateRequiredFields(obj, ['name', 'email']))
        .toThrow('Missing required fields: email');
    });

    it('should throw error for empty string fields', () => {
      const obj = { name: 'Test', email: '' };
      expect(() => validateRequiredFields(obj, ['name', 'email']))
        .toThrow('Missing required fields: email');
    });

    it('should throw error for multiple missing fields', () => {
      const obj = { name: 'Test' };
      expect(() => validateRequiredFields(obj, ['name', 'email', 'phone']))
        .toThrow('Missing required fields: email, phone');
    });
  });

  describe('validateFieldTypes', () => {
    it('should pass for correct field types', () => {
      const obj = { name: 'Test', age: 25, active: true };
      expect(() => validateFieldTypes(obj, { name: 'string', age: 'number', active: 'boolean' }))
        .not.toThrow();
    });

    it('should throw error for incorrect field type', () => {
      const obj = { name: 'Test', age: '25' };
      expect(() => validateFieldTypes(obj, { name: 'string', age: 'number' }))
        .toThrow('Invalid field types: age (expected number, got string)');
    });

    it('should skip validation for undefined fields', () => {
      const obj = { name: 'Test' };
      expect(() => validateFieldTypes(obj, { name: 'string', age: 'number' }))
        .not.toThrow();
    });

    it('should throw error for multiple incorrect types', () => {
      const obj = { name: 123, age: '25' };
      expect(() => validateFieldTypes(obj, { name: 'string', age: 'number' }))
        .toThrow('Invalid field types');
    });
  });

  describe('validateEnumField', () => {
    it('should pass for valid enum value', () => {
      expect(() => validateEnumField('active', ['active', 'inactive'], 'status'))
        .not.toThrow();
    });

    it('should throw error for invalid enum value', () => {
      expect(() => validateEnumField('pending', ['active', 'inactive'], 'status'))
        .toThrow('Invalid value for status. Allowed values: active, inactive');
    });

    it('should skip validation for undefined value', () => {
      expect(() => validateEnumField(undefined, ['active', 'inactive'], 'status'))
        .not.toThrow();
    });

    it('should skip validation for null value', () => {
      expect(() => validateEnumField(null, ['active', 'inactive'], 'status'))
        .not.toThrow();
    });
  });

  describe('validateEnumArray', () => {
    it('should pass for valid enum array', () => {
      expect(() => validateEnumArray(['active', 'inactive'], ['active', 'inactive', 'pending'], 'statuses'))
        .not.toThrow();
    });

    it('should throw error for invalid values in array', () => {
      expect(() => validateEnumArray(['active', 'invalid'], ['active', 'inactive'], 'statuses'))
        .toThrow('Invalid values in statuses: invalid');
    });

    it('should throw error for non-array', () => {
      expect(() => validateEnumArray('not-array' as any, ['active'], 'statuses'))
        .toThrow('statuses must be an array');
    });

    it('should pass for empty array', () => {
      expect(() => validateEnumArray([], ['active', 'inactive'], 'statuses'))
        .not.toThrow();
    });
  });

  describe('validateStringLength', () => {
    it('should pass for valid string length', () => {
      expect(() => validateStringLength('test', 1, 10, 'name'))
        .not.toThrow();
    });

    it('should throw error for string too short', () => {
      expect(() => validateStringLength('ab', 3, 10, 'name'))
        .toThrow('name must be between 3 and 10 characters');
    });

    it('should throw error for string too long', () => {
      expect(() => validateStringLength('this is too long', 1, 10, 'name'))
        .toThrow('name must be between 1 and 10 characters');
    });

    it('should pass for string at exact boundaries', () => {
      expect(() => validateStringLength('abc', 3, 3, 'name'))
        .not.toThrow();
    });
  });

  describe('validateNumberRange', () => {
    it('should pass for valid number range', () => {
      expect(() => validateNumberRange(5, 1, 10, 'age'))
        .not.toThrow();
    });

    it('should throw error for number too small', () => {
      expect(() => validateNumberRange(0, 1, 10, 'age'))
        .toThrow('age must be between 1 and 10');
    });

    it('should throw error for number too large', () => {
      expect(() => validateNumberRange(15, 1, 10, 'age'))
        .toThrow('age must be between 1 and 10');
    });

    it('should pass for number at exact boundaries', () => {
      expect(() => validateNumberRange(1, 1, 10, 'age'))
        .not.toThrow();
      expect(() => validateNumberRange(10, 1, 10, 'age'))
        .not.toThrow();
    });
  });

  describe('validateContactPerson', () => {
    it('should pass for valid contact', () => {
      const contact = {
        name: 'John Doe',
        title: 'Manager',
        email: 'john@example.com',
        phone: '+1234567890'
      };
      expect(() => validateContactPerson(contact)).not.toThrow();
    });

    it('should throw error for missing required fields', () => {
      const contact = {
        name: 'John Doe'
      };
      expect(() => validateContactPerson(contact))
        .toThrow('Missing required fields');
    });

    it('should throw error for invalid email', () => {
      const contact = {
        name: 'John Doe',
        title: 'Manager',
        email: 'invalid-email'
      };
      expect(() => validateContactPerson(contact))
        .toThrow('Invalid email format');
    });

    it('should skip validation for undefined contact', () => {
      expect(() => validateContactPerson(undefined)).not.toThrow();
    });

    it('should throw error for incorrect field types', () => {
      const contact = {
        name: 123,
        title: 'Manager',
        email: 'john@example.com'
      };
      expect(() => validateContactPerson(contact))
        .toThrow('Invalid field types');
    });
  });

  describe('validateDuration', () => {
    it('should pass for valid duration', () => {
      const duration = {
        min: 1,
        max: 5,
        unit: 'weeks'
      };
      expect(() => validateDuration(duration)).not.toThrow();
    });

    it('should pass for TBD duration', () => {
      const duration = {
        min: 0,
        max: 0,
        unit: 'tbd'
      };
      expect(() => validateDuration(duration)).not.toThrow();
    });

    it('should throw error for missing required fields', () => {
      const duration = {
        min: 1
      };
      expect(() => validateDuration(duration))
        .toThrow('Missing required fields');
    });

    it('should throw error for invalid unit', () => {
      const duration = {
        min: 1,
        max: 5,
        unit: 'years'
      };
      expect(() => validateDuration(duration))
        .toThrow('Invalid value for duration.unit');
    });

    it('should throw error for negative values', () => {
      const duration = {
        min: -1,
        max: 5,
        unit: 'weeks'
      };
      expect(() => validateDuration(duration))
        .toThrow('Duration min and max must be positive numbers');
    });

    it('should throw error when min > max', () => {
      const duration = {
        min: 10,
        max: 5,
        unit: 'weeks'
      };
      expect(() => validateDuration(duration))
        .toThrow('Duration min cannot be greater than max');
    });

    it('should skip validation for undefined duration', () => {
      expect(() => validateDuration(undefined)).not.toThrow();
    });
  });

  describe('validatePricing', () => {
    it('should pass for valid pricing', () => {
      const pricing = {
        model: 'fixed',
        amount: 1000,
        currency: 'USD',
        description: 'One-time fee'
      };
      expect(() => validatePricing(pricing)).not.toThrow();
    });

    it('should throw error for missing required fields', () => {
      const pricing = {
        amount: 1000
      };
      expect(() => validatePricing(pricing))
        .toThrow('Missing required fields: model');
    });

    it('should throw error for invalid pricing model', () => {
      const pricing = {
        model: 'invalid',
        amount: 1000
      };
      expect(() => validatePricing(pricing))
        .toThrow('Invalid value for pricing.model');
    });

    it('should throw error for negative amount', () => {
      const pricing = {
        model: 'fixed',
        amount: -100
      };
      expect(() => validatePricing(pricing))
        .toThrow('Pricing amount must be positive');
    });

    it('should skip validation for undefined pricing', () => {
      expect(() => validatePricing(undefined)).not.toThrow();
    });

    it('should pass for pricing without amount', () => {
      const pricing = {
        model: 'custom',
        description: 'Contact for pricing'
      };
      expect(() => validatePricing(pricing)).not.toThrow();
    });
  });

  describe('validateValidationArray', () => {
    it('should pass for valid validation array', () => {
      const validations = [
        {
          name: 'Technical Review',
          status: 'completed',
          completedDate: '2024-01-15'
        },
        {
          name: 'Business Review',
          status: 'in-progress'
        }
      ];
      expect(() => validateValidationArray(validations, 'validations'))
        .not.toThrow();
    });

    it('should throw error for missing required fields', () => {
      const validations = [
        {
          name: 'Technical Review'
        }
      ];
      expect(() => validateValidationArray(validations, 'validations'))
        .toThrow('Missing required fields: status');
    });

    it('should throw error for invalid status', () => {
      const validations = [
        {
          name: 'Technical Review',
          status: 'invalid'
        }
      ];
      expect(() => validateValidationArray(validations, 'validations'))
        .toThrow('Invalid value for validations.status');
    });

    it('should throw error for invalid date format', () => {
      const validations = [
        {
          name: 'Technical Review',
          status: 'completed',
          completedDate: 'invalid-date'
        }
      ];
      expect(() => validateValidationArray(validations, 'validations'))
        .toThrow('Invalid date format in validations.completedDate');
    });

    it('should skip validation for non-array', () => {
      expect(() => validateValidationArray('not-array' as any, 'validations'))
        .not.toThrow();
    });

    it('should pass for empty array', () => {
      expect(() => validateValidationArray([], 'validations'))
        .not.toThrow();
    });
  });
});
