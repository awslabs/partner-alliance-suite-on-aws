// ============================================================================
// ENTERPRISE DYNAMODB MAPPER - UTILITAIRES DE MAPPING
// ============================================================================

import { randomUUID } from 'crypto';
import { 
  Enterprise, 
  CreateEnterpriseRequest, 
  UpdateEnterpriseRequest 
} from '../../../shared/types/index';
import { 
  EnterpriseDynamoDBItem, 
  MappingContext,
  ENTERPRISE_DYNAMODB_CONSTANTS 
} from '../types/enterprise.types';

// ============================================================================
// MAPPING FUNCTIONS
// ============================================================================

/**
 * Convertit une Enterprise en EnterpriseDynamoDBItem pour le stockage
 */
export function mapEnterpriseToItem(
  enterprise: Enterprise, 
  userId: string
): EnterpriseDynamoDBItem {
  return {
    // Clés DynamoDB
    PK: `${ENTERPRISE_DYNAMODB_CONSTANTS.USER_PREFIX}${userId}`,
    SK: ENTERPRISE_DYNAMODB_CONSTANTS.ENTERPRISE_SK,
    GSI1PK: ENTERPRISE_DYNAMODB_CONSTANTS.GSI1_PK,
    GSI1SK: `${ENTERPRISE_DYNAMODB_CONSTANTS.USER_PREFIX}${userId}`,
    
    // Données de l'entreprise
    id: enterprise.id,
    name: enterprise.name,
    sector: enterprise.sector,
    size: enterprise.size,
    revenue: enterprise.revenue,
    revenueCurrency: enterprise.revenueCurrency || ENTERPRISE_DYNAMODB_CONSTANTS.DEFAULT_CURRENCY,
    employeeCount: enterprise.employeeCount,
    headquarters: enterprise.headquarters,
    website: enterprise.website,
    description: enterprise.description,
    strategy: enterprise.strategy,
    
    // Métadonnées IA
    isAIGenerated: enterprise.isAIGenerated,
    aiGeneratedFields: enterprise.aiGeneratedFields,
    
    // Métadonnées standard
    createdAt: enterprise.createdAt,
    updatedAt: enterprise.updatedAt,
    createdBy: enterprise.createdBy || userId,
    updatedBy: enterprise.updatedBy,
    
    // Type d'entité
    entityType: ENTERPRISE_DYNAMODB_CONSTANTS.ENTITY_TYPE
  };
}

/**
 * Convertit un EnterpriseDynamoDBItem en Enterprise pour l'API
 */
export function mapItemToEnterprise(item: EnterpriseDynamoDBItem): Enterprise {
  return {
    id: item.id,
    name: item.name,
    sector: item.sector,
    size: item.size,
    revenue: item.revenue,
    revenueCurrency: item.revenueCurrency,
    employeeCount: item.employeeCount,
    headquarters: item.headquarters,
    website: item.website,
    description: item.description,
    strategy: item.strategy,
    isAIGenerated: item.isAIGenerated,
    aiGeneratedFields: item.aiGeneratedFields,
    createdAt: item.createdAt,
    updatedAt: item.updatedAt,
    createdBy: item.createdBy,
    updatedBy: item.updatedBy
  };
}

/**
 * Crée une nouvelle Enterprise à partir d'une CreateEnterpriseRequest
 */
export function createEnterpriseFromRequest(
  request: CreateEnterpriseRequest,
  context: MappingContext
): Enterprise {
  const now = context.timestamp || new Date().toISOString();
  
  return {
    id: randomUUID(),
    name: request.name,
    sector: request.sector,
    size: request.size,
    revenue: request.revenue,
    revenueCurrency: request.revenueCurrency || ENTERPRISE_DYNAMODB_CONSTANTS.DEFAULT_CURRENCY,
    employeeCount: request.employeeCount,
    headquarters: request.headquarters,
    website: request.website,
    description: request.description,
    strategy: request.strategy,
    isAIGenerated: false, // Par défaut, pas généré par IA
    aiGeneratedFields: [],
    createdAt: now,
    updatedAt: now,
    createdBy: context.userId,
    updatedBy: context.userId
  };
}

