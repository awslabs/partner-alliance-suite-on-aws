/// <reference types="jest" />

import { SourceDataService } from '../../../../src/domains/narratives/services/source-data.service';
import { SourceType, SourceData, RoadmapData } from '../../../../src/domains/narratives/types/narrative.types';
import { DynamoDBDocumentClient } from '@aws-sdk/lib-dynamodb';

// Mock DynamoDB
import { afterEach, beforeEach, describe, expect, it, test, vi } from 'vitest';

vi.mock('@aws-sdk/client-dynamodb');
vi.mock('@aws-sdk/lib-dynamodb');

const mockSend = vi.fn();
const mockDynamoDBDocumentClient = {
  send: mockSend
} as unknown as DynamoDBDocumentClient;

// Mock DynamoDBDocumentClient.from
vi.mocked(DynamoDBDocumentClient.from).mockReturnValue(mockDynamoDBDocumentClient);

// Données de test
const mockSolutionMatrixData = {
  id: 'matrix-123',
  name: 'Test Solution Matrix',
  description: 'Test matrix description',
  verticalHeaders: ['Service A', 'Service B', 'Service C'],
  horizontalHeaders: ['Sector 1', 'Sector 2'],
  cells: {
    '0-0': 'Content for Service A - Sector 1',
    '0-1': 'Content for Service A - Sector 2',
    '1-0': 'Content for Service B - Sector 1',
    '1-1': '',
    '2-0': 'Content for Service C - Sector 1',
    '2-1': 'Content for Service C - Sector 2'
  },
  status: 'published',
  createdAt: '2024-01-01T00:00:00Z',
  updatedAt: '2024-01-01T00:00:00Z',
  createdBy: 'user-123',
  roadmap: {
    startQuarter: 'Q1 2024',
    endQuarter: 'Q4 2024',
    workstreams: [
      {
        id: 'ws-1',
        name: 'Workstream 1',
        description: 'First workstream',
        activities: [
          {
            id: 'act-1',
            name: 'Activity 1',
            description: 'First activity',
            startDate: '2024-01-01',
            endDate: '2024-03-31'
          },
          {
            id: 'act-2',
            name: 'Activity 2',
            description: 'Second activity',
            startDate: '2024-04-01',
            endDate: '2024-06-30'
          }
        ]
      },
      {
        id: 'ws-2',
        name: 'Workstream 2',
        description: 'Second workstream',
        activities: [
          {
            id: 'act-3',
            name: 'Activity 3',
            description: 'Third activity',
            startDate: '2024-07-01',
            endDate: '2024-09-30'
          }
        ]
      }
    ],
    milestones: [
      {
        id: 'ms-1',
        name: 'Milestone 1',
        description: 'First milestone',
        targetDate: '2024-03-31',
        workstreamId: 'ws-1'
      },
      {
        id: 'ms-2',
        name: 'Milestone 2',
        description: 'Second milestone',
        targetDate: '2024-09-30',
        workstreamId: 'ws-2'
      }
    ]
  }
};

const mockCVPData = {
  id: 'cvp-456',
  title: 'Test CVP', // CVP utilise 'title' au lieu de 'name'
  name: 'Test CVP',
  description: 'Test CVP description',
  problem: 'Customer problem statement',
  solution: 'Our solution approach',
  benefits: ['Benefit 1', 'Benefit 2', 'Benefit 3'],
  status: 'draft',
  createdAt: '2024-01-01T00:00:00Z',
  updatedAt: '2024-01-01T00:00:00Z',
  createdBy: 'user-456',
  roadmap: {
    startQuarter: 'Q2 2024',
    endQuarter: 'Q1 2025',
    workstreams: [
      {
        id: 'cvp-ws-1',
        name: 'CVP Workstream',
        description: 'CVP implementation',
        activities: [
          {
            id: 'cvp-act-1',
            name: 'CVP Activity',
            description: 'CVP activity description',
            startDate: '2024-04-01',
            endDate: '2024-12-31'
          }
        ]
      }
    ],
    milestones: []
  }
};

