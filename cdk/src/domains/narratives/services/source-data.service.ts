import { DynamoDBClient } from '@aws-sdk/client-dynamodb';
import { DynamoDBDocumentClient, GetCommand } from '@aws-sdk/lib-dynamodb';
import { 
  SourceData, 
  SourceType, 
  RoadmapData, 
  Workstream,
  Milestone,
  SwotAnalysis,
  SwotItem,
  SwotCategory,
  BusinessPlanData
} from '../types/narrative.types';

/**
 * Service pour récupérer les données de la source (matrice de solutions ou CVP) et de la roadmap associée
 */
export class SourceDataService {
  private dynamoDb: DynamoDBDocumentClient;
  private solutionMatrixTableName: string;
  private cvpTableName: string;
  private businessPlanTableName: string;
  private swotTableName: string;

  constructor() {
    const client = new DynamoDBClient({});
    this.dynamoDb = DynamoDBDocumentClient.from(client);
    this.solutionMatrixTableName = process.env.SOLUTION_MATRIX_TABLE_NAME || 'SolutionMatrix';
    this.cvpTableName = process.env.CVP_TABLE_NAME || 'CVP';
    this.businessPlanTableName = process.env.BUSINESS_PLAN_TABLE_NAME || 'BusinessPlans';
    this.swotTableName = process.env.SWOT_TABLE_NAME || 'SWOT';
  }

