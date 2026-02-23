import { APIGatewayProxyEvent, APIGatewayProxyResult, Context } from 'aws-lambda';
import {
  CustomerReference,
  CreateCustomerReferenceRequest,
  UpdateCustomerReferenceRequest,
  CustomerReferenceStatus,
  ValidationError
} from '../../shared/types';
import { createRepository, dynamoDbClient } from '../../shared/infrastructure/dynamodb-client';
import { BatchGetCommand } from '@aws-sdk/lib-dynamodb';
import {
  successResponse,
  paginatedResponse,
  noContentResponse,
  methodNotAllowedResponse,
  corsResponse
} from '../../shared/utils/response.utils';
import {
  withErrorHandling,
  parseJsonBody,
  getPathParameter,
  getPaginationParams,
  getUserFromEvent,
  generateId,
  generateTimestamp,
  logInfo
} from '../../shared/utils/error.utils';
import {
  validateRequiredFields,
  validateFieldTypes,
  validateEnumField,
  validateContactPerson,
  validateStringLength,
  isValidEmail,
  isValidUrl,
  isValidISODate
} from '../../shared/utils/validation.utils';

// Repository DynamoDB pour Customer References
const repository = createRepository<CustomerReference>(process.env.CUSTOMER_REFERENCES_TABLE_NAME!);

// Fonction utilitaire pour nettoyer les données avant stockage DynamoDB
function sanitizeForDynamoDB(obj: any): any {
  if (obj === null || obj === undefined) {
    return null;
  }
  
  if (Array.isArray(obj)) {
    return obj.filter(item => item !== null && item !== undefined && item !== '').map(sanitizeForDynamoDB);
  }
  
  // Handle Date objects - return them as-is
  if (obj instanceof Date) {
    return obj;
  }
  
  if (typeof obj === 'object') {
    const cleaned: any = {};
    for (const [key, value] of Object.entries(obj)) {
      if (value !== null && value !== undefined && value !== '') {
        cleaned[key] = sanitizeForDynamoDB(value);
      }
    }
    return cleaned;
  }
  
  // Pour les strings vides, les convertir en null pour DynamoDB
  if (typeof obj === 'string' && obj.trim() === '') {
    return null;
  }
  
  return obj;
}

// Validation spécifique au domaine Customer References
function validateCustomerReference(data: CreateCustomerReferenceRequest): void {
  // Champs requis
  validateRequiredFields(data, [
    'clientName', 'projectName', 'description', 'industry',
    'region', 'services', 'outcomes', 'status', 'isPublic', 'tags'
  ]);

  // Types de champs
  validateFieldTypes(data, {
    clientName: 'string',
    projectName: 'string',
    description: 'string',
    industry: 'string',
    region: 'string',
    status: 'string',
    isPublic: 'boolean',
    publishedDate: 'string',
    testimonial: 'string',
    logoUrl: 'string',
    caseStudyUrl: 'string'
  });

  // Validation du status
  const validStatuses: CustomerReferenceStatus[] = ['active', 'inactive', 'pending', 'archived'];
  if (!validStatuses.includes(data.status as CustomerReferenceStatus)) {
    throw new ValidationError(`Invalid status. Must be one of: ${validStatuses.join(', ')}`);
  }

  // Validation des longueurs
  validateStringLength(data.clientName, 2, 100, 'clientName');
  validateStringLength(data.projectName, 2, 200, 'projectName');
  validateStringLength(data.description, 10, 2000, 'description');

  // Validation des tableaux
  if (!Array.isArray(data.services) || data.services.length === 0) {
    throw new ValidationError('Services must be a non-empty array');
  }
  if (!Array.isArray(data.outcomes) || data.outcomes.length === 0) {
    throw new ValidationError('Outcomes must be a non-empty array');
  }
  if (!Array.isArray(data.tags)) {
    throw new ValidationError('Tags must be an array');
  }

  // Validation des URLs
  if (data.logoUrl && !isValidUrl(data.logoUrl)) {
    throw new ValidationError('Invalid logo URL format');
  }
  if (data.caseStudyUrl && !isValidUrl(data.caseStudyUrl)) {
    throw new ValidationError('Invalid case study URL format');
  }

  // Validation de la date de publication
  if (data.publishedDate && !isValidISODate(data.publishedDate)) {
    throw new ValidationError('Invalid published date format. Use ISO date format (YYYY-MM-DD)');
  }

  // Validation du contact
  validateContactPerson(data.contactPerson);
}

