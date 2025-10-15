import { beforeEach, describe, expect, it, test, vi } from 'vitest';
import { SourceDataService } from '../../../../src/domains/narratives/services/source-data.service';
import { DynamoDBDocumentClient, GetCommand } from '@aws-sdk/lib-dynamodb';
import { SourceType } from '../../../../src/domains/narratives/types/narrative.types';

// Mock DynamoDB Document Client
const mockSend = vi.fn();

vi.mock('@aws-sdk/lib-dynamodb', () => ({
  DynamoDBDocumentClient: {
    from: vi.fn(() => ({
      send: mockSend
    }))
  },
  GetCommand: vi.fn((input) => ({ input }))
}));

const ddbMock = {
  reset: () => mockSend.mockReset(),
  on: (command: any) => ({
    resolves: (value: any) => mockSend.mockResolvedValue(value),
    rejects: (error: any) => mockSend.mockRejectedValue(error)
  })
};

describe('SourceDataService', () => {
  let service: SourceDataService;

  beforeEach(() => {
    ddbMock.reset();
    service = new SourceDataService();
  });

  describe('getSourceData', () => {
    describe('Input validation', () => {
      it('should throw error when sourceType is missing', async () => {
        // Act & Assert
        await expect(
          service.getSourceData(null as any, 'test-123')
        ).rejects.toThrow('Source type is required');
      });

      it('should throw error when sourceId is missing', async () => {
        // Act & Assert
        await expect(
          service.getSourceData(SourceType.CVP, '')
        ).rejects.toThrow('Source ID is required');
      });

      it('should throw error when sourceId is not a string', async () => {
        // Act & Assert
        await expect(
          service.getSourceData(SourceType.CVP, null as any)
        ).rejects.toThrow('Source ID is required');
      });

      it('should throw error when sourceId is only whitespace', async () => {
        // Act & Assert
        await expect(
          service.getSourceData(SourceType.CVP, '   ')
        ).rejects.toThrow('Source ID is required');
      });
    });

    describe('CVP source', () => {
      it('should retrieve complete CVP data with roadmap', async () => {
        // Arrange
        const mockCvpData = {
          id: 'cvp-123',
          title: 'Test CVP',
          description: 'Test description',
          problem: 'Test problem',
          solution: 'Test solution',
          benefits: ['Benefit 1', 'Benefit 2'],
          status: 'active',
          createdAt: '2024-01-01',
          updatedAt: '2024-01-02',
          createdBy: 'user-123',
          roadmap: {
            workstreams: [
              {
                id: 'ws-1',
                name: 'Workstream 1',
                description: 'Test workstream',
                activities: [
                  {
                    id: 'act-1',
                    name: 'Activity 1',
                    description: 'Test activity',
                    startDate: '2024-01-01',
                    endDate: '2024-02-01'
                  }
                ]
              }
            ],
            milestones: [
              {
                id: 'ms-1',
                name: 'Milestone 1',
                description: 'Test milestone',
                targetDate: '2024-03-01',
                workstreamId: 'ws-1'
              }
            ]
          }
        };

        ddbMock.on(GetCommand).resolves({ Item: mockCvpData });

        // Act
        const result = await service.getSourceData(SourceType.CVP, 'cvp-123');

        // Assert
        expect(result.id).toBe('cvp-123');
        expect(result.name).toBe('Test CVP');
        expect(result.description).toBe('Test description');
        expect(result.roadmap).toBeDefined();
        expect(result.roadmap?.workstreams).toHaveLength(1);
        expect(result.roadmap?.milestones).toHaveLength(1);
      });

      it('should handle CVP without roadmap', async () => {
        // Arrange
        const mockCvpData = {
          id: 'cvp-123',
          title: 'Test CVP',
          description: 'Test description',
          problem: 'Test problem',
          solution: 'Test solution',
          benefits: []
        };

        ddbMock.on(GetCommand).resolves({ Item: mockCvpData });

        // Act
        const result = await service.getSourceData(SourceType.CVP, 'cvp-123');

        // Assert
        expect(result.id).toBe('cvp-123');
        expect(result.roadmap).toBeDefined();
        expect(result.roadmap?.workstreams).toHaveLength(0);
        expect(result.roadmap?.milestones).toHaveLength(0);
      });

      it('should throw error when CVP not found', async () => {
        // Arrange
        ddbMock.on(GetCommand).resolves({ Item: undefined });

        // Act & Assert
        await expect(
          service.getSourceData(SourceType.CVP, 'cvp-999')
        ).rejects.toThrow('Source CVP avec ID cvp-999 non trouvée');
      });

      it('should throw error when CVP has no title', async () => {
        // Arrange
        const mockCvpData = {
          id: 'cvp-123',
          description: 'Test description'
        };

        ddbMock.on(GetCommand).resolves({ Item: mockCvpData });

        // Act & Assert
        await expect(
          service.getSourceData(SourceType.CVP, 'cvp-123')
        ).rejects.toThrow("n'a pas de titre");
      });
    });

    describe('Business Plan source', () => {
      it('should retrieve complete Business Plan data with SWOT', async () => {
        // Arrange
        const mockBusinessPlanData = {
          id: 'bp-123',
          title: 'Test Business Plan',
          description: 'Test description',
          date: '2024-01-01',
          createdAt: '2024-01-01',
          updatedAt: '2024-01-02',
          createdBy: 'user-123'
        };

        const mockSwotData = {
          businessPlanId: 'bp-123',
          items: [
            { id: '1', content: 'Strength 1', category: 'strengths' },
            { id: '2', content: 'Weakness 1', category: 'weaknesses' },
            { id: '3', content: 'Opportunity 1', category: 'opportunities' },
            { id: '4', content: 'Threat 1', category: 'threats' }
          ]
        };

        ddbMock.on(GetCommand).callsFake((input) => {
          if (input.TableName === 'BusinessPlans') {
            return { Item: mockBusinessPlanData };
          } else if (input.TableName === 'SWOT') {
            return { Item: mockSwotData };
          }
          return { Item: undefined };
        });

        // Act
        const result = await service.getSourceData(SourceType.BUSINESS_PLAN, 'bp-123');

        // Assert
        expect(result.id).toBe('bp-123');
        expect(result.name).toBe('Test Business Plan');
        expect(result.swotAnalysis).toBeDefined();
        expect(result.swotAnalysis?.strengths).toHaveLength(1);
        expect(result.swotAnalysis?.weaknesses).toHaveLength(1);
        expect(result.swotAnalysis?.opportunities).toHaveLength(1);
        expect(result.swotAnalysis?.threats).toHaveLength(1);
      });

      it('should handle Business Plan without SWOT', async () => {
        // Arrange
        const mockBusinessPlanData = {
          id: 'bp-123',
          title: 'Test Business Plan',
          description: 'Test description'
        };

        ddbMock.on(GetCommand).callsFake((input) => {
          if (input.TableName === 'BusinessPlans') {
            return { Item: mockBusinessPlanData };
          }
          return { Item: undefined };
        });

        // Act
        const result = await service.getSourceData(SourceType.BUSINESS_PLAN, 'bp-123');

        // Assert
        expect(result.id).toBe('bp-123');
        expect(result.swotAnalysis).toBeDefined();
        expect(result.swotAnalysis?.strengths).toHaveLength(0);
        expect(result.swotAnalysis?.weaknesses).toHaveLength(0);
      });

      it('should retrieve Business Plan with enterprise context', async () => {
        // Arrange
        const mockBusinessPlanData = {
          id: 'bp-123',
          title: 'Test Business Plan',
          description: 'Test description'
        };

        const mockEnterpriseData = {
          userId: 'user-123',
          name: 'Test Company',
          sector: 'Technology',
          size: 'Medium',
          description: 'Test company description',
          strategy: 'Growth strategy',
          revenue: '10M',
          employeeCount: 100,
          website: 'https://test.com',
          headquarters: 'Paris'
        };

        ddbMock.on(GetCommand).callsFake((input) => {
          if (input.TableName === 'BusinessPlans') {
            return { Item: mockBusinessPlanData };
          } else if (input.TableName === 'Enterprise') {
            return { Item: mockEnterpriseData };
          }
          return { Item: undefined };
        });

        // Act
        const result = await service.getSourceData(SourceType.BUSINESS_PLAN, 'bp-123', 'user-123');

        // Assert
        expect(result.enterpriseContext).toBeDefined();
        expect(result.enterpriseContext?.name).toBe('Test Company');
        expect(result.enterpriseContext?.sector).toBe('Technology');
      });
    });

    describe('Solution Matrix source', () => {
      it('should retrieve complete Solution Matrix data', async () => {
        // Arrange
        const mockMatrixData = {
          id: 'matrix-123',
          name: 'Test Matrix',
          description: 'Test description',
          verticalHeaders: ['Service 1', 'Service 2'],
          horizontalHeaders: ['Sector 1', 'Sector 2'],
          cells: {
            '0-0': 'Content 1',
            '0-1': 'Content 2',
            '1-0': 'Content 3',
            '1-1': 'Content 4'
          },
          status: 'active',
          createdAt: '2024-01-01',
          updatedAt: '2024-01-02',
          createdBy: 'user-123',
          roadmap: {
            workstreams: [
              {
                id: 'ws-1',
                name: 'Workstream 1',
                description: 'Test',
                activities: [
                  {
                    id: 'act-1',
                    name: 'Activity 1',
                    description: 'Test',
                    startDate: '2024-01-01',
                    endDate: '2024-02-01'
                  }
                ]
              }
            ],
            milestones: []
          }
        };

        ddbMock.on(GetCommand).resolves({ Item: mockMatrixData });

        // Act
        const result = await service.getSourceData(SourceType.SOLUTION_MATRIX, 'matrix-123');

        // Assert
        expect(result.id).toBe('matrix-123');
        expect(result.name).toBe('Test Matrix');
        expect(result.data.verticalHeaders).toHaveLength(2);
        expect(result.data.horizontalHeaders).toHaveLength(2);
        expect(Object.keys(result.data.cells)).toHaveLength(4);
      });

      it('should convert array-based cells to object format', async () => {
        // Arrange
        const mockMatrixData = {
          id: 'matrix-123',
          name: 'Test Matrix',
          description: 'Test description',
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

        ddbMock.on(GetCommand).resolves({ Item: mockMatrixData });

        // Act
        const result = await service.getSourceData(SourceType.SOLUTION_MATRIX, 'matrix-123');

        // Assert
        expect(result.data.cells['0-0']).toBe('Cell 0-0');
        expect(result.data.cells['0-1']).toBe('Cell 0-1');
        expect(result.data.cells['1-0']).toBe('Cell 1-0');
        expect(result.data.cells['1-1']).toBe('Cell 1-1');
      });

      it('should throw error when Solution Matrix has no name', async () => {
        // Arrange
        const mockMatrixData = {
          id: 'matrix-123',
          description: 'Test description'
        };

        ddbMock.on(GetCommand).resolves({ Item: mockMatrixData });

        // Act & Assert
        await expect(
          service.getSourceData(SourceType.SOLUTION_MATRIX, 'matrix-123')
        ).rejects.toThrow("n'a pas de nom");
      });
    });

    describe('Unsupported source type', () => {
      it('should throw error for unsupported source type', async () => {
        // Act & Assert
        await expect(
          service.getSourceData('INVALID_TYPE' as SourceType, 'test-123')
        ).rejects.toThrow('Type de source non supporté');
      });
    });
  });

  describe('isSourceDataComplete', () => {
    it('should return true for complete Solution Matrix data', () => {
      // Arrange
      const sourceData = {
        id: 'matrix-123',
        name: 'Test Matrix',
        description: 'Test',
        data: {
          verticalHeaders: ['Service 1'],
          horizontalHeaders: ['Sector 1'],
          cells: { '0-0': 'Content' }
        }
      };

      // Act
      const result = service.isSourceDataComplete(sourceData);

      // Assert
      expect(result).toBe(true);
    });

    it('should return false for Solution Matrix without headers', () => {
      // Arrange
      const sourceData = {
        id: 'matrix-123',
        name: 'Test Matrix',
        description: 'Test',
        data: {
          verticalHeaders: [],
          horizontalHeaders: [],
          cells: {}
        }
      };

      // Act
      const result = service.isSourceDataComplete(sourceData);

      // Assert
      expect(result).toBe(false);
    });

    it('should return false for Solution Matrix without cells', () => {
      // Arrange
      const sourceData = {
        id: 'matrix-123',
        name: 'Test Matrix',
        description: 'Test',
        data: {
          verticalHeaders: ['Service 1'],
          horizontalHeaders: ['Sector 1'],
          cells: {}
        }
      };

      // Act
      const result = service.isSourceDataComplete(sourceData);

      // Assert
      expect(result).toBe(false);
    });

    it('should return true for complete CVP data', () => {
      // Arrange
      const sourceData = {
        id: 'cvp-123',
        name: 'Test CVP',
        description: 'Test',
        data: {
          title: 'Test CVP',
          problem: 'Problem',
          solution: 'Solution'
        }
      };

      // Act
      const result = service.isSourceDataComplete(sourceData);

      // Assert
      expect(result).toBe(true);
    });

    it('should return false for CVP without title', () => {
      // Arrange
      const sourceData = {
        id: 'cvp-123',
        name: 'Test CVP',
        description: 'Test',
        data: {
          problem: 'Problem',
          solution: 'Solution'
        }
      };

      // Act
      const result = service.isSourceDataComplete(sourceData);

      // Assert
      expect(result).toBe(false);
    });

    it('should return false when id is missing', () => {
      // Arrange
      const sourceData = {
        id: '',
        name: 'Test',
        description: 'Test',
        data: {}
      };

      // Act
      const result = service.isSourceDataComplete(sourceData);

      // Assert
      expect(result).toBe(false);
    });

    it('should return false when name is missing', () => {
      // Arrange
      const sourceData = {
        id: 'test-123',
        name: '',
        description: 'Test',
        data: {}
      };

      // Act
      const result = service.isSourceDataComplete(sourceData);

      // Assert
      expect(result).toBe(false);
    });

    it('should return false when data is missing', () => {
      // Arrange
      const sourceData = {
        id: 'test-123',
        name: 'Test',
        description: 'Test'
      };

      // Act
      const result = service.isSourceDataComplete(sourceData as any);

      // Assert
      expect(result).toBe(false);
    });
  });

  describe('isRoadmapComplete', () => {
    it('should return true for complete roadmap', () => {
      // Arrange
      const roadmapData = {
        workstreams: [
          {
            id: 'ws-1',
            name: 'Workstream 1',
            description: 'Test',
            activities: [
              {
                id: 'act-1',
                name: 'Activity 1',
                description: 'Test',
                startDate: '2024-01-01',
                endDate: '2024-02-01'
              }
            ]
          }
        ],
        milestones: []
      };

      // Act
      const result = service.isRoadmapComplete(roadmapData);

      // Assert
      expect(result).toBe(true);
    });

    it('should return false for roadmap without workstreams', () => {
      // Arrange
      const roadmapData = {
        workstreams: [],
        milestones: []
      };

      // Act
      const result = service.isRoadmapComplete(roadmapData);

      // Assert
      expect(result).toBe(false);
    });

    it('should return false for roadmap with workstreams but no activities', () => {
      // Arrange
      const roadmapData = {
        workstreams: [
          {
            id: 'ws-1',
            name: 'Workstream 1',
            description: 'Test',
            activities: []
          }
        ],
        milestones: []
      };

      // Act
      const result = service.isRoadmapComplete(roadmapData);

      // Assert
      expect(result).toBe(false);
    });

    it('should return false when roadmap is undefined', () => {
      // Act
      const result = service.isRoadmapComplete(undefined);

      // Assert
      expect(result).toBe(false);
    });
  });

  describe('isSwotAnalysisComplete', () => {
    it('should return true for complete SWOT analysis', () => {
      // Arrange
      const swotAnalysis = {
        strengths: [{ id: '1', content: 'Strength 1', category: 'strengths' as const }],
        weaknesses: [{ id: '2', content: 'Weakness 1', category: 'weaknesses' as const }],
        opportunities: [{ id: '3', content: 'Opportunity 1', category: 'opportunities' as const }],
        threats: [{ id: '4', content: 'Threat 1', category: 'threats' as const }]
      };

      // Act
      const result = service.isSwotAnalysisComplete(swotAnalysis);

      // Assert
      expect(result).toBe(true);
    });

    it('should return false when strengths are missing', () => {
      // Arrange
      const swotAnalysis = {
        strengths: [],
        weaknesses: [{ id: '2', content: 'Weakness 1', category: 'weaknesses' as const }],
        opportunities: [{ id: '3', content: 'Opportunity 1', category: 'opportunities' as const }],
        threats: [{ id: '4', content: 'Threat 1', category: 'threats' as const }]
      };

      // Act
      const result = service.isSwotAnalysisComplete(swotAnalysis);

      // Assert
      expect(result).toBe(false);
    });

    it('should return false when any category is empty', () => {
      // Arrange
      const swotAnalysis = {
        strengths: [{ id: '1', content: 'Strength 1', category: 'strengths' as const }],
        weaknesses: [],
        opportunities: [{ id: '3', content: 'Opportunity 1', category: 'opportunities' as const }],
        threats: [{ id: '4', content: 'Threat 1', category: 'threats' as const }]
      };

      // Act
      const result = service.isSwotAnalysisComplete(swotAnalysis);

      // Assert
      expect(result).toBe(false);
    });

    it('should return false when SWOT analysis is undefined', () => {
      // Act
      const result = service.isSwotAnalysisComplete(undefined);

      // Assert
      expect(result).toBe(false);
    });
  });
});
