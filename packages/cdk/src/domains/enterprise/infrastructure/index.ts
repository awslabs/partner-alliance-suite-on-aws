// ============================================================================
// ENTERPRISE INFRASTRUCTURE - EXPORTS
// ============================================================================

// Repository
export { 
  EnterpriseRepository, 
  createEnterpriseRepository, 
  enterpriseRepository 
} from './enterprise.repository';

// Mappers
export {
  mapEnterpriseToItem,
  mapItemToEnterprise,
  createEnterpriseFromRequest,
  updateEnterpriseFromRequest,
  generatePartitionKey,
  generateSortKey,
  generateQueryKeys,
  validateEnterpriseData,
  sanitizeEnterpriseData,
  extractUserIdFromPK,
  isEnterpriseItem
} from './enterprise-dynamodb.mapper';

// Types
export type {
  EnterpriseDynamoDBItem,
  MappingContext,
  EnterpriseQueryParams,
  EnterpriseUpdateParams,
  EnterpriseValidationResult,
  FieldValidationRule,
  EnterpriseValidationRules,
  EnterpriseTableConfig
} from '../types/enterprise.types';

// Errors
export {
  EnterpriseNotFoundError,
  EnterpriseAlreadyExistsError,
  EnterpriseValidationError,
  AIServiceError
} from '../types/enterprise.types';

// Constants
export { ENTERPRISE_DYNAMODB_CONSTANTS } from '../types/enterprise.types';