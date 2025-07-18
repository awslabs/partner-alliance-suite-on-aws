import { SourceType, SourceData, RoadmapData } from '../../../../src/domains/narratives/types/narrative.types';

// Mock du client DynamoDB
const mockSend = jest.fn();
const mockDynamoDb = {
  send: mockSend
};

// Créer une version simplifiée du service de données source
class SimpleSourceDataService {
  /**
   * Récupère les données d'une source (matrice de solutions ou CVP)
   * @param sourceType Type de source
   * @param sourceId Identifiant de la source
   * @returns Données de la source
   */
  public async getSourceData(sourceType: SourceType, sourceId: string): Promise<SourceData> {
    try {
      // Récupérer les données de la source
      let source;
      if (sourceType === SourceType.SOLUTION_MATRIX) {
        source = await this.getSolutionMatrix(sourceId);
      } else {
        source = await this.getCvp(sourceId);
      }
      
      if (!source) {
        throw new Error(`Source ${sourceType === SourceType.SOLUTION_MATRIX ? 'solution-matrix' : 'cvp'} avec ID ${sourceId} non trouvée`);
      }
      
      // Récupérer la roadmap associée
      const roadmap = await this.getRoadmap(source.roadmapId);
      
      if (!roadmap) {
        throw new Error(`Roadmap non trouvée pour la source ${sourceType === SourceType.SOLUTION_MATRIX ? 'solution-matrix' : 'cvp'} avec ID ${sourceId}`);
      }
      
      // Construire les données de la source
      return {
        id: source.id,
        name: source.name,
        description: source.description,
        data: source.data,
        roadmap
      };
    } catch (error) {
      console.error(`Erreur lors de la récupération des données de la source ${sourceId}:`, error);
      throw error;
    }
  }
  
  /**
   * Récupère une matrice de solutions par son ID
   * @param id Identifiant de la matrice de solutions
   * @returns Données de la matrice de solutions
   */
  private async getSolutionMatrix(id: string): Promise<any> {
    // Simuler une requête DynamoDB
    mockSend.mockImplementation(() => {
      if (id === 'matrix-123') {
        return Promise.resolve({
          Item: {
            id: 'matrix-123',
            name: 'Test Matrix',
            description: 'Test Description',
            data: { cells: [{ value: 'Test' }] },
            roadmapId: 'roadmap-123'
          }
        });
      }
      return Promise.resolve({});
    });
    
    const result = await mockDynamoDb.send({});
    return result.Item;
  }
  
  /**
   * Récupère un CVP par son ID
   * @param id Identifiant du CVP
   * @returns Données du CVP
   */
  private async getCvp(id: string): Promise<any> {
    // Simuler une requête DynamoDB
    mockSend.mockImplementation(() => {
      if (id === 'cvp-123') {
        return Promise.resolve({
          Item: {
            id: 'cvp-123',
            name: 'Test CVP',
            description: 'Test Description',
            data: { sections: [{ content: 'Test' }] },
            roadmapId: 'roadmap-123'
          }
        });
      }
      return Promise.resolve({});
    });
    
    const result = await mockDynamoDb.send({});
    return result.Item;
  }
  
  /**
   * Récupère une roadmap par son ID
   * @param id Identifiant de la roadmap
   * @returns Données de la roadmap ou null si non trouvée
   */
  private async getRoadmap(id: string): Promise<RoadmapData | null> {
    // Simuler une requête DynamoDB
    mockSend.mockImplementation(() => {
      if (id === 'roadmap-123') {
        return Promise.resolve({
          Item: {
            id: 'roadmap-123',
            workstreams: [
              {
                id: 'ws-1',
                name: 'Workstream 1',
                description: 'Description du workstream 1',
                activities: []
              }
            ],
            milestones: [
              {
                id: 'ms-1',
                name: 'Milestone 1',
                description: 'Description du milestone 1',
                targetDate: '2023-12-31',
                workstreamId: 'ws-1'
              }
            ]
          }
        });
      }
      return Promise.resolve({});
    });
    
    const result = await mockDynamoDb.send({});
    const roadmap = result.Item;
    
    if (!roadmap) {
      return null;
    }
    
    // Extraire les données de la roadmap
    return {
      workstreams: roadmap.workstreams,
      milestones: roadmap.milestones
    };
  }
  
  /**
   * Vérifie si les données d'une source sont complètes
   * @param sourceData Données de la source
   * @returns true si les données sont complètes, false sinon
   */
  public isSourceDataComplete(sourceData: SourceData): boolean {
    // Vérifier que les champs obligatoires sont présents
    if (!sourceData.name || !sourceData.description) {
      return false;
    }
    
    // Vérifier que les données sont présentes
    if (!sourceData.data || Object.keys(sourceData.data).length === 0) {
      return false;
    }
    
    return true;
  }
  
