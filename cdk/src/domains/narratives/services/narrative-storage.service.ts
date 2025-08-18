import { DynamoDBClient } from '@aws-sdk/client-dynamodb';
import {
  DynamoDBDocumentClient,
  PutCommand,
  GetCommand,
  QueryCommand,
  DeleteCommand
} from '@aws-sdk/lib-dynamodb';
import { Narrative } from '../types/narrative.types';

/**
 * Service pour le stockage et la récupération des narratives dans DynamoDB
 */
export class NarrativeStorageService {
  private dynamoDb: DynamoDBDocumentClient;
  private tableName: string;

  constructor() {
    const client = new DynamoDBClient({});
    this.dynamoDb = DynamoDBDocumentClient.from(client);
    this.tableName = process.env.NARRATIVES_TABLE_NAME || 'Narratives';
  }

  /**
   * Stocke un narrative dans DynamoDB
   * @param narrative Le narrative à stocker
   * @returns Le narrative stocké
   */
  public async storeNarrative(narrative: Narrative): Promise<Narrative> {
    try {
      // Vérifier que le narrative est valide
      this.validateNarrative(narrative);

      // Vérifier que le contenu n'est pas trop long
      this.validateContentLength(narrative.content);

      // Stocker le narrative dans DynamoDB
      const params = {
        TableName: this.tableName,
        Item: narrative
      };

      await this.dynamoDb.send(new PutCommand(params));

      return narrative;
    } catch (error) {
      console.error('Erreur lors du stockage du narrative:', error);
      throw new Error(`Impossible de stocker le narrative: ${error instanceof Error ? error.message : 'Erreur inconnue'}`);
    }
  }

  /**
   * Récupère un narrative spécifique par son ID et sa version
   * @param id Identifiant du narrative
   * @param version Version du narrative (optionnel, récupère la dernière version si non spécifié)
   * @returns Le narrative récupéré ou null si non trouvé
   */
  public async getNarrative(id: string, version?: number): Promise<Narrative | null> {
    try {
      if (version) {
        // Récupérer une version spécifique
        const params = {
          TableName: this.tableName,
          Key: {
            id,
            version
          }
        };

        const result = await this.dynamoDb.send(new GetCommand(params));

        return result.Item as Narrative || null;
      } else {
        // Récupérer la dernière version
        const params = {
          TableName: this.tableName,
          KeyConditionExpression: 'id = :id',
          ExpressionAttributeValues: {
            ':id': id
          },
          ScanIndexForward: false, // Tri décroissant par version
          Limit: 1
        };

        const result = await this.dynamoDb.send(new QueryCommand(params));

        return result.Items?.[0] as Narrative || null;
      }
    } catch (error) {
      console.error(`Erreur lors de la récupération du narrative ${id}:`, error);
      throw new Error(`Impossible de récupérer le narrative: ${error instanceof Error ? error.message : 'Erreur inconnue'}`);
    }
  }

  /**
   * Récupère toutes les versions d'un narrative par son ID
   * @param id Identifiant du narrative
   * @returns Liste des versions du narrative
   */
  public async getNarrativeVersions(id: string): Promise<Narrative[]> {
    try {
      const params = {
        TableName: this.tableName,
        KeyConditionExpression: 'id = :id',
        ExpressionAttributeValues: {
          ':id': id
        },
        ScanIndexForward: false // Tri décroissant par version
      };

      const result = await this.dynamoDb.send(new QueryCommand(params));

      return (result.Items || []) as Narrative[];
    } catch (error) {
      console.error(`Erreur lors de la récupération des versions du narrative ${id}:`, error);
      throw new Error(`Impossible de récupérer les versions du narrative: ${error instanceof Error ? error.message : 'Erreur inconnue'}`);
    }
  }

