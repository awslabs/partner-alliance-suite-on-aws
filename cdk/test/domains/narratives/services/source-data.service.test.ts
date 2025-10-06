import { SourceDataService } from '../../../../src/domains/narratives/services/source-data.service';
import { SourceType } from '../../../../src/domains/narratives/types/narrative.types';
import { DynamoDBClient } from '@aws-sdk/client-dynamodb';
import { DynamoDBDocumentClient, GetCommand } from '@aws-sdk/lib-dynamodb';

// Mock AWS SDK
jest.mock('@aws-sdk/client-dynamodb');
jest.mock('@aws-sdk/lib-dynamodb');

const mockDynamoDBClient = {};
const mockDynamoDBDocumentClient = {
  send: jest.fn()
};

(DynamoDBClient as jest.Mock).mockImplementation(() => mockDynamoDBClient);
(DynamoDBDocumentClient.from as jest.Mock).mockReturnValue(mockDynamoDBDocumentClient);

// Mock des variables d'environnement
process.env.CVP_TABLE_NAME = 'test-cvp-table';
process.env.BUSINESS_PLAN_TABLE_NAME = 'test-business-plans-table';
process.env.SOLUTION_MATRIX_TABLE_NAME = 'test-solution-matrix-table';
process.env.SWOT_TABLE_NAME = 'test-swot-table';
process.env.ENTERPRISE_TABLE_NAME = 'test-enterprise-table';