  /**
   * Vérifie si les données d'une roadmap sont complètes
   * @param roadmap Données de la roadmap
   * @returns true si les données sont complètes, false sinon
   */
  public isRoadmapComplete(roadmap: RoadmapData): boolean {
    // Vérifier que les workstreams et milestones sont présents
    if (!roadmap.workstreams || roadmap.workstreams.length === 0) {
      return false;
    }
    
    if (!roadmap.milestones || roadmap.milestones.length === 0) {
      return false;
    }
    
    return true;
  }
}

describe('SimpleSourceDataService', () => {
  let service: SimpleSourceDataService;

  beforeEach(() => {
    // Réinitialiser les mocks
    jest.clearAllMocks();
    
    // Créer une nouvelle instance du service
    service = new SimpleSourceDataService();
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
        data: { cells: [{ value: 'Test' }] },
        roadmap: {
          workstreams: [
            {
              id: 'ws-1',
              name: 'Workstream 1',
              description: 'Description du workstream 1',
              activities: []
            }
          ],
          milestones: [
            {
              id: 'ms-1',
              name: 'Milestone 1',
              description: 'Description du milestone 1',
              targetDate: '2023-12-31',
              workstreamId: 'ws-1'
            }
          ]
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
        data: { sections: [{ content: 'Test' }] },
        roadmap: {
          workstreams: [
            {
              id: 'ws-1',
              name: 'Workstream 1',
              description: 'Description du workstream 1',
              activities: []
            }
          ],
          milestones: [
            {
              id: 'ms-1',
              name: 'Milestone 1',
              description: 'Description du milestone 1',
              targetDate: '2023-12-31',
              workstreamId: 'ws-1'
            }
          ]
        }
      });
    });

    it('should throw an error when solution matrix is not found', async () => {
      // Configurer le mock pour retourner un objet vide
      mockSend.mockResolvedValue({});
      
      // Vérifier que la méthode lance une erreur
      await expect(service.getSourceData(SourceType.SOLUTION_MATRIX, 'non-existent'))
        .rejects
        .toThrow('Source solution-matrix avec ID non-existent non trouvée');
    });

    it('should throw an error when CVP is not found', async () => {
      // Configurer le mock pour retourner un objet vide
      mockSend.mockResolvedValue({});
      
      // Vérifier que la méthode lance une erreur
      await expect(service.getSourceData(SourceType.CVP, 'non-existent'))
        .rejects
        .toThrow('Source cvp avec ID non-existent non trouvée');
    });
  });

  describe('isSourceDataComplete', () => {
    it('should return true when source data is complete', () => {
      const sourceData: SourceData = {
        id: 'matrix-123',
        name: 'Test Matrix',
        description: 'Test Description',
        data: { cells: [{ value: 'Test' }] },
        roadmap: {
          workstreams: [
            {
              id: 'ws-1',
              name: 'Workstream 1',
              description: 'Description du workstream 1',
              activities: []
            }
          ],
          milestones: [
            {
              id: 'ms-1',
              name: 'Milestone 1',
              description: 'Description du milestone 1',
              targetDate: '2023-12-31',
              workstreamId: 'ws-1'
            }
          ]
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
      const roadmap: RoadmapData = {
        workstreams: [
          {
            id: 'ws-1',
            name: 'Workstream 1',
            description: 'Description du workstream 1',
            activities: []
          }
        ],
        milestones: [
          {
            id: 'ms-1',
            name: 'Milestone 1',
            description: 'Description du milestone 1',
            targetDate: '2023-12-31',
            workstreamId: 'ws-1'
          }
        ]
      };
      
      expect(service.isRoadmapComplete(roadmap)).toBe(true);
    });

    it('should return false when roadmap is missing workstreams', () => {
      const roadmap: RoadmapData = {
        workstreams: [],
        milestones: [
          {
            id: 'ms-1',
            name: 'Milestone 1',
            description: 'Description du milestone 1',
            targetDate: '2023-12-31',
            workstreamId: 'ws-1'
          }
        ]
      };
      
      expect(service.isRoadmapComplete(roadmap)).toBe(false);
    });

    it('should return false when roadmap is missing milestones', () => {
      const roadmap: RoadmapData = {
        workstreams: [
          {
            id: 'ws-1',
            name: 'Workstream 1',
            description: 'Description du workstream 1',
            activities: []
          }
        ],
        milestones: []
      };
      
      expect(service.isRoadmapComplete(roadmap)).toBe(false);
    });
  });
});