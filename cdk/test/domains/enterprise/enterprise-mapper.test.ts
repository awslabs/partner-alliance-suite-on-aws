// ============================================================================
// ENTERPRISE MAPPER UNIT TESTS
// ============================================================================

import { describe, expect, it, test } from 'vitest';
import {
  Enterprise, 
  CreateEnterpriseRequest, 
  UpdateEnterpriseRequest,
  EnterpriseSize 
} from '../../../src/shared/types';
import { 
  EnterpriseDynamoDBItem,
  ENTERPRISE_DYNAMODB_CONSTANTS
} from '../../../src/domains/enterprise/types/enterprise.types';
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
} from '../../../src/domains/enterprise/infrastructure/enterprise-dynamodb.mapper';

describe('Enterprise Mapper Unit Tests', () => {
  const testUserId = 'test-user-123';
  const testTimestamp = '2024-01-01T00:00:00.000Z';

  // ============================================================================
  // TESTS MAPPING ENTERPRISE TO ITEM
  // ============================================================================

  describe('mapEnterpriseToItem', () => {
    it('should map complete enterprise to DynamoDB item', () => {
      const enterprise: Enterprise = {
        id: 'enterprise-123',
        name: 'Test Enterprise',
        sector: 'Technology',
        size: 'PME' as EnterpriseSize,
        revenue: 1000000,
        revenueCurrency: 'EUR',
        employeeCount: 25,
        headquarters: 'Paris, France',
        website: 'https://test-enterprise.com',
        description: 'A test enterprise',
        isAIGenerated: false,
        aiGeneratedFields: ['sector', 'description'],
        createdAt: testTimestamp,
        updatedAt: testTimestamp,
        createdBy: testUserId,
        updatedBy: testUserId
      };

      const result = mapEnterpriseToItem(enterprise, testUserId);

      expect(result.PK).toBe(`USER#${testUserId}`);
      expect(result.SK).toBe('ENTERPRISE');
      expect(result.GSI1PK).toBe('ENTERPRISE');
      expect(result.GSI1SK).toBe(`USER#${testUserId}`);
      expect(result.id).toBe(enterprise.id);
      expect(result.name).toBe(enterprise.name);
      expect(result.sector).toBe(enterprise.sector);
      expect(result.size).toBe(enterprise.size);
      expect(result.revenue).toBe(enterprise.revenue);
      expect(result.revenueCurrency).toBe(enterprise.revenueCurrency);
      expect(result.employeeCount).toBe(enterprise.employeeCount);
      expect(result.headquarters).toBe(enterprise.headquarters);
      expect(result.website).toBe(enterprise.website);
      expect(result.description).toBe(enterprise.description);
      expect(result.isAIGenerated).toBe(enterprise.isAIGenerated);
      expect(result.aiGeneratedFields).toEqual(enterprise.aiGeneratedFields);
      expect(result.createdAt).toBe(enterprise.createdAt);
      expect(result.updatedAt).toBe(enterprise.updatedAt);
      expect(result.createdBy).toBe(enterprise.createdBy);
      expect(result.updatedBy).toBe(enterprise.updatedBy);
      expect(result.entityType).toBe('ENTERPRISE');
    });

    it('should map minimal enterprise to DynamoDB item', () => {
      const enterprise: Enterprise = {
        id: 'enterprise-minimal',
        name: 'Minimal Enterprise',
        createdAt: testTimestamp,
        updatedAt: testTimestamp,
        createdBy: testUserId
      };

      const result = mapEnterpriseToItem(enterprise, testUserId);

      expect(result.PK).toBe(`USER#${testUserId}`);
      expect(result.SK).toBe('ENTERPRISE');
      expect(result.id).toBe(enterprise.id);
      expect(result.name).toBe(enterprise.name);
      expect(result.sector).toBeUndefined();
      expect(result.size).toBeUndefined();
      expect(result.revenue).toBeUndefined();
      expect(result.revenueCurrency).toBe('EUR'); // Devise par défaut
      expect(result.entityType).toBe('ENTERPRISE');
    });
  });

  // ============================================================================
  // TESTS MAPPING ITEM TO ENTERPRISE
  // ============================================================================

  describe('mapItemToEnterprise', () => {
    it('should map complete DynamoDB item to enterprise', () => {
      const item: EnterpriseDynamoDBItem = {
        PK: `USER#${testUserId}`,
        SK: 'ENTERPRISE',
        GSI1PK: 'ENTERPRISE',
        GSI1SK: `USER#${testUserId}`,
        id: 'enterprise-123',
        name: 'Test Enterprise',
        sector: 'Technology',
        size: 'PME' as EnterpriseSize,
        revenue: 1000000,
        revenueCurrency: 'EUR',
        employeeCount: 25,
        headquarters: 'Paris, France',
        website: 'https://test-enterprise.com',
        description: 'A test enterprise',
        isAIGenerated: true,
        aiGeneratedFields: ['sector', 'description'],
        createdAt: testTimestamp,
        updatedAt: testTimestamp,
        createdBy: testUserId,
        updatedBy: testUserId,
        entityType: 'ENTERPRISE'
      };

      const result = mapItemToEnterprise(item);

      expect(result.id).toBe(item.id);
      expect(result.name).toBe(item.name);
      expect(result.sector).toBe(item.sector);
      expect(result.size).toBe(item.size);
      expect(result.revenue).toBe(item.revenue);
      expect(result.revenueCurrency).toBe(item.revenueCurrency);
      expect(result.employeeCount).toBe(item.employeeCount);
      expect(result.headquarters).toBe(item.headquarters);
      expect(result.website).toBe(item.website);
      expect(result.description).toBe(item.description);
      expect(result.isAIGenerated).toBe(item.isAIGenerated);
      expect(result.aiGeneratedFields).toEqual(item.aiGeneratedFields);
      expect(result.createdAt).toBe(item.createdAt);
      expect(result.updatedAt).toBe(item.updatedAt);
      expect(result.createdBy).toBe(item.createdBy);
      expect(result.updatedBy).toBe(item.updatedBy);
    });

    it('should map minimal DynamoDB item to enterprise', () => {
      const item: EnterpriseDynamoDBItem = {
        PK: `USER#${testUserId}`,
        SK: 'ENTERPRISE',
        id: 'enterprise-minimal',
        name: 'Minimal Enterprise',
        createdAt: testTimestamp,
        updatedAt: testTimestamp,
        createdBy: testUserId,
        entityType: 'ENTERPRISE'
      };

      const result = mapItemToEnterprise(item);

      expect(result.id).toBe(item.id);
      expect(result.name).toBe(item.name);
      expect(result.sector).toBeUndefined();
      expect(result.size).toBeUndefined();
      expect(result.revenue).toBeUndefined();
      expect(result.createdAt).toBe(item.createdAt);
      expect(result.updatedAt).toBe(item.updatedAt);
      expect(result.createdBy).toBe(item.createdBy);
    });
  });

  // ============================================================================
  // TESTS CREATE ENTERPRISE FROM REQUEST
  // ============================================================================

  describe('createEnterpriseFromRequest', () => {
    it('should create enterprise from complete request', () => {
      const request: CreateEnterpriseRequest = {
        name: 'New Enterprise',
        sector: 'Finance',
        size: 'ETI' as EnterpriseSize,
        revenue: 5000000,
        revenueCurrency: 'USD',
        employeeCount: 100,
        headquarters: 'New York, USA',
        website: 'https://new-enterprise.com',
        description: 'A new enterprise'
      };

      const context = { userId: testUserId, timestamp: testTimestamp };
      const result = createEnterpriseFromRequest(request, context);

      expect(result.id).toBeDefined();
      expect(result.name).toBe(request.name);
      expect(result.sector).toBe(request.sector);
      expect(result.size).toBe(request.size);
      expect(result.revenue).toBe(request.revenue);
      expect(result.revenueCurrency).toBe(request.revenueCurrency);
      expect(result.employeeCount).toBe(request.employeeCount);
      expect(result.headquarters).toBe(request.headquarters);
      expect(result.website).toBe(request.website);
      expect(result.description).toBe(request.description);
      expect(result.isAIGenerated).toBe(false);
      expect(result.aiGeneratedFields).toEqual([]);
      expect(result.createdAt).toBe(testTimestamp);
      expect(result.updatedAt).toBe(testTimestamp);
      expect(result.createdBy).toBe(testUserId);
      expect(result.updatedBy).toBe(testUserId);
    });

    it('should create enterprise from minimal request', () => {
      const request: CreateEnterpriseRequest = {
        name: 'Minimal Enterprise'
      };

      const context = { userId: testUserId, timestamp: testTimestamp };
      const result = createEnterpriseFromRequest(request, context);

      expect(result.id).toBeDefined();
      expect(result.name).toBe(request.name);
      expect(result.sector).toBeUndefined();
      expect(result.size).toBeUndefined();
      expect(result.revenue).toBeUndefined();
      expect(result.revenueCurrency).toBe('EUR'); // Devise par défaut
      expect(result.isAIGenerated).toBe(false);
      expect(result.createdAt).toBe(testTimestamp);
      expect(result.createdBy).toBe(testUserId);
    });

    it('should use current timestamp when not provided', () => {
      const request: CreateEnterpriseRequest = {
        name: 'Test Enterprise'
      };

      const context = { userId: testUserId };
      const result = createEnterpriseFromRequest(request, context);

      expect(result.createdAt).toBeDefined();
      expect(result.updatedAt).toBeDefined();
      expect(result.createdAt).toBe(result.updatedAt);
      // Vérifier que c'est un timestamp récent (dans les 5 dernières secondes)
      const now = new Date();
      const createdAt = new Date(result.createdAt);
      const diffMs = now.getTime() - createdAt.getTime();
      expect(diffMs).toBeLessThan(5000);
    });
  });

  // ============================================================================
  // TESTS UPDATE ENTERPRISE FROM REQUEST
  // ============================================================================

  describe('updateEnterpriseFromRequest', () => {
    const existingEnterprise: Enterprise = {
      id: 'enterprise-123',
      name: 'Original Enterprise',
      sector: 'Technology',
      size: 'PME' as EnterpriseSize,
      revenue: 1000000,
      revenueCurrency: 'EUR',
      employeeCount: 25,
      headquarters: 'Paris, France',
      website: 'https://original-enterprise.com',
      description: 'Original description',
      isAIGenerated: false,
      aiGeneratedFields: [],
      createdAt: '2024-01-01T00:00:00.000Z',
      updatedAt: '2024-01-01T00:00:00.000Z',
      createdBy: testUserId,
      updatedBy: testUserId
    };

    it('should update specified fields only', () => {
      const updateRequest: UpdateEnterpriseRequest = {
        name: 'Updated Enterprise',
        sector: 'Finance',
        employeeCount: 30
      };

      const context = { userId: testUserId, timestamp: testTimestamp };
      const result = updateEnterpriseFromRequest(existingEnterprise, updateRequest, context);

      expect(result.name).toBe(updateRequest.name);
      expect(result.sector).toBe(updateRequest.sector);
      expect(result.employeeCount).toBe(updateRequest.employeeCount);
      // Les champs non mis à jour doivent rester inchangés
      expect(result.size).toBe(existingEnterprise.size);
      expect(result.revenue).toBe(existingEnterprise.revenue);
      expect(result.revenueCurrency).toBe(existingEnterprise.revenueCurrency);
      expect(result.headquarters).toBe(existingEnterprise.headquarters);
      expect(result.website).toBe(existingEnterprise.website);
      expect(result.description).toBe(existingEnterprise.description);
      // Métadonnées
      expect(result.id).toBe(existingEnterprise.id);
      expect(result.createdAt).toBe(existingEnterprise.createdAt);
      expect(result.updatedAt).toBe(testTimestamp);
      expect(result.createdBy).toBe(existingEnterprise.createdBy);
      expect(result.updatedBy).toBe(testUserId);
    });

    it('should handle partial updates', () => {
      const updateRequest: UpdateEnterpriseRequest = {
        website: 'https://updated-website.com'
      };

      const context = { userId: testUserId, timestamp: testTimestamp };
      const result = updateEnterpriseFromRequest(existingEnterprise, updateRequest, context);

      expect(result.website).toBe(updateRequest.website);
      // Tous les autres champs doivent rester inchangés
      expect(result.name).toBe(existingEnterprise.name);
      expect(result.sector).toBe(existingEnterprise.sector);
      expect(result.size).toBe(existingEnterprise.size);
      expect(result.revenue).toBe(existingEnterprise.revenue);
      expect(result.updatedAt).toBe(testTimestamp);
      expect(result.updatedBy).toBe(testUserId);
    });

    it('should handle empty update request', () => {
      const updateRequest: UpdateEnterpriseRequest = {};

      const context = { userId: testUserId, timestamp: testTimestamp };
      const result = updateEnterpriseFromRequest(existingEnterprise, updateRequest, context);

      // Tous les champs doivent rester inchangés sauf les métadonnées de mise à jour
      expect(result.name).toBe(existingEnterprise.name);
      expect(result.sector).toBe(existingEnterprise.sector);
      expect(result.size).toBe(existingEnterprise.size);
      expect(result.revenue).toBe(existingEnterprise.revenue);
      expect(result.updatedAt).toBe(testTimestamp);
      expect(result.updatedBy).toBe(testUserId);
    });
  });

  // ============================================================================
  // TESTS KEY GENERATION
  // ============================================================================

  describe('Key Generation', () => {
    it('should generate correct partition key', () => {
      const result = generatePartitionKey(testUserId);
      expect(result).toBe(`USER#${testUserId}`);
    });

    it('should generate correct sort key', () => {
      const result = generateSortKey();
      expect(result).toBe('ENTERPRISE');
    });

    it('should generate correct query keys', () => {
      const result = generateQueryKeys(testUserId);
      expect(result.PK).toBe(`USER#${testUserId}`);
      expect(result.SK).toBe('ENTERPRISE');
    });
  });

  // ============================================================================
  // TESTS VALIDATION
  // ============================================================================

  describe('validateEnterpriseData', () => {
    it('should pass validation for valid enterprise', () => {
      const validEnterprise: Partial<Enterprise> = {
        name: 'Valid Enterprise',
        sector: 'Technology',
        revenue: 1000000,
        employeeCount: 25,
        website: 'https://valid-enterprise.com',
        description: 'A valid enterprise description',
        headquarters: 'Paris, France'
      };

      const errors = validateEnterpriseData(validEnterprise);
      expect(errors).toEqual([]);
    });

    it('should fail validation for missing name', () => {
      const invalidEnterprise: Partial<Enterprise> = {
        sector: 'Technology'
      };

      const errors = validateEnterpriseData(invalidEnterprise);
      expect(errors.length).toBeGreaterThan(0);
      expect(errors[0]).toContain('nom de l\'entreprise est obligatoire');
    });

    it('should fail validation for empty name', () => {
      const invalidEnterprise: Partial<Enterprise> = {
        name: '   ' // Nom avec seulement des espaces
      };

      const errors = validateEnterpriseData(invalidEnterprise);
      expect(errors.length).toBeGreaterThan(0);
      expect(errors[0]).toContain('nom de l\'entreprise est obligatoire');
    });

    it('should fail validation for too long name', () => {
      const invalidEnterprise: Partial<Enterprise> = {
        name: 'A'.repeat(ENTERPRISE_DYNAMODB_CONSTANTS.MAX_NAME_LENGTH + 1)
      };

      const errors = validateEnterpriseData(invalidEnterprise);
      expect(errors.length).toBeGreaterThan(0);
      expect(errors[0]).toContain('ne peut pas dépasser');
    });

    it('should fail validation for invalid website URL', () => {
      const invalidEnterprise: Partial<Enterprise> = {
        name: 'Valid Name',
        website: 'not-a-valid-url'
      };

      const errors = validateEnterpriseData(invalidEnterprise);
      expect(errors.length).toBeGreaterThan(0);
      expect(errors.some(error => error.includes('URL'))).toBe(true);
    });

    it('should fail validation for negative revenue', () => {
      const invalidEnterprise: Partial<Enterprise> = {
        name: 'Valid Name',
        revenue: -1000
      };

      const errors = validateEnterpriseData(invalidEnterprise);
      expect(errors.length).toBeGreaterThan(0);
      expect(errors.some(error => error.includes('négatif'))).toBe(true);
    });

    it('should fail validation for zero employee count', () => {
      const invalidEnterprise: Partial<Enterprise> = {
        name: 'Valid Name',
        employeeCount: 0
      };

      const errors = validateEnterpriseData(invalidEnterprise);
      expect(errors.length).toBeGreaterThan(0);
      expect(errors.some(error => error.includes('au moins 1'))).toBe(true);
    });
  });

  // ============================================================================
  // TESTS SANITIZATION
  // ============================================================================

  describe('sanitizeEnterpriseData', () => {
    it('should trim string fields', () => {
      const enterprise: Enterprise = {
        id: 'test-id',
        name: '  Test Enterprise  ',
        sector: '  Technology  ',
        description: '  A test description  ',
        headquarters: '  Paris, France  ',
        website: '  https://test.com  ',
        createdAt: testTimestamp,
        updatedAt: testTimestamp,
        createdBy: testUserId
      };

      const result = sanitizeEnterpriseData(enterprise);

      expect(result.name).toBe('Test Enterprise');
      expect(result.sector).toBe('Technology');
      expect(result.description).toBe('A test description');
      expect(result.headquarters).toBe('Paris, France');
      expect(result.website).toBe('https://test.com');
    });

    it('should handle undefined fields correctly', () => {
      const enterprise: Enterprise = {
        id: 'test-id',
        name: 'Test Enterprise',
        sector: undefined,
        size: undefined,
        revenue: undefined,
        createdAt: testTimestamp,
        updatedAt: testTimestamp,
        createdBy: testUserId
      };

      const result = sanitizeEnterpriseData(enterprise);

      expect(result.name).toBe('Test Enterprise');
      expect(result.sector).toBeUndefined();
      expect(result.size).toBeUndefined();
      expect(result.revenue).toBeUndefined();
    });
  });

  // ============================================================================
  // TESTS UTILITY FUNCTIONS
  // ============================================================================

  describe('Utility Functions', () => {
    it('should extract user ID from partition key', () => {
      const partitionKey = `USER#${testUserId}`;
      const result = extractUserIdFromPK(partitionKey);
      expect(result).toBe(testUserId);
    });

    it('should identify valid enterprise item', () => {
      const validItem = {
        entityType: 'ENTERPRISE',
        SK: 'ENTERPRISE',
        name: 'Test Enterprise'
      };

      const result = isEnterpriseItem(validItem);
      expect(result).toBe(true);
    });

    it('should reject invalid enterprise item', () => {
      const invalidItem = {
        entityType: 'OTHER',
        SK: 'ENTERPRISE',
        name: 'Test Enterprise'
      };

      const result = isEnterpriseItem(invalidItem);
      expect(result).toBe(false);
    });

    it('should reject item without name', () => {
      const invalidItem = {
        entityType: 'ENTERPRISE',
        SK: 'ENTERPRISE'
      };

      const result = isEnterpriseItem(invalidItem);
      expect(result).toBe(false);
    });
  });
});