/**
 * Met à jour une Enterprise existante avec les données d'une UpdateEnterpriseRequest
 */
export function updateEnterpriseFromRequest(
  existingEnterprise: Enterprise,
  request: UpdateEnterpriseRequest,
  context: MappingContext
): Enterprise {
  const now = context.timestamp || new Date().toISOString();
  
  // Créer une copie de l'entreprise existante
  const updatedEnterprise: Enterprise = {
    ...existingEnterprise,
    updatedAt: now,
    updatedBy: context.userId
  };
  
  // Appliquer les mises à jour seulement pour les champs définis
  if (request.name !== undefined) {
    updatedEnterprise.name = request.name;
  }
  
  if (request.sector !== undefined) {
    updatedEnterprise.sector = request.sector;
  }
  
  if (request.size !== undefined) {
    updatedEnterprise.size = request.size;
  }
  
  if (request.revenue !== undefined) {
    updatedEnterprise.revenue = request.revenue;
  }
  
  if (request.revenueCurrency !== undefined) {
    updatedEnterprise.revenueCurrency = request.revenueCurrency;
  }
  
  if (request.employeeCount !== undefined) {
    updatedEnterprise.employeeCount = request.employeeCount;
  }
  
  if (request.headquarters !== undefined) {
    updatedEnterprise.headquarters = request.headquarters;
  }
  
  if (request.website !== undefined) {
    updatedEnterprise.website = request.website;
  }
  
  if (request.description !== undefined) {
    updatedEnterprise.description = request.description;
  }
  
  if (request.strategy !== undefined) {
    updatedEnterprise.strategy = request.strategy;
  }
  
  return updatedEnterprise;
}

// ============================================================================
// KEY GENERATION UTILITIES
// ============================================================================

/**
 * Génère la clé de partition pour un utilisateur
 */
export function generatePartitionKey(userId: string): string {
  return `${ENTERPRISE_DYNAMODB_CONSTANTS.USER_PREFIX}${userId}`;
}

/**
 * Génère la clé de tri pour Enterprise (toujours la même)
 */
export function generateSortKey(): string {
  return ENTERPRISE_DYNAMODB_CONSTANTS.ENTERPRISE_SK;
}

/**
 * Génère les clés pour une requête DynamoDB
 */
export function generateQueryKeys(userId: string) {
  return {
    PK: generatePartitionKey(userId),
    SK: generateSortKey()
  };
}

// ============================================================================
// VALIDATION UTILITIES
// ============================================================================

/**
 * Valide les données d'une Enterprise avant le stockage
 */
