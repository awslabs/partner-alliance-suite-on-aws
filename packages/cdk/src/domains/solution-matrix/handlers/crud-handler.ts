import { APIGatewayProxyEvent, APIGatewayProxyResult, Context } from 'aws-lambda';
import {
  SolutionMatrix,
  CreateSolutionMatrixRequest,
  UpdateSolutionMatrixRequest,
  ValidationError
} from '../../../shared/types';
import {
  successResponse,
  paginatedResponse,
  noContentResponse
} from '../../../shared/utils/response.utils';
import {
  parseJsonBody,
  getPathParameter,
  getPaginationParams,
  getUserFromEvent,
  generateId,
  generateTimestamp,
  logInfo
} from '../../../shared/utils/error.utils';
import { matrixStorageService } from '../services/matrix-storage.service';
import { matrixValidationService } from '../services/matrix-validation.service';
import { cellManagementService } from '../services/cell-management.service';
import { completionCalculatorService } from '../../../shared/services/completion-calculator.service';

/**
 * Handler CRUD pour les matrices de solutions
 * Gère les opérations de base : list, get, create, update, delete, patch
 */

/**
 * GET /solution-matrix - Liste toutes les matrices
 */
export async function listMatrices(event: APIGatewayProxyEvent, context: Context): Promise<APIGatewayProxyResult> {
  logInfo('Listing solution matrices', undefined, context.awsRequestId);
  
  const { page, limit } = getPaginationParams(event);
  const status = event.queryStringParameters?.status;
  const search = event.queryStringParameters?.search;
  const businessPlanId = event.queryStringParameters?.businessPlanId;
  
  logInfo('Pagination params', { page, limit, status, search, businessPlanId }, context.awsRequestId);
  
  // Récupérer les matrices
  let allItems: SolutionMatrix[];
  
  if (businessPlanId) {
    logInfo('Querying by businessPlanId', { businessPlanId }, context.awsRequestId);
    allItems = await matrixStorageService.getMatricesByBusinessPlan(businessPlanId);
  } else {
    allItems = await matrixStorageService.listMatrices();
  }
  
  logInfo('Total items from DB', { count: allItems.length }, context.awsRequestId);
  
  // Filtrage côté application
  if (status) {
    allItems = allItems.filter(item => item.status === status);
  }
  
  if (search) {
    const searchLower = search.toLowerCase();
    allItems = allItems.filter(item =>
      item.name.toLowerCase().includes(searchLower) ||
      item.description?.toLowerCase().includes(searchLower)
    );
  }
  
  // Tri par date de création (plus récent en premier)
  allItems.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
  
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

  logInfo('Solution matrices listed successfully', {
    returned: paginatedItems.length,
    total,
    page,
    totalPages: Math.ceil(total / limit)
  }, context.awsRequestId);
  
  return response;
}

/**
 * GET /solution-matrix/{id} - Obtient une matrice spécifique
 */
export async function getMatrix(event: APIGatewayProxyEvent, context: Context): Promise<APIGatewayProxyResult> {
  const id = getPathParameter(event, 'id');
  logInfo('Getting solution matrix', { id }, context.awsRequestId);
  
  const item = await matrixStorageService.getMatrix(id);
  
  if (!item) {
    throw new Error(`Solution matrix with id ${id} not found`);
  }
  
  logInfo('Solution matrix retrieved successfully', { id }, context.awsRequestId);
  return successResponse(item, 200, context.awsRequestId);
}

/**
 * GET /solution-matrix/by-business-plan/{businessPlanId} - Obtient la matrice d'un Business Plan
 */
export async function getMatrixByBusinessPlan(event: APIGatewayProxyEvent, context: Context): Promise<APIGatewayProxyResult> {
  const businessPlanId = getPathParameter(event, 'businessPlanId');
  logInfo('Getting solution matrix by business plan', { businessPlanId }, context.awsRequestId);
  
  const result = await matrixStorageService.getMatricesByBusinessPlan(businessPlanId);
  
  if (result.length === 0) {
    logInfo('No solution matrix found for business plan', { businessPlanId }, context.awsRequestId);
    return successResponse(null, 200, context.awsRequestId);
  }
  
  // Retourner la première matrice trouvée (il ne devrait y en avoir qu'une par Business Plan)
  const matrix = result[0];
  logInfo('Solution matrix retrieved successfully by business plan', { businessPlanId, matrixId: matrix.id }, context.awsRequestId);
  return successResponse(matrix, 200, context.awsRequestId);
}