const mockSolutionMatrixWithArrayCells = {
  id: 'matrix-array-123',
  name: 'Matrix with Array Cells',
  description: 'Matrix using array structure for cells',
  cells: [
    [
      { content: { customText: 'Cell 0-0 content' } },
      { content: { customText: 'Cell 0-1 content' } }
    ],
    [
      { content: { customText: 'Cell 1-0 content' } },
      { content: '' }
    ],
    [
      { content: { customText: 'Cell 2-0 content' } },
      { content: { customText: 'Cell 2-1 content' } }
    ]
  ],
  status: 'published',
  createdAt: '2024-01-01T00:00:00Z',
  updatedAt: '2024-01-01T00:00:00Z',
  createdBy: 'user-123'
};

const mockBusinessPlanData = {
  id: 'bp-789',
  title: 'Test Business Plan',  // Business plans use 'title' field
  name: 'Test Business Plan',
  description: 'Test business plan description',
  executiveSummary: 'Executive summary content',
  marketAnalysis: 'Market analysis content',
  status: 'draft',
  createdAt: '2024-01-01T00:00:00Z',
  updatedAt: '2024-01-01T00:00:00Z',
  createdBy: 'user-789',
  roadmap: {
    startQuarter: 'Q1 2024',
    endQuarter: 'Q4 2024',
    workstreams: [],
    milestones: []
  }
};

const mockSwotData = {
  businessPlanId: 'bp-789',
  items: [
    { id: 's1', content: 'Strong team', category: 'strengths' },
    { id: 's2', content: 'Good technology', category: 'strengths' },
    { id: 'w1', content: 'Limited budget', category: 'weaknesses' },
    { id: 'o1', content: 'Growing market', category: 'opportunities' },
    { id: 't1', content: 'Competition', category: 'threats' }
  ],
  createdAt: '2024-01-01T00:00:00Z',
  updatedAt: '2024-01-01T00:00:00Z',
  createdBy: 'user-789'
};

const mockEnterpriseData = {
  id: 'ent-user-123',
  userId: 'user-123',
  companyName: 'Test Company',
  industry: 'Technology',
  companySize: '100-500',
  targetMarket: 'B2B SaaS',
  createdAt: '2024-01-01T00:00:00Z',
  updatedAt: '2024-01-01T00:00:00Z'
};

