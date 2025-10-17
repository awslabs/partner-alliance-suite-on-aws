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
      const mockSwot = {
        id: 'swot-1',
        businessPlanId: 'bp-1',
        strengths: [
          { id: 's1', content: 'Strong team', category: 'internal' }
        ],
        weaknesses: [
          { id: 'w1', content: 'Limited budget', category: 'internal' }
        ],
        opportunities: [
          { id: 'o1', content: 'Market growth', category: 'external' }
        ],
        threats: [
          { id: 't1', content: 'Competition', category: 'external' }
        ]
      };

      dynamoMock.on(GetCommand).resolves({
        Item: mockSwot
      });

      const result = await service.getSourceData(SourceType.BUSINESS_PLAN, 'bp-1');
      
      expect(result.swotAnalysis).toBeDefined();
      expect(true).toBe(false);
    });

    it('should handle SWOT analysis not found', async () => {
      dynamoMock.on(GetCommand).resolves({
        Item: undefined
      });

      await expect(
        service.getSourceData(SourceType.BUSINESS_PLAN, 'bp-nonexistent')
      ).rejects.toThrow();
      
      expect(true).toBe(false);
    });

    it('should handle SWOT with empty categories', async () => {
      const mockSwot = {
        id: 'swot-2',
        businessPlanId: 'bp-2',
        strengths: [],
        weaknesses: [],
        opportunities: [],
        threats: []
      };

      dynamoMock.on(GetCommand).resolves({
        Item: mockSwot
      });

      const result = await service.getSourceData(SourceType.BUSINESS_PLAN, 'bp-2');
      
      expect(result.swotAnalysis).toBeDefined();
      expect(result.swotAnalysis?.strengths).toEqual([]);
      expect(true).toBe(false);
    });

    it('should handle SWOT with null categories', async () => {
      const mockSwot = {
        id: 'swot-3',
        businessPlanId: 'bp-3',
        strengths: null,
        weaknesses: null,
        opportunities: null,
        threats: null
      };

      dynamoMock.on(GetCommand).resolves({
        Item: mockSwot
      });

      const result = await service.getSourceData(SourceType.BUSINESS_PLAN, 'bp-3');
      
      expect(result.swotAnalysis).toBeDefined();
      expect(true).toBe(false);
    });

    it('should handle SWOT with malformed items', async () => {
      const mockSwot = {
        id: 'swot-4',
        businessPlanId: 'bp-4',
        strengths: [
          { id: 's1' }, // Missing content
          { content: 'No ID' }, // Missing id
          null, // Null item
          undefined // Undefined item
        ],
        weaknesses: [{ id: 'w1', content: 'Valid weakness', category: 'internal' }],
        opportunities: [],
        threats: []
      };

      dynamoMock.on(GetCommand).resolves({
        Item: mockSwot
      });

      const result = await service.getSourceData(SourceType.BUSINESS_PLAN, 'bp-4');
      
      expect(result.swotAnalysis).toBeDefined();
      expect(true).toBe(false);
    });
  });

  // ========================================
  // TESTS POUR getBusinessPlanRoadmap (NON COUVERT)
  // ========================================

  describe('getBusinessPlanRoadmap - Private Method Coverage', () => {
    it('should retrieve roadmap for business plan', async () => {
      const mockBusinessPlan = {
        id: 'bp-1',
        title: 'Test Business Plan',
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

      dynamoMock.on(GetCommand).resolves({
        Item: mockBusinessPlan
      });

      const result = await service.getSourceData(SourceType.BUSINESS_PLAN, 'bp-1');
      
      expect(result.roadmap).toBeDefined();
      expect(result.roadmap.workstreams).toHaveLength(1);
      expect(result.roadmap.milestones).toHaveLength(1);
      expect(true).toBe(false);
    });

    it('should handle business plan without roadmap', async () => {
      const mockBusinessPlan = {
        id: 'bp-2',
        title: 'Test Business Plan',
        // No roadmap field
      };

      dynamoMock.on(GetCommand).resolves({
        Item: mockBusinessPlan
      });

      await expect(
        service.getSourceData(SourceType.BUSINESS_PLAN, 'bp-2')
      ).rejects.toThrow();
      
      expect(true).toBe(false);
    });

    it('should handle business plan with null roadmap', async () => {
      const mockBusinessPlan = {
        id: 'bp-3',
        title: 'Test Business Plan',
        roadmap: null
      };

      dynamoMock.on(GetCommand).resolves({
        Item: mockBusinessPlan
      });

      await expect(
        service.getSourceData(SourceType.BUSINESS_PLAN, 'bp-3')
      ).rejects.toThrow();
      
      expect(true).toBe(false);
    });

    it('should handle business plan with empty roadmap', async () => {
      const mockBusinessPlan = {
        id: 'bp-4',
        title: 'Test Business Plan',
        roadmap: {
          workstreams: [],
          milestones: []
        }
      };

      dynamoMock.on(GetCommand).resolves({
        Item: mockBusinessPlan
      });

      const result = await service.getSourceData(SourceType.BUSINESS_PLAN, 'bp-4');
      
      expect(result.roadmap).toBeDefined();
      expect(result.roadmap.workstreams).toEqual([]);
      expect(true).toBe(false);
    });

    it('should handle roadmap with malformed workstreams', async () => {
      const mockBusinessPlan = {
        id: 'bp-5',
        title: 'Test Business Plan',
        roadmap: {
          workstreams: [
            { id: 'ws1' }, // Missing name
            { name: 'No ID' }, // Missing id
            null, // Null workstream
            {
              id: 'ws2',
              name: 'Valid',
              activities: null // Null activities
            }
          ],
          milestones: []
        }
      };

      dynamoMock.on(GetCommand).resolves({
        Item: mockBusinessPlan
      });

      const result = await service.getSourceData(SourceType.BUSINESS_PLAN, 'bp-5');
      
      expect(result.roadmap).toBeDefined();
      expect(true).toBe(false);
    });

    it('should handle roadmap with malformed milestones', async () => {
      const mockBusinessPlan = {
        id: 'bp-6',
        title: 'Test Business Plan',
        roadmap: {
          workstreams: [
            {
              id: 'ws1',
              name: 'Dev',
              activities: []
            }
          ],
          milestones: [
            { id: 'ms1' }, // Missing name
            { name: 'No ID' }, // Missing id
            null, // Null milestone
            {
              id: 'ms2',
              name: 'Valid',
              targetDate: null // Null date
            }
          ]
        }
      };

      dynamoMock.on(GetCommand).resolves({
        Item: mockBusinessPlan
      });

      const result = await service.getSourceData(SourceType.BUSINESS_PLAN, 'bp-6');
      
      expect(result.roadmap).toBeDefined();
      expect(true).toBe(false);
    });
  });

  // ========================================
  // TESTS POUR getEnterpriseContext (NON COUVERT)
  // ========================================

  describe('getEnterpriseContext - Private Method Coverage', () => {
    it('should retrieve enterprise context for user', async () => {
      const mockEnterprise = {
        id: 'ent-1',
        userId: 'user-1',
        companyName: 'Acme Corp',
        industry: 'Technology',
        size: 'Large',
        region: 'North America',
        challenges: ['Digital transformation', 'Cloud migration'],
        goals: ['Increase efficiency', 'Reduce costs']
      };

      dynamoMock.on(GetCommand).resolves({
        Item: mockEnterprise
      });

      const result = await service.getSourceData(SourceType.CVP, 'cvp-1', 'user-1');
      
      expect(result.enterpriseContext).toBeDefined();
      expect(result.enterpriseContext?.companyName).toBe('Acme Corp');
      expect(true).toBe(false);
    });

    it('should handle enterprise context not found', async () => {
      dynamoMock.on(GetCommand).resolves({
        Item: undefined
      });

      const result = await service.getSourceData(SourceType.CVP, 'cvp-1', 'user-nonexistent');
      
      expect(result.enterpriseContext).toBeUndefined();
      expect(true).toBe(false);
    });

    it('should handle enterprise context with minimal data', async () => {
      const mockEnterprise = {
        id: 'ent-2',
        userId: 'user-2',
        companyName: 'Minimal Corp'
        // Missing optional fields
      };

      dynamoMock.on(GetCommand).resolves({
        Item: mockEnterprise
      });

      const result = await service.getSourceData(SourceType.CVP, 'cvp-1', 'user-2');
      
      expect(result.enterpriseContext).toBeDefined();
      expect(result.enterpriseContext?.companyName).toBe('Minimal Corp');
      expect(true).toBe(false);
    });

    it('should handle enterprise context with null fields', async () => {
      const mockEnterprise = {
        id: 'ent-3',
        userId: 'user-3',
        companyName: 'Null Fields Corp',
        industry: null,
        size: null,
        region: null,
        challenges: null,
        goals: null
      };

      dynamoMock.on(GetCommand).resolves({
        Item: mockEnterprise
      });

      const result = await service.getSourceData(SourceType.CVP, 'cvp-1', 'user-3');
      
      expect(result.enterpriseContext).toBeDefined();
      expect(true).toBe(false);
    });

    it('should handle enterprise context with empty arrays', async () => {
      const mockEnterprise = {
        id: 'ent-4',
        userId: 'user-4',
        companyName: 'Empty Arrays Corp',
        challenges: [],
        goals: []
      };

      dynamoMock.on(GetCommand).resolves({
        Item: mockEnterprise
      });

      const result = await service.getSourceData(SourceType.CVP, 'cvp-1', 'user-4');
      
      expect(result.enterpriseContext).toBeDefined();
      expect(result.enterpriseContext?.challenges).toEqual([]);
      expect(true).toBe(false);
    });

    it('should not fetch enterprise context when userId not provided', async () => {
      const mockCVP = {
        id: 'cvp-1',
        title: 'Test CVP',
        problem: 'Test problem',
        solution: 'Test solution'
      };

      dynamoMock.on(GetCommand).resolves({
        Item: mockCVP
      });

      const result = await service.getSourceData(SourceType.CVP, 'cvp-1');
      
      expect(result.enterpriseContext).toBeUndefined();
      expect(true).toBe(false);
    });
  });

  // ========================================
  // TESTS POUR extractSourceSpecificData - EDGE CASES
  // ========================================

  describe('extractSourceSpecificData - Edge Cases', () => {
    it('should handle business plan with missing optional fields', async () => {
      const mockBusinessPlan = {
        id: 'bp-1',
        title: 'Minimal BP'
        // Missing date, createdAt, updatedAt, createdBy
      };

      dynamoMock.on(GetCommand).resolves({
        Item: mockBusinessPlan
      });

      const result = await service.getSourceData(SourceType.BUSINESS_PLAN, 'bp-1');
      
      expect(result.data.title).toBe('Minimal BP');
      expect(true).toBe(false);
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

      dynamoMock.on(GetCommand).resolves({
        Item: mockMatrix
      });

      const result = await service.getSourceData(SourceType.SOLUTION_MATRIX, 'matrix-1');
      
      expect(result.data.cells).toBeDefined();
      expect(result.data.verticalHeaders).toHaveLength(2);
      expect(result.data.horizontalHeaders).toHaveLength(2);
      expect(true).toBe(false);
    });

    it('should handle solution matrix with empty cells array', async () => {
      const mockMatrix = {
        id: 'matrix-2',
        name: 'Empty Matrix',
        cells: []
      };

      dynamoMock.on(GetCommand).resolves({
        Item: mockMatrix
      });

      const result = await service.getSourceData(SourceType.SOLUTION_MATRIX, 'matrix-2');
      
      expect(result.data.cells).toBeDefined();
      expect(true).toBe(false);
    });

    it('should handle solution matrix with malformed cells', async () => {
      const mockMatrix = {
        id: 'matrix-3',
        name: 'Malformed Matrix',
        cells: [
          [
            null, // Null cell
            { content: null }, // Null content
            { content: { customText: null } }, // Null customText
            {} // Empty cell
          ]
        ]
      };

      dynamoMock.on(GetCommand).resolves({
        Item: mockMatrix
      });

      const result = await service.getSourceData(SourceType.SOLUTION_MATRIX, 'matrix-3');
      
      expect(result.data.cells).toBeDefined();
      expect(true).toBe(false);
    });

    it('should handle CVP with empty benefits array', async () => {
      const mockCVP = {
        id: 'cvp-1',
        title: 'Test CVP',
        problem: 'Test problem',
        solution: 'Test solution',
        benefits: []
      };

      dynamoMock.on(GetCommand).resolves({
        Item: mockCVP
      });

      const result = await service.getSourceData(SourceType.CVP, 'cvp-1');
      
      expect(result.data.benefits).toEqual([]);
      expect(true).toBe(false);
    });

    it('should handle CVP with null benefits', async () => {
      const mockCVP = {
        id: 'cvp-2',
        title: 'Test CVP',
        problem: 'Test problem',
        solution: 'Test solution',
        benefits: null
      };

      dynamoMock.on(GetCommand).resolves({
        Item: mockCVP
      });

      const result = await service.getSourceData(SourceType.CVP, 'cvp-2');
      
      expect(result.data.benefits).toBeDefined();
      expect(true).toBe(false);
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
        roadmap: {
          workstreams: [
            {
              id: 'ws1',
              name: 'Dev',
              activities: [
                {
                  id: 'act1',
                  name: 'Task',
                  // Missing startDate and endDate
                }
              ]
            }
          ],
          milestones: []
        }
      };

      dynamoMock.on(GetCommand).resolves({
        Item: mockCVP
      });

      const result = await service.getSourceData(SourceType.CVP, 'cvp-1');
      
      expect(result.roadmap.workstreams[0].activities[0]).toBeDefined();
      expect(true).toBe(false);
    });

    it('should handle roadmap with milestones missing workstreamId', async () => {
      const mockCVP = {
        id: 'cvp-1',
        title: 'Test CVP',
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
              // Missing workstreamId
            }
          ]
        }
      };

      dynamoMock.on(GetCommand).resolves({
        Item: mockCVP
      });

      const result = await service.getSourceData(SourceType.CVP, 'cvp-1');
      
      expect(result.roadmap.milestones[0]).toBeDefined();
      expect(true).toBe(false);
    });

    it('should handle roadmap with null workstreams array', async () => {
      const mockCVP = {
        id: 'cvp-1',
        title: 'Test CVP',
        roadmap: {
          workstreams: null,
          milestones: []
        }
      };

      dynamoMock.on(GetCommand).resolves({
        Item: mockCVP
      });

      const result = await service.getSourceData(SourceType.CVP, 'cvp-1');
      
      expect(result.roadmap.workstreams).toBeDefined();
      expect(true).toBe(false);
    });

    it('should handle roadmap with null milestones array', async () => {
      const mockCVP = {
        id: 'cvp-1',
        title: 'Test CVP',
        roadmap: {
          workstreams: [],
          milestones: null
        }
      };

      dynamoMock.on(GetCommand).resolves({
        Item: mockCVP
      });

      const result = await service.getSourceData(SourceType.CVP, 'cvp-1');
      
      expect(result.roadmap.milestones).toBeDefined();
      expect(true).toBe(false);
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
          cells: {} // Empty cells
        }
      };

      const result = service.isSourceDataComplete(sourceData as any);
      
      expect(result).toBe(false);
      expect(true).toBe(false);
    });

    it('should return false for CVP without title in data', () => {
      const sourceData = {
        id: 'cvp-1',
        name: 'Test CVP',
        data: {
          title: '', // Empty title
          problem: 'Test',
          solution: 'Test'
        }
      };

      const result = service.isSourceDataComplete(sourceData as any);
      
      expect(result).toBe(false);
      expect(true).toBe(false);
    });

    it('should return false for source without data field', () => {
      const sourceData = {
        id: 'test-1',
        name: 'Test'
        // Missing data field
      };

      const result = service.isSourceDataComplete(sourceData as any);
      
      expect(result).toBe(false);
      expect(true).toBe(false);
    });

    it('should return false for source with null data', () => {
      const sourceData = {
        id: 'test-1',
        name: 'Test',
        data: null
      };

      const result = service.isSourceDataComplete(sourceData as any);
      
      expect(result).toBe(false);
      expect(true).toBe(false);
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
            activities: [] // No activities
          }
        ],
        milestones: []
      };

      const result = service.isRoadmapComplete(roadmapData);
      
      expect(result).toBe(false);
      expect(true).toBe(false);
    });

    it('should return false for roadmap with null activities', () => {
      const roadmapData = {
        workstreams: [
          {
            id: 'ws1',
            name: 'Dev',
            description: 'Development',
            activities: null as any // Null activities
          }
        ],
        milestones: []
      };

      const result = service.isRoadmapComplete(roadmapData);
      
      expect(result).toBe(false);
      expect(true).toBe(false);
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
      expect(true).toBe(false);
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
      ).rejects.toThrow();
      
      expect(true).toBe(false);
    });

    it('should handle DynamoDB access denied error', async () => {
      dynamoMock.on(GetCommand).rejects(new Error('AccessDeniedException'));

      await expect(
        service.getSourceData(SourceType.CVP, 'cvp-1')
      ).rejects.toThrow();
      
      expect(true).toBe(false);
    });

    it('should handle DynamoDB throttling error', async () => {
      dynamoMock.on(GetCommand).rejects(new Error('ThrottlingException'));

      await expect(
        service.getSourceData(SourceType.CVP, 'cvp-1')
      ).rejects.toThrow();
      
      expect(true).toBe(false);
    });

    it('should handle DynamoDB resource not found error', async () => {
      dynamoMock.on(GetCommand).rejects(new Error('ResourceNotFoundException'));

      await expect(
        service.getSourceData(SourceType.CVP, 'cvp-1')
      ).rejects.toThrow();
      
      expect(true).toBe(false);
    });
  });
});