describe('SourceDataService', () => {
  let sourceDataService: SourceDataService;

  beforeEach(() => {
    jest.clearAllMocks();
    sourceDataService = new SourceDataService();
  });

  describe('getSourceData', () => {
    describe('CVP Source Type', () => {
      it('should retrieve CVP data successfully', async () => {
        const mockCvp = {
          id: 'cvp-123',
          title: 'Test CVP',
          description: 'Test CVP description',
          problem: 'Test problem',
          solution: 'Test solution',
          benefits: ['Benefit 1', 'Benefit 2'],
          status: 'draft',
          createdAt: '2024-01-01T00:00:00Z',
          updatedAt: '2024-01-01T00:00:00Z',
          createdBy: 'test-user'
        };

        // Mock pour les données de base
        mockDynamoDBDocumentClient.send.mockResolvedValueOnce({ Item: mockCvp });
        // Mock pour la roadmap (vide pour CVP)
        mockDynamoDBDocumentClient.send.mockResolvedValueOnce({ Item: mockCvp });

        const result = await sourceDataService.getSourceData(SourceType.CVP, 'cvp-123');

        expect(mockDynamoDBDocumentClient.send).toHaveBeenCalledTimes(2);
        expect(result.id).toBe('cvp-123');
        expect(result.name).toBe('Test CVP');
        expect(result.roadmap).toBeDefined();
        expect(result.roadmap?.workstreams).toEqual([]);
      });

      it('should return error when CVP not found', async () => {
        mockDynamoDBDocumentClient.send.mockResolvedValue({ Item: null });

        await expect(
          sourceDataService.getSourceData(SourceType.CVP, 'nonexistent-cvp')
        ).rejects.toThrow('Impossible de récupérer les données de la source');
      });

      it('should handle CVP repository errors', async () => {
        mockDynamoDBDocumentClient.send.mockRejectedValue(new Error('Database connection failed'));

        await expect(
          sourceDataService.getSourceData(SourceType.CVP, 'cvp-123')
        ).rejects.toThrow('Impossible de récupérer les données de la source');
      });
    });

    describe('Business Plan Source Type', () => {
      it('should retrieve Business Plan data successfully', async () => {
        const mockBusinessPlan = {
          id: 'bp-456',
          title: 'Test Business Plan',
          description: 'Test business plan description',
          date: '2024-01-01',
          createdAt: '2024-01-01T00:00:00Z',
          updatedAt: '2024-01-01T00:00:00Z',
          createdBy: 'test-user'
        };

        const mockSwot = {
          businessPlanId: 'bp-456',
          items: [
            { id: '1', category: 'strengths', text: 'Strong team', order: 0 },
            { id: '2', category: 'weaknesses', text: 'Limited budget', order: 0 },
            { id: '3', category: 'opportunities', text: 'Growing market', order: 0 },
            { id: '4', category: 'threats', text: 'Competition', order: 0 }
          ]
        };

        // Mock pour les données de base
        mockDynamoDBDocumentClient.send.mockResolvedValueOnce({ Item: mockBusinessPlan });
        // Mock pour la roadmap (vide)
        mockDynamoDBDocumentClient.send.mockResolvedValueOnce({ Item: null });
        mockDynamoDBDocumentClient.send.mockResolvedValueOnce({ Item: null });
        // Mock pour SWOT
        mockDynamoDBDocumentClient.send.mockResolvedValueOnce({ Item: mockSwot });

        const result = await sourceDataService.getSourceData(SourceType.BUSINESS_PLAN, 'bp-456');

        expect(result.id).toBe('bp-456');
        expect(result.name).toBe('Test Business Plan');
        expect(result.swotAnalysis).toBeDefined();
        expect(result.swotAnalysis!.strengths).toHaveLength(1);
        expect(result.swotAnalysis!.weaknesses).toHaveLength(1);
        expect(result.swotAnalysis!.opportunities).toHaveLength(1);
        expect(result.swotAnalysis!.threats).toHaveLength(1);
      });

      it('should return error when Business Plan not found', async () => {
        mockDynamoDBDocumentClient.send.mockResolvedValue({ Item: null });

        await expect(
          sourceDataService.getSourceData(SourceType.BUSINESS_PLAN, 'nonexistent-bp')
        ).rejects.toThrow('Impossible de récupérer les données de la source');
      });

      it('should handle Business Plan repository errors', async () => {
        mockDynamoDBDocumentClient.send.mockRejectedValue(new Error('Access denied'));

        await expect(
          sourceDataService.getSourceData(SourceType.BUSINESS_PLAN, 'bp-456')
        ).rejects.toThrow('Impossible de récupérer les données de la source');
      });
    });

    describe('Solution Matrix Source Type', () => {
      it('should retrieve Solution Matrix data successfully', async () => {
        const mockSolutionMatrix = {
          id: 'sm-789',
          name: 'Test Solution Matrix',
          description: 'Test solution matrix description',
          verticalHeaders: ['Vertical 1', 'Vertical 2'],
          horizontalHeaders: ['Horizontal 1', 'Horizontal 2'],
          cells: {
            '0-0': 'Solution 1',
            '0-1': 'Solution 2',
            '1-0': 'Solution 3',
            '1-1': 'Solution 4'
          },
          status: 'published',
          createdAt: '2024-01-01T00:00:00Z',
          updatedAt: '2024-01-01T00:00:00Z',
          createdBy: 'test-user',
          roadmap: {
            workstreams: [
              {
                id: 'ws-1',
                name: 'Workstream 1',
                description: 'Description 1',
                activities: [
                  {
                    id: 'act-1',
                    name: 'Activity 1',
                    description: 'Activity description',
                    startDate: '2024-01-01',
                    endDate: '2024-03-31'
                  }
                ]
              }
            ],
            milestones: []
          }
        };

        // Mock pour les données de base
        mockDynamoDBDocumentClient.send.mockResolvedValueOnce({ Item: mockSolutionMatrix });
        // Mock pour la roadmap
        mockDynamoDBDocumentClient.send.mockResolvedValueOnce({ Item: mockSolutionMatrix });

        const result = await sourceDataService.getSourceData(SourceType.SOLUTION_MATRIX, 'sm-789');

        expect(result.id).toBe('sm-789');
        expect(result.name).toBe('Test Solution Matrix');
        expect(result.roadmap).toBeDefined();
        expect(result.roadmap?.workstreams).toHaveLength(1);
        expect(result.roadmap?.workstreams[0].activities).toHaveLength(1);
      });

      it('should return error when Solution Matrix not found', async () => {
        mockDynamoDBDocumentClient.send.mockResolvedValue({ Item: null });

        await expect(
          sourceDataService.getSourceData(SourceType.SOLUTION_MATRIX, 'nonexistent-sm')
        ).rejects.toThrow('Impossible de récupérer les données de la source');
      });

      it('should handle Solution Matrix repository errors', async () => {
        mockDynamoDBDocumentClient.send.mockRejectedValue(new Error('Timeout error'));

        await expect(
          sourceDataService.getSourceData(SourceType.SOLUTION_MATRIX, 'sm-789')
        ).rejects.toThrow('Impossible de récupérer les données de la source');
      });
    });

    describe('Invalid Source Type', () => {
      it('should throw error for unsupported source type', async () => {
        const invalidSourceType = 'INVALID_TYPE' as SourceType;

        await expect(
          sourceDataService.getSourceData(invalidSourceType, 'any-id')
        ).rejects.toThrow('Type de source non supporté: INVALID_TYPE');
      });

      it('should handle null source type', async () => {
        await expect(
          sourceDataService.getSourceData(null as any, 'any-id')
        ).rejects.toThrow('Source type is required');
      });

      it('should handle undefined source type', async () => {
        await expect(
          sourceDataService.getSourceData(undefined as any, 'any-id')
        ).rejects.toThrow('Source type is required');
      });
    });

    describe('Invalid Source ID', () => {
      it('should throw error for null source ID', async () => {
        await expect(
          sourceDataService.getSourceData(SourceType.CVP, null as any)
        ).rejects.toThrow('Source ID is required');
      });

      it('should throw error for undefined source ID', async () => {
        await expect(
          sourceDataService.getSourceData(SourceType.CVP, undefined as any)
        ).rejects.toThrow('Source ID is required');
      });

      it('should throw error for empty source ID', async () => {
        await expect(
          sourceDataService.getSourceData(SourceType.CVP, '')
        ).rejects.toThrow('Source ID is required');
      });

      it('should handle whitespace-only source ID', async () => {
        await expect(
          sourceDataService.getSourceData(SourceType.CVP, '   ')
        ).rejects.toThrow('Source ID is required');
      });
    });
  });

  describe('Data Validation', () => {
    it('should validate source data completeness for CVP', () => {
      const completeSourceData = {
        id: 'cvp-123',
        name: 'Test CVP',
        description: 'Test description',
        data: {
          title: 'Test CVP',
          problem: 'Test problem',
          solution: 'Test solution'
        }
      };

      const result = sourceDataService.isSourceDataComplete(completeSourceData);
      expect(result).toBe(true);
    });

    it('should validate source data completeness for Solution Matrix', () => {
      const completeSourceData = {
        id: 'sm-123',
        name: 'Test Matrix',
        description: 'Test description',
        data: {
          verticalHeaders: ['V1', 'V2'],
          horizontalHeaders: ['H1', 'H2'],
          cells: { '0-0': 'Solution 1' }
        }
      };

      const result = sourceDataService.isSourceDataComplete(completeSourceData);
      expect(result).toBe(true);
    });

    it('should detect incomplete source data', () => {
      const incompleteSourceData = {
        id: 'test-123',
        name: '',
        description: 'Test description',
        data: {}
      };

      const result = sourceDataService.isSourceDataComplete(incompleteSourceData);
      expect(result).toBe(false);
    });
  });

  describe('Roadmap Validation', () => {
    it('should validate complete roadmap', () => {
      const completeRoadmap = {
        workstreams: [
          {
            id: 'ws-1',
            name: 'Workstream 1',
            description: 'Description',
            activities: [
              {
                id: 'act-1',
                name: 'Activity 1',
                description: 'Activity description',
                startDate: '2024-01-01',
                endDate: '2024-03-31'
              }
            ]
          }
        ],
        milestones: []
      };

      const result = sourceDataService.isRoadmapComplete(completeRoadmap);
      expect(result).toBe(true);
    });

    it('should detect incomplete roadmap', () => {
      const incompleteRoadmap = {
        workstreams: [],
        milestones: []
      };

      const result = sourceDataService.isRoadmapComplete(incompleteRoadmap);
      expect(result).toBe(false);
    });

    it('should handle undefined roadmap', () => {
      const result = sourceDataService.isRoadmapComplete(undefined);
      expect(result).toBe(false);
    });
  });

  describe('SWOT Analysis Validation', () => {
    it('should validate complete SWOT analysis', () => {
      const completeSwot = {
        strengths: [{ 
          id: '1', 
          category: 'strengths' as const, 
          title: 'Strong team',
          description: 'Strong team', 
          actionPlan: 'Leverage team strength',
          position: { x: 0, y: 0 }
        }],
        weaknesses: [{ 
          id: '2', 
          category: 'weaknesses' as const, 
          title: 'Limited budget',
          description: 'Limited budget', 
          actionPlan: 'Optimize spending',
          position: { x: 0, y: 0 }
        }],
        opportunities: [{ 
          id: '3', 
          category: 'opportunities' as const, 
          title: 'Growing market',
          description: 'Growing market', 
          actionPlan: 'Expand market presence',
          position: { x: 0, y: 0 }
        }],
        threats: [{ 
          id: '4', 
          category: 'threats' as const, 
          title: 'Competition',
          description: 'Competition', 
          actionPlan: 'Differentiate offering',
          position: { x: 0, y: 0 }
        }]
      };

      const result = sourceDataService.isSwotAnalysisComplete(completeSwot);
      expect(result).toBe(true);
    });

    it('should detect incomplete SWOT analysis', () => {
      const incompleteSwot = {
        strengths: [{ 
          id: '1', 
          category: 'strengths' as const, 
          title: 'Strong team',
          description: 'Strong team', 
          actionPlan: 'Leverage team strength',
          position: { x: 0, y: 0 }
        }],
        weaknesses: [],
        opportunities: [],
        threats: []
      };

      const result = sourceDataService.isSwotAnalysisComplete(incompleteSwot);
      expect(result).toBe(false);
    });

    it('should handle undefined SWOT analysis', () => {
      const result = sourceDataService.isSwotAnalysisComplete(undefined);
      expect(result).toBe(false);
    });
  });
});