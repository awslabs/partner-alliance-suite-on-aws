import { DynamoDBClient } from '@aws-sdk/client-dynamodb';
import { DynamoDBDocumentClient, GetCommand } from '@aws-sdk/lib-dynamodb';
import { 
  SourceData, 
  SourceType, 
  RoadmapData, 
  Workstream,
  Milestone 
} from '../types/narrative.types';

/**
 * Service pour récupérer les données de la source (matrice de solutions ou CVP) et de la roadmap associée
 */
export class SourceDataService {
  private dynamoDb: DynamoDBDocumentClient;
  private solutionMatrixTableName: string;
  private cvpTableName: string;

  constructor() {
    const client = new DynamoDBClient({});
    this.dynamoDb = DynamoDBDocumentClient.from(client);
    this.solutionMatrixTableName = process.env.SOLUTION_MATRIX_TABLE_NAME || 'SolutionMatrix';
    this.cvpTableName = process.env.CVP_TABLE_NAME || 'CVP';
  }

  /**
   * Récupère les données complètes d'une source (matrice de solutions ou CVP) et sa roadmap
   * @param sourceType Type de source (solution-matrix ou cvp)
   * @param sourceId Identifiant de la source
   * @returns Données complètes de la source et sa roadmap
   */
  public async getSourceData(sourceType: SourceType, sourceId: string): Promise<SourceData> {
    try {
      // Récupérer les données de base de la source
      const sourceData = await this.getBasicSourceData(sourceType, sourceId);
      
      // Récupérer la roadmap associée
      const roadmap = await this.getRoadmapData(sourceType, sourceId);
      
      // Combiner les données
      return {
        ...sourceData,
        roadmap
      };
    } catch (error) {
      console.error(`Erreur lors de la récupération des données de la source ${sourceType}/${sourceId}:`, error);
      throw new Error(`Impossible de récupérer les données de la source: ${error instanceof Error ? error.message : 'Erreur inconnue'}`);
    }
  }

  /**
   * Récupère les données de base d'une source (sans la roadmap)
   * @param sourceType Type de source
   * @param sourceId Identifiant de la source
   * @returns Données de base de la source
   */
  private async getBasicSourceData(sourceType: SourceType, sourceId: string): Promise<SourceData> {
    try {
      const tableName = sourceType === SourceType.SOLUTION_MATRIX 
        ? this.solutionMatrixTableName 
        : this.cvpTableName;

      const command = new GetCommand({
        TableName: tableName,
        Key: { id: sourceId }
      });

      const result = await this.dynamoDb.send(command);
      
      if (!result.Item) {
        throw new Error(`Source ${sourceType} avec ID ${sourceId} non trouvée`);
      }

      // Extraire les données pertinentes selon le type de source
      const item = result.Item;
      
      return {
        id: item.id,
        name: item.name || 'Sans titre',
        description: item.description || '',
        data: this.extractSourceSpecificData(sourceType, item)
      };
    } catch (error) {
      console.error(`Erreur lors de la récupération des données de base de la source ${sourceType}/${sourceId}:`, error);
      throw error;
    }
  }

  /**
   * Extrait les données spécifiques à chaque type de source
   * @param sourceType Type de source
   * @param item Données brutes de la source
   * @returns Données spécifiques formatées
   */
  private extractSourceSpecificData(sourceType: SourceType, item: any): any {
    if (sourceType === SourceType.SOLUTION_MATRIX) {
      // Extraire les données spécifiques à la matrice de solutions
      return {
        verticalHeaders: item.verticalHeaders || [],
        horizontalHeaders: item.horizontalHeaders || [],
        cells: item.cells || {},
        status: item.status,
        createdAt: item.createdAt,
        updatedAt: item.updatedAt,
        createdBy: item.createdBy
      };
    } else {
      // Extraire les données spécifiques au CVP
      return {
        problem: item.problem || '',
        solution: item.solution || '',
        benefits: item.benefits || '',
        status: item.status,
        createdAt: item.createdAt,
        updatedAt: item.updatedAt,
        createdBy: item.createdBy
      };
    }
  }

