// ============================================================================
// ENTERPRISE DYNAMODB MAPPER TESTS
// ============================================================================

import { describe, it, expect, beforeEach, vi } from 'vitest';
import {
  mapEnterpriseToItem,
  mapItemToEnterprise,
  createEnterpriseFromRequest,
  updateEnterpriseFromRequest,
  generatePartitionKey,
  generateSortKey,
  generateQueryKeys,
  validateEnterpriseData,
  sanitizeEnterpriseData,
  extractUserIdFromPK,
  isEnterpriseItem
} from '../../../../src/domains/enterprise/infrastructure/enterprise-dynamodb.mapper';
import type { 
  Enterprise, 
  CreateEnterpriseRequest, 
  UpdateEnterpriseRequest 
} from '../../../../src/shared/types/index';
import type { 
  EnterpriseDynamoDBItem, 
  MappingContext 
} from '../../../../src/domains/enterprise/types/enterprise.types';
import { ENTERPRISE_DYNAMODB_CONSTANTS } from '../../../../src/domains/enterprise/types/enterprise.types';

// ============================================================================
// TEST DATA
// ============================================================================

const mockEnterprise: Enterprise = {
  id: 'enterprise-123',
  name: 'Test Enterprise',
  sector: 'Technology',
  size: '251-5000',
  revenue: 5000000,
  revenueCurrency: 'EUR',
  employeeCount: 500,
  headquarters: 'Paris, France',
  website: 'https://test-enterprise.com',
  description: 'A test enterprise',
  strategy: 'Market expansion',
  isAIGenerated: false,
  aiGeneratedFields: [],
  createdAt: '2024-01-01T00:00:00.000Z',
  updatedAt: '2024-01-01T00:00:00.000Z',
  createdBy: 'user-123',
  updatedBy: 'user-123'
};

const mockDynamoDBItem: EnterpriseDynamoDBItem = {
  PK: 'USER#user-123',
  SK: 'ENTERPRISE',
  GSI1PK: 'ENTERPRISE',
  GSI1SK: 'USER#user-123',
  id: 'enterprise-123',
  name: 'Test Enterprise',
  sector: 'Technology',
  size: '251-5000',
  revenue: 5000000,
  revenueCurrency: 'EUR',
  employeeCount: 500,
  headquarters: 'Paris, France',
  website: 'https://test-enterprise.com',
  description: 'A test enterprise',
  strategy: 'Market expansion',
  isAIGenerated: false,
  aiGeneratedFields: [],
  createdAt: '2024-01-01T00:00:00.000Z',
  updatedAt: '2024-01-01T00:00:00.000Z',
  createdBy: 'user-123',
  updatedBy: 'user-123',
  entityType: 'ENTERPRISE'
};

const mockContext: MappingContext = {
  userId: 'user-123',
  timestamp: '2024-01-01T00:00:00.000Z'
};

// ============================================================================
// TESTS
// ============================================================================

