import { DynamoDBClient } from '@aws-sdk/client-dynamodb';
import { DynamoDBDocumentClient, GetCommand, PutCommand, UpdateCommand, DeleteCommand, ScanCommand, QueryCommand } from '@aws-sdk/lib-dynamodb';
import { randomUUID } from 'crypto';
import { CVP, CreateCVPRequest, UpdateCVPRequest, CVPListResponse, CVPStatsResponse, CVP_VALIDATION } from '../types';

export class CVPService {
  private docClient: DynamoDBDocumentClient;
  private tableName: string;

  constructor() {
    const client = new DynamoDBClient({});
    this.docClient = DynamoDBDocumentClient.from(client);
    this.tableName = process.env.CVP_TABLE_NAME || 'cvp-table';
  }

  /**
   * Créer une nouvelle CVP
   */
  async createCVP(data: CreateCVPRequest, userId?: string): Promise<CVP> {
    // Validation
    this.validateCVPData(data);

    const now = new Date().toISOString();
    const cvp: CVP = {
      id: randomUUID(),
      title: data.title.trim(),
      packagedOfferingId: data.packagedOfferingId,
      status: data.status,
      createdAt: now,
      updatedAt: now,
      createdBy: userId,
      updatedBy: userId,
    };

    const command = new PutCommand({
      TableName: this.tableName,
      Item: cvp,
      ConditionExpression: 'attribute_not_exists(id)',
    });

    try {
      await this.docClient.send(command);
      console.log('✅ CVP créée:', cvp.id);
      return cvp;
    } catch (error) {
      console.error('❌ Erreur création CVP:', error);
      throw new Error('Erreur lors de la création de la CVP');
    }
  }

  /**
   * Récupérer une CVP par ID
   */
  async getCVP(id: string): Promise<CVP | null> {
    const command = new GetCommand({
      TableName: this.tableName,
      Key: { id },
    });

    try {
      const result = await this.docClient.send(command);
      return result.Item as CVP || null;
    } catch (error) {
      console.error('❌ Erreur récupération CVP:', error);
      throw new Error('Erreur lors de la récupération de la CVP');
    }
  }

  /**
   * Mettre à jour une CVP
   */
  async updateCVP(id: string, data: UpdateCVPRequest, userId?: string): Promise<CVP> {
    // Validation
    this.validateCVPData(data, true);

    // Vérifier que la CVP existe
    const existingCVP = await this.getCVP(id);
    if (!existingCVP) {
      throw new Error('CVP non trouvée');
    }

    const now = new Date().toISOString();
    const updateExpressions: string[] = [];
    const expressionAttributeNames: Record<string, string> = {};
    const expressionAttributeValues: Record<string, any> = {};

    // Construire l'expression de mise à jour dynamiquement
    if (data.title !== undefined) {
      updateExpressions.push('#title = :title');
      expressionAttributeNames['#title'] = 'title';
      expressionAttributeValues[':title'] = data.title.trim();
    }

    if (data.status !== undefined) {
      updateExpressions.push('#status = :status');
      expressionAttributeNames['#status'] = 'status';
      expressionAttributeValues[':status'] = data.status;
    }

    if (data.packagedOfferingId !== undefined) {
      if (data.packagedOfferingId) {
        updateExpressions.push('packagedOfferingId = :packagedOfferingId');
        expressionAttributeValues[':packagedOfferingId'] = data.packagedOfferingId;
      } else {
        updateExpressions.push('packagedOfferingId = :null');
        expressionAttributeValues[':null'] = null;
      }
    }

    // Toujours mettre à jour updatedAt et updatedBy
    updateExpressions.push('updatedAt = :updatedAt');
    expressionAttributeValues[':updatedAt'] = now;

    if (userId) {
      updateExpressions.push('updatedBy = :updatedBy');
      expressionAttributeValues[':updatedBy'] = userId;
    }

    const command = new UpdateCommand({
      TableName: this.tableName,
      Key: { id },
      UpdateExpression: `SET ${updateExpressions.join(', ')}`,
      ExpressionAttributeNames: Object.keys(expressionAttributeNames).length > 0 ? expressionAttributeNames : undefined,
      ExpressionAttributeValues: expressionAttributeValues,
      ReturnValues: 'ALL_NEW',
      ConditionExpression: 'attribute_exists(id)',
    });

    try {
      const result = await this.docClient.send(command);
      console.log('✅ CVP mise à jour:', id);
      return result.Attributes as CVP;
    } catch (error) {
      console.error('❌ Erreur mise à jour CVP:', error);
      if ((error as any).name === 'ConditionalCheckFailedException') {
        throw new Error('CVP non trouvée');
      }
      throw new Error('Erreur lors de la mise à jour de la CVP');
    }
  }