  /**
   * Récupère les données de la roadmap associée à une source
   * @param sourceType Type de source
   * @param sourceId Identifiant de la source
   * @returns Données de la roadmap
   */
  private async getRoadmapData(sourceType: SourceType, sourceId: string): Promise<RoadmapData> {
    try {
      // Pour les matrices de solutions et les CVPs, la roadmap est maintenant stockée directement dans l'item
      const command = new GetCommand({
        TableName: sourceType === SourceType.SOLUTION_MATRIX ? this.solutionMatrixTableName : this.cvpTableName,
        Key: { id: sourceId }
      });

      const result = await this.dynamoDb.send(command);
      
      if (!result.Item || !result.Item.roadmap) {
        throw new Error(`Roadmap non trouvée pour la source ${sourceType} avec ID ${sourceId}`);
      }

      // Formater les données de la roadmap
      return this.formatRoadmapData(result.Item.roadmap);
    } catch (error) {
      console.error(`Erreur lors de la récupération de la roadmap pour ${sourceType}/${sourceId}:`, error);
      throw new Error(`Impossible de récupérer la roadmap: ${error instanceof Error ? error.message : 'Erreur inconnue'}`);
    }
  }

  /**
   * Formate les données de la roadmap
   * @param roadmapData Données brutes de la roadmap
   * @returns Données formatées de la roadmap
   */
  private formatRoadmapData(roadmapData: any): RoadmapData {
    // Formater les workstreams
    const workstreams: Workstream[] = (roadmapData.workstreams || []).map((ws: any) => ({
      id: ws.id,
      name: ws.name || 'Sans titre',
      description: ws.description || '',
      activities: (ws.activities || []).map((act: any) => ({
        id: act.id,
        name: act.name || 'Sans titre',
        description: act.description || '',
        startDate: act.startDate,
        endDate: act.endDate
      }))
    }));

    // Formater les milestones
    const milestones: Milestone[] = (roadmapData.milestones || []).map((ms: any) => ({
      id: ms.id,
      name: ms.name || 'Sans titre',
      description: ms.description || '',
      targetDate: ms.targetDate || '',
      workstreamId: ms.workstreamId
    }));

    return {
      workstreams,
      milestones
    };
  }

  /**
   * Vérifie si les données de la source sont complètes
   * @param sourceData Données de la source
   * @returns true si les données sont complètes, false sinon
   */
  public isSourceDataComplete(sourceData: SourceData): boolean {
    // Vérifier les données de base
    if (!sourceData.id || !sourceData.name) {
      return false;
    }

    // Vérifier les données spécifiques selon le type
    if (sourceData.data) {
      if ('verticalHeaders' in sourceData.data) {
        // Vérification pour matrice de solutions
        const matrixData = sourceData.data;
        if (!matrixData.verticalHeaders || !matrixData.horizontalHeaders || 
            matrixData.verticalHeaders.length === 0 || matrixData.horizontalHeaders.length === 0) {
          return false;
        }
        
        // Vérifier qu'il y a au moins quelques cellules remplies
        const cells = matrixData.cells || {};
        const cellKeys = Object.keys(cells);
        if (cellKeys.length === 0) {
          return false;
        }
      } else if ('problem' in sourceData.data) {
        // Vérification pour CVP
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

  /**
   * Vérifie si la roadmap est complète
   * @param roadmapData Données de la roadmap
   * @returns true si la roadmap est complète, false sinon
   */
  public isRoadmapComplete(roadmapData?: RoadmapData): boolean {
    if (!roadmapData) {
      return false;
    }

    // Vérifier qu'il y a au moins un workstream
    if (!roadmapData.workstreams || roadmapData.workstreams.length === 0) {
      return false;
    }

    // Vérifier qu'il y a au moins un milestone
    if (!roadmapData.milestones || roadmapData.milestones.length === 0) {
      return false;
    }

    // Vérifier que chaque workstream a au moins une activité
    const hasActivities = roadmapData.workstreams.some(ws => 
      ws.activities && ws.activities.length > 0
    );

    if (!hasActivities) {
      return false;
    }

    return true;
  }
}

// Export d'une instance singleton
export const sourceDataService = new SourceDataService();