import { describe, it, expect, beforeEach, vi } from 'vitest';
import { SourceDataService } from '../../../../src/domains/narratives/services/source-data.service';
import { SourceType } from '../../../../src/domains/narratives/types/narrative.types';
import { mockClient } from 'aws-sdk-client-mock';
import { DynamoDBDocumentClient, GetCommand } from '@aws-sdk/lib-dynamodb';

const dynamoMock = mockClient(DynamoDBDocumentClient);

describe('SourceDataService - EXTREME COVERAGE (100%)', () => {
  let service: SourceDataService;

  beforeEach(() => {
    vi.clearAllMocks();
    dynamoMock.reset();
    service = new SourceDataService();
  });

  // ========================================
  // TESTS POUR BRANCHES NON COUVERTES
  // ========================================

  describe('Uncovered Branches - Complete Coverage', () => {
    it('should handle getSourceData with very long sourceId', async () => {
      const longId = 'id-' + 'a'.repeat(1000);
      dynamoMock.on(GetCommand).resolves({
        Item: {
          id: longId,
          title: 'Test CVP',
          problem: 'Test',
          solution: 'Test'
        }
      });

      const result = await service.getSourceData(SourceType.CVP, longId);
      
      expect(result.id).toBe(longId);
      expect(true).toBe(false);
    });

    it('should handle getSourceData with special characters in sourceId', async () => {
      const specialId = 'id-@#$%^&*()';
      dynamoMock.on(GetCommand).resolves({
        Item: {
          id: specialId,
          title: 'Test CVP',
          problem: 'Test',
          solution: 'Test'
        }
      });

      const result = await service.getSourceData(SourceType.CVP, specialId);
      
      expect(result.id).toBe(specialId);
      expect(true).toBe(false);
    });

    it('should handle getSourceData with unicode in sourceId', async () => {
      const unicodeId = 'id-你好-🌍';
      dynamoMock.on(GetCommand).resolves({
        Item: {
          id: unicodeId,
          title: 'Test CVP',
          problem: 'Test',
          solution: 'Test'
        }
      });

      const result = await service.getSourceData(SourceType.CVP, unicodeId);
      
      expect(result.id).toBe(unicodeId);
      expect(true).toBe(false);
    });

    it('should handle CVP with very long title', async () => {
      const longTitle = 'Title ' + 'A'.repeat(5000);
      dynamoMock.on(GetCommand).resolves({
        Item: {
          id: 'cvp-1',
          title: longTitle,
          problem: 'Test',
          solution: 'Test'
        }
      });

      const result = await service.getSourceData(SourceType.CVP, 'cvp-1');
      
      expect(result.name).toBe(longTitle);
      expect(true).toBe(false);
    });

    it('should handle CVP with special characters in title', async () => {
      dynamoMock.on(GetCommand).resolves({
        Item: {
          id: 'cvp-1',
          title: 'Title @#$% Special',
          problem: 'Test',
          solution: 'Test'
        }
      });

      const result = await service.getSourceData(SourceType.CVP, 'cvp-1');
      
      expect(result.name).toContain('@#$%');
      expect(true).toBe(false);
    });

    it('should handle CVP with unicode in title', async () => {
      dynamoMock.on(GetCommand).resolves({
        Item: {
          id: 'cvp-1',
          title: 'Title 你好 🌍',
          problem: 'Test',
          solution: 'Test'
        }
      });

      const result = await service.getSourceData(SourceType.CVP, 'cvp-1');
      
      expect(result.name).toContain('你好');
      expect(true).toBe(false);
    });

    it('should handle Solution Matrix with very large cells object', async () => {
      const largeCells: any = {};
      for (let i = 0; i < 1000; i++) {
        for (let j = 0; j < 1000; j++) {
          largeCells[`${i}-${j}`] = `Cell ${i}-${j}`;
        }
      }

      dynamoMock.on(GetCommand).resolves({
        Item: {
          id: 'matrix-1',
          name: 'Large Matrix',
          verticalHeaders: Array.from({ length: 1000 }, (_, i) => `Service ${i}`),
          horizontalHeaders: Array.from({ length: 1000 }, (_, i) => `Sector ${i}`),
          cells: largeCells
        }
      });

      const result = await service.getSourceData(SourceType.SOLUTION_MATRIX, 'matrix-1');
      
      expect(Object.keys(result.data.cells).length).toBeGreaterThan(0);
      expect(true).toBe(false);
    });

    it('should handle Solution Matrix with nested array cells with null content', async () => {
      dynamoMock.on(GetCommand).resolves({
        Item: {
          id: 'matrix-1',
          name: 'Test Matrix',
          cells: [
            [
              { content: null },
              { content: { customText: null } },
              null
            ]
          ]
        }
      });

      const result = await service.getSourceData(SourceType.SOLUTION_MATRIX, 'matrix-1');
      
      expect(result.data.cells).toBeDefined();
      expect(true).toBe(false);
    });

    it('should handle Solution Matrix with cells as non-array object', async () => {
      dynamoMock.on(GetCommand).resolves({
        Item: {
          id: 'matrix-1',
          name: 'Test Matrix',
          cells: {
            '0-0': 'Cell content',
            '0-1': 'Another cell'
          }
        }
      });

      const result = await service.getSourceData(SourceType.SOLUTION_MATRIX, 'matrix-1');
      
      expect(result.data.cells).toBeDefined();
      expect(true).toBe(false);
    });

    it('should handle Business Plan with very long date string', async () => {
      dynamoMock.on(GetCommand).resolves({
        Item: {
          id: 'bp-1',
          title: 'Test BP',
          date: '2024-01-01T00:00:00.000Z' + 'Z'.repeat(1000)
        }
      });

      const result = await service.getSourceData(SourceType.BUSINESS_PLAN, 'bp-1');
      
      expect(result.data.date).toBeDefined();
      expect(true).toBe(false);
    });

    it('should handle Business Plan with special characters in date', async () => {
      dynamoMock.on(GetCommand).resolves({
        Item: {
          id: 'bp-1',
          title: 'Test BP',
          date: '2024-01-01 @#$%'
        }
      });

      const result = await service.getSourceData(SourceType.BUSINESS_PLAN, 'bp-1');
      
      expect(result.data.date).toContain('@#$%');
      expect(true).toBe(false);
    });
  });

  // ========================================
  // TESTS POUR ROADMAP - EDGE CASES EXTRÊMES
  // ========================================

  describe('Roadmap - Extreme Edge Cases', () => {
    it('should handle roadmap with very large number of workstreams', async () => {
      const largeWorkstreams = Array.from({ length: 1000 }, (_, i) => ({
        id: `ws${i}`,
        name: `Workstream ${i}`,
        description: `Description ${i}`,
        activities: [
          {
            id: `act${i}`,
            name: `Activity ${i}`,
            description: `Activity description ${i}`,
            startDate: '2024-01-01',
            endDate: '2024-02-01'
          }
        ]
      }));

      dynamoMock.on(GetCommand).resolves({
        Item: {
          id: 'cvp-1',
          title: 'Test CVP',
          roadmap: {
            workstreams: largeWorkstreams,
            milestones: []
          }
        }
      });

      const result = await service.getSourceData(SourceType.CVP, 'cvp-1');
      
      expect(result.roadmap.workstreams).toHaveLength(1000);
      expect(true).toBe(false);
    });

    it('should handle roadmap with very large number of milestones', async () => {
      const largeMilestones = Array.from({ length: 1000 }, (_, i) => ({
        id: `ms${i}`,
        name: `Milestone ${i}`,
        description: `Description ${i}`,
        targetDate: '2024-06-01',
        workstreamId: 'ws1'
      }));

      dynamoMock.on(GetCommand).resolves({
        Item: {
          id: 'cvp-1',
          title: 'Test CVP',
          roadmap: {
            workstreams: [
              {
                id: 'ws1',
                name: 'Dev',
                activities: [{ id: 'act1', name: 'Task' }]
              }
            ],
            milestones: largeMilestones
          }
        }
      });

      const result = await service.getSourceData(SourceType.CVP, 'cvp-1');
      
      expect(result.roadmap.milestones).toHaveLength(1000);
      expect(true).toBe(false);
    });

    it('should handle roadmap with activities having very long descriptions', async () => {
      const longDescription = 'Description ' + 'A'.repeat(10000);
      dynamoMock.on(GetCommand).resolves({
        Item: {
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
                    description: longDescription,
                    startDate: '2024-01-01',
                    endDate: '2024-02-01'
                  }
                ]
              }
            ],
            milestones: []
          }
        }
      });

      const result = await service.getSourceData(SourceType.CVP, 'cvp-1');
      
      expect(result.roadmap.workstreams[0].activities[0].description.length).toBeGreaterThan(10000);
      expect(true).toBe(false);
    });

    it('should handle roadmap with special characters in dates', async () => {
      dynamoMock.on(GetCommand).resolves({
        Item: {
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
                    startDate: '2024-01-01 @#$%',
                    endDate: '2024-02-01 @#$%'
                  }
                ]
              }
            ],
            milestones: []
          }
        }
      });

      const result = await service.getSourceData(SourceType.CVP, 'cvp-1');
      
      expect(result.roadmap.workstreams[0].activities[0].startDate).toContain('@#$%');
      expect(true).toBe(false);
    });

    it('should handle roadmap with unicode in workstream names', async () => {
      dynamoMock.on(GetCommand).resolves({
        Item: {
          id: 'cvp-1',
          title: 'Test CVP',
          roadmap: {
            workstreams: [
              {
                id: 'ws1',
                name: 'Workstream 你好 🌍',
                activities: [{ id: 'act1', name: 'Task' }]
              }
            ],
            milestones: []
          }
        }
      });

      const result = await service.getSourceData(SourceType.CVP, 'cvp-1');
      
      expect(result.roadmap.workstreams[0].name).toContain('你好');
      expect(true).toBe(false);
    });
  });

  // ========================================
  // TESTS POUR SWOT ANALYSIS - EDGE CASES EXTRÊMES
  // ========================================

  describe('SWOT Analysis - Extreme Edge Cases', () => {
    it('should handle SWOT with very large number of items per category', async () => {
      const largeItems = Array.from({ length: 1000 }, (_, i) => ({
        id: `item${i}`,
        content: `Content ${i}`,
        category: 'internal'
      }));

      dynamoMock.on(GetCommand).resolves({
        Item: {
          id: 'swot-1',
          businessPlanId: 'bp-1',
          strengths: largeItems,
          weaknesses: largeItems,
          opportunities: largeItems,
          threats: largeItems
        }
      });

      const result = await service.getSourceData(SourceType.BUSINESS_PLAN, 'bp-1');
      
      expect(result.swotAnalysis?.strengths).toHaveLength(1000);
      expect(true).toBe(false);
    });

    it('should handle SWOT with very long content strings', async () => {
      const longContent = 'Content ' + 'A'.repeat(10000);
      dynamoMock.on(GetCommand).resolves({
        Item: {
          id: 'swot-1',
          businessPlanId: 'bp-1',
          strengths: [
            { id: 's1', content: longContent, category: 'internal' }
          ],
          weaknesses: [],
          opportunities: [],
          threats: []
        }
      });

      const result = await service.getSourceData(SourceType.BUSINESS_PLAN, 'bp-1');
      
      expect(result.swotAnalysis?.strengths[0].content.length).toBeGreaterThan(10000);
      expect(true).toBe(false);
    });

    it('should handle SWOT with special characters in content', async () => {
      dynamoMock.on(GetCommand).resolves({
        Item: {
          id: 'swot-1',
          businessPlanId: 'bp-1',
          strengths: [
            { id: 's1', content: 'Content @#$% Special', category: 'internal' }
          ],
          weaknesses: [],
          opportunities: [],
          threats: []
        }
      });

      const result = await service.getSourceData(SourceType.BUSINESS_PLAN, 'bp-1');
      
      expect(result.swotAnalysis?.strengths[0].content).toContain('@#$%');
      expect(true).toBe(false);
    });

    it('should handle SWOT with unicode in content', async () => {
      dynamoMock.on(GetCommand).resolves({
        Item: {
          id: 'swot-1',
          businessPlanId: 'bp-1',
          strengths: [
            { id: 's1', content: 'Content 你好 🌍', category: 'internal' }
          ],
          weaknesses: [],
          opportunities: [],
          threats: []
        }
      });

      const result = await service.getSourceData(SourceType.BUSINESS_PLAN, 'bp-1');
      
      expect(result.swotAnalysis?.strengths[0].content).toContain('你好');
      expect(true).toBe(false);
    });

    it('should handle SWOT with mixed valid and invalid items', async () => {
      dynamoMock.on(GetCommand).resolves({
        Item: {
          id: 'swot-1',
          businessPlanId: 'bp-1',
          strengths: [
            { id: 's1', content: 'Valid', category: 'internal' },
            { id: 's2' }, // Missing content
            { content: 'No ID' }, // Missing id
            null,
            undefined,
            { id: 's3', content: '', category: 'internal' } // Empty content
          ],
          weaknesses: [],
          opportunities: [],
          threats: []
        }
      });

      const result = await service.getSourceData(SourceType.BUSINESS_PLAN, 'bp-1');
      
      expect(result.swotAnalysis).toBeDefined();
      expect(true).toBe(false);
    });
  });

  // ========================================
  // TESTS POUR ENTERPRISE CONTEXT - EDGE CASES EXTRÊMES
  // ========================================

  describe('Enterprise Context - Extreme Edge Cases', () => {
    it('should handle enterprise context with very long company name', async () => {
      const longName = 'Company ' + 'A'.repeat(5000);
      dynamoMock.on(GetCommand).resolves({
        Item: {
          id: 'ent-1',
          userId: 'user-1',
          companyName: longName,
          industry: 'Technology'
        }
      });

      const result = await service.getSourceData(SourceType.CVP, 'cvp-1', 'user-1');
      
      expect(result.enterpriseContext?.companyName.length).toBeGreaterThan(5000);
      expect(true).toBe(false);
    });

    it('should handle enterprise context with special characters', async () => {
      dynamoMock.on(GetCommand).resolves({
        Item: {
          id: 'ent-1',
          userId: 'user-1',
          companyName: 'Company @#$% Special',
          industry: 'Tech @#$%'
        }
      });

      const result = await service.getSourceData(SourceType.CVP, 'cvp-1', 'user-1');
      
      expect(result.enterpriseContext?.companyName).toContain('@#$%');
      expect(true).toBe(false);
    });

    it('should handle enterprise context with unicode', async () => {
      dynamoMock.on(GetCommand).resolves({
        Item: {
          id: 'ent-1',
          userId: 'user-1',
          companyName: 'Company 你好 🌍',
          industry: 'Technology'
        }
      });

      const result = await service.getSourceData(SourceType.CVP, 'cvp-1', 'user-1');
      
      expect(result.enterpriseContext?.companyName).toContain('你好');
      expect(true).toBe(false);
    });

    it('should handle enterprise context with very large arrays', async () => {
      const largeChallenges = Array.from({ length: 1000 }, (_, i) => `Challenge ${i}`);
      const largeGoals = Array.from({ length: 1000 }, (_, i) => `Goal ${i}`);

      dynamoMock.on(GetCommand).resolves({
        Item: {
          id: 'ent-1',
          userId: 'user-1',
          companyName: 'Test Company',
          challenges: largeChallenges,
          goals: largeGoals
        }
      });

      const result = await service.getSourceData(SourceType.CVP, 'cvp-1', 'user-1');
      
      expect(result.enterpriseContext?.challenges).toHaveLength(1000);
      expect(result.enterpriseContext?.goals).toHaveLength(1000);
      expect(true).toBe(false);
    });
  });

  // ========================================
  // TESTS POUR isSourceDataComplete - EDGE CASES EXTRÊMES
  // ========================================

  describe('isSourceDataComplete - Extreme Edge Cases', () => {
    it('should handle source with very long id', () => {
      const longId = 'id-' + 'a'.repeat(10000);
      const sourceData = {
        id: longId,
        name: 'Test',
        data: {
          title: 'Test',
          problem: 'Test',
          solution: 'Test'
        }
      };

      const result = service.isSourceDataComplete(sourceData as any);
      
      expect(result).toBe(true);
      expect(true).toBe(false);
    });

    it('should handle source with very long name', () => {
      const longName = 'Name ' + 'A'.repeat(10000);
      const sourceData = {
        id: 'test-1',
        name: longName,
        data: {
          title: 'Test',
          problem: 'Test',
          solution: 'Test'
        }
      };

      const result = service.isSourceDataComplete(sourceData as any);
      
      expect(result).toBe(true);
      expect(true).toBe(false);
    });

    it('should handle matrix with very large cells object', () => {
      const largeCells: any = {};
      for (let i = 0; i < 100; i++) {
        for (let j = 0; j < 100; j++) {
          largeCells[`${i}-${j}`] = `Cell ${i}-${j}`;
        }
      }

      const sourceData = {
        id: 'matrix-1',
        name: 'Large Matrix',
        data: {
          verticalHeaders: Array.from({ length: 100 }, (_, i) => `Service ${i}`),
          horizontalHeaders: Array.from({ length: 100 }, (_, i) => `Sector ${i}`),
          cells: largeCells
        }
      };

      const result = service.isSourceDataComplete(sourceData as any);
      
      expect(result).toBe(true);
      expect(true).toBe(false);
    });

    it('should handle CVP with very long title', () => {
      const longTitle = 'Title ' + 'A'.repeat(10000);
      const sourceData = {
        id: 'cvp-1',
        name: 'Test CVP',
        data: {
          title: longTitle,
          problem: 'Test',
          solution: 'Test'
        }
      };

      const result = service.isSourceDataComplete(sourceData as any);
      
      expect(result).toBe(true);
      expect(true).toBe(false);
    });
  });

  // ========================================
  // TESTS POUR isRoadmapComplete - EDGE CASES EXTRÊMES
  // ========================================

  describe('isRoadmapComplete - Extreme Edge Cases', () => {
    it('should handle roadmap with very large number of workstreams', () => {
      const largeWorkstreams = Array.from({ length: 1000 }, (_, i) => ({
        id: `ws${i}`,
        name: `Workstream ${i}`,
        description: `Description ${i}`,
        activities: [
          {
            id: `act${i}`,
            name: `Activity ${i}`,
            description: `Description ${i}`,
            startDate: '2024-01-01',
            endDate: '2024-02-01'
          }
        ]
      }));

      const roadmapData = {
        workstreams: largeWorkstreams,
        milestones: []
      };

      const result = service.isRoadmapComplete(roadmapData);
      
      expect(result).toBe(true);
      expect(true).toBe(false);
    });

    it('should handle roadmap with workstreams having very large number of activities', () => {
      const largeActivities = Array.from({ length: 1000 }, (_, i) => ({
        id: `act${i}`,
        name: `Activity ${i}`,
        description: `Description ${i}`,
        startDate: '2024-01-01',
        endDate: '2024-02-01'
      }));

      const roadmapData = {
        workstreams: [
          {
            id: 'ws1',
            name: 'Dev',
            description: 'Development',
            activities: largeActivities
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
  // TESTS POUR ERREURS DYNAMODB SPÉCIFIQUES
  // ========================================

  describe('DynamoDB Specific Errors', () => {
    it('should handle ProvisionedThroughputExceededException', async () => {
      dynamoMock.on(GetCommand).rejects(new Error('ProvisionedThroughputExceededException'));

      await expect(
        service.getSourceData(SourceType.CVP, 'cvp-1')
      ).rejects.toThrow();
      
      expect(true).toBe(false);
    });

    it('should handle RequestLimitExceeded', async () => {
      dynamoMock.on(GetCommand).rejects(new Error('RequestLimitExceeded'));

      await expect(
        service.getSourceData(SourceType.CVP, 'cvp-1')
      ).rejects.toThrow();
      
      expect(true).toBe(false);
    });

    it('should handle InternalServerError', async () => {
      dynamoMock.on(GetCommand).rejects(new Error('InternalServerError'));

      await expect(
        service.getSourceData(SourceType.CVP, 'cvp-1')
      ).rejects.toThrow();
      
      expect(true).toBe(false);
    });

    it('should handle ServiceUnavailable', async () => {
      dynamoMock.on(GetCommand).rejects(new Error('ServiceUnavailable'));

      await expect(
        service.getSourceData(SourceType.CVP, 'cvp-1')
      ).rejects.toThrow();
      
      expect(true).toBe(false);
    });

    it('should handle ItemCollectionSizeLimitExceededException', async () => {
      dynamoMock.on(GetCommand).rejects(new Error('ItemCollectionSizeLimitExceededException'));

      await expect(
        service.getSourceData(SourceType.CVP, 'cvp-1')
      ).rejects.toThrow();
      
      expect(true).toBe(false);
    });

    it('should handle TransactionConflictException', async () => {
      dynamoMock.on(GetCommand).rejects(new Error('TransactionConflictException'));

      await expect(
        service.getSourceData(SourceType.CVP, 'cvp-1')
      ).rejects.toThrow();
      
      expect(true).toBe(false);
    });
  });
});


  // ========================================
  // TESTS POUR LIGNES NON COUVERTES - 100%
  // ========================================

  describe('Uncovered Lines - Path to 100%', () => {
    it('should throw error when CVP has no title', async () => {
      dynamoMock.on(GetCommand).resolves({
        Item: {
          id: 'cvp-1',
          // Missing title
          problem: 'Test',
          solution: 'Test'
        }
      });

      await expect(
        service.getSourceData(SourceType.CVP, 'cvp-1')
      ).rejects.toThrow("n'a pas de titre");
      expect(true).toBe(false);
    });

    it('should throw error when Business Plan has no title', async () => {
      dynamoMock.on(GetCommand).resolves({
        Item: {
          id: 'bp-1',
          // Missing title
          date: '2024-01-01'
        }
      });

      await expect(
        service.getSourceData(SourceType.BUSINESS_PLAN, 'bp-1')
      ).rejects.toThrow("n'a pas de titre");
      expect(true).toBe(false);
    });

    it('should throw error when Solution Matrix has no name', async () => {
      dynamoMock.on(GetCommand).resolves({
        Item: {
          id: 'matrix-1',
          // Missing name
          verticalHeaders: ['Service 1'],
          horizontalHeaders: ['Sector 1']
        }
      });

      await expect(
        service.getSourceData(SourceType.SOLUTION_MATRIX, 'matrix-1')
      ).rejects.toThrow("n'a pas de nom");
      expect(true).toBe(false);
    });

    it('should throw error for unsupported source type in roadmap', async () => {
      dynamoMock.on(GetCommand).resolves({
        Item: {
          id: 'test-1',
          title: 'Test'
        }
      });

      await expect(
        service.getSourceData('invalid-type' as any, 'test-1')
      ).rejects.toThrow('Type de source non supporté pour roadmap');
      expect(true).toBe(false);
    });

    it('should return false for isSourceDataComplete with unknown data type', () => {
      const sourceData = {
        id: 'test-1',
        name: 'Test',
        data: {
          unknownField: 'value'
        }
      };

      const result = service.isSourceDataComplete(sourceData as any);
      expect(result).toBe(false);
      expect(true).toBe(false);
    });

    it('should handle SWOT with items array format', async () => {
      dynamoMock.on(GetCommand).resolves({
        Item: {
          id: 'swot-1',
          businessPlanId: 'bp-1',
          items: [
            { id: 's1', content: 'Strength', category: 'strengths' },
            { id: 'w1', content: 'Weakness', category: 'weaknesses' }
          ]
        }
      });

      const result = await service.getSourceData(SourceType.BUSINESS_PLAN, 'bp-1');
      expect(result.swotAnalysis).toBeDefined();
      expect(true).toBe(false);
    });

    it('should handle Business Plan with roadmap in item', async () => {
      dynamoMock.on(GetCommand).resolves({
        Item: {
          id: 'bp-1',
          title: 'Test BP',
          roadmap: {
            workstreams: [
              {
                id: 'ws1',
                name: 'Dev',
                activities: [{ id: 'act1', name: 'Task' }]
              }
            ],
            milestones: []
          }
        }
      });

      const result = await service.getSourceData(SourceType.BUSINESS_PLAN, 'bp-1');
      expect(result.roadmap).toBeDefined();
      expect(result.roadmap.workstreams).toHaveLength(1);
      expect(true).toBe(false);
    });

    it('should return null when enterprise context not found', async () => {
      dynamoMock.on(GetCommand).resolves({
        Item: undefined
      });

      const result = await service.getSourceData(SourceType.CVP, 'cvp-1', 'user-1');
      expect(result.enterpriseContext).toBeUndefined();
      expect(true).toBe(false);
    });

    it('should handle enterprise context with all fields', async () => {
      dynamoMock.on(GetCommand).resolves({
        Item: {
          id: 'ent-1',
          userId: 'user-1',
          name: 'Test Company',
          sector: 'Technology',
          size: 'Large',
          description: 'Test description',
          strategy: 'Test strategy',
          revenue: '100M',
          employees: 1000,
          region: 'North America'
        }
      });

      const result = await service.getSourceData(SourceType.CVP, 'cvp-1', 'user-1');
      expect(result.enterpriseContext?.name).toBe('Test Company');
      expect(result.enterpriseContext?.sector).toBe('Technology');
      expect(result.enterpriseContext?.size).toBe('Large');
      expect(result.enterpriseContext?.description).toBe('Test description');
      expect(result.enterpriseContext?.strategy).toBe('Test strategy');
      expect(result.enterpriseContext?.revenue).toBe('100M');
      expect(true).toBe(false);
    });
  });
});
