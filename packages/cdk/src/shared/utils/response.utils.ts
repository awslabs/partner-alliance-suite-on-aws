import { APIGatewayProxyResult } from 'aws-lambda';
import { ApiResponse, PaginatedResponse } from '../types';

// Headers CORS par défaut
// Note: Access-Control-Allow-Credentials n'est pas inclus car nous utilisons '*' pour l'origine
// Inclure ce header avec une valeur 'false' (string) peut causer des problèmes CORS
const DEFAULT_HEADERS = {
  'Content-Type': 'application/json',
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'Content-Type,X-Amz-Date,Authorization,X-Api-Key,X-Amz-Security-Token,Accept,Origin,Referer,User-Agent,Access-Control-Request-Method,Access-Control-Request-Headers',
  'Access-Control-Allow-Methods': 'GET,POST,PUT,DELETE,OPTIONS,PATCH',
};

// Métadonnées par défaut
function getMetadata(requestId?: string): ApiResponse<unknown>['metadata'] {
  return {
    timestamp: new Date().toISOString(),
    requestId: requestId || 'unknown',
    version: '1.0.0',
  };
}

// Réponse de succès
export function successResponse<T>(
  data: T,
  statusCode: number = 200,
  requestId?: string
): APIGatewayProxyResult {
  const response: ApiResponse<T> = {
    success: true,
    data,
    metadata: getMetadata(requestId),
  };

  return {
    statusCode,
    headers: DEFAULT_HEADERS,
    body: JSON.stringify(response),
  };
}

// Réponse de succès avec pagination
export function paginatedResponse<T>(
  data: T[],
  pagination: PaginatedResponse<T>['pagination'],
  statusCode: number = 200,
  requestId?: string
): APIGatewayProxyResult {
  const response: PaginatedResponse<T> = {
    success: true,
    data,
    pagination,
    metadata: getMetadata(requestId),
  };

  return {
    statusCode,
    headers: DEFAULT_HEADERS,
    body: JSON.stringify(response),
  };
}

// Réponse d'erreur
export function errorResponse(
  code: string,
  message: string,
  statusCode: number = 400,
  details?: unknown,
  requestId?: string
): APIGatewayProxyResult {
  const error: any = {
    code,
    message,
  };
  
  // Only include details if it's defined
  if (details !== undefined) {
    error.details = details;
  }
  
  const response: ApiResponse<null> = {
    success: false,
    error,
    metadata: getMetadata(requestId),
  };

  return {
    statusCode,
    headers: DEFAULT_HEADERS,
    body: JSON.stringify(response),
  };
}

// Réponse pour les erreurs de validation
export function validationErrorResponse(
  message: string,
  details?: unknown,
  requestId?: string
): APIGatewayProxyResult {
  return errorResponse('VALIDATION_ERROR', message, 400, details, requestId);
}

// Réponse pour les ressources non trouvées
export function notFoundResponse(
  resource: string,
  id: string,
  requestId?: string
): APIGatewayProxyResult {
  return errorResponse(
    'NOT_FOUND',
    `${resource} with id ${id} not found`,
    404,
    { resource, id },
    requestId
  );
}

// Réponse pour les erreurs d'autorisation
export function unauthorizedResponse(
  message: string = 'Unauthorized',
  requestId?: string
): APIGatewayProxyResult {
  return errorResponse('UNAUTHORIZED', message, 401, undefined, requestId);
}

// Réponse pour les erreurs internes du serveur
export function internalServerErrorResponse(
  message: string = 'Internal server error',
  requestId?: string
): APIGatewayProxyResult {
  return errorResponse('INTERNAL_ERROR', message, 500, undefined, requestId);
}

// Réponse pour les méthodes non autorisées
export function methodNotAllowedResponse(
  method: string,
  requestId?: string
): APIGatewayProxyResult {
  return errorResponse(
    'METHOD_NOT_ALLOWED',
    `Method ${method} not allowed`,
    405,
    { method },
    requestId
  );
}

// Réponse pour les conflits (ressource déjà existante)
export function conflictResponse(
  message: string,
  details?: unknown,
  requestId?: string
): APIGatewayProxyResult {
  return errorResponse('CONFLICT', message, 409, details, requestId);
}

// Réponse vide (pour les suppressions)
export function noContentResponse(): APIGatewayProxyResult {
  return {
    statusCode: 204,
    headers: DEFAULT_HEADERS,
    body: '',
  };
}

// Réponse pour les requêtes OPTIONS (CORS preflight)
export function corsResponse(): APIGatewayProxyResult {
  return {
    statusCode: 200,
    headers: DEFAULT_HEADERS,
    body: '',
  };
}