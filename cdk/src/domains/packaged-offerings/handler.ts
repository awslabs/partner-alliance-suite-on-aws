import { APIGatewayProxyEvent, APIGatewayProxyResult, Context } from 'aws-lambda';
import { 
  PackagedOffering, 
  CreatePackagedOfferingRequest, 
  UpdatePackagedOfferingRequest
} from '../../shared/types';
import { createRepository } from '../../shared/infrastructure/dynamodb-client';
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
  validateDuration, 
  validatePricing, 
  validateStringLength 
} from '../../shared/utils/validation.utils';

// Repository DynamoDB pour Packaged Offerings
const repository = createRepository<PackagedOffering>(process.env.PACKAGED_OFFERINGS_TABLE_NAME!);

// Validation spécifique au domaine Packaged Offerings
function validatePackagedOffering(data: CreatePackagedOfferingRequest): void {
  // Champs requis
  validateRequiredFields(data, [
    'name', 'description', 'category', 'services', 'features', 
    'benefits', 'targetAudience', 'prerequisites', 'deliverables', 
    'duration', 'pricing', 'status', 'tags'
  ]);

  // Types de champs
  validateFieldTypes(data, {
    name: 'string',
    description: 'string',
    category: 'string',
    subcategory: 'string',
    status: 'string',
    documentationUrl: 'string',
    salesSheetUrl: 'string'
  });

  // Validation des longueurs
  validateStringLength(data.name, 2, 100, 'name');
  validateStringLength(data.description, 10, 2000, 'description');
  validateStringLength(data.category, 2, 50, 'category');

  // Validation des tableaux
  if (!Array.isArray(data.services) || data.services.length === 0) {
    throw new Error('Services must be a non-empty array');
  }
  if (!Array.isArray(data.features) || data.features.length === 0) {
    throw new Error('Features must be a non-empty array');
  }
  if (!Array.isArray(data.benefits) || data.benefits.length === 0) {
    throw new Error('Benefits must be a non-empty array');
  }
  if (!Array.isArray(data.targetAudience) || data.targetAudience.length === 0) {
    throw new Error('Target audience must be a non-empty array');
  }
  if (!Array.isArray(data.prerequisites)) {
    throw new Error('Prerequisites must be an array');
  }
  if (!Array.isArray(data.deliverables) || data.deliverables.length === 0) {
    throw new Error('Deliverables must be a non-empty array');
  }
  if (!Array.isArray(data.tags)) {
    throw new Error('Tags must be an array');
  }

  // Validation des énumérations
  validateEnumField(data.status, ['draft', 'review', 'active', 'inactive', 'deprecated', 'archived'], 'status');

  // Validation des objets complexes
  validateDuration(data.duration);
  validatePricing(data.pricing);
}

// GET /packaged-offerings/stats - Obtenir les statistiques des offres packagées
async function getPackagedOfferingsStats(event: APIGatewayProxyEvent, context: Context): Promise<APIGatewayProxyResult> {
  logInfo('Getting packaged offerings stats', undefined, context.awsRequestId);
  
  // Récupérer toutes les offres pour calculer les statistiques
  const result = await repository.scan();
  const items = result.items;
  
  // Calculer les statistiques
  const total = items.length;
  const active = items.filter(item => item.status === 'active').length;
  const byCategory: Record<string, number> = {};
  const byStatus: Record<string, number> = {};
  const byDeliveryMethod: Record<string, number> = {};
  
  // Calculer les offres récemment ajoutées (derniers 30 jours)
  const thirtyDaysAgo = new Date();
  thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);
  const recentlyAdded = items.filter(item =>
    new Date(item.createdAt) >= thirtyDaysAgo
  ).length;
  
  // Grouper par catégorie, statut et modèle de pricing (comme proxy pour delivery method)
  items.forEach(item => {
    // Par catégorie
    const category = item.category || 'Unknown';
    byCategory[category] = (byCategory[category] || 0) + 1;
    
    // Par statut
    const status = item.status || 'Unknown';
    byStatus[status] = (byStatus[status] || 0) + 1;
    
    // Par modèle de pricing (comme proxy pour delivery method)
    const deliveryMethod = item.pricing?.model || 'Unknown';
    byDeliveryMethod[deliveryMethod] = (byDeliveryMethod[deliveryMethod] || 0) + 1;
  });
  
  const stats = {
    total,
    active,
    byCategory,
    byStatus,
    byDeliveryMethod,
    recentlyAdded
  };
  
  logInfo('Packaged offerings stats calculated successfully', { total, active, recentlyAdded }, context.awsRequestId);
  return successResponse(stats, 200, context.awsRequestId);
}