  /**
   * Récupère les données complètes d'une source (matrice de solutions, CVP ou business plan) et sa roadmap
   * @param sourceType Type de source (solution-matrix, cvp ou business-plan)
   * @param sourceId Identifiant de la source
   * @returns Données complètes de la source et sa roadmap
   */
  public async getSourceData(sourceType: SourceType, sourceId: string): Promise<SourceData> {
    try {
      // Récupérer les données de base de la source
      const sourceData = await this.getBasicSourceData(sourceType, sourceId);
      
      // Récupérer la roadmap associée
      const roadmap = await this.getRoadmapData(sourceType, sourceId);
      
      // Pour les business plans, récupérer aussi l'analyse SWOT
      let swotAnalysis: SwotAnalysis | undefined;
      if (sourceType === SourceType.BUSINESS_PLAN) {
        swotAnalysis = await this.getSwotAnalysis(sourceId);
      }
      
      // Combiner les données
      return {
        ...sourceData,
        roadmap,
        swotAnalysis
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
      let tableName: string;
      switch (sourceType) {
        case SourceType.SOLUTION_MATRIX:
          tableName = this.solutionMatrixTableName;
          break;
        case SourceType.CVP:
          tableName = this.cvpTableName;
          break;
        case SourceType.BUSINESS_PLAN:
          tableName = this.businessPlanTableName;
          break;
        default:
          throw new Error(`Type de source non supporté: ${sourceType}`);
      }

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
      
      // Debug: Log des données récupérées
      console.log('🔍 DEBUG - Données brutes récupérées de DynamoDB:', JSON.stringify(item, null, 2));
      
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
    if (sourceType === SourceType.BUSINESS_PLAN) {
      // Extraire les données spécifiques au Business Plan
      return {
        title: item.title || 'Sans titre',
        date: item.date || '',
        createdAt: item.createdAt,
        updatedAt: item.updatedAt,
        createdBy: item.createdBy
      };
    } else if (sourceType === SourceType.SOLUTION_MATRIX) {
      // Extraire les données spécifiques à la matrice de solutions
      let verticalHeaders = item.verticalHeaders || [];
      let horizontalHeaders = item.horizontalHeaders || [];
      let cells = item.cells || {};
      
      // Si les headers sont vides mais qu'on a des cellules, essayer de les extraire depuis les cellules
      if (Array.isArray(item.cells) && item.cells.length > 0) {
        // Structure: cells = [[row0], [row1], ...] où chaque row contient des cellules
        // Convertir en format attendu: cells = { "0-0": content, "0-1": content, ... }
        const convertedCells: any = {};
        
        // Extraire les dimensions depuis les cellules
        const numRows = item.cells.length;
        const numCols = item.cells[0]?.length || 0;
        
        // Générer des headers par défaut si ils sont manquants
        if (verticalHeaders.length === 0 && numRows > 0) {
          // Essayer d'extraire les noms depuis les cellules ou générer des noms par défaut
          verticalHeaders = Array.from({ length: numRows }, (_, i) => `Service ${i + 1}`);
        }
        
        if (horizontalHeaders.length === 0 && numCols > 0) {
          // Essayer d'extraire les noms depuis les cellules ou générer des noms par défaut
          horizontalHeaders = Array.from({ length: numCols }, (_, i) => `Secteur ${i + 1}`);
        }
        
        // Convertir les cellules au format attendu
        for (let rowIndex = 0; rowIndex < item.cells.length; rowIndex++) {
          const row = item.cells[rowIndex];
          if (Array.isArray(row)) {
            for (let colIndex = 0; colIndex < row.length; colIndex++) {
              const cell = row[colIndex];
              if (cell && cell.content) {
                convertedCells[`${rowIndex}-${colIndex}`] = cell.content.customText || cell.content || '';
              }
            }
          }
        }
        
        cells = convertedCells;
      }
      
      const extractedData = {
        verticalHeaders,
        horizontalHeaders,
        cells,
        status: item.status,
        createdAt: item.createdAt,
        updatedAt: item.updatedAt,
        createdBy: item.createdBy
      };
      
      // Debug: Log des données extraites
      console.log('🔍 DEBUG - Données extraites pour solution matrix:', JSON.stringify(extractedData, null, 2));
      
      return extractedData;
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
      // Déterminer la table selon le type de source
      let tableName: string;
      switch (sourceType) {
        case SourceType.SOLUTION_MATRIX:
          tableName = this.solutionMatrixTableName;
          break;
        case SourceType.CVP:
          tableName = this.cvpTableName;
          break;
        case SourceType.BUSINESS_PLAN:
          // Pour les business plans, chercher une roadmap associée via businessPlanId
          return await this.getBusinessPlanRoadmap(sourceId);
        default:
          throw new Error(`Type de source non supporté pour roadmap: ${sourceType}`);
      }

      const command = new GetCommand({
        TableName: tableName,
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
    console.log('🔍 DEBUG - Validation des données source:', JSON.stringify(sourceData, null, 2));
    
    // Vérifier les données de base
    if (!sourceData.id || !sourceData.name) {
      console.log('❌ DEBUG - Données de base manquantes: id ou name');
      return false;
    }

    // Vérifier les données spécifiques selon le type
    if (sourceData.data) {
      if ('verticalHeaders' in sourceData.data) {
        // Vérification pour matrice de solutions
        const matrixData = sourceData.data;
        console.log('🔍 DEBUG - Validation matrice:', {
          hasVerticalHeaders: !!matrixData.verticalHeaders,
          verticalHeadersLength: matrixData.verticalHeaders?.length || 0,
          hasHorizontalHeaders: !!matrixData.horizontalHeaders,
          horizontalHeadersLength: matrixData.horizontalHeaders?.length || 0,
          cellsCount: Object.keys(matrixData.cells || {}).length
        });
        
        if (!matrixData.verticalHeaders || !matrixData.horizontalHeaders || 
            matrixData.verticalHeaders.length === 0 || matrixData.horizontalHeaders.length === 0) {
          console.log('❌ DEBUG - Headers manquants ou vides');
          return false;
        }
        
        // Vérifier qu'il y a au moins quelques cellules remplies
        const cells = matrixData.cells || {};
        const cellKeys = Object.keys(cells);
        if (cellKeys.length === 0) {
          console.log('❌ DEBUG - Aucune cellule remplie');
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
    console.log('🔍 DEBUG - Validation roadmap:', {
      hasRoadmap: !!roadmapData,
      workstreamsCount: roadmapData?.workstreams?.length || 0,
      milestonesCount: roadmapData?.milestones?.length || 0,
      hasActivities: roadmapData?.workstreams?.some(ws => ws.activities && ws.activities.length > 0) || false
    });
    
    if (!roadmapData) {
      console.log('❌ DEBUG - Pas de roadmap');
      return false;
    }

    // Vérifier qu'il y a au moins un workstream
    if (!roadmapData.workstreams || roadmapData.workstreams.length === 0) {
      console.log('❌ DEBUG - Pas de workstreams');
      return false;
    }

    // Vérifier que chaque workstream a au moins une activité
    const hasActivities = roadmapData.workstreams.some(ws => 
      ws.activities && ws.activities.length > 0
    );

    if (!hasActivities) {
      console.log('❌ DEBUG - Pas d\'activités dans les workstreams');
      return false;
    }

    // Les milestones sont optionnels - si on a des workstreams avec des activités, c'est suffisant
    console.log('✅ DEBUG - Roadmap valide');
    return true;
  }

  /**
   * Récupère l'analyse SWOT complète pour un Business Plan
   * @param businessPlanId ID du Business Plan
   * @returns Analyse SWOT organisée par catégorie
   */
  private async getSwotAnalysis(businessPlanId: string): Promise<SwotAnalysis> {
    try {
      console.log('🔍 DEBUG - Récupération SWOT pour Business Plan:', businessPlanId);

      // Récupérer tous les éléments SWOT pour ce Business Plan
      const command = new GetCommand({
        TableName: this.swotTableName,
        Key: { businessPlanId }
      });

      const result = await this.dynamoDb.send(command);
      
      if (!result.Item || !result.Item.items) {
        console.log('⚠️ DEBUG - Aucun élément SWOT trouvé pour le Business Plan:', businessPlanId);
        return {
          strengths: [],
          weaknesses: [],
          opportunities: [],
          threats: []
        };
      }

      // Organiser les éléments par catégorie
      const items: SwotItem[] = result.Item.items || [];
      const analysis: SwotAnalysis = {
        strengths: items.filter(item => item.category === 'strengths'),
        weaknesses: items.filter(item => item.category === 'weaknesses'),
        opportunities: items.filter(item => item.category === 'opportunities'),
        threats: items.filter(item => item.category === 'threats')
      };

      console.log('🔍 DEBUG - Analyse SWOT récupérée:', {
        strengths: analysis.strengths.length,
        weaknesses: analysis.weaknesses.length,
        opportunities: analysis.opportunities.length,
        threats: analysis.threats.length
      });

      return analysis;
    } catch (error) {
      console.error(`Erreur lors de la récupération de l'analyse SWOT pour ${businessPlanId}:`, error);
      // Retourner une analyse vide plutôt que de faire échouer la génération
      return {
        strengths: [],
        weaknesses: [],
        opportunities: [],
        threats: []
      };
    }
  }

  /**
   * Récupère la roadmap associée à un Business Plan
   * @param businessPlanId ID du Business Plan
   * @returns Données de la roadmap
   */
  private async getBusinessPlanRoadmap(businessPlanId: string): Promise<RoadmapData> {
    try {
      console.log('🔍 DEBUG - Récupération roadmap pour Business Plan:', businessPlanId);

      // Chercher une roadmap avec businessPlanId dans les tables existantes
      // D'abord essayer dans la table des matrices de solutions
      const matrixCommand = new GetCommand({
        TableName: this.solutionMatrixTableName,
        Key: { businessPlanId }
      });

      let result = await this.dynamoDb.send(matrixCommand);
      
      if (result.Item && result.Item.roadmap) {
        console.log('✅ DEBUG - Roadmap trouvée dans la matrice de solutions');
        return this.formatRoadmapData(result.Item.roadmap);
      }

      // Ensuite essayer dans la table des CVPs
      const cvpCommand = new GetCommand({
        TableName: this.cvpTableName,
        Key: { businessPlanId }
      });

      result = await this.dynamoDb.send(cvpCommand);
      
      if (result.Item && result.Item.roadmap) {
        console.log('✅ DEBUG - Roadmap trouvée dans les CVPs');
        return this.formatRoadmapData(result.Item.roadmap);
      }

      console.log('⚠️ DEBUG - Aucune roadmap trouvée pour le Business Plan:', businessPlanId);
      return {
        workstreams: [],
        milestones: []
      };
    } catch (error) {
      console.error(`Erreur lors de la récupération de la roadmap pour Business Plan ${businessPlanId}:`, error);
      return {
        workstreams: [],
        milestones: []
      };
    }
  }

  /**
   * Vérifie si l'analyse SWOT est complète
   * @param swotAnalysis Analyse SWOT
   * @returns true si l'analyse est complète, false sinon
   */
  public isSwotAnalysisComplete(swotAnalysis?: SwotAnalysis): boolean {
    console.log('🔍 DEBUG - Validation analyse SWOT:', {
      hasSwot: !!swotAnalysis,
      strengths: swotAnalysis?.strengths?.length || 0,
      weaknesses: swotAnalysis?.weaknesses?.length || 0,
      opportunities: swotAnalysis?.opportunities?.length || 0,
      threats: swotAnalysis?.threats?.length || 0
    });

    if (!swotAnalysis) {
      console.log('❌ DEBUG - Pas d\'analyse SWOT');
      return false;
    }

    // Vérifier qu'il y a au moins un élément dans chaque catégorie
    const hasStrengths = swotAnalysis.strengths && swotAnalysis.strengths.length > 0;
    const hasWeaknesses = swotAnalysis.weaknesses && swotAnalysis.weaknesses.length > 0;
    const hasOpportunities = swotAnalysis.opportunities && swotAnalysis.opportunities.length > 0;
    const hasThreats = swotAnalysis.threats && swotAnalysis.threats.length > 0;

    const isComplete = hasStrengths && hasWeaknesses && hasOpportunities && hasThreats;
    
    if (!isComplete) {
      console.log('⚠️ DEBUG - Analyse SWOT incomplète:', {
        hasStrengths,
        hasWeaknesses,
        hasOpportunities,
        hasThreats
      });
    } else {
      console.log('✅ DEBUG - Analyse SWOT complète');
    }

    return isComplete;
  }
}

// Export d'une instance singleton
export const sourceDataService = new SourceDataService();