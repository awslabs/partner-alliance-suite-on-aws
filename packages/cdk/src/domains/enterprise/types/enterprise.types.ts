// ============================================================================
// ENTERPRISE DOMAIN - TYPES SPÉCIFIQUES BACKEND
// ============================================================================

import { 
  Enterprise, 
  CreateEnterpriseRequest, 
  UpdateEnterpriseRequest,
  AIPopulateRequest,
  AIPopulateResponse,
  EnterpriseSize
} from '../../../shared/types/index';

// ============================================================================
// DYNAMODB DATA MODEL
// ============================================================================

/**
 * Enterprise DynamoDB Item - Structure de données pour DynamoDB
 * Utilise le pattern PK/SK pour une entreprise unique par utilisateur
 */
export interface EnterpriseDynamoDBItem {
  // Clés DynamoDB
  PK: string;                     // "USER#{userId}"
  SK: string;                     // "ENTERPRISE" (fixe)
  GSI1PK?: string;               // "ENTERPRISE" (pour requêtes globales si nécessaire)
  GSI1SK?: string;               // "USER#{userId}" (pour requêtes globales si nécessaire)
  
  // Données de l'entreprise
  id: string;                    // UUID de l'entreprise
  name: string;                  // Nom de l'entreprise (obligatoire)
  sector?: string;               // Secteur d'activité
  size?: EnterpriseSize;         // Taille de l'entreprise
  revenue?: number;              // Chiffre d'affaires en euros
  revenueCurrency?: string;      // Devise du chiffre d'affaires
  employeeCount?: number;        // Nombre d'employés
  headquarters?: string;         // Siège social
  website?: string;              // Site web
  description?: string;          // Description de l'entreprise
  strategy?: string;             // Stratégie d'entreprise
  
  // Métadonnées IA
  isAIGenerated?: boolean;       // Indique si créé avec l'IA
  aiGeneratedFields?: string[];  // Champs générés par l'IA
  
  // Métadonnées standard
  createdAt: string;             // Date de création (ISO)
  updatedAt: string;             // Date de dernière modification (ISO)
  createdBy: string;             // ID de l'utilisateur créateur
  updatedBy?: string;            // ID du dernier utilisateur modificateur
  
  // Type pour les requêtes
  entityType: 'ENTERPRISE';      // Type d'entité pour les requêtes
}

/**
 * Enterprise Query Parameters - Paramètres pour les requêtes DynamoDB
 */
export interface EnterpriseQueryParams {
  userId: string;                // ID de l'utilisateur
}

/**
 * Enterprise Update Parameters - Paramètres pour les mises à jour DynamoDB
 */
export interface EnterpriseUpdateParams {
  userId: string;                // ID de l'utilisateur
  updateData: Partial<Enterprise>; // Données à mettre à jour
}

// ============================================================================
// MAPPING UTILITIES TYPES
// ============================================================================

/**
 * Mapping Context - Contexte pour les utilitaires de mapping
 */
export interface MappingContext {
  userId: string;                // ID de l'utilisateur pour les clés DynamoDB
  timestamp?: string;            // Timestamp pour les opérations
}

// ============================================================================
// VALIDATION TYPES
// ============================================================================

/**
 * Enterprise Validation Result - Résultat de validation
 */
export interface EnterpriseValidationResult {
  isValid: boolean;
  errors: string[];
  warnings?: string[];
}

/**
 * Field Validation Rule - Règle de validation pour un champ
 */
export interface FieldValidationRule {
  required?: boolean;
  minLength?: number;
  maxLength?: number;
  pattern?: RegExp;
  min?: number;
  max?: number;
  customValidator?: (value: any) => boolean;
  errorMessage?: string;
}

/**
 * Enterprise Validation Rules - Règles de validation pour Enterprise
 */
export interface EnterpriseValidationRules {
  name: FieldValidationRule;
  sector?: FieldValidationRule;
  website?: FieldValidationRule;
  description?: FieldValidationRule;
  revenue?: FieldValidationRule;
  employeeCount?: FieldValidationRule;
  headquarters?: FieldValidationRule;
}

// ============================================================================
// ERROR TYPES
// ============================================================================

/**
 * Enterprise Domain Errors - Erreurs spécifiques au domaine Enterprise
 */
export class EnterpriseNotFoundError extends Error {
  constructor(userId: string) {
    super(`No enterprise configured for user ${userId}`);
    this.name = 'EnterpriseNotFoundError';
  }
}

export class EnterpriseAlreadyExistsError extends Error {
  constructor(userId: string) {
    super(`Enterprise already exists for user ${userId}`);
    this.name = 'EnterpriseAlreadyExistsError';
  }
}

export class EnterpriseValidationError extends Error {
  constructor(field: string, message: string) {
    super(`Validation error for field '${field}': ${message}`);
    this.name = 'EnterpriseValidationError';
  }
}

export class AIServiceError extends Error {
  constructor(message: string, public readonly cause?: Error) {
    super(`AI service error: ${message}`);
    this.name = 'AIServiceError';
  }
}

// ============================================================================
// CONSTANTS
// ============================================================================

/**
 * DynamoDB Constants - Constantes pour DynamoDB
 */
export const ENTERPRISE_DYNAMODB_CONSTANTS = {
  // Préfixes des clés
  USER_PREFIX: 'USER#',
  ENTERPRISE_SK: 'ENTERPRISE',
  GSI1_PK: 'ENTERPRISE',
  
  // Type d'entité
  ENTITY_TYPE: 'ENTERPRISE' as const,
  
  // Limites
  MAX_NAME_LENGTH: 200,
  MAX_DESCRIPTION_LENGTH: 1000,
  MAX_SECTOR_LENGTH: 100,
  MAX_HEADQUARTERS_LENGTH: 500,
  MAX_REVENUE: 999999999999, // 999 milliards
  MAX_EMPLOYEES: 10000000,   // 10 millions
  
  // Devise par défaut
  DEFAULT_CURRENCY: 'EUR'
} as const;

/**
 * Table Configuration - Configuration de la table DynamoDB
 */
export interface EnterpriseTableConfig {
  tableName: string;
  partitionKey: string;          // 'PK'
  sortKey: string;               // 'SK'
  gsi1Name?: string;             // Nom du GSI1 si nécessaire
  gsi1PartitionKey?: string;     // 'GSI1PK'
  gsi1SortKey?: string;          // 'GSI1SK'
}

// ============================================================================
// EXPORT ALL TYPES
// ============================================================================

export type {
  Enterprise,
  CreateEnterpriseRequest,
  UpdateEnterpriseRequest,
  AIPopulateRequest,
  AIPopulateResponse,
  EnterpriseSize
};