import { APIGatewayProxyEvent, APIGatewayProxyResult, Context } from 'aws-lambda';
import {
  BusinessPlan,
  CreateBusinessPlanRequest,
  UpdateBusinessPlanRequest,
  BusinessPlanWithCompletion,
  CompletionStatus
} from '../../shared/types';
import { createRepository } from '../../shared/infrastructure/dynamodb-client';
import { completionCalculatorService } from '../../shared/services/completion-calculator.service';
import type { SwotItem, SolutionMatrix } from '../../shared/types';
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
  logInfo,
  getHttpMethod
} from '../../shared/utils/error.utils';
import { roadmapExportHandler } from './handlers/roadmap-export-handler';
import {
  validateRequiredFields,
  validateFieldTypes,
  validateStringLength,
  isValidISODate
} from '../../shared/utils/validation.utils';

// Repository DynamoDB pour Business Plans
const repository = createRepository<BusinessPlan>(process.env.BUSINESS_PLANS_TABLE_NAME!);
const swotRepository = createRepository<SwotItem>(process.env.SWOT_TABLE_NAME!);
const matrixRepository = createRepository<SolutionMatrix>(process.env.SOLUTION_MATRIX_TABLE_NAME!);
const narrativeRepository = createRepository<any>(process.env.NARRATIVES_TABLE_NAME!);

// Validation spécifique au domaine Business Plan
function validateBusinessPlan(data: CreateBusinessPlanRequest): void {
  // Champs requis
  validateRequiredFields(data, ['title', 'date']);

  // Types de champs
  validateFieldTypes(data, {
    title: 'string',
    date: 'string'
  });

  // Validation du titre
  validateStringLength(data.title, 2, 200, 'title');
  
  // Validation de la date
  if (!isValidISODate(data.date)) {
    throw new Error('Invalid date format. Expected ISO date format (YYYY-MM-DD or YYYY-MM-DDTHH:mm:ss.sssZ)');
  }
}

