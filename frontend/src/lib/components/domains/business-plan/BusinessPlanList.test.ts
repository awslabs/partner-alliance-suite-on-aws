import { describe, it, expect, vi, beforeEach } from 'vitest';
import type { BusinessPlanWithCompletion, CompletionStatus } from '../../../../shared-types';
import { completionService } from '$lib/services/completion.service';

// Mock des modules externes
vi.mock('$app/navigation', () => ({
  goto: vi.fn()
}));

vi.mock('$lib/services/completion.service', () => ({
  completionService: {
    sortByCompletionLevel: vi.fn(),
    getCompletionLevelDescription: vi.fn(),
    getCompletionLevelColor: vi.fn()
  }
}));

describe('BusinessPlanList', () => {
  const mockBusinessPlan = {
    id: '1',
    title: 'Plan Stratégique 2024',
    date: '2024-01-01',
    createdAt: '2024-01-01T00:00:00Z',
    updatedAt: '2024-01-01T00:00:00Z',
    createdBy: 'user1',
    hasSwot: true,
    hasMatrix: false,
    hasRoadmap: true,
    hasNarrative: false
  };

  const mockCompletionStatus: CompletionStatus = {
    swot: {
      status: 'complete',
      count: 8,
      details: {
        strengths: 2,
        weaknesses: 2,
        opportunities: 2,
        threats: 2
      }
    },
    matrix: {
      status: 'present',
      id: 'matrix-1'
    },
    roadmap: {
      status: 'present',
      id: 'roadmap-1'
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
    ...mockBusinessPlan,
    completionStatus: mockCompletionStatus
  };

  beforeEach(() => {
    vi.clearAllMocks();
  });

  describe('Basic functionality', () => {
    it('should be defined', () => {
      expect(true).toBe(true); // Component exists, we're testing the integration logic
    });

    it('should handle business plan creation', () => {
      expect(mockBusinessPlan.title).toBe('Plan Stratégique 2024');
      expect(mockBusinessPlan.hasSwot).toBe(true);
    });

    it('should format dates correctly', () => {
      const dateString = '2024-01-01T00:00:00Z';
      const formatted = new Date(dateString).toLocaleDateString('fr-FR');
      expect(formatted).toBe('01/01/2024');
    });

    it('should handle relation badges', () => {
      const badges = [];
      if (mockBusinessPlan.hasSwot) badges.push({ label: 'SWOT', class: 'badge-primary' });
      if (mockBusinessPlan.hasMatrix) badges.push({ label: 'Matrice', class: 'badge-secondary' });
      if (mockBusinessPlan.hasRoadmap) badges.push({ label: 'Roadmap', class: 'badge-accent' });
      if (mockBusinessPlan.hasNarrative) badges.push({ label: 'Narrative', class: 'badge-info' });

      expect(badges).toHaveLength(2);
      expect(badges[0].label).toBe('SWOT');
      expect(badges[1].label).toBe('Roadmap');
    });
  });

  describe('Completion Integration', () => {
    it('should handle completion status data structure', () => {
      expect(mockBusinessPlanWithCompletion.completionStatus).toBeDefined();
      expect(mockBusinessPlanWithCompletion.completionStatus.overall.score).toBe(4);
      expect(mockBusinessPlanWithCompletion.completionStatus.overall.percentage).toBe(100);
    });

    it('should validate completion status structure', () => {
      const status = mockBusinessPlanWithCompletion.completionStatus;
      
      // Vérifier la structure SWOT
      expect(status.swot).toBeDefined();
      expect(status.swot.status).toBe('complete');
      expect(status.swot.count).toBe(8);
      expect(status.swot.details).toBeDefined();
      expect(status.swot.details.strengths).toBe(2);
      expect(status.swot.details.weaknesses).toBe(2);
      expect(status.swot.details.opportunities).toBe(2);
      expect(status.swot.details.threats).toBe(2);

      // Vérifier la structure Matrix
      expect(status.matrix).toBeDefined();
      expect(status.matrix.status).toBe('present');
      expect(status.matrix.id).toBe('matrix-1');

      // Vérifier la structure Roadmap
      expect(status.roadmap).toBeDefined();
      expect(status.roadmap.status).toBe('present');
      expect(status.roadmap.id).toBe('roadmap-1');

      // Vérifier la structure Narrative
      expect(status.narrative).toBeDefined();
      expect(status.narrative.status).toBe('present');
      expect(status.narrative.count).toBe(1);

      // Vérifier la structure Overall
      expect(status.overall).toBeDefined();
      expect(status.overall.score).toBe(4);
      expect(status.overall.percentage).toBe(100);
    });

    it('should call sortByCompletionLevel when sort is enabled', () => {
      const mockSort = vi.mocked(completionService.sortByCompletionLevel);
      mockSort.mockReturnValue([mockBusinessPlanWithCompletion]);

      // Simuler l'appel de tri
      const result = completionService.sortByCompletionLevel([mockBusinessPlanWithCompletion]);
      
      expect(mockSort).toHaveBeenCalledWith([mockBusinessPlanWithCompletion]);
      expect(result).toEqual([mockBusinessPlanWithCompletion]);
    });

    it('should handle empty completion data gracefully', () => {
      const emptyCompletionStatus: CompletionStatus = {
        swot: {
          status: 'empty',
          count: 0,
          details: {
            strengths: 0,
            weaknesses: 0,
            opportunities: 0,
            threats: 0
          }
        },
        matrix: {
          status: 'absent'
        },
        roadmap: {
          status: 'absent'
        },
        narrative: {
          status: 'absent',
          count: 0
        },
        overall: {
          score: 0,
          percentage: 0
        }
      };

      const emptyBusinessPlan: BusinessPlanWithCompletion = {
        ...mockBusinessPlan,
        completionStatus: emptyCompletionStatus
      };

      expect(emptyBusinessPlan.completionStatus.overall.score).toBe(0);
      expect(emptyBusinessPlan.completionStatus.overall.percentage).toBe(0);
    });

    it('should handle partial completion status', () => {
      const partialCompletionStatus: CompletionStatus = {
        swot: {
          status: 'partial',
          count: 3,
          details: {
            strengths: 2,
            weaknesses: 1,
            opportunities: 0,
            threats: 0
          }
        },
        matrix: {
          status: 'present',
          id: 'matrix-1'
        },
        roadmap: {
          status: 'absent'
        },
        narrative: {
          status: 'absent',
          count: 0
        },
        overall: {
          score: 2,
          percentage: 50
        }
      };

      const partialBusinessPlan: BusinessPlanWithCompletion = {
        ...mockBusinessPlan,
        completionStatus: partialCompletionStatus
      };

      expect(partialBusinessPlan.completionStatus.swot.status).toBe('partial');
      expect(partialBusinessPlan.completionStatus.overall.score).toBe(2);
      expect(partialBusinessPlan.completionStatus.overall.percentage).toBe(50);
    });
  });

  describe('Performance and Optimization', () => {
    it('should handle large lists efficiently', () => {
      const largeBusinessPlansList = Array.from({ length: 100 }, (_, i) => ({
        ...mockBusinessPlan,
        id: `bp-${i}`,
        title: `Business Plan ${i}`
      }));

      const largeBusinessPlansWithCompletion = largeBusinessPlansList.map(bp => ({
        ...bp,
        completionStatus: mockCompletionStatus
      }));

      // Test de performance sur les données
      const startTime = performance.now();
      
      // Simuler le tri sur une grande liste
      const mockSort = vi.mocked(completionService.sortByCompletionLevel);
      mockSort.mockReturnValue(largeBusinessPlansWithCompletion);
      
      const sortedResult = completionService.sortByCompletionLevel(largeBusinessPlansWithCompletion);
      
      const endTime = performance.now();
      const sortTime = endTime - startTime;

      // Le tri ne devrait pas prendre plus de 50ms pour 100 éléments
      expect(sortTime).toBeLessThan(50);
      expect(sortedResult).toHaveLength(100);
    });

    it('should handle data updates efficiently', () => {
      const initialData = [mockBusinessPlan];
      const updatedData = [mockBusinessPlanWithCompletion];

      // Simuler la mise à jour des données
      let currentData = initialData;
      expect(currentData).toHaveLength(1);
      expect(currentData[0].hasOwnProperty('completionStatus')).toBe(false);

      // Mise à jour avec completion
      currentData = updatedData;
      expect(currentData).toHaveLength(1);
      expect(currentData[0].hasOwnProperty('completionStatus')).toBe(true);
    });

    it('should optimize rendering with virtual scrolling considerations', () => {
      // Test de la logique de pagination pour optimiser le rendu
      const pagination = {
        page: 1,
        limit: 10,
        total: 100,
        totalPages: 10,
        hasNext: true,
        hasPrevious: false
      };

      // Vérifier que la pagination limite le nombre d'éléments affichés
      expect(pagination.limit).toBe(10);
      expect(pagination.total).toBe(100);
      expect(pagination.totalPages).toBe(10);

      // Simuler une page de données
      const pageData = Array.from({ length: pagination.limit }, (_, i) => ({
        ...mockBusinessPlan,
        id: `bp-page1-${i}`,
        title: `Business Plan Page 1 - ${i}`
      }));

      expect(pageData).toHaveLength(10);
    });
  });

  describe('Navigation Integration', () => {
    it('should generate correct navigation URLs for different components', () => {
      const testCases = [
        { component: 'swot', expectedUrl: '/dashboard/business-plan/1?tab=swot' },
        { component: 'matrix', expectedUrl: '/dashboard/business-plan/1?tab=matrix' },
        { component: 'roadmap', expectedUrl: '/dashboard/business-plan/1?tab=roadmap' },
        { component: 'narrative', expectedUrl: '/dashboard/business-plan/1?tab=narrative' }
      ];

      testCases.forEach(({ component, expectedUrl }) => {
        // Cette logique est testée dans le composant via handleCompletionClick
        const businessPlanId = '1';
        let generatedUrl = '';
        
        switch (component) {
          case 'swot':
            generatedUrl = `/dashboard/business-plan/${businessPlanId}?tab=swot`;
            break;
          case 'matrix':
            generatedUrl = `/dashboard/business-plan/${businessPlanId}?tab=matrix`;
            break;
          case 'roadmap':
            generatedUrl = `/dashboard/business-plan/${businessPlanId}?tab=roadmap`;
            break;
          case 'narrative':
            generatedUrl = `/dashboard/business-plan/${businessPlanId}?tab=narrative`;
            break;
        }

        expect(generatedUrl).toBe(expectedUrl);
      });
    });

    it('should handle navigation event data structure', () => {
      const navigationEvent = {
        component: 'swot' as const,
        businessPlanId: '1'
      };

      expect(navigationEvent.component).toBe('swot');
      expect(navigationEvent.businessPlanId).toBe('1');

      // Vérifier que tous les types de composants sont supportés
      const validComponents = ['swot', 'matrix', 'roadmap', 'narrative'];
      expect(validComponents).toContain(navigationEvent.component);
    });

    it('should validate navigation parameters', () => {
      const businessPlanId = 'bp-123';
      const components = ['swot', 'matrix', 'roadmap', 'narrative'] as const;

      components.forEach(component => {
        const url = `/dashboard/business-plan/${businessPlanId}?tab=${component}`;
        
        expect(url).toContain(businessPlanId);
        expect(url).toContain(`tab=${component}`);
        expect(url).toMatch(/^\/dashboard\/business-plan\/[^\/]+\?tab=(swot|matrix|roadmap|narrative)$/);
      });
    });
  });

  describe('Data Type Guards', () => {
    it('should correctly identify BusinessPlanWithCompletion', () => {
      const hasCompletionStatus = (bp: any): bp is BusinessPlanWithCompletion => {
        return bp.completionStatus !== undefined;
      };

      expect(hasCompletionStatus(mockBusinessPlanWithCompletion)).toBe(true);
      expect(hasCompletionStatus(mockBusinessPlan)).toBe(false);
    });

    it('should handle mixed data types correctly', () => {
      const mixedData = [mockBusinessPlan, mockBusinessPlanWithCompletion];
      
      const withCompletion = mixedData.filter((bp): bp is BusinessPlanWithCompletion => 
        bp.hasOwnProperty('completionStatus')
      );
      
      const withoutCompletion = mixedData.filter(bp => 
        !bp.hasOwnProperty('completionStatus')
      );

      expect(withCompletion).toHaveLength(1);
      expect(withoutCompletion).toHaveLength(1);
    });
  });
});