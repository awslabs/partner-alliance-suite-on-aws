import { beforeAll, beforeEach, describe, expect, it, test, vi } from 'vitest';

/**
 * Tests unitaires pour le service de calcul de completion
 */

import { CompletionCalculatorService } from '../../../src/shared/services/completion-calculator.service';
import { SwotItem, SolutionMatrix, CompletionStatus } from '../../../src/shared/types/index';

// Mock du createRepository avec factory function
vi.mock('../../../src/shared/infrastructure/dynamodb-client', () => {
  const mockSwotRepository = {
    queryByIndex: vi.fn()
  };

  const mockMatrixRepository = {
    queryByIndex: vi.fn()
  };

  const mockNarrativeRepository = {
    queryByIndex: vi.fn()
  };

  return {
    createRepository: vi.fn().mockImplementation((tableName: string) => {
      if (tableName === 'SwotTable') return mockSwotRepository;
      if (tableName === 'SolutionMatrixTable') return mockMatrixRepository;
      if (tableName === 'NarrativesTable') return mockNarrativeRepository;
      return mockSwotRepository; // Default fallback
    }),
    // Export the mocks so we can access them in tests
    __mockSwotRepository: mockSwotRepository,
    __mockMatrixRepository: mockMatrixRepository,
    __mockNarrativeRepository: mockNarrativeRepository
  };
});

// Import the mocked module to access the mock repositories
const mockModule = require('../../../src/shared/infrastructure/dynamodb-client');
const mockSwotRepository = mockModule.__mockSwotRepository;
const mockMatrixRepository = mockModule.__mockMatrixRepository;
const mockNarrativeRepository = mockModule.__mockNarrativeRepository;

