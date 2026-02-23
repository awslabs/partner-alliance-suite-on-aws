import { NarrativeStorageService } from '../../../../src/domains/narratives/services/narrative-storage.service';
import { Narrative } from '../../../../src/domains/narratives/types/narrative.types';

// Mock AWS SDK
import { afterEach, beforeEach, describe, expect, it, test, vi } from 'vitest';

const mockSend = vi.fn();

vi.mock('@aws-sdk/client-dynamodb', () => {
  const MockDynamoDBClient = vi.fn().mockImplementation(function(this: any) {
    return this;
  });
  return { DynamoDBClient: MockDynamoDBClient };
});

vi.mock('@aws-sdk/lib-dynamodb', () => {
  return {
    DynamoDBDocumentClient: {
      from: vi.fn(() => ({
        send: vi.fn()
      }))
    },
    PutCommand: vi.fn().mockImplementation(function (params: any) { return { name: 'PutCommand', params }; }),
    GetCommand: vi.fn().mockImplementation(function (params: any) { return { name: 'GetCommand', params }; }),
    QueryCommand: vi.fn().mockImplementation(function (params: any) { return { name: 'QueryCommand', params }; }),
    ScanCommand: vi.fn().mockImplementation(function (params: any) { return { name: 'ScanCommand', params }; }),
    DeleteCommand: vi.fn().mockImplementation(function (params: any) { return { name: 'DeleteCommand', params }; })
  };
});