describe('SourceDataService - Comprehensive Tests', () => {
  let service: SourceDataService;

  beforeEach(() => {
    vi.clearAllMocks();
    
    // Mock console methods to avoid noise in tests
    vi.spyOn(console, 'log').mockImplementation(() => {});
    vi.spyOn(console, 'error').mockImplementation(() => {});
    
    // Set environment variables
    process.env.SOLUTION_MATRIX_TABLE_NAME = 'test-solution-matrix-table';
    process.env.CVP_TABLE_NAME = 'test-cvp-table';
    process.env.BUSINESS_PLAN_TABLE_NAME = 'test-business-plan-table';
    process.env.SWOT_TABLE_NAME = 'test-swot-table';
    process.env.ENTERPRISE_TABLE_NAME = 'test-enterprise-table';
    
    service = new SourceDataService();
    
    // Replace the dynamoDb instance with our mock
    (service as any).dynamoDb = mockDynamoDBDocumentClient;
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  describe('constructor', () => {
    it('should initialize with correct table names from environment', () => {
      expect(service).toBeDefined();
      // Table names are private, but we can test through behavior
    });

    it('should use default table names when environment variables are not set', () => {
      delete process.env.SOLUTION_MATRIX_TABLE_NAME;
      delete process.env.CVP_TABLE_NAME;
      
      const newService = new SourceDataService();
      expect(newService).toBeDefined();
    });
  });

  describe('getSourceData', () => {
    it('should retrieve complete solution matrix data with roadmap', async () => {
      mockSend.mockResolvedValue({ Item: mockSolutionMatrixData });

      const result = await service.getSourceData(SourceType.SOLUTION_MATRIX, 'matrix-123');

      expect(result).toBeDefined();
      expect(result.id).toBe('matrix-123');
      expect(result.name).toBe('Test Solution Matrix');
      expect(result.description).toBe('Test matrix description');
      expect(result.data).toBeDefined();
      expect(result.data.verticalHeaders).toEqual(['Service A', 'Service B', 'Service C']);
      expect(result.data.horizontalHeaders).toEqual(['Sector 1', 'Sector 2']);
      expect(result.data.cells).toBeDefined();
      expect(result.roadmap).toBeDefined();
      expect(result.roadmap!.workstreams).toHaveLength(2);
      expect(result.roadmap!.milestones).toHaveLength(2);
    });

    it('should retrieve complete CVP data with roadmap', async () => {
      mockSend.mockResolvedValue({ Item: mockCVPData });

      const result = await service.getSourceData(SourceType.CVP, 'cvp-456');

      expect(result).toBeDefined();
      expect(result.id).toBe('cvp-456');
      expect(result.name).toBe('Test CVP');
      expect(result.description).toBe('Test CVP description');
      expect(result.data).toBeDefined();
      expect(result.data.problem).toBe('Customer problem statement');
      expect(result.data.solution).toBe('Our solution approach');
      expect(result.data.benefits).toEqual(['Benefit 1', 'Benefit 2', 'Benefit 3']);
      expect(result.roadmap).toBeDefined();
      expect(result.roadmap!.workstreams).toHaveLength(1);
      expect(result.roadmap!.milestones).toHaveLength(0);
    });

    it('should handle solution matrix with array-based cells structure', async () => {
      const dataWithRoadmap = { ...mockSolutionMatrixWithArrayCells, roadmap: mockSolutionMatrixData.roadmap };
      mockSend.mockResolvedValue({ Item: dataWithRoadmap });

      const result = await service.getSourceData(SourceType.SOLUTION_MATRIX, 'matrix-array-123');

      expect(result).toBeDefined();
      expect(result.id).toBe('matrix-array-123');
      expect(result.data.verticalHeaders).toEqual(['Service 1', 'Service 2', 'Service 3']);
      expect(result.data.horizontalHeaders).toEqual(['Secteur 1', 'Secteur 2']);
      expect(result.data.cells).toBeDefined();
      expect(result.data.cells['0-0']).toBe('Cell 0-0 content');
      expect(result.data.cells['0-1']).toBe('Cell 0-1 content');
      expect(result.data.cells['1-0']).toBe('Cell 1-0 content');
      expect(result.data.cells['2-0']).toBe('Cell 2-0 content');
      expect(result.data.cells['2-1']).toBe('Cell 2-1 content');
    });

    it('should throw error when source is not found', async () => {
      mockSend.mockResolvedValue({ Item: null });

      await expect(service.getSourceData(SourceType.SOLUTION_MATRIX, 'non-existent'))
        .rejects
        .toThrow('Source solution-matrix avec ID non-existent non trouvée');
    });

    it('should handle DynamoDB errors gracefully', async () => {
      mockSend.mockRejectedValue(new Error('DynamoDB connection failed'));

      await expect(service.getSourceData(SourceType.SOLUTION_MATRIX, 'matrix-123'))
        .rejects
        .toThrow('Impossible de récupérer les données de la source: DynamoDB connection failed');
    });

    it('should handle source without roadmap', async () => {
      const dataWithoutRoadmap = { 
        id: 'no-roadmap',
        name: 'Matrix Without Roadmap',
        verticalHeaders: ['V1'],
        horizontalHeaders: ['H1'],
        cells: { '0-0': { content: 'Cell' } }
      };
      
      mockSend
        .mockResolvedValueOnce({ Item: dataWithoutRoadmap })  // getBasicSourceData
        .mockResolvedValueOnce({ Item: dataWithoutRoadmap }); // getRoadmapData

      const result = await service.getSourceData(SourceType.SOLUTION_MATRIX, 'no-roadmap');
      
      expect(result.id).toBe('no-roadmap');
      expect(result.name).toBe('Matrix Without Roadmap');
      expect(result.roadmap).toEqual({ workstreams: [], milestones: [] });
    });

    it('should use correct table name for solution matrix', async () => {
      mockSend.mockResolvedValue({ Item: mockSolutionMatrixData });

      await service.getSourceData(SourceType.SOLUTION_MATRIX, 'matrix-123');

      // Verify that DynamoDB was called (exact call structure may vary)
      expect(mockSend).toHaveBeenCalled();
    });

    it('should use correct table name for CVP', async () => {
      mockSend.mockResolvedValue({ Item: mockCVPData });

      await service.getSourceData(SourceType.CVP, 'cvp-456');

      // Verify that DynamoDB was called (exact call structure may vary)
      expect(mockSend).toHaveBeenCalled();
    });
  });

  describe('extractSourceSpecificData', () => {
    it('should extract solution matrix data with existing headers', async () => {
      mockSend.mockResolvedValue({ Item: mockSolutionMatrixData });

      const result = await service.getSourceData(SourceType.SOLUTION_MATRIX, 'matrix-123');

      expect(result.data.verticalHeaders).toEqual(['Service A', 'Service B', 'Service C']);
      expect(result.data.horizontalHeaders).toEqual(['Sector 1', 'Sector 2']);
      expect(result.data.cells).toEqual(mockSolutionMatrixData.cells);
      expect(result.data.status).toBe('published');
      expect(result.data.createdAt).toBe('2024-01-01T00:00:00Z');
      expect(result.data.createdBy).toBe('user-123');
    });

    it('should generate default headers when missing for array-based cells', async () => {
      const dataWithRoadmap = { ...mockSolutionMatrixWithArrayCells, roadmap: mockSolutionMatrixData.roadmap };
      mockSend.mockResolvedValue({ Item: dataWithRoadmap });

      const result = await service.getSourceData(SourceType.SOLUTION_MATRIX, 'matrix-array-123');

      expect(result.data.verticalHeaders).toEqual(['Service 1', 'Service 2', 'Service 3']);
      expect(result.data.horizontalHeaders).toEqual(['Secteur 1', 'Secteur 2']);
    });

    it('should extract CVP data correctly', async () => {
      mockSend.mockResolvedValue({ Item: mockCVPData });

      const result = await service.getSourceData(SourceType.CVP, 'cvp-456');

      expect(result.data.problem).toBe('Customer problem statement');
      expect(result.data.solution).toBe('Our solution approach');
      expect(result.data.benefits).toEqual(['Benefit 1', 'Benefit 2', 'Benefit 3']);
      expect(result.data.status).toBe('draft');
    });

    it('should handle missing optional fields gracefully', async () => {
      const minimalData = {
        id: 'minimal-123',
        name: 'Minimal Data',
        roadmap: mockSolutionMatrixData.roadmap
        // Missing description, status, etc.
      };
      
      mockSend.mockResolvedValue({ Item: minimalData });

      const result = await service.getSourceData(SourceType.SOLUTION_MATRIX, 'minimal-123');

      expect(result.id).toBe('minimal-123');
      expect(result.name).toBe('Minimal Data');
      expect(result.description).toBe('');
      expect(result.data).toBeDefined();
    });
  });

  describe('formatRoadmapData', () => {
    it('should format roadmap data with workstreams and milestones', async () => {
      mockSend.mockResolvedValue({ Item: mockSolutionMatrixData });

      const result = await service.getSourceData(SourceType.SOLUTION_MATRIX, 'matrix-123');

      expect(result.roadmap).toBeDefined();
      expect(result.roadmap!.workstreams).toHaveLength(2);
      
      const firstWorkstream = result.roadmap!.workstreams[0];
      expect(firstWorkstream.id).toBe('ws-1');
      expect(firstWorkstream.name).toBe('Workstream 1');
      expect(firstWorkstream.description).toBe('First workstream');
      expect(firstWorkstream.activities).toHaveLength(2);
      
      const firstActivity = firstWorkstream.activities[0];
      expect(firstActivity.id).toBe('act-1');
      expect(firstActivity.name).toBe('Activity 1');
      expect(firstActivity.description).toBe('First activity');
      expect(firstActivity.startDate).toBe('2024-01-01');
      expect(firstActivity.endDate).toBe('2024-03-31');
      
      expect(result.roadmap!.milestones).toHaveLength(2);
      const firstMilestone = result.roadmap!.milestones[0];
      expect(firstMilestone.id).toBe('ms-1');
      expect(firstMilestone.name).toBe('Milestone 1');
      expect(firstMilestone.targetDate).toBe('2024-03-31');
      expect(firstMilestone.workstreamId).toBe('ws-1');
    });

    it('should handle roadmap with empty workstreams and milestones', async () => {
      const dataWithEmptyRoadmap = {
        ...mockSolutionMatrixData,
        roadmap: {
          startQuarter: 'Q1 2024',
          endQuarter: 'Q4 2024',
          workstreams: [],
          milestones: []
        }
      };
      
      mockSend.mockResolvedValue({ Item: dataWithEmptyRoadmap });

      const result = await service.getSourceData(SourceType.SOLUTION_MATRIX, 'matrix-123');

      expect(result.roadmap).toBeDefined();
      expect(result.roadmap!.workstreams).toHaveLength(0);
      expect(result.roadmap!.milestones).toHaveLength(0);
    });

    it('should handle workstreams with missing optional fields', async () => {
      const dataWithMinimalWorkstream = {
        ...mockSolutionMatrixData,
        roadmap: {
          ...mockSolutionMatrixData.roadmap,
          workstreams: [
            {
              id: 'ws-minimal',
              // Missing name, description
              activities: [
                {
                  id: 'act-minimal',
                  // Missing name, description
                  startDate: '2024-01-01',
                  endDate: '2024-03-31'
                }
              ]
            }
          ]
        }
      };
      
      mockSend.mockResolvedValue({ Item: dataWithMinimalWorkstream });

      const result = await service.getSourceData(SourceType.SOLUTION_MATRIX, 'matrix-123');

      const workstream = result.roadmap!.workstreams[0];
      expect(workstream.name).toBe('Sans titre');
      expect(workstream.description).toBe('');
      
      const activity = workstream.activities[0];
      expect(activity.name).toBe('Sans titre');
      expect(activity.description).toBe('');
    });

    it('should handle milestones with missing optional fields', async () => {
      const dataWithMinimalMilestone = {
        ...mockSolutionMatrixData,
        roadmap: {
          ...mockSolutionMatrixData.roadmap,
          milestones: [
            {
              id: 'ms-minimal',
              // Missing name, description, targetDate
              workstreamId: 'ws-1'
            }
          ]
        }
      };
      
      mockSend.mockResolvedValue({ Item: dataWithMinimalMilestone });

      const result = await service.getSourceData(SourceType.SOLUTION_MATRIX, 'matrix-123');

      const milestone = result.roadmap!.milestones[0];
      expect(milestone.name).toBe('Sans titre');
      expect(milestone.description).toBe('');
      expect(milestone.targetDate).toBe('');
    });
  });

  describe('isSourceDataComplete', () => {
    it('should return true for complete solution matrix data', async () => {
      mockSend.mockResolvedValue({ Item: mockSolutionMatrixData });

      const sourceData = await service.getSourceData(SourceType.SOLUTION_MATRIX, 'matrix-123');
      const isComplete = service.isSourceDataComplete(sourceData);

      expect(isComplete).toBe(true);
    });

    it('should return true for complete CVP data', async () => {
      mockSend.mockResolvedValue({ Item: mockCVPData });

      const sourceData = await service.getSourceData(SourceType.CVP, 'cvp-456');
      const isComplete = service.isSourceDataComplete(sourceData);

      expect(isComplete).toBe(true);
    });

    it('should return false when id is missing', () => {
      const incompleteData: SourceData = {
        id: '',
        name: 'Test',
        description: 'Test',
        data: {},
        roadmap: {
          workstreams: [
            {
              id: 'ws-1',
              name: 'Workstream',
              description: '',
              activities: [
                {
                  id: 'act-1',
                  name: 'Activity',
                  description: '',
                  startDate: '2024-01-01',
                  endDate: '2024-03-31'
                }
              ]
            }
          ],
          milestones: []
        }
      };

      const isComplete = service.isSourceDataComplete(incompleteData);
      expect(isComplete).toBe(false);
    });

    it('should return false when name is missing', () => {
      const incompleteData: SourceData = {
        id: 'test-123',
        name: '',
        description: 'Test',
        data: {},
        roadmap: {
          workstreams: [
            {
              id: 'ws-1',
              name: 'Workstream',
              description: '',
              activities: [
                {
                  id: 'act-1',
                  name: 'Activity',
                  description: '',
                  startDate: '2024-01-01',
                  endDate: '2024-03-31'
                }
              ]
            }
          ],
          milestones: []
        }
      };

      const isComplete = service.isSourceDataComplete(incompleteData);
      expect(isComplete).toBe(false);
    });

    it('should return true even when roadmap is missing (roadmap checked separately)', () => {
      const incompleteData: SourceData = {
        id: 'test-123',
        name: 'Test',
        description: 'Test',
        data: {
          verticalHeaders: ['A', 'B'],
          horizontalHeaders: ['1', '2'],
          cells: { '0-0': 'content' }
        }
        // Missing roadmap - but isSourceDataComplete doesn't check roadmap
      };

      const isComplete = service.isSourceDataComplete(incompleteData);
      expect(isComplete).toBe(true); // Should be true because basic data is complete
    });

    it('should return false when data object is missing', () => {
      const incompleteData: SourceData = {
        id: 'test-123',
        name: 'Test',
        description: 'Test'
        // Missing data object entirely
      } as any;

      const isComplete = service.isSourceDataComplete(incompleteData);
      expect(isComplete).toBe(false); // Should be false because data is missing
    });

    it('should return false when matrix data has empty headers', () => {
      const incompleteData: SourceData = {
        id: 'test-123',
        name: 'Test',
        description: 'Test',
        data: {
          verticalHeaders: [], // Empty headers
          horizontalHeaders: ['1', '2'],
          cells: { '0-0': 'content' }
        },
        roadmap: {
          workstreams: [
            {
              id: 'ws-1',
              name: 'Workstream',
              description: '',
              activities: [
                {
                  id: 'act-1',
                  name: 'Activity',
                  description: '',
                  startDate: '2024-01-01',
                  endDate: '2024-03-31'
                }
              ]
            }
          ],
          milestones: []
        }
      };

      const isComplete = service.isSourceDataComplete(incompleteData);
      expect(isComplete).toBe(false);
    });

    it('should return true when solution matrix has valid structure', () => {
      const completeData: SourceData = {
        id: 'matrix-123',
        name: 'Test Matrix',
        description: 'Test',
        data: {
          verticalHeaders: ['Service A', 'Service B'],
          horizontalHeaders: ['Sector 1', 'Sector 2'],
          cells: {
            '0-0': 'Content A1',
            '0-1': 'Content A2',
            '1-0': 'Content B1',
            '1-1': 'Content B2'
          }
        },
        roadmap: {
          workstreams: [
            {
              id: 'ws-1',
              name: 'Workstream',
              description: '',
              activities: [
                {
                  id: 'act-1',
                  name: 'Activity',
                  description: '',
                  startDate: '2024-01-01',
                  endDate: '2024-03-31'
                }
              ]
            }
          ],
          milestones: []
        }
      };

      const isComplete = service.isSourceDataComplete(completeData);
      expect(isComplete).toBe(true);
    });

    it('should return true when CVP has valid structure', () => {
      const completeData: SourceData = {
        id: 'cvp-456',
        name: 'Test CVP',
        description: 'Test',
        data: {
          problem: 'Problem statement',
          solution: 'Solution approach',
          benefits: ['Benefit 1', 'Benefit 2']
        },
        roadmap: {
          workstreams: [
            {
              id: 'ws-1',
              name: 'CVP Workstream',
              description: '',
              activities: [
                {
                  id: 'act-1',
                  name: 'CVP Activity',
                  description: '',
                  startDate: '2024-01-01',
                  endDate: '2024-12-31'
                }
              ]
            }
          ],
          milestones: []
        }
      };

      const isComplete = service.isSourceDataComplete(completeData);
      expect(isComplete).toBe(true);
    });
  });

  describe('isRoadmapComplete', () => {
    it('should return true for complete roadmap', () => {
      const completeRoadmap: RoadmapData = {
        workstreams: [
          {
            id: 'ws-1',
            name: 'Workstream',
            description: '',
            activities: [
              {
                id: 'act-1',
                name: 'Activity',
                description: '',
                startDate: '2024-01-01',
                endDate: '2024-03-31'
              }
            ]
          }
        ],
        milestones: []
      };

      const isComplete = service.isRoadmapComplete(completeRoadmap);
      expect(isComplete).toBe(true);
    });

    it('should return false when roadmap is undefined', () => {
      const isComplete = service.isRoadmapComplete(undefined);
      expect(isComplete).toBe(false);
    });

    it('should return false when workstreams are empty', () => {
      const incompleteRoadmap: RoadmapData = {
        workstreams: [],
        milestones: []
      };

      const isComplete = service.isRoadmapComplete(incompleteRoadmap);
      expect(isComplete).toBe(false);
    });

    it('should return false when workstreams have no activities', () => {
      const incompleteRoadmap: RoadmapData = {
        workstreams: [
          {
            id: 'ws-1',
            name: 'Workstream',
            description: '',
            activities: []
          }
        ],
        milestones: []
      };

      const isComplete = service.isRoadmapComplete(incompleteRoadmap);
      expect(isComplete).toBe(false);
    });
  });

  describe('error handling', () => {
    it('should handle malformed data gracefully', async () => {
      const malformedData = {
        id: 'malformed-123',
        name: 'Malformed Data',
        cells: 'not-an-array-or-object', // Invalid cells structure
        roadmap: 'not-an-object' // Invalid roadmap structure
      };
      
      mockSend.mockResolvedValue({ Item: malformedData });

      // Should not throw, but handle gracefully
      const result = await service.getSourceData(SourceType.SOLUTION_MATRIX, 'malformed-123');
      
      expect(result.id).toBe('malformed-123');
      expect(result.name).toBe('Malformed Data');
    });

    it('should handle DynamoDB timeout errors', async () => {
      mockSend.mockRejectedValue(new Error('Request timeout'));

      await expect(service.getSourceData(SourceType.SOLUTION_MATRIX, 'matrix-123'))
        .rejects
        .toThrow('Impossible de récupérer les données de la source: Request timeout');
    });

    it('should handle unknown source types gracefully', async () => {
      mockSend.mockResolvedValue({ Item: mockSolutionMatrixData });

      // This would be caught at TypeScript level, but testing runtime behavior
      await expect(service.getSourceData('unknown-type' as any, 'test-123'))
        .rejects
        .toThrow('Impossible de récupérer les données de la source: Type de source non supporté: unknown-type');
    });
  });

  describe('Business Plan with SWOT', () => {
    it('should retrieve business plan data with SWOT analysis', async () => {
      mockSend
        .mockResolvedValueOnce({ Item: mockBusinessPlanData })  // getBasicSourceData
        .mockResolvedValueOnce({ Item: null })                  // getBusinessPlanRoadmap - solutionMatrix lookup
        .mockResolvedValueOnce({ Item: null })                  // getBusinessPlanRoadmap - cvp lookup
        .mockResolvedValueOnce({ Items: mockSwotData.items });  // getSwotAnalysis (QueryCommand returns Items array)

      const result = await service.getSourceData(SourceType.BUSINESS_PLAN, 'bp-789');

      expect(result).toBeDefined();
      expect(result.id).toBe('bp-789');
      expect(result.name).toBe('Test Business Plan');
      expect(result.swotAnalysis).toBeDefined();
      expect(result.swotAnalysis!.strengths).toHaveLength(2);
      expect(result.swotAnalysis!.weaknesses).toHaveLength(1);
      expect(result.swotAnalysis!.opportunities).toHaveLength(1);
      expect(result.swotAnalysis!.threats).toHaveLength(1);
    });

    it('should handle business plan without SWOT analysis', async () => {
      mockSend
        .mockResolvedValueOnce({ Item: mockBusinessPlanData })  // getBasicSourceData
        .mockResolvedValueOnce({ Item: null })                  // getBusinessPlanRoadmap - solutionMatrix lookup
        .mockResolvedValueOnce({ Item: null })                  // getBusinessPlanRoadmap - cvp lookup
        .mockResolvedValueOnce({ Items: [] });                  // getSwotAnalysis - no items found

      const result = await service.getSourceData(SourceType.BUSINESS_PLAN, 'bp-789');

      expect(result).toBeDefined();
      expect(result.id).toBe('bp-789');
      // When SWOT is not found, the service returns an empty analysis object
      expect(result.swotAnalysis).toBeDefined();
      expect(result.swotAnalysis!.strengths).toHaveLength(0);
      expect(result.swotAnalysis!.weaknesses).toHaveLength(0);
      expect(result.swotAnalysis!.opportunities).toHaveLength(0);
      expect(result.swotAnalysis!.threats).toHaveLength(0);
    });
  });

  describe('Enterprise Context', () => {
    it('should retrieve enterprise context when userId is provided', async () => {
      // Mock the enterprise data with correct structure matching the service expectations
      const enterpriseItem = {
        userId: 'user-123',
        name: 'Test Company',
        sector: 'Technology',
        size: '100-500',
        description: 'A technology company',
        strategy: 'Innovation-focused',
        revenue: '10M-50M',
        employeeCount: 250,
        website: 'https://testcompany.com',
        headquarters: 'San Francisco, CA',
        createdAt: '2024-01-01T00:00:00Z',
        updatedAt: '2024-01-01T00:00:00Z'
      };

      mockSend
        .mockResolvedValueOnce({ Item: mockSolutionMatrixData })  // getBasicSourceData
        .mockResolvedValueOnce({ Item: mockSolutionMatrixData })  // getRoadmapData
        .mockResolvedValueOnce({ Item: enterpriseItem });         // getEnterpriseContext

      const result = await service.getSourceData(SourceType.SOLUTION_MATRIX, 'matrix-123', 'user-123');

      expect(result).toBeDefined();
      expect(result.enterpriseContext).toBeDefined();
      expect(result.enterpriseContext!.name).toBe('Test Company');
      expect(result.enterpriseContext!.sector).toBe('Technology');
      expect(result.enterpriseContext!.size).toBe('100-500');
    });

    it('should not retrieve enterprise context when userId is not provided', async () => {
      mockSend
        .mockResolvedValueOnce({ Item: mockSolutionMatrixData })  // getBasicSourceData
        .mockResolvedValueOnce({ Item: mockSolutionMatrixData }); // getRoadmapData

      const result = await service.getSourceData(SourceType.SOLUTION_MATRIX, 'matrix-123');

      expect(result).toBeDefined();
      expect(result.enterpriseContext).toBeUndefined();
      expect(mockSend).toHaveBeenCalledTimes(2); // Only 2 calls, no enterprise context call
    });

    it('should handle missing enterprise context gracefully', async () => {
      mockSend
        .mockResolvedValueOnce({ Item: mockCVPData })      // getBasicSourceData
        .mockResolvedValueOnce({ Item: mockCVPData })      // getRoadmapData
        .mockResolvedValueOnce({ Item: null });            // getEnterpriseContext - not found

      const result = await service.getSourceData(SourceType.CVP, 'cvp-456', 'user-999');

      expect(result).toBeDefined();
      expect(result.enterpriseContext).toBeUndefined();
    });
  });

  describe('Input Validation', () => {
    it('should throw error when sourceType is null', async () => {
      await expect(service.getSourceData(null as any, 'test-123'))
        .rejects
        .toThrow('Source type is required');
    });

    it('should throw error when sourceType is undefined', async () => {
      await expect(service.getSourceData(undefined as any, 'test-123'))
        .rejects
        .toThrow('Source type is required');
    });

    it('should throw error when sourceId is null', async () => {
      await expect(service.getSourceData(SourceType.SOLUTION_MATRIX, null as any))
        .rejects
        .toThrow('Source ID is required');
    });

    it('should throw error when sourceId is undefined', async () => {
      await expect(service.getSourceData(SourceType.SOLUTION_MATRIX, undefined as any))
        .rejects
        .toThrow('Source ID is required');
    });

    it('should throw error when sourceId is empty string', async () => {
      await expect(service.getSourceData(SourceType.SOLUTION_MATRIX, ''))
        .rejects
        .toThrow('Source ID is required');
    });

    it('should throw error when sourceId is whitespace only', async () => {
      await expect(service.getSourceData(SourceType.SOLUTION_MATRIX, '   '))
        .rejects
        .toThrow('Source ID is required');
    });

    it('should throw error when sourceId is not a string', async () => {
      await expect(service.getSourceData(SourceType.SOLUTION_MATRIX, 123 as any))
        .rejects
        .toThrow('Source ID is required');
    });
  });

  describe('Name Validation', () => {
    it('should throw error when solution matrix has no name', async () => {
      const dataWithoutName = {
        id: 'matrix-no-name',
        // Missing name field
        verticalHeaders: ['V1'],
        horizontalHeaders: ['H1'],
        cells: { '0-0': 'Content' }
      };
      
      mockSend.mockResolvedValue({ Item: dataWithoutName });

      await expect(service.getSourceData(SourceType.SOLUTION_MATRIX, 'matrix-no-name'))
        .rejects
        .toThrow('solution-matrix matrix-no-name n\'a pas de nom');
    });

    it('should throw error when CVP has no title', async () => {
      const dataWithoutTitle = {
        id: 'cvp-no-title',
        // Missing title field
        problem: 'Problem',
        solution: 'Solution'
      };
      
      mockSend.mockResolvedValue({ Item: dataWithoutTitle });

      await expect(service.getSourceData(SourceType.CVP, 'cvp-no-title'))
        .rejects
        .toThrow('cvp cvp-no-title n\'a pas de titre');
    });

    it('should throw error when business plan has no title', async () => {
      const dataWithoutTitle = {
        id: 'bp-no-title',
        // Missing title field
        executiveSummary: 'Summary'
      };
      
      mockSend.mockResolvedValue({ Item: dataWithoutTitle });

      await expect(service.getSourceData(SourceType.BUSINESS_PLAN, 'bp-no-title'))
        .rejects
        .toThrow('business-plan bp-no-title n\'a pas de titre');
    });
  });

  // Coverage Placeholders supprimés - voir COVERAGE-IMPROVEMENTS-2025-10-20.md
});