describe('CompletionCalculatorService', () => {
  let service: CompletionCalculatorService;
  const businessPlanId = 'test-business-plan-id';

  beforeAll(() => {
    // Set up environment variables for the test
    process.env.SWOT_TABLE_NAME = 'SwotTable';
    process.env.SOLUTION_MATRIX_TABLE_NAME = 'SolutionMatrixTable';
    process.env.NARRATIVES_TABLE_NAME = 'NarrativesTable';
  });

  beforeEach(() => {
    service = new CompletionCalculatorService();
    vi.clearAllMocks();
  });

  describe('calculateCompletionStatus', () => {
    it('should calculate completion status for a business plan with complete SWOT', async () => {
      // Arrange
      const swotItems: SwotItem[] = [
        { id: '1', businessPlanId, category: 'strengths', title: 'Force 1', description: 'Desc', actionPlan: 'Plan', position: { x: 0, y: 0 }, createdAt: new Date().toISOString(), updatedAt: new Date().toISOString() },
        { id: '2', businessPlanId, category: 'weaknesses', title: 'Faiblesse 1', description: 'Desc', actionPlan: 'Plan', position: { x: 0, y: 0 }, createdAt: new Date().toISOString(), updatedAt: new Date().toISOString() },
        { id: '3', businessPlanId, category: 'opportunities', title: 'Opportunité 1', description: 'Desc', actionPlan: 'Plan', position: { x: 0, y: 0 }, createdAt: new Date().toISOString(), updatedAt: new Date().toISOString() },
        { id: '4', businessPlanId, category: 'threats', title: 'Menace 1', description: 'Desc', actionPlan: 'Plan', position: { x: 0, y: 0 }, createdAt: new Date().toISOString(), updatedAt: new Date().toISOString() }
      ];

      const matrix: SolutionMatrix = {
        id: 'matrix-1',
        businessPlanId,
        name: 'Test Matrix',
        description: 'Test',
        verticals: ['V1'],
        horizontals: ['H1'],
        cells: [[]],
        status: 'published',
        version: 1,
        roadmap: {
          startQuarter: 'Q1 2024',
          endQuarter: 'Q4 2024',
          workstreams: [],
          createdAt: new Date().toISOString(),
          updatedAt: new Date().toISOString(),
          createdBy: 'test',
          updatedBy: 'test'
        },
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString()
      };

      const narratives = [{ id: 'narrative-1', businessPlanId, content: 'Test narrative' }];

      mockSwotRepository.queryByIndex.mockResolvedValue(swotItems);
      mockMatrixRepository.queryByIndex.mockResolvedValue([matrix]);
      mockNarrativeRepository.queryByIndex.mockResolvedValue(narratives);

      // Act
      const result = await service.calculateCompletionStatus(businessPlanId);

      // Assert
      expect(result.swot.status).toBe('complete');
      expect(result.swot.count).toBe(4);
      expect(result.swot.details.strengths).toBe(1);
      expect(result.swot.details.weaknesses).toBe(1);
      expect(result.swot.details.opportunities).toBe(1);
      expect(result.swot.details.threats).toBe(1);

      expect(result.matrix.status).toBe('present');
      expect(result.matrix.id).toBe('matrix-1');

      expect(result.roadmap.status).toBe('present');
      expect(result.roadmap.id).toBe('matrix-1');

      expect(result.narrative.status).toBe('present');
      expect(result.narrative.count).toBe(1);

      expect(result.overall.score).toBe(4);
      expect(result.overall.percentage).toBe(100);
    });

    it('should calculate completion status for a business plan with partial SWOT', async () => {
      // Arrange
      const swotItems: SwotItem[] = [
        { id: '1', businessPlanId, category: 'strengths', title: 'Force 1', description: 'Desc', actionPlan: 'Plan', position: { x: 0, y: 0 }, createdAt: new Date().toISOString(), updatedAt: new Date().toISOString() },
        { id: '2', businessPlanId, category: 'strengths', title: 'Force 2', description: 'Desc', actionPlan: 'Plan', position: { x: 0, y: 0 }, createdAt: new Date().toISOString(), updatedAt: new Date().toISOString() },
        { id: '3', businessPlanId, category: 'weaknesses', title: 'Faiblesse 1', description: 'Desc', actionPlan: 'Plan', position: { x: 0, y: 0 }, createdAt: new Date().toISOString(), updatedAt: new Date().toISOString() }
      ];

      mockSwotRepository.queryByIndex.mockResolvedValue(swotItems);
      mockMatrixRepository.queryByIndex.mockResolvedValue([]);
      mockNarrativeRepository.queryByIndex.mockResolvedValue([]);

      // Act
      const result = await service.calculateCompletionStatus(businessPlanId);

      // Assert
      expect(result.swot.status).toBe('partial');
      expect(result.swot.count).toBe(3);
      expect(result.swot.details.strengths).toBe(2);
      expect(result.swot.details.weaknesses).toBe(1);
      expect(result.swot.details.opportunities).toBe(0);
      expect(result.swot.details.threats).toBe(0);

      expect(result.matrix.status).toBe('absent');
      expect(result.roadmap.status).toBe('absent');
      expect(result.narrative.status).toBe('absent');

      expect(result.overall.score).toBe(0);
      expect(result.overall.percentage).toBe(0);
    });

    it('should calculate completion status for an empty business plan', async () => {
      // Arrange
      mockSwotRepository.queryByIndex.mockResolvedValue([]);
      mockMatrixRepository.queryByIndex.mockResolvedValue([]);
      mockNarrativeRepository.queryByIndex.mockResolvedValue([]);

      // Act
      const result = await service.calculateCompletionStatus(businessPlanId);

      // Assert
      expect(result.swot.status).toBe('empty');
      expect(result.swot.count).toBe(0);
      expect(result.matrix.status).toBe('absent');
      expect(result.roadmap.status).toBe('absent');
      expect(result.narrative.status).toBe('absent');
      expect(result.overall.score).toBe(0);
      expect(result.overall.percentage).toBe(0);
    });

    it('should handle matrix without roadmap', async () => {
      // Arrange
      const matrix: SolutionMatrix = {
        id: 'matrix-1',
        businessPlanId,
        name: 'Test Matrix',
        description: 'Test',
        verticals: ['V1'],
        horizontals: ['H1'],
        cells: [[]],
        status: 'published',
        version: 1,
        // roadmap is undefined
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString()
      };

      mockSwotRepository.queryByIndex.mockResolvedValue([]);
      mockMatrixRepository.queryByIndex.mockResolvedValue([matrix]);
      mockNarrativeRepository.queryByIndex.mockResolvedValue([]);

      // Act
      const result = await service.calculateCompletionStatus(businessPlanId);

      // Assert
      expect(result.matrix.status).toBe('present');
      expect(result.roadmap.status).toBe('absent');
      expect(result.overall.score).toBe(1); // Only matrix is present
    });

    it('should handle errors gracefully', async () => {
      // Arrange
      mockSwotRepository.queryByIndex.mockRejectedValue(new Error('Database error'));
      mockMatrixRepository.queryByIndex.mockRejectedValue(new Error('Database error'));
      mockNarrativeRepository.queryByIndex.mockRejectedValue(new Error('Database error'));

      // Act
      const result = await service.calculateCompletionStatus(businessPlanId);

      // Assert
      expect(result.swot.status).toBe('empty');
      expect(result.matrix.status).toBe('absent');
      expect(result.roadmap.status).toBe('absent');
      expect(result.narrative.status).toBe('absent');
      expect(result.overall.score).toBe(0);
    });
  });

  describe('calculateBulkCompletionStatus', () => {
    it('should calculate completion status for multiple business plans', async () => {
      // Arrange
      const businessPlanIds = ['bp-1', 'bp-2'];
      
      const bp1SwotItems: SwotItem[] = [
        { id: '1', businessPlanId: 'bp-1', category: 'strengths', title: 'Force 1', description: 'Desc', actionPlan: 'Plan', position: { x: 0, y: 0 }, createdAt: new Date().toISOString(), updatedAt: new Date().toISOString() },
        { id: '2', businessPlanId: 'bp-1', category: 'weaknesses', title: 'Faiblesse 1', description: 'Desc', actionPlan: 'Plan', position: { x: 0, y: 0 }, createdAt: new Date().toISOString(), updatedAt: new Date().toISOString() },
        { id: '3', businessPlanId: 'bp-1', category: 'opportunities', title: 'Opportunité 1', description: 'Desc', actionPlan: 'Plan', position: { x: 0, y: 0 }, createdAt: new Date().toISOString(), updatedAt: new Date().toISOString() },
        { id: '4', businessPlanId: 'bp-1', category: 'threats', title: 'Menace 1', description: 'Desc', actionPlan: 'Plan', position: { x: 0, y: 0 }, createdAt: new Date().toISOString(), updatedAt: new Date().toISOString() }
      ];

      const bp2SwotItems: SwotItem[] = [
        { id: '5', businessPlanId: 'bp-2', category: 'strengths', title: 'Force 2', description: 'Desc', actionPlan: 'Plan', position: { x: 0, y: 0 }, createdAt: new Date().toISOString(), updatedAt: new Date().toISOString() }
      ];

      // Mock les appels de repository pour chaque Business Plan
      mockSwotRepository.queryByIndex
        .mockResolvedValueOnce(bp1SwotItems)  // Premier appel pour bp-1
        .mockResolvedValueOnce(bp2SwotItems); // Deuxième appel pour bp-2

      mockMatrixRepository.queryByIndex
        .mockResolvedValueOnce([])  // Premier appel pour bp-1
        .mockResolvedValueOnce([]); // Deuxième appel pour bp-2

      mockNarrativeRepository.queryByIndex
        .mockResolvedValueOnce([])  // Premier appel pour bp-1
        .mockResolvedValueOnce([]); // Deuxième appel pour bp-2

      // Act
      const result = await service.calculateBulkCompletionStatus(businessPlanIds);

      // Assert
      expect(result.size).toBe(2);
      
      const bp1Status = result.get('bp-1')!;
      expect(bp1Status.swot.status).toBe('complete');
      expect(bp1Status.swot.count).toBe(4);
      
      const bp2Status = result.get('bp-2')!;
      expect(bp2Status.swot.status).toBe('partial');
      expect(bp2Status.swot.count).toBe(1);
    });

    it('should handle empty business plan list', async () => {
      // Act
      const result = await service.calculateBulkCompletionStatus([]);

      // Assert
      expect(result.size).toBe(0);
    });
  });

  describe('SWOT status calculation edge cases', () => {
    it('should correctly identify complete SWOT with multiple items per category', async () => {
      // Arrange
      const swotItems: SwotItem[] = [
        { id: '1', businessPlanId, category: 'strengths', title: 'Force 1', description: 'Desc', actionPlan: 'Plan', position: { x: 0, y: 0 }, createdAt: new Date().toISOString(), updatedAt: new Date().toISOString() },
        { id: '2', businessPlanId, category: 'strengths', title: 'Force 2', description: 'Desc', actionPlan: 'Plan', position: { x: 0, y: 0 }, createdAt: new Date().toISOString(), updatedAt: new Date().toISOString() },
        { id: '3', businessPlanId, category: 'weaknesses', title: 'Faiblesse 1', description: 'Desc', actionPlan: 'Plan', position: { x: 0, y: 0 }, createdAt: new Date().toISOString(), updatedAt: new Date().toISOString() },
        { id: '4', businessPlanId, category: 'opportunities', title: 'Opportunité 1', description: 'Desc', actionPlan: 'Plan', position: { x: 0, y: 0 }, createdAt: new Date().toISOString(), updatedAt: new Date().toISOString() },
        { id: '5', businessPlanId, category: 'opportunities', title: 'Opportunité 2', description: 'Desc', actionPlan: 'Plan', position: { x: 0, y: 0 }, createdAt: new Date().toISOString(), updatedAt: new Date().toISOString() },
        { id: '6', businessPlanId, category: 'threats', title: 'Menace 1', description: 'Desc', actionPlan: 'Plan', position: { x: 0, y: 0 }, createdAt: new Date().toISOString(), updatedAt: new Date().toISOString() }
      ];

      mockSwotRepository.queryByIndex.mockResolvedValue(swotItems);
      mockMatrixRepository.queryByIndex.mockResolvedValue([]);
      mockNarrativeRepository.queryByIndex.mockResolvedValue([]);

      // Act
      const result = await service.calculateCompletionStatus(businessPlanId);

      // Assert
      expect(result.swot.status).toBe('complete');
      expect(result.swot.count).toBe(6);
      expect(result.swot.details.strengths).toBe(2);
      expect(result.swot.details.weaknesses).toBe(1);
      expect(result.swot.details.opportunities).toBe(2);
      expect(result.swot.details.threats).toBe(1);
    });

    it('should correctly calculate overall score with partial completion', async () => {
      // Arrange - SWOT complete, matrix present, no roadmap, no narrative
      const swotItems: SwotItem[] = [
        { id: '1', businessPlanId, category: 'strengths', title: 'Force 1', description: 'Desc', actionPlan: 'Plan', position: { x: 0, y: 0 }, createdAt: new Date().toISOString(), updatedAt: new Date().toISOString() },
        { id: '2', businessPlanId, category: 'weaknesses', title: 'Faiblesse 1', description: 'Desc', actionPlan: 'Plan', position: { x: 0, y: 0 }, createdAt: new Date().toISOString(), updatedAt: new Date().toISOString() },
        { id: '3', businessPlanId, category: 'opportunities', title: 'Opportunité 1', description: 'Desc', actionPlan: 'Plan', position: { x: 0, y: 0 }, createdAt: new Date().toISOString(), updatedAt: new Date().toISOString() },
        { id: '4', businessPlanId, category: 'threats', title: 'Menace 1', description: 'Desc', actionPlan: 'Plan', position: { x: 0, y: 0 }, createdAt: new Date().toISOString(), updatedAt: new Date().toISOString() }
      ];

      const matrix: SolutionMatrix = {
        id: 'matrix-1',
        businessPlanId,
        name: 'Test Matrix',
        description: 'Test',
        verticals: ['V1'],
        horizontals: ['H1'],
        cells: [[]],
        status: 'published',
        version: 1,
        // No roadmap
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString()
      };

      mockSwotRepository.queryByIndex.mockResolvedValue(swotItems);
      mockMatrixRepository.queryByIndex.mockResolvedValue([matrix]);
      mockNarrativeRepository.queryByIndex.mockResolvedValue([]);

      // Act
      const result = await service.calculateCompletionStatus(businessPlanId);

      // Assert
      expect(result.overall.score).toBe(2); // SWOT complete + matrix present
      expect(result.overall.percentage).toBe(50);
    });

    it('should handle SWOT with only one category filled', async () => {
      // Arrange
      const swotItems: SwotItem[] = [
        { id: '1', businessPlanId, category: 'strengths', title: 'Force 1', description: 'Desc', actionPlan: 'Plan', position: { x: 0, y: 0 }, createdAt: new Date().toISOString(), updatedAt: new Date().toISOString() },
        { id: '2', businessPlanId, category: 'strengths', title: 'Force 2', description: 'Desc', actionPlan: 'Plan', position: { x: 0, y: 0 }, createdAt: new Date().toISOString(), updatedAt: new Date().toISOString() },
        { id: '3', businessPlanId, category: 'strengths', title: 'Force 3', description: 'Desc', actionPlan: 'Plan', position: { x: 0, y: 0 }, createdAt: new Date().toISOString(), updatedAt: new Date().toISOString() }
      ];

      mockSwotRepository.queryByIndex.mockResolvedValue(swotItems);
      mockMatrixRepository.queryByIndex.mockResolvedValue([]);
      mockNarrativeRepository.queryByIndex.mockResolvedValue([]);

      // Act
      const result = await service.calculateCompletionStatus(businessPlanId);

      // Assert
      expect(result.swot.status).toBe('partial');
      expect(result.swot.count).toBe(3);
      expect(result.swot.details.strengths).toBe(3);
      expect(result.swot.details.weaknesses).toBe(0);
      expect(result.swot.details.opportunities).toBe(0);
      expect(result.swot.details.threats).toBe(0);
    });

    it('should handle matrix with roadmap correctly', async () => {
      // Arrange
      const matrix: SolutionMatrix = {
        id: 'matrix-1',
        businessPlanId,
        name: 'Test Matrix',
        description: 'Test',
        verticals: ['V1'],
        horizontals: ['H1'],
        cells: [[]],
        status: 'published',
        version: 1,
        roadmap: {
          startQuarter: 'Q1 2024',
          endQuarter: 'Q4 2024',
          workstreams: [{
            id: 'ws-1',
            name: 'BUILD',
            color: '#3B82F6',
            activities: [],
            milestones: [],
            order: 1
          }],
          createdAt: new Date().toISOString(),
          updatedAt: new Date().toISOString(),
          createdBy: 'test',
          updatedBy: 'test'
        },
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString()
      };

      mockSwotRepository.queryByIndex.mockResolvedValue([]);
      mockMatrixRepository.queryByIndex.mockResolvedValue([matrix]);
      mockNarrativeRepository.queryByIndex.mockResolvedValue([]);

      // Act
      const result = await service.calculateCompletionStatus(businessPlanId);

      // Assert
      expect(result.matrix.status).toBe('present');
      expect(result.roadmap.status).toBe('present');
      expect(result.overall.score).toBe(2); // Matrix + roadmap present
    });
  });

  describe('Bulk calculation optimization tests', () => {
    it('should handle large number of business plans efficiently', async () => {
      // Arrange
      const businessPlanIds = Array.from({ length: 10 }, (_, i) => `bp-${i + 1}`);
      
      // Mock repository calls to return empty arrays for all business plans
      mockSwotRepository.queryByIndex.mockImplementation(() => Promise.resolve([]));
      mockMatrixRepository.queryByIndex.mockImplementation(() => Promise.resolve([]));
      mockNarrativeRepository.queryByIndex.mockImplementation(() => Promise.resolve([]));

      const startTime = Date.now();

      // Act
      const result = await service.calculateBulkCompletionStatus(businessPlanIds);

      const endTime = Date.now();
      const executionTime = endTime - startTime;

      // Assert
      expect(result.size).toBe(10);
      expect(executionTime).toBeLessThan(1000); // Should complete in less than 1 second
      
      // Verify all business plans have empty status
      businessPlanIds.forEach(id => {
        const status = result.get(id)!;
        expect(status.swot.status).toBe('empty');
        expect(status.matrix.status).toBe('absent');
        expect(status.roadmap.status).toBe('absent');
        expect(status.narrative.status).toBe('absent');
        expect(status.overall.score).toBe(0);
      });
    });

    it('should handle mixed completion statuses in bulk calculation', async () => {
      // Arrange
      const businessPlanIds = ['bp-complete', 'bp-partial', 'bp-empty'];
      
      const completeSwotItems: SwotItem[] = [
        { id: '1', businessPlanId: 'bp-complete', category: 'strengths', title: 'Force 1', description: 'Desc', actionPlan: 'Plan', position: { x: 0, y: 0 }, createdAt: new Date().toISOString(), updatedAt: new Date().toISOString() },
        { id: '2', businessPlanId: 'bp-complete', category: 'weaknesses', title: 'Faiblesse 1', description: 'Desc', actionPlan: 'Plan', position: { x: 0, y: 0 }, createdAt: new Date().toISOString(), updatedAt: new Date().toISOString() },
        { id: '3', businessPlanId: 'bp-complete', category: 'opportunities', title: 'Opportunité 1', description: 'Desc', actionPlan: 'Plan', position: { x: 0, y: 0 }, createdAt: new Date().toISOString(), updatedAt: new Date().toISOString() },
        { id: '4', businessPlanId: 'bp-complete', category: 'threats', title: 'Menace 1', description: 'Desc', actionPlan: 'Plan', position: { x: 0, y: 0 }, createdAt: new Date().toISOString(), updatedAt: new Date().toISOString() }
      ];

      const partialSwotItems: SwotItem[] = [
        { id: '5', businessPlanId: 'bp-partial', category: 'strengths', title: 'Force 1', description: 'Desc', actionPlan: 'Plan', position: { x: 0, y: 0 }, createdAt: new Date().toISOString(), updatedAt: new Date().toISOString() }
      ];

      const matrix: SolutionMatrix = {
        id: 'matrix-complete',
        businessPlanId: 'bp-complete',
        name: 'Complete Matrix',
        description: 'Test',
        verticals: ['V1'],
        horizontals: ['H1'],
        cells: [[]],
        status: 'published',
        version: 1,
        roadmap: {
          startQuarter: 'Q1 2024',
          endQuarter: 'Q4 2024',
          workstreams: [],
          createdAt: new Date().toISOString(),
          updatedAt: new Date().toISOString(),
          createdBy: 'test',
          updatedBy: 'test'
        },
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString()
      };

      const narratives = [
        { id: 'narrative-complete', businessPlanId: 'bp-complete', content: 'Complete narrative' }
      ];

      // Mock repository calls for each business plan
      mockSwotRepository.queryByIndex
        .mockResolvedValueOnce(completeSwotItems)  // bp-complete
        .mockResolvedValueOnce(partialSwotItems)   // bp-partial
        .mockResolvedValueOnce([]);                // bp-empty

      mockMatrixRepository.queryByIndex
        .mockResolvedValueOnce([matrix])  // bp-complete
        .mockResolvedValueOnce([])        // bp-partial
        .mockResolvedValueOnce([]);       // bp-empty

      mockNarrativeRepository.queryByIndex
        .mockResolvedValueOnce(narratives)  // bp-complete
        .mockResolvedValueOnce([])          // bp-partial
        .mockResolvedValueOnce([]);         // bp-empty

      // Act
      const result = await service.calculateBulkCompletionStatus(businessPlanIds);

      // Assert
      expect(result.size).toBe(3);
      
      // Complete business plan
      const completeStatus = result.get('bp-complete')!;
      expect(completeStatus.swot.status).toBe('complete');
      expect(completeStatus.matrix.status).toBe('present');
      expect(completeStatus.roadmap.status).toBe('present');
      expect(completeStatus.narrative.status).toBe('present');
      expect(completeStatus.overall.score).toBe(4);
      expect(completeStatus.overall.percentage).toBe(100);
      
      // Partial business plan
      const partialStatus = result.get('bp-partial')!;
      expect(partialStatus.swot.status).toBe('partial');
      expect(partialStatus.matrix.status).toBe('absent');
      expect(partialStatus.roadmap.status).toBe('absent');
      expect(partialStatus.narrative.status).toBe('absent');
      expect(partialStatus.overall.score).toBe(0);
      expect(partialStatus.overall.percentage).toBe(0);
      
      // Empty business plan
      const emptyStatus = result.get('bp-empty')!;
      expect(emptyStatus.swot.status).toBe('empty');
      expect(emptyStatus.matrix.status).toBe('absent');
      expect(emptyStatus.roadmap.status).toBe('absent');
      expect(emptyStatus.narrative.status).toBe('absent');
      expect(emptyStatus.overall.score).toBe(0);
      expect(emptyStatus.overall.percentage).toBe(0);
    });

    it('should handle errors in bulk calculation gracefully', async () => {
      // Arrange
      const businessPlanIds = ['bp-error-1', 'bp-success-2'];
      
      const successSwotItems: SwotItem[] = [
        { id: '1', businessPlanId: 'bp-success-2', category: 'strengths', title: 'Force 1', description: 'Desc', actionPlan: 'Plan', position: { x: 0, y: 0 }, createdAt: new Date().toISOString(), updatedAt: new Date().toISOString() }
      ];

      // Mock repository calls - first call fails, second succeeds
      mockSwotRepository.queryByIndex
        .mockRejectedValueOnce(new Error('Database error for bp-error-1'))
        .mockResolvedValueOnce(successSwotItems);

      mockMatrixRepository.queryByIndex
        .mockRejectedValueOnce(new Error('Database error for bp-error-1'))
        .mockResolvedValueOnce([]);

      mockNarrativeRepository.queryByIndex
        .mockRejectedValueOnce(new Error('Database error for bp-error-1'))
        .mockResolvedValueOnce([]);

      // Act
      const result = await service.calculateBulkCompletionStatus(businessPlanIds);

      // Assert
      expect(result.size).toBe(2);
      
      // Error business plan should have empty status
      const errorStatus = result.get('bp-error-1')!;
      expect(errorStatus.swot.status).toBe('empty');
      expect(errorStatus.matrix.status).toBe('absent');
      expect(errorStatus.roadmap.status).toBe('absent');
      expect(errorStatus.narrative.status).toBe('absent');
      expect(errorStatus.overall.score).toBe(0);
      
      // Success business plan should have correct status
      const successStatus = result.get('bp-success-2')!;
      expect(successStatus.swot.status).toBe('partial');
      expect(successStatus.swot.count).toBe(1);
    });
  });

  describe('Performance and edge case tests', () => {
    it('should handle multiple narratives correctly', async () => {
      // Arrange
      const narratives = [
        { id: 'narrative-1', businessPlanId, content: 'First narrative' },
        { id: 'narrative-2', businessPlanId, content: 'Second narrative' },
        { id: 'narrative-3', businessPlanId, content: 'Third narrative' }
      ];

      mockSwotRepository.queryByIndex.mockResolvedValue([]);
      mockMatrixRepository.queryByIndex.mockResolvedValue([]);
      mockNarrativeRepository.queryByIndex.mockResolvedValue(narratives);

      // Act
      const result = await service.calculateCompletionStatus(businessPlanId);

      // Assert
      expect(result.narrative.status).toBe('present');
      expect(result.narrative.count).toBe(3);
      expect(result.overall.score).toBe(1); // Only narrative present
    });

    it('should calculate percentage correctly for all possible scores', async () => {
      // Test all possible completion scores (0-4)
      const testCases = [
        { score: 0, expectedPercentage: 0 },
        { score: 1, expectedPercentage: 25 },
        { score: 2, expectedPercentage: 50 },
        { score: 3, expectedPercentage: 75 },
        { score: 4, expectedPercentage: 100 }
      ];

      testCases.forEach(({ score, expectedPercentage }) => {
        const mockStatus: CompletionStatus = {
          swot: { status: score >= 1 ? 'complete' : 'empty', count: 0, details: { strengths: 0, weaknesses: 0, opportunities: 0, threats: 0 } },
          matrix: { status: score >= 2 ? 'present' : 'absent' },
          roadmap: { status: score >= 3 ? 'present' : 'absent' },
          narrative: { status: score >= 4 ? 'present' : 'absent', count: 0 },
          overall: { score: 0, percentage: 0 }
        };

        // Use reflection to access private method
        const calculatedOverall = (service as any).calculateOverallScore(mockStatus);
        
        expect(calculatedOverall.score).toBe(score);
        expect(calculatedOverall.percentage).toBe(expectedPercentage);
      });
    });
  });
});