// GET /packaged-offerings - Lister toutes les offres
async function listPackagedOfferings(event: APIGatewayProxyEvent, context: Context): Promise<APIGatewayProxyResult> {
  logInfo('Listing packaged offerings', undefined, context.awsRequestId);
  
  const { page, limit } = getPaginationParams(event);
  const offset = (page - 1) * limit;
  
  // Filtrage par catégorie et statut si spécifiés
  const category = event.queryStringParameters?.category;
  const status = event.queryStringParameters?.status;
  
  // Pour une table avec clé composite, on doit faire un scan complet
  // car nous n'avons pas d'index GSI configuré pour les requêtes par catégorie
  const result = await repository.scan();
  let items = result.items;
  
  // Filtrage côté application
  if (category) {
    items = items.filter((item: PackagedOffering) => item.category === category);
  }
  
  if (status) {
    items = items.filter((item: PackagedOffering) => item.status === status);
  }
  
  // Tri par date de création (plus récent en premier)
  items.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
  
  // Pagination
  const total = items.length;
  const paginatedItems = items.slice(offset, offset + limit);
  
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

  logInfo('Packaged offerings listed successfully', { count: paginatedItems.length, total }, context.awsRequestId);
  return response;
}

// GET /api/packaged-offerings/{id} - Obtenir une offre spécifique
async function getPackagedOffering(event: APIGatewayProxyEvent, context: Context): Promise<APIGatewayProxyResult> {
  const id = getPathParameter(event, 'id');
  logInfo('Getting packaged offering', { id }, context.awsRequestId);
  
  // Récupérer l'offre packagée par ID simple
  try {
    const item = await repository.get(id);
    
    if (!item) {
      throw new Error(`Packaged offering with id ${id} not found`);
    }
    
    logInfo('Packaged offering retrieved successfully', { id }, context.awsRequestId);
    return successResponse(item, 200, context.awsRequestId);
  } catch (error: any) {
    logInfo('Error getting packaged offering', { id, error: error.message }, context.awsRequestId);
    throw error;
  }
}

// POST /api/packaged-offerings - Créer une nouvelle offre
async function createPackagedOffering(event: APIGatewayProxyEvent, context: Context): Promise<APIGatewayProxyResult> {
  const user = getUserFromEvent(event);
  const data = parseJsonBody<CreatePackagedOfferingRequest>(event.body, event.isBase64Encoded);
  
  logInfo('Creating packaged offering', { name: data.name }, context.awsRequestId);
  
  // Validation
  validatePackagedOffering(data);
  
  // Création de l'entité
  const now = generateTimestamp();
  const packagedOffering: PackagedOffering = {
    id: generateId(),
    ...data,
    createdAt: now,
    updatedAt: now,
    createdBy: user.userId,
    updatedBy: user.userId,
  };
  
  // Sauvegarde
  await repository.put(packagedOffering);
  
  logInfo('Packaged offering created successfully', { id: packagedOffering.id }, context.awsRequestId);
  return successResponse(packagedOffering, 201, context.awsRequestId);
}

// PUT /api/packaged-offerings/{id} - Mettre à jour une offre
async function updatePackagedOffering(event: APIGatewayProxyEvent, context: Context): Promise<APIGatewayProxyResult> {
  const id = getPathParameter(event, 'id');
  const user = getUserFromEvent(event);
  const data = parseJsonBody<UpdatePackagedOfferingRequest>(event.body, event.isBase64Encoded);
  
  logInfo('Updating packaged offering', { id }, context.awsRequestId);
  
  // Vérifier que l'offre existe
  const existing = await repository.get(id);
  
  if (!existing) {
    throw new Error(`Packaged offering with id ${id} not found`);
  }
  
  // Validation des données de mise à jour
  if (data.name) validateStringLength(data.name, 2, 100, 'name');
  if (data.description) validateStringLength(data.description, 10, 2000, 'description');
  if (data.category) validateStringLength(data.category, 2, 50, 'category');
  if (data.status) validateEnumField(data.status, ['draft', 'review', 'active', 'inactive', 'deprecated', 'archived'], 'status');
  if (data.duration) validateDuration(data.duration);
  if (data.pricing) validatePricing(data.pricing);
  
  // Mise à jour
  const updatedOffering: PackagedOffering = {
    ...existing,
    ...data,
    id, // S'assurer que l'ID ne change pas
    updatedAt: generateTimestamp(),
    updatedBy: user.userId,
  };
  
  await repository.put(updatedOffering);
  
  logInfo('Packaged offering updated successfully', { id }, context.awsRequestId);
  return successResponse(updatedOffering, 200, context.awsRequestId);
}

