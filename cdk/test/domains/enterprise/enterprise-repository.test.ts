// ============================================================================
// ENTERPRISE REPOSITORY UNIT TESTS
// ============================================================================

import { beforeEach, describe, expect, it, test, vi } from 'vitest';
import {
  Enterprise, 
  CreateEnterpriseRequest, 
  UpdateEnterpriseRequest,
  EnterpriseSize 
} from '../../../src/shared/types';
import { 
  EnterpriseRepository,
  EnterpriseNotFoundError,
  EnterpriseAlreadyExistsError,
  EnterpriseValidationError
} from '../../../src/domains/enterprise/infrastructure';

// Mock du DynamoDB client
const mockSend = vi.fn();

vi.mock('@aws-sdk/client-dynamodb', () => ({
  DynamoDBClient: vi.fn(() => ({}))
}));

vi.mock('@aws-sdk/lib-dynamodb', () => {
  return {
    DynamoDBDocumentClient: {
      from: vi.fn(() => ({
        send: vi.fn()
      }))
    },
    GetCommand: vi.fn((params) => ({ name: 'GetCommand', params })),
    PutCommand: vi.fn((params) => ({ name: 'PutCommand', params })),
    UpdateCommand: vi.fn((params) => ({ name: 'UpdateCommand', params })),
    DeleteCommand: vi.fn((params) => ({ name: 'DeleteCommand', params })),
    ScanCommand: vi.fn((params) => ({ name: 'ScanCommand', params })),
    QueryCommand: vi.fn((params) => ({ name: 'QueryCommand', params }))
  };
});

