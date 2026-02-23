import { SourceType, SourceData, RoadmapData } from '../../types/narrative.types';

/**
 * Mock du service de récupération des données pour les tests
 */
export class SourceDataService {
  /**
   * Récupère les données d'une source (matrice de solutions ou CVP)
   * @param sourceType Type de source
   * @param sourceId Identifiant de la source
   * @returns Données de la source
   */
  public async getSourceData(sourceType: SourceType, sourceId: string): Promise<SourceData> {
    // Créer des données de test
    const mockRoadmap: RoadmapData = {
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

    if (sourceType === SourceType.SOLUTION_MATRIX) {
      return {
        id: sourceId,
        name: 'Test Solution Matrix',
        description: 'Description de la matrice de solutions',
        data: { cells: [{ value: 'Test' }] },
        roadmap: mockRoadmap
      };
    } else {
      return {
        id: sourceId,
        name: 'Test CVP',
        description: 'Description du CVP',
        data: { sections: [{ content: 'Test' }] },
        roadmap: mockRoadmap
      };
    }
  }

  /**
   * Vérifie si les données d'une source sont complètes
   * @param sourceData Données de la source
   * @returns true si les données sont complètes, false sinon
   */
  public isSourceDataComplete(sourceData: SourceData): boolean {
    return true;
  }

  /**
   * Vérifie si les données d'une roadmap sont complètes
   * @param roadmap Données de la roadmap
   * @returns true si les données sont complètes, false sinon
   */
  public isRoadmapComplete(roadmap: RoadmapData): boolean {
    return true;
  }
}

// Export d'une instance singleton
export const sourceDataService = new SourceDataService();