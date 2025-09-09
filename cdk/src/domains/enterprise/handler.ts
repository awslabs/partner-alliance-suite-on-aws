// ============================================================================
// ENTERPRISE HANDLER - HANDLER PRINCIPAL POUR LE DOMAINE ENTERPRISE
// ============================================================================

import { APIGatewayProxyEvent, APIGatewayProxyResult, Context } from 'aws-lambda';
import {
  Enterprise,
  CreateEnterpriseRequest,
  UpdateEnterpriseRequest,
  AIPopulateRequest,
  AIPopulateResponse
} from '../../shared/types/index';
import {
  successResponse,
  noContentResponse,
  methodNotAllowedResponse,
  corsResponse,
  validationErrorResponse,
  notFoundResponse,
  internalServerErrorResponse
} from '../../shared/utils/response.utils';
import {
  withErrorHandling,
  parseJsonBody,
  getUserFromEvent,
  logInfo,
  logError,
  getHttpMethod
} from '../../shared/utils/error.utils';
import { enterpriseService } from './services/enterprise.service';
import { enterpriseAIService } from './services/enterprise-ai.service';
import {
  EnterpriseNotFoundError,
  EnterpriseValidationError,
  AIServiceError
} from './types/enterprise.types';

// ============================================================================
// ROUTE HANDLERS
// ============================================================================

/**
 * GET /enterprise - Récupère l'entreprise configurée pour l'utilisateur
 */
async function getEnterprise(event: APIGatewayProxyEvent, context: Context): Promise<APIGatewayProxyResult> {
  const user = getUserFromEvent(event);
  
  logInfo('Getting enterprise for user', { userId: user.userId }, context.awsRequestId);
  
  try {
    const enterprise = await enterpriseService.getEnterprise(user.userId);
    
    if (!enterprise) {
      logInfo('No enterprise found for user', { userId: user.userId }, context.awsRequestId);
      return notFoundResponse('Enterprise', user.userId, context.awsRequestId);
    }
    
    logInfo('Enterprise retrieved successfully', {
      userId: user.userId,
      enterpriseId: enterprise.id,
      name: enterprise.name
    }, context.awsRequestId);
    
    return successResponse(enterprise, 200, context.awsRequestId);
    
  } catch (error) {
    logError('Error getting enterprise', error, context.awsRequestId);
    
    if (error instanceof EnterpriseValidationError) {
      return validationErrorResponse(error.message, undefined, context.awsRequestId);
    }
    
    return internalServerErrorResponse('Failed to retrieve enterprise', context.awsRequestId);
  }
}

/**
 * PUT /enterprise - Crée ou met à jour l'entreprise de l'utilisateur
 */
async function updateEnterprise(event: APIGatewayProxyEvent, context: Context): Promise<APIGatewayProxyResult> {
  const user = getUserFromEvent(event);
  
  logInfo('Creating or updating enterprise for user', { userId: user.userId }, context.awsRequestId);
  
  try {
    const data = parseJsonBody<CreateEnterpriseRequest | UpdateEnterpriseRequest>(
      event.body, 
      event.isBase64Encoded
    );
    
    logInfo('Enterprise data received', {
      userId: user.userId,
      hasName: !!data.name,
      hasSector: !!data.sector,
      hasSize: !!data.size
    }, context.awsRequestId);
    
    const enterprise = await enterpriseService.createOrUpdateEnterprise(data, user.userId);
    
    logInfo('Enterprise created/updated successfully', {
      userId: user.userId,
      enterpriseId: enterprise.id,
      name: enterprise.name,
      isNew: !enterprise.updatedAt || enterprise.createdAt === enterprise.updatedAt
    }, context.awsRequestId);
    
    // Retourner 201 pour création, 200 pour mise à jour
    const statusCode = !enterprise.updatedAt || enterprise.createdAt === enterprise.updatedAt ? 201 : 200;
    return successResponse(enterprise, statusCode, context.awsRequestId);
    
  } catch (error) {
    logError('Error creating/updating enterprise', error, context.awsRequestId);
    
    if (error instanceof EnterpriseValidationError) {
      return validationErrorResponse(error.message, undefined, context.awsRequestId);
    }
    
    return internalServerErrorResponse('Failed to create or update enterprise', context.awsRequestId);
  }
}

/**
 * DELETE /enterprise - Réinitialise l'entreprise de l'utilisateur
 */
async function resetEnterprise(event: APIGatewayProxyEvent, context: Context): Promise<APIGatewayProxyResult> {
  const user = getUserFromEvent(event);
  
  logInfo('Resetting enterprise for user', { userId: user.userId }, context.awsRequestId);
  
  try {
    await enterpriseService.resetEnterprise(user.userId);
    
    logInfo('Enterprise reset successfully', { userId: user.userId }, context.awsRequestId);
    
    return noContentResponse();
    
  } catch (error) {
    logError('Error resetting enterprise', error, context.awsRequestId);
    
    if (error instanceof EnterpriseNotFoundError) {
      return notFoundResponse('Enterprise', user.userId, context.awsRequestId);
    }
    
    if (error instanceof EnterpriseValidationError) {
      return validationErrorResponse(error.message, undefined, context.awsRequestId);
    }
    
    return internalServerErrorResponse('Failed to reset enterprise', context.awsRequestId);
  }
}

