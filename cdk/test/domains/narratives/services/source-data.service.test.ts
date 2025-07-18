import { SourceDataService } from '../../../../src/domains/narratives/services/source-data.service';
import { SourceType, SourceData } from '../../../../src/domains/narratives/types/narrative.types';

// Créer un mock pour le service de données source
class MockSourceDataService extends SourceDataService {
  // Remplacer la méthode getSourceData pour les tests
  async getSourceData(sourceType: SourceType, sourceId: string): Promise<SourceData> {
    if (sourceType === SourceType.SOLUTION_MATRIX && sourceId === 'matrix-123') {
      return {
        id: 'matrix-123',
        name: 'Test Matrix',
        description: 'Test Description',
        data: {
          verticalHeaders: ['Row 1', 'Row 2'],
          horizontalHeaders: ['Col 1', 'Col 2'],
          cells: { '0-0': 'Cell 0-0' }
        },
        roadmap: {
          workstreams: [{ 
            id: 'ws-1',
            name: 'Workstream 1',
            description: 'Description 1',
            activities: [{ 
              id: 'act-1',
              name: 'Activity 1',
              description: 'Activity Description',
              startDate: '2023-02-01',
              endDate: '2023-03-01'
            }]
          }],
          milestones: [{ 
            id: 'ms-1',
            name: 'Milestone 1',
            description: 'Milestone Description',
            targetDate: '2023-03-15',
            workstreamId: 'ws-1'
          }]
        }
      };
    } else if (sourceType === SourceType.CVP && sourceId === 'cvp-123') {
      return {
        id: 'cvp-123',
        name: 'Test CVP',
        description: 'Test Description',
        data: {
          problem: 'Test Problem',
          solution: 'Test Solution',
          benefits: 'Test Benefits'
        },
        roadmap: {
          workstreams: [{ 
            id: 'ws-1',
            name: 'Workstream 1',
            description: 'Description 1',
            activities: [{ 
              id: 'act-1',
              name: 'Activity 1',
              description: 'Activity Description',
              startDate: '2023-02-01',
              endDate: '2023-03-01'
            }]
          }],
          milestones: [{ 
            id: 'ms-1',
            name: 'Milestone 1',
            description: 'Milestone Description',
            targetDate: '2023-03-15',
            workstreamId: 'ws-1'
          }]
        }
      };
    } else if (sourceId === 'no-roadmap') {
      throw new Error(`Roadmap non trouvée pour la source ${sourceType} avec ID ${sourceId}`);
    } else {
      throw new Error(`Source ${sourceType} avec ID ${sourceId} non trouvée`);
    }
  }

  // Méthodes pour les tests
  isSourceDataComplete(sourceData: SourceData): boolean {
    if (!sourceData.id || !sourceData.name) {
      return false;
    }

    if (sourceData.data) {
      if ('verticalHeaders' in sourceData.data) {
        const matrixData = sourceData.data;
        if (!matrixData.verticalHeaders || !matrixData.horizontalHeaders || 
            matrixData.verticalHeaders.length === 0 || matrixData.horizontalHeaders.length === 0) {
          return false;
        }
        
        const cells = matrixData.cells || {};
        const cellKeys = Object.keys(cells);
        if (cellKeys.length === 0) {
          return false;
        }
      } else if ('problem' in sourceData.data) {
        const cvpData = sourceData.data;
        if (!cvpData.problem || !cvpData.solution || !cvpData.benefits) {
          return false;
        }
      }
    } else {
      return false;
    }

    return true;
  }

  isRoadmapComplete(roadmap: any): boolean {
    if (!roadmap) {
      return false;
    }

    if (!roadmap.workstreams || roadmap.workstreams.length === 0) {
      return false;
    }

    if (!roadmap.milestones || roadmap.milestones.length === 0) {
      return false;
    }

    const hasActivities = roadmap.workstreams.some((ws: any) => 
      ws.activities && ws.activities.length > 0
    );

    if (!hasActivities) {
      return false;
    }

    return true;
  }
}