/**
 * POST /solution-matrix - Crée une nouvelle matrice
 */
export async function createMatrix(event: APIGatewayProxyEvent, context: Context): Promise<APIGatewayProxyResult> {
  const user = getUserFromEvent(event);
  const data = parseJsonBody<CreateSolutionMatrixRequest & { businessPlanId?: string }>(event.body, event.isBase64Encoded);
  
  logInfo('Creating solution matrix', { name: data.name, businessPlanId: data.businessPlanId }, context.awsRequestId);
  
  // Validation
  matrixValidationService.validateCreateMatrix(data);
  
  // Création de l'entité
  const now = generateTimestamp();
  const solutionMatrix: SolutionMatrix = {
    id: generateId(),
    version: 1,
    name: data.name,
    description: data.description,
    verticals: data.verticals,
    horizontals: data.horizontals,
    cells: cellManagementService.initializeEmptyCells(data.verticals, data.horizontals, user.userId),
    voting: {
      verticalVotes: Array(data.verticals.length).fill(0),
      horizontalVotes: Array(data.horizontals.length).fill(0)
    },
    status: data.status || 'draft',
    businessPlanId: data.businessPlanId,
    createdAt: now,
    updatedAt: now,
    createdBy: user.userId,
    updatedBy: user.userId,
  };
  
  // Sauvegarde
  await matrixStorageService.saveMatrix(solutionMatrix);
  
  // Invalider le cache de completion si la matrice est associée à un Business Plan
  if (solutionMatrix.businessPlanId) {
    completionCalculatorService.invalidateCompletionCache(solutionMatrix.businessPlanId);
    logInfo('Completion cache invalidated for Business Plan', { businessPlanId: solutionMatrix.businessPlanId }, context.awsRequestId);
  }
  
  logInfo('Solution matrix created successfully', { id: solutionMatrix.id }, context.awsRequestId);
  return successResponse(solutionMatrix, 201, context.awsRequestId);
}

/**
 * PUT /solution-matrix/{id} - Met à jour une matrice
 */
export async function updateMatrix(event: APIGatewayProxyEvent, context: Context): Promise<APIGatewayProxyResult> {
  const id = getPathParameter(event, 'id');
  const user = getUserFromEvent(event);
  const data = parseJsonBody<UpdateSolutionMatrixRequest>(event.body, event.isBase64Encoded);
  
  logInfo('Updating solution matrix', { id }, context.awsRequestId);
  
  // Vérifier que la matrice existe
  const existing = await matrixStorageService.getMatrix(id);
  if (!existing) {
    throw new Error(`Solution matrix with id ${id} not found`);
  }
  
  // Validation
  matrixValidationService.validateUpdateMatrix(data);
  
  // Si les dimensions changent, ajuster les cellules et les votes
  let updatedCells = existing.cells;
  let updatedVoting = existing.voting;
  
  if (data.verticals || data.horizontals) {
    const newVerticals = data.verticals || existing.verticals;
    const newHorizontals = data.horizontals || existing.horizontals;
    
    updatedCells = cellManagementService.adjustCellsForDimensionChange(
      existing.cells,
      newVerticals,
      newHorizontals,
      user.userId
    );
    
    // Ajuster les votes pour correspondre aux nouvelles dimensions
    updatedVoting = {
      verticalVotes: Array(newVerticals.length).fill(0),
      horizontalVotes: Array(newHorizontals.length).fill(0)
    };
    
    // Préserver les votes existants autant que possible
    if (existing.voting) {
      for (let i = 0; i < Math.min(existing.voting.verticalVotes.length, newVerticals.length); i++) {
        updatedVoting.verticalVotes[i] = existing.voting.verticalVotes[i] || 0;
      }
      
      for (let i = 0; i < Math.min(existing.voting.horizontalVotes.length, newHorizontals.length); i++) {
        updatedVoting.horizontalVotes[i] = existing.voting.horizontalVotes[i] || 0;
      }
    }
  }
  
  // Mise à jour
  const updatedMatrix: SolutionMatrix = {
    ...existing,
    ...data,
    id, // S'assurer que l'ID ne change pas
    cells: data.cells || updatedCells,
    voting: data.voting || updatedVoting,
    updatedAt: generateTimestamp(),
    updatedBy: user.userId,
  };
  
  await matrixStorageService.saveMatrix(updatedMatrix);
  
  // Invalider le cache de completion pour les Business Plans concernés
  const businessPlanIds = new Set<string>();
  if (existing.businessPlanId) businessPlanIds.add(existing.businessPlanId);
  if (updatedMatrix.businessPlanId) businessPlanIds.add(updatedMatrix.businessPlanId);
  
  businessPlanIds.forEach(businessPlanId => {
    completionCalculatorService.invalidateCompletionCache(businessPlanId);
    logInfo('Completion cache invalidated for Business Plan', { businessPlanId }, context.awsRequestId);
  });
  
  logInfo('Solution matrix updated successfully', { id }, context.awsRequestId);
  return successResponse(updatedMatrix, 200, context.awsRequestId);
}