describe('NarrativeStorageService - Comprehensive Tests', () => {
  let service: NarrativeStorageService;
  let mockNarrative: Narrative;

  beforeEach(() => {
    // Reset mocks
    vi.clearAllMocks();
    mockSend.mockReset();
    
    // Set environment variable
    process.env.NARRATIVES_TABLE_NAME = 'TestNarrativesTable';
    
    // Create service instance
    service = new NarrativeStorageService();
    
    // Replace the send method with our mock
    (service as any).dynamoDb.send = mockSend;

    // Mock narrative data
    mockNarrative = {
      id: 'narrative-123',
      version: 1,
      solutionMatrixId: 'matrix-456',
      content: '# Test Narrative\n\nThis is a test narrative.',
      createdAt: '2024-01-01T00:00:00.000Z',
      updatedAt: '2024-01-01T00:00:00.000Z',
      createdBy: 'user-789',
      isGenerated: true
    };
  });

  afterEach(() => {
    delete process.env.NARRATIVES_TABLE_NAME;
  });

  describe('Constructor', () => {
    it('should initialize with environment table name', () => {
      expect(service).toBeInstanceOf(NarrativeStorageService);
    });

    it('should use default table name when environment variable is not set', () => {
      delete process.env.NARRATIVES_TABLE_NAME;
      const newService = new NarrativeStorageService();
      expect(newService).toBeInstanceOf(NarrativeStorageService);
    });
  });

  describe('storeNarrative', () => {
    it('should store a valid narrative successfully', async () => {
      mockSend.mockResolvedValue({});

      const result = await service.storeNarrative(mockNarrative);

      expect(result).toEqual(mockNarrative);
      expect(mockSend).toHaveBeenCalledWith(
        expect.objectContaining({
          params: {
            TableName: 'TestNarrativesTable',
            Item: mockNarrative
          }
        })
      );
    });

    it('should validate narrative before storing', async () => {
      const invalidNarrative = { ...mockNarrative, id: '' };

      await expect(service.storeNarrative(invalidNarrative))
        .rejects.toThrow('Le narrative doit avoir un ID');
    });

    it('should validate narrative version', async () => {
      const invalidNarrative = { ...mockNarrative, version: 0 };

      await expect(service.storeNarrative(invalidNarrative))
        .rejects.toThrow('Le narrative doit avoir une version valide (>= 1)');
    });

    it('should validate narrative content', async () => {
      const invalidNarrative = { ...mockNarrative, content: '' };

      await expect(service.storeNarrative(invalidNarrative))
        .rejects.toThrow('Le narrative doit avoir un contenu');
    });

    it('should validate narrative association', async () => {
      const invalidNarrative = { 
        ...mockNarrative, 
        solutionMatrixId: undefined,
        cvpId: undefined 
      };

      await expect(service.storeNarrative(invalidNarrative))
        .rejects.toThrow('Le narrative doit être associé à une matrice de solutions ou à un CVP');
    });

    it('should validate content length', async () => {
      const longContent = 'a'.repeat(6000);
      const invalidNarrative = { ...mockNarrative, content: longContent };

      await expect(service.storeNarrative(invalidNarrative))
        .rejects.toThrow('Le contenu du narrative est trop long');
    });

    it('should handle DynamoDB errors', async () => {
      mockSend.mockRejectedValue(new Error('DynamoDB error'));

      await expect(service.storeNarrative(mockNarrative))
        .rejects.toThrow('Impossible de stocker le narrative: DynamoDB error');
    });

    it('should handle unknown errors', async () => {
      mockSend.mockRejectedValue('Unknown error');

      await expect(service.storeNarrative(mockNarrative))
        .rejects.toThrow('Impossible de stocker le narrative: Erreur inconnue');
    });
  });

  describe('getNarrative', () => {
    it('should get narrative by id and version', async () => {
      mockSend.mockResolvedValue({ Item: mockNarrative });

      const result = await service.getNarrative('narrative-123', 1);

      expect(result).toEqual(mockNarrative);
      expect(mockSend).toHaveBeenCalledWith(
        expect.objectContaining({ params: {
            TableName: 'TestNarrativesTable',
            Key: {
              id: 'narrative-123',
              version: 1
            }
          }
        })
      );
    });

    it('should get latest version when version not specified', async () => {
      mockSend.mockResolvedValue({ Items: [mockNarrative] });

      const result = await service.getNarrative('narrative-123');

      expect(result).toEqual(mockNarrative);
      expect(mockSend).toHaveBeenCalledWith(
        expect.objectContaining({ params: {
            TableName: 'TestNarrativesTable',
            KeyConditionExpression: 'id = :id',
            ExpressionAttributeValues: {
              ':id': 'narrative-123'
            },
            ScanIndexForward: false,
            Limit: 1
          }
        })
      );
    });

    it('should return null when narrative not found', async () => {
      mockSend.mockResolvedValue({ Item: undefined });

      const result = await service.getNarrative('non-existent', 1);

      expect(result).toBeNull();
    });

    it('should return null when no versions found', async () => {
      mockSend.mockResolvedValue({ Items: [] });

      const result = await service.getNarrative('non-existent');

      expect(result).toBeNull();
    });

    it('should handle DynamoDB errors', async () => {
      mockSend.mockRejectedValue(new Error('DynamoDB error'));

      await expect(service.getNarrative('narrative-123'))
        .rejects.toThrow('Impossible de récupérer le narrative: DynamoDB error');
    });

    it('should handle unknown errors', async () => {
      mockSend.mockRejectedValue('Unknown error');

      await expect(service.getNarrative('narrative-123'))
        .rejects.toThrow('Impossible de récupérer le narrative: Erreur inconnue');
    });
  });

  describe('getNarrativeVersions', () => {
    it('should get all versions of a narrative', async () => {
      const versions = [
        { ...mockNarrative, version: 1 },
        { ...mockNarrative, version: 2 }
      ];
      mockSend.mockResolvedValue({ Items: versions });

      const result = await service.getNarrativeVersions('narrative-123');

      expect(result).toEqual(versions);
      expect(mockSend).toHaveBeenCalledWith(
        expect.objectContaining({ params: {
            TableName: 'TestNarrativesTable',
            KeyConditionExpression: 'id = :id',
            ExpressionAttributeValues: {
              ':id': 'narrative-123'
            },
            ScanIndexForward: false
          }
        })
      );
    });

    it('should return empty array when no versions found', async () => {
      mockSend.mockResolvedValue({ Items: undefined });

      const result = await service.getNarrativeVersions('non-existent');

      expect(result).toEqual([]);
    });

    it('should handle DynamoDB errors', async () => {
      mockSend.mockRejectedValue(new Error('DynamoDB error'));

      await expect(service.getNarrativeVersions('narrative-123'))
        .rejects.toThrow('Impossible de récupérer les versions du narrative: DynamoDB error');
    });
  });

  describe('getNarrativesBySolutionMatrix', () => {
    it('should get narratives by solution matrix id', async () => {
      const narratives = [mockNarrative];
      mockSend.mockResolvedValue({ Items: narratives });

      const result = await service.getNarrativesBySolutionMatrix('matrix-456');

      expect(result).toEqual(narratives);
      expect(mockSend).toHaveBeenCalledWith(
        expect.objectContaining({ params: {
            TableName: 'TestNarrativesTable',
            IndexName: 'SolutionMatrixIndex',
            KeyConditionExpression: 'solutionMatrixId = :solutionMatrixId',
            ExpressionAttributeValues: {
              ':solutionMatrixId': 'matrix-456'
            }
          }
        })
      );
    });

    it('should return empty array when no narratives found', async () => {
      mockSend.mockResolvedValue({ Items: undefined });

      const result = await service.getNarrativesBySolutionMatrix('non-existent');

      expect(result).toEqual([]);
    });

    it('should handle DynamoDB errors', async () => {
      mockSend.mockRejectedValue(new Error('DynamoDB error'));

      await expect(service.getNarrativesBySolutionMatrix('matrix-456'))
        .rejects.toThrow('Impossible de récupérer les narratives: DynamoDB error');
    });
  });

  describe('getNarrativesByCvp', () => {
    it('should get narratives by CVP id', async () => {
      const narrativeWithCvp = { ...mockNarrative, cvpId: 'cvp-789', solutionMatrixId: undefined };
      const narratives = [narrativeWithCvp];
      mockSend.mockResolvedValue({ Items: narratives });

      const result = await service.getNarrativesByCvp('cvp-789');

      expect(result).toEqual(narratives);
      expect(mockSend).toHaveBeenCalledWith(
        expect.objectContaining({ params: {
            TableName: 'TestNarrativesTable',
            IndexName: 'CVPIndex',
            KeyConditionExpression: 'cvpId = :cvpId',
            ExpressionAttributeValues: {
              ':cvpId': 'cvp-789'
            }
          }
        })
      );
    });

    it('should return empty array when no narratives found', async () => {
      mockSend.mockResolvedValue({ Items: undefined });

      const result = await service.getNarrativesByCvp('non-existent');

      expect(result).toEqual([]);
    });

    it('should handle DynamoDB errors', async () => {
      mockSend.mockRejectedValue(new Error('DynamoDB error'));

      await expect(service.getNarrativesByCvp('cvp-789'))
        .rejects.toThrow('Impossible de récupérer les narratives: DynamoDB error');
    });
  });

  describe('updateNarrative', () => {
    it('should update narrative by creating new version', async () => {
      // Mock getting latest version
      mockSend.mockResolvedValueOnce({ Items: [mockNarrative] });
      // Mock storing new version
      mockSend.mockResolvedValueOnce({});

      const newContent = 'Updated content';
      const userId = 'user-456';

      const result = await service.updateNarrative('narrative-123', newContent, userId);

      expect(result.version).toBe(2);
      expect(result.content).toBe(newContent);
      expect(result.createdBy).toBe(userId);
      expect(result.isGenerated).toBe(false);
      expect(result.updatedAt).toBeDefined();

      expect(mockSend).toHaveBeenCalledTimes(2);
    });

    it('should throw error when narrative not found', async () => {
      mockSend.mockResolvedValue({ Items: [] });

      await expect(service.updateNarrative('non-existent', 'content', 'user'))
        .rejects.toThrow('Narrative avec ID non-existent non trouvé');
    });

    it('should validate content length on update', async () => {
      mockSend.mockResolvedValue({ Items: [mockNarrative] });

      const longContent = 'a'.repeat(6000);

      await expect(service.updateNarrative('narrative-123', longContent, 'user'))
        .rejects.toThrow('Le contenu du narrative est trop long');
    });

    it('should handle errors during update', async () => {
      mockSend.mockResolvedValueOnce({ Items: [mockNarrative] });
      mockSend.mockRejectedValueOnce(new Error('DynamoDB error'));

      await expect(service.updateNarrative('narrative-123', 'content', 'user'))
        .rejects.toThrow('Impossible de mettre à jour le narrative');
    });

    it('should handle errors when getting latest version', async () => {
      mockSend.mockRejectedValue(new Error('DynamoDB error'));

      await expect(service.updateNarrative('narrative-123', 'content', 'user'))
        .rejects.toThrow('Impossible de mettre à jour le narrative');
    });
  });

  describe('deleteNarrative', () => {
    it('should delete all versions of a narrative', async () => {
      const versions = [
        { ...mockNarrative, version: 1 },
        { ...mockNarrative, version: 2 }
      ];
      
      // Mock getting versions
      mockSend.mockResolvedValueOnce({ Items: versions });
      // Mock delete commands
      mockSend.mockResolvedValue({});

      await service.deleteNarrative('narrative-123');

      expect(mockSend).toHaveBeenCalledTimes(3); // 1 query + 2 deletes
      
      // Verify delete commands
      expect(mockSend).toHaveBeenCalledWith(
        expect.objectContaining({ params: {
            TableName: 'TestNarrativesTable',
            Key: {
              id: 'narrative-123',
              version: 1
            }
          }
        })
      );
      
      expect(mockSend).toHaveBeenCalledWith(
        expect.objectContaining({ params: {
            TableName: 'TestNarrativesTable',
            Key: {
              id: 'narrative-123',
              version: 2
            }
          }
        })
      );
    });

    it('should handle case when no versions exist', async () => {
      mockSend.mockResolvedValue({ Items: [] });

      await expect(service.deleteNarrative('non-existent')).resolves.not.toThrow();
      expect(mockSend).toHaveBeenCalledTimes(1); // Only the query
    });

    it('should handle errors during deletion', async () => {
      mockSend.mockRejectedValue(new Error('DynamoDB error'));

      await expect(service.deleteNarrative('narrative-123'))
        .rejects.toThrow('Impossible de supprimer le narrative');
    });

    it('should handle errors during individual version deletion', async () => {
      const versions = [{ ...mockNarrative, version: 1 }];
      
      mockSend.mockResolvedValueOnce({ Items: versions });
      mockSend.mockRejectedValueOnce(new Error('Delete error'));

      await expect(service.deleteNarrative('narrative-123'))
        .rejects.toThrow('Impossible de supprimer le narrative: Delete error');
    });
  });

  describe('validateNarrative (private method)', () => {
    it('should validate narrative with solutionMatrixId', async () => {
      const validNarrative = { ...mockNarrative };
      mockSend.mockResolvedValue({});

      await expect(service.storeNarrative(validNarrative)).resolves.not.toThrow();
    });

    it('should validate narrative with cvpId', async () => {
      const validNarrative = { 
        ...mockNarrative, 
        cvpId: 'cvp-123',
        solutionMatrixId: undefined 
      };
      mockSend.mockResolvedValue({});

      await expect(service.storeNarrative(validNarrative)).resolves.not.toThrow();
    });

    it('should reject narrative without id', async () => {
      const invalidNarrative = { ...mockNarrative, id: '' };

      await expect(service.storeNarrative(invalidNarrative))
        .rejects.toThrow('Le narrative doit avoir un ID');
    });

    it('should reject narrative with invalid version', async () => {
      const invalidNarrative = { ...mockNarrative, version: -1 };

      await expect(service.storeNarrative(invalidNarrative))
        .rejects.toThrow('Le narrative doit avoir une version valide (>= 1)');
    });

    it('should reject narrative without content', async () => {
      const invalidNarrative = { ...mockNarrative, content: '' };

      await expect(service.storeNarrative(invalidNarrative))
        .rejects.toThrow('Le narrative doit avoir un contenu');
    });

    it('should reject narrative without association', async () => {
      const invalidNarrative = { 
        ...mockNarrative, 
        solutionMatrixId: undefined,
        cvpId: undefined 
      };

      await expect(service.storeNarrative(invalidNarrative))
        .rejects.toThrow('Le narrative doit être associé à une matrice de solutions ou à un CVP');
    });
  });

  describe('validateContentLength (private method)', () => {
    it('should accept content within limit', async () => {
      const validContent = 'a'.repeat(4999);
      const validNarrative = { ...mockNarrative, content: validContent };
      mockSend.mockResolvedValue({});

      await expect(service.storeNarrative(validNarrative)).resolves.not.toThrow();
    });

    it('should reject content at exact limit + 1', async () => {
      const longContent = 'a'.repeat(5001);
      const invalidNarrative = { ...mockNarrative, content: longContent };

      await expect(service.storeNarrative(invalidNarrative))
        .rejects.toThrow('Le contenu du narrative est trop long (5001 caractères). La limite est de 5000 caractères.');
    });

    it('should accept content at exact limit', async () => {
      const maxContent = 'a'.repeat(5000);
      const validNarrative = { ...mockNarrative, content: maxContent };
      mockSend.mockResolvedValue({});

      await expect(service.storeNarrative(validNarrative)).resolves.not.toThrow();
    });
  });

  describe('Error handling edge cases', () => {
    it('should handle null narrative', async () => {
      await expect(service.storeNarrative(null as any))
        .rejects.toThrow();
    });

    it('should handle undefined narrative', async () => {
      await expect(service.storeNarrative(undefined as any))
        .rejects.toThrow();
    });

    it('should handle empty string id', async () => {
      const invalidNarrative = { ...mockNarrative, id: '' };

      await expect(service.storeNarrative(invalidNarrative))
        .rejects.toThrow('Le narrative doit avoir un ID');
    });

    it('should handle null id', async () => {
      const invalidNarrative = { ...mockNarrative, id: null as any };

      await expect(service.storeNarrative(invalidNarrative))
        .rejects.toThrow('Le narrative doit avoir un ID');
    });

    it('should handle zero version', async () => {
      const invalidNarrative = { ...mockNarrative, version: 0 };

      await expect(service.storeNarrative(invalidNarrative))
        .rejects.toThrow('Le narrative doit avoir une version valide (>= 1)');
    });

    it('should handle negative version', async () => {
      const invalidNarrative = { ...mockNarrative, version: -5 };

      await expect(service.storeNarrative(invalidNarrative))
        .rejects.toThrow('Le narrative doit avoir une version valide (>= 1)');
    });

    it('should handle null content', async () => {
      const invalidNarrative = { ...mockNarrative, content: null as any };

      await expect(service.storeNarrative(invalidNarrative))
        .rejects.toThrow('Le narrative doit avoir un contenu');
    });
  });

  describe('Integration scenarios', () => {
    it('should handle complete narrative lifecycle', async () => {
      // Store narrative
      mockSend.mockResolvedValueOnce({});
      await service.storeNarrative(mockNarrative);

      // Get narrative
      mockSend.mockResolvedValueOnce({ Item: mockNarrative });
      const retrieved = await service.getNarrative('narrative-123', 1);
      expect(retrieved).toEqual(mockNarrative);

      // Update narrative
      mockSend.mockResolvedValueOnce({ Items: [mockNarrative] });
      mockSend.mockResolvedValueOnce({});
      const updated = await service.updateNarrative('narrative-123', 'New content', 'user-456');
      expect(updated.version).toBe(2);

      // Delete narrative
      mockSend.mockResolvedValueOnce({ Items: [mockNarrative, updated] });
      mockSend.mockResolvedValue({});
      await service.deleteNarrative('narrative-123');

      expect(mockSend).toHaveBeenCalledTimes(7);
    });

    it('should handle multiple narratives for same solution matrix', async () => {
      const narratives = [
        { ...mockNarrative, id: 'narrative-1' },
        { ...mockNarrative, id: 'narrative-2' }
      ];
      mockSend.mockResolvedValue({ Items: narratives });

      const result = await service.getNarrativesBySolutionMatrix('matrix-456');

      expect(result).toHaveLength(2);
      expect(result[0].id).toBe('narrative-1');
      expect(result[1].id).toBe('narrative-2');
    });

    it('should handle multiple versions correctly', async () => {
      const versions = [
        { ...mockNarrative, version: 3, content: 'Version 3' },
        { ...mockNarrative, version: 2, content: 'Version 2' },
        { ...mockNarrative, version: 1, content: 'Version 1' }
      ];
      mockSend.mockResolvedValue({ Items: versions });

      const result = await service.getNarrativeVersions('narrative-123');

      expect(result).toHaveLength(3);
      expect(result[0].version).toBe(3); // Should be sorted descending
      expect(result[1].version).toBe(2);
      expect(result[2].version).toBe(1);
    });
  });

  describe('Performance and edge cases', () => {
    it('should handle large content efficiently', async () => {
      const largeContent = 'a'.repeat(4999); // Just under limit
      const narrativeWithLargeContent = { ...mockNarrative, content: largeContent };
      mockSend.mockResolvedValue({});

      const startTime = Date.now();
      await service.storeNarrative(narrativeWithLargeContent);
      const endTime = Date.now();

      expect(endTime - startTime).toBeLessThan(1000); // Should complete quickly
    });

    it('should handle special characters in content', async () => {
      const specialContent = 'Content with special chars: 🚀 émojis and àccénts';
      const narrativeWithSpecialChars = { ...mockNarrative, content: specialContent };
      mockSend.mockResolvedValue({});

      await expect(service.storeNarrative(narrativeWithSpecialChars)).resolves.not.toThrow();
    });

    it('should handle very long IDs', async () => {
      const longId = 'narrative-' + 'a'.repeat(100);
      const narrativeWithLongId = { ...mockNarrative, id: longId };
      mockSend.mockResolvedValue({});

      await expect(service.storeNarrative(narrativeWithLongId)).resolves.not.toThrow();
    });

    it('should handle high version numbers', async () => {
      const highVersionNarrative = { ...mockNarrative, version: 999999 };
      mockSend.mockResolvedValue({});

      await expect(service.storeNarrative(highVersionNarrative)).resolves.not.toThrow();
    });
  });

  describe('getNarrativesByBusinessPlan', () => {
    it('should get narratives by business plan id using index', async () => {
      const narrativeWithBp = { ...mockNarrative, businessPlanId: 'bp-001', solutionMatrixId: undefined };
      mockSend.mockResolvedValue({ Items: [narrativeWithBp] });

      const result = await service.getNarrativesByBusinessPlan('bp-001');

      expect(result).toEqual([narrativeWithBp]);
      expect(mockSend).toHaveBeenCalledWith(
        expect.objectContaining({
          params: {
            TableName: 'TestNarrativesTable',
            IndexName: 'BusinessPlanIndex',
            KeyConditionExpression: 'businessPlanId = :businessPlanId',
            ExpressionAttributeValues: {
              ':businessPlanId': 'bp-001',
            },
          },
        })
      );
    });

    it('should return empty array when no narratives found', async () => {
      mockSend.mockResolvedValue({ Items: undefined });

      const result = await service.getNarrativesByBusinessPlan('bp-none');

      expect(result).toEqual([]);
    });

    it('should return empty array when Items is empty', async () => {
      mockSend.mockResolvedValue({ Items: [] });

      const result = await service.getNarrativesByBusinessPlan('bp-empty');

      expect(result).toEqual([]);
    });

    it('should fallback to scan when ValidationException occurs', async () => {
      const narrativeWithBp = { ...mockNarrative, businessPlanId: 'bp-001' };
      // First call (query) throws ValidationException
      mockSend.mockRejectedValueOnce(new Error('ValidationException: Index not found'));
      // Second call (scan fallback) succeeds
      mockSend.mockResolvedValueOnce({ Items: [narrativeWithBp] });

      const result = await service.getNarrativesByBusinessPlan('bp-001');

      expect(result).toEqual([narrativeWithBp]);
      expect(mockSend).toHaveBeenCalledTimes(2);
    });

    it('should fallback to scan when ResourceNotFoundException occurs', async () => {
      mockSend.mockRejectedValueOnce(new Error('ResourceNotFoundException'));
      mockSend.mockResolvedValueOnce({ Items: [] });

      const result = await service.getNarrativesByBusinessPlan('bp-001');

      expect(result).toEqual([]);
    });

    it('should fallback to scan when Index error occurs', async () => {
      mockSend.mockRejectedValueOnce(new Error('Index does not exist'));
      mockSend.mockResolvedValueOnce({ Items: [] });

      const result = await service.getNarrativesByBusinessPlan('bp-001');

      expect(result).toEqual([]);
    });

    it('should throw for non-index related errors', async () => {
      mockSend.mockRejectedValue(new Error('Access denied'));

      await expect(service.getNarrativesByBusinessPlan('bp-001'))
        .rejects.toThrow('Impossible de récupérer les narratives: Access denied');
    });

    it('should handle unknown errors', async () => {
      mockSend.mockRejectedValue('some string error');

      await expect(service.getNarrativesByBusinessPlan('bp-001'))
        .rejects.toThrow('Impossible de récupérer les narratives: Erreur inconnue');
    });
  });

  describe('scanNarrativesByBusinessPlan (fallback)', () => {
    it('should return empty array when scan fallback also fails', async () => {
      // First call (query) throws index error
      mockSend.mockRejectedValueOnce(new Error('ValidationException'));
      // Second call (scan fallback) also fails
      mockSend.mockRejectedValueOnce(new Error('Scan failed'));

      const result = await service.getNarrativesByBusinessPlan('bp-001');

      expect(result).toEqual([]);
    });

    it('should scan with correct filter expression', async () => {
      const narrativeWithBp = { ...mockNarrative, businessPlanId: 'bp-scan' };
      mockSend.mockRejectedValueOnce(new Error('ValidationException'));
      mockSend.mockResolvedValueOnce({ Items: [narrativeWithBp] });

      const result = await service.getNarrativesByBusinessPlan('bp-scan');

      expect(result).toEqual([narrativeWithBp]);
      // Verify the scan command params
      expect(mockSend).toHaveBeenCalledTimes(2);
      expect(mockSend).toHaveBeenLastCalledWith(
        expect.objectContaining({
          params: {
            TableName: 'TestNarrativesTable',
            FilterExpression: 'businessPlanId = :businessPlanId',
            ExpressionAttributeValues: {
              ':businessPlanId': 'bp-scan',
            },
          },
        })
      );
    });

    it('should return empty array when scan returns undefined Items', async () => {
      mockSend.mockRejectedValueOnce(new Error('ValidationException'));
      mockSend.mockResolvedValueOnce({ Items: undefined });

      const result = await service.getNarrativesByBusinessPlan('bp-001');

      expect(result).toEqual([]);
    });
  });

  describe('validateNarrative with businessPlanId', () => {
    it('should validate narrative with businessPlanId only', async () => {
      const validNarrative = {
        ...mockNarrative,
        solutionMatrixId: undefined,
        cvpId: undefined,
        businessPlanId: 'bp-123',
      };
      mockSend.mockResolvedValue({});

      await expect(service.storeNarrative(validNarrative)).resolves.not.toThrow();
    });

    it('should reject narrative without any association (no solutionMatrixId, cvpId, or businessPlanId)', async () => {
      const invalidNarrative = {
        ...mockNarrative,
        solutionMatrixId: undefined,
        cvpId: undefined,
        businessPlanId: undefined,
      };

      await expect(service.storeNarrative(invalidNarrative))
        .rejects.toThrow('Le narrative doit être associé à une matrice de solutions ou à un CVP');
    });
  });

  describe('getNarrativeVersions - unknown error', () => {
    it('should handle unknown (non-Error) errors', async () => {
      mockSend.mockRejectedValue('string error');

      await expect(service.getNarrativeVersions('narrative-123'))
        .rejects.toThrow('Impossible de récupérer les versions du narrative: Erreur inconnue');
    });
  });

  describe('getNarrativesBySolutionMatrix - unknown error', () => {
    it('should handle unknown (non-Error) errors', async () => {
      mockSend.mockRejectedValue('string error');

      await expect(service.getNarrativesBySolutionMatrix('matrix-456'))
        .rejects.toThrow('Impossible de récupérer les narratives: Erreur inconnue');
    });
  });

  describe('getNarrativesByCvp - unknown error', () => {
    it('should handle unknown (non-Error) errors', async () => {
      mockSend.mockRejectedValue('string error');

      await expect(service.getNarrativesByCvp('cvp-789'))
        .rejects.toThrow('Impossible de récupérer les narratives: Erreur inconnue');
    });
  });

  describe('updateNarrative - unknown error', () => {
    it('should handle unknown (non-Error) errors', async () => {
      mockSend.mockRejectedValue('string error');

      await expect(service.updateNarrative('narrative-123', 'content', 'user'))
        .rejects.toThrow('Impossible de mettre à jour le narrative');
    });
  });

  describe('deleteNarrative - unknown error', () => {
    it('should handle unknown (non-Error) errors', async () => {
      mockSend.mockRejectedValue('string error');

      await expect(service.deleteNarrative('narrative-123'))
        .rejects.toThrow('Impossible de supprimer le narrative');
    });
  });
});