describe('EnterpriseRepository Unit Tests', () => {
  let repository: EnterpriseRepository;
  const testTableName = 'TestEnterpriseTable';
  const testUserId = 'test-user-123';

  beforeEach(() => {
    // Reset mocks
    vi.clearAllMocks();
    mockSend.mockReset();
    
    // Replace the send method with our mock (we need to import dynamoDbClient)
    const { dynamoDbClient } = require('../../../src/shared/infrastructure/dynamodb-client');
    (dynamoDbClient as any).send = mockSend;
    
    repository = new EnterpriseRepository(testTableName);
  });

  // ============================================================================
  // TESTS GET ENTERPRISE
  // ============================================================================

  describe('getEnterprise', () => {
    it('should return enterprise when it exists', async () => {
      const mockEnterpriseItem = {
        PK: 'USER#test-user-123',
        SK: 'ENTERPRISE',
        id: 'enterprise-123',
        name: 'Test Enterprise',
        sector: 'Technology',
        size: 'PME',
        revenue: 1000000,
        revenueCurrency: 'EUR',
        employeeCount: 25,
        headquarters: 'Paris, France',
        website: 'https://test-enterprise.com',
        description: 'A test enterprise',
        isAIGenerated: false,
        aiGeneratedFields: [],
        createdAt: '2024-01-01T00:00:00.000Z',
        updatedAt: '2024-01-01T00:00:00.000Z',
        createdBy: testUserId,
        entityType: 'ENTERPRISE'
      };

      mockSend.mockResolvedValue({
        Item: mockEnterpriseItem
      });

      const result = await repository.getEnterprise(testUserId);

      expect(result).toBeDefined();
      expect(result!.id).toBe('enterprise-123');
      expect(result!.name).toBe('Test Enterprise');
      expect(result!.sector).toBe('Technology');
      expect(mockSend).toHaveBeenCalledTimes(1);
    });

    it('should return null when enterprise does not exist', async () => {
      mockSend.mockResolvedValue({
        Item: undefined
      });

      const result = await repository.getEnterprise(testUserId);

      expect(result).toBeNull();
      expect(mockSend).toHaveBeenCalledTimes(1);
    });

    it('should handle DynamoDB errors gracefully', async () => {
      const error = new Error('DynamoDB error');
      mockSend.mockRejectedValue(error);

      await expect(repository.getEnterprise(testUserId)).rejects.toThrow('DynamoDB error');
      expect(mockSend).toHaveBeenCalledTimes(1);
    });
  });

  // ============================================================================
  // TESTS CREATE ENTERPRISE
  // ============================================================================

  describe('createEnterprise', () => {
    const validCreateRequest: CreateEnterpriseRequest = {
      name: 'New Test Enterprise',
      sector: 'Technology',
      size: 'PME' as EnterpriseSize,
      revenue: 2000000,
      revenueCurrency: 'EUR',
      employeeCount: 50,
      headquarters: 'Lyon, France',
      website: 'https://new-test-enterprise.com',
      description: 'A new test enterprise'
    };

    it('should create enterprise successfully when none exists', async () => {
      // Mock: aucune entreprise existante
      mockSend.mockResolvedValueOnce({
        Item: undefined
      });

      // Mock: création réussie
      mockSend.mockResolvedValueOnce({});

      const result = await repository.createEnterprise(validCreateRequest, testUserId);

      expect(result).toBeDefined();
      expect(result.name).toBe(validCreateRequest.name);
      expect(result.sector).toBe(validCreateRequest.sector);
      expect(result.size).toBe(validCreateRequest.size);
      expect(result.revenue).toBe(validCreateRequest.revenue);
      expect(result.createdBy).toBe(testUserId);
      expect(result.id).toBeDefined();
      expect(result.createdAt).toBeDefined();
      expect(result.updatedAt).toBeDefined();
      expect(mockSend).toHaveBeenCalledTimes(2); // get + put
    });

    it('should throw error when enterprise already exists', async () => {
      // Mock: entreprise existante
      mockSend.mockResolvedValueOnce({
        Item: {
          id: 'existing-enterprise',
          name: 'Existing Enterprise',
          createdAt: '2024-01-01T00:00:00.000Z',
          updatedAt: '2024-01-01T00:00:00.000Z',
          createdBy: testUserId
        }
      });

      await expect(
        repository.createEnterprise(validCreateRequest, testUserId)
      ).rejects.toThrow(EnterpriseAlreadyExistsError);

      expect(mockSend).toHaveBeenCalledTimes(1); // seulement get
    });

    it('should validate required fields', async () => {
      const invalidRequest: CreateEnterpriseRequest = {
        name: '' // Nom vide
      };

      // Mock: aucune entreprise existante
      mockSend.mockResolvedValueOnce({
        Item: undefined
      });

      await expect(
        repository.createEnterprise(invalidRequest, testUserId)
      ).rejects.toThrow(EnterpriseValidationError);

      expect(mockSend).toHaveBeenCalledTimes(1); // seulement get
    });

    it('should validate website URL format', async () => {
      const invalidRequest: CreateEnterpriseRequest = {
        name: 'Valid Name',
        website: 'invalid-url'
      };

      // Mock: aucune entreprise existante
      mockSend.mockResolvedValueOnce({
        Item: undefined
      });

      await expect(
        repository.createEnterprise(invalidRequest, testUserId)
      ).rejects.toThrow(EnterpriseValidationError);

      expect(mockSend).toHaveBeenCalledTimes(1);
    });

    it('should validate revenue is not negative', async () => {
      const invalidRequest: CreateEnterpriseRequest = {
        name: 'Valid Name',
        revenue: -1000
      };

      // Mock: aucune entreprise existante
      mockSend.mockResolvedValueOnce({
        Item: undefined
      });

      await expect(
        repository.createEnterprise(invalidRequest, testUserId)
      ).rejects.toThrow(EnterpriseValidationError);

      expect(mockSend).toHaveBeenCalledTimes(1);
    });

    it('should validate employee count is positive', async () => {
      const invalidRequest: CreateEnterpriseRequest = {
        name: 'Valid Name',
        employeeCount: 0
      };

      // Mock: aucune entreprise existante
      mockSend.mockResolvedValueOnce({
        Item: undefined
      });

      await expect(
        repository.createEnterprise(invalidRequest, testUserId)
      ).rejects.toThrow(EnterpriseValidationError);

      expect(mockSend).toHaveBeenCalledTimes(1);
    });
  });

  // ============================================================================
  // TESTS UPDATE ENTERPRISE
  // ============================================================================

  describe('updateEnterprise', () => {
    const existingEnterprise: Enterprise = {
      id: 'enterprise-123',
      name: 'Existing Enterprise',
      sector: 'Technology',
      size: 'PME' as EnterpriseSize,
      revenue: 1000000,
      revenueCurrency: 'EUR',
      employeeCount: 25,
      headquarters: 'Paris, France',
      website: 'https://existing-enterprise.com',
      description: 'An existing enterprise',
      isAIGenerated: false,
      aiGeneratedFields: [],
      createdAt: '2024-01-01T00:00:00.000Z',
      updatedAt: '2024-01-01T00:00:00.000Z',
      createdBy: testUserId
    };

    it('should update enterprise successfully', async () => {
      const updateRequest: UpdateEnterpriseRequest = {
        name: 'Updated Enterprise Name',
        sector: 'Finance',
        employeeCount: 30
      };

      // Mock: entreprise existante
      mockSend.mockResolvedValueOnce({
        Item: {
          PK: 'USER#test-user-123',
          SK: 'ENTERPRISE',
          ...existingEnterprise,
          entityType: 'ENTERPRISE'
        }
      });

      // Mock: mise à jour réussie
      mockSend.mockResolvedValueOnce({});

      const result = await repository.updateEnterprise(updateRequest, testUserId);

      expect(result).toBeDefined();
      expect(result.name).toBe(updateRequest.name);
      expect(result.sector).toBe(updateRequest.sector);
      expect(result.employeeCount).toBe(updateRequest.employeeCount);
      // Les champs non mis à jour doivent rester inchangés
      expect(result.size).toBe(existingEnterprise.size);
      expect(result.revenue).toBe(existingEnterprise.revenue);
      expect(result.website).toBe(existingEnterprise.website);
      expect(result.updatedBy).toBe(testUserId);
      expect(mockSend).toHaveBeenCalledTimes(2); // get + put
    });

    it('should throw error when enterprise does not exist', async () => {
      const updateRequest: UpdateEnterpriseRequest = {
        name: 'Updated Name'
      };

      // Mock: aucune entreprise existante
      mockSend.mockResolvedValueOnce({
        Item: undefined
      });

      await expect(
        repository.updateEnterprise(updateRequest, testUserId)
      ).rejects.toThrow(EnterpriseNotFoundError);

      expect(mockSend).toHaveBeenCalledTimes(1); // seulement get
    });

    it('should validate updated data', async () => {
      const invalidUpdateRequest: UpdateEnterpriseRequest = {
        name: '', // Nom vide
        website: 'invalid-url'
      };

      // Mock: entreprise existante
      mockSend.mockResolvedValueOnce({
        Item: {
          PK: 'USER#test-user-123',
          SK: 'ENTERPRISE',
          ...existingEnterprise,
          entityType: 'ENTERPRISE'
        }
      });

      await expect(
        repository.updateEnterprise(invalidUpdateRequest, testUserId)
      ).rejects.toThrow(EnterpriseValidationError);

      expect(mockSend).toHaveBeenCalledTimes(1); // seulement get
    });

    it('should handle partial updates correctly', async () => {
      const partialUpdate: UpdateEnterpriseRequest = {
        website: 'https://updated-website.com'
      };

      // Mock: entreprise existante
      mockSend.mockResolvedValueOnce({
        Item: {
          PK: 'USER#test-user-123',
          SK: 'ENTERPRISE',
          ...existingEnterprise,
          entityType: 'ENTERPRISE'
        }
      });

      // Mock: mise à jour réussie
      mockSend.mockResolvedValueOnce({});

      const result = await repository.updateEnterprise(partialUpdate, testUserId);

      expect(result.website).toBe(partialUpdate.website);
      // Tous les autres champs doivent rester inchangés
      expect(result.name).toBe(existingEnterprise.name);
      expect(result.sector).toBe(existingEnterprise.sector);
      expect(result.size).toBe(existingEnterprise.size);
      expect(result.revenue).toBe(existingEnterprise.revenue);
      expect(mockSend).toHaveBeenCalledTimes(2);
    });
  });

  // ============================================================================
  // TESTS RESET ENTERPRISE
  // ============================================================================

  describe('resetEnterprise', () => {
    it('should reset existing enterprise successfully', async () => {
      // Mock: entreprise existante
      mockSend.mockResolvedValueOnce({
        Item: {
          id: 'enterprise-123',
          name: 'Enterprise to Reset',
          createdAt: '2024-01-01T00:00:00.000Z',
          updatedAt: '2024-01-01T00:00:00.000Z',
          createdBy: testUserId
        }
      });

      // Mock: suppression réussie
      mockSend.mockResolvedValueOnce({});

      await repository.resetEnterprise(testUserId);

      expect(mockSend).toHaveBeenCalledTimes(2); // get + delete
    });

    it('should throw error when enterprise does not exist', async () => {
      // Mock: aucune entreprise existante
      mockSend.mockResolvedValueOnce({
        Item: undefined
      });

      await expect(
        repository.resetEnterprise(testUserId)
      ).rejects.toThrow(EnterpriseNotFoundError);

      expect(mockSend).toHaveBeenCalledTimes(1); // seulement get
    });
  });

  // ============================================================================
  // TESTS CHECK ENTERPRISE EXISTS
  // ============================================================================

  describe('checkEnterpriseExists', () => {
    it('should return true when enterprise exists', async () => {
      // Mock: entreprise existante
      mockSend.mockResolvedValueOnce({
        Item: {
          id: 'enterprise-123',
          name: 'Existing Enterprise'
        }
      });

      const result = await repository.checkEnterpriseExists(testUserId);

      expect(result).toBe(true);
      expect(mockSend).toHaveBeenCalledTimes(1);
    });

    it('should return false when enterprise does not exist', async () => {
      // Mock: aucune entreprise existante
      mockSend.mockResolvedValueOnce({
        Item: undefined
      });

      const result = await repository.checkEnterpriseExists(testUserId);

      expect(result).toBe(false);
      expect(mockSend).toHaveBeenCalledTimes(1);
    });

    it('should return false on error', async () => {
      // Mock: erreur DynamoDB
      mockSend.mockRejectedValueOnce(new Error('DynamoDB error'));

      const result = await repository.checkEnterpriseExists(testUserId);

      expect(result).toBe(false);
      expect(mockSend).toHaveBeenCalledTimes(1);
    });
  });

  // ============================================================================
  // TESTS ADMINISTRATIVE QUERIES
  // ============================================================================

  describe('getAllEnterprises', () => {
    it('should return all enterprises', async () => {
      const mockEnterprises = [
        {
          PK: 'USER#user1',
          SK: 'ENTERPRISE',
          id: 'enterprise-1',
          name: 'Enterprise 1',
          createdAt: '2024-01-01T00:00:00.000Z',
          updatedAt: '2024-01-01T00:00:00.000Z',
          createdBy: 'user1',
          entityType: 'ENTERPRISE'
        },
        {
          PK: 'USER#user2',
          SK: 'ENTERPRISE',
          id: 'enterprise-2',
          name: 'Enterprise 2',
          createdAt: '2024-01-02T00:00:00.000Z',
          updatedAt: '2024-01-02T00:00:00.000Z',
          createdBy: 'user2',
          entityType: 'ENTERPRISE'
        }
      ];

      mockSend.mockResolvedValueOnce({
        Items: mockEnterprises
      });

      const result = await repository.getAllEnterprises(10);

      expect(result).toBeDefined();
      expect(Array.isArray(result)).toBe(true);
      expect(result.length).toBe(2);
      expect(result[0].name).toBe('Enterprise 1');
      expect(result[1].name).toBe('Enterprise 2');
      expect(mockSend).toHaveBeenCalledTimes(1);
    });

    it('should return empty array when no enterprises exist', async () => {
      mockSend.mockResolvedValueOnce({
        Items: []
      });

      const result = await repository.getAllEnterprises(10);

      expect(result).toBeDefined();
      expect(Array.isArray(result)).toBe(true);
      expect(result.length).toBe(0);
      expect(mockSend).toHaveBeenCalledTimes(1);
    });
  });

  describe('getTableStats', () => {
    it('should return table statistics', async () => {
      // Mock: 3 entreprises
      mockSend.mockResolvedValueOnce({
        Items: [
          { id: 'enterprise-1', name: 'Enterprise 1' },
          { id: 'enterprise-2', name: 'Enterprise 2' },
          { id: 'enterprise-3', name: 'Enterprise 3' }
        ]
      });

      const result = await repository.getTableStats();

      expect(result).toBeDefined();
      expect(result.totalEnterprises).toBe(3);
      expect(mockSend).toHaveBeenCalledTimes(1);
    });

    it('should return zero count on error', async () => {
      mockSend.mockRejectedValueOnce(new Error('DynamoDB error'));

      const result = await repository.getTableStats();

      expect(result).toBeDefined();
      expect(result.totalEnterprises).toBe(0);
      expect(mockSend).toHaveBeenCalledTimes(1);
    });
  });
});