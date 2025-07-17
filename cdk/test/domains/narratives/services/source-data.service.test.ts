import { SourceDataService } from '../../../../src/domains/narratives/services/source-data.service';
import { SourceType, SourceData, RoadmapData } from '../../../../src/domains/narratives/types/narrative.types';
import { DynamoDB } from 'aws-sdk';

// Mock de AWS SDK
jest.mock('aws-sdk', () => {
  const mockDocumentClient = {
    get: jest.fn().mockReturnThis(),
    promise: jest.fn()
  };
  
  return {
    DynamoDB: {
      DocumentClient: jest.fn(() => mockDocumentClient)
    }
  };
});

describe('SourceDataService', () => {
  let service: SourceDataService;
  let mockDynamoDb: any;

  beforeEach(() => {
    // Réinitialiser les mocks
    jest.clearAllMocks();
    
    // Configurer les variables d'environnement
    process.env.SOLUTION_MATRIX_TABLE_NAME = 'SolutionMatrix';
    process.env.CVP_TABLE_NAME = 'CVP';
    
    // Créer une nouvelle instance du service
    service = new SourceDataService();
    
    // Récupérer l'instance mockée de DynamoDB
    mockDynamoDb = new DynamoDB.DocumentClient();
  });

  describe('getSourceData', () => {
    it('should retrieve and combine solution matrix data with roadmap', async () => {
      // Configurer les mocks pour retourner des données de matrice
      const mockMatrixData = {
        Item: {
          id: 'matrix-123',
          name: 'Test Matrix',
          description: 'Test Description',
          verticalHeaders: ['Header 1', 'Header 2'],
          horizontalHeaders: ['Column 1', 'Column 2'],
          cells: { '0-0': 'Cell content' },
          status: 'active',
          createdAt: '2023-01-01',
          updatedAt: '2023-01-02',
          createdBy: 'user-123',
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
                    description: 'Activity Description',
                    startDate: '2023-02-01',
                    endDate: '2023-03-01'
                  }
                ]
              }
            ],
            milestones: [
              {
                id: 'ms-1',
                name: 'Milestone 1',
                description: 'Milestone Description',
                targetDate: '2023-03-15',
                workstreamId: 'ws-1'
              }
            ]
          }
        }
      };

      mockDynamoDb.promise.mockResolvedValueOnce(mockMatrixData);

      // Appeler la méthode
      const result = await service.getSourceData(SourceType.SOLUTION_MATRIX, 'matrix-123');

      // Vérifier que DynamoDB a été appelé correctement
      expect(mockDynamoDb.get).toHaveBeenCalledWith({
        TableName: 'SolutionMatrix',
        Key: { id: 'matrix-123' }
      });

      // Vérifier le résultat
      expect(result).toEqual({
        id: 'matrix-123',
        name: 'Test Matrix',
        description: 'Test Description',
        data: {
          verticalHeaders: ['Header 1', 'Header 2'],
          horizontalHeaders: ['Column 1', 'Column 2'],
          cells: { '0-0': 'Cell content' },
          status: 'active',
          createdAt: '2023-01-01',
          updatedAt: '2023-01-02',
          createdBy: 'user-123',
        },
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
                  description: 'Activity Description',
                  startDate: '2023-02-01',
                  endDate: '2023-03-01'
                }
              ]
            }
          ],
          milestones: [
            {
              id: 'ms-1',
              name: 'Milestone 1',
              description: 'Milestone Description',
              targetDate: '2023-03-15',
              workstreamId: 'ws-1'
            }
          ]
        }
      });
    });

    it('should retrieve and combine CVP data with roadmap', async () => {
      // Configurer les mocks pour retourner des données de CVP
      const mockCvpData = {
        Item: {
          id: 'cvp-123',
          name: 'Test CVP',
          description: 'Test Description',
          problem: 'Customer problem',
          solution: 'Our solution',
          benefits: 'Key benefits',
          status: 'active',
          createdAt: '2023-01-01',
          updatedAt: '2023-01-02',
          createdBy: 'user-123',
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
                    description: 'Activity Description',
                    startDate: '2023-02-01',
                    endDate: '2023-03-01'
                  }
                ]
              }
            ],
            milestones: [
              {
                id: 'ms-1',
                name: 'Milestone 1',
                description: 'Milestone Description',
                targetDate: '2023-03-15',
                workstreamId: 'ws-1'
              }
            ]
          }
        }
      };

      mockDynamoDb.promise.mockResolvedValueOnce(mockCvpData);

      // Appeler la méthode
      const result = await service.getSourceData(SourceType.CVP, 'cvp-123');

      // Vérifier que DynamoDB a été appelé correctement
      expect(mockDynamoDb.get).toHaveBeenCalledWith({
        TableName: 'CVP',
        Key: { id: 'cvp-123' }
      });

      // Vérifier le résultat
      expect(result).toEqual({
        id: 'cvp-123',
        name: 'Test CVP',
        description: 'Test Description',
        data: {
          problem: 'Customer problem',
          solution: 'Our solution',
          benefits: 'Key benefits',
          status: 'active',
          createdAt: '2023-01-01',
          updatedAt: '2023-01-02',
          createdBy: 'user-123',
        },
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
                  description: 'Activity Description',
                  startDate: '2023-02-01',
                  endDate: '2023-03-01'
                }
              ]
            }
          ],
          milestones: [
            {
              id: 'ms-1',
              name: 'Milestone 1',
              description: 'Milestone Description',
              targetDate: '2023-03-15',
              workstreamId: 'ws-1'
            }
          ]
        }
      });
    });

    it('should throw an error when source is not found', async () => {
      // Configurer le mock pour retourner un résultat vide
      mockDynamoDb.promise.mockResolvedValueOnce({ Item: null });

      // Vérifier que la méthode lance une erreur
      await expect(service.getSourceData(SourceType.SOLUTION_MATRIX, 'non-existent'))
        .rejects
        .toThrow('Source solution-matrix avec ID non-existent non trouvée');
    });

    it('should handle DynamoDB errors', async () => {
      // Configurer le mock pour lancer une erreur
      mockDynamoDb.promise.mockRejectedValueOnce(new Error('DynamoDB error'));

      // Vérifier que la méthode lance une erreur
      await expect(service.getSourceData(SourceType.SOLUTION_MATRIX, 'matrix-123'))
        .rejects
        .toThrow('Impossible de récupérer les données de la source');
    });
  });

  describe('isSourceDataComplete', () => {
    it('should return true for complete solution matrix data', () => {
      const completeMatrixData: SourceData = {
        id: 'matrix-123',
        name: 'Test Matrix',
        description: 'Test Description',
        data: {
          verticalHeaders: ['Header 1', 'Header 2'],
          horizontalHeaders: ['Column 1', 'Column 2'],
          cells: { '0-0': 'Cell content' },
          status: 'active',
          createdAt: '2023-01-01',
          updatedAt: '2023-01-02',
          createdBy: 'user-123',
        }
      };

      expect(service.isSourceDataComplete(completeMatrixData)).toBe(true);
    });

    it('should return false for incomplete solution matrix data', () => {
      const incompleteMatrixData: SourceData = {
        id: 'matrix-123',
        name: 'Test Matrix',
        description: 'Test Description',
        data: {
          verticalHeaders: [],
          horizontalHeaders: ['Column 1', 'Column 2'],
          cells: { '0-0': 'Cell content' },
          status: 'active',
          createdAt: '2023-01-01',
          updatedAt: '2023-01-02',
          createdBy: 'user-123',
        }
      };

      expect(service.isSourceDataComplete(incompleteMatrixData)).toBe(false);
    });

    it('should return true for complete CVP data', () => {
      const completeCvpData: SourceData = {
        id: 'cvp-123',
        name: 'Test CVP',
        description: 'Test Description',
        data: {
          problem: 'Customer problem',
          solution: 'Our solution',
          benefits: 'Key benefits',
          status: 'active',
          createdAt: '2023-01-01',
          updatedAt: '2023-01-02',
          createdBy: 'user-123',
        }
      };

      expect(service.isSourceDataComplete(completeCvpData)).toBe(true);
    });

    it('should return false for incomplete CVP data', () => {
      const incompleteCvpData: SourceData = {
        id: 'cvp-123',
        name: 'Test CVP',
        description: 'Test Description',
        data: {
          problem: 'Customer problem',
          solution: '',
          benefits: 'Key benefits',
          status: 'active',
          createdAt: '2023-01-01',
          updatedAt: '2023-01-02',
          createdBy: 'user-123',
        }
      };

      expect(service.isSourceDataComplete(incompleteCvpData)).toBe(false);
    });
  });

  describe('isRoadmapComplete', () => {
    it('should return true for complete roadmap data', () => {
      const completeRoadmap: RoadmapData = {
        workstreams: [
          {
            id: 'ws-1',
            name: 'Workstream 1',
            description: 'Description 1',
            activities: [
              {
                id: 'act-1',
                name: 'Activity 1',
                description: 'Activity Description',
                startDate: '2023-02-01',
                endDate: '2023-03-01'
              }
            ]
          }
        ],
        milestones: [
          {
            id: 'ms-1',
            name: 'Milestone 1',
            description: 'Milestone Description',
            targetDate: '2023-03-15',
            workstreamId: 'ws-1'
          }
        ]
      };

      expect(service.isRoadmapComplete(completeRoadmap)).toBe(true);
    });

    it('should return false for roadmap without workstreams', () => {
      const incompleteRoadmap: RoadmapData = {
        workstreams: [],
        milestones: [
          {
            id: 'ms-1',
            name: 'Milestone 1',
            description: 'Milestone Description',
            targetDate: '2023-03-15',
            workstreamId: 'ws-1'
          }
        ]
      };

      expect(service.isRoadmapComplete(incompleteRoadmap)).toBe(false);
    });

    it('should return false for roadmap without milestones', () => {
      const incompleteRoadmap: RoadmapData = {
        workstreams: [
          {
            id: 'ws-1',
            name: 'Workstream 1',
            description: 'Description 1',
            activities: [
              {
                id: 'act-1',
                name: 'Activity 1',
                description: 'Activity Description',
                startDate: '2023-02-01',
                endDate: '2023-03-01'
              }
            ]
          }
        ],
        milestones: []
      };

      expect(service.isRoadmapComplete(incompleteRoadmap)).toBe(false);
    });

    it('should return false for roadmap without activities', () => {
      const incompleteRoadmap: RoadmapData = {
        workstreams: [
          {
            id: 'ws-1',
            name: 'Workstream 1',
            description: 'Description 1',
            activities: []
          }
        ],
        milestones: [
          {
            id: 'ms-1',
            name: 'Milestone 1',
            description: 'Milestone Description',
            targetDate: '2023-03-15',
            workstreamId: 'ws-1'
          }
        ]
      };

      expect(service.isRoadmapComplete(incompleteRoadmap)).toBe(false);
    });

    it('should return false for undefined roadmap', () => {
      expect(service.isRoadmapComplete(undefined)).toBe(false);
    });
  });
});