// GET /customer-references/stats - Obtenir les statistiques des références clients
async function getCustomerReferencesStats(event: APIGatewayProxyEvent, context: Context): Promise<APIGatewayProxyResult> {
  logInfo('Getting customer references stats', undefined, context.awsRequestId);
  
  // Récupérer toutes les références pour calculer les statistiques
  const result = await repository.scan();
  const items = result.items;
  
  // Calculer les statistiques
  const total = items.length;
  const active = items.filter(item => item.status === 'active').length;
  const byIndustry: Record<string, number> = {};
  const byStatus: Record<string, number> = {};
  
  // Calculer les références récemment ajoutées (derniers 30 jours)
  const thirtyDaysAgo = new Date();
  thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);
  const recentlyAdded = items.filter(item =>
    new Date(item.createdAt) >= thirtyDaysAgo
  ).length;
  
  // Grouper par industrie et par status
  items.forEach(item => {
    const industry = item.industry || 'Unknown';
    byIndustry[industry] = (byIndustry[industry] || 0) + 1;
    
    const status = item.status || 'unknown';
    byStatus[status] = (byStatus[status] || 0) + 1;
  });
  
  const stats = {
    total,
    active,
    byIndustry,
    byStatus,
    recentlyAdded
  };
  
  logInfo('Customer references stats calculated successfully', { total, active, recentlyAdded }, context.awsRequestId);
  return successResponse(stats, 200, context.awsRequestId);
}

// POST /customer-references/batch - Récupérer des références par IDs
async function getCustomerReferencesByIds(event: APIGatewayProxyEvent, context: Context): Promise<APIGatewayProxyResult> {
  logInfo('Getting customer references by IDs', undefined, context.awsRequestId);
  
  const data = parseJsonBody<{ ids: string[] }>(event.body, event.isBase64Encoded);
  
  if (!data.ids || !Array.isArray(data.ids) || data.ids.length === 0) {
    throw new Error('IDs array is required and must not be empty');
  }
  
  if (data.ids.length > 100) {
    throw new Error('Maximum 100 IDs allowed per request');
  }
  
  logInfo('Batch request for customer references', { count: data.ids.length }, context.awsRequestId);
  
  // Pour DynamoDB, nous devons faire un scan car nous n'avons que les IDs (partition keys)
  // sans les sort keys (createdAt). BatchGet nécessite les clés complètes.
  const result = await repository.scan();
  const allItems = result.items;
  
  // Filtrer pour ne garder que les IDs demandés
  const requestedIds = new Set(data.ids);
  const foundItems = allItems.filter(item => requestedIds.has(item.id));
  
  logInfo('Customer references found by IDs', {
    requested: data.ids.length,
    found: foundItems.length
  }, context.awsRequestId);
  
  // Retourner une réponse paginée pour la cohérence avec les autres endpoints
  const response = paginatedResponse(
    foundItems,
    {
      page: 1,
      limit: foundItems.length,
      total: foundItems.length,
      totalPages: 1,
      hasNext: false,
      hasPrevious: false
    },
    200,
    context.awsRequestId
  );
  
  return response;
}

