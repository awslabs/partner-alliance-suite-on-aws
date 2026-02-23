// ============================================================================
// ENTERPRISE REPOSITORY UNIT TESTS
// ============================================================================

import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { EnterpriseRepository } from '../../../../src/domains/enterprise/infrastructure/enterprise.repository';
import { dynamoDbClient } from '../../../../src/shared/infrastructure/dynamodb-client';
import {
  GetCommand,
  PutCommand,
  DeleteCommand,
  QueryCommand
} from '@aws-sdk/lib-dynamodb';
import {
  EnterpriseNotFoundError,
  EnterpriseAlreadyExistsError,
  EnterpriseValidationError
} from '../../../../src/domains/enterprise/types/enterprise.types';
import type { Enterprise, CreateEnterpriseRequest, UpdateEnterpriseRequest } from '../../../../src/shared/types/index';

// ============================================================================
// MOCKS
// ============================================================================

vi.mock('../../../../src/shared/infrastructure/dynamodb-client', () => ({
  dynamoDbClient: {
    send: vi.fn()
  }
}));

// ============================================================================
// TEST DATA
// ============================================================================

const mockUserId = 'test-user-123';
const mockTableName = 'TestEnterpriseTable';

const mockEnterprise: Enterprise = {
  id: 'enterprise-123',
  userId: mockUserId,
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
  createdAt: '2024-01-01T00:00:00.000Z',
  updatedAt: '2024-01-01T00:00:00.000Z'
};

const mockDynamoDBItem = {
  PK: `USER#${mockUserId}`,
  SK: 'ENTERPRISE',
  GSI1PK: 'ENTERPRISE',
  GSI1SK: `USER#${mockUserId}`,
  id: mockEnterprise.id,
  userId: mockUserId,
  name: mockEnterprise.name,
  sector: mockEnterprise.sector,
  size: mockEnterprise.size,
  revenue: mockEnterprise.revenue,
  revenueCurrency: mockEnterprise.revenueCurrency,
  employeeCount: mockEnterprise.employeeCount,
  headquarters: mockEnterprise.headquarters,
  website: mockEnterprise.website,
  description: mockEnterprise.description,
  strategy: mockEnterprise.strategy,
  createdAt: mockEnterprise.createdAt,
  updatedAt: mockEnterprise.updatedAt
};

// ============================================================================
// TESTS
// ============================================================================