// GET /business-plans - Lister tous les Business Plans
async function listBusinessPlans(event: APIGatewayProxyEvent, context: Context): Promise<APIGatewayProxyResult> {
  logInfo('Listing business plans', undefined, context.awsRequestId);
  
  const { page, limit } = getPaginationParams(event);
  const search = event.queryStringParameters?.search;
  const includeCompletion = event.queryStringParameters?.includeCompletion === 'true';
  
  logInfo('Pagination params', { page, limit, search, includeCompletion }, context.awsRequestId);
  
  // Récupérer tous les éléments
  const result = await repository.scan();
  let allItems = result.items;
  
  logInfo('Total items from DB', { count: allItems.length }, context.awsRequestId);
  
  // Filtrage par recherche si spécifié
  if (search) {
    const searchLower = search.toLowerCase();
    allItems = allItems.filter((item: any) =>
      item.title.toLowerCase().includes(searchLower)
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
  
  let responseItems: (BusinessPlan | BusinessPlanWithCompletion)[] = paginatedItems;
  
  // Ajouter les statuts de completion si demandé
  if (includeCompletion) {
    logInfo('Including completion status for business plans', { count: paginatedItems.length }, context.awsRequestId);
    
    const businessPlanIds = paginatedItems.map(item => item.id);
    const completionStatuses = await completionCalculatorService.calculateBulkCompletionStatus(businessPlanIds);
    
    responseItems = paginatedItems.map(item => ({
      ...item,
      completionStatus: completionStatuses.get(item.id)!
    })) as BusinessPlanWithCompletion[];
    
    logInfo('Completion statuses calculated', { count: completionStatuses.size }, context.awsRequestId);
  }
  
  const response = paginatedResponse(
    responseItems,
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

  logInfo('Business plans listed successfully', {
    returned: responseItems.length,
    total,
    page,
    totalPages: Math.ceil(total / limit),
    includeCompletion
  }, context.awsRequestId);
  
  return response;
}

// Fonction pour calculer les relations d'un Business Plan
async function calculateBusinessPlanRelations(businessPlanId: string): Promise<{
  hasSwot: boolean;
  hasMatrix: boolean;
  hasRoadmap: boolean;
  hasNarrative: boolean;
}> {
  try {
    const [swotItems, matrices, narratives] = await Promise.all([
      swotRepository.queryByIndex(
        'BusinessPlanIndex',
        'businessPlanId = :businessPlanId',
        { ':businessPlanId': businessPlanId }
      ),
      matrixRepository.queryByIndex(
        'BusinessPlanIndex',
        'businessPlanId = :businessPlanId',
        { ':businessPlanId': businessPlanId }
      ),
      narrativeRepository.queryByIndex(
        'BusinessPlanIndex',
        'businessPlanId = :businessPlanId',
        { ':businessPlanId': businessPlanId }
      )
    ]);

    const hasSwot = swotItems.length > 0;
    const hasMatrix = matrices.length > 0;
    const hasRoadmap = matrices.some(matrix => matrix.roadmap != null);
    const hasNarrative = narratives.length > 0;

    return { hasSwot, hasMatrix, hasRoadmap, hasNarrative };
  } catch (error) {
    console.error('Error calculating business plan relations:', error);
    return { hasSwot: false, hasMatrix: false, hasRoadmap: false, hasNarrative: false };
  }
}

// GET /business-plans/{id} - Obtenir un Business Plan spécifique
async function getBusinessPlan(event: APIGatewayProxyEvent, context: Context): Promise<APIGatewayProxyResult> {
  const id = getPathParameter(event, 'id');
  logInfo('Getting business plan', { id }, context.awsRequestId);
  
  const item = await repository.get(id);
  
  if (!item) {
    throw new Error(`Business plan with id ${id} not found`);
  }

  // Calculer les relations
  const relations = await calculateBusinessPlanRelations(id);
  
  // Créer l'objet BusinessPlanWithRelations
  const businessPlanWithRelations = {
    ...item,
    ...relations
  };
  
  logInfo('Business plan retrieved successfully', { 
    id, 
    hasSwot: relations.hasSwot,
    hasMatrix: relations.hasMatrix,
    hasRoadmap: relations.hasRoadmap,
    hasNarrative: relations.hasNarrative
  }, context.awsRequestId);
  
  return successResponse(businessPlanWithRelations, 200, context.awsRequestId);
}

// POST /business-plans - Créer un nouveau Business Plan
async function createBusinessPlan(event: APIGatewayProxyEvent, context: Context): Promise<APIGatewayProxyResult> {
  const user = getUserFromEvent(event);
  const data = parseJsonBody<CreateBusinessPlanRequest>(event.body, event.isBase64Encoded);
  
  logInfo('Creating business plan', { title: data.title }, context.awsRequestId);
  
  // Validation
  validateBusinessPlan(data);
  
  // Création de l'entité
  const now = generateTimestamp();
  const businessPlan: BusinessPlan = {
    id: generateId(),
    title: data.title,
    date: data.date,
    createdAt: now,
    updatedAt: now,
    createdBy: user.userId,
    updatedBy: user.userId,
  };
  
  // Sauvegarde
  await repository.put(businessPlan);
  
  logInfo('Business plan created successfully', { id: businessPlan.id }, context.awsRequestId);
  return successResponse(businessPlan, 201, context.awsRequestId);
}

// PUT /business-plans/{id} - Mettre à jour un Business Plan
async function updateBusinessPlan(event: APIGatewayProxyEvent, context: Context): Promise<APIGatewayProxyResult> {
  const id = getPathParameter(event, 'id');
  const user = getUserFromEvent(event);
  const data = parseJsonBody<UpdateBusinessPlanRequest>(event.body, event.isBase64Encoded);
  
  logInfo('Updating business plan', { id }, context.awsRequestId);
  
  // Vérifier que le Business Plan existe
  const existing = await repository.get(id);
  if (!existing) {
    throw new Error(`Business plan with id ${id} not found`);
  }
  
  // Validation des données de mise à jour
  if (data.title) validateStringLength(data.title, 2, 200, 'title');
  if (data.date && !isValidISODate(data.date)) {
    throw new Error('Invalid date format');
  }
  
  // Mise à jour
  const updatedBusinessPlan: BusinessPlan = {
    ...existing,
    ...data,
    id, // S'assurer que l'ID ne change pas
    updatedAt: generateTimestamp(),
    updatedBy: user.userId,
  };
  
  await repository.put(updatedBusinessPlan);
  
  logInfo('Business plan updated successfully', { id }, context.awsRequestId);
  return successResponse(updatedBusinessPlan, 200, context.awsRequestId);
}

// DELETE /business-plans/{id} - Supprimer un Business Plan
async function deleteBusinessPlan(event: APIGatewayProxyEvent, context: Context): Promise<APIGatewayProxyResult> {
  const id = getPathParameter(event, 'id');
  logInfo('Deleting business plan', { id }, context.awsRequestId);
  
  // Vérifier que le Business Plan existe
  const existing = await repository.get(id);
  if (!existing) {
    throw new Error(`Business plan with id ${id} not found`);
  }
  
  // TODO: Supprimer également tous les éléments associés (SWOT, matrices, roadmaps, narratives)
  // Pour l'instant, on supprime seulement le Business Plan
  await repository.delete(id);
  
  logInfo('Business plan deleted successfully', { id }, context.awsRequestId);
  return noContentResponse();
}

// GET /business-plans/{id}/completion - Obtenir le statut de completion d'un Business Plan
async function getBusinessPlanCompletion(event: APIGatewayProxyEvent, context: Context): Promise<APIGatewayProxyResult> {
  const id = getPathParameter(event, 'id');
  logInfo('Getting business plan completion status', { id }, context.awsRequestId);
  
  // Vérifier que le Business Plan existe
  const existing = await repository.get(id);
  if (!existing) {
    throw new Error(`Business plan with id ${id} not found`);
  }
  
  // Calculer le statut de completion
  const completionStatus = await completionCalculatorService.calculateCompletionStatus(id);
  
  logInfo('Business plan completion status calculated', { 
    id, 
    overallScore: completionStatus.overall.score,
    overallPercentage: completionStatus.overall.percentage 
  }, context.awsRequestId);
  
  return successResponse(completionStatus, 200, context.awsRequestId);
}

// Handler principal
export const handler = withErrorHandling(async (event: APIGatewayProxyEvent, context: Context): Promise<APIGatewayProxyResult> => {
  const method = getHttpMethod(event);
  const path = event.path;
  
  logInfo('Business Plan handler invoked', { method, path }, context.awsRequestId);
  
  // Gestion CORS
  if (method === 'OPTIONS') {
    return corsResponse();
  }
  
  // Routes
  if (path === '/business-plans') {
    switch (method) {
      case 'GET':
        return await listBusinessPlans(event, context);
      case 'POST':
        return await createBusinessPlan(event, context);
      default:
        return methodNotAllowedResponse(method!, context.awsRequestId);
    }
  }
  
  if (path.match(/^\/business-plans\/[^\/]+$/)) {
    switch (method) {
      case 'GET':
        return await getBusinessPlan(event, context);
      case 'PUT':
        return await updateBusinessPlan(event, context);
      case 'DELETE':
        return await deleteBusinessPlan(event, context);
      default:
        return methodNotAllowedResponse(method!, context.awsRequestId);
    }
  }
  
  if (path.match(/^\/business-plans\/[^\/]+\/completion$/)) {
    switch (method) {
      case 'GET':
        return await getBusinessPlanCompletion(event, context);
      default:
        return methodNotAllowedResponse(method!, context.awsRequestId);
    }
  }
  
  if (path.match(/^\/business-plans\/[^\/]+\/roadmap\/export\/pptx$/)) {
    switch (method) {
      case 'POST':
        console.log('🎯 Route roadmap export PPTX détectée:', path);
        return await roadmapExportHandler(event);
      case 'OPTIONS':
        return corsResponse();
      default:
        return methodNotAllowedResponse(method!, context.awsRequestId);
    }
  }
  
  logInfo('No matching route found', { method, path }, context.awsRequestId);
  return methodNotAllowedResponse(method!, context.awsRequestId);
});