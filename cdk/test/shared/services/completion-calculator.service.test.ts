import { beforeEach, describe, expect, it, test, vi } from 'vitest';

/**
 * Tests unitaires pour le service de calcul de completion
 */

import { CompletionCalculatorService } from '../../../src/shared/services/completion-calculator.service';
import { SwotItem, SolutionMatrix, CompletionStatus } from '../../../src/shared/types/index';

// Mock du repository
const mockSwotRepository = {
  queryByIndex: vi.fn()
};

const mockMatrixRepository = {
  queryByIndex: vi.fn()
};

const mockNarrativeRepository = {
  queryByIndex: vi.fn()
};

// Mock du createRepository
vi.mock('../../../src/shared/infrastructure/dynamodb-client', () => ({
  createRepository: vi.fn((tableName: string) => {
    if (tableName?.includes('Swot')) return mockSwotRepository;
    if (tableName?.includes('SolutionMatrix')) return mockMatrixRepository;
    if (tableName?.includes('Narratives')) return mockNarrativeRepository;
    return {};
  })
}));

describe('CompletionCalculatorService', () => {
  let service: CompletionCalculatorService;
  const businessPlanId = 'test-business-plan-id';

  beforeEach(() => {
    // Set environment variables for table names
    process.env.SWOT_TABLE_NAME = 'Swot';
    process.env.SOLUTION_MATRIX_TABLE_NAME = 'SolutionMatrix';
    process.env.NARRATIVES_TABLE_NAME = 'Narratives';
    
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

  describe('Cache management', () => {
    it('should use cache when available and not expired', async () => {
      // Arrange
      const swotItems: SwotItem[] = [
        { id: '1', businessPlanId, category: 'strengths', title: 'Force 1', description: 'Desc', actionPlan: 'Plan', position: { x: 0, y: 0 }, createdAt: new Date().toISOString(), updatedAt: new Date().toISOString() }
      ];

      mockSwotRepository.queryByIndex.mockResolvedValue(swotItems);
      mockMatrixRepository.queryByIndex.mockResolvedValue([]);
      mockNarrativeRepository.queryByIndex.mockResolvedValue([]);

      // Act - First call should hit the database
      const result1 = await service.calculateCompletionStatus(businessPlanId);
      
      // Act - Second call should use cache
      const result2 = await service.calculateCompletionStatus(businessPlanId);

      // Assert
      expect(result1).toEqual(result2);
      expect(mockSwotRepository.queryByIndex).toHaveBeenCalledTimes(1); // Only called once due to cache
    });

    it('should bypass cache when useCache is false', async () => {
      // Arrange
      const swotItems: SwotItem[] = [
        { id: '1', businessPlanId, category: 'strengths', title: 'Force 1', description: 'Desc', actionPlan: 'Plan', position: { x: 0, y: 0 }, createdAt: new Date().toISOString(), updatedAt: new Date().toISOString() }
      ];

      mockSwotRepository.queryByIndex.mockResolvedValue(swotItems);
      mockMatrixRepository.queryByIndex.mockResolvedValue([]);
      mockNarrativeRepository.queryByIndex.mockResolvedValue([]);

      // Act - Both calls should hit the database
      await service.calculateCompletionStatus(businessPlanId, false);
      await service.calculateCompletionStatus(businessPlanId, false);

      // Assert
      expect(mockSwotRepository.queryByIndex).toHaveBeenCalledTimes(2); // Called twice, no cache
    });

    it('should invalidate cache for specific business plan', async () => {
      // Arrange
      const swotItems: SwotItem[] = [
        { id: '1', businessPlanId, category: 'strengths', title: 'Force 1', description: 'Desc', actionPlan: 'Plan', position: { x: 0, y: 0 }, createdAt: new Date().toISOString(), updatedAt: new Date().toISOString() }
      ];

      mockSwotRepository.queryByIndex.mockResolvedValue(swotItems);
      mockMatrixRepository.queryByIndex.mockResolvedValue([]);
      mockNarrativeRepository.queryByIndex.mockResolvedValue([]);

      // Act - First call to populate cache
      await service.calculateCompletionStatus(businessPlanId);
      
      // Invalidate cache
      service.invalidateCompletionCache(businessPlanId);
      
      // Second call should hit database again
      await service.calculateCompletionStatus(businessPlanId);

      // Assert
      expect(mockSwotRepository.queryByIndex).toHaveBeenCalledTimes(2); // Called twice due to cache invalidation
    });

    it('should clean expired cache entries', async () => {
      // Arrange - Mock Date.now to control time
      const originalDateNow = Date.now;
      let currentTime = 1000000;
      Date.now = vi.fn(() => currentTime);

      const swotItems: SwotItem[] = [
        { id: '1', businessPlanId, category: 'strengths', title: 'Force 1', description: 'Desc', actionPlan: 'Plan', position: { x: 0, y: 0 }, createdAt: new Date().toISOString(), updatedAt: new Date().toISOString() }
      ];

      mockSwotRepository.queryByIndex.mockResolvedValue(swotItems);
      mockMatrixRepository.queryByIndex.mockResolvedValue([]);
      mockNarrativeRepository.queryByIndex.mockResolvedValue([]);

      // Act - Populate cache
      await service.calculateCompletionStatus(businessPlanId);
      
      // Advance time beyond cache TTL (5 minutes = 300000ms)
      currentTime += 400000;
      
      // Clean expired cache
      service.cleanExpiredCache();
      
      // Next call should hit database again
      await service.calculateCompletionStatus(businessPlanId);

      // Assert
      expect(mockSwotRepository.queryByIndex).toHaveBeenCalledTimes(2); // Called twice due to expired cache

      // Restore original Date.now
      Date.now = originalDateNow;
    });

    it('should provide cache statistics', async () => {
      // Arrange
      const swotItems: SwotItem[] = [
        { id: '1', businessPlanId, category: 'strengths', title: 'Force 1', description: 'Desc', actionPlan: 'Plan', position: { x: 0, y: 0 }, createdAt: new Date().toISOString(), updatedAt: new Date().toISOString() }
      ];

      mockSwotRepository.queryByIndex.mockResolvedValue(swotItems);
      mockMatrixRepository.queryByIndex.mockResolvedValue([]);
      mockNarrativeRepository.queryByIndex.mockResolvedValue([]);

      // Act - Populate cache
      await service.calculateCompletionStatus(businessPlanId);
      
      // Get cache stats
      const stats = service.getCacheStats();

      // Assert
      expect(stats.size).toBe(1);
      expect(stats.entries).toHaveLength(1);
      expect(stats.entries[0].businessPlanId).toBe(businessPlanId);
      expect(typeof stats.entries[0].age).toBe('number');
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
  });

  describe('Error handling in data fetching', () => {
    it('should handle errors when fetching SWOT items', async () => {
      // Arrange
      mockSwotRepository.queryByIndex.mockRejectedValue(new Error('Database error'));
      mockMatrixRepository.queryByIndex.mockResolvedValue([]);
      mockNarrativeRepository.queryByIndex.mockResolvedValue([]);

      // Act
      const result = await service.calculateCompletionStatus(businessPlanId, false);

      // Assert - Should return empty status when SWOT fetch fails
      expect(result.swot.status).toBe('empty');
      expect(result.swot.count).toBe(0);
    });

    it('should handle errors when fetching matrices', async () => {
      // Arrange
      const swotItems: SwotItem[] = [
        { id: '1', businessPlanId, category: 'strengths', title: 'Force 1', description: 'Desc', actionPlan: 'Plan', position: { x: 0, y: 0 }, createdAt: new Date().toISOString(), updatedAt: new Date().toISOString() },
        { id: '2', businessPlanId, category: 'weaknesses', title: 'Faiblesse 1', description: 'Desc', actionPlan: 'Plan', position: { x: 0, y: 0 }, createdAt: new Date().toISOString(), updatedAt: new Date().toISOString() },
        { id: '3', businessPlanId, category: 'opportunities', title: 'Opportunité 1', description: 'Desc', actionPlan: 'Plan', position: { x: 0, y: 0 }, createdAt: new Date().toISOString(), updatedAt: new Date().toISOString() },
        { id: '4', businessPlanId, category: 'threats', title: 'Menace 1', description: 'Desc', actionPlan: 'Plan', position: { x: 0, y: 0 }, createdAt: new Date().toISOString(), updatedAt: new Date().toISOString() }
      ];

      mockSwotRepository.queryByIndex.mockResolvedValue(swotItems);
      mockMatrixRepository.queryByIndex.mockRejectedValue(new Error('Database error'));
      mockNarrativeRepository.queryByIndex.mockResolvedValue([]);

      // Act
      const result = await service.calculateCompletionStatus(businessPlanId, false);

      // Assert - Should still calculate SWOT status even if matrix fetch fails
      expect(result.swot.status).toBe('complete');
      expect(result.matrix.status).toBe('absent');
    });

    it('should handle errors when fetching narratives', async () => {
      // Arrange
      const swotItems: SwotItem[] = [
        { id: '1', businessPlanId, category: 'strengths', title: 'Force 1', description: 'Desc', actionPlan: 'Plan', position: { x: 0, y: 0 }, createdAt: new Date().toISOString(), updatedAt: new Date().toISOString() },
        { id: '2', businessPlanId, category: 'weaknesses', title: 'Faiblesse 1', description: 'Desc', actionPlan: 'Plan', position: { x: 0, y: 0 }, createdAt: new Date().toISOString(), updatedAt: new Date().toISOString() },
        { id: '3', businessPlanId, category: 'opportunities', title: 'Opportunité 1', description: 'Desc', actionPlan: 'Plan', position: { x: 0, y: 0 }, createdAt: new Date().toISOString(), updatedAt: new Date().toISOString() },
        { id: '4', businessPlanId, category: 'threats', title: 'Menace 1', description: 'Desc', actionPlan: 'Plan', position: { x: 0, y: 0 }, createdAt: new Date().toISOString(), updatedAt: new Date().toISOString() }
      ];

      mockSwotRepository.queryByIndex.mockResolvedValue(swotItems);
      mockMatrixRepository.queryByIndex.mockResolvedValue([]);
      mockNarrativeRepository.queryByIndex.mockRejectedValue(new Error('Database error'));

      // Act
      const result = await service.calculateCompletionStatus(businessPlanId, false);

      // Assert - Should still calculate other statuses even if narrative fetch fails
      expect(result.swot.status).toBe('complete');
      expect(result.narrative.status).toBe('absent');
    });

    it('should handle multiple errors gracefully', async () => {
      // Arrange
      mockSwotRepository.queryByIndex.mockRejectedValue(new Error('SWOT error'));
      mockMatrixRepository.queryByIndex.mockRejectedValue(new Error('Matrix error'));
      mockNarrativeRepository.queryByIndex.mockRejectedValue(new Error('Narrative error'));

      // Act
      const result = await service.calculateCompletionStatus(businessPlanId, false);

      // Assert - Should return all empty/absent statuses
      expect(result.swot.status).toBe('empty');
      expect(result.matrix.status).toBe('absent');
      expect(result.narrative.status).toBe('absent');
      expect(result.overall.score).toBe(0);
    });
  });

  describe('Grouping methods edge cases', () => {
    it('should handle matrices without businessPlanId', async () => {
      // Arrange
      const swotItems: SwotItem[] = [
        { id: '1', businessPlanId, category: 'strengths', title: 'Force 1', description: 'Desc', actionPlan: 'Plan', position: { x: 0, y: 0 }, createdAt: new Date().toISOString(), updatedAt: new Date().toISOString() },
        { id: '2', businessPlanId, category: 'weaknesses', title: 'Faiblesse 1', description: 'Desc', actionPlan: 'Plan', position: { x: 0, y: 0 }, createdAt: new Date().toISOString(), updatedAt: new Date().toISOString() },
        { id: '3', businessPlanId, category: 'opportunities', title: 'Opportunité 1', description: 'Desc', actionPlan: 'Plan', position: { x: 0, y: 0 }, createdAt: new Date().toISOString(), updatedAt: new Date().toISOString() },
        { id: '4', businessPlanId, category: 'threats', title: 'Menace 1', description: 'Desc', actionPlan: 'Plan', position: { x: 0, y: 0 }, createdAt: new Date().toISOString(), updatedAt: new Date().toISOString() }
      ];

      const matrixWithoutBPId: any = {
        id: 'matrix-1',
        // businessPlanId is missing
        name: 'Test Matrix',
        verticals: ['V1'],
        horizontals: ['H1'],
        cells: [[]],
        status: 'published',
        version: 1,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString()
      };

      mockSwotRepository.queryByIndex.mockResolvedValue(swotItems);
      mockMatrixRepository.queryByIndex.mockResolvedValue([matrixWithoutBPId]);
      mockNarrativeRepository.queryByIndex.mockResolvedValue([]);

      // Act
      const result = await service.calculateCompletionStatus(businessPlanId, false);

      // Assert - Matrix without businessPlanId should still be counted as present
      expect(result.matrix.status).toBe('present');
    });

    it('should handle narratives without businessPlanId', async () => {
      // Arrange
      const swotItems: SwotItem[] = [
        { id: '1', businessPlanId, category: 'strengths', title: 'Force 1', description: 'Desc', actionPlan: 'Plan', position: { x: 0, y: 0 }, createdAt: new Date().toISOString(), updatedAt: new Date().toISOString() },
        { id: '2', businessPlanId, category: 'weaknesses', title: 'Faiblesse 1', description: 'Desc', actionPlan: 'Plan', position: { x: 0, y: 0 }, createdAt: new Date().toISOString(), updatedAt: new Date().toISOString() },
        { id: '3', businessPlanId, category: 'opportunities', title: 'Opportunité 1', description: 'Desc', actionPlan: 'Plan', position: { x: 0, y: 0 }, createdAt: new Date().toISOString(), updatedAt: new Date().toISOString() },
        { id: '4', businessPlanId, category: 'threats', title: 'Menace 1', description: 'Desc', actionPlan: 'Plan', position: { x: 0, y: 0 }, createdAt: new Date().toISOString(), updatedAt: new Date().toISOString() }
      ];

      const narrativeWithoutBPId: any = {
        id: 'narrative-1',
        // businessPlanId is missing
        content: 'Test narrative',
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString()
      };

      mockSwotRepository.queryByIndex.mockResolvedValue(swotItems);
      mockMatrixRepository.queryByIndex.mockResolvedValue([]);
      mockNarrativeRepository.queryByIndex.mockResolvedValue([narrativeWithoutBPId]);

      // Act
      const result = await service.calculateCompletionStatus(businessPlanId, false);

      // Assert - Narrative without businessPlanId should still be counted as present
      expect(result.narrative.status).toBe('present');
    });
  });

  // Coverage Placeholders supprimés - voir COVERAGE-IMPROVEMENTS-2025-10-20.md
});