describe('EnterpriseRepository', () => {
  let repository: EnterpriseRepository;
  let mockSend: ReturnType<typeof vi.fn>;

  beforeEach(() => {
    repository = new EnterpriseRepository(mockTableName);
    mockSend = vi.mocked(dynamoDbClient.send);
    mockSend.mockClear();
  });

  afterEach(() => {
    vi.clearAllMocks();
  });

  // ==========================================================================
  // GET ENTERPRISE
  // ==========================================================================

  describe('getEnterprise', () => {
    it('should retrieve enterprise successfully', async () => {
      mockSend.mockResolvedValue({ Item: mockDynamoDBItem });

      const result = await repository.getEnterprise(mockUserId);

      expect(result).toBeDefined();
      expect(result?.id).toBe(mockEnterprise.id);
      expect(result?.name).toBe(mockEnterprise.name);
      expect(mockSend).toHaveBeenCalledWith(expect.any(GetCommand));
    });

    it('should return null when enterprise does not exist', async () => {
      mockSend.mockResolvedValue({ Item: undefined });

      const result = await repository.getEnterprise(mockUserId);

      expect(result).toBeNull();
      expect(mockSend).toHaveBeenCalledWith(expect.any(GetCommand));
    });

    it('should propagate DynamoDB errors', async () => {
      mockSend.mockRejectedValue(new Error('DynamoDB error'));

      await expect(repository.getEnterprise(mockUserId)).rejects.toThrow('DynamoDB error');
    });
  });

  // ==========================================================================
  // CREATE ENTERPRISE
  // ==========================================================================

  describe('createEnterprise', () => {
    const createRequest: CreateEnterpriseRequest = {
      name: 'New Enterprise',
      sector: 'Finance',
      size: '11-250',
      revenue: 1000000,
      revenueCurrency: 'EUR',
      employeeCount: 100
    };

    it('should create enterprise successfully', async () => {
      mockSend
        .mockResolvedValueOnce({ Item: undefined }) // getEnterprise returns null
        .mockResolvedValueOnce({}); // PutCommand succeeds

      const result = await repository.createEnterprise(createRequest, mockUserId);

      expect(result).toBeDefined();
      expect(result.name).toBe(createRequest.name);
      expect(result.createdBy).toBe(mockUserId);
      expect(result.updatedBy).toBe(mockUserId);
      expect(mockSend).toHaveBeenCalledTimes(2);
      expect(mockSend).toHaveBeenCalledWith(expect.any(PutCommand));
    });

    it('should throw error when enterprise already exists', async () => {
      mockSend.mockResolvedValue({ Item: mockDynamoDBItem });

      await expect(
        repository.createEnterprise(createRequest, mockUserId)
      ).rejects.toThrow(EnterpriseAlreadyExistsError);
    });

    it('should validate enterprise data before creation', async () => {
      mockSend.mockResolvedValueOnce({ Item: undefined });

      const invalidRequest = {
        ...createRequest,
        name: '' // Invalid: empty name
      };

      await expect(
        repository.createEnterprise(invalidRequest, mockUserId)
      ).rejects.toThrow(EnterpriseValidationError);
    });

    it('should sanitize data before saving', async () => {
      mockSend
        .mockResolvedValueOnce({ Item: undefined })
        .mockResolvedValueOnce({});

      const requestWithWhitespace = {
        ...createRequest,
        name: '  Test Enterprise  ',
        sector: '  Technology  '
      };

      const result = await repository.createEnterprise(requestWithWhitespace, mockUserId);

      expect(result.name).toBe('Test Enterprise');
      expect(result.sector).toBe('Technology');
    });
  });

  // ==========================================================================
  // UPDATE ENTERPRISE
  // ==========================================================================

  describe('updateEnterprise', () => {
    const updateRequest: UpdateEnterpriseRequest = {
      name: 'Updated Enterprise',
      sector: 'Healthcare'
    };

    it('should update enterprise successfully', async () => {
      mockSend
        .mockResolvedValueOnce({ Item: mockDynamoDBItem }) // getEnterprise
        .mockResolvedValueOnce({}); // PutCommand

      const result = await repository.updateEnterprise(updateRequest, mockUserId);

      expect(result).toBeDefined();
      expect(result.name).toBe(updateRequest.name);
      expect(result.sector).toBe(updateRequest.sector);
      expect(mockSend).toHaveBeenCalledTimes(2);
    });

    it('should throw error when enterprise does not exist', async () => {
      mockSend.mockResolvedValue({ Item: undefined });

      await expect(
        repository.updateEnterprise(updateRequest, mockUserId)
      ).rejects.toThrow(EnterpriseNotFoundError);
    });

    it('should validate updated data', async () => {
      mockSend.mockResolvedValueOnce({ Item: mockDynamoDBItem });

      const invalidUpdate = {
        website: 'not-a-url' // Invalid URL
      };

      await expect(
        repository.updateEnterprise(invalidUpdate, mockUserId)
      ).rejects.toThrow(EnterpriseValidationError);
    });

    it('should preserve unchanged fields', async () => {
      mockSend
        .mockResolvedValueOnce({ Item: mockDynamoDBItem })
        .mockResolvedValueOnce({});

      const partialUpdate = { sector: 'New Sector' };
      const result = await repository.updateEnterprise(partialUpdate, mockUserId);

      expect(result.sector).toBe('New Sector');
      expect(result.name).toBe(mockEnterprise.name); // Preserved
      expect(result.revenue).toBe(mockEnterprise.revenue); // Preserved
    });
  });

  // ==========================================================================
  // RESET ENTERPRISE
  // ==========================================================================

  describe('resetEnterprise', () => {
    it('should reset enterprise successfully', async () => {
      mockSend
        .mockResolvedValueOnce({ Item: mockDynamoDBItem }) // getEnterprise
        .mockResolvedValueOnce({}); // DeleteCommand

      await repository.resetEnterprise(mockUserId);

      expect(mockSend).toHaveBeenCalledTimes(2);
      expect(mockSend).toHaveBeenCalledWith(expect.any(DeleteCommand));
    });

    it('should throw error when enterprise does not exist', async () => {
      mockSend.mockResolvedValue({ Item: undefined });

      await expect(repository.resetEnterprise(mockUserId)).rejects.toThrow(
        EnterpriseNotFoundError
      );
    });

    it('should propagate DynamoDB errors', async () => {
      mockSend
        .mockResolvedValueOnce({ Item: mockDynamoDBItem })
        .mockRejectedValueOnce(new Error('Delete failed'));

      await expect(repository.resetEnterprise(mockUserId)).rejects.toThrow('Delete failed');
    });
  });

  // ==========================================================================
  // CHECK ENTERPRISE EXISTS
  // ==========================================================================

  describe('checkEnterpriseExists', () => {
    it('should return true when enterprise exists', async () => {
      mockSend.mockResolvedValue({ Item: mockDynamoDBItem });

      const result = await repository.checkEnterpriseExists(mockUserId);

      expect(result).toBe(true);
    });

    it('should return false when enterprise does not exist', async () => {
      mockSend.mockResolvedValue({ Item: undefined });

      const result = await repository.checkEnterpriseExists(mockUserId);

      expect(result).toBe(false);
    });

    it('should return false on error', async () => {
      mockSend.mockRejectedValue(new Error('DynamoDB error'));

      const result = await repository.checkEnterpriseExists(mockUserId);

      expect(result).toBe(false);
    });
  });

  // ==========================================================================
  // GET ALL ENTERPRISES
  // ==========================================================================

  describe('getAllEnterprises', () => {
    it('should retrieve all enterprises', async () => {
      mockSend.mockResolvedValue({
        Items: [mockDynamoDBItem, { ...mockDynamoDBItem, userId: 'user-2' }]
      });

      const result = await repository.getAllEnterprises();

      expect(result).toHaveLength(2);
      expect(mockSend).toHaveBeenCalledWith(expect.any(QueryCommand));
    });

    it('should return empty array when no enterprises exist', async () => {
      mockSend.mockResolvedValue({ Items: [] });

      const result = await repository.getAllEnterprises();

      expect(result).toEqual([]);
    });

    it('should respect limit parameter', async () => {
      mockSend.mockResolvedValue({ Items: [mockDynamoDBItem] });

      await repository.getAllEnterprises(10);

      const callArgs = mockSend.mock.calls[0][0];
      expect(callArgs.input.Limit).toBe(10);
    });

    it('should propagate DynamoDB errors', async () => {
      mockSend.mockRejectedValue(new Error('Query failed'));

      await expect(repository.getAllEnterprises()).rejects.toThrow('Query failed');
    });
  });

  // ==========================================================================
  // GET TABLE STATS
  // ==========================================================================

  describe('getTableStats', () => {
    it('should return correct stats', async () => {
      mockSend.mockResolvedValue({
        Items: [mockDynamoDBItem, { ...mockDynamoDBItem, userId: 'user-2' }]
      });

      const result = await repository.getTableStats();

      expect(result.totalEnterprises).toBe(2);
    });

    it('should return zero on error', async () => {
      mockSend.mockRejectedValue(new Error('Query failed'));

      const result = await repository.getTableStats();

      expect(result.totalEnterprises).toBe(0);
    });
  });

  // ==========================================================================
  // ERROR HANDLING
  // ==========================================================================

  describe('Error Handling', () => {
    it('should log errors appropriately', async () => {
      const consoleErrorSpy = vi.spyOn(console, 'error').mockImplementation(() => {});
      mockSend.mockRejectedValue(new Error('Test error'));

      await expect(repository.getEnterprise(mockUserId)).rejects.toThrow();

      expect(consoleErrorSpy).toHaveBeenCalled();
      consoleErrorSpy.mockRestore();
    });

    it('should preserve error types', async () => {
      mockSend.mockResolvedValue({ Item: undefined });

      await expect(repository.resetEnterprise(mockUserId)).rejects.toThrow(
        EnterpriseNotFoundError
      );
    });
  });
});