  /**
   * Récupère tous les narratives associés à une matrice de solutions
   * @param solutionMatrixId Identifiant de la matrice de solutions
   * @returns Liste des narratives associés
   */
  public async getNarrativesBySolutionMatrix(solutionMatrixId: string): Promise<Narrative[]> {
    try {
      const params = {
        TableName: this.tableName,
        IndexName: 'SolutionMatrixIndex',
        KeyConditionExpression: 'solutionMatrixId = :solutionMatrixId',
        ExpressionAttributeValues: {
          ':solutionMatrixId': solutionMatrixId
        }
      };

      const result = await this.dynamoDb.send(new QueryCommand(params));

      return (result.Items || []) as Narrative[];
    } catch (error) {
      console.error(`Erreur lors de la récupération des narratives pour la matrice ${solutionMatrixId}:`, error);
      throw new Error(`Impossible de récupérer les narratives: ${error instanceof Error ? error.message : 'Erreur inconnue'}`);
    }
  }

  /**
   * Récupère tous les narratives associés à un CVP
   * @param cvpId Identifiant du CVP
   * @returns Liste des narratives associés
   */
  public async getNarrativesByCvp(cvpId: string): Promise<Narrative[]> {
    try {
      const params = {
        TableName: this.tableName,
        IndexName: 'CvpIndex',
        KeyConditionExpression: 'cvpId = :cvpId',
        ExpressionAttributeValues: {
          ':cvpId': cvpId
        }
      };

      const result = await this.dynamoDb.send(new QueryCommand(params));

      return (result.Items || []) as Narrative[];
    } catch (error) {
      console.error(`Erreur lors de la récupération des narratives pour le CVP ${cvpId}:`, error);
      throw new Error(`Impossible de récupérer les narratives: ${error instanceof Error ? error.message : 'Erreur inconnue'}`);
    }
  }

  /**
   * Récupère tous les narratives associés à un Business Plan
   * @param businessPlanId Identifiant du Business Plan
   * @returns Liste des narratives associés
   */
  public async getNarrativesByBusinessPlan(businessPlanId: string): Promise<Narrative[]> {
    try {
      console.log('🔍 DEBUG - Recherche narratives pour businessPlanId:', businessPlanId);
      console.log('🔍 DEBUG - Table:', this.tableName);

      const params = {
        TableName: this.tableName,
        IndexName: 'BusinessPlanIndex',
        KeyConditionExpression: 'businessPlanId = :businessPlanId',
        ExpressionAttributeValues: {
          ':businessPlanId': businessPlanId
        }
      };

      console.log('🔍 DEBUG - Paramètres de requête DynamoDB:', JSON.stringify(params, null, 2));

      const result = await this.dynamoDb.send(new QueryCommand(params));

      console.log('🔍 DEBUG - Résultat DynamoDB:', {
        Count: result.Count,
        ScannedCount: result.ScannedCount,
        ItemsLength: result.Items?.length || 0
      });

      if (result.Items && result.Items.length > 0) {
        console.log('🔍 DEBUG - Premier item trouvé:', JSON.stringify(result.Items[0], null, 2));
      }

      return (result.Items || []) as Narrative[];
    } catch (error) {
      console.error(`❌ ERREUR - Récupération des narratives pour le Business Plan ${businessPlanId}:`, error);

      // Si l'erreur est liée à l'index, essayer une requête scan comme fallback
      if (error instanceof Error && error.message.includes('ValidationException')) {
        console.log('🔄 Tentative de fallback avec scan de la table...');
        return await this.scanNarrativesByBusinessPlan(businessPlanId);
      }

      throw new Error(`Impossible de récupérer les narratives: ${error instanceof Error ? error.message : 'Erreur inconnue'}`);
    }
  }