/**
 * POST /enterprise/ai-populate - Pré-peuple les données d'entreprise avec l'IA
 */
async function aiPopulateEnterprise(event: APIGatewayProxyEvent, context: Context): Promise<APIGatewayProxyResult> {
  const user = getUserFromEvent(event);
  
  logInfo('AI populate enterprise for user', { userId: user.userId }, context.awsRequestId);
  
  try {
    const data = parseJsonBody<AIPopulateRequest>(event.body, event.isBase64Encoded);
    
    if (!data.companyName || typeof data.companyName !== 'string' || data.companyName.trim().length === 0) {
      return validationErrorResponse('Company name is required and must be a non-empty string', undefined, context.awsRequestId);
    }
    
    logInfo('AI populate request received', {
      userId: user.userId,
      companyName: data.companyName
    }, context.awsRequestId);
    
    const result = await enterpriseAIService.populateEnterpriseData(data.companyName);
    
    logInfo('AI populate completed', {
      userId: user.userId,
      companyName: data.companyName,
      success: result.success,
      fieldsPopulated: result.fieldsPopulated?.length || 0
    }, context.awsRequestId);
    
    return successResponse(result, 200, context.awsRequestId);
    
  } catch (error) {
    logError('Error during AI populate', error, context.awsRequestId);
    
    if (error instanceof AIServiceError) {
      // Retourner l'erreur IA comme réponse de succès avec success: false
      const aiErrorResponse: AIPopulateResponse = {
        success: false,
        error: error.message.replace(/^AI service error: /, '')
      };
      return successResponse(aiErrorResponse, 200, context.awsRequestId);
    }
    
    if (error instanceof EnterpriseValidationError) {
      return validationErrorResponse(error.message, undefined, context.awsRequestId);
    }
    
    // En cas d'erreur technique, retourner une réponse IA avec erreur générique
    const genericErrorResponse: AIPopulateResponse = {
      success: false,
      error: 'Service d\'IA temporairement indisponible'
    };
    return successResponse(genericErrorResponse, 200, context.awsRequestId);
  }
}

/**
 * GET /enterprise/exists - Vérifie si l'utilisateur a une entreprise configurée
 */
async function checkEnterpriseExists(event: APIGatewayProxyEvent, context: Context): Promise<APIGatewayProxyResult> {
  const user = getUserFromEvent(event);
  
  logInfo('Checking enterprise existence for user', { userId: user.userId }, context.awsRequestId);
  
  try {
    const exists = await enterpriseService.checkEnterpriseExists(user.userId);
    
    logInfo('Enterprise existence check completed', {
      userId: user.userId,
      exists
    }, context.awsRequestId);
    
    return successResponse({ exists }, 200, context.awsRequestId);
    
  } catch (error) {
    logError('Error checking enterprise existence', error, context.awsRequestId);
    
    if (error instanceof EnterpriseValidationError) {
      return validationErrorResponse(error.message, undefined, context.awsRequestId);
    }
    
    // En cas d'erreur, considérer que l'entreprise n'existe pas
    return successResponse({ exists: false }, 200, context.awsRequestId);
  }
}

// ============================================================================
// HANDLER PRINCIPAL
// ============================================================================

/**
 * Handler principal pour le domaine Enterprise
 * Gère toutes les routes liées aux entreprises
 */
export const handler = withErrorHandling(async (event: APIGatewayProxyEvent, context: Context): Promise<APIGatewayProxyResult> => {
  const method = getHttpMethod(event);
  const path = event.path;
  
  logInfo('Enterprise handler invoked', { method, path }, context.awsRequestId);
  
  // Gestion CORS
  if (method === 'OPTIONS') {
    return corsResponse();
  }
  
  // Routes principales
  if (path === '/enterprise') {
    switch (method) {
      case 'GET':
        return await getEnterprise(event, context);
      case 'PUT':
        return await updateEnterprise(event, context);
      case 'DELETE':
        return await resetEnterprise(event, context);
      default:
        return methodNotAllowedResponse(method!, context.awsRequestId);
    }
  }
  
  // Route de pré-peuplement IA
  if (path === '/enterprise/ai-populate') {
    switch (method) {
      case 'POST':
        return await aiPopulateEnterprise(event, context);
      default:
        return methodNotAllowedResponse(method!, context.awsRequestId);
    }
  }
  
  // Route de vérification d'existence
  if (path === '/enterprise/exists') {
    switch (method) {
      case 'GET':
        return await checkEnterpriseExists(event, context);
      default:
        return methodNotAllowedResponse(method!, context.awsRequestId);
    }
  }
  
  logInfo('No matching route found', { method, path }, context.awsRequestId);
  return methodNotAllowedResponse(method!, context.awsRequestId);
});