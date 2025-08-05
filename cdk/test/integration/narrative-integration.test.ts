import { DynamoDBClient } from '@aws-sdk/client-dynamodb';
import { DynamoDBDocumentClient, PutCommand, GetCommand, QueryCommand, DeleteCommand } from '@aws-sdk/lib-dynamodb';
import { NarrativeStorageService } from '../../src/domains/narratives/services/narrative-storage.service';
import { ValidationService } from '../../src/domains/narratives/services/validation.service';
import type { Narrative } from '../../src/domains/narratives/types/narrative.types';

// Mock AWS clients
jest.mock('@aws-sdk/client-dynamodb');
jest.mock('@aws-sdk/lib-dynamodb');

// Mock source data service
jest.mock('../../src/domains/narratives/services/source-data.service', () => ({
  sourceDataService: {
    getSourceData: jest.fn(),
    isSourceDataComplete: jest.fn(),
    isRoadmapComplete: jest.fn()
  }
}));

describe('Narrative Integration Tests', () => {
  let mockDynamoDb: jest.Mocked<DynamoDBDocumentClient>;
  let narrativeStorageService: NarrativeStorageService;
  let validationService: ValidationService;

  beforeEach(() => {
    // Set up environment variables
    process.env.NARRATIVES_TABLE_NAME = 'TestNarrativesTable';

    // Mock DynamoDB client
    mockDynamoDb = {
      send: jest.fn()
    } as any;

    (DynamoDBDocumentClient.from as jest.Mock).mockReturnValue(mockDynamoDb);

    // Initialize services
    narrativeStorageService = new NarrativeStorageService();
    validationService = new ValidationService();
  });

  afterEach(() => {
    jest.clearAllMocks();
    delete process.env.NARRATIVES_TABLE_NAME;
  });

  describe('Service Integration Tests', () => {
    it('should integrate narrative storage with DynamoDB successfully', async () => {
      const testNarrative: Narrative = {
        id: 'narrative-123',
        version: 1,
        solutionMatrixId: 'matrix-456',
        content: '# Test Narrative\n\nThis is a test narrative for integration testing.',
        createdAt: '2024-01-01T00:00:00.000Z',
        updatedAt: '2024-01-01T00:00:00.000Z',
        createdBy: 'user-789',
        isGenerated: true
      };

      // Mock DynamoDB operations
      mockDynamoDb.send.mockImplementation((command) => {
        if (command instanceof PutCommand) {
          return Promise.resolve({});
        } else if (command instanceof GetCommand) {
          return Promise.resolve({ Item: testNarrative });
        }
        return Promise.resolve({});
      });

      // Test storage
      await narrativeStorageService.storeNarrative(testNarrative);
      expect(mockDynamoDb.send).toHaveBeenCalledWith(expect.any(PutCommand));

      // Test retrieval
      const retrieved = await narrativeStorageService.getNarrative('narrative-123', 1);
      expect(mockDynamoDb.send).toHaveBeenCalledWith(expect.any(GetCommand));
      expect(retrieved).toEqual(testNarrative);
    });

    it('should handle narrative queries by source correctly', async () => {
      const narratives = [
        {
          id: 'narrative-123',
          version: 1,
          solutionMatrixId: 'matrix-456',
          content: '# Narrative v1',
          createdAt: '2024-01-01T00:00:00.000Z',
          updatedAt: '2024-01-01T00:00:00.000Z',
          createdBy: 'user-789',
          isGenerated: true
        },
        {
          id: 'narrative-123',
          version: 2,
          solutionMatrixId: 'matrix-456',
          content: '# Narrative v2',
          createdAt: '2024-01-02T00:00:00.000Z',
          updatedAt: '2024-01-02T00:00:00.000Z',
          createdBy: 'user-789',
          isGenerated: false
        }
      ];

      // Mock DynamoDB query
      mockDynamoDb.send.mockImplementation((command) => {
        if (command instanceof QueryCommand) {
          return Promise.resolve({ Items: narratives });
        }
        return Promise.resolve({});
      });

      // Test query by solution matrix
      const result = await narrativeStorageService.getNarrativesBySolutionMatrix('matrix-456');
      expect(mockDynamoDb.send).toHaveBeenCalledWith(expect.any(QueryCommand));
      expect(result).toEqual(narratives);
    });
  });

  describe('Data Persistence Integration', () => {
    it('should handle narrative deletion workflow', async () => {
      const narrativeId = 'narrative-123';
      const versions = [
        { id: narrativeId, version: 1 },
        { id: narrativeId, version: 2 }
      ];

      // Mock DynamoDB operations
      mockDynamoDb.send.mockImplementation((command) => {
        if (command instanceof QueryCommand) {
          return Promise.resolve({ Items: versions });
        } else if (command instanceof DeleteCommand) {
          return Promise.resolve({});
        }
        return Promise.resolve({});
      });

      // Delete narrative
      await narrativeStorageService.deleteNarrative(narrativeId);

      // Verify deletion workflow
      expect(mockDynamoDb.send).toHaveBeenCalledWith(expect.any(QueryCommand));
      
      // Should delete both versions
      const deleteCommands = (mockDynamoDb.send as jest.Mock).mock.calls
        .filter(call => call[0] instanceof DeleteCommand);
      expect(deleteCommands).toHaveLength(2);
    });
  });

  describe('Error Handling Integration', () => {
    it('should handle DynamoDB service errors gracefully', async () => {
      // Mock DynamoDB error
      mockDynamoDb.send.mockImplementation(() => {
        throw new Error('DynamoDB service unavailable');
      });

      const testNarrative: Narrative = {
        id: 'narrative-123',
        version: 1,
        solutionMatrixId: 'matrix-456',
        content: '# Test Narrative',
        createdAt: '2024-01-01T00:00:00.000Z',
        updatedAt: '2024-01-01T00:00:00.000Z',
        createdBy: 'user-789',
        isGenerated: true
      };

      // Execute and expect error
      await expect(narrativeStorageService.storeNarrative(testNarrative))
        .rejects.toThrow('DynamoDB service unavailable');

      // Verify DynamoDB was called
      expect(mockDynamoDb.send).toHaveBeenCalled();
    });
  });

  describe('Validation Integration', () => {
    it('should validate source data correctly', async () => {
      // Mock source data service pour retourner des données valides
      const { sourceDataService } = require('../../src/domains/narratives/services/source-data.service');
      
      const mockSourceData = {
        id: 'matrix-123',
        name: 'Test Matrix',
        roadmap: {
          workstreams: [
            {
              id: 'ws-1',
              name: 'Test Workstream',
              activities: [{ id: 'act-1', name: 'Test Activity' }]
            }
          ]
        }
      };

      sourceDataService.getSourceData.mockResolvedValue(mockSourceData);
      sourceDataService.isSourceDataComplete.mockReturnValue(true);
      sourceDataService.isRoadmapComplete.mockReturnValue(true);

      // Test valid source types
      const validResult = await validationService.validateSourceData('solution-matrix', 'matrix-123');
      expect(validResult.isValid).toBe(true);

      const validCvpResult = await validationService.validateSourceData('cvp', 'cvp-456');
      expect(validCvpResult.isValid).toBe(true);

      // Test invalid source type
      const invalidResult = await validationService.validateSourceData('invalid-type', 'test-123');
      expect(invalidResult.isValid).toBe(false);
    });
  });

  describe('Performance Integration', () => {
    it('should handle large narrative content correctly', async () => {
      // Create large content
      const largeContent = 'a'.repeat(4000); // 4KB content
      const largeNarrative: Narrative = {
        id: 'narrative-large',
        version: 1,
        solutionMatrixId: 'matrix-456',
        content: `# Large Narrative\n\n${largeContent}`,
        createdAt: '2024-01-01T00:00:00.000Z',
        updatedAt: '2024-01-01T00:00:00.000Z',
        createdBy: 'user-789',
        isGenerated: true
      };

      // Mock DynamoDB operations
      mockDynamoDb.send.mockImplementation((command) => {
        if (command instanceof PutCommand) {
          return Promise.resolve({});
        } else if (command instanceof GetCommand) {
          return Promise.resolve({ Item: largeNarrative });
        }
        return Promise.resolve({});
      });

      // Store and retrieve large narrative
      await narrativeStorageService.storeNarrative(largeNarrative);
      const retrieved = await narrativeStorageService.getNarrative('narrative-large', 1);

      // Verify large content was handled correctly
      expect(retrieved?.content).toContain(largeContent);
      expect(retrieved?.content.length).toBeGreaterThan(4000);
      expect(mockDynamoDb.send).toHaveBeenCalledWith(expect.any(PutCommand));
      expect(mockDynamoDb.send).toHaveBeenCalledWith(expect.any(GetCommand));
    });

    it('should handle concurrent storage operations', async () => {
      const narrative1: Narrative = {
        id: 'narrative-1',
        version: 1,
        solutionMatrixId: 'matrix-1',
        content: '# Narrative 1',
        createdAt: '2024-01-01T00:00:00.000Z',
        updatedAt: '2024-01-01T00:00:00.000Z',
        createdBy: 'user-789',
        isGenerated: true
      };

      const narrative2: Narrative = {
        id: 'narrative-2',
        version: 1,
        solutionMatrixId: 'matrix-2',
        content: '# Narrative 2',
        createdAt: '2024-01-01T00:00:00.000Z',
        updatedAt: '2024-01-01T00:00:00.000Z',
        createdBy: 'user-789',
        isGenerated: true
      };

      // Mock DynamoDB operations with delay
      mockDynamoDb.send.mockImplementation((command) => {
        if (command instanceof PutCommand) {
          return new Promise(resolve => setTimeout(() => resolve({}), 50));
        }
        return Promise.resolve({});
      });

      // Execute concurrent storage operations
      await Promise.all([
        narrativeStorageService.storeNarrative(narrative1),
        narrativeStorageService.storeNarrative(narrative2)
      ]);

      // Verify both were stored
      const putCommands = (mockDynamoDb.send as jest.Mock).mock.calls
        .filter(call => call[0] instanceof PutCommand);
      expect(putCommands).toHaveLength(2);
    });
  });
});