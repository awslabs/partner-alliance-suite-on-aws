import { describe, it, expect, beforeEach, vi } from 'vitest';
import { SourceDataService } from '../../../../src/domains/narratives/services/source-data.service';
import { SourceType } from '../../../../src/domains/narratives/types/narrative.types';
import { mockClient } from 'aws-sdk-client-mock';
import { DynamoDBDocumentClient, GetCommand } from '@aws-sdk/lib-dynamodb';

const dynamoMock = mockClient(DynamoDBDocumentClient);

describe('SourceDataService - ULTRA COVERAGE', () => {
  let service: SourceDataService;

  beforeEach(() => {
    vi.clearAllMocks();
    dynamoMock.reset();
    service = new SourceDataService();
  });

  // ========================================
  // TESTS POUR getSwotAnalysis (NON COUVERT)
  // ========================================

  describe('getSwotAnalysis - Private Method Coverage', () => {
    it('should retrieve SWOT analysis for business plan', async () => {
      const mockBP = { id: 'bp-1', title: 'Test BP' };
      const mockSwot = {
        businessPlanId: 'bp-1',
        items: [
          { id: 's1', content: 'Strong team', category: 'strengths' },
          { id: 'w1', content: 'Limited budget', category: 'weaknesses' },
          { id: 'o1', content: 'Market growth', category: 'opportunities' },
          { id: 't1', content: 'Competition', category: 'threats' }
        ]
      };

      dynamoMock.on(GetCommand)
        .resolvesOnce({ Item: mockBP })      // getBasicSourceData
        .resolvesOnce({ Item: null })        // getRoadmapData - matrix
        .resolvesOnce({ Item: null })        // getRoadmapData - CVP
        .resolvesOnce({ Item: mockSwot });   // getSwotAnalysis

      const result = await service.getSourceData(SourceType.BUSINESS_PLAN, 'bp-1');
      
      expect(result.swotAnalysis).toBeDefined();
      expect(result.swotAnalysis?.strengths).toHaveLength(1);
      expect(result.swotAnalysis?.weaknesses).toHaveLength(1);
      expect(result.swotAnalysis?.opportunities).toHaveLength(1);
      expect(result.swotAnalysis?.threats).toHaveLength(1);
    });

    it('should handle SWOT analysis not found', async () => {
      dynamoMock.on(GetCommand).resolvesOnce({ Item: undefined });

      await expect(
        service.getSourceData(SourceType.BUSINESS_PLAN, 'bp-nonexistent')
      ).rejects.toThrow('Source business-plan avec ID bp-nonexistent non trouvée');
    });

    it('should handle SWOT with empty categories', async () => {
      const mockBP = { id: 'bp-2', title: 'Test BP' };
      const mockSwot = {
        businessPlanId: 'bp-2',
        items: []
      };

      dynamoMock.on(GetCommand)
        .resolvesOnce({ Item: mockBP })
        .resolvesOnce({ Item: null })
        .resolvesOnce({ Item: null })
        .resolvesOnce({ Item: mockSwot });

      const result = await service.getSourceData(SourceType.BUSINESS_PLAN, 'bp-2');
      
      expect(result.swotAnalysis).toBeDefined();
      expect(result.swotAnalysis?.strengths).toEqual([]);
      expect(result.swotAnalysis?.weaknesses).toEqual([]);
      expect(result.swotAnalysis?.opportunities).toEqual([]);
      expect(result.swotAnalysis?.threats).toEqual([]);
    });

    it('should handle SWOT with null categories', async () => {
      const mockBP = { id: 'bp-3', title: 'Test BP' };
      const mockSwot = {
        businessPlanId: 'bp-3',
        items: null
      };

      dynamoMock.on(GetCommand)
        .resolvesOnce({ Item: mockBP })
        .resolvesOnce({ Item: null })
        .resolvesOnce({ Item: null })
        .resolvesOnce({ Item: mockSwot });

      const result = await service.getSourceData(SourceType.BUSINESS_PLAN, 'bp-3');
      
      expect(result.swotAnalysis).toBeDefined();
      expect(result.swotAnalysis?.strengths).toEqual([]);
    });

    it('should handle SWOT with malformed items', async () => {
      const mockBP = { id: 'bp-4', title: 'Test BP' };
      const mockSwot = {
        businessPlanId: 'bp-4',
        items: [
          { id: 's1', category: 'strengths' }, // Missing content - still valid
          { id: 'w1', content: 'Valid weakness', category: 'weaknesses' }
        ]
      };

      dynamoMock.on(GetCommand)
        .resolvesOnce({ Item: mockBP })
        .resolvesOnce({ Item: null })
        .resolvesOnce({ Item: null })
        .resolvesOnce({ Item: mockSwot });

      const result = await service.getSourceData(SourceType.BUSINESS_PLAN, 'bp-4');
      
      expect(result.swotAnalysis).toBeDefined();
      expect(result.swotAnalysis?.strengths).toHaveLength(1);
      expect(result.swotAnalysis?.weaknesses).toHaveLength(1);
    });
  });

  // ========================================
  // TESTS POUR getBusinessPlanRoadmap (NON COUVERT)
  // ========================================

  describe('getBusinessPlanRoadmap - Private Method Coverage', () => {
    it('should retrieve roadmap for business plan', async () => {
      const mockBP = { id: 'bp-1', title: 'Test Business Plan' };
      const mockMatrix = {
        id: 'matrix-1',
        roadmap: {
          workstreams: [
            {
              id: 'ws1',
              name: 'Development',
              description: 'Dev workstream',
              activities: [
                {
                  id: 'act1',
                  name: 'Setup',
                  description: 'Initial setup',
                  startDate: '2024-01-01',
                  endDate: '2024-02-01'
                }
              ]
            }
          ],
          milestones: [
            {
              id: 'ms1',
              name: 'Launch',
              description: 'Product launch',
              targetDate: '2024-06-01',
              workstreamId: 'ws1'
            }
          ]
        }
      };

      dynamoMock.on(GetCommand)
        .resolvesOnce({ Item: mockBP })
        .resolvesOnce({ Item: mockMatrix })
        .resolvesOnce({ Item: null });

      const result = await service.getSourceData(SourceType.BUSINESS_PLAN, 'bp-1');
      
      expect(result.roadmap).toBeDefined();
      expect(result.roadmap.workstreams).toHaveLength(1);
      expect(result.roadmap.milestones).toHaveLength(1);
    });

    it('should handle business plan without roadmap', async () => {
      const mockBP = { id: 'bp-2', title: 'Test Business Plan' };

      dynamoMock.on(GetCommand)
        .resolvesOnce({ Item: mockBP })
        .resolvesOnce({ Item: null })
        .resolvesOnce({ Item: null })
        .resolvesOnce({ Item: null });

      const result = await service.getSourceData(SourceType.BUSINESS_PLAN, 'bp-2');
      
      expect(result.roadmap).toEqual({ workstreams: [], milestones: [] });
    });

    it('should handle business plan with null roadmap', async () => {
      const mockBP = { id: 'bp-3', title: 'Test Business Plan' };

      dynamoMock.on(GetCommand)
        .resolvesOnce({ Item: mockBP })
        .resolvesOnce({ Item: null })
        .resolvesOnce({ Item: null })
        .resolvesOnce({ Item: null });

      const result = await service.getSourceData(SourceType.BUSINESS_PLAN, 'bp-3');
      
      expect(result.roadmap).toEqual({ workstreams: [], milestones: [] });
    });

    it('should handle business plan with empty roadmap', async () => {
      const mockBP = { id: 'bp-4', title: 'Test Business Plan' };
      const mockMatrix = {
        id: 'matrix-1',
        roadmap: {
          workstreams: [],
          milestones: []
        }
      };

      dynamoMock.on(GetCommand)
        .resolvesOnce({ Item: mockBP })
        .resolvesOnce({ Item: mockMatrix })
        .resolvesOnce({ Item: null });

      const result = await service.getSourceData(SourceType.BUSINESS_PLAN, 'bp-4');
      
      expect(result.roadmap).toBeDefined();
      expect(result.roadmap.workstreams).toEqual([]);
      expect(result.roadmap.milestones).toEqual([]);
    });

    it('should handle roadmap with malformed workstreams', async () => {
      const mockBP = { id: 'bp-5', title: 'Test Business Plan' };
      const mockMatrix = {
        id: 'matrix-1',
        roadmap: {
          workstreams: [
            { id: 'ws1', name: 'Sans titre', activities: [] },
            { id: 'ws2', name: 'Valid', activities: [] }
          ],
          milestones: []
        }
      };

      dynamoMock.on(GetCommand)
        .resolvesOnce({ Item: mockBP })
        .resolvesOnce({ Item: mockMatrix })
        .resolvesOnce({ Item: null });

      const result = await service.getSourceData(SourceType.BUSINESS_PLAN, 'bp-5');
      
      expect(result.roadmap).toBeDefined();
      expect(result.roadmap.workstreams.length).toBeGreaterThan(0);
    });

    it('should handle roadmap with malformed milestones', async () => {
      const mockBP = { id: 'bp-6', title: 'Test Business Plan' };
      const mockMatrix = {
        id: 'matrix-1',
        roadmap: {
          workstreams: [
            {
              id: 'ws1',
              name: 'Dev',
              activities: []
            }
          ],
          milestones: [
            { id: 'ms1', name: 'Sans titre', targetDate: '' },
            { id: 'ms2', name: 'Valid', targetDate: '' }
          ]
        }
      };

      dynamoMock.on(GetCommand)
        .resolvesOnce({ Item: mockBP })
        .resolvesOnce({ Item: mockMatrix })
        .resolvesOnce({ Item: null });

      const result = await service.getSourceData(SourceType.BUSINESS_PLAN, 'bp-6');
      
      expect(result.roadmap).toBeDefined();
      expect(result.roadmap.milestones.length).toBeGreaterThan(0);
    });
  });

  // ========================================
  // TESTS POUR getEnterpriseContext (NON COUVERT)
  // ========================================

  describe('getEnterpriseContext - Private Method Coverage', () => {
    it('should retrieve enterprise context for user', async () => {
      const mockCVP = { id: 'cvp-1', title: 'Test CVP', problem: 'Test', solution: 'Test' };
      const mockEnterprise = {
        userId: 'user-1',
        name: 'Acme Corp',
        sector: 'Technology',
        size: 'Large',
        description: 'Tech company',
        strategy: 'Growth',
        revenue: '100M',
        employeeCount: 500,
        website: 'https://acme.com',
        headquarters: 'San Francisco'
      };

      dynamoMock.on(GetCommand)
        .resolvesOnce({ Item: mockCVP })
        .resolvesOnce({ Item: mockCVP })
        .resolvesOnce({ Item: mockEnterprise });

      const result = await service.getSourceData(SourceType.CVP, 'cvp-1', 'user-1');
      
      expect(result.enterpriseContext).toBeDefined();
      expect(result.enterpriseContext?.name).toBe('Acme Corp');
      expect(result.enterpriseContext?.sector).toBe('Technology');
    });

    it('should handle enterprise context not found', async () => {
      const mockCVP = { id: 'cvp-1', title: 'Test CVP', problem: 'Test', solution: 'Test' };

      dynamoMock.on(GetCommand)
        .resolvesOnce({ Item: mockCVP })
        .resolvesOnce({ Item: mockCVP })
        .resolvesOnce({ Item: null });

      const result = await service.getSourceData(SourceType.CVP, 'cvp-1', 'user-nonexistent');
      
      expect(result.enterpriseContext).toBeUndefined();
    });

    it('should handle enterprise context with minimal data', async () => {
      const mockCVP = { id: 'cvp-1', title: 'Test CVP', problem: 'Test', solution: 'Test' };
      const mockEnterprise = {
        userId: 'user-2',
        name: 'Minimal Corp'
      };

      dynamoMock.on(GetCommand)
        .resolvesOnce({ Item: mockCVP })
        .resolvesOnce({ Item: mockCVP })
        .resolvesOnce({ Item: mockEnterprise });

      const result = await service.getSourceData(SourceType.CVP, 'cvp-1', 'user-2');
      
      expect(result.enterpriseContext).toBeDefined();
      expect(result.enterpriseContext?.name).toBe('Minimal Corp');
    });

    it('should handle enterprise context with null fields', async () => {
      const mockCVP = { id: 'cvp-1', title: 'Test CVP', problem: 'Test', solution: 'Test' };
      const mockEnterprise = {
        userId: 'user-3',
        name: 'Null Fields Corp',
        sector: null,
        size: null
      };

      dynamoMock.on(GetCommand)
        .resolvesOnce({ Item: mockCVP })
        .resolvesOnce({ Item: mockCVP })
        .resolvesOnce({ Item: mockEnterprise });

      const result = await service.getSourceData(SourceType.CVP, 'cvp-1', 'user-3');
      
      expect(result.enterpriseContext).toBeDefined();
      expect(result.enterpriseContext?.name).toBe('Null Fields Corp');
    });

    it('should handle enterprise context with empty arrays', async () => {
      const mockCVP = { id: 'cvp-1', title: 'Test CVP', problem: 'Test', solution: 'Test' };
      const mockEnterprise = {
        userId: 'user-4',
        name: 'Empty Arrays Corp'
      };

      dynamoMock.on(GetCommand)
        .resolvesOnce({ Item: mockCVP })
        .resolvesOnce({ Item: mockCVP })
        .resolvesOnce({ Item: mockEnterprise });

      const result = await service.getSourceData(SourceType.CVP, 'cvp-1', 'user-4');
      
      expect(result.enterpriseContext).toBeDefined();
      expect(result.enterpriseContext?.name).toBe('Empty Arrays Corp');
    });

    it('should not fetch enterprise context when userId not provided', async () => {
      const mockCVP = {
        id: 'cvp-1',
        title: 'Test CVP',
        problem: 'Test problem',
        solution: 'Test solution'
      };

      dynamoMock.on(GetCommand)
        .resolvesOnce({ Item: mockCVP })
        .resolvesOnce({ Item: mockCVP });

      const result = await service.getSourceData(SourceType.CVP, 'cvp-1');
      
      expect(result.enterpriseContext).toBeUndefined();
    });
  });

  // ========================================
  // TESTS POUR extractSourceSpecificData - EDGE CASES
  // ========================================

  describe('extractSourceSpecificData - Edge Cases', () => {
    it('should handle business plan with missing optional fields', async () => {
      const mockBP = {
        id: 'bp-1',
        title: 'Minimal BP'
      };

      dynamoMock.on(GetCommand)
        .resolvesOnce({ Item: mockBP })
        .resolvesOnce({ Item: null })
        .resolvesOnce({ Item: null })
        .resolvesOnce({ Item: null });

      const result = await service.getSourceData(SourceType.BUSINESS_PLAN, 'bp-1');
      
      expect(result.data.title).toBe('Minimal BP');
      expect(result.data.date).toBe('');
    });

    it('should handle solution matrix with array-based cells', async () => {
      const mockMatrix = {
        id: 'matrix-1',
        name: 'Test Matrix',
        cells: [
          [
            { content: { customText: 'Cell 0-0' } },
            { content: { customText: 'Cell 0-1' } }
          ],
          [
            { content: { customText: 'Cell 1-0' } },
            { content: { customText: 'Cell 1-1' } }
          ]
        ]
      };

      dynamoMock.on(GetCommand)
        .resolvesOnce({ Item: mockMatrix })
        .resolvesOnce({ Item: mockMatrix });

      const result = await service.getSourceData(SourceType.SOLUTION_MATRIX, 'matrix-1');
      
      expect(result.data.cells).toBeDefined();
      expect(result.data.verticalHeaders).toHaveLength(2);
      expect(result.data.horizontalHeaders).toHaveLength(2);
    });

    it('should handle solution matrix with empty cells array', async () => {
      const mockMatrix = {
        id: 'matrix-2',
        name: 'Empty Matrix',
        cells: []
      };

      dynamoMock.on(GetCommand)
        .resolvesOnce({ Item: mockMatrix })
        .resolvesOnce({ Item: mockMatrix });

      const result = await service.getSourceData(SourceType.SOLUTION_MATRIX, 'matrix-2');
      
      expect(result.data.cells).toBeDefined();
      expect(Object.keys(result.data.cells).length).toBe(0);
    });

    it('should handle solution matrix with malformed cells', async () => {
      const mockMatrix = {
        id: 'matrix-3',
        name: 'Malformed Matrix',
        cells: [
          [
            null,
            { content: null },
            { content: { customText: null } },
            {}
          ]
        ]
      };

      dynamoMock.on(GetCommand)
        .resolvesOnce({ Item: mockMatrix })
        .resolvesOnce({ Item: mockMatrix });

      const result = await service.getSourceData(SourceType.SOLUTION_MATRIX, 'matrix-3');
      
      expect(result.data.cells).toBeDefined();
    });

    it('should handle CVP with empty benefits array', async () => {
      const mockCVP = {
        id: 'cvp-1',
        title: 'Test CVP',
        problem: 'Test problem',
        solution: 'Test solution',
        benefits: []
      };

      dynamoMock.on(GetCommand)
        .resolvesOnce({ Item: mockCVP })
        .resolvesOnce({ Item: mockCVP });

      const result = await service.getSourceData(SourceType.CVP, 'cvp-1');
      
      expect(result.data.benefits).toEqual([]);
    });

    it('should handle CVP with null benefits', async () => {
      const mockCVP = {
        id: 'cvp-2',
        title: 'Test CVP',
        problem: 'Test problem',
        solution: 'Test solution',
        benefits: null
      };

      dynamoMock.on(GetCommand)
        .resolvesOnce({ Item: mockCVP })
        .resolvesOnce({ Item: mockCVP });

      const result = await service.getSourceData(SourceType.CVP, 'cvp-2');
      
      expect(result.data.benefits).toBeDefined();
    });
  });

  // ========================================
  // TESTS POUR formatRoadmapData - EDGE CASES
  // ========================================

  describe('formatRoadmapData - Edge Cases', () => {
    it('should handle roadmap with activities missing dates', async () => {
      const mockCVP = {
        id: 'cvp-1',
        title: 'Test CVP',
        problem: 'Test',
        solution: 'Test',
        roadmap: {
          workstreams: [
            {
              id: 'ws1',
              name: 'Dev',
              activities: [
                {
                  id: 'act1',
                  name: 'Task'
                }
              ]
            }
          ],
          milestones: []
        }
      };

      dynamoMock.on(GetCommand)
        .resolvesOnce({ Item: mockCVP })
        .resolvesOnce({ Item: mockCVP });

      const result = await service.getSourceData(SourceType.CVP, 'cvp-1');
      
      expect(result.roadmap.workstreams[0].activities[0]).toBeDefined();
      expect(result.roadmap.workstreams[0].activities[0].name).toBe('Task');
    });

    it('should handle roadmap with milestones missing workstreamId', async () => {
      const mockCVP = {
        id: 'cvp-1',
        title: 'Test CVP',
        problem: 'Test',
        solution: 'Test',
        roadmap: {
          workstreams: [
            {
              id: 'ws1',
              name: 'Dev',
              activities: []
            }
          ],
          milestones: [
            {
              id: 'ms1',
              name: 'Launch'
            }
          ]
        }
      };

      dynamoMock.on(GetCommand)
        .resolvesOnce({ Item: mockCVP })
        .resolvesOnce({ Item: mockCVP });

      const result = await service.getSourceData(SourceType.CVP, 'cvp-1');
      
      expect(result.roadmap.milestones[0]).toBeDefined();
      expect(result.roadmap.milestones[0].name).toBe('Launch');
    });

    it('should handle roadmap with null workstreams array', async () => {
      const mockCVP = {
        id: 'cvp-1',
        title: 'Test CVP',
        problem: 'Test',
        solution: 'Test',
        roadmap: {
          workstreams: null,
          milestones: []
        }
      };

      dynamoMock.on(GetCommand)
        .resolvesOnce({ Item: mockCVP })
        .resolvesOnce({ Item: mockCVP });

      const result = await service.getSourceData(SourceType.CVP, 'cvp-1');
      
      expect(result.roadmap.workstreams).toBeDefined();
      expect(Array.isArray(result.roadmap.workstreams)).toBe(true);
    });

    it('should handle roadmap with null milestones array', async () => {
      const mockCVP = {
        id: 'cvp-1',
        title: 'Test CVP',
        problem: 'Test',
        solution: 'Test',
        roadmap: {
          workstreams: [],
          milestones: null
        }
      };

      dynamoMock.on(GetCommand)
        .resolvesOnce({ Item: mockCVP })
        .resolvesOnce({ Item: mockCVP });

      const result = await service.getSourceData(SourceType.CVP, 'cvp-1');
      
      expect(result.roadmap.milestones).toBeDefined();
      expect(Array.isArray(result.roadmap.milestones)).toBe(true);
    });
  });

  // ========================================
  // TESTS POUR isSourceDataComplete - EDGE CASES
  // ========================================

  describe('isSourceDataComplete - Additional Edge Cases', () => {
    it('should return false for matrix with empty cells object', () => {
      const sourceData = {
        id: 'matrix-1',
        name: 'Test Matrix',
        data: {
          verticalHeaders: ['Service 1'],
          horizontalHeaders: ['Sector 1'],
          cells: {}
        }
      };

      const result = service.isSourceDataComplete(sourceData as any);
      
      expect(result).toBe(false);
    });

    it('should return false for CVP without title in data', () => {
      const sourceData = {
        id: 'cvp-1',
        name: 'Test CVP',
        data: {
          title: '',
          problem: 'Test',
          solution: 'Test'
        }
      };

      const result = service.isSourceDataComplete(sourceData as any);
      
      expect(result).toBe(false);
    });

    it('should return false for source without data field', () => {
      const sourceData = {
        id: 'test-1',
        name: 'Test'
      };

      const result = service.isSourceDataComplete(sourceData as any);
      
      expect(result).toBe(false);
    });

    it('should return false for source with null data', () => {
      const sourceData = {
        id: 'test-1',
        name: 'Test',
        data: null
      };

      const result = service.isSourceDataComplete(sourceData as any);
      
      expect(result).toBe(false);
    });
  });

  // ========================================
  // TESTS POUR isRoadmapComplete - EDGE CASES
  // ========================================

  describe('isRoadmapComplete - Additional Edge Cases', () => {
    it('should return false for roadmap with workstreams but no activities', () => {
      const roadmapData = {
        workstreams: [
          {
            id: 'ws1',
            name: 'Dev',
            description: 'Development',
            activities: []
          }
        ],
        milestones: []
      };

      const result = service.isRoadmapComplete(roadmapData);
      
      expect(result).toBe(false);
    });

    it('should return false for roadmap with null activities', () => {
      const roadmapData = {
        workstreams: [
          {
            id: 'ws1',
            name: 'Dev',
            description: 'Development',
            activities: null as any
          }
        ],
        milestones: []
      };

      const result = service.isRoadmapComplete(roadmapData);
      
      expect(result).toBe(false);
    });

    it('should return true for roadmap with at least one activity', () => {
      const roadmapData = {
        workstreams: [
          {
            id: 'ws1',
            name: 'Dev',
            description: 'Development',
            activities: [
              {
                id: 'act1',
                name: 'Task',
                description: 'Test task',
                startDate: '2024-01-01',
                endDate: '2024-02-01'
              }
            ]
          }
        ],
        milestones: []
      };

      const result = service.isRoadmapComplete(roadmapData);
      
      expect(result).toBe(true);
    });
  });

  // ========================================
  // TESTS POUR ERREURS DYNAMODB
  // ========================================

  describe('DynamoDB Error Handling', () => {
    it('should handle DynamoDB timeout error', async () => {
      dynamoMock.on(GetCommand).rejects(new Error('Request timeout'));

      await expect(
        service.getSourceData(SourceType.CVP, 'cvp-1')
      ).rejects.toThrow('Impossible de récupérer les données de la source');
    });

    it('should handle DynamoDB access denied error', async () => {
      dynamoMock.on(GetCommand).rejects(new Error('AccessDeniedException'));

      await expect(
        service.getSourceData(SourceType.CVP, 'cvp-1')
      ).rejects.toThrow('Impossible de récupérer les données de la source');
    });

    it('should handle DynamoDB throttling error', async () => {
      dynamoMock.on(GetCommand).rejects(new Error('ThrottlingException'));

      await expect(
        service.getSourceData(SourceType.CVP, 'cvp-1')
      ).rejects.toThrow('Impossible de récupérer les données de la source');
    });

    it('should handle DynamoDB resource not found error', async () => {
      dynamoMock.on(GetCommand).rejects(new Error('ResourceNotFoundException'));

      await expect(
        service.getSourceData(SourceType.CVP, 'cvp-1')
      ).rejects.toThrow('Impossible de récupérer les données de la source');
    });
  });
});
