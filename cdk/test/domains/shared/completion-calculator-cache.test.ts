/**
 * Tests spécifiques pour la gestion du cache du CompletionCalculatorService
 */

import { CompletionCalculatorService } from '../../../src/shared/services/completion-calculator.service';
import { SwotItem, SolutionMatrix } from '../../../src/shared/types/index';

// Mock du repository
const mockSwotRepository = {
  queryByIndex: jest.fn()
};

const mockMatrixRepository = {
  queryByIndex: jest.fn()
};

const mockNarrativeRepository = {
  queryByIndex: jest.fn()
};

// Mock du createRepository
jest.mock('../../../src/shared/infrastructure/dynamodb-client', () => ({
  createRepository: jest.fn((tableName: string) => {
    if (tableName?.includes('Swot')) return mockSwotRepository;
    if (tableName?.includes('SolutionMatrix')) return mockMatrixRepository;
    if (tableName?.includes('Narratives')) return mockNarrativeRepository;
    return {};
  })
}));

describe('CompletionCalculatorService - Cache Management', () => {
  let service: CompletionCalculatorService;
  const businessPlanId = 'test-business-plan-id';

  beforeEach(() => {
    service = new CompletionCalculatorService();
    jest.clearAllMocks();
  });

  describe('Cache invalidation hooks', () => {
    it('should invalidate cache when called explicitly', async () => {
      // Arrange
      const swotItems: SwotItem[] = [
        { id: '1', businessPlanId, category: 'strengths', title: 'Force 1', description: 'Desc', actionPlan: 'Plan', position: { x: 0, y: 0 }, createdAt: new Date().toISOString(), updatedAt: new Date().toISOString() }
      ];

      mockSwotRepository.queryByIndex.mockResolvedValue(swotItems);
      mockMatrixRepository.queryByIndex.mockResolvedValue([]);
      mockNarrativeRepository.queryByIndex.mockResolvedValue([]);

      // Act - First call to populate cache
      await service.calculateCompletionStatus(businessPlanId);
      
      // Verify cache is populated
      const statsBefore = service.getCacheStats();
      expect(statsBefore.size).toBe(1);
      
      // Invalidate cache
      service.invalidateCompletionCache(businessPlanId);
      
      // Verify cache is cleared
      const statsAfter = service.getCacheStats();
      expect(statsAfter.size).toBe(0);
      
      // Next call should hit database again
      await service.calculateCompletionStatus(businessPlanId);

      // Assert
      expect(mockSwotRepository.queryByIndex).toHaveBeenCalledTimes(2); // Called twice due to cache invalidation
    });

    it('should handle cache invalidation for non-existent business plan', () => {
      // Act & Assert - Should not throw error
      expect(() => {
        service.invalidateCompletionCache('non-existent-id');
      }).not.toThrow();
    });

    it('should invalidate all cache when requested', async () => {
      // Arrange
      const swotItems: SwotItem[] = [
        { id: '1', businessPlanId, category: 'strengths', title: 'Force 1', description: 'Desc', actionPlan: 'Plan', position: { x: 0, y: 0 }, createdAt: new Date().toISOString(), updatedAt: new Date().toISOString() }
      ];

      mockSwotRepository.queryByIndex.mockResolvedValue(swotItems);
      mockMatrixRepository.queryByIndex.mockResolvedValue([]);
      mockNarrativeRepository.queryByIndex.mockResolvedValue([]);

      // Act - Populate cache for multiple business plans
      await service.calculateCompletionStatus('bp-1');
      await service.calculateCompletionStatus('bp-2');
      
      // Verify cache is populated
      const statsBefore = service.getCacheStats();
      expect(statsBefore.size).toBe(2);
      
      // Invalidate all cache
      service.invalidateAllCompletionCache();
      
      // Verify all cache is cleared
      const statsAfter = service.getCacheStats();
      expect(statsAfter.size).toBe(0);
    });

    it('should clean expired cache entries', async () => {
      // Arrange - Mock Date.now to control time
      const originalDateNow = Date.now;
      let currentTime = 1000000;
      Date.now = jest.fn(() => currentTime);

      const swotItems: SwotItem[] = [
        { id: '1', businessPlanId, category: 'strengths', title: 'Force 1', description: 'Desc', actionPlan: 'Plan', position: { x: 0, y: 0 }, createdAt: new Date().toISOString(), updatedAt: new Date().toISOString() }
      ];

      mockSwotRepository.queryByIndex.mockResolvedValue(swotItems);
      mockMatrixRepository.queryByIndex.mockResolvedValue([]);
      mockNarrativeRepository.queryByIndex.mockResolvedValue([]);

      // Act - Populate cache
      await service.calculateCompletionStatus('bp-1');
      await service.calculateCompletionStatus('bp-2');
      
      // Advance time for only one entry to expire (5 minutes = 300000ms)
      currentTime += 200000; // 3.33 minutes - not expired yet
      await service.calculateCompletionStatus('bp-3'); // Add fresh entry
      
      currentTime += 200000; // Total 6.66 minutes - bp-1 and bp-2 should be expired
      
      // Clean expired cache
      service.cleanExpiredCache();
      
      // Verify only fresh entry remains
      const stats = service.getCacheStats();
      expect(stats.size).toBe(1);
      expect(stats.entries[0].businessPlanId).toBe('bp-3');

      // Restore original Date.now
      Date.now = originalDateNow;
    });

    it('should provide accurate cache statistics', async () => {
      // Arrange
      const swotItems: SwotItem[] = [
        { id: '1', businessPlanId, category: 'strengths', title: 'Force 1', description: 'Desc', actionPlan: 'Plan', position: { x: 0, y: 0 }, createdAt: new Date().toISOString(), updatedAt: new Date().toISOString() }
      ];

      mockSwotRepository.queryByIndex.mockResolvedValue(swotItems);
      mockMatrixRepository.queryByIndex.mockResolvedValue([]);
      mockNarrativeRepository.queryByIndex.mockResolvedValue([]);

      // Act - Populate cache
      await service.calculateCompletionStatus('bp-1');
      await service.calculateCompletionStatus('bp-2');
      
      // Get cache stats
      const stats = service.getCacheStats();

      // Assert
      expect(stats.size).toBe(2);
      expect(stats.entries).toHaveLength(2);
      expect(stats.entries.map(e => e.businessPlanId)).toContain('bp-1');
      expect(stats.entries.map(e => e.businessPlanId)).toContain('bp-2');
      stats.entries.forEach(entry => {
        expect(typeof entry.age).toBe('number');
        expect(entry.age).toBeGreaterThanOrEqual(0);
      });
    });
  });

  describe('Cache behavior with business plan associations', () => {
    it('should handle matrix creation affecting completion status', async () => {
      // Arrange
      const swotItems: SwotItem[] = [
        { id: '1', businessPlanId, category: 'strengths', title: 'Force 1', description: 'Desc', actionPlan: 'Plan', position: { x: 0, y: 0 }, createdAt: new Date().toISOString(), updatedAt: new Date().toISOString() }
      ];

      // Initially no matrix
      mockSwotRepository.queryByIndex.mockResolvedValue(swotItems);
      mockMatrixRepository.queryByIndex.mockResolvedValueOnce([]);
      mockNarrativeRepository.queryByIndex.mockResolvedValue([]);

      // Act - First calculation (no matrix)
      const statusBefore = await service.calculateCompletionStatus(businessPlanId);
      expect(statusBefore.matrix.status).toBe('absent');

      // Simulate matrix creation - invalidate cache
      service.invalidateCompletionCache(businessPlanId);

      // Now return a matrix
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
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString()
      };

      mockMatrixRepository.queryByIndex.mockResolvedValueOnce([matrix]);

      // Act - Second calculation (with matrix)
      const statusAfter = await service.calculateCompletionStatus(businessPlanId);

      // Assert
      expect(statusAfter.matrix.status).toBe('present');
      expect(statusAfter.matrix.id).toBe('matrix-1');
      expect(mockMatrixRepository.queryByIndex).toHaveBeenCalledTimes(2); // Called twice due to cache invalidation
    });

    it('should handle roadmap creation affecting completion status', async () => {
      // Arrange
      const swotItems: SwotItem[] = [
        { id: '1', businessPlanId, category: 'strengths', title: 'Force 1', description: 'Desc', actionPlan: 'Plan', position: { x: 0, y: 0 }, createdAt: new Date().toISOString(), updatedAt: new Date().toISOString() }
      ];

      const matrixWithoutRoadmap: SolutionMatrix = {
        id: 'matrix-1',
        businessPlanId,
        name: 'Test Matrix',
        description: 'Test',
        verticals: ['V1'],
        horizontals: ['H1'],
        cells: [[]],
        status: 'published',
        version: 1,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString()
      };

      // Initially matrix without roadmap
      mockSwotRepository.queryByIndex.mockResolvedValue(swotItems);
      mockMatrixRepository.queryByIndex.mockResolvedValueOnce([matrixWithoutRoadmap]);
      mockNarrativeRepository.queryByIndex.mockResolvedValue([]);

      // Act - First calculation (no roadmap)
      const statusBefore = await service.calculateCompletionStatus(businessPlanId);
      expect(statusBefore.roadmap.status).toBe('absent');

      // Simulate roadmap creation - invalidate cache
      service.invalidateCompletionCache(businessPlanId);

      // Now return matrix with roadmap
      const matrixWithRoadmap: SolutionMatrix = {
        ...matrixWithoutRoadmap,
        roadmap: {
          startQuarter: 'Q1 2024',
          endQuarter: 'Q4 2024',
          workstreams: [],
          createdAt: new Date().toISOString(),
          updatedAt: new Date().toISOString(),
          createdBy: 'test',
          updatedBy: 'test'
        }
      };

      mockMatrixRepository.queryByIndex.mockResolvedValueOnce([matrixWithRoadmap]);

      // Act - Second calculation (with roadmap)
      const statusAfter = await service.calculateCompletionStatus(businessPlanId);

      // Assert
      expect(statusAfter.roadmap.status).toBe('present');
      expect(statusAfter.roadmap.id).toBe('matrix-1');
      expect(mockMatrixRepository.queryByIndex).toHaveBeenCalledTimes(2); // Called twice due to cache invalidation
    });
  });
});