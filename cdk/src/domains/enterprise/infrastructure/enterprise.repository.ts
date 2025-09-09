// ============================================================================
// ENTERPRISE REPOSITORY - ACCÈS DONNÉES DYNAMODB
// ============================================================================

import { 
  DynamoDBDocumentClient, 
  GetCommand, 
  PutCommand, 
  UpdateCommand, 
  DeleteCommand,
  QueryCommand 
} from '@aws-sdk/lib-dynamodb';
import { dynamoDbClient } from '../../../shared/infrastructure/dynamodb-client';
import { 
  Enterprise, 
  CreateEnterpriseRequest, 
  UpdateEnterpriseRequest 
} from '../../../shared/types/index';
import { 
  EnterpriseDynamoDBItem,
  EnterpriseQueryParams,
  EnterpriseNotFoundError,
  EnterpriseAlreadyExistsError,
  EnterpriseValidationError
} from '../types/enterprise.types';
import {
  mapEnterpriseToItem,
  mapItemToEnterprise,
  createEnterpriseFromRequest,
  updateEnterpriseFromRequest,
  generateQueryKeys,
  validateEnterpriseData,
  sanitizeEnterpriseData
} from './enterprise-dynamodb.mapper';

// ============================================================================
// ENTERPRISE REPOSITORY CLASS
// ============================================================================

export class EnterpriseRepository {
  private tableName: string;
  private client: DynamoDBDocumentClient;

  constructor(tableName: string) {
    this.tableName = tableName;
    this.client = dynamoDbClient;
  }

  // ============================================================================
  // CRUD OPERATIONS
  // ============================================================================

  /**
   * Récupère l'entreprise d'un utilisateur
   */
  async getEnterprise(userId: string): Promise<Enterprise | null> {
    try {
      const keys = generateQueryKeys(userId);
      
      const command = new GetCommand({
        TableName: this.tableName,
        Key: keys
      });

      const result = await this.client.send(command);
      
      if (!result.Item) {
        return null;
      }

      const item = result.Item as EnterpriseDynamoDBItem;
      return mapItemToEnterprise(item);
      
    } catch (error) {
      console.error('❌ Erreur lors de la récupération de l\'entreprise:', {
        userId,
        tableName: this.tableName,
        error: error instanceof Error ? error.message : error
      });
      throw error;
    }
  }

  /**
   * Crée une nouvelle entreprise pour un utilisateur
   */
  async createEnterprise(
    request: CreateEnterpriseRequest, 
    userId: string
  ): Promise<Enterprise> {
    try {
      // Vérifier qu'aucune entreprise n'existe déjà
      const existingEnterprise = await this.getEnterprise(userId);
      if (existingEnterprise) {
        throw new EnterpriseAlreadyExistsError(userId);
      }

      // Créer l'entreprise
      const enterprise = createEnterpriseFromRequest(request, { userId });
      
      // Valider les données
      const validationErrors = validateEnterpriseData(enterprise);
      if (validationErrors.length > 0) {
        throw new EnterpriseValidationError('validation', validationErrors.join(', '));
      }

      // Nettoyer les données
      const sanitizedEnterprise = sanitizeEnterpriseData(enterprise);
      
      // Mapper vers DynamoDB
      const item = mapEnterpriseToItem(sanitizedEnterprise, userId);

      // Sauvegarder
      const command = new PutCommand({
        TableName: this.tableName,
        Item: item,
        ConditionExpression: 'attribute_not_exists(PK)' // Éviter les doublons
      });

      await this.client.send(command);
      
      console.log('✅ Entreprise créée avec succès:', {
        userId,
        enterpriseId: enterprise.id,
        name: enterprise.name
      });

      return sanitizedEnterprise;
      
    } catch (error) {
      console.error('❌ Erreur lors de la création de l\'entreprise:', {
        userId,
        request,
        tableName: this.tableName,
        error: error instanceof Error ? error.message : error
      });
      throw error;
    }
  }

