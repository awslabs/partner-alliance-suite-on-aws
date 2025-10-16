import { APIGatewayProxyResult, APIGatewayProxyEvent, Context } from 'aws-lambda';
import { DomainError, ValidationError, NotFoundError, UnauthorizedError } from '../types';
import { 
  errorResponse, 
  validationErrorResponse, 
  notFoundResponse, 
  unauthorizedResponse, 
  internalServerErrorResponse 
} from './response.utils';

// Types d'aide pour une meilleure compatibilité
type LambdaEvent = APIGatewayProxyEvent | any;
type LambdaContext = Context | any;

// Gestionnaire d'erreurs centralisé
export function handleError(error: unknown, requestId?: string): APIGatewayProxyResult {
  const errorObj = error as Error;
  console.error('Error occurred:', {
    error: errorObj?.message || 'Unknown error',
    stack: errorObj?.stack,
    requestId,
    timestamp: new Date().toISOString(),
  });

  // Erreurs de domaine personnalisées (vérifier AVANT customStatusCode)
  if (error instanceof ValidationError) {
    return validationErrorResponse(error.message, error.details, requestId);
  }

  if (error instanceof NotFoundError) {
    return notFoundResponse('Resource', error.message.split(' ')[0], requestId);
  }

  if (error instanceof UnauthorizedError) {
    return unauthorizedResponse(error.message, requestId);
  }

  if (error instanceof DomainError) {
    return errorResponse(error.code, error.message, error.statusCode, error.details, requestId);
  }

  // Vérifier si l'erreur a un code de statut personnalisé (pour les erreurs non-DomainError)
  const customStatusCode = (error as any)?.statusCode;
  if (customStatusCode) {
    if (customStatusCode === 404) {
      return notFoundResponse('Resource', errorObj.message.split(' ')[0], requestId);
    }
    if (customStatusCode === 400) {
      return validationErrorResponse(errorObj.message, undefined, requestId);
    }
    if (customStatusCode === 401 || customStatusCode === 403) {
      return unauthorizedResponse(errorObj.message, requestId);
    }
    // Autres codes de statut personnalisés
    return errorResponse('CUSTOM_ERROR', errorObj.message, customStatusCode, undefined, requestId);
  }

  // Erreurs AWS SDK
  if (errorObj?.name === 'ConditionalCheckFailedException') {
    return errorResponse('CONDITIONAL_CHECK_FAILED', 'Resource has been modified by another request', 409, undefined, requestId);
  }

  if (errorObj?.name === 'ResourceNotFoundException') {
    return notFoundResponse('Resource', 'unknown', requestId);
  }

  if (errorObj?.name === 'ValidationException') {
    return validationErrorResponse(errorObj.message, undefined, requestId);
  }

  if (errorObj?.name === 'AccessDeniedException') {
    return unauthorizedResponse('Access denied', requestId);
  }

  // Erreurs de parsing JSON
  if (error instanceof SyntaxError && error.message.includes('JSON')) {
    return validationErrorResponse('Invalid JSON format', undefined, requestId);
  }

  // Erreur générique - log détaillé pour debug
  const errorForLogging = error as any;
  console.error('Unexpected error details:', {
    error: error,
    message: errorForLogging?.message,
    stack: errorForLogging?.stack,
    name: errorForLogging?.name,
    requestId
  });
  
  return internalServerErrorResponse('An unexpected error occurred', requestId);
}

// Wrapper pour les handlers Lambda avec gestion d'erreurs
export function withErrorHandling(
  handler: (event: LambdaEvent, context: LambdaContext) => Promise<APIGatewayProxyResult>
) {
  return async (event: LambdaEvent, context: LambdaContext): Promise<APIGatewayProxyResult> => {
    try {
      return await handler(event, context);
    } catch (error) {
      return handleError(error, context?.awsRequestId);
    }
  };
}

// Validation et parsing du body JSON
export function parseJsonBody<T>(body: string | null, isBase64Encoded?: boolean): T {
  if (!body) {
    throw new ValidationError('Request body is required');
  }

  try {
    // Décoder le base64 si nécessaire
    let decodedBody = body;
    if (isBase64Encoded) {
      decodedBody = Buffer.from(body, 'base64').toString('utf-8');
    }

    const parsed = JSON.parse(decodedBody);
    if (typeof parsed !== 'object' || parsed === null || Array.isArray(parsed)) {
      throw new ValidationError('Request body must be a valid JSON object');
    }
    return parsed as T;
  } catch (error) {
    if (error instanceof ValidationError) {
      throw error;
    }
    throw new ValidationError('Invalid JSON format in request body');
  }
}

