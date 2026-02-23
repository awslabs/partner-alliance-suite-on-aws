import { SourceDataService } from '../../../../src/domains/narratives/services/source-data.service';
import { SourceType } from '../../../../src/domains/narratives/types/narrative.types';
import { DynamoDBDocumentClient } from '@aws-sdk/lib-dynamodb';
import { beforeEach, describe, expect, it, vi } from 'vitest';

/**
 * Tests supplémentaires pour améliorer le coverage des branches de SourceDataService
 * Focus sur les cas limites et les chemins alternatifs
 */

vi.mock('@aws-sdk/client-dynamodb');
vi.mock('@aws-sdk/lib-dynamodb');

const mockSend = vi.fn();
const mockDynamoDBDocumentClient = {
  send: mockSend
} as unknown as DynamoDBDocumentClient;

vi.mocked(DynamoDBDocumentClient.from).mockReturnValue(mockDynamoDBDocumentClient);

describe('SourceDataService - Branch Coverage', () => {
  let service: SourceDataService;

  beforeEach(() => {
    mockSend.mockClear(); // Clear only mockSend, not all mocks
    service = new SourceDataService();
  });

  describe('Solution Matrix - Edge Cases', () => {
    it('should handle matrix with empty roadmap', async () => {
      const mockMatrix = {
        Item: {
          id: 'matrix-123',
          name: 'Test Matrix',
          verticalHeaders: ['S1'],
          horizontalHeaders: ['H1'],
          cells: { '0-0': 'Content' },
          roadmap: null // No roadmap
        }
      };

      // Mock both calls: getBasicSourceData and getRoadmapData
      mockSend
        .mockResolvedValueOnce(mockMatrix) // getBasicSourceData
        .mockResolvedValueOnce(mockMatrix); // getRoadmapData

      const result = await service.getSourceData(SourceType.SOLUTION_MATRIX, 'matrix-123');

      expect(result).toBeDefined();
      expect(result.name).toBe('Test Matrix');
      expect(result.roadmap).toBeDefined();
      expect(result.roadmap?.workstreams).toEqual([]);
    });

    it('should handle matrix with roadmap but no workstreams', async () => {
      const mockMatrix = {
        Item: {
          id: 'matrix-123',
          name: 'Test Matrix',
          verticalHeaders: ['S1'],
          horizontalHeaders: ['H1'],
          cells: { '0-0': 'Content' },
          roadmap: {
            startQuarter: 'Q1 2024',
            endQuarter: 'Q4 2024',
            workstreams: [] // Empty workstreams
          }
        }
      };

      mockSend
        .mockResolvedValueOnce(mockMatrix)
        .mockResolvedValueOnce(mockMatrix);

      const result = await service.getSourceData(SourceType.SOLUTION_MATRIX, 'matrix-123');

      expect(result).toBeDefined();
      expect(result.roadmap).toBeDefined();
      expect(result.roadmap?.workstreams).toEqual([]);
    });

    it('should handle matrix with workstream but no activities', async () => {
      const mockMatrix = {
        Item: {
          id: 'matrix-123',
          name: 'Test Matrix',
          verticalHeaders: ['S1'],
          horizontalHeaders: ['H1'],
          cells: { '0-0': 'Content' },
          roadmap: {
            startQuarter: 'Q1 2024',
            endQuarter: 'Q4 2024',
            workstreams: [
              {
                id: 'ws-1',
                name: 'Workstream 1',
                activities: [] // No activities
              }
            ]
          }
        }
      };

      mockSend
        .mockResolvedValueOnce(mockMatrix)
        .mockResolvedValueOnce(mockMatrix);

      const result = await service.getSourceData(SourceType.SOLUTION_MATRIX, 'matrix-123');

      expect(result).toBeDefined();
      expect(result.roadmap?.workstreams[0].activities).toEqual([]);
    });

    it('should handle matrix with roadmap but no milestones', async () => {
      const mockMatrix = {
        Item: {
          id: 'matrix-123',
          name: 'Test Matrix',
          verticalHeaders: ['S1'],
          horizontalHeaders: ['H1'],
          cells: { '0-0': 'Content' },
          roadmap: {
            startQuarter: 'Q1 2024',
            endQuarter: 'Q4 2024',
            workstreams: [
              {
                id: 'ws-1',
                name: 'Workstream 1',
                activities: [
                  {
                    id: 'act-1',
                    name: 'Activity 1',
                    startDate: '2024-01-01',
                    endDate: '2024-03-31'
                  }
                ]
              }
            ],
            milestones: [] // No milestones
          }
        }
      };

      mockSend
        .mockResolvedValueOnce(mockMatrix)
        .mockResolvedValueOnce(mockMatrix);

      const result = await service.getSourceData(SourceType.SOLUTION_MATRIX, 'matrix-123');

      expect(result).toBeDefined();
      expect(result.roadmap?.milestones).toEqual([]);
    });

    it('should handle matrix with undefined roadmap properties', async () => {
      const mockMatrix = {
        Item: {
          id: 'matrix-123',
          name: 'Test Matrix',
          verticalHeaders: ['S1'],
          horizontalHeaders: ['H1'],
          cells: { '0-0': 'Content' },
          roadmap: {
            startQuarter: 'Q1 2024',
            endQuarter: 'Q4 2024'
            // workstreams and milestones are undefined
          }
        }
      };

      mockSend
        .mockResolvedValueOnce(mockMatrix)
        .mockResolvedValueOnce(mockMatrix);

      const result = await service.getSourceData(SourceType.SOLUTION_MATRIX, 'matrix-123');

      expect(result).toBeDefined();
      expect(result.roadmap).toBeDefined();
    });
  });

  describe('CVP - Edge Cases', () => {
    it('should handle CVP with empty sections', async () => {
      const mockCVP = {
        Item: {
          id: 'cvp-123',
          title: 'Test CVP',
          sections: [] // Empty sections
        }
      };

      mockSend
        .mockResolvedValueOnce(mockCVP)
        .mockResolvedValueOnce(mockCVP);

      const result = await service.getSourceData(SourceType.CVP, 'cvp-123');

      expect(result).toBeDefined();
      expect(result.name).toBe('Test CVP');
    });

    it('should handle CVP with section but no content', async () => {
      const mockCVP = {
        Item: {
          id: 'cvp-123',
          title: 'Test CVP',
          sections: [
            {
              id: 'section-1',
              title: 'Section 1',
              content: '' // Empty content
            }
          ]
        }
      };

      mockSend
        .mockResolvedValueOnce(mockCVP)
        .mockResolvedValueOnce(mockCVP);

      const result = await service.getSourceData(SourceType.CVP, 'cvp-123');

      expect(result).toBeDefined();
    });

    it('should handle CVP with null sections', async () => {
      const mockCVP = {
        Item: {
          id: 'cvp-123',
          title: 'Test CVP',
          sections: null // Null sections
        }
      };

      mockSend
        .mockResolvedValueOnce(mockCVP)
        .mockResolvedValueOnce(mockCVP);

      const result = await service.getSourceData(SourceType.CVP, 'cvp-123');

      expect(result).toBeDefined();
    });

    it('should handle CVP with undefined properties', async () => {
      const mockCVP = {
        Item: {
          id: 'cvp-123',
          title: 'Test CVP'
          // sections is undefined
        }
      };

      mockSend
        .mockResolvedValueOnce(mockCVP)
        .mockResolvedValueOnce(mockCVP);

      const result = await service.getSourceData(SourceType.CVP, 'cvp-123');

      expect(result).toBeDefined();
      expect(result.name).toBe('Test CVP');
    });
  });

  describe('Business Plan - Edge Cases', () => {
    it('should handle business plan with no SWOT', async () => {
      const mockBusinessPlan = {
        Item: {
          id: 'bp-123',
          title: 'Test Business Plan',
          date: '2024-01-01'
          // No swotId
        }
      };

      mockSend
        .mockResolvedValueOnce(mockBusinessPlan)
        .mockResolvedValueOnce(mockBusinessPlan);

      const result = await service.getSourceData(SourceType.BUSINESS_PLAN, 'bp-123');

      expect(result).toBeDefined();
      expect(result.name).toBe('Test Business Plan');
    });

    it('should handle business plan with SWOT but no items', async () => {
      const mockBusinessPlan = {
        Item: {
          id: 'bp-123',
          title: 'Test Business Plan',
          date: '2024-01-01',
          swotId: 'swot-123'
        }
      };

      const mockSwotItems = []; // Empty SWOT items

      mockSend
        .mockResolvedValueOnce(mockBusinessPlan) // getBasicSourceData
        .mockResolvedValueOnce(mockBusinessPlan) // getRoadmapData
        .mockResolvedValueOnce({ Items: mockSwotItems }); // getSwotAnalysis - QueryCommand returns Items array

      const result = await service.getSourceData(SourceType.BUSINESS_PLAN, 'bp-123');

      expect(result).toBeDefined();
      expect(result.swotAnalysis).toBeDefined();
      expect(result.swotAnalysis?.strengths).toEqual([]);
      expect(result.swotAnalysis?.weaknesses).toEqual([]);
      expect(result.swotAnalysis?.opportunities).toEqual([]);
      expect(result.swotAnalysis?.threats).toEqual([]);
    });

    it('should handle business plan with SWOT items missing action plans', async () => {
      const mockBusinessPlan = {
        Item: {
          id: 'bp-123',
          title: 'Test Business Plan',
          date: '2024-01-01',
          swotId: 'swot-123'
        }
      };

      const mockSwotItems = [
        {
          id: 'swot-1',
          businessPlanId: 'bp-123',
          category: 'strengths',
          title: 'Strength 1',
          description: 'Description 1'
          // No actionPlan
        },
        {
          id: 'swot-2',
          businessPlanId: 'bp-123',
          category: 'weaknesses',
          title: 'Weakness 1',
          description: 'Description 1',
          actionPlan: '' // Empty action plan
        }
      ];

      mockSend
        .mockResolvedValueOnce(mockBusinessPlan) // getBasicSourceData
        .mockResolvedValueOnce({ Item: null }) // getRoadmapData - SolutionMatrix (no roadmap)
        .mockResolvedValueOnce({ Item: null }) // getRoadmapData - CVP (no roadmap)
        .mockResolvedValueOnce({ Items: mockSwotItems }); // getSwotAnalysis - QueryCommand returns Items array

      const result = await service.getSourceData(SourceType.BUSINESS_PLAN, 'bp-123');

      // Verify mockSend was called 4 times
      expect(mockSend).toHaveBeenCalledTimes(4);
      
      expect(result).toBeDefined();
      expect(result.swotAnalysis).toBeDefined();
      expect(result.swotAnalysis?.strengths).toHaveLength(1);
      expect(result.swotAnalysis?.weaknesses).toHaveLength(1);
    });

    it('should handle business plan with only one SWOT category', async () => {
      const mockBusinessPlan = {
        Item: {
          id: 'bp-123',
          title: 'Test Business Plan',
          date: '2024-01-01',
          swotId: 'swot-123'
        }
      };

      const mockSwotItems = [
        {
          id: 'swot-1',
          businessPlanId: 'bp-123',
          category: 'strengths',
          title: 'Strength 1',
          description: 'Description 1',
          actionPlan: 'Action 1'
        }
        // Only strengths, no other categories
      ];

      mockSend
        .mockResolvedValueOnce(mockBusinessPlan) // getBasicSourceData
        .mockResolvedValueOnce({ Item: null }) // getRoadmapData - SolutionMatrix (no roadmap)
        .mockResolvedValueOnce({ Item: null }) // getRoadmapData - CVP (no roadmap)
        .mockResolvedValueOnce({ Items: mockSwotItems }); // getSwotAnalysis - QueryCommand returns Items array

      const result = await service.getSourceData(SourceType.BUSINESS_PLAN, 'bp-123');

      // Verify mockSend was called 4 times
      expect(mockSend).toHaveBeenCalledTimes(4);
      
      expect(result).toBeDefined();
      expect(result.swotAnalysis).toBeDefined();
      expect(result.swotAnalysis?.strengths).toHaveLength(1);
      expect(result.swotAnalysis?.weaknesses).toEqual([]);
      expect(result.swotAnalysis?.opportunities).toEqual([]);
      expect(result.swotAnalysis?.threats).toEqual([]);
    });

    it('should handle business plan with null SWOT data', async () => {
      const mockBusinessPlan = {
        Item: {
          id: 'bp-123',
          title: 'Test Business Plan',
          date: '2024-01-01',
          swotId: 'swot-123'
        }
      };

      mockSend
        .mockResolvedValueOnce(mockBusinessPlan) // getBasicSourceData
        .mockResolvedValueOnce(mockBusinessPlan) // getRoadmapData
        .mockResolvedValueOnce({ Items: [] }); // Empty SWOT response - QueryCommand returns empty Items array

      const result = await service.getSourceData(SourceType.BUSINESS_PLAN, 'bp-123');

      expect(result).toBeDefined();
      expect(result.swotAnalysis).toBeDefined();
    });
  });

  describe('Error Handling - Additional Cases', () => {
    it('should handle DynamoDB error with no message', async () => {
      const error = new Error();
      error.message = '';
      mockSend.mockRejectedValueOnce(error);

      await expect(
        service.getSourceData(SourceType.SOLUTION_MATRIX, 'matrix-123')
      ).rejects.toThrow();
    });

    it('should handle DynamoDB error with special characters', async () => {
      const error = new Error('Error with special chars: <>&"\'');
      mockSend.mockRejectedValueOnce(error);

      await expect(
        service.getSourceData(SourceType.CVP, 'cvp-123')
      ).rejects.toThrow();
    });

    it('should handle timeout errors', async () => {
      const error = new Error('Request timeout');
      error.name = 'TimeoutError';
      mockSend.mockRejectedValueOnce(error);

      await expect(
        service.getSourceData(SourceType.BUSINESS_PLAN, 'bp-123')
      ).rejects.toThrow();
    });

    it('should handle network errors', async () => {
      const error = new Error('Network error');
      error.name = 'NetworkError';
      mockSend.mockRejectedValueOnce(error);

      await expect(
        service.getSourceData(SourceType.SOLUTION_MATRIX, 'matrix-123')
      ).rejects.toThrow();
    });
  });

  describe('Data Formatting - Edge Cases', () => {
    it('should handle matrix with very long cell content', async () => {
      const longContent = 'A'.repeat(10000);
      const mockMatrix = {
        Item: {
          id: 'matrix-123',
          name: 'Test Matrix',
          verticalHeaders: ['S1'],
          horizontalHeaders: ['H1'],
          cells: { '0-0': longContent }
        }
      };

      mockSend
        .mockResolvedValueOnce(mockMatrix)
        .mockResolvedValueOnce(mockMatrix);

      const result = await service.getSourceData(SourceType.SOLUTION_MATRIX, 'matrix-123');

      expect(result).toBeDefined();
    });

    it('should handle CVP with very long title', async () => {
      const longTitle = 'Title '.repeat(100);
      const mockCVP = {
        Item: {
          id: 'cvp-123',
          title: longTitle,
          sections: []
        }
      };

      mockSend
        .mockResolvedValueOnce(mockCVP)
        .mockResolvedValueOnce(mockCVP);

      const result = await service.getSourceData(SourceType.CVP, 'cvp-123');

      expect(result).toBeDefined();
      expect(result.name).toBe(longTitle);
    });

    it('should handle business plan with special characters in title', async () => {
      const specialTitle = 'Plan & Strategy <2024> "Special"';
      const mockBusinessPlan = {
        Item: {
          id: 'bp-123',
          title: specialTitle,
          date: '2024-01-01'
        }
      };

      mockSend
        .mockResolvedValueOnce(mockBusinessPlan)
        .mockResolvedValueOnce(mockBusinessPlan);

      const result = await service.getSourceData(SourceType.BUSINESS_PLAN, 'bp-123');

      expect(result).toBeDefined();
      expect(result.name).toBe(specialTitle);
    });

    it('should handle matrix with unicode characters', async () => {
      const mockMatrix = {
        Item: {
          id: 'matrix-123',
          name: 'Matrice 中文 العربية 🚀',
          verticalHeaders: ['Service 日本語'],
          horizontalHeaders: ['Secteur français'],
          cells: { '0-0': 'Contenu avec émojis 🎉' }
        }
      };

      mockSend
        .mockResolvedValueOnce(mockMatrix)
        .mockResolvedValueOnce(mockMatrix);

      const result = await service.getSourceData(SourceType.SOLUTION_MATRIX, 'matrix-123');

      expect(result).toBeDefined();
      expect(result.name).toContain('中文');
    });
  });

  describe('Roadmap Data Extraction - Additional Cases', () => {
    it('should handle roadmap with activity missing dates', async () => {
      const mockMatrix = {
        Item: {
          id: 'matrix-123',
          name: 'Test Matrix',
          verticalHeaders: ['S1'],
          horizontalHeaders: ['H1'],
          cells: { '0-0': 'Content' },
          roadmap: {
            startQuarter: 'Q1 2024',
            endQuarter: 'Q4 2024',
            workstreams: [
              {
                id: 'ws-1',
                name: 'Workstream 1',
                activities: [
                  {
                    id: 'act-1',
                    name: 'Activity 1'
                    // Missing startDate and endDate
                  }
                ]
              }
            ]
          }
        }
      };

      mockSend
        .mockResolvedValueOnce(mockMatrix)
        .mockResolvedValueOnce(mockMatrix);

      const result = await service.getSourceData(SourceType.SOLUTION_MATRIX, 'matrix-123');

      expect(result).toBeDefined();
      expect(result.roadmap?.workstreams[0].activities).toHaveLength(1);
    });

    it('should handle roadmap with milestone missing target date', async () => {
      const mockMatrix = {
        Item: {
          id: 'matrix-123',
          name: 'Test Matrix',
          verticalHeaders: ['S1'],
          horizontalHeaders: ['H1'],
          cells: { '0-0': 'Content' },
          roadmap: {
            startQuarter: 'Q1 2024',
            endQuarter: 'Q4 2024',
            workstreams: [],
            milestones: [
              {
                id: 'ms-1',
                name: 'Milestone 1'
                // Missing targetDate
              }
            ]
          }
        }
      };

      mockSend
        .mockResolvedValueOnce(mockMatrix)
        .mockResolvedValueOnce(mockMatrix);

      const result = await service.getSourceData(SourceType.SOLUTION_MATRIX, 'matrix-123');

      expect(result).toBeDefined();
      expect(result.roadmap?.milestones).toHaveLength(1);
    });

    it('should handle roadmap with null workstream properties', async () => {
      const mockMatrix = {
        Item: {
          id: 'matrix-123',
          name: 'Test Matrix',
          verticalHeaders: ['S1'],
          horizontalHeaders: ['H1'],
          cells: { '0-0': 'Content' },
          roadmap: {
            startQuarter: 'Q1 2024',
            endQuarter: 'Q4 2024',
            workstreams: [
              {
                id: 'ws-1',
                name: null, // Null name
                description: null,
                activities: null
              }
            ]
          }
        }
      };

      mockSend
        .mockResolvedValueOnce(mockMatrix)
        .mockResolvedValueOnce(mockMatrix);

      const result = await service.getSourceData(SourceType.SOLUTION_MATRIX, 'matrix-123');

      expect(result).toBeDefined();
    });
  });
});