  /**
   * Fallback pour récupérer les narratives par scan si l'index n'existe pas
   */
  private async scanNarrativesByBusinessPlan(businessPlanId: string): Promise<Narrative[]> {
    try {
      console.log('🔍 DEBUG - Scan fallback pour businessPlanId:', businessPlanId);

      const params = {
        TableName: this.tableName,
        FilterExpression: 'businessPlanId = :businessPlanId',
        ExpressionAttributeValues: {
          ':businessPlanId': businessPlanId
        }
      };

      const result = await this.dynamoDb.send(new QueryCommand(params));
      console.log('🔍 DEBUG - Résultat scan fallback:', result.Items?.length || 0, 'items');

      return (result.Items || []) as Narrative[];
    } catch (error) {
      console.error('❌ ERREUR - Scan fallback échoué:', error);
      return [];
    }
  }

  /**
   * Met à jour un narrative existant en créant une nouvelle version
   * @param id Identifiant du narrative à mettre à jour
   * @param content Nouveau contenu
   * @param userId Identifiant de l'utilisateur qui fait la mise à jour
   * @returns Le narrative mis à jour
   */
  public async updateNarrative(id: string, content: string, userId: string): Promise<Narrative> {
    try {
      // Récupérer la dernière version du narrative
      const latestVersion = await this.getNarrative(id);

      if (!latestVersion) {
        throw new Error(`Narrative avec ID ${id} non trouvé`);
      }

      // Vérifier que le contenu n'est pas trop long
      this.validateContentLength(content);

      // Créer une nouvelle version
      const newVersion: Narrative = {
        ...latestVersion,
        version: latestVersion.version + 1,
        content,
        updatedAt: new Date().toISOString(),
        createdBy: userId,
        isGenerated: false // Mise à jour manuelle
      };

      // Stocker la nouvelle version
      await this.storeNarrative(newVersion);

      return newVersion;
    } catch (error) {
      console.error(`Erreur lors de la mise à jour du narrative ${id}:`, error);
      throw new Error(`Impossible de mettre à jour le narrative: ${error instanceof Error ? error.message : 'Erreur inconnue'}`);
    }
  }

  /**
   * Supprime toutes les versions d'un narrative
   * @param id Identifiant du narrative à supprimer
   */
  public async deleteNarrative(id: string): Promise<void> {
    try {
      // Récupérer toutes les versions
      const versions = await this.getNarrativeVersions(id);

      // Supprimer chaque version
      for (const version of versions) {
        const params = {
          TableName: this.tableName,
          Key: {
            id: version.id,
            version: version.version
          }
        };

        await this.dynamoDb.send(new DeleteCommand(params));
      }
    } catch (error) {
      console.error(`Erreur lors de la suppression du narrative ${id}:`, error);
      throw new Error(`Impossible de supprimer le narrative: ${error instanceof Error ? error.message : 'Erreur inconnue'}`);
    }
  }

  /**
   * Valide qu'un narrative est correctement formé
   * @param narrative Le narrative à valider
   */
  private validateNarrative(narrative: Narrative): void {
    if (!narrative.id) {
      throw new Error('Le narrative doit avoir un ID');
    }

    if (!narrative.version || narrative.version < 1) {
      throw new Error('Le narrative doit avoir une version valide (>= 1)');
    }

    if (!narrative.content) {
      throw new Error('Le narrative doit avoir un contenu');
    }

    if (!narrative.solutionMatrixId && !narrative.cvpId) {
      throw new Error('Le narrative doit être associé à une matrice de solutions ou à un CVP');
    }
  }

  /**
   * Valide que le contenu du narrative n'est pas trop long
   * @param content Contenu à valider
   */
  private validateContentLength(content: string): void {
    // Limite approximative pour une page Word avec marges étroites, police Calibri 11
    // Cette limite est approximative et peut nécessiter des ajustements
    const MAX_CONTENT_LENGTH = 5000; // Caractères

    if (content.length > MAX_CONTENT_LENGTH) {
      throw new Error(`Le contenu du narrative est trop long (${content.length} caractères). La limite est de ${MAX_CONTENT_LENGTH} caractères.`);
    }
  }
}

// Export d'une instance singleton
export const narrativeStorageService = new NarrativeStorageService();