// DELETE /api/packaged-offerings/{id} - Supprimer une offre
async function deletePackagedOffering(event: APIGatewayProxyEvent, context: Context): Promise<APIGatewayProxyResult> {
  const id = getPathParameter(event, 'id');
  logInfo('Deleting packaged offering', { id }, context.awsRequestId);
  
  // Vérifier que l'offre existe
  const existing = await repository.get(id);
  if (!existing) {
    throw new Error(`Packaged offering with id ${id} not found`);
  }
  
  await repository.delete(id);
  
  logInfo('Packaged offering deleted successfully', { id }, context.awsRequestId);
  return noContentResponse();
}

// POST /packaged-offerings/batch - Récupérer des offres par IDs
async function getPackagedOfferingsByIds(event: APIGatewayProxyEvent, context: Context): Promise<APIGatewayProxyResult> {
  const data = parseJsonBody<{ ids: string[] }>(event.body, event.isBase64Encoded);
  
  logInfo('Getting packaged offerings by IDs', { idsCount: data.ids?.length }, context.awsRequestId);
  
  if (!data.ids || !Array.isArray(data.ids) || data.ids.length === 0) {
    throw new Error('IDs array is required and must not be empty');
  }
  
  if (data.ids.length > 100) {
    throw new Error('Cannot request more than 100 packaged offerings at once');
  }
  
  // Récupérer toutes les offres et filtrer par IDs
  const result = await repository.scan();
  const allItems = result.items;
  
  // Filtrer les items qui correspondent aux IDs demandés
  const requestedItems = allItems.filter(item => data.ids.includes(item.id));
  
  logInfo('Packaged offerings retrieved by IDs', {
    requested: data.ids.length,
    found: requestedItems.length
  }, context.awsRequestId);
  
  return successResponse(requestedItems, 200, context.awsRequestId);
}

// Handler principal avec routage
export const handler = withErrorHandling(async (event: APIGatewayProxyEvent, context: Context): Promise<APIGatewayProxyResult> => {
  // Gestion des événements de test direct (non API Gateway)
  if (!event.httpMethod) {
    logInfo('Direct Lambda test event received', event, context.awsRequestId);
    return successResponse({
      message: 'Packaged Offerings Lambda function is working correctly',
      timestamp: generateTimestamp(),
      functionName: 'packaged-offerings',
      testEvent: event
    }, 200, context.awsRequestId);
  }

  // Gestion CORS preflight
  if (event.httpMethod === 'OPTIONS') {
    return corsResponse();
  }
  
  const method = event.httpMethod;
  const pathParameters = event.pathParameters;
  const path = event.path || event.resource || '';
  
  // Routage basé sur la méthode HTTP et les paramètres
  switch (method) {
    case 'GET':
      if (path.includes('/stats')) {
        return await getPackagedOfferingsStats(event, context);
      } else if (pathParameters?.id) {
        return await getPackagedOffering(event, context);
      } else {
        return await listPackagedOfferings(event, context);
      }
    
    case 'POST':
      if (path.includes('/batch')) {
        return await getPackagedOfferingsByIds(event, context);
      } else {
        return await createPackagedOffering(event, context);
      }
    
    case 'PUT':
      if (pathParameters?.id) {
        return await updatePackagedOffering(event, context);
      }
      break;
    
    case 'DELETE':
      if (pathParameters?.id) {
        return await deletePackagedOffering(event, context);
      }
      break;
  }
  
  return methodNotAllowedResponse(method, context.awsRequestId);
});