describe('Enterprise DynamoDB Mapper', () => {
  
  // ==========================================================================
  // MAPPING FUNCTIONS
  // ==========================================================================
  
  describe('mapEnterpriseToItem', () => {
    it('should map Enterprise to DynamoDB item correctly', () => {
      const result = mapEnterpriseToItem(mockEnterprise, 'user-123');
      
      expect(result.PK).toBe('USER#user-123');
      expect(result.SK).toBe('ENTERPRISE');
      expect(result.GSI1PK).toBe('ENTERPRISE');
      expect(result.GSI1SK).toBe('USER#user-123');
      expect(result.id).toBe(mockEnterprise.id);
      expect(result.name).toBe(mockEnterprise.name);
      expect(result.entityType).toBe('ENTERPRISE');
    });

    it('should use default currency when not provided', () => {
      const enterpriseWithoutCurrency = { ...mockEnterprise, revenueCurrency: undefined };
      const result = mapEnterpriseToItem(enterpriseWithoutCurrency, 'user-123');
      
      expect(result.revenueCurrency).toBe('EUR');
    });

    it('should use userId as createdBy when not provided', () => {
      const enterpriseWithoutCreatedBy = { ...mockEnterprise, createdBy: undefined };
      const result = mapEnterpriseToItem(enterpriseWithoutCreatedBy, 'user-456');
      
      expect(result.createdBy).toBe('user-456');
    });
  });

  describe('mapItemToEnterprise', () => {
    it('should map DynamoDB item to Enterprise correctly', () => {
      const result = mapItemToEnterprise(mockDynamoDBItem);
      
      expect(result.id).toBe(mockDynamoDBItem.id);
      expect(result.name).toBe(mockDynamoDBItem.name);
      expect(result.sector).toBe(mockDynamoDBItem.sector);
      expect(result.size).toBe(mockDynamoDBItem.size);
      expect(result.revenue).toBe(mockDynamoDBItem.revenue);
      expect(result.revenueCurrency).toBe(mockDynamoDBItem.revenueCurrency);
      expect(result.employeeCount).toBe(mockDynamoDBItem.employeeCount);
    });

    it('should preserve all metadata fields', () => {
      const result = mapItemToEnterprise(mockDynamoDBItem);
      
      expect(result.isAIGenerated).toBe(mockDynamoDBItem.isAIGenerated);
      expect(result.aiGeneratedFields).toEqual(mockDynamoDBItem.aiGeneratedFields);
      expect(result.createdAt).toBe(mockDynamoDBItem.createdAt);
      expect(result.updatedAt).toBe(mockDynamoDBItem.updatedAt);
      expect(result.createdBy).toBe(mockDynamoDBItem.createdBy);
      expect(result.updatedBy).toBe(mockDynamoDBItem.updatedBy);
    });
  });

  describe('createEnterpriseFromRequest', () => {
    const createRequest: CreateEnterpriseRequest = {
      name: 'New Enterprise',
      sector: 'Finance',
      size: '11-250',
      revenue: 1000000,
      revenueCurrency: 'USD',
      employeeCount: 100
    };

    it('should create Enterprise from request with all fields', () => {
      const result = createEnterpriseFromRequest(createRequest, mockContext);
      
      expect(result.id).toBeDefined();
      expect(result.name).toBe(createRequest.name);
      expect(result.sector).toBe(createRequest.sector);
      expect(result.size).toBe(createRequest.size);
      expect(result.revenue).toBe(createRequest.revenue);
      expect(result.revenueCurrency).toBe(createRequest.revenueCurrency);
      expect(result.employeeCount).toBe(createRequest.employeeCount);
    });

    it('should set default values correctly', () => {
      const result = createEnterpriseFromRequest(createRequest, mockContext);
      
      expect(result.isAIGenerated).toBe(false);
      expect(result.aiGeneratedFields).toEqual([]);
      expect(result.createdAt).toBe(mockContext.timestamp);
      expect(result.updatedAt).toBe(mockContext.timestamp);
      expect(result.createdBy).toBe(mockContext.userId);
      expect(result.updatedBy).toBe(mockContext.userId);
    });

    it('should use default currency when not provided', () => {
      const requestWithoutCurrency = { ...createRequest, revenueCurrency: undefined };
      const result = createEnterpriseFromRequest(requestWithoutCurrency, mockContext);
      
      expect(result.revenueCurrency).toBe('EUR');
    });

    it('should generate timestamp when not provided in context', () => {
      const contextWithoutTimestamp = { userId: 'user-123' };
      const result = createEnterpriseFromRequest(createRequest, contextWithoutTimestamp);
      
      expect(result.createdAt).toBeDefined();
      expect(result.updatedAt).toBeDefined();
      expect(result.createdAt).toBe(result.updatedAt);
    });
  });

  describe('updateEnterpriseFromRequest', () => {
    const updateRequest: UpdateEnterpriseRequest = {
      name: 'Updated Enterprise',
      sector: 'Healthcare'
    };

    it('should update only specified fields', () => {
      const result = updateEnterpriseFromRequest(mockEnterprise, updateRequest, mockContext);
      
      expect(result.name).toBe(updateRequest.name);
      expect(result.sector).toBe(updateRequest.sector);
      expect(result.size).toBe(mockEnterprise.size); // Unchanged
      expect(result.revenue).toBe(mockEnterprise.revenue); // Unchanged
    });

    it('should update metadata fields', () => {
      const result = updateEnterpriseFromRequest(mockEnterprise, updateRequest, mockContext);
      
      expect(result.updatedAt).toBe(mockContext.timestamp);
      expect(result.updatedBy).toBe(mockContext.userId);
      expect(result.createdAt).toBe(mockEnterprise.createdAt); // Unchanged
      expect(result.createdBy).toBe(mockEnterprise.createdBy); // Unchanged
    });

    it('should handle updating all fields', () => {
      const fullUpdateRequest: UpdateEnterpriseRequest = {
        name: 'Updated Name',
        sector: 'Updated Sector',
        size: '5000+',
        revenue: 10000000,
        revenueCurrency: 'GBP',
        employeeCount: 1000,
        headquarters: 'London, UK',
        website: 'https://updated.com',
        description: 'Updated description',
        strategy: 'Updated strategy'
      };

      const result = updateEnterpriseFromRequest(mockEnterprise, fullUpdateRequest, mockContext);
      
      expect(result.name).toBe(fullUpdateRequest.name);
      expect(result.sector).toBe(fullUpdateRequest.sector);
      expect(result.size).toBe(fullUpdateRequest.size);
      expect(result.revenue).toBe(fullUpdateRequest.revenue);
      expect(result.revenueCurrency).toBe(fullUpdateRequest.revenueCurrency);
      expect(result.employeeCount).toBe(fullUpdateRequest.employeeCount);
      expect(result.headquarters).toBe(fullUpdateRequest.headquarters);
      expect(result.website).toBe(fullUpdateRequest.website);
      expect(result.description).toBe(fullUpdateRequest.description);
      expect(result.strategy).toBe(fullUpdateRequest.strategy);
    });

    it('should not modify original enterprise', () => {
      const original = { ...mockEnterprise };
      updateEnterpriseFromRequest(mockEnterprise, updateRequest, mockContext);
      
      expect(mockEnterprise).toEqual(original);
    });
  });

  // ==========================================================================
  // KEY GENERATION UTILITIES
  // ==========================================================================

  describe('generatePartitionKey', () => {
    it('should generate correct partition key', () => {
      const result = generatePartitionKey('user-123');
      expect(result).toBe('USER#user-123');
    });
  });

  describe('generateSortKey', () => {
    it('should generate correct sort key', () => {
      const result = generateSortKey();
      expect(result).toBe('ENTERPRISE');
    });
  });

  describe('generateQueryKeys', () => {
    it('should generate both keys correctly', () => {
      const result = generateQueryKeys('user-123');
      
      expect(result.PK).toBe('USER#user-123');
      expect(result.SK).toBe('ENTERPRISE');
    });
  });

  // ==========================================================================
  // VALIDATION UTILITIES
  // ==========================================================================

  describe('validateEnterpriseData', () => {
    it('should return no errors for valid data', () => {
      const errors = validateEnterpriseData(mockEnterprise);
      expect(errors).toEqual([]);
    });

    it('should detect missing name', () => {
      const invalidData = { ...mockEnterprise, name: '' };
      const errors = validateEnterpriseData(invalidData);
      
      expect(errors).toContain('Le nom de l\'entreprise est obligatoire');
    });

    it('should detect name too long', () => {
      const invalidData = { ...mockEnterprise, name: 'a'.repeat(201) };
      const errors = validateEnterpriseData(invalidData);
      
      expect(errors.length).toBeGreaterThan(0);
      expect(errors[0]).toContain('ne peut pas dépasser');
    });

    it('should detect sector too long', () => {
      const invalidData = { ...mockEnterprise, sector: 'a'.repeat(101) };
      const errors = validateEnterpriseData(invalidData);
      
      expect(errors.length).toBeGreaterThan(0);
      expect(errors[0]).toContain('secteur');
    });

    it('should detect description too long', () => {
      const invalidData = { ...mockEnterprise, description: 'a'.repeat(2001) };
      const errors = validateEnterpriseData(invalidData);
      
      expect(errors.length).toBeGreaterThan(0);
      expect(errors[0]).toContain('description');
    });

    it('should detect strategy too long', () => {
      const invalidData = { ...mockEnterprise, strategy: 'a'.repeat(2001) };
      const errors = validateEnterpriseData(invalidData);
      
      expect(errors.length).toBeGreaterThan(0);
      expect(errors[0]).toContain('stratégie');
    });

    it('should detect headquarters too long', () => {
      const invalidData = { ...mockEnterprise, headquarters: 'a'.repeat(501) };
      const errors = validateEnterpriseData(invalidData);
      
      expect(errors.length).toBeGreaterThan(0);
      expect(errors[0]).toContain('siège social');
    });

    it('should detect negative revenue', () => {
      const invalidData = { ...mockEnterprise, revenue: -1000 };
      const errors = validateEnterpriseData(invalidData);
      
      expect(errors).toContain('Le chiffre d\'affaires ne peut pas être négatif');
    });

    it('should detect revenue too high', () => {
      const invalidData = { ...mockEnterprise, revenue: 1000000000001 };
      const errors = validateEnterpriseData(invalidData);
      
      expect(errors.length).toBeGreaterThan(0);
      expect(errors[0]).toContain('chiffre d\'affaires');
    });

    it('should detect employee count too low', () => {
      const invalidData = { ...mockEnterprise, employeeCount: 0 };
      const errors = validateEnterpriseData(invalidData);
      
      expect(errors).toContain('Le nombre d\'employés doit être au moins 1');
    });

    it('should detect employee count too high', () => {
      const invalidData = { ...mockEnterprise, employeeCount: 10000001 };
      const errors = validateEnterpriseData(invalidData);
      
      expect(errors.length).toBeGreaterThan(0);
      expect(errors[0]).toContain('nombre d\'employés');
    });

    it('should detect invalid website URL', () => {
      const invalidData = { ...mockEnterprise, website: 'not-a-url' };
      const errors = validateEnterpriseData(invalidData);
      
      expect(errors).toContain('L\'URL du site web n\'est pas valide');
    });

    it('should detect website without http/https', () => {
      const invalidData = { ...mockEnterprise, website: 'ftp://test.com' };
      const errors = validateEnterpriseData(invalidData);
      
      expect(errors).toContain('L\'URL du site web doit commencer par http:// ou https://');
    });

    it('should return multiple errors for multiple issues', () => {
      const invalidData = {
        ...mockEnterprise,
        name: '',
        revenue: -1000,
        employeeCount: 0
      };
      const errors = validateEnterpriseData(invalidData);
      
      expect(errors.length).toBe(3);
    });
  });

  describe('sanitizeEnterpriseData', () => {
    it('should trim string fields', () => {
      const dirtyData: Enterprise = {
        ...mockEnterprise,
        name: '  Test Enterprise  ',
        sector: '  Technology  ',
        description: '  Description  '
      };

      const result = sanitizeEnterpriseData(dirtyData);
      
      expect(result.name).toBe('Test Enterprise');
      expect(result.sector).toBe('Technology');
      expect(result.description).toBe('Description');
    });

    it('should handle undefined optional fields', () => {
      const dataWithUndefined: Enterprise = {
        ...mockEnterprise,
        sector: undefined,
        description: undefined,
        strategy: undefined
      };

      const result = sanitizeEnterpriseData(dataWithUndefined);
      
      expect(result.sector).toBeUndefined();
      expect(result.description).toBeUndefined();
      expect(result.strategy).toBeUndefined();
    });
  });

  // ==========================================================================
  // UTILITY FUNCTIONS
  // ==========================================================================

  describe('extractUserIdFromPK', () => {
    it('should extract user ID from partition key', () => {
      const result = extractUserIdFromPK('USER#user-123');
      expect(result).toBe('user-123');
    });

    it('should handle complex user IDs', () => {
      const result = extractUserIdFromPK('USER#user-abc-123-xyz');
      expect(result).toBe('user-abc-123-xyz');
    });
  });

  describe('isEnterpriseItem', () => {
    it('should return true for valid Enterprise item', () => {
      const result = isEnterpriseItem(mockDynamoDBItem);
      expect(result).toBe(true);
    });

    it('should return false for null', () => {
      const result = isEnterpriseItem(null);
      expect(result).toBe(false);
    });

    it('should return false for undefined', () => {
      const result = isEnterpriseItem(undefined);
      expect(result).toBe(false);
    });

    it('should return false for wrong entity type', () => {
      const invalidItem = { ...mockDynamoDBItem, entityType: 'OTHER' };
      const result = isEnterpriseItem(invalidItem);
      expect(result).toBe(false);
    });

    it('should return false for wrong sort key', () => {
      const invalidItem = { ...mockDynamoDBItem, SK: 'OTHER' };
      const result = isEnterpriseItem(invalidItem);
      expect(result).toBe(false);
    });

    it('should return false for missing name', () => {
      const invalidItem = { ...mockDynamoDBItem, name: undefined };
      const result = isEnterpriseItem(invalidItem);
      expect(result).toBe(false);
    });

    it('should return false for non-string name', () => {
      const invalidItem = { ...mockDynamoDBItem, name: 123 };
      const result = isEnterpriseItem(invalidItem);
      expect(result).toBe(false);
    });
  });
});
