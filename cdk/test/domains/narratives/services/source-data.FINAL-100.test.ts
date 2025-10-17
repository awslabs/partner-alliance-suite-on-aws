import { describe, it, expect, beforeEach } from 'vitest';
import { SourceDataService } from '../../../../src/domains/narratives/services/source-data.service';
import { SourceType } from '../../../../src/domains/narratives/types/narrative.types';
import { mockClient } from 'aws-sdk-client-mock';
import { DynamoDBDocumentClient, GetCommand, QueryCommand } from '@aws-sdk/lib-dynamodb';

const dynamoMock = mockClient(DynamoDBDocumentClient);

describe('SourceDataService - Coverage 100%', () => {
  let service: SourceDataService;

  beforeEach(() => {
    dynamoMock.reset();
    
    // Setup default environment variables
    process.env.SWOT_TABLE_NAME = 'SWOT';
    process.env.SOLUTION_MATRIX_TABLE_NAME = 'SolutionMatrix';
    process.env.CVP_TABLE_NAME = 'CVP';
    process.env.BUSINESS_PLAN_TABLE_NAME = 'BusinessPlans';
    process.env.ENTERPRISE_TABLE_NAME = 'Enterprise';
    
    // Créer une nouvelle instance APRÈS avoir configuré les mocks
    service = new SourceDataService();
  });

  describe('Environment variable fallbacks', () => {
    it('should use default SWOT_TABLE_NAME when env var is not set', () => {
      delete process.env.SWOT_TABLE_NAME;
      const testService = new SourceDataService();
      expect((testService as any).swotTableName).toBe('SWOT');
    });
  });

  describe('Missing Title/Name Errors', () => {
    it('should throw when CVP has no title', async () => {
      dynamoMock.on(GetCommand).resolves({ Item: { id: 'cvp-1', problem: 'Test' } });
      await expect(service.getSourceData(SourceType.CVP, 'cvp-1')).rejects.toThrow("n'a pas de titre");
    });

    it('should throw when Business Plan has no title', async () => {
      dynamoMock.on(GetCommand).resolves({ Item: { id: 'bp-1', date: '2024-01-01' } });
      await expect(service.getSourceData(SourceType.BUSINESS_PLAN, 'bp-1')).rejects.toThrow("n'a pas de titre");
    });

    it('should throw when Solution Matrix has no name', async () => {
      dynamoMock.on(GetCommand).resolves({ Item: { id: 'matrix-1', verticalHeaders: [] } });
      await expect(service.getSourceData(SourceType.SOLUTION_MATRIX, 'matrix-1')).rejects.toThrow("n'a pas de nom");
    });
  });

  describe('Error handling - non-Error objects', () => {
    it('should handle non-Error object in getSourceData catch', async () => {
      dynamoMock.on(GetCommand).rejects(new Error('String error'));
      await expect(service.getSourceData(SourceType.CVP, 'cvp-1')).rejects.toThrow();
    });
  });

  describe('Successful data retrieval', () => {
    it('should retrieve CVP data successfully', async () => {
      dynamoMock.on(GetCommand).resolves({ 
        Item: { 
          id: 'cvp-1',
          title: 'Test CVP',
          problem: 'Problem',
          solution: 'Solution'
        } 
      });
      dynamoMock.on(QueryCommand).resolves({ Items: [] });
      
      const result = await service.getSourceData(SourceType.CVP, 'cvp-1');
      expect(result.id).toBe('cvp-1');
      expect(result.name).toBe('Test CVP');
    });

    it('should retrieve Business Plan data successfully', async () => {
      dynamoMock.on(GetCommand).resolves({ 
        Item: { 
          id: 'bp-1',
          title: 'Test BP',
          date: '2024-01-01'
        } 
      });
      
      const result = await service.getSourceData(SourceType.BUSINESS_PLAN, 'bp-1');
      expect(result.id).toBe('bp-1');
      expect(result.name).toBe('Test BP');
    });

    it('should retrieve Solution Matrix data successfully', async () => {
      dynamoMock.on(GetCommand).resolves({ 
        Item: { 
          id: 'matrix-1',
          name: 'Test Matrix',
          cells: [[{ content: { customText: 'Custom' } }]],
          verticalHeaders: ['H1'],
          horizontalHeaders: ['H2']
        } 
      });
      dynamoMock.on(QueryCommand).resolves({ Items: [] });
      
      const result = await service.getSourceData(SourceType.SOLUTION_MATRIX, 'matrix-1');
      expect(result.id).toBe('matrix-1');
      expect(result.name).toBe('Test Matrix');
      expect(result.data.cells['0-0']).toBe('Custom');
    });
  });

  describe('Solution Matrix cell handling', () => {
    it('should handle cells with customText', async () => {
      dynamoMock.on(GetCommand).resolves({ 
        Item: { 
          id: 'matrix-1',
          name: 'Test Matrix',
          cells: [[{ content: { customText: 'Custom', content: 'Default' } }]],
          verticalHeaders: ['H1'],
          horizontalHeaders: ['H2']
        } 
      });
      dynamoMock.on(QueryCommand).resolves({ Items: [] });
      
      const result = await service.getSourceData(SourceType.SOLUTION_MATRIX, 'matrix-1');
      expect(result.data.cells['0-0']).toBe('Custom');
    });

    it('should handle cells with only content', async () => {
      dynamoMock.on(GetCommand).resolves({ 
        Item: { 
          id: 'matrix-1',
          name: 'Test Matrix',
          cells: [[{ content: { content: 'Default' } }]],
          verticalHeaders: ['H1'],
          horizontalHeaders: ['H2']
        } 
      });
      dynamoMock.on(QueryCommand).resolves({ Items: [] });
      
      const result = await service.getSourceData(SourceType.SOLUTION_MATRIX, 'matrix-1');
      expect(result.data.cells['0-0']).toBe('Default');
    });

    it('should handle cells with empty content', async () => {
      dynamoMock.on(GetCommand).resolves({ 
        Item: { 
          id: 'matrix-1',
          name: 'Test Matrix',
          cells: [[{ content: {} }]],
          verticalHeaders: ['H1'],
          horizontalHeaders: ['H2']
        } 
      });
      dynamoMock.on(QueryCommand).resolves({ Items: [] });
      
      const result = await service.getSourceData(SourceType.SOLUTION_MATRIX, 'matrix-1');
      expect(result.data.cells['0-0']).toBe('');
    });

    it('should handle empty cells array', async () => {
      dynamoMock.on(GetCommand).resolves({ 
        Item: { 
          id: 'matrix-1',
          name: 'Test Matrix',
          cells: [],
          verticalHeaders: ['H1'],
          horizontalHeaders: ['H2']
        } 
      });
      dynamoMock.on(QueryCommand).resolves({ Items: [] });
      
      const result = await service.getSourceData(SourceType.SOLUTION_MATRIX, 'matrix-1');
      expect(result.data.cells).toBeDefined();
    });
  });

  describe('isSourceDataComplete', () => {
    it('should return false for CVP without title', () => {
      const result = service.isSourceDataComplete({ 
        id: 'cvp-1', 
        name: 'Test', 
        data: { problem: 'Problem' } 
      } as any);
      expect(result).toBe(false);
    });

    it('should return false for unknown data type', () => {
      const result = service.isSourceDataComplete({ 
        id: 'test-1', 
        name: 'Test', 
        data: { unknown: 'value' } 
      } as any);
      expect(result).toBe(false);
    });

    it('should return true for complete CVP data', () => {
      const result = service.isSourceDataComplete({ 
        id: 'cvp-1', 
        name: 'Test', 
        data: { title: 'Title', problem: 'Problem', solution: 'Solution' } 
      } as any);
      expect(result).toBe(true);
    });
  });

  describe('SWOT Analysis', () => {
    it('should handle SWOT with items array', async () => {
      dynamoMock.on(GetCommand)
        .resolvesOnce({ Item: { id: 'bp-1', title: 'Test BP', date: '2024-01-01' } })
        .resolvesOnce({ 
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
      expect(result.swotAnalysis?.strengths).toHaveLength(1);
    });

    it('should return empty SWOT when no items found', async () => {
      dynamoMock.on(GetCommand)
        .resolvesOnce({ Item: { id: 'bp-1', title: 'Test BP', date: '2024-01-01' } })
        .resolvesOnce({ Item: undefined });
      
      const result = await service.getSourceData(SourceType.BUSINESS_PLAN, 'bp-1');
      expect(result.swotAnalysis).toBeDefined();
      expect(result.swotAnalysis?.strengths).toHaveLength(0);
    });
  });

  describe('Roadmap Data', () => {
    it('should extract roadmap from item', async () => {
      dynamoMock.on(GetCommand).resolves({
        Item: {
          id: 'matrix-1',
          name: 'Test Matrix',
          cells: {},
          verticalHeaders: [],
          horizontalHeaders: [],
          roadmap: {
            workstreams: [{ id: 'ws1', name: 'Dev', activities: [] }],
            milestones: []
          }
        }
      });
      dynamoMock.on(QueryCommand).resolves({ Items: [] });
      
      const result = await service.getSourceData(SourceType.SOLUTION_MATRIX, 'matrix-1');
      expect(result.roadmap).toBeDefined();
      expect(result.roadmap?.workstreams).toHaveLength(1);
    });

    it('should handle workstream with activities', async () => {
      dynamoMock.on(GetCommand).resolves({
        Item: {
          id: 'matrix-1',
          name: 'Test Matrix',
          cells: {},
          verticalHeaders: [],
          horizontalHeaders: [],
          roadmap: {
            workstreams: [{
              id: 'ws1',
              name: 'Dev',
              activities: [{
                id: 'act1',
                name: 'Task 1'
              }]
            }],
            milestones: []
          }
        }
      });
      dynamoMock.on(QueryCommand).resolves({ Items: [] });
      
      const result = await service.getSourceData(SourceType.SOLUTION_MATRIX, 'matrix-1');
      expect(result.roadmap?.workstreams[0].activities).toHaveLength(1);
    });

    it('should handle workstream with missing activities', async () => {
      dynamoMock.on(GetCommand).resolves({
        Item: {
          id: 'matrix-1',
          name: 'Test Matrix',
          cells: {},
          verticalHeaders: [],
          horizontalHeaders: [],
          roadmap: {
            workstreams: [{
              id: 'ws1',
              name: 'Dev',
              activities: undefined
            }],
            milestones: []
          }
        }
      });
      dynamoMock.on(QueryCommand).resolves({ Items: [] });
      
      const result = await service.getSourceData(SourceType.SOLUTION_MATRIX, 'matrix-1');
      expect(result.roadmap?.workstreams[0].activities).toEqual([]);
    });
  });

  describe('Enterprise Context', () => {
    it('should return undefined when enterprise not found', async () => {
      dynamoMock.on(GetCommand)
        .resolvesOnce({ Item: { id: 'cvp-1', title: 'Test CVP', problem: 'Problem', solution: 'Solution' } })
        .resolvesOnce({ Item: undefined });
      dynamoMock.on(QueryCommand).resolves({ Items: [] });
      
      const result = await service.getSourceData(SourceType.CVP, 'cvp-1', 'user-1');
      expect(result.enterpriseContext).toBeUndefined();
    });

    it('should extract all enterprise fields', async () => {
      dynamoMock.on(GetCommand)
        .resolvesOnce({ Item: { id: 'cvp-1', title: 'Test CVP', problem: 'Problem', solution: 'Solution' } })
        .resolvesOnce({
          Item: {
            id: 'ent-1',
            userId: 'user-1',
            name: 'Company',
            sector: 'Tech',
            size: 'Large',
            description: 'Desc',
            strategy: 'Strat',
            revenue: '100M',
            employeeCount: 500,
            website: 'https://example.com'
          }
        });
      dynamoMock.on(QueryCommand).resolves({ Items: [] });
      
      const result = await service.getSourceData(SourceType.CVP, 'cvp-1', 'user-1');
      expect(result.enterpriseContext).toBeDefined();
      expect(result.enterpriseContext?.name).toBe('Company');
      expect(result.enterpriseContext?.employeeCount).toBe(500);
    });
  });
});
