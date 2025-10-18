import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { SourceDataService } from '../../../../src/domains/narratives/services/source-data.service';
import { SourceType } from '../../../../src/domains/narratives/types/narrative.types';
import { DynamoDBDocumentClient } from '@aws-sdk/lib-dynamodb';

vi.mock('@aws-sdk/client-dynamodb');
vi.mock('@aws-sdk/lib-dynamodb');

const mockSend = vi.fn();
const mockDynamoDBDocumentClient = {
  send: mockSend
} as unknown as DynamoDBDocumentClient;

vi.mocked(DynamoDBDocumentClient.from).mockReturnValue(mockDynamoDBDocumentClient);

describe('SourceDataService - MEGA COVERAGE for 100%', () => {
  let service: SourceDataService;

  beforeEach(() => {
    mockSend.mockReset();
    // Mock par défaut pour tous les appels non configurés
    mockSend.mockResolvedValue({ Item: undefined });
    service = new SourceDataService();
    process.env.SOLUTION_MATRIX_TABLE_NAME = 'SolutionMatrix';
    process.env.CVP_TABLE_NAME = 'CVP';
    process.env.BUSINESS_PLAN_TABLE_NAME = 'BusinessPlans';
    process.env.SWOT_TABLE_NAME = 'SWOT';
    process.env.ENTERPRISE_TABLE_NAME = 'Enterprise';
  });

  afterEach(() => {
    vi.clearAllMocks();
  });

  describe('getSourceData - Complete SOLUTION_MATRIX flows', () => {
    it('should get matrix with complete data structure', async () => {
      const mockMatrix = {
        id: 'matrix-1',
        name: 'Complete Matrix',
        description: 'Description',
        createdAt: '2024-01-01',
        updatedAt: '2024-01-02',
        createdBy: 'user-1',
        verticalHeaders: ['V1', 'V2', 'V3'],
        horizontalHeaders: ['H1', 'H2'],
        cells: {
          'V1-H1': { content: 'Cell 1-1', notes: 'Notes' },
          'V1-H2': { content: 'Cell 1-2' },
          'V2-H1': { content: 'Cell 2-1' }
        },
        roadmap: {
          workstreams: [
            { id: 'ws1', name: 'Workstream 1', activities: [{ id: 'a1', name: 'Activity 1' }] }
          ],
          milestones: [{ id: 'm1', name: 'Milestone 1', date: '2024-06-01' }]
        }
      };

      mockSend
        .mockResolvedValueOnce({ Item: mockMatrix })
        .mockResolvedValueOnce({ Item: mockMatrix }); // Pour getRoadmapData

      const result = await service.getSourceData(SourceType.SOLUTION_MATRIX, 'matrix-1');
      
      expect(result.id).toBe('matrix-1');
      expect(result.name).toBe('Complete Matrix');
      expect(result.data).toBeDefined();
      expect(result.data.verticalHeaders).toEqual(['V1', 'V2', 'V3']);
      expect(result.data.horizontalHeaders).toEqual(['H1', 'H2']);
      expect(result.roadmap).toBeDefined();
      expect(result.roadmap?.workstreams).toHaveLength(1);
      expect(result.roadmap?.milestones).toHaveLength(1);
    });

    it('should handle matrix without roadmap', async () => {
      const mockMatrix = {
        id: 'matrix-1',
        name: 'Matrix No Roadmap',
        verticalHeaders: ['V1'],
        horizontalHeaders: ['H1'],
        cells: { 'V1-H1': { content: 'Cell' } }
      };

      mockSend
        .mockResolvedValueOnce({ Item: mockMatrix })
        .mockResolvedValueOnce({ Item: mockMatrix }); // Pour getRoadmapData

      const result = await service.getSourceData(SourceType.SOLUTION_MATRIX, 'matrix-1');
      
      expect(result.id).toBe('matrix-1');
      expect(result.name).toBe('Matrix No Roadmap');
      expect(result.roadmap).toEqual({ workstreams: [], milestones: [] });
    });
  });

  describe('getSourceData - Complete CVP flows', () => {
    it('should get CVP with all fields', async () => {
      const mockCVP = {
        id: 'cvp-1',
        title: 'Complete CVP',
        description: 'Description',
        problem: 'Problem statement',
        solution: 'Solution statement',
        benefits: 'Benefits',
        targetAudience: 'Target',
        createdAt: '2024-01-01',
        updatedAt: '2024-01-02',
        createdBy: 'user-1',
        roadmap: {
          workstreams: [{ id: 'ws1', name: 'WS1', activities: [] }],
          milestones: []
        }
      };

      mockSend
        .mockResolvedValueOnce({ Item: mockCVP })
        .mockResolvedValueOnce({ Item: mockCVP }); // Pour getRoadmapData

      const result = await service.getSourceData(SourceType.CVP, 'cvp-1');
      
      expect(result.id).toBe('cvp-1');
      expect(result.name).toBe('Complete CVP');
      expect(result.description).toBe('Description');
      expect(result.data.problem).toBe('Problem statement');
      expect(result.data.solution).toBe('Solution statement');
      expect(result.roadmap?.workstreams).toHaveLength(1);
    });

    it('should handle CVP without optional fields', async () => {
      const mockCVP = {
        id: 'cvp-1',
        title: 'Minimal CVP',
        problem: 'Problem',
        solution: 'Solution'
      };

      mockSend
        .mockResolvedValueOnce({ Item: mockCVP })
        .mockResolvedValueOnce({ Item: mockCVP }); // Pour getRoadmapData

      const result = await service.getSourceData(SourceType.CVP, 'cvp-1');
      
      expect(result.id).toBe('cvp-1');
      expect(result.name).toBe('Minimal CVP');
      expect(result.data.problem).toBe('Problem');
      expect(result.data.solution).toBe('Solution');
      expect(result.roadmap).toEqual({ workstreams: [], milestones: [] });
    });
  });

  describe('getSourceData - Complete BUSINESS_PLAN flows', () => {
    it('should get business plan with complete SWOT', async () => {
      const mockBP = {
        id: 'bp-1',
        title: 'Complete BP',
        description: 'Description',
        date: '2024-01-01',
        createdAt: '2024-01-01',
        updatedAt: '2024-01-02',
        createdBy: 'user-1'
      };
      const mockSwot = {
        businessPlanId: 'bp-1',
        items: [
          { id: 's1', category: 'strengths', content: 'Strength 1', actionPlan: 'Action 1', priority: 'high' },
          { id: 's2', category: 'strengths', content: 'Strength 2', actionPlan: 'Action 2', priority: 'medium' },
          { id: 'w1', category: 'weaknesses', content: 'Weakness 1', actionPlan: 'Action 3', priority: 'high' },
          { id: 'o1', category: 'opportunities', content: 'Opportunity 1', actionPlan: 'Action 4', priority: 'low' },
          { id: 't1', category: 'threats', content: 'Threat 1', actionPlan: 'Action 5', priority: 'critical' }
        ]
      };

      mockSend
        .mockResolvedValueOnce({ Item: mockBP })          // getBasicSourceData
        .mockResolvedValueOnce({ Item: null })            // getRoadmapData - matrix
        .mockResolvedValueOnce({ Item: null })            // getRoadmapData - CVP
        .mockResolvedValueOnce({ Item: mockSwot });       // getSwotAnalysis

      const result = await service.getSourceData(SourceType.BUSINESS_PLAN, 'bp-1');
      
      expect(result.id).toBe('bp-1');
      expect(result.name).toBe('Complete BP');
      expect(result.swotAnalysis).toBeDefined();
      expect(result.swotAnalysis?.strengths).toHaveLength(2);
      expect(result.swotAnalysis?.weaknesses).toHaveLength(1);
      expect(result.swotAnalysis?.opportunities).toHaveLength(1);
      expect(result.swotAnalysis?.threats).toHaveLength(1);
    });

    it('should get business plan with roadmap from solution matrix', async () => {
      const mockBP = {
        id: 'bp-1',
        title: 'BP with Matrix',
        solutionMatrixId: 'matrix-1'
      };
      const mockMatrix = {
        id: 'matrix-1',
        roadmap: {
          workstreams: [
            { id: 'ws1', name: 'WS1', activities: [{ id: 'a1', name: 'A1', duration: 30 }] },
            { id: 'ws2', name: 'WS2', activities: [] }
          ],
          milestones: [
            { id: 'm1', name: 'M1', date: '2024-06-01' },
            { id: 'm2', name: 'M2', date: '2024-12-01' }
          ]
        }
      };

      mockSend
        .mockResolvedValueOnce({ Item: mockBP })
        .mockResolvedValueOnce({ Item: null })
        .mockResolvedValueOnce({ Item: mockMatrix });

      const result = await service.getSourceData(SourceType.BUSINESS_PLAN, 'bp-1');
      
      expect(result.id).toBe('bp-1');
      expect(result.name).toBe('BP with Matrix');
      expect(result.roadmap).toBeDefined();
      expect(result.roadmap?.workstreams).toHaveLength(2);
      expect(result.roadmap?.milestones).toHaveLength(2);
    });

    it('should get business plan with roadmap from CVP', async () => {
      const mockBP = {
        id: 'bp-1',
        title: 'BP with CVP',
        cvpId: 'cvp-1'
      };
      const mockCVP = {
        id: 'cvp-1',
        roadmap: {
          workstreams: [{ id: 'ws1', name: 'CVP WS', activities: [] }],
          milestones: []
        }
      };

      mockSend
        .mockResolvedValueOnce({ Item: mockBP })      // getBasicSourceData
        .mockResolvedValueOnce({ Item: null })        // getRoadmapData - matrix
        .mockResolvedValueOnce({ Item: mockCVP })     // getRoadmapData - CVP
        .mockResolvedValueOnce({ Item: null });       // getSwotAnalysis

      const result = await service.getSourceData(SourceType.BUSINESS_PLAN, 'bp-1');
      
      expect(result.roadmap).toBeDefined();
      expect(result.roadmap?.workstreams).toHaveLength(1);
      expect(result.id).toBe('bp-1');
    });

    it('should handle business plan without matrix or CVP', async () => {
      const mockBP = {
        id: 'bp-1',
        title: 'Standalone BP'
      };

      mockSend
        .mockResolvedValueOnce({ Item: mockBP })
        .mockResolvedValueOnce({ Item: null })
        .mockResolvedValueOnce({ Item: null })
        .mockResolvedValueOnce({ Item: null });

      const result = await service.getSourceData(SourceType.BUSINESS_PLAN, 'bp-1');
      
      expect(result.roadmap).toEqual({ workstreams: [], milestones: [] });
      expect(result.id).toBe('bp-1');
    });
  });

  describe('getSourceData - Enterprise Context', () => {
    it('should get enterprise context with all fields', async () => {
      const mockCVP = { id: 'cvp-1', title: 'Test' };
      const mockEnterprise = {
        userId: 'user-1',
        name: 'Enterprise Name',
        sector: 'Technology',
        size: 'Large',
        description: 'Enterprise description',
        strategy: 'Growth strategy',
        revenue: '100M',
        employeeCount: 500,
        website: 'https://example.com',
        headquarters: 'Paris, France',
        foundedYear: 2010,
        stockSymbol: 'EXPL'
      };

      mockSend
        .mockResolvedValueOnce({ Item: mockCVP })
        .mockResolvedValueOnce({ Item: mockCVP }) // getRoadmapData
        .mockResolvedValueOnce({ Item: mockEnterprise }); // getEnterpriseContext

      const result = await service.getSourceData(SourceType.CVP, 'cvp-1', 'user-1');
      
      expect(result.id).toBe('cvp-1');
      expect(result.enterpriseContext).toBeDefined();
      expect(result.enterpriseContext?.name).toBe('Enterprise Name');
      expect(result.enterpriseContext?.sector).toBe('Technology');
      expect(result.enterpriseContext?.size).toBe('Large');
      expect(result.enterpriseContext?.revenue).toBe('100M');
    });

    it('should handle enterprise context with minimal fields', async () => {
      const mockCVP = { id: 'cvp-1', title: 'Test' };
      const mockEnterprise = {
        userId: 'user-1',
        name: 'Minimal Enterprise'
      };

      mockSend
        .mockResolvedValueOnce({ Item: mockCVP })
        .mockResolvedValueOnce({ Item: mockCVP }) // getRoadmapData
        .mockResolvedValueOnce({ Item: mockEnterprise }); // getEnterpriseContext

      const result = await service.getSourceData(SourceType.CVP, 'cvp-1', 'user-1');
      
      expect(result.id).toBe('cvp-1');
      expect(result.enterpriseContext).toBeDefined();
      expect(result.enterpriseContext?.name).toBe('Minimal Enterprise');
    });

    it('should return null enterprise context when not found', async () => {
      const mockCVP = { id: 'cvp-1', title: 'Test' };

      mockSend
        .mockResolvedValueOnce({ Item: mockCVP })
        .mockResolvedValueOnce({ Item: mockCVP }) // getRoadmapData
        .mockResolvedValueOnce({ Item: null }); // getEnterpriseContext

      const result = await service.getSourceData(SourceType.CVP, 'cvp-1', 'user-1');
      
      expect(result.id).toBe('cvp-1');
      expect(result.enterpriseContext).toBeUndefined();
    });

    it('should handle enterprise context errors gracefully', async () => {
      const mockCVP = { id: 'cvp-1', title: 'Test' };

      mockSend
        .mockResolvedValueOnce({ Item: mockCVP })
        .mockResolvedValueOnce({ Item: mockCVP }) // getRoadmapData
        .mockRejectedValueOnce(new Error('Enterprise DB error')); // getEnterpriseContext

      const result = await service.getSourceData(SourceType.CVP, 'cvp-1', 'user-1');
      
      expect(result.id).toBe('cvp-1');
      expect(result.enterpriseContext).toBeUndefined();
    });
  });

  describe('isSourceDataComplete - All validation paths', () => {
    it('should validate solution matrix with empty cells', () => {
      const sourceData: any = {
        id: 'matrix-1',
        name: 'Test',
        data: {
          verticalHeaders: ['V1'],
          horizontalHeaders: ['H1'],
          cells: {}
        }
      };

      const result = service.isSourceDataComplete(sourceData);
      expect(result).toBe(false);

    });

    it('should validate solution matrix without data property', () => {
      const sourceData: any = {
        id: 'matrix-1',
        name: 'Test'
      };

      const result = service.isSourceDataComplete(sourceData);
      expect(result).toBe(false);

    });

    it('should validate CVP with all required fields', () => {
      const sourceData: any = {
        id: 'cvp-1',
        name: 'Test',
        data: {
          title: 'Title',
          problem: 'Problem',
          solution: 'Solution',
          benefits: 'Benefits'
        }
      };

      const result = service.isSourceDataComplete(sourceData);
      expect(result).toBe(true);

    });

    it('should validate business plan with title and description', () => {
      const sourceData: any = {
        id: 'bp-1',
        name: 'Test',
        data: {
          title: 'BP Title',
          description: 'BP Description',
          objectives: 'Objectives'
        }
      };

      const result = service.isSourceDataComplete(sourceData);
      expect(result).toBe(true);

    });

    it('should return false for undefined sourceData', () => {
      const result = service.isSourceDataComplete(undefined as any);
      expect(result).toBe(false);
    });

    it('should return false for null sourceData', () => {
      const result = service.isSourceDataComplete(null as any);
      expect(result).toBe(false);
    });
  });

  describe('isSwotAnalysisComplete - All branches', () => {
    it('should return false for null swotAnalysis', () => {
      const result = service.isSwotAnalysisComplete(null as any);
      expect(result).toBe(false);

    });

    it('should return false when strengths is undefined', () => {
      const swotAnalysis: any = {
        weaknesses: [{ text: 'W1' }],
        opportunities: [{ text: 'O1' }],
        threats: [{ text: 'T1' }]
      };
      const result = service.isSwotAnalysisComplete(swotAnalysis);
      expect(result).toBe(false);
    });

    it('should return false when weaknesses is undefined', () => {
      const swotAnalysis: any = {
        strengths: [{ text: 'S1' }],
        opportunities: [{ text: 'O1' }],
        threats: [{ text: 'T1' }]
      };
      const result = service.isSwotAnalysisComplete(swotAnalysis);
      expect(result).toBe(false);
    });

    it('should return false when opportunities is undefined', () => {
      const swotAnalysis: any = {
        strengths: [{ text: 'S1' }],
        weaknesses: [{ text: 'W1' }],
        threats: [{ text: 'T1' }]
      };
      const result = service.isSwotAnalysisComplete(swotAnalysis);
      expect(result).toBe(false);
    });

    it('should return false when threats is undefined', () => {
      const swotAnalysis: any = {
        strengths: [{ text: 'S1' }],
        weaknesses: [{ text: 'W1' }],
        opportunities: [{ text: 'O1' }]
      };
      const result = service.isSwotAnalysisComplete(swotAnalysis);
      expect(result).toBe(false);
    });

    it('should return true when all categories have items', () => {
      const swotAnalysis: any = {
        strengths: [{ text: 'S1' }, { text: 'S2' }],
        weaknesses: [{ text: 'W1' }],
        opportunities: [{ text: 'O1' }, { text: 'O2' }, { text: 'O3' }],
        threats: [{ text: 'T1' }]
      };
      const result = service.isSwotAnalysisComplete(swotAnalysis);
      expect(result).toBe(true);

    });
  });

  describe('isRoadmapComplete - All branches', () => {
    it('should return false for null roadmap', () => {
      const result = service.isRoadmapComplete(null as any);
      expect(result).toBe(false);

    });

    it('should return false when workstreams is undefined', () => {
      const roadmap: any = { milestones: [] };
      const result = service.isRoadmapComplete(roadmap);
      expect(result).toBe(false);

    });

    it('should return false when workstreams is null', () => {
      const roadmap: any = { workstreams: null, milestones: [] };
      const result = service.isRoadmapComplete(roadmap);
      expect(result).toBe(false);

    });

    it('should return true when workstreams has items', () => {
      const roadmap: any = {
        workstreams: [
          { id: 'ws1', name: 'WS1', activities: [] },
          { id: 'ws2', name: 'WS2', activities: [{ id: 'a1', name: 'A1' }] }
        ],
        milestones: []
      };
      const result = service.isRoadmapComplete(roadmap);
      expect(result).toBe(true);

    });
  });

  describe('Error handling - All error paths', () => {
    it('should handle DynamoDB errors for SOLUTION_MATRIX', async () => {
      mockSend.mockRejectedValueOnce(new Error('DynamoDB connection failed'));

      await expect(service.getSourceData(SourceType.SOLUTION_MATRIX, 'matrix-1'))
        .rejects.toThrow();
      

    });

    it('should handle DynamoDB errors for CVP', async () => {
      mockSend.mockRejectedValueOnce(new Error('DynamoDB timeout'));

      await expect(service.getSourceData(SourceType.CVP, 'cvp-1'))
        .rejects.toThrow();
      

    });

    it('should handle DynamoDB errors for BUSINESS_PLAN', async () => {
      mockSend.mockRejectedValueOnce(new Error('DynamoDB error'));

      await expect(service.getSourceData(SourceType.BUSINESS_PLAN, 'bp-1'))
        .rejects.toThrow();
      

    });

    it('should handle SWOT retrieval errors', async () => {
      const mockBP = { id: 'bp-1', title: 'Test' };

      mockSend
        .mockResolvedValueOnce({ Item: mockBP })
        .mockRejectedValueOnce(new Error('SWOT table error'))
        .mockResolvedValueOnce({ Item: null })
        .mockResolvedValueOnce({ Item: null });

      const result = await service.getSourceData(SourceType.BUSINESS_PLAN, 'bp-1');
      
      expect(result.swotAnalysis).toEqual({
        strengths: [],
        weaknesses: [],
        opportunities: [],
        threats: []
      });

    });

    it('should handle roadmap retrieval errors for matrix', async () => {
      const mockBP = {
        id: 'bp-1',
        title: 'Test',
        solutionMatrixId: 'matrix-1'
      };

      mockSend
        .mockResolvedValueOnce({ Item: mockBP })
        .mockResolvedValueOnce({ Item: null })
        .mockRejectedValueOnce(new Error('Matrix not accessible'));

      const result = await service.getSourceData(SourceType.BUSINESS_PLAN, 'bp-1');
      
      expect(result.roadmap).toEqual({ workstreams: [], milestones: [] });

    });

    it('should handle roadmap retrieval errors for CVP', async () => {
      const mockBP = {
        id: 'bp-1',
        title: 'Test',
        cvpId: 'cvp-1'
      };

      mockSend
        .mockResolvedValueOnce({ Item: mockBP })
        .mockResolvedValueOnce({ Item: null })
        .mockResolvedValueOnce({ Item: null })
        .mockRejectedValueOnce(new Error('CVP not accessible'));

      const result = await service.getSourceData(SourceType.BUSINESS_PLAN, 'bp-1');
      
      expect(result.roadmap).toEqual({ workstreams: [], milestones: [] });

    });
  });

  describe('SWOT item categorization - All categories', () => {
    it('should categorize mixed SWOT items', async () => {
      const mockBP = { id: 'bp-1', title: 'Test' };
      const mockSwot = {
        businessPlanId: 'bp-1',
        items: [
          { id: 's1', category: 'strengths', content: 'S1', actionPlan: 'AP1' },
          { id: 's2', category: 'strengths', content: 'S2', actionPlan: 'AP2' },
          { id: 'w1', category: 'weaknesses', content: 'W1', actionPlan: 'AP3' },
          { id: 'w2', category: 'weaknesses', content: 'W2', actionPlan: 'AP4' },
          { id: 'o1', category: 'opportunities', content: 'O1', actionPlan: 'AP5' },
          { id: 't1', category: 'threats', content: 'T1', actionPlan: 'AP6' },
          { id: 't2', category: 'threats', content: 'T2', actionPlan: 'AP7' }
        ]
      };

      mockSend
        .mockResolvedValueOnce({ Item: mockBP })          // getBasicSourceData
        .mockResolvedValueOnce({ Item: null })            // getRoadmapData - matrix
        .mockResolvedValueOnce({ Item: null })            // getRoadmapData - CVP
        .mockResolvedValueOnce({ Item: mockSwot });       // getSwotAnalysis

      const result = await service.getSourceData(SourceType.BUSINESS_PLAN, 'bp-1');
      
      expect(result.id).toBe('bp-1');
      expect(result.swotAnalysis).toBeDefined();
      expect(result.swotAnalysis?.strengths).toHaveLength(2);
      expect(result.swotAnalysis?.weaknesses).toHaveLength(2);
      expect(result.swotAnalysis?.opportunities).toHaveLength(1);
      expect(result.swotAnalysis?.threats).toHaveLength(2);
    });

    it('should handle SWOT items with unknown category', async () => {
      const mockBP = { id: 'bp-1', title: 'Test' };
      const mockSwot = {
        businessPlanId: 'bp-1',
        items: [
          { id: 's1', category: 'strengths', content: 'S1', actionPlan: 'AP1' },
          { id: 'unknown', category: 'unknown-category', content: 'Unknown', actionPlan: 'AP' }
        ]
      };

      mockSend
        .mockResolvedValueOnce({ Item: mockBP })          // getBasicSourceData
        .mockResolvedValueOnce({ Item: null })            // getRoadmapData - matrix
        .mockResolvedValueOnce({ Item: null })            // getRoadmapData - CVP
        .mockResolvedValueOnce({ Item: mockSwot });       // getSwotAnalysis

      const result = await service.getSourceData(SourceType.BUSINESS_PLAN, 'bp-1');
      
      expect(result.id).toBe('bp-1');
      expect(result.swotAnalysis).toBeDefined();
      expect(result.swotAnalysis?.strengths).toHaveLength(1);
      expect(result.swotAnalysis?.weaknesses).toHaveLength(0);
      expect(result.swotAnalysis?.opportunities).toHaveLength(0);
      expect(result.swotAnalysis?.threats).toHaveLength(0);
    });
  });

  describe('Validation - Input validation', () => {
    it('should throw error for null sourceType', async () => {
      await expect(service.getSourceData(null as any, 'test-id'))
        .rejects.toThrow();
      

    });

    it('should throw error for undefined sourceType', async () => {
      await expect(service.getSourceData(undefined as any, 'test-id'))
        .rejects.toThrow();
      

    });

    it('should throw error for null sourceId', async () => {
      await expect(service.getSourceData(SourceType.CVP, null as any))
        .rejects.toThrow();
      

    });

    it('should throw error for undefined sourceId', async () => {
      await expect(service.getSourceData(SourceType.CVP, undefined as any))
        .rejects.toThrow();
      

    });

    it('should throw error for non-string sourceId', async () => {
      await expect(service.getSourceData(SourceType.CVP, 123 as any))
        .rejects.toThrow();
      

    });
  });
});
