// Mock AWS SDK
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

const mockSend = vi.fn();

vi.mock('@aws-sdk/client-dynamodb', () => ({
  DynamoDBClient: vi.fn(function() { return {}; })
}));

vi.mock('@aws-sdk/lib-dynamodb', () => {
  return {
    DynamoDBDocumentClient: {
      from: vi.fn(() => ({
        send: mockSend
      }))
    },
    PutCommand: vi.fn(function(params) { return { name: 'PutCommand', input: params }; }),
    GetCommand: vi.fn(function(params) { return { name: 'GetCommand', input: params }; }),
    UpdateCommand: vi.fn(function(params) { return { name: 'UpdateCommand', input: params }; }),
    DeleteCommand: vi.fn(function(params) { return { name: 'DeleteCommand', input: params }; }),
    ScanCommand: vi.fn(function(params) { return { name: 'ScanCommand', input: params }; }),
    QueryCommand: vi.fn(function(params) { return { name: 'QueryCommand', input: params }; })
  };
});

// Mock seulement randomUUID, pas tout le module crypto
const mockUuid = 'test-uuid-123';
vi.mock('crypto', async (importOriginal) => {
  const actual = await importOriginal() as any;
  return {
    ...actual,
    randomUUID: vi.fn(() => mockUuid)
  };
});

import { CVPService } from '../../../../src/domains/cvp/services/cvp.service';
import { CreateCVPRequest, UpdateCVPRequest, CVP, CVPStatus } from '../../../../src/domains/cvp/types';