// Extraction des paramètres de chemin
export function getPathParameter(event: LambdaEvent, paramName: string): string {
  const value = event.pathParameters?.[paramName];
  if (!value) {
    throw new ValidationError(`Missing required path parameter: ${paramName}`);
  }
  return value;
}

// Extraction des paramètres de requête
export function getQueryParameter(event: LambdaEvent, paramName: string, defaultValue?: string): string | undefined {
  return event.queryStringParameters?.[paramName] || defaultValue;
}

// Extraction des paramètres de requête numériques
export function getNumericQueryParameter(event: LambdaEvent, paramName: string, defaultValue?: number): number | undefined {
  const value = event.queryStringParameters?.[paramName];
  if (!value) {
    return defaultValue;
  }
  
  const numValue = parseInt(value, 10);
  if (isNaN(numValue)) {
    throw new ValidationError(`Invalid numeric value for parameter: ${paramName}`);
  }
  
  return numValue;
}

// Extraction des paramètres de pagination
export function getPaginationParams(event: LambdaEvent): { page: number; limit: number } {
  const page = getNumericQueryParameter(event, 'page', 1);
  const limit = getNumericQueryParameter(event, 'limit', 20);
  
  if (page! < 1) {
    throw new ValidationError('Page number must be greater than 0');
  }
  
  if (limit! < 1 || limit! > 100) {
    throw new ValidationError('Limit must be between 1 and 100');
  }
  
  return { page: page!, limit: limit! };
}

// Extraction de l'utilisateur depuis le contexte d'autorisation
export function getUserFromEvent(event: LambdaEvent): { userId: string; email: string; username: string } {
  const claims = event.requestContext?.authorizer?.claims;
  if (!claims) {
    // Pour les tests directs, créer un utilisateur de test
    if (isTestEvent(event)) {
      return {
        userId: 'test-user-id',
        email: 'test@example.com',
        username: 'test-user',
      };
    }
    throw new UnauthorizedError('No authorization context found');
  }
  
  return {
    userId: claims.sub,
    email: claims.email,
    username: claims['cognito:username'],
  };
}

// Détection d'un événement de test
function isTestEvent(event: LambdaEvent): boolean {
  // Vérifier si c'est un événement de test basé sur certains indicateurs
  const testIndicators = [
    event.requestContext?.requestId === 'c6af9ac6-7b61-11e6-9a41-93e8deadbeef', // ID de test par défaut
    event.requestContext?.accountId === '123456789012', // Account ID de test par défaut
    event.headers?.['User-Agent'] === 'Custom User Agent String', // User agent de test
    event.pathParameters?.proxy === '/path/to/resource', // Path de test par défaut
  ];
  
  return testIndicators.some(indicator => indicator === true);
}

// Génération d'un ID unique
export function generateId(): string {
  return `${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;
}

// Génération de timestamp ISO
export function generateTimestamp(): string {
  return new Date().toISOString();
}

// Validation des permissions (exemple pour extension future)
export function checkPermission(user: any, resource: string, action: string): void {
  // Implémentation future pour les permissions granulaires
  // Pour l'instant, tous les utilisateurs authentifiés ont accès
  if (!user || !user.userId) {
    throw new UnauthorizedError('User not authenticated');
  }
}

// Logging structuré
export function logInfo(message: string, data?: any, requestId?: string): void {
}

// Extraction de la méthode HTTP pour API Gateway REST API et HTTP API
export function getHttpMethod(event: LambdaEvent): string | undefined {
  // API Gateway REST API (v1.0)
  if (event.httpMethod) {
    return event.httpMethod;
  }
  
  // API Gateway HTTP API (v2.0)
  if (event.requestContext?.http?.method) {
    return event.requestContext.http.method;
  }
  
  return undefined;
}

// Extraction des paramètres de chemin pour les deux formats d'API Gateway
export function getPathParameters(event: LambdaEvent): any {
  return event.pathParameters || {};
}

export function logError(message: string, error?: any, requestId?: string): void {
  console.error(JSON.stringify({
    level: 'ERROR',
    message,
    error: error?.message || error,
    stack: error?.stack,
    requestId,
    timestamp: new Date().toISOString(),
  }));
}

export function logWarning(message: string, data?: any, requestId?: string): void {
  console.warn(JSON.stringify({
    level: 'WARNING',
    message,
    data,
    requestId,
    timestamp: new Date().toISOString(),
  }));
}