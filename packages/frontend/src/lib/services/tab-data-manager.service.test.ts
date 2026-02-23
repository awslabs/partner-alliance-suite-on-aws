import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { TabDataManager } from './tab-data-manager.service';
import { SolutionMatrixService } from './solution-matrix.service';
import { SwotService } from './swot.service';
import type { SolutionMatrix, RoadmapConfig } from '$lib/types/solution-matrix';
import type { SwotItem } from '$lib/types/domains.types';

// Mock des services
vi.mock('./solution-matrix.service', () => ({
  SolutionMatrixService: {
    getByBusinessPlanId: vi.fn()
  }
}));

vi.mock('./swot.service', () => ({
  SwotService: {
    getByBusinessPlanId: vi.fn()
  }
}));

const mockSolutionMatrixService = SolutionMatrixService as any;
const mockSwotService = SwotService as any;

describe('TabDataManager', () => {
  let tabDataManager: TabDataManager;

  beforeEach(() => {
    vi.clearAllMocks();
    tabDataManager = new TabDataManager();
  });

  afterEach(() => {
    tabDataManager.invalidateAllCache();
  });

  const mockMatrix: SolutionMatrix = {
    id: 'matrix-123',
    version: 1,
    name: 'Test Matrix',
    description: 'Test Description',
    verticals: ['Client A', 'Client B'],
    horizontals: ['Service 1', 'Service 2'],
    cells: [],
    status: 'draft',
    businessPlanId: 'bp-456',
    roadmap: {
      startQuarter: 'Q1 2024',
      endQuarter: 'Q4 2024',
      workstreams: [],
      createdAt: '2024-01-01T00:00:00.000Z',
      updatedAt: '2024-01-01T00:00:00.000Z'
    },
    createdAt: '2024-01-01T00:00:00.000Z',
    updatedAt: '2024-01-01T00:00:00.000Z'
  };

  const mockSwotItems: SwotItem[] = [
    {
      id: 'swot-1',
      businessPlanId: 'bp-456',
      category: 'strengths',
      title: 'Strong team',
      description: 'We have a strong technical team',
      actionPlan: 'Leverage team expertise',
      position: { x: 100, y: 100 },
      createdAt: '2024-01-01T00:00:00.000Z',
      updatedAt: '2024-01-01T00:00:00.000Z'
    }
  ];

  describe('getMatrixData', () => {
    it('should fetch and cache matrix data', async () => {
      mockSolutionMatrixService.getByBusinessPlanId.mockResolvedValueOnce(mockMatrix);

      const result = await tabDataManager.getMatrixData('bp-456');

      expect(result).toEqual(mockMatrix);
      expect(mockSolutionMatrixService.getByBusinessPlanId).toHaveBeenCalledWith('bp-456');
      expect(mockSolutionMatrixService.getByBusinessPlanId).toHaveBeenCalledTimes(1);
    });

    it('should return cached data on second call', async () => {
      mockSolutionMatrixService.getByBusinessPlanId.mockResolvedValueOnce(mockMatrix);

      // Premier appel
      const result1 = await tabDataManager.getMatrixData('bp-456');
      // Deuxième appel
      const result2 = await tabDataManager.getMatrixData('bp-456');

      expect(result1).toEqual(mockMatrix);
      expect(result2).toEqual(mockMatrix);
      expect(mockSolutionMatrixService.getByBusinessPlanId).toHaveBeenCalledTimes(1);
    });

    it('should return null when no matrix is found', async () => {
      mockSolutionMatrixService.getByBusinessPlanId.mockResolvedValueOnce(null);

      const result = await tabDataManager.getMatrixData('bp-456');

      expect(result).toBeNull();
    });

    it('should handle and return null on errors', async () => {
      const error = new Error('API Error');
      mockSolutionMatrixService.getByBusinessPlanId.mockRejectedValueOnce(error);

      const result = await tabDataManager.getMatrixData('bp-456');
      
      // Le service retourne null au lieu de lancer une erreur pour éviter de casser l'UI
      expect(result).toBeNull();
    });
  });

  describe('getRoadmapData', () => {
    it('should fetch roadmap data from matrix', async () => {
      mockSolutionMatrixService.getByBusinessPlanId.mockResolvedValueOnce(mockMatrix);

      const result = await tabDataManager.getRoadmapData('bp-456');

      expect(result).toEqual(mockMatrix.roadmap);
    });

    it('should return null when matrix has no roadmap', async () => {
      const matrixWithoutRoadmap = { ...mockMatrix, roadmap: undefined };
      mockSolutionMatrixService.getByBusinessPlanId.mockResolvedValueOnce(matrixWithoutRoadmap);

      const result = await tabDataManager.getRoadmapData('bp-456');

      expect(result).toBeNull();
    });

    it('should return null when no matrix is found', async () => {
      mockSolutionMatrixService.getByBusinessPlanId.mockResolvedValueOnce(null);

      const result = await tabDataManager.getRoadmapData('bp-456');

      expect(result).toBeNull();
    });
  });

  describe('getSwotData', () => {
    it('should fetch and cache SWOT data', async () => {
      mockSwotService.getByBusinessPlanId.mockResolvedValueOnce({
        businessPlanId: 'bp-456',
        items: mockSwotItems,
        itemsByCategory: {
          strengths: [mockSwotItems[0]],
          weaknesses: [],
          opportunities: [],
          threats: []
        }
      });

      const result = await tabDataManager.getSwotData('bp-456');

      expect(result).toEqual({
        businessPlanId: 'bp-456',
        items: mockSwotItems,
        itemsByCategory: {
          strengths: [mockSwotItems[0]],
          weaknesses: [],
          opportunities: [],
          threats: []
        }
      });
      expect(mockSwotService.getByBusinessPlanId).toHaveBeenCalledWith('bp-456');
    });

    it('should return empty array when no items are found', async () => {
      mockSwotService.getByBusinessPlanId.mockResolvedValueOnce({
        businessPlanId: 'bp-456',
        items: [],
        itemsByCategory: {
          strengths: [],
          weaknesses: [],
          opportunities: [],
          threats: []
        }
      });

      const result = await tabDataManager.getSwotData('bp-456');

      expect(result).toEqual({
        businessPlanId: 'bp-456',
        items: [],
        itemsByCategory: {
          strengths: [],
          weaknesses: [],
          opportunities: [],
          threats: []
        }
      });
    });
  });

  describe('Cache Management', () => {
    it('should invalidate specific cache type', async () => {
      mockSolutionMatrixService.getByBusinessPlanId.mockResolvedValue(mockMatrix);

      // Charger les données
      await tabDataManager.getMatrixData('bp-456');
      
      // Invalider le cache matrix
      tabDataManager.invalidateCache('bp-456', 'matrix');
      
      // Recharger les données - devrait faire un nouvel appel API
      await tabDataManager.getMatrixData('bp-456');

      expect(mockSolutionMatrixService.getByBusinessPlanId).toHaveBeenCalledTimes(2);
    });

    it('should invalidate all cache for business plan', async () => {
      mockSolutionMatrixService.getByBusinessPlanId.mockResolvedValue(mockMatrix);
      mockSwotService.getByBusinessPlanId.mockResolvedValue({
        businessPlanId: 'bp-456',
        items: mockSwotItems,
        itemsByCategory: { strengths: mockSwotItems, weaknesses: [], opportunities: [], threats: [] }
      });

      // Charger les données
      await tabDataManager.getMatrixData('bp-456');
      await tabDataManager.getSwotData('bp-456');
      
      // Invalider tout le cache
      tabDataManager.invalidateCache('bp-456');
      
      // Recharger les données - devrait faire de nouveaux appels API
      await tabDataManager.getMatrixData('bp-456');
      await tabDataManager.getSwotData('bp-456');

      expect(mockSolutionMatrixService.getByBusinessPlanId).toHaveBeenCalledTimes(2);
      expect(mockSwotService.getByBusinessPlanId).toHaveBeenCalledTimes(2);
    });

    it('should check if data is stale', () => {
      const freshData = {
        data: mockMatrix,
        timestamp: new Date(),
        isStale: false
      };

      const staleData = {
        data: mockMatrix,
        timestamp: new Date(Date.now() - 10 * 60 * 1000), // 10 minutes ago
        isStale: false
      };

      const markedStaleData = {
        data: mockMatrix,
        timestamp: new Date(),
        isStale: true
      };

      expect(tabDataManager.isStale(freshData)).toBe(false);
      expect(tabDataManager.isStale(staleData)).toBe(true);
      expect(tabDataManager.isStale(markedStaleData)).toBe(true);
    });
  });

  describe('preloadData', () => {
    it('should preload data without throwing errors', async () => {
      mockSolutionMatrixService.getByBusinessPlanId.mockResolvedValueOnce(mockMatrix);
      mockSwotService.getByBusinessPlanId.mockResolvedValueOnce({
        businessPlanId: 'bp-456',
        items: mockSwotItems,
        itemsByCategory: { strengths: mockSwotItems, weaknesses: [], opportunities: [], threats: [] }
      });

      await expect(tabDataManager.preloadData('bp-456')).resolves.not.toThrow();

      expect(mockSolutionMatrixService.getByBusinessPlanId).toHaveBeenCalledWith('bp-456');
      expect(mockSwotService.getByBusinessPlanId).toHaveBeenCalledWith('bp-456');
    });

    it('should handle preload errors gracefully', async () => {
      mockSolutionMatrixService.getByBusinessPlanId.mockRejectedValueOnce(new Error('API Error'));
      mockSwotService.getByBusinessPlanId.mockRejectedValueOnce(new Error('API Error'));

      // Ne devrait pas lever d'erreur
      await expect(tabDataManager.preloadData('bp-456')).resolves.not.toThrow();
    });
  });

  describe('getCacheStats', () => {
    it('should return cache statistics', async () => {
      mockSolutionMatrixService.getByBusinessPlanId.mockResolvedValueOnce(mockMatrix);

      await tabDataManager.getMatrixData('bp-456');

      const stats = tabDataManager.getCacheStats();

      expect(stats.size).toBe(1);
      expect(stats.maxSize).toBe(50);
      expect(stats.entries).toHaveLength(1);
      expect(stats.entries[0].businessPlanId).toBe('bp-456');
      expect(stats.entries[0].dataTypes).toContain('matrix');
    });
  });

  describe('Error Handling', () => {
    it('should handle 404 errors appropriately', async () => {
      // SolutionMatrixService.getByBusinessPlanId returns null for 404 errors
      mockSolutionMatrixService.getByBusinessPlanId.mockResolvedValueOnce(null);

      const result = await tabDataManager.getMatrixData('bp-456');
      expect(result).toBeNull();
    });

    it('should handle network errors appropriately', async () => {
      const error = { name: 'NetworkError', message: 'Network connection failed', code: 'ERR_NETWORK' };
      mockSolutionMatrixService.getByBusinessPlanId.mockRejectedValueOnce(error);

      const result = await tabDataManager.getMatrixData('bp-456');
      
      // Le service retourne null pour les erreurs réseau au lieu de lancer une erreur
      expect(result).toBeNull();
    });

    it('should handle server errors appropriately', async () => {
      const error = { status: 500, message: 'Internal Server Error' };
      mockSolutionMatrixService.getByBusinessPlanId.mockRejectedValueOnce(error);

      const result = await tabDataManager.getMatrixData('bp-456');
      
      // Le service retourne null pour les erreurs serveur au lieu de lancer une erreur
      expect(result).toBeNull();
    });
  });
});