/**
 * PATCH /solution-matrix/{id} - Met à jour partiellement une matrice (businessPlanId)
 */
export async function patchMatrix(event: APIGatewayProxyEvent, context: Context): Promise<APIGatewayProxyResult> {
  const id = getPathParameter(event, 'id');
  const user = getUserFromEvent(event);
  const data = parseJsonBody<{ businessPlanId?: string }>(event.body, event.isBase64Encoded);
  
  logInfo('Patching solution matrix', { id, businessPlanId: data.businessPlanId }, context.awsRequestId);
  
  // Vérifier que la matrice existe
  const existing = await matrixStorageService.getMatrix(id);
  if (!existing) {
    throw new ValidationError(`Solution matrix with id ${id} not found`);
  }
  
  // Validation du businessPlanId si fourni
  if (data.businessPlanId !== undefined) {
    if (data.businessPlanId !== null && typeof data.businessPlanId !== 'string') {
      throw new ValidationError('businessPlanId must be a string or null');
    }
    if (typeof data.businessPlanId === 'string' && data.businessPlanId.trim() === '') {
      throw new ValidationError('businessPlanId cannot be empty string');
    }
  }
  
  // Mise à jour partielle
  const updatedMatrix: SolutionMatrix = {
    ...existing,
    businessPlanId: data.businessPlanId,
    updatedAt: generateTimestamp(),
    updatedBy: user.userId,
  };
  
  await matrixStorageService.saveMatrix(updatedMatrix);
  
  logInfo('Solution matrix patched successfully', { id, businessPlanId: data.businessPlanId }, context.awsRequestId);
  return successResponse(updatedMatrix, 200, context.awsRequestId);
}

/**
 * DELETE /solution-matrix/{id} - Supprime une matrice
 */
export async function deleteMatrix(event: APIGatewayProxyEvent, context: Context): Promise<APIGatewayProxyResult> {
  const id = getPathParameter(event, 'id');
  logInfo('Deleting solution matrix', { id }, context.awsRequestId);
  
  // Vérifier que la matrice existe
  const existing = await matrixStorageService.getMatrix(id);
  if (!existing) {
    throw new Error(`Solution matrix with id ${id} not found`);
  }
  
  await matrixStorageService.deleteMatrix(id);
  
  // Invalider le cache de completion si la matrice était associée à un Business Plan
  if (existing.businessPlanId) {
    completionCalculatorService.invalidateCompletionCache(existing.businessPlanId);
    logInfo('Completion cache invalidated for Business Plan', { businessPlanId: existing.businessPlanId }, context.awsRequestId);
  }
  
  logInfo('Solution matrix deleted successfully', { id }, context.awsRequestId);
  return noContentResponse();
}
