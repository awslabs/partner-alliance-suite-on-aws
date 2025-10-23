import { DynamoDBClient } from '@aws-sdk/client-dynamodb';
import { DynamoDBDocumentClient, GetCommand, QueryCommand } from '@aws-sdk/lib-dynamodb';
import {
  SourceData,
  SourceType,
  RoadmapData,
  Workstream,
  Milestone,
  SwotAnalysis,
  SwotItem,
  SwotCategory,
  BusinessPlanData,
  EnterpriseContext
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
  private enterpriseTableName: string;

  constructor() {
    const client = new DynamoDBClient({});
    this.dynamoDb = DynamoDBDocumentClient.from(client);
    this.solutionMatrixTableName = process.env.SOLUTION_MATRIX_TABLE_NAME || 'SolutionMatrix';
    this.cvpTableName = process.env.CVP_TABLE_NAME || 'CVP';
    this.businessPlanTableName = process.env.BUSINESS_PLAN_TABLE_NAME || 'BusinessPlans';
    this.swotTableName = process.env.SWOT_TABLE_NAME || 'SWOT';
    this.enterpriseTableName = process.env.ENTERPRISE_TABLE_NAME || 'Enterprise';
  }

  /**
   * Récupère les données complètes d'une source (matrice de solutions, CVP ou business plan) et sa roadmap
   * @param sourceType Type de source (solution-matrix, cvp ou business-plan)
   * @param sourceId Identifiant de la source
   * @param userId Identifiant de l'utilisateur (pour récupérer le contexte entreprise)
   * @returns Données complètes de la source et sa roadmap
   */
  public async getSourceData(sourceType: SourceType, sourceId: string, userId?: string): Promise<SourceData> {
    // Validation des paramètres d'entrée
    if (!sourceType) {
      throw new Error('Source type is required');
    }

    if (!sourceId || typeof sourceId !== 'string' || sourceId.trim() === '') {
      throw new Error('Source ID is required');
    }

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

      // Récupérer le contexte entreprise si userId est fourni
      let enterpriseContext: EnterpriseContext | null = null;
      if (userId) {
        enterpriseContext = await this.getEnterpriseContext(userId);
      }

      // Combiner les données
      return {
        ...sourceData,
        roadmap,
        swotAnalysis,
        enterpriseContext: enterpriseContext || undefined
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
        console.error(`❌ ERREUR - Source ${sourceType} avec ID ${sourceId} non trouvée dans la table ${tableName}`);
        throw new Error(`Source ${sourceType} avec ID ${sourceId} non trouvée`);
      }

      // Extraire les données pertinentes selon le type de source
      const item = result.Item;

      // Debug: Log des données récupérées

      // Utiliser le bon champ pour le nom selon le type de source
      let name: string;
      if (sourceType === SourceType.CVP || sourceType === SourceType.BUSINESS_PLAN) {
        // CVP et Business Plans utilisent le champ 'title'
        if (!item.title) {
          throw new Error(`${sourceType} ${sourceId} n'a pas de titre`);
        }
        name = item.title;
      } else {
        // Solution Matrix utilise le champ 'name'
        if (!item.name) {
          throw new Error(`${sourceType} ${sourceId} n'a pas de nom`);
        }
        name = item.name;
      }

      return {
        id: item.id,
        name: name,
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

      return extractedData;
    } else {
      // Extraire les données spécifiques au CVP
      return {
        title: item.title || '',
        problem: item.problem || '',
        solution: item.solution || '',
        benefits: item.benefits || [],
        packagedOfferingId: item.packagedOfferingId || '',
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

      if (!result.Item) {
        throw new Error(`Source ${sourceType} avec ID ${sourceId} non trouvée pour récupération de roadmap`);
      }

      // Pour les CVP et Solution Matrix, la roadmap est optionnelle - retourner une roadmap vide si elle n'existe pas
      if (!result.Item.roadmap) {
        return {
          workstreams: [],
          milestones: []
        };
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

    // Vérifier que sourceData existe
    if (!sourceData || sourceData === null || sourceData === undefined) {
      return false;
    }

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
      } else if ('title' in sourceData.data) {
        // Vérification pour CVP
        const cvpData = sourceData.data;
        if (!cvpData.title) {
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

    // Vérifier que chaque workstream a au moins une activité
    const hasActivities = roadmapData.workstreams.some(ws =>
      ws.activities && ws.activities.length > 0
    );

    if (!hasActivities) {
      return false;
    }

    // Les milestones sont optionnels - si on a des workstreams avec des activités, c'est suffisant
    return true;
  }

  /**
   * Récupère l'analyse SWOT complète pour un Business Plan
   * @param businessPlanId ID du Business Plan
   * @returns Analyse SWOT organisée par catégorie
   */
  private async getSwotAnalysis(businessPlanId: string): Promise<SwotAnalysis> {
    try {

      // Récupérer tous les éléments SWOT pour ce Business Plan via l'index BusinessPlanIndex
      const command = new QueryCommand({
        TableName: this.swotTableName,
        IndexName: 'BusinessPlanIndex',
        KeyConditionExpression: 'businessPlanId = :businessPlanId',
        ExpressionAttributeValues: {
          ':businessPlanId': businessPlanId
        }
      });

      const result = await this.dynamoDb.send(command);

      if (!result.Items || result.Items.length === 0) {
        return {
          strengths: [],
          weaknesses: [],
          opportunities: [],
          threats: []
        };
      }

      // Organiser les éléments par catégorie
      const items: SwotItem[] = result.Items as SwotItem[];
      const analysis: SwotAnalysis = {
        strengths: items.filter(item => item.category === 'strengths'),
        weaknesses: items.filter(item => item.category === 'weaknesses'),
        opportunities: items.filter(item => item.category === 'opportunities'),
        threats: items.filter(item => item.category === 'threats')
      };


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

      // Chercher une roadmap avec businessPlanId dans les tables existantes
      // D'abord essayer dans la table des matrices de solutions
      const matrixCommand = new GetCommand({
        TableName: this.solutionMatrixTableName,
        Key: { businessPlanId }
      });

      let result = await this.dynamoDb.send(matrixCommand);

      if (result.Item && result.Item.roadmap) {
        return this.formatRoadmapData(result.Item.roadmap);
      }

      // Ensuite essayer dans la table des CVPs
      const cvpCommand = new GetCommand({
        TableName: this.cvpTableName,
        Key: { businessPlanId }
      });

      result = await this.dynamoDb.send(cvpCommand);

      if (result.Item && result.Item.roadmap) {
        return this.formatRoadmapData(result.Item.roadmap);
      }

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

    if (!swotAnalysis) {
      return false;
    }

    // Vérifier que toutes les catégories existent (pas undefined)
    if (swotAnalysis.strengths === undefined || 
        swotAnalysis.weaknesses === undefined || 
        swotAnalysis.opportunities === undefined || 
        swotAnalysis.threats === undefined) {
      return false;
    }

    // Vérifier qu'il y a au moins un élément dans chaque catégorie
    const hasStrengths = swotAnalysis.strengths && swotAnalysis.strengths.length > 0;
    const hasWeaknesses = swotAnalysis.weaknesses && swotAnalysis.weaknesses.length > 0;
    const hasOpportunities = swotAnalysis.opportunities && swotAnalysis.opportunities.length > 0;
    const hasThreats = swotAnalysis.threats && swotAnalysis.threats.length > 0;

    const isComplete = hasStrengths && hasWeaknesses && hasOpportunities && hasThreats;

    if (!isComplete) {
    } else {
    }

    return isComplete;
  }

  /**
   * Récupère le contexte entreprise pour un utilisateur
   * @param userId Identifiant de l'utilisateur
   * @returns Contexte entreprise ou null si non trouvé
   */
  private async getEnterpriseContext(userId: string): Promise<EnterpriseContext | null> {
    try {

      const command = new GetCommand({
        TableName: this.enterpriseTableName,
        Key: { userId }
      });

      const result = await this.dynamoDb.send(command);

      if (!result.Item) {
        return null;
      }

      const enterprise = result.Item;

      const context: EnterpriseContext = {
        name: enterprise.name,
        sector: enterprise.sector,
        size: enterprise.size,
        description: enterprise.description,
        strategy: enterprise.strategy,
        revenue: enterprise.revenue,
        employeeCount: enterprise.employeeCount,
        website: enterprise.website,
        headquarters: enterprise.headquarters
      };


      return context;
    } catch (error) {
      console.error(`❌ Erreur lors de la récupération du contexte entreprise pour ${userId}:`, error);
      // Retourner null plutôt que de faire échouer la génération
      return null;
    }
  }
}

// Export d'une instance singleton
export const sourceDataService = new SourceDataService();