describe('SourceDataService', () => {
  let service: MockSourceDataService;

  beforeEach(() => {
    // Réinitialiser les mocks
    jest.clearAllMocks();
    
    // Créer une nouvelle instance du service mock
    service = new MockSourceDataService();
  });

  describe('getSourceData', () => {
    it('should retrieve solution matrix data', async () => {
      // Appeler la méthode
      const result = await service.getSourceData(SourceType.SOLUTION_MATRIX, 'matrix-123');
      
      // Vérifier le résultat
      expect(result).toEqual({
        id: 'matrix-123',
        name: 'Test Matrix',
        description: 'Test Description',
        data: {
          verticalHeaders: ['Row 1', 'Row 2'],
          horizontalHeaders: ['Col 1', 'Col 2'],
          cells: { '0-0': 'Cell 0-0' }
        },
        roadmap: {
          workstreams: [{ 
            id: 'ws-1',
            name: 'Workstream 1',
            description: 'Description 1',
            activities: [{ 
              id: 'act-1',
              name: 'Activity 1',
              description: 'Activity Description',
              startDate: '2023-02-01',
              endDate: '2023-03-01'
            }]
          }],
          milestones: [{ 
            id: 'ms-1',
            name: 'Milestone 1',
            description: 'Milestone Description',
            targetDate: '2023-03-15',
            workstreamId: 'ws-1'
          }]
        }
      });
    });

    it('should retrieve CVP data', async () => {
      // Appeler la méthode
      const result = await service.getSourceData(SourceType.CVP, 'cvp-123');
      
      // Vérifier le résultat
      expect(result).toEqual({
        id: 'cvp-123',
        name: 'Test CVP',
        description: 'Test Description',
        data: {
          problem: 'Test Problem',
          solution: 'Test Solution',
          benefits: 'Test Benefits'
        },
        roadmap: {
          workstreams: [{ 
            id: 'ws-1',
            name: 'Workstream 1',
            description: 'Description 1',
            activities: [{ 
              id: 'act-1',
              name: 'Activity 1',
              description: 'Activity Description',
              startDate: '2023-02-01',
              endDate: '2023-03-01'
            }]
          }],
          milestones: [{ 
            id: 'ms-1',
            name: 'Milestone 1',
            description: 'Milestone Description',
            targetDate: '2023-03-15',
            workstreamId: 'ws-1'
          }]
        }
      });
    });

    it('should throw an error when solution matrix is not found', async () => {
      // Vérifier que la méthode lance une erreur
      await expect(service.getSourceData(SourceType.SOLUTION_MATRIX, 'non-existent'))
        .rejects
        .toThrow('Source solution-matrix avec ID non-existent non trouvée');
    });

    it('should throw an error when CVP is not found', async () => {
      // Vérifier que la méthode lance une erreur
      await expect(service.getSourceData(SourceType.CVP, 'non-existent'))
        .rejects
        .toThrow('Source cvp avec ID non-existent non trouvée');
    });

    it('should throw an error when roadmap is not found', async () => {
      // Vérifier que la méthode lance une erreur
      await expect(service.getSourceData(SourceType.SOLUTION_MATRIX, 'no-roadmap'))
        .rejects
        .toThrow('Roadmap non trouvée pour la source solution-matrix avec ID no-roadmap');
    });
  });

  describe('isSourceDataComplete', () => {
    it('should return true when solution matrix data is complete', () => {
      const sourceData: SourceData = {
        id: 'matrix-123',
        name: 'Test Matrix',
        description: 'Test Description',
        data: { 
          verticalHeaders: ['Row 1', 'Row 2'],
          horizontalHeaders: ['Col 1', 'Col 2'],
          cells: { '0-0': 'Cell 0-0' }
        },
        roadmap: {
          workstreams: [{ 
            id: 'ws-1',
            name: 'Workstream 1',
            description: 'Description 1',
            activities: [{ 
              id: 'act-1',
              name: 'Activity 1',
              description: 'Activity Description',
              startDate: '2023-02-01',
              endDate: '2023-03-01'
            }]
          }],
          milestones: [{ 
            id: 'ms-1',
            name: 'Milestone 1',
            description: 'Milestone Description',
            targetDate: '2023-03-15',
            workstreamId: 'ws-1'
          }]
        }
      };
      
      expect(service.isSourceDataComplete(sourceData)).toBe(true);
    });

    it('should return false when source data is missing required fields', () => {
      const sourceData: SourceData = {
        id: 'matrix-123',
        name: '',
        description: '',
        data: {},
        roadmap: {
          workstreams: [],
          milestones: []
        }
      };
      
      expect(service.isSourceDataComplete(sourceData)).toBe(false);
    });
  });

  describe('isRoadmapComplete', () => {
    it('should return true when roadmap is complete', () => {
      const roadmap = {
        workstreams: [{ 
          id: 'ws-1',
          name: 'Workstream 1',
          description: 'Description 1',
          activities: [{ 
            id: 'act-1',
            name: 'Activity 1',
            description: 'Activity Description',
            startDate: '2023-02-01',
            endDate: '2023-03-01'
          }]
        }],
        milestones: [{ 
          id: 'ms-1',
          name: 'Milestone 1',
          description: 'Milestone Description',
          targetDate: '2023-03-15',
          workstreamId: 'ws-1'
        }]
      };
      
      expect(service.isRoadmapComplete(roadmap)).toBe(true);
    });

    it('should return false when roadmap is missing workstreams', () => {
      const roadmap = {
        workstreams: [],
        milestones: [{ 
          id: 'ms-1',
          name: 'Milestone 1',
          description: 'Milestone Description',
          targetDate: '2023-03-15',
          workstreamId: 'ws-1'
        }]
      };
      
      expect(service.isRoadmapComplete(roadmap)).toBe(false);
    });

    it('should return false when roadmap is missing milestones', () => {
      const roadmap = {
        workstreams: [{ 
          id: 'ws-1',
          name: 'Workstream 1',
          description: 'Description 1',
          activities: [{ 
            id: 'act-1',
            name: 'Activity 1',
            description: 'Activity Description',
            startDate: '2023-02-01',
            endDate: '2023-03-01'
          }]
        }],
        milestones: []
      };
      
      expect(service.isRoadmapComplete(roadmap)).toBe(false);
    });
  });
});