describe('CVPService', () => {
  let cvpService: CVPService;

  const mockCVP: CVP = {
    id: 'test-uuid-123',
    title: 'Test CVP',
    packagedOfferingId: 'package-123',
    status: 'active' as CVPStatus,
    createdAt: '2024-01-01T00:00:00.000Z',
    updatedAt: '2024-01-01T00:00:00.000Z',
    createdBy: 'user-123',
    updatedBy: 'user-123'
  };

  beforeEach(() => {
    // Reset mocks
    vi.clearAllMocks();
    mockSend.mockReset();

    // Mock environment
    process.env.CVP_TABLE_NAME = 'test-cvp-table';

    cvpService = new CVPService();

    // Replace the send method with our mock (comme dans les tests Narrative Storage)
    (cvpService as any).docClient.send = mockSend;

    // Mock console methods
    vi.spyOn(console, 'log').mockImplementation();
    vi.spyOn(console, 'error').mockImplementation();
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  describe('createCVP', () => {
    const validCreateRequest: CreateCVPRequest = {
      title: 'Test CVP',
      packagedOfferingId: 'package-123',
      status: 'active'
    };

    it('should create a CVP successfully', async () => {
      mockSend.mockResolvedValueOnce({});

      const result = await cvpService.createCVP(validCreateRequest, 'user-123');

      expect(result).toEqual(expect.objectContaining({
        id: 'test-uuid-123',
        title: 'Test CVP',
        packagedOfferingId: 'package-123',
        status: 'active',
        createdBy: 'user-123',
        updatedBy: 'user-123'
      }));

      expect(mockSend).toHaveBeenCalledWith(
        expect.objectContaining({
          input: expect.objectContaining({
            TableName: 'test-cvp-table',
            Item: expect.objectContaining({
              id: 'test-uuid-123',
              title: 'Test CVP',
              packagedOfferingId: 'package-123',
              status: 'active'
            }),
            ConditionExpression: 'attribute_not_exists(id)'
          })
        })
      );
    });

    it('should create CVP without userId', async () => {
      mockSend.mockResolvedValueOnce({});

      const result = await cvpService.createCVP(validCreateRequest);

      expect(result.createdBy).toBeUndefined();
      expect(result.updatedBy).toBeUndefined();
    });

    it('should trim title when creating CVP', async () => {
      mockSend.mockResolvedValueOnce({});

      const requestWithSpaces = {
        ...validCreateRequest,
        title: '  Test CVP  '
      };

      const result = await cvpService.createCVP(requestWithSpaces);

      expect(result.title).toBe('Test CVP');
    });

    it('should handle DynamoDB errors', async () => {
      mockSend.mockRejectedValueOnce(new Error('DynamoDB error'));

      await expect(cvpService.createCVP(validCreateRequest))
        .rejects.toThrow('Erreur lors de la création de la CVP');
    });

    describe('validation', () => {
      it('should reject empty title', async () => {
        const invalidRequest = { ...validCreateRequest, title: '' };

        await expect(cvpService.createCVP(invalidRequest))
          .rejects.toThrow('Le titre est requis');
      });

      it('should reject title too short', async () => {
        const invalidRequest = { ...validCreateRequest, title: 'AB' };

        await expect(cvpService.createCVP(invalidRequest))
          .rejects.toThrow('Le titre doit contenir au moins 3 caractères');
      });

      it('should reject title too long', async () => {
        const invalidRequest = {
          ...validCreateRequest,
          title: 'A'.repeat(201)
        };

        await expect(cvpService.createCVP(invalidRequest))
          .rejects.toThrow('Le titre ne peut pas dépasser 200 caractères');
      });

      it('should reject invalid status', async () => {
        const invalidRequest = {
          ...validCreateRequest,
          status: 'invalid' as CVPStatus
        };

        await expect(cvpService.createCVP(invalidRequest))
          .rejects.toThrow('Statut invalide');
      });

      it('should reject empty packagedOfferingId', async () => {
        const invalidRequest = {
          ...validCreateRequest,
          packagedOfferingId: ''
        };

        await expect(cvpService.createCVP(invalidRequest))
          .rejects.toThrow('ID d\'offre packagée invalide');
      });
    });
  });

  describe('getCVP', () => {
    it('should get CVP successfully', async () => {
      mockSend.mockResolvedValueOnce({
        Item: mockCVP
      });

      const result = await cvpService.getCVP('test-id');

      expect(result).toEqual(mockCVP);
      expect(mockSend).toHaveBeenCalledWith(
        expect.objectContaining({
          input: expect.objectContaining({
            TableName: 'test-cvp-table',
            Key: { id: 'test-id' }
          })
        })
      );
    });

    it('should return null when CVP not found', async () => {
      mockSend.mockResolvedValueOnce({});

      const result = await cvpService.getCVP('non-existent-id');

      expect(result).toBeNull();
    });

    it('should handle DynamoDB errors', async () => {
      mockSend.mockRejectedValueOnce(new Error('DynamoDB error'));

      await expect(cvpService.getCVP('test-id'))
        .rejects.toThrow('Erreur lors de la récupération de la CVP');
    });
  });

  describe('updateCVP', () => {
    const validUpdateRequest: UpdateCVPRequest = {
      id: 'test-id',
      title: 'Updated CVP',
      status: 'inactive'
    };

    beforeEach(() => {
      // Mock getCVP to return existing CVP
      mockSend
        .mockResolvedValueOnce({ Item: mockCVP }) // for getCVP call
        .mockResolvedValueOnce({ Attributes: { ...mockCVP, ...validUpdateRequest } }); // for update call
    });

    it('should update CVP successfully', async () => {
      const result = await cvpService.updateCVP('test-id', validUpdateRequest, 'user-456');

      expect(result).toEqual(expect.objectContaining({
        id: 'test-id',
        title: 'Updated CVP',
        status: 'inactive'
      }));

      expect(mockSend).toHaveBeenCalledTimes(2); // getCVP + update
    });

    it('should update CVP without userId', async () => {
      await cvpService.updateCVP('test-id', validUpdateRequest);

      expect(mockSend).toHaveBeenCalledWith(
        expect.objectContaining({
          input: expect.objectContaining({
            UpdateExpression: expect.not.stringContaining('updatedBy')
          })
        })
      );
    });

    it('should handle partial updates', async () => {
      const partialUpdate = { id: 'test-id', title: 'Only Title Updated' };

      await cvpService.updateCVP('test-id', partialUpdate);

      expect(mockSend).toHaveBeenCalledWith(
        expect.objectContaining({
          input: expect.objectContaining({
            UpdateExpression: expect.stringContaining('#title = :title')
          })
        })
      );
    });

    it('should handle packagedOfferingId removal', async () => {
      const updateWithNullPackage = {
        id: 'test-id',
        packagedOfferingId: null as any
      };

      await cvpService.updateCVP('test-id', updateWithNullPackage);

      expect(mockSend).toHaveBeenCalledWith(
        expect.objectContaining({
          input: expect.objectContaining({
            UpdateExpression: expect.stringContaining('packagedOfferingId = :null')
          })
        })
      );
    });

    it('should throw error when CVP not found', async () => {
      mockSend
        .mockReset()
        .mockResolvedValueOnce({}); // getCVP returns null

      await expect(cvpService.updateCVP('non-existent-id', validUpdateRequest))
        .rejects.toThrow('CVP non trouvée');
    });

    it('should handle ConditionalCheckFailedException', async () => {
      const conditionalError = new Error('Conditional check failed');
      (conditionalError as any).name = 'ConditionalCheckFailedException';

      mockSend.mockReset();
      mockSend
        .mockResolvedValueOnce({ Item: mockCVP }) // getCVP succeeds
        .mockRejectedValueOnce(conditionalError); // update fails

      await expect(cvpService.updateCVP('test-id', validUpdateRequest))
        .rejects.toThrow('CVP non trouvée');
    });

    it('should handle other DynamoDB errors', async () => {
      const otherError = new Error('Other DynamoDB error');
      (otherError as any).name = 'SomeOtherError';

      mockSend.mockReset();
      mockSend
        .mockResolvedValueOnce({ Item: mockCVP }) // getCVP succeeds
        .mockRejectedValueOnce(otherError); // update fails

      await expect(cvpService.updateCVP('test-id', validUpdateRequest))
        .rejects.toThrow('Erreur lors de la mise à jour de la CVP');
    });

    describe('validation', () => {
      beforeEach(() => {
        mockSend.mockReset();
      });

      it('should validate title in updates', async () => {
        const invalidUpdate = { id: 'test-id', title: 'AB' };

        await expect(cvpService.updateCVP('test-id', invalidUpdate))
          .rejects.toThrow('Le titre doit contenir au moins 3 caractères');
      });

      it('should validate status in updates', async () => {
        const invalidUpdate = {
          id: 'test-id',
          status: 'invalid' as CVPStatus
        };

        await expect(cvpService.updateCVP('test-id', invalidUpdate))
          .rejects.toThrow('Statut invalide');
      });
    });
  });

  describe('deleteCVP', () => {
    it('should delete CVP successfully', async () => {
      mockSend.mockResolvedValueOnce({});

      await cvpService.deleteCVP('test-id');

      expect(mockSend).toHaveBeenCalledWith(
        expect.objectContaining({
          input: expect.objectContaining({
            TableName: 'test-cvp-table',
            Key: { id: 'test-id' },
            ConditionExpression: 'attribute_exists(id)'
          })
        })
      );
    });

    it('should handle ConditionalCheckFailedException', async () => {
      const conditionalError = new Error('Conditional check failed');
      (conditionalError as any).name = 'ConditionalCheckFailedException';

      mockSend.mockRejectedValueOnce(conditionalError);

      await expect(cvpService.deleteCVP('non-existent-id'))
        .rejects.toThrow('CVP non trouvée');
    });

    it('should handle other DynamoDB errors', async () => {
      mockSend.mockRejectedValueOnce(new Error('Other DynamoDB error'));

      await expect(cvpService.deleteCVP('test-id'))
        .rejects.toThrow('Erreur lors de la suppression de la CVP');
    });
  });

  describe('listCVPs', () => {
    const mockCVPs: CVP[] = [
      { ...mockCVP, id: '1', title: 'CVP 1', status: 'active', createdAt: '2024-01-03T00:00:00.000Z' },
      { ...mockCVP, id: '2', title: 'CVP 2', status: 'draft', createdAt: '2024-01-02T00:00:00.000Z' },
      { ...mockCVP, id: '3', title: 'CVP 3', status: 'active', createdAt: '2024-01-01T00:00:00.000Z' }
    ];

    it('should list CVPs with default parameters', async () => {
      mockSend.mockResolvedValueOnce({
        Items: mockCVPs
      });

      const result = await cvpService.listCVPs();

      expect(result.items).toHaveLength(3);
      expect(result.items[0].id).toBe('1'); // Most recent first
      expect(result.pagination).toEqual({
        page: 1,
        limit: 10,
        total: 3,
        totalPages: 1,
        hasNext: false,
        hasPrevious: false
      });
    });

    it('should handle pagination', async () => {
      mockSend.mockResolvedValueOnce({
        Items: mockCVPs
      });

      const result = await cvpService.listCVPs({ page: 1, limit: 2 });

      expect(result.items).toHaveLength(2);
      expect(result.items[0].id).toBe('1');
      expect(result.items[1].id).toBe('2');
      expect(result.pagination).toEqual({
        page: 1,
        limit: 2,
        total: 3,
        totalPages: 2,
        hasNext: true,
        hasPrevious: false
      });
    });

    it('should handle second page', async () => {
      mockSend.mockResolvedValueOnce({
        Items: mockCVPs
      });

      const result = await cvpService.listCVPs({ page: 2, limit: 2 });

      expect(result.items).toHaveLength(1);
      expect(result.items[0].id).toBe('3');
      expect(result.pagination).toEqual({
        page: 2,
        limit: 2,
        total: 3,
        totalPages: 2,
        hasNext: false,
        hasPrevious: true
      });
    });

    it('should filter by status', async () => {
      mockSend.mockResolvedValueOnce({
        Items: mockCVPs
      });

      await cvpService.listCVPs({ status: 'active' });

      expect(mockSend).toHaveBeenCalledWith(
        expect.objectContaining({
          input: expect.objectContaining({
            FilterExpression: '#status = :status',
            ExpressionAttributeNames: { '#status': 'status' },
            ExpressionAttributeValues: { ':status': 'active' }
          })
        })
      );
    });

    it('should filter by search term', async () => {
      mockSend.mockResolvedValueOnce({
        Items: mockCVPs
      });

      await cvpService.listCVPs({ search: 'test' });

      expect(mockSend).toHaveBeenCalledWith(
        expect.objectContaining({
          input: expect.objectContaining({
            FilterExpression: 'contains(#title, :search)',
            ExpressionAttributeNames: { '#title': 'title' },
            ExpressionAttributeValues: { ':search': 'test' }
          })
        })
      );
    });

    it('should combine filters', async () => {
      mockSend.mockResolvedValueOnce({
        Items: mockCVPs
      });

      await cvpService.listCVPs({ status: 'active', search: 'test' });

      expect(mockSend).toHaveBeenCalledWith(
        expect.objectContaining({
          input: expect.objectContaining({
            FilterExpression: '#status = :status AND contains(#title, :search)',
            ExpressionAttributeNames: {
              '#status': 'status',
              '#title': 'title'
            },
            ExpressionAttributeValues: {
              ':status': 'active',
              ':search': 'test'
            }
          })
        })
      );
    });

    it('should handle empty results', async () => {
      mockSend.mockResolvedValueOnce({
        Items: []
      });

      const result = await cvpService.listCVPs();

      expect(result.items).toHaveLength(0);
      expect(result.pagination.total).toBe(0);
    });

    it('should handle DynamoDB errors', async () => {
      mockSend.mockRejectedValueOnce(new Error('DynamoDB error'));

      await expect(cvpService.listCVPs())
        .rejects.toThrow('Erreur lors de la récupération des CVP');
    });

    it('should enforce limit bounds', async () => {
      mockSend
        .mockResolvedValueOnce({ Items: mockCVPs })
        .mockResolvedValueOnce({ Items: mockCVPs });

      // Test minimum limit (0 becomes default 10)
      const result1 = await cvpService.listCVPs({ limit: 0 });
      expect(result1.pagination.limit).toBe(10); // 0 is falsy, so default 10 is used

      // Test maximum limit
      const result2 = await cvpService.listCVPs({ limit: 200 });
      expect(result2.pagination.limit).toBe(100); // Should be corrected to maximum

      // Should be called twice with corrected limits
      expect(mockSend).toHaveBeenCalledTimes(2);
    });

    it('should enforce page minimum', async () => {
      mockSend.mockResolvedValueOnce({
        Items: mockCVPs
      });

      const result = await cvpService.listCVPs({ page: 0 });

      expect(result.pagination.page).toBe(1);
    });
  });

  describe('getCVPStats', () => {
    const mockStatsItems = [
      { status: 'active' },
      { status: 'active' },
      { status: 'draft' },
      { status: 'inactive' },
      { status: 'archived' }
    ];

    it('should get CVP statistics successfully', async () => {
      mockSend.mockReset().mockResolvedValueOnce({
        Items: mockStatsItems
      });

      const result = await cvpService.getCVPStats();

      expect(result).toEqual({
        total: 5,
        active: 2,
        draft: 1,
        inactive: 1,
        archived: 1
      });

      expect(mockSend).toHaveBeenCalledWith(
        expect.objectContaining({
          input: expect.objectContaining({
            TableName: 'test-cvp-table',
            ProjectionExpression: '#status',
            ExpressionAttributeNames: {
              '#status': 'status'
            }
          })
        })
      );
    });

    it('should handle empty results', async () => {
      mockSend.mockReset().mockResolvedValueOnce({
        Items: []
      });

      const result = await cvpService.getCVPStats();

      expect(result).toEqual({
        total: 0,
        active: 0,
        draft: 0,
        inactive: 0,
        archived: 0
      });
    });

    it('should handle DynamoDB errors', async () => {
      mockSend.mockReset().mockRejectedValueOnce(new Error('DynamoDB error'));

      await expect(cvpService.getCVPStats())
        .rejects.toThrow('Erreur lors de la récupération des statistiques');
    });

    it('should handle unknown status values', async () => {
      const itemsWithUnknownStatus = [
        { status: 'active' },
        { status: 'unknown' }, // This should be ignored
        { status: 'draft' }
      ];

      mockSend.mockReset().mockResolvedValueOnce({
        Items: itemsWithUnknownStatus
      });

      const result = await cvpService.getCVPStats();

      expect(result).toEqual({
        total: 3,
        active: 1,
        draft: 1,
        inactive: 0,
        archived: 0
      });
    });
  });

  // Coverage Placeholders supprimés - voir COVERAGE-IMPROVEMENTS-2025-10-20.md
});