import { APIGatewayProxyEvent, APIGatewayProxyResult, Context } from 'aws-lambda';
import {
  SolutionMatrix,
  CreateSolutionMatrixRequest,
  UpdateSolutionMatrixRequest,
  UpdateCellContentRequest,
  ValidateLinksRequest,
  ValidateLinksResponse,
  LinkedDataResponse,
  CustomerReference,
  PackagedOffering,
  LinkedEntity,
  MatrixCell,
  CellContent,
  SolutionMatrixStatus,
  VotingData,
  RoadmapConfig,
  CreateRoadmapRequest,
  UpdateRoadmapRequest,
  CreateWorkstreamRequest,
  UpdateWorkstreamRequest,
  CreateActivityRequest,
  UpdateActivityRequest,
  CreateMilestoneRequest,
  UpdateMilestoneRequest,
  RoadmapWorkstream,
  RoadmapActivity,
  RoadmapMilestone,
  DEFAULT_WORKSTREAMS,
  DEFAULT_WORKSTREAM_COLORS,
  ROADMAP_VALIDATION,
  ValidationError
} from '../../shared/types';
import { exportHandler } from './handlers/export-handler';
import { createRepository, dynamoDbClient } from '../../shared/infrastructure/dynamodb-client';
import { completionCalculatorService } from '../../shared/services/completion-calculator.service';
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
  validateStringLength
} from '../../shared/utils/validation.utils';

// Repository DynamoDB pour Solution Matrix
const repository = createRepository<SolutionMatrix>(process.env.SOLUTION_MATRIX_TABLE_NAME!);

// Repositories pour les entités liées
const customerReferencesRepository = createRepository<CustomerReference>(process.env.CUSTOMER_REFERENCES_TABLE_NAME!);
const packagedOfferingsRepository = createRepository<PackagedOffering>(process.env.PACKAGED_OFFERINGS_TABLE_NAME!);

/**
 * Convertit une date au format YYYY-MM-DD en trimestre au format "Q1 2026"
 */
function convertDateToQuarter(dateString: string): string {
  if (!dateString) return 'Q1 2024';

  const date = new Date(dateString);
  const year = date.getFullYear();
  const month = date.getMonth() + 1;
  const quarter = Math.ceil(month / 3);

  return `Q${quarter} ${year}`;
}