  /**
   * Met à jour l'entreprise d'un utilisateur
   */
  async updateEnterprise(
    request: UpdateEnterpriseRequest, 
    userId: string
  ): Promise<Enterprise> {
    try {
      // Récupérer l'entreprise existante
      const existingEnterprise = await this.getEnterprise(userId);
      if (!existingEnterprise) {
        throw new EnterpriseNotFoundError(userId);
      }

      // Mettre à jour l'entreprise
      const updatedEnterprise = updateEnterpriseFromRequest(
        existingEnterprise, 
        request, 
        { userId }
      );
      
      // Valider les données
      const validationErrors = validateEnterpriseData(updatedEnterprise);
      if (validationErrors.length > 0) {
        throw new EnterpriseValidationError('validation', validationErrors.join(', '));
      }

      // Nettoyer les données
      const sanitizedEnterprise = sanitizeEnterpriseData(updatedEnterprise);
      
      // Mapper vers DynamoDB
      const item = mapEnterpriseToItem(sanitizedEnterprise, userId);

      // Sauvegarder
      const command = new PutCommand({
        TableName: this.tableName,
        Item: item
      });

      await this.client.send(command);
      
      console.log('✅ Entreprise mise à jour avec succès:', {
        userId,
        enterpriseId: updatedEnterprise.id,
        name: updatedEnterprise.name
      });

      return sanitizedEnterprise;
      
    } catch (error) {
      console.error('❌ Erreur lors de la mise à jour de l\'entreprise:', {
        userId,
        request,
        tableName: this.tableName,
        error: error instanceof Error ? error.message : error
      });
      throw error;
    }
  }

  /**
   * Réinitialise l'entreprise d'un utilisateur (supprime toutes les données)
   */
  async resetEnterprise(userId: string): Promise<void> {
    try {
      // Vérifier que l'entreprise existe
      const existingEnterprise = await this.getEnterprise(userId);
      if (!existingEnterprise) {
        throw new EnterpriseNotFoundError(userId);
      }

      const keys = generateQueryKeys(userId);
      
      const command = new DeleteCommand({
        TableName: this.tableName,
        Key: keys
      });

      await this.client.send(command);
      
      console.log('✅ Entreprise réinitialisée avec succès:', {
        userId,
        enterpriseId: existingEnterprise.id
      });
      
    } catch (error) {
      console.error('❌ Erreur lors de la réinitialisation de l\'entreprise:', {
        userId,
        tableName: this.tableName,
        error: error instanceof Error ? error.message : error
      });
      throw error;
    }
  }

  // ============================================================================
  // QUERY OPERATIONS
  // ============================================================================

  /**
   * Vérifie si un utilisateur a une entreprise configurée
   */
  async checkEnterpriseExists(userId: string): Promise<boolean> {
    try {
      const enterprise = await this.getEnterprise(userId);
      return enterprise !== null;
    } catch (error) {
      console.error('❌ Erreur lors de la vérification de l\'existence de l\'entreprise:', {
        userId,
        error: error instanceof Error ? error.message : error
      });
      return false;
    }
  }

  /**
   * Récupère toutes les entreprises (pour administration)
   * Note: Cette méthode est pour les besoins administratifs uniquement
   */
  async getAllEnterprises(limit?: number): Promise<Enterprise[]> {
    try {
      const command = new QueryCommand({
        TableName: this.tableName,
        IndexName: 'GSI1', // Utilise le GSI1 si configuré
        KeyConditionExpression: 'GSI1PK = :gsi1pk',
        ExpressionAttributeValues: {
          ':gsi1pk': 'ENTERPRISE'
        },
        Limit: limit
      });

      const result = await this.client.send(command);
      
      if (!result.Items || result.Items.length === 0) {
        return [];
      }

      return result.Items
        .map(item => item as EnterpriseDynamoDBItem)
        .map(item => mapItemToEnterprise(item));
        
    } catch (error) {
      console.error('❌ Erreur lors de la récupération de toutes les entreprises:', {
        tableName: this.tableName,
        error: error instanceof Error ? error.message : error
      });
      throw error;
    }
  }

  // ============================================================================
  // UTILITY METHODS
  // ============================================================================

  /**
   * Obtient les statistiques de la table Enterprise
   */
  async getTableStats(): Promise<{ totalEnterprises: number }> {
    try {
      const enterprises = await this.getAllEnterprises();
      return {
        totalEnterprises: enterprises.length
      };
    } catch (error) {
      console.error('❌ Erreur lors de la récupération des statistiques:', {
        tableName: this.tableName,
        error: error instanceof Error ? error.message : error
      });
      return { totalEnterprises: 0 };
    }
  }
}

// ============================================================================
// FACTORY FUNCTION
// ============================================================================

/**
 * Crée une instance du repository Enterprise
 */
export function createEnterpriseRepository(tableName: string): EnterpriseRepository {
  return new EnterpriseRepository(tableName);
}

// ============================================================================
// DEFAULT INSTANCE
// ============================================================================

/**
 * Instance par défaut du repository (utilise la variable d'environnement)
 */
export const enterpriseRepository = createEnterpriseRepository(
  process.env.ENTERPRISE_TABLE_NAME || 'Enterprise'
);