export function validateEnterpriseData(enterprise: Partial<Enterprise>): string[] {
  const errors: string[] = [];
  
  // Validation du nom (obligatoire)
  if (!enterprise.name || enterprise.name.trim().length === 0) {
    errors.push('Le nom de l\'entreprise est obligatoire');
  } else if (enterprise.name.length > ENTERPRISE_DYNAMODB_CONSTANTS.MAX_NAME_LENGTH) {
    errors.push(`Le nom de l'entreprise ne peut pas dépasser ${ENTERPRISE_DYNAMODB_CONSTANTS.MAX_NAME_LENGTH} caractères`);
  }
  
  // Validation du secteur
  if (enterprise.sector && enterprise.sector.length > ENTERPRISE_DYNAMODB_CONSTANTS.MAX_SECTOR_LENGTH) {
    errors.push(`Le secteur ne peut pas dépasser ${ENTERPRISE_DYNAMODB_CONSTANTS.MAX_SECTOR_LENGTH} caractères`);
  }
  
  // Validation de la description
  if (enterprise.description && enterprise.description.length > ENTERPRISE_DYNAMODB_CONSTANTS.MAX_DESCRIPTION_LENGTH) {
    errors.push(`La description ne peut pas dépasser ${ENTERPRISE_DYNAMODB_CONSTANTS.MAX_DESCRIPTION_LENGTH} caractères`);
  }
  
  // Validation de la stratégie
  if (enterprise.strategy && enterprise.strategy.length > ENTERPRISE_DYNAMODB_CONSTANTS.MAX_DESCRIPTION_LENGTH) {
    errors.push(`La stratégie ne peut pas dépasser ${ENTERPRISE_DYNAMODB_CONSTANTS.MAX_DESCRIPTION_LENGTH} caractères`);
  }
  
  // Validation du siège social
  if (enterprise.headquarters && enterprise.headquarters.length > ENTERPRISE_DYNAMODB_CONSTANTS.MAX_HEADQUARTERS_LENGTH) {
    errors.push(`Le siège social ne peut pas dépasser ${ENTERPRISE_DYNAMODB_CONSTANTS.MAX_HEADQUARTERS_LENGTH} caractères`);
  }
  
  // Validation du chiffre d'affaires
  if (enterprise.revenue !== undefined) {
    if (enterprise.revenue < 0) {
      errors.push('Le chiffre d\'affaires ne peut pas être négatif');
    } else if (enterprise.revenue > ENTERPRISE_DYNAMODB_CONSTANTS.MAX_REVENUE) {
      errors.push(`Le chiffre d'affaires ne peut pas dépasser ${ENTERPRISE_DYNAMODB_CONSTANTS.MAX_REVENUE}`);
    }
  }
  
  // Validation du nombre d'employés
  if (enterprise.employeeCount !== undefined) {
    if (enterprise.employeeCount < 1) {
      errors.push('Le nombre d\'employés doit être au moins 1');
    } else if (enterprise.employeeCount > ENTERPRISE_DYNAMODB_CONSTANTS.MAX_EMPLOYEES) {
      errors.push(`Le nombre d'employés ne peut pas dépasser ${ENTERPRISE_DYNAMODB_CONSTANTS.MAX_EMPLOYEES}`);
    }
  }
  
  // Validation du site web
  if (enterprise.website) {
    try {
      new URL(enterprise.website);
      if (!enterprise.website.startsWith('http://') && !enterprise.website.startsWith('https://')) {
        errors.push('L\'URL du site web doit commencer par http:// ou https://');
      }
    } catch {
      errors.push('L\'URL du site web n\'est pas valide');
    }
  }
  
  return errors;
}

/**
 * Nettoie les données avant le stockage DynamoDB
 */
export function sanitizeEnterpriseData(enterprise: Enterprise): Enterprise {
  return {
    ...enterprise,
    name: enterprise.name.trim(),
    sector: enterprise.sector?.trim(),
    description: enterprise.description?.trim(),
    strategy: enterprise.strategy?.trim(),
    headquarters: enterprise.headquarters?.trim(),
    website: enterprise.website?.trim(),
    // Supprimer les champs undefined pour éviter les problèmes DynamoDB
    ...(enterprise.sector === undefined && { sector: undefined }),
    ...(enterprise.size === undefined && { size: undefined }),
    ...(enterprise.revenue === undefined && { revenue: undefined }),
    ...(enterprise.revenueCurrency === undefined && { revenueCurrency: undefined }),
    ...(enterprise.employeeCount === undefined && { employeeCount: undefined }),
    ...(enterprise.headquarters === undefined && { headquarters: undefined }),
    ...(enterprise.website === undefined && { website: undefined }),
    ...(enterprise.description === undefined && { description: undefined }),
    ...(enterprise.strategy === undefined && { strategy: undefined }),
    ...(enterprise.isAIGenerated === undefined && { isAIGenerated: undefined }),
    ...(enterprise.aiGeneratedFields === undefined && { aiGeneratedFields: undefined })
  };
}

// ============================================================================
// UTILITY FUNCTIONS
// ============================================================================

/**
 * Extrait l'ID utilisateur d'une clé de partition
 */
export function extractUserIdFromPK(partitionKey: string): string {
  return partitionKey.replace(ENTERPRISE_DYNAMODB_CONSTANTS.USER_PREFIX, '');
}

/**
 * Vérifie si un item DynamoDB est une Enterprise
 */
export function isEnterpriseItem(item: any): item is EnterpriseDynamoDBItem {
  return !!(item && 
         item.entityType === ENTERPRISE_DYNAMODB_CONSTANTS.ENTITY_TYPE &&
         item.SK === ENTERPRISE_DYNAMODB_CONSTANTS.ENTERPRISE_SK &&
         typeof item.name === 'string');
}