// Fonction utilitaire pour nettoyer les données avant stockage DynamoDB
function sanitizeForDynamoDB(obj: any): any {
  if (obj === null || obj === undefined) {
    return null;
  }
  
  if (Array.isArray(obj)) {
    return obj.filter(item => item !== null && item !== undefined && item !== '').map(sanitizeForDynamoDB);
  }
  
  if (typeof obj === 'object') {
    const cleaned: any = {};
    for (const [key, value] of Object.entries(obj)) {
      // Special handling for businessPlanId - preserve null values
      if (key === 'businessPlanId') {
        cleaned[key] = value;
      } else if (value !== null && value !== undefined && value !== '') {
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

// Validation spécifique au domaine Solution Matrix
function validateSolutionMatrix(data: CreateSolutionMatrixRequest & { businessPlanId?: string }): void {
  // Champs requis
  validateRequiredFields(data, ['name', 'verticals', 'horizontals']);

  // Types de champs
  validateFieldTypes(data, {
    name: 'string',
    description: 'string',
    status: 'string'
  });

  // Validation du nom
  validateStringLength(data.name, 2, 100, 'name');
  
  // Validation de la description
  if (data.description) {
    validateStringLength(data.description, 0, 500, 'description');
  }

  // Validation des tableaux
  if (!Array.isArray(data.verticals) || data.verticals.length === 0) {
    throw new Error('Verticals must be a non-empty array');
  }
  if (!Array.isArray(data.horizontals) || data.horizontals.length === 0) {
    throw new Error('Horizontals must be a non-empty array');
  }

  // Limites de taille
  if (data.verticals.length > 20) {
    throw new Error('Maximum 20 verticals allowed');
  }
  if (data.horizontals.length > 20) {
    throw new Error('Maximum 20 horizontals allowed');
  }

  // Validation des éléments des tableaux
  data.verticals.forEach((vertical, index) => {
    if (typeof vertical !== 'string' || vertical.trim() === '') {
      throw new Error(`Vertical at index ${index} must be a non-empty string`);
    }
    validateStringLength(vertical, 1, 50, `vertical[${index}]`);
  });

  data.horizontals.forEach((horizontal, index) => {
    if (typeof horizontal !== 'string' || horizontal.trim() === '') {
      throw new Error(`Horizontal at index ${index} must be a non-empty string`);
    }
    validateStringLength(horizontal, 1, 50, `horizontal[${index}]`);
  });

  // Validation du statut
  if (data.status) {
    const validStatuses: SolutionMatrixStatus[] = ['draft', 'published', 'archived'];
    if (!validStatuses.includes(data.status)) {
      throw new Error(`Invalid status. Must be one of: ${validStatuses.join(', ')}`);
    }
  }

  // Validation du businessPlanId
  if (data.businessPlanId !== undefined) {
    if (data.businessPlanId !== null && typeof data.businessPlanId !== 'string') {
      throw new ValidationError('businessPlanId must be a string or null');
    }
    if (typeof data.businessPlanId === 'string' && data.businessPlanId.trim() === '') {
      throw new ValidationError('businessPlanId cannot be empty string');
    }
    if (data.businessPlanId && data.businessPlanId.length > 100) {
      throw new ValidationError('businessPlanId cannot exceed 100 characters');
    }
  }
}

// Fonction pour initialiser les cellules vides d'une matrice
function initializeEmptyCells(verticals: string[], horizontals: string[], userId: string): MatrixCell[][] {
  const now = generateTimestamp();
  const cells: MatrixCell[][] = [];
  
  for (let v = 0; v < verticals.length; v++) {
    cells[v] = [];
    for (let h = 0; h < horizontals.length; h++) {
      cells[v][h] = {
        verticalIndex: v,
        horizontalIndex: h,
        content: {
          linkedReferences: [],
          linkedOfferings: [],
          lastUpdated: now,
          updatedBy: userId
        }
      };
    }
  }
  
  return cells;
}

// GET /solution-matrix - Lister toutes les matrices
async function listSolutionMatrices(event: APIGatewayProxyEvent, context: Context): Promise<APIGatewayProxyResult> {
  logInfo('Listing solution matrices', undefined, context.awsRequestId);
  
  const { page, limit } = getPaginationParams(event);
  
  // Filtrage par statut si spécifié
  const status = event.queryStringParameters?.status as SolutionMatrixStatus;
  const search = event.queryStringParameters?.search;
  const businessPlanId = event.queryStringParameters?.businessPlanId;
  
  logInfo('Pagination params', { page, limit, status, search, businessPlanId }, context.awsRequestId);
  
  let allItems: SolutionMatrix[];
  
  // Si businessPlanId est spécifié, utiliser l'index BusinessPlanIndex
  if (businessPlanId) {
    logInfo('Querying by businessPlanId', { businessPlanId }, context.awsRequestId);
    const result = await repository.queryByIndex(
      'BusinessPlanIndex',
      'businessPlanId = :businessPlanId',
      { ':businessPlanId': businessPlanId }
    );
    allItems = result;
  } else {
    // Récupérer TOUS les éléments d'abord
    const result = await repository.scan();
    allItems = result.items;
  }
  
  logInfo('Total items from DB', { count: allItems.length }, context.awsRequestId);
  
  // Filtrage côté application
  if (status) {
    allItems = allItems.filter((item: any) => item.status === status);
  }
  
  if (search) {
    const searchLower = search.toLowerCase();
    allItems = allItems.filter((item: any) =>
      item.name.toLowerCase().includes(searchLower) ||
      item.description?.toLowerCase().includes(searchLower)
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

  logInfo('Solution matrices listed successfully', {
    returned: paginatedItems.length,
    total,
    page,
    totalPages: Math.ceil(total / limit)
  }, context.awsRequestId);
  
  return response;
}

// GET /solution-matrix/{id} - Obtenir une matrice spécifique
async function getSolutionMatrix(event: APIGatewayProxyEvent, context: Context): Promise<APIGatewayProxyResult> {
  const id = getPathParameter(event, 'id');
  logInfo('Getting solution matrix', { id }, context.awsRequestId);
  
  const item = await repository.get(id);
  
  if (!item) {
    throw new Error(`Solution matrix with id ${id} not found`);
  }
  
  logInfo('Solution matrix retrieved successfully', { id }, context.awsRequestId);
  return successResponse(item, 200, context.awsRequestId);
}

// POST /solution-matrix - Créer une nouvelle matrice
async function createSolutionMatrix(event: APIGatewayProxyEvent, context: Context): Promise<APIGatewayProxyResult> {
  const user = getUserFromEvent(event);
  const data = parseJsonBody<CreateSolutionMatrixRequest & { businessPlanId?: string }>(event.body, event.isBase64Encoded);
  
  logInfo('Creating solution matrix', { name: data.name, businessPlanId: data.businessPlanId }, context.awsRequestId);
  
  // Validation
  validateSolutionMatrix(data);
  
  // Création de l'entité
  const now = generateTimestamp();
  const solutionMatrix: SolutionMatrix = {
    id: generateId(),
    version: 1, // Première version
    name: data.name,
    description: data.description,
    verticals: data.verticals,
    horizontals: data.horizontals,
    cells: initializeEmptyCells(data.verticals, data.horizontals, user.userId),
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
  
  // Nettoyer les données avant sauvegarde pour éviter les problèmes DynamoDB
  const sanitizedMatrix = sanitizeForDynamoDB(solutionMatrix);
  
  // Sauvegarde
  await repository.put(sanitizedMatrix);
  
  // Invalider le cache de completion si la matrice est associée à un Business Plan
  if (sanitizedMatrix.businessPlanId) {
    completionCalculatorService.invalidateCompletionCache(sanitizedMatrix.businessPlanId);
    logInfo('Completion cache invalidated for Business Plan', { businessPlanId: sanitizedMatrix.businessPlanId }, context.awsRequestId);
  }
  
  logInfo('Solution matrix created successfully', { id: sanitizedMatrix.id }, context.awsRequestId);
  return successResponse(sanitizedMatrix, 201, context.awsRequestId);
}

// PUT /solution-matrix/{id} - Mettre à jour une matrice
async function updateSolutionMatrix(event: APIGatewayProxyEvent, context: Context): Promise<APIGatewayProxyResult> {
  const id = getPathParameter(event, 'id');
  const user = getUserFromEvent(event);
  const data = parseJsonBody<UpdateSolutionMatrixRequest>(event.body, event.isBase64Encoded);
  
  logInfo('Updating solution matrix', { id }, context.awsRequestId);
  
  // Vérifier que la matrice existe
  const existing = await repository.get(id);
  if (!existing) {
    throw new Error(`Solution matrix with id ${id} not found`);
  }
  
  // Validation des données de mise à jour
  if (data.name) validateStringLength(data.name, 2, 100, 'name');
  if (data.description) validateStringLength(data.description, 0, 500, 'description');
  
  // Validation des tableaux si fournis
  if (data.verticals) {
    if (!Array.isArray(data.verticals) || data.verticals.length === 0) {
      throw new Error('Verticals must be a non-empty array');
    }
    if (data.verticals.length > 20) {
      throw new Error('Maximum 20 verticals allowed');
    }
  }
  
  if (data.horizontals) {
    if (!Array.isArray(data.horizontals) || data.horizontals.length === 0) {
      throw new Error('Horizontals must be a non-empty array');
    }
    if (data.horizontals.length > 20) {
      throw new Error('Maximum 20 horizontals allowed');
    }
  }
  
  // Si les dimensions changent, réinitialiser les cellules et ajuster les votes
  let updatedCells = existing.cells;
  let updatedVoting = existing.voting;
  
  if (data.verticals || data.horizontals) {
    const newVerticals = data.verticals || existing.verticals;
    const newHorizontals = data.horizontals || existing.horizontals;
    updatedCells = initializeEmptyCells(newVerticals, newHorizontals, user.userId);
    
    // Ajuster les votes pour correspondre aux nouvelles dimensions
    updatedVoting = {
      verticalVotes: Array(newVerticals.length).fill(0),
      horizontalVotes: Array(newHorizontals.length).fill(0)
    };
    
    // Si on a des votes existants, essayer de les préserver autant que possible
    if (existing.voting) {
      // Préserver les votes pour les colonnes qui existent encore
      for (let i = 0; i < Math.min(existing.voting.verticalVotes.length, newVerticals.length); i++) {
        updatedVoting.verticalVotes[i] = existing.voting.verticalVotes[i] || 0;
      }
      
      // Préserver les votes pour les lignes qui existent encore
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
  
  // Nettoyer les données avant sauvegarde pour éviter les problèmes DynamoDB
  const sanitizedMatrix = sanitizeForDynamoDB(updatedMatrix);
  
  await repository.put(sanitizedMatrix);
  
  // Invalider le cache de completion pour les Business Plans concernés
  const businessPlanIds = new Set<string>();
  if (existing.businessPlanId) businessPlanIds.add(existing.businessPlanId);
  if (sanitizedMatrix.businessPlanId) businessPlanIds.add(sanitizedMatrix.businessPlanId);
  
  businessPlanIds.forEach(businessPlanId => {
    completionCalculatorService.invalidateCompletionCache(businessPlanId);
    logInfo('Completion cache invalidated for Business Plan', { businessPlanId }, context.awsRequestId);
  });
  
  logInfo('Solution matrix updated successfully', { id }, context.awsRequestId);
  return successResponse(sanitizedMatrix, 200, context.awsRequestId);
}

// DELETE /solution-matrix/{id} - Supprimer une matrice
async function deleteSolutionMatrix(event: APIGatewayProxyEvent, context: Context): Promise<APIGatewayProxyResult> {
  const id = getPathParameter(event, 'id');
  logInfo('Deleting solution matrix', { id }, context.awsRequestId);
  
  // Vérifier que la matrice existe
  const existing = await repository.get(id);
  if (!existing) {
    throw new Error(`Solution matrix with id ${id} not found`);
  }
  
  await repository.delete(id);
  
  // Invalider le cache de completion si la matrice était associée à un Business Plan
  if (existing.businessPlanId) {
    completionCalculatorService.invalidateCompletionCache(existing.businessPlanId);
    logInfo('Completion cache invalidated for Business Plan', { businessPlanId: existing.businessPlanId }, context.awsRequestId);
  }
  
  logInfo('Solution matrix deleted successfully', { id }, context.awsRequestId);
  return noContentResponse();
}

// PUT /solution-matrix/{id}/cell/{vertical}/{horizontal} - Mettre à jour une cellule spécifique
async function updateMatrixCell(event: APIGatewayProxyEvent, context: Context): Promise<APIGatewayProxyResult> {
  const id = getPathParameter(event, 'id');
  const verticalStr = getPathParameter(event, 'vertical');
  const horizontalStr = getPathParameter(event, 'horizontal');
  const user = getUserFromEvent(event);
  const data = parseJsonBody<UpdateCellContentRequest>(event.body, event.isBase64Encoded);
  
  const verticalIndex = parseInt(verticalStr, 10);
  const horizontalIndex = parseInt(horizontalStr, 10);
  
  if (isNaN(verticalIndex) || isNaN(horizontalIndex)) {
    throw new Error('Vertical and horizontal indices must be valid numbers');
  }
  
  logInfo('Updating matrix cell', { id, verticalIndex, horizontalIndex }, context.awsRequestId);
  
  // Vérifier que la matrice existe
  const existing = await repository.get(id);
  if (!existing) {
    throw new Error(`Solution matrix with id ${id} not found`);
  }
  
  // Vérifier que les indices sont valides
  if (verticalIndex < 0 || verticalIndex >= existing.verticals.length) {
    throw new Error(`Invalid vertical index: ${verticalIndex}`);
  }
  if (horizontalIndex < 0 || horizontalIndex >= existing.horizontals.length) {
    throw new Error(`Invalid horizontal index: ${horizontalIndex}`);
  }
  
  // Validation du contenu
  if (data.customText && data.customText.length > 2000) {
    throw new Error('Custom text cannot exceed 2000 characters');
  }
  if (data.customNote && data.customNote.length > 500) {
    throw new Error('Custom note cannot exceed 500 characters');
  }
  
  // Validation des liens
  if (data.linkedReferences && data.linkedReferences.length > 10) {
    throw new Error('Maximum 10 linked references allowed per cell');
  }
  if (data.linkedOfferings && data.linkedOfferings.length > 10) {
    throw new Error('Maximum 10 linked offerings allowed per cell');
  }
  
  // Mettre à jour la cellule
  const now = generateTimestamp();
  const updatedContent: CellContent = {
    ...existing.cells[verticalIndex][horizontalIndex].content,
    ...data,
    lastUpdated: now,
    updatedBy: user.userId
  };
  
  existing.cells[verticalIndex][horizontalIndex].content = updatedContent;
  existing.updatedAt = now;
  existing.updatedBy = user.userId;
  
  // Nettoyer les données avant sauvegarde
  const sanitizedMatrix = sanitizeForDynamoDB(existing);
  
  await repository.put(sanitizedMatrix);
  
  logInfo('Matrix cell updated successfully', { id, verticalIndex, horizontalIndex }, context.awsRequestId);
  return successResponse(existing.cells[verticalIndex][horizontalIndex], 200, context.awsRequestId);
}

// GET /solution-matrix/{id}/linked-data - Récupérer les données liées
async function getLinkedData(event: APIGatewayProxyEvent, context: Context): Promise<APIGatewayProxyResult> {
  const id = getPathParameter(event, 'id');
  logInfo('Getting linked data for solution matrix', { id }, context.awsRequestId);
  
  // Vérifier que la matrice existe
  const matrix = await repository.get(id);
  if (!matrix) {
    throw new Error(`Solution matrix with id ${id} not found`);
  }
  
  // Collecter tous les IDs liés
  const customerReferenceIds = new Set<string>();
  const packagedOfferingIds = new Set<string>();
  
  matrix.cells.forEach(row => {
    row.forEach(cell => {
      cell.content.linkedReferences.forEach(ref => customerReferenceIds.add(ref.id));
      cell.content.linkedOfferings.forEach(offer => packagedOfferingIds.add(offer.id));
    });
  });
  
  logInfo('Collected linked IDs', {
    customerReferences: customerReferenceIds.size,
    packagedOfferings: packagedOfferingIds.size
  }, context.awsRequestId);
  
  // Récupérer les données liées
  const customerReferences: CustomerReference[] = [];
  const packagedOfferings: PackagedOffering[] = [];
  
  // Récupérer les références clients
  if (customerReferenceIds.size > 0) {
    const customerRefsResult = await customerReferencesRepository.scan();
    const allCustomerRefs = customerRefsResult.items;
    customerReferences.push(...allCustomerRefs.filter(ref => customerReferenceIds.has(ref.id)));
  }
  
  // Récupérer les offres packagées
  if (packagedOfferingIds.size > 0) {
    const offeringsResult = await packagedOfferingsRepository.scan();
    const allOfferings = offeringsResult.items;
    packagedOfferings.push(...allOfferings.filter(offer => packagedOfferingIds.has(offer.id)));
  }
  
  const response: LinkedDataResponse = {
    customerReferences,
    packagedOfferings
  };
  
  logInfo('Linked data retrieved successfully', {
    customerReferences: customerReferences.length,
    packagedOfferings: packagedOfferings.length
  }, context.awsRequestId);
  
  return successResponse(response, 200, context.awsRequestId);
}

// POST /solution-matrix/{id}/validate-links - Valider des liens
async function validateLinks(event: APIGatewayProxyEvent, context: Context): Promise<APIGatewayProxyResult> {
  const id = getPathParameter(event, 'id');
  const data = parseJsonBody<ValidateLinksRequest>(event.body, event.isBase64Encoded);
  
  logInfo('Validating links for solution matrix', { id, linksCount: data.links.length }, context.awsRequestId);
  
  const validLinks: LinkedEntity[] = [];
  const invalidLinks: string[] = [];
  
  // Valider chaque lien
  for (const link of data.links) {
    try {
      if (link.type === 'customer-reference') {
        const customerRefsResult = await customerReferencesRepository.scan();
        const exists = customerRefsResult.items.some(ref => ref.id === link.id);
        if (exists) {
          validLinks.push(link);
        } else {
          invalidLinks.push(`Customer reference ${link.id} not found`);
        }
      } else if (link.type === 'packaged-offering') {
        const offeringsResult = await packagedOfferingsRepository.scan();
        const exists = offeringsResult.items.some(offer => offer.id === link.id);
        if (exists) {
          validLinks.push(link);
        } else {
          invalidLinks.push(`Packaged offering ${link.id} not found`);
        }
      } else {
        invalidLinks.push(`Invalid link type: ${link.type}`);
      }
    } catch (error) {
      invalidLinks.push(`Error validating ${link.type} ${link.id}: ${error}`);
    }
  }
  
  const response: ValidateLinksResponse = {
    validLinks,
    invalidLinks
  };
  
  logInfo('Links validation completed', {
    valid: validLinks.length,
    invalid: invalidLinks.length
  }, context.awsRequestId);
  
  return successResponse(response, 200, context.awsRequestId);
}

// ============================================================================
// ROADMAP HANDLERS
// ============================================================================

// Fonctions utilitaires pour la roadmap
function validateRoadmapConfig(data: CreateRoadmapRequest): void {
  validateRequiredFields(data, ['startQuarter', 'endQuarter']);
  
  if (!ROADMAP_VALIDATION.quarter.test(data.startQuarter)) {
    throw new Error('Invalid startQuarter format. Expected format: Q1 2026');
  }
  
  if (!ROADMAP_VALIDATION.quarter.test(data.endQuarter)) {
    throw new Error('Invalid endQuarter format. Expected format: Q4 2027');
  }
  
  // Vérifier que la date de fin est après la date de début
  const startYear = parseInt(data.startQuarter.split(' ')[1]);
  const startQ = parseInt(data.startQuarter.split(' ')[0].substring(1));
  const endYear = parseInt(data.endQuarter.split(' ')[1]);
  const endQ = parseInt(data.endQuarter.split(' ')[0].substring(1));
  
  if (endYear < startYear || (endYear === startYear && endQ <= startQ)) {
    throw new Error('End quarter must be after start quarter');
  }
}

function validateWorkstream(data: CreateWorkstreamRequest): void {
  validateRequiredFields(data, ['name']);
  validateStringLength(data.name, 1, 100, 'name');
  
  if (data.color && !ROADMAP_VALIDATION.hexColor.test(data.color)) {
    throw new Error('Invalid color format. Expected format: #RRGGBB');
  }
}

function validateActivity(data: CreateActivityRequest): void {
  validateRequiredFields(data, ['name', 'startDate', 'endDate']);
  validateStringLength(data.name, 1, 200, 'name');
  
  if (!ROADMAP_VALIDATION.dateFormat.test(data.startDate)) {
    throw new Error('Invalid startDate format. Expected format: YYYY-MM-DD');
  }
  
  if (!ROADMAP_VALIDATION.dateFormat.test(data.endDate)) {
    throw new Error('Invalid endDate format. Expected format: YYYY-MM-DD');
  }
  
  if (new Date(data.endDate) <= new Date(data.startDate)) {
    throw new Error('End date must be after start date');
  }
}

function validateMilestone(data: CreateMilestoneRequest): void {
  validateRequiredFields(data, ['name', 'date']);
  validateStringLength(data.name, 1, 200, 'name');
  
  if (!ROADMAP_VALIDATION.dateFormat.test(data.date)) {
    throw new Error('Invalid date format. Expected format: YYYY-MM-DD');
  }
  
  if (data.metric) {
    validateStringLength(data.metric, 0, 100, 'metric');
  }
}

// POST /solution-matrix/{id}/roadmap - Créer une roadmap
async function createRoadmap(event: APIGatewayProxyEvent, context: Context): Promise<APIGatewayProxyResult> {
  const id = getPathParameter(event, 'id');
  const user = getUserFromEvent(event);
  const data = parseJsonBody<CreateRoadmapRequest>(event.body, event.isBase64Encoded);
  
  logInfo('Creating roadmap for solution matrix', { id }, context.awsRequestId);
  
  // Validation
  validateRoadmapConfig(data);
  
  // Vérifier que la matrice existe
  const existing = await repository.get(id);
  if (!existing) {
    throw new Error(`Solution matrix with id ${id} not found`);
  }
  
  // Vérifier qu'il n'y a pas déjà une roadmap
  if (existing.roadmap) {
    throw new Error('Roadmap already exists for this matrix');
  }
  
  // Créer la roadmap vide (sans chantiers par défaut)
  const now = generateTimestamp();
  const roadmap: RoadmapConfig = {
    startQuarter: data.startQuarter,
    endQuarter: data.endQuarter,
    workstreams: [], // Pas de chantiers par défaut
    createdAt: now,
    updatedAt: now,
    createdBy: user.userId,
    updatedBy: user.userId
  };
  
  // Mettre à jour la matrice
  const updatedMatrix: SolutionMatrix = {
    ...existing,
    roadmap,
    updatedAt: now,
    updatedBy: user.userId
  };
  
  const sanitizedMatrix = sanitizeForDynamoDB(updatedMatrix);
  await repository.put(sanitizedMatrix);
  
  // Invalider le cache de completion si la matrice est associée à un Business Plan
  if (existing.businessPlanId) {
    completionCalculatorService.invalidateCompletionCache(existing.businessPlanId);
    logInfo('Completion cache invalidated for Business Plan', { businessPlanId: existing.businessPlanId }, context.awsRequestId);
  }
  
  logInfo('Roadmap created successfully', { id }, context.awsRequestId);
  return successResponse(roadmap, 201, context.awsRequestId);
}

// GET /solution-matrix/{id}/roadmap - Obtenir la roadmap
async function getRoadmap(event: APIGatewayProxyEvent, context: Context): Promise<APIGatewayProxyResult> {
  const id = getPathParameter(event, 'id');
  logInfo('Getting roadmap for solution matrix', { id }, context.awsRequestId);
  
  const matrix = await repository.get(id);
  if (!matrix) {
    throw new Error(`Solution matrix with id ${id} not found`);
  }
  
  if (!matrix.roadmap) {
    throw new Error('No roadmap found for this matrix');
  }
  
  logInfo('Roadmap retrieved successfully', { id }, context.awsRequestId);
  return successResponse(matrix.roadmap, 200, context.awsRequestId);
}

// PUT /solution-matrix/{id}/roadmap - Mettre à jour la roadmap
async function updateRoadmap(event: APIGatewayProxyEvent, context: Context): Promise<APIGatewayProxyResult> {
  const id = getPathParameter(event, 'id');
  const user = getUserFromEvent(event);
  const data = parseJsonBody<UpdateRoadmapRequest>(event.body, event.isBase64Encoded);
  
  logInfo('Updating roadmap for solution matrix', { id }, context.awsRequestId);
  
  const existing = await repository.get(id);
  if (!existing) {
    throw new Error(`Solution matrix with id ${id} not found`);
  }
  
  if (!existing.roadmap) {
    throw new Error('No roadmap found for this matrix');
  }
  
  // Validation des nouvelles données
  if (data.startQuarter && !ROADMAP_VALIDATION.quarter.test(data.startQuarter)) {
    throw new Error('Invalid startQuarter format');
  }
  if (data.endQuarter && !ROADMAP_VALIDATION.quarter.test(data.endQuarter)) {
    throw new Error('Invalid endQuarter format');
  }
  
  // Mettre à jour la roadmap
  const now = generateTimestamp();
  const updatedRoadmap: RoadmapConfig = {
    ...existing.roadmap,
    ...data,
    updatedAt: now,
    updatedBy: user.userId
  };
  
  const updatedMatrix: SolutionMatrix = {
    ...existing,
    roadmap: updatedRoadmap,
    updatedAt: now,
    updatedBy: user.userId
  };
  
  const sanitizedMatrix = sanitizeForDynamoDB(updatedMatrix);
  await repository.put(sanitizedMatrix);
  
  // Invalider le cache de completion si la matrice est associée à un Business Plan
  if (existing.businessPlanId) {
    completionCalculatorService.invalidateCompletionCache(existing.businessPlanId);
    logInfo('Completion cache invalidated for Business Plan', { businessPlanId: existing.businessPlanId }, context.awsRequestId);
  }
  
  logInfo('Roadmap updated successfully', { id }, context.awsRequestId);
  return successResponse(updatedRoadmap, 200, context.awsRequestId);
}

// DELETE /solution-matrix/{id}/roadmap - Supprimer la roadmap
async function deleteRoadmap(event: APIGatewayProxyEvent, context: Context): Promise<APIGatewayProxyResult> {
  const id = getPathParameter(event, 'id');
  const user = getUserFromEvent(event);
  
  logInfo('Deleting roadmap for solution matrix', { id }, context.awsRequestId);
  
  const existing = await repository.get(id);
  if (!existing) {
    throw new Error(`Solution matrix with id ${id} not found`);
  }
  
  if (!existing.roadmap) {
    throw new Error('No roadmap found for this matrix');
  }
  
  // Supprimer la roadmap
  const updatedMatrix: SolutionMatrix = {
    ...existing,
    roadmap: undefined,
    updatedAt: generateTimestamp(),
    updatedBy: user.userId
  };
  
  const sanitizedMatrix = sanitizeForDynamoDB(updatedMatrix);
  await repository.put(sanitizedMatrix);
  
  // Invalider le cache de completion si la matrice était associée à un Business Plan
  if (existing.businessPlanId) {
    completionCalculatorService.invalidateCompletionCache(existing.businessPlanId);
    logInfo('Completion cache invalidated for Business Plan', { businessPlanId: existing.businessPlanId }, context.awsRequestId);
  }
  
  logInfo('Roadmap deleted successfully', { id }, context.awsRequestId);
  return noContentResponse();
}

// POST /solution-matrix/{id}/roadmap/workstreams - Créer un chantier
async function createWorkstream(event: APIGatewayProxyEvent, context: Context): Promise<APIGatewayProxyResult> {
  const id = getPathParameter(event, 'id');
  const user = getUserFromEvent(event);
  const data = parseJsonBody<CreateWorkstreamRequest>(event.body, event.isBase64Encoded);
  
  logInfo('Creating workstream for roadmap', { id }, context.awsRequestId);
  
  validateWorkstream(data);
  
  const existing = await repository.get(id);
  if (!existing || !existing.roadmap) {
    throw new Error('Matrix or roadmap not found');
  }
  
  const newWorkstream: RoadmapWorkstream = {
    id: generateId(),
    name: data.name,
    color: data.color || DEFAULT_WORKSTREAM_COLORS[existing.roadmap.workstreams.length % DEFAULT_WORKSTREAM_COLORS.length],
    activities: [],
    milestones: [],
    order: existing.roadmap.workstreams.length
  };
  
  const now = generateTimestamp();
  const updatedRoadmap: RoadmapConfig = {
    ...existing.roadmap,
    workstreams: [...existing.roadmap.workstreams, newWorkstream],
    updatedAt: now,
    updatedBy: user.userId
  };
  
  const updatedMatrix: SolutionMatrix = {
    ...existing,
    roadmap: updatedRoadmap,
    updatedAt: now,
    updatedBy: user.userId
  };
  
  const sanitizedMatrix = sanitizeForDynamoDB(updatedMatrix);
  await repository.put(sanitizedMatrix);
  
  logInfo('Workstream created successfully', { id, workstreamId: newWorkstream.id }, context.awsRequestId);
  return successResponse(newWorkstream, 201, context.awsRequestId);
}

// POST /solution-matrix/{id}/roadmap/workstreams/{workstreamId}/activities - Créer une activité
async function createActivity(event: APIGatewayProxyEvent, context: Context): Promise<APIGatewayProxyResult> {
  const id = getPathParameter(event, 'id');
  const workstreamId = getPathParameter(event, 'workstreamId');
  const user = getUserFromEvent(event);
  const data = parseJsonBody<CreateActivityRequest>(event.body, event.isBase64Encoded);
  
  logInfo('Creating activity for workstream', { id, workstreamId }, context.awsRequestId);
  
  validateActivity(data);
  
  const existing = await repository.get(id);
  if (!existing || !existing.roadmap) {
    throw new Error('Matrix or roadmap not found');
  }
  
  const workstream = existing.roadmap.workstreams.find(ws => ws.id === workstreamId);
  if (!workstream) {
    throw new Error('Workstream not found');
  }
  
  const newActivity: RoadmapActivity = {
    id: generateId(),
    name: data.name,
    startDate: data.startDate,
    endDate: data.endDate,
    startQuarter: convertDateToQuarter(data.startDate),
    endQuarter: convertDateToQuarter(data.endDate),
    status: 'planned' as const,
    createdAt: generateTimestamp(),
    createdBy: user.userId
  };
  
  workstream.activities.push(newActivity);
  
  const now = generateTimestamp();
  const updatedMatrix: SolutionMatrix = {
    ...existing,
    roadmap: {
      ...existing.roadmap,
      updatedAt: now,
      updatedBy: user.userId
    },
    updatedAt: now,
    updatedBy: user.userId
  };
  
  const sanitizedMatrix = sanitizeForDynamoDB(updatedMatrix);
  await repository.put(sanitizedMatrix);
  
  logInfo('Activity created successfully', { id, workstreamId, activityId: newActivity.id }, context.awsRequestId);
  return successResponse(newActivity, 201, context.awsRequestId);
}

// POST /solution-matrix/{id}/roadmap/workstreams/{workstreamId}/milestones - Créer un milestone
async function createMilestone(event: APIGatewayProxyEvent, context: Context): Promise<APIGatewayProxyResult> {
  const id = getPathParameter(event, 'id');
  const workstreamId = getPathParameter(event, 'workstreamId');
  const user = getUserFromEvent(event);
  const data = parseJsonBody<CreateMilestoneRequest>(event.body, event.isBase64Encoded);
  
  logInfo('Creating milestone for workstream', { id, workstreamId }, context.awsRequestId);
  
  validateMilestone(data);
  
  const existing = await repository.get(id);
  if (!existing || !existing.roadmap) {
    throw new Error('Matrix or roadmap not found');
  }
  
  const workstream = existing.roadmap.workstreams.find(ws => ws.id === workstreamId);
  if (!workstream) {
    throw new Error('Workstream not found');
  }
  
  const newMilestone: RoadmapMilestone = {
    id: generateId(),
    name: data.name,
    date: data.date,
    quarter: convertDateToQuarter(data.date),
    metric: data.metric,
    status: 'planned' as const,
    createdAt: generateTimestamp(),
    createdBy: user.userId
  };
  
  workstream.milestones.push(newMilestone);
  
  const now = generateTimestamp();
  const updatedMatrix: SolutionMatrix = {
    ...existing,
    roadmap: {
      ...existing.roadmap,
      updatedAt: now,
      updatedBy: user.userId
    },
    updatedAt: now,
    updatedBy: user.userId
  };
  
  const sanitizedMatrix = sanitizeForDynamoDB(updatedMatrix);
  await repository.put(sanitizedMatrix);
  
  logInfo('Milestone created successfully', { id, workstreamId, milestoneId: newMilestone.id }, context.awsRequestId);
  return successResponse(newMilestone, 201, context.awsRequestId);
}

// GET /solution-matrix/by-business-plan/{businessPlanId} - Obtenir la matrice d'un Business Plan
async function getMatrixByBusinessPlan(event: APIGatewayProxyEvent, context: Context): Promise<APIGatewayProxyResult> {
  const businessPlanId = getPathParameter(event, 'businessPlanId');
  logInfo('Getting solution matrix by business plan', { businessPlanId }, context.awsRequestId);
  
  // Utiliser l'index BusinessPlanIndex pour récupérer la matrice
  const result = await repository.queryByIndex(
    'BusinessPlanIndex',
    'businessPlanId = :businessPlanId',
    { ':businessPlanId': businessPlanId }
  );
  
  if (result.length === 0) {
    logInfo('No solution matrix found for business plan', { businessPlanId }, context.awsRequestId);
    return successResponse(null, 200, context.awsRequestId);
  }
  
  // Retourner la première matrice trouvée (il ne devrait y en avoir qu'une par Business Plan)
  const matrix = result[0];
  logInfo('Solution matrix retrieved successfully by business plan', { businessPlanId, matrixId: matrix.id }, context.awsRequestId);
  return successResponse(matrix, 200, context.awsRequestId);
}

// PATCH /solution-matrix/{id} - Mettre à jour l'association businessPlanId
async function patchSolutionMatrix(event: APIGatewayProxyEvent, context: Context): Promise<APIGatewayProxyResult> {
  const id = getPathParameter(event, 'id');
  const user = getUserFromEvent(event);
  const data = parseJsonBody<{ businessPlanId?: string }>(event.body, event.isBase64Encoded);
  
  logInfo('Patching solution matrix', { id, businessPlanId: data.businessPlanId }, context.awsRequestId);
  
  // Vérifier que la matrice existe
  const existing = await repository.get(id);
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
  
  // Nettoyer les données avant sauvegarde
  const sanitizedMatrix = sanitizeForDynamoDB(updatedMatrix);
  
  await repository.put(sanitizedMatrix);
  
  logInfo('Solution matrix patched successfully', { id, businessPlanId: data.businessPlanId }, context.awsRequestId);
  return successResponse(sanitizedMatrix, 200, context.awsRequestId);
}

// Handler principal avec routage
export const handler = withErrorHandling(async (event: APIGatewayProxyEvent, context: Context): Promise<APIGatewayProxyResult> => {
  // Gestion des événements de test direct (non API Gateway)
  if (!event.httpMethod) {
    logInfo('Direct Lambda test event received', event, context.awsRequestId);
    return successResponse({
      message: 'Solution Matrix Lambda function is working correctly',
      timestamp: generateTimestamp(),
      functionName: 'solution-matrix',
      testEvent: event
    }, 200, context.awsRequestId);
  }

  // Gestion CORS preflight
  if (event.httpMethod === 'OPTIONS') {
    // Gestion spéciale pour les routes d'export
    if (event.path && event.path.includes('/export/')) {
      return await exportOptionsHandler(event);
    }
    return corsResponse();
  }
  
  const method = event.httpMethod;
  const pathParameters = event.pathParameters;
  const path = event.path || event.resource || '';
  
  // Routage basé sur la méthode HTTP et les paramètres
  switch (method) {
    case 'GET':
      if (path.includes('/roadmap') && !path.includes('/workstreams')) {
        return await getRoadmap(event, context);
      } else if (path.includes('/linked-data')) {
        return await getLinkedData(event, context);
      } else if (path.includes('/by-business-plan/')) {
        return await getMatrixByBusinessPlan(event, context);
      } else if (pathParameters?.id) {
        return await getSolutionMatrix(event, context);
      } else {
        return await listSolutionMatrices(event, context);
      }
    
    case 'POST':
      if (path.includes('/export/pptx')) {
        console.log('🎯 Route export PPTX détectée:', path);
        return await exportHandler(event);
      } else if (path.includes('/roadmap/workstreams') && path.includes('/milestones')) {
        return await createMilestone(event, context);
      } else if (path.includes('/roadmap/workstreams') && path.includes('/activities')) {
        return await createActivity(event, context);
      } else if (path.includes('/roadmap/workstreams')) {
        return await createWorkstream(event, context);
      } else if (path.includes('/roadmap')) {
        return await createRoadmap(event, context);
      } else if (path.includes('/validate-links')) {
        return await validateLinks(event, context);
      } else {
        return await createSolutionMatrix(event, context);
      }
    
    case 'PUT':
      if (path.includes('/roadmap') && !path.includes('/workstreams')) {
        return await updateRoadmap(event, context);
      } else if (path.includes('/cell/')) {
        return await updateMatrixCell(event, context);
      } else if (pathParameters?.id) {
        return await updateSolutionMatrix(event, context);
      }
      break;
    
    case 'PATCH':
      if (pathParameters?.id) {
        return await patchSolutionMatrix(event, context);
      }
      break;
    
    case 'DELETE':
      if (path.includes('/roadmap') && !path.includes('/workstreams')) {
        return await deleteRoadmap(event, context);
      } else if (pathParameters?.id) {
        return await deleteSolutionMatrix(event, context);
      }
      break;
  }
  
  return methodNotAllowedResponse(method, context.awsRequestId);
});