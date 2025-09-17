/**
 * Tests unitaires pour le service CompletionService
 */

import { describe, it, expect, vi, beforeEach } from 'vitest';
import type { BusinessPlanCompletionStatus, BusinessPlanWithCompletion } from '../types';

// Mock du service API avec factory function
vi.mock('./api.service', () => {
  const mockApiService = {
    get: vi.fn()
  };
  return {
    apiService: mockApiService
  };
});

// Import du service après le mock
import { CompletionService } from './completion.service';
import { apiService } from './api.service';

describe($t('common.completionservice'), () => {
  let service: CompletionService;
  const mockApiService = vi.mocked(apiService);

  const mockCompletionStatus: any = {
    swot: {
      status: 'complete',
      count: 4,
      details: {
        strengths: 1,
        weaknesses: 1,
        opportunities: 1,
        threats: 1
      }
    },
    matrix: {
      status: 'present',
      id: 'matrix-1'
    },
    roadmap: {
      status: 'present',
      id: 'matrix-1'
    },
    narrative: {
      status: 'present',
      count: 1
    },
    overall: {
      score: 4,
      percentage: 100
    }
  };

  const mockBusinessPlanWithCompletion: BusinessPlanWithCompletion = {
    id: 'bp-1',
    title: $t('domains.testBusinessPlan'),
    date: '2024-01-01',
    createdAt: '2024-01-01T00:00:00Z',
    updatedAt: '2024-01-01T00:00:00Z',
    createdBy: 'test-user',
    completionStatus: mockCompletionStatus
  };

  beforeEach(() => {
    service = new CompletionService();
    vi.clearAllMocks();
  });

  describe('getBusinessPlanCompletion', () => {
    it('should fetch completion status for a business plan', async () => {
      const businessPlanId = 'test-bp-id';
      const mockResponse = {
        data: {
          businessPlanId,
          completionStatus: mockCompletionStatus
        },
        success: true,
        timestamp: new Date().toISOString()
      };

      mockApiService.get.mockResolvedValue(mockResponse);

      const result = await service.getBusinessPlanCompletion(businessPlanId);

      expect(mockApiService.get).toHaveBeenCalledWith(`/business-plans/${businessPlanId}/completion`);
      expect(result).toEqual(mockCompletionStatus);
    });

    it('should handle API errors gracefully', async () => {
      const businessPlanId = 'test-bp-id';
      mockApiService.get.mockRejectedValue(new Error('API Error'));

      await expect(service.getBusinessPlanCompletion(businessPlanId))
        .rejects.toThrow($t('forms.impossibleDeRecupererLeStatutDeCompletion'));
    });
  });

  describe('getBusinessPlansWithCompletion', () => {
    it('should fetch business plans with completion status', async () => {
      const mockResponse = {
        data: {
          businessPlans: [mockBusinessPlanWithCompletion],
          count: 1,
          includeCompletion: true
        },
        success: true,
        timestamp: new Date().toISOString()
      };

      mockApiService.get.mockResolvedValue(mockResponse);

      const result = await service.getBusinessPlansWithCompletion();

      expect(mockApiService.get).toHaveBeenCalledWith('/business-plans?includeCompletion=true');
      expect(result).toEqual([mockBusinessPlanWithCompletion]);
    });

    it('should handle API errors gracefully', async () => {
      mockApiService.get.mockRejectedValue(new Error('API Error'));

      await expect(service.getBusinessPlansWithCompletion())
        .rejects.toThrow($t('domains.impossibleDeRecupererLesBusinessPlansAvecCompletion'));
    });
  });

  describe('getBusinessPlansWithoutCompletion', () => {
    it('should fetch business plans without completion status', async () => {
      const mockBusinessPlanWithoutCompletion = {
        id: 'bp-1',
        title: $t('domains.testBusinessPlan'),
        date: '2024-01-01',
        createdAt: '2024-01-01T00:00:00Z',
        updatedAt: '2024-01-01T00:00:00Z'
      };

      const mockResponse = {
        data: {
          businessPlans: [mockBusinessPlanWithoutCompletion],
          count: 1,
          includeCompletion: false
        },
        success: true,
        timestamp: new Date().toISOString()
      };

      mockApiService.get.mockResolvedValue(mockResponse);

      const result = await service.getBusinessPlansWithoutCompletion();

      expect(mockApiService.get).toHaveBeenCalledWith('/business-plans?includeCompletion=false');
      expect(result).toEqual([mockBusinessPlanWithoutCompletion]);
    });
  });

  describe('getDefaultCompletionStatus', () => {
    it('should return default empty completion status', () => {
      const result = service.getDefaultCompletionStatus();

      expect(result.swot.status).toBe('empty');
      expect(result.swot.count).toBe(0);
      expect(result.matrix.status).toBe('absent');
      expect(result.roadmap.status).toBe('absent');
      expect(result.narrative.status).toBe('absent');
      expect(result.overall.score).toBe(0);
      expect(result.overall.percentage).toBe(0);
    });
  });

  describe('isBusinessPlanComplete', () => {
    it('should return true for complete business plan', () => {
      const result = service.isBusinessPlanComplete(mockCompletionStatus);
      expect(result).toBe(true);
    });

    it('should return false for incomplete business plan', () => {
      const incompleteStatus = {
        ...mockCompletionStatus,
        overall: { score: 3, percentage: 75 }
      };

      const result = service.isBusinessPlanComplete(incompleteStatus);
      expect(result).toBe(false);
    });
  });

  describe('hasGoodCompletionLevel', () => {
    it('should return true for score >= 2', () => {
      const goodStatus = {
        ...mockCompletionStatus,
        overall: { score: 2, percentage: 50 }
      };

      const result = service.hasGoodCompletionLevel(goodStatus);
      expect(result).toBe(true);
    });

    it('should return false for score < 2', () => {
      const poorStatus = {
        ...mockCompletionStatus,
        overall: { score: 1, percentage: 25 }
      };

      const result = service.hasGoodCompletionLevel(poorStatus);
      expect(result).toBe(false);
    });
  });

  describe($t('forms.getcompletionleveldescription'), () => {
    it('should return correct descriptions for different scores', () => {
      const testCases = [
        { score: 4, expected: 'Complet' },
        { score: 3, expected: 'Presque complet' },
        { score: 2, expected: $t('common.states.inProgress') },
        { score: 1, expected: $t('common.demarre') },
        { score: 0, expected: $t('states.vide') }
      ];

      testCases.forEach(({ score, expected }) => {
        const status = {
          ...mockCompletionStatus,
          overall: { score, percentage: score * 25 }
        };

        const result = service.getCompletionLevelDescription(status);
        expect(result).toBe(expected);
      });
    });
  });

  describe('getCompletionLevelColor', () => {
    it('should return correct colors for different scores', () => {
      const testCases = [
        { score: 4, expected: 'green' },
        { score: 3, expected: 'orange' },
        { score: 2, expected: 'orange' },
        { score: 1, expected: 'red' },
        { score: 0, expected: 'red' }
      ];

      testCases.forEach(({ score, expected }) => {
        const status = {
          ...mockCompletionStatus,
          overall: { score, percentage: score * 25 }
        };

        const result = service.getCompletionLevelColor(status);
        expect(result).toBe(expected);
      });
    });
  });

  describe('sortByCompletionLevel', () => {
    it('should sort business plans by completion level descending', () => {
      const businessPlans: BusinessPlanWithCompletion[] = [
        {
          ...mockBusinessPlanWithCompletion,
          id: 'bp-1',
          completionStatus: { ...mockCompletionStatus, overall: { score: 2, percentage: 50 } }
        },
        {
          ...mockBusinessPlanWithCompletion,
          id: 'bp-2',
          completionStatus: { ...mockCompletionStatus, overall: { score: 4, percentage: 100 } }
        },
        {
          ...mockBusinessPlanWithCompletion,
          id: 'bp-3',
          completionStatus: { ...mockCompletionStatus, overall: { score: 1, percentage: 25 } }
        }
      ];

      const result = service.sortByCompletionLevel(businessPlans);

      expect(result[0].id).toBe('bp-2'); // Score 4
      expect(result[1].id).toBe('bp-1'); // Score 2
      expect(result[2].id).toBe('bp-3'); // Score 1
    });

    it('should sort by percentage when scores are equal', () => {
      const businessPlans: BusinessPlanWithCompletion[] = [
        {
          ...mockBusinessPlanWithCompletion,
          id: 'bp-1',
          completionStatus: { ...mockCompletionStatus, overall: { score: 2, percentage: 40 } }
        },
        {
          ...mockBusinessPlanWithCompletion,
          id: 'bp-2',
          completionStatus: { ...mockCompletionStatus, overall: { score: 2, percentage: 60 } }
        }
      ];

      const result = service.sortByCompletionLevel(businessPlans);

      expect(result[0].id).toBe('bp-2'); // 60%
      expect(result[1].id).toBe('bp-1'); // 40%
    });
  });

  describe('filterByCompletionLevel', () => {
    const businessPlans: BusinessPlanWithCompletion[] = [
      {
        ...mockBusinessPlanWithCompletion,
        id: 'bp-complete',
        completionStatus: { ...mockCompletionStatus, overall: { score: 4, percentage: 100 } }
      },
      {
        ...mockBusinessPlanWithCompletion,
        id: 'bp-good',
        completionStatus: { ...mockCompletionStatus, overall: { score: 2, percentage: 50 } }
      },
      {
        ...mockBusinessPlanWithCompletion,
        id: 'bp-started',
        completionStatus: { ...mockCompletionStatus, overall: { score: 1, percentage: 25 } }
      },
      {
        ...mockBusinessPlanWithCompletion,
        id: 'bp-empty',
        completionStatus: { ...mockCompletionStatus, overall: { score: 0, percentage: 0 } }
      }
    ];

    it('should filter complete business plans', () => {
      const result = service.filterByCompletionLevel(businessPlans, 'complete');
      expect(result).toHaveLength(1);
      expect(result[0].id).toBe('bp-complete');
    });

    it('should filter good business plans', () => {
      const result = service.filterByCompletionLevel(businessPlans, 'good');
      expect(result).toHaveLength(2);
      expect(result.map(bp => bp.id)).toContain('bp-complete');
      expect(result.map(bp => bp.id)).toContain('bp-good');
    });

    it('should filter started business plans', () => {
      const result = service.filterByCompletionLevel(businessPlans, 'started');
      expect(result).toHaveLength(3);
      expect(result.map(bp => bp.id)).not.toContain('bp-empty');
    });

    it('should filter empty business plans', () => {
      const result = service.filterByCompletionLevel(businessPlans, 'empty');
      expect(result).toHaveLength(1);
      expect(result[0].id).toBe('bp-empty');
    });
  });

  describe('getCompletionStatistics', () => {
    it('should calculate correct statistics', () => {
      const businessPlans: BusinessPlanWithCompletion[] = [
        {
          ...mockBusinessPlanWithCompletion,
          id: 'bp-1',
          completionStatus: { ...mockCompletionStatus, overall: { score: 4, percentage: 100 } }
        },
        {
          ...mockBusinessPlanWithCompletion,
          id: 'bp-2',
          completionStatus: { ...mockCompletionStatus, overall: { score: 2, percentage: 50 } }
        },
        {
          ...mockBusinessPlanWithCompletion,
          id: 'bp-3',
          completionStatus: { ...mockCompletionStatus, overall: { score: 1, percentage: 25 } }
        },
        {
          ...mockBusinessPlanWithCompletion,
          id: 'bp-4',
          completionStatus: { ...mockCompletionStatus, overall: { score: 0, percentage: 0 } }
        }
      ];

      const result = service.getCompletionStatistics(businessPlans);

      expect(result.total).toBe(4);
      expect(result.complete).toBe(1);
      expect(result.good).toBe(2);
      expect(result.started).toBe(3);
      expect(result.empty).toBe(1);
      expect(result.percentages.complete).toBe(25);
      expect(result.percentages.good).toBe(50);
      expect(result.percentages.started).toBe(75);
      expect(result.percentages.empty).toBe(25);
    });

    it('should handle empty list', () => {
      const result = service.getCompletionStatistics([]);

      expect(result.total).toBe(0);
      expect(result.complete).toBe(0);
      expect(result.good).toBe(0);
      expect(result.started).toBe(0);
      expect(result.empty).toBe(0);
      expect(result.percentages.complete).toBe(0);
      expect(result.percentages.good).toBe(0);
      expect(result.percentages.started).toBe(0);
      expect(result.percentages.empty).toBe(0);
    });
  });
});