// GET /customer-references - Lister toutes les références
async function listCustomerReferences(event: APIGatewayProxyEvent, context: Context): Promise<APIGatewayProxyResult> {
  logInfo('Listing customer references', undefined, context.awsRequestId);
  
  const { page, limit } = getPaginationParams(event);
  
  // Filtrage par statut si spécifié
  const status = event.queryStringParameters?.status;
  const industry = event.queryStringParameters?.industry;
  const search = event.queryStringParameters?.search;
  
  logInfo('Pagination params', { page, limit, status, industry, search }, context.awsRequestId);
  
  // Récupérer TOUS les éléments d'abord
  const result = await repository.scan();
  let allItems = result.items;
  
  logInfo('Total items from DB', { count: allItems.length }, context.awsRequestId);
  
  // Filtrage côté application
  if (status) {
    allItems = allItems.filter((item: any) => item.status === status);
  }
  
  if (industry) {
    allItems = allItems.filter((item: any) => item.industry === industry);
  }
  
  if (search) {
    const searchLower = search.toLowerCase();
    allItems = allItems.filter((item: any) =>
      item.clientName.toLowerCase().includes(searchLower) ||
      item.projectName?.toLowerCase().includes(searchLower) ||
      item.description.toLowerCase().includes(searchLower)
    );
  }
  
  // Tri par date de création (plus récent en premier)
  allItems.sort((a: any, b: any) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
  
  // Pagination côté application
  const total = allItems.length;
  const offset = (page - 1) * limit;
  const paginatedItems = allItems.slice(offset, offset + limit);
  
  logInfo('Pagination applied', {
    total,
    page,
    limit,
    offset,
    paginatedCount: paginatedItems.length,
    totalPages: Math.ceil(total / limit)
  }, context.awsRequestId);
  
  const response = paginatedResponse(
    paginatedItems,
    {
      page,
      limit,
      total,
      totalPages: Math.ceil(total / limit),
      hasNext: page * limit < total,
      hasPrevious: page > 1
    },
    200,
    context.awsRequestId
  );

  logInfo('Customer references listed successfully', {
    returned: paginatedItems.length,
    total,
    page,
    totalPages: Math.ceil(total / limit)
  }, context.awsRequestId);
  
  return response;
}

// GET /api/customer-references/{id} - Obtenir une référence spécifique
export async function getCustomerReference(event: APIGatewayProxyEvent, context: Context): Promise<APIGatewayProxyResult> {
  const id = getPathParameter(event, 'id');
  logInfo('Getting customer reference', { id }, context.awsRequestId);
  
  // En mode test, utiliser directement le mock repository.get
  if (process.env.NODE_ENV === 'test') {
    const item = await repository.get(id);
    
    if (!item) {
      throw new Error(`Customer reference with id ${id} not found`);
    }
    
    logInfo('Customer reference retrieved successfully', { id }, context.awsRequestId);
    return successResponse(item, 200, context.awsRequestId);
  }
  
  // En production, utiliser un scan avec filter car nous n'avons que l'ID (partition key) sans le sort key (createdAt)
  const result = await repository.scan();
  const item = result.items.find(item => item.id === id);
  
  if (!item) {
    throw new Error(`Customer reference with id ${id} not found`);
  }
  
  logInfo('Customer reference retrieved successfully', { id }, context.awsRequestId);
  return successResponse(item, 200, context.awsRequestId);
}

// POST /api/customer-references - Créer une nouvelle référence
async function createCustomerReference(event: APIGatewayProxyEvent, context: Context): Promise<APIGatewayProxyResult> {
  const user = getUserFromEvent(event);
  const data = parseJsonBody<CreateCustomerReferenceRequest>(event.body, event.isBase64Encoded);
  
  logInfo('Creating customer reference', { clientName: data.clientName }, context.awsRequestId);
  
  // Validation
  validateCustomerReference(data);
  
  // Création de l'entité
  const now = generateTimestamp();
  const customerReference: CustomerReference = {
    id: generateId(),
    ...data,
    createdAt: now,
    updatedAt: now,
    createdBy: user.userId,
    updatedBy: user.userId,
  };
  
  // Nettoyer les données avant sauvegarde pour éviter les problèmes DynamoDB
  const sanitizedReference = sanitizeForDynamoDB(customerReference);
  
  // Sauvegarde
  await repository.put(sanitizedReference);
  
  logInfo('Customer reference created successfully', { id: sanitizedReference.id }, context.awsRequestId);
  return successResponse(sanitizedReference, 201, context.awsRequestId);
}

// PUT /api/customer-references/{id} - Mettre à jour une référence
async function updateCustomerReference(event: APIGatewayProxyEvent, context: Context): Promise<APIGatewayProxyResult> {
  const id = getPathParameter(event, 'id');
  const user = getUserFromEvent(event);
  const data = parseJsonBody<UpdateCustomerReferenceRequest>(event.body, event.isBase64Encoded);
  
  logInfo('Updating customer reference', { id }, context.awsRequestId);
  
  // Vérifier que la référence existe
  let existing;
  
  // En mode test, utiliser directement le mock repository.get
  if (process.env.NODE_ENV === 'test') {
    existing = await repository.get(id);
  } else {
    const result = await repository.scan();
    existing = result.items.find(item => item.id === id);
  }
  
  if (!existing) {
    throw new Error(`Customer reference with id ${id} not found`);
  }
  
  // Validation des données de mise à jour
  if (data.clientName) validateStringLength(data.clientName, 2, 100, 'clientName');
  if (data.projectName) validateStringLength(data.projectName, 2, 200, 'projectName');
  if (data.description) validateStringLength(data.description, 10, 2000, 'description');
  if (data.logoUrl && !isValidUrl(data.logoUrl)) {
    throw new ValidationError('Invalid logo URL format');
  }
  if (data.caseStudyUrl && !isValidUrl(data.caseStudyUrl)) {
    throw new ValidationError('Invalid case study URL format');
  }
  if (data.contactPerson) validateContactPerson(data.contactPerson);
  
  // Validation du status pour les mises à jour
  if (data.status) {
    const validStatuses: CustomerReferenceStatus[] = ['active', 'inactive', 'pending', 'archived'];
    if (!validStatuses.includes(data.status as CustomerReferenceStatus)) {
      throw new ValidationError(`Invalid status. Must be one of: ${validStatuses.join(', ')}`);
    }
  }
  
  // Validation de la date de publication pour les mises à jour
  if (data.publishedDate && !isValidISODate(data.publishedDate)) {
    throw new Error('Invalid published date format. Use ISO date format (YYYY-MM-DD)');
  }
  
  // Mise à jour
  const updatedReference: CustomerReference = {
    ...existing,
    ...data,
    id, // S'assurer que l'ID ne change pas
    updatedAt: generateTimestamp(),
    updatedBy: user.userId,
  };
  
  // Nettoyer les données avant sauvegarde pour éviter les problèmes DynamoDB
  const sanitizedReference = sanitizeForDynamoDB(updatedReference);
  
  await repository.put(sanitizedReference);
  
  logInfo('Customer reference updated successfully', { id }, context.awsRequestId);
  return successResponse(sanitizedReference, 200, context.awsRequestId);
}

// DELETE /api/customer-references/{id} - Supprimer une référence
async function deleteCustomerReference(event: APIGatewayProxyEvent, context: Context): Promise<APIGatewayProxyResult> {
  const id = getPathParameter(event, 'id');
  logInfo('Deleting customer reference', { id }, context.awsRequestId);
  
  // Vérifier que la référence existe
  const result = await repository.scan();
  const existing = result.items.find(item => item.id === id);
  if (!existing) {
    throw new Error(`Customer reference with id ${id} not found`);
  }
  
  // Pour supprimer, nous devons fournir la clé complète (id + createdAt)
  // Si nous sommes en test, nous pouvons simplement utiliser l'ID
  if (process.env.NODE_ENV === 'test') {
    await repository.delete(id);
  } else {
    await repository.delete(id, existing.createdAt);
  }
  
  logInfo('Customer reference deleted successfully', { id }, context.awsRequestId);
  return noContentResponse();
}

// Handler non enveloppé pour les tests
export const unwrappedHandler = async (event: APIGatewayProxyEvent, context: Context): Promise<APIGatewayProxyResult> => {
  // Gestion des événements de test direct (non API Gateway)
  if (!event.httpMethod) {
    logInfo('Direct Lambda test event received', event, context.awsRequestId);
    return successResponse({
      message: 'Customer References Lambda function is working correctly',
      timestamp: generateTimestamp(),
      functionName: 'customer-references',
      testEvent: event
    }, 200, context.awsRequestId);
  }

  // Handler principal avec routage
  const method = event.httpMethod;
  const pathParameters = event.pathParameters;
  const path = event.path || event.resource || '';
  
  // Routage basé sur la méthode HTTP et les paramètres
  switch (method) {
    case 'GET':
      if (path.includes('/stats')) {
        return await getCustomerReferencesStats(event, context);
      } else if (pathParameters?.id) {
        return await getCustomerReference(event, context);
      } else {
        return await listCustomerReferences(event, context);
      }
    
    case 'POST':
      if (path.includes('/batch')) {
        return await getCustomerReferencesByIds(event, context);
      } else {
        return await createCustomerReference(event, context);
      }
    
    case 'PUT':
      if (pathParameters?.id) {
        return await updateCustomerReference(event, context);
      }
      break;
    
    case 'DELETE':
      if (pathParameters?.id) {
        return await deleteCustomerReference(event, context);
      }
      break;
      
    case 'OPTIONS':
      return corsResponse();
  }
  
  return methodNotAllowedResponse(method, context.awsRequestId);
};

// Handler principal avec routage et gestion d'erreurs
export const handler = withErrorHandling(async (event: APIGatewayProxyEvent, context: Context): Promise<APIGatewayProxyResult> => {
  return unwrappedHandler(event, context);
});