  /**
   * Supprimer une CVP
   */
  async deleteCVP(id: string): Promise<void> {
    const command = new DeleteCommand({
      TableName: this.tableName,
      Key: { id },
      ConditionExpression: 'attribute_exists(id)',
    });

    try {
      await this.docClient.send(command);
      console.log('✅ CVP supprimée:', id);
    } catch (error) {
      console.error('❌ Erreur suppression CVP:', error);
      if ((error as any).name === 'ConditionalCheckFailedException') {
        throw new Error('CVP non trouvée');
      }
      throw new Error('Erreur lors de la suppression de la CVP');
    }
  }

  /**
   * Lister les CVP avec pagination et filtres
   */
  async listCVPs(params: {
    page?: number;
    limit?: number;
    status?: string;
    search?: string;
  } = {}): Promise<CVPListResponse> {
    const page = Math.max(1, params.page || 1);
    const limit = Math.min(100, Math.max(1, params.limit || 10));

    try {
      // Pour la simplicité, on utilise un scan avec filtres
      // En production, on pourrait utiliser des GSI pour optimiser
      const scanParams: any = {
        TableName: this.tableName,
      };

      const filterExpressions: string[] = [];
      const expressionAttributeNames: Record<string, string> = {};
      const expressionAttributeValues: Record<string, any> = {};

      // Filtre par statut
      if (params.status) {
        filterExpressions.push('#status = :status');
        expressionAttributeNames['#status'] = 'status';
        expressionAttributeValues[':status'] = params.status;
      }

      // Filtre par recherche (titre)
      if (params.search) {
        filterExpressions.push('contains(#title, :search)');
        expressionAttributeNames['#title'] = 'title';
        expressionAttributeValues[':search'] = params.search;
      }

      if (filterExpressions.length > 0) {
        scanParams.FilterExpression = filterExpressions.join(' AND ');
        scanParams.ExpressionAttributeNames = expressionAttributeNames;
        scanParams.ExpressionAttributeValues = expressionAttributeValues;
      }

      const command = new ScanCommand(scanParams);
      const result = await this.docClient.send(command);

      const items = (result.Items as CVP[]) || [];
      
      // Tri par date de création (plus récent en premier)
      items.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());

      // Pagination manuelle
      const total = items.length;
      const totalPages = Math.ceil(total / limit);
      const startIndex = (page - 1) * limit;
      const endIndex = startIndex + limit;
      const paginatedItems = items.slice(startIndex, endIndex);

      return {
        items: paginatedItems,
        pagination: {
          page,
          limit,
          total,
          totalPages,
          hasNext: page < totalPages,
          hasPrevious: page > 1,
        },
      };
    } catch (error) {
      console.error('❌ Erreur liste CVP:', error);
      throw new Error('Erreur lors de la récupération des CVP');
    }
  }

  /**
   * Récupérer les statistiques des CVP
   */
  async getCVPStats(): Promise<CVPStatsResponse> {
    try {
      const command = new ScanCommand({
        TableName: this.tableName,
        ProjectionExpression: '#status',
        ExpressionAttributeNames: {
          '#status': 'status',
        },
      });

      const result = await this.docClient.send(command);
      const items = result.Items || [];

      const stats = {
        total: items.length,
        active: 0,
        draft: 0,
        inactive: 0,
        archived: 0,
      };

      items.forEach((item: any) => {
        switch (item.status) {
          case 'active':
            stats.active++;
            break;
          case 'draft':
            stats.draft++;
            break;
          case 'inactive':
            stats.inactive++;
            break;
          case 'archived':
            stats.archived++;
            break;
        }
      });

      return stats;
    } catch (error) {
      console.error('❌ Erreur stats CVP:', error);
      throw new Error('Erreur lors de la récupération des statistiques');
    }
  }

  /**
   * Valider les données d'une CVP
   */
  private validateCVPData(data: Partial<CreateCVPRequest>, isUpdate = false): void {
    // Validation du titre
    if (!isUpdate || data.title !== undefined) {
      if (!data.title || typeof data.title !== 'string') {
        throw new Error('Le titre est requis');
      }

      const title = data.title.trim();
      if (title.length < CVP_VALIDATION.title.minLength) {
        throw new Error(`Le titre doit contenir au moins ${CVP_VALIDATION.title.minLength} caractères`);
      }

      if (title.length > CVP_VALIDATION.title.maxLength) {
        throw new Error(`Le titre ne peut pas dépasser ${CVP_VALIDATION.title.maxLength} caractères`);
      }
    }

    // Validation du statut
    if (!isUpdate || data.status !== undefined) {
      if (!data.status) {
        throw new Error('Le statut est requis');
      }

      if (!['draft', 'active', 'inactive', 'archived'].includes(data.status)) {
        throw new Error('Statut invalide');
      }
    }

    // Validation de packagedOfferingId (optionnel)
    if (data.packagedOfferingId !== undefined && data.packagedOfferingId !== null) {
      if (typeof data.packagedOfferingId !== 'string' || data.packagedOfferingId.trim() === '') {
        throw new Error('ID d\'offre packagée invalide');
      }
    }
  }
}