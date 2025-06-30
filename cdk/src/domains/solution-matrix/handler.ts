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
  SolutionMatrixStatus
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
  validateStringLength
} from '../../shared/utils/validation.utils';

// Repository DynamoDB pour Solution Matrix
const repository = createRepository<SolutionMatrix>(process.env.SOLUTION_MATRIX_TABLE_NAME!);

// Repositories pour les entités liées
const customerReferencesRepository = createRepository<CustomerReference>(process.env.CUSTOMER_REFERENCES_TABLE_NAME!);
const packagedOfferingsRepository = createRepository<PackagedOffering>(process.env.PACKAGED_OFFERINGS_TABLE_NAME!);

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

// Validation spécifique au domaine Solution Matrix
function validateSolutionMatrix(data: CreateSolutionMatrixRequest): void {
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
  
  logInfo('Pagination params', { page, limit, status, search }, context.awsRequestId);
  
  // Récupérer TOUS les éléments d'abord
  const result = await repository.scan();
  let allItems = result.items;
  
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
  const data = parseJsonBody<CreateSolutionMatrixRequest>(event.body, event.isBase64Encoded);
  
  logInfo('Creating solution matrix', { name: data.name }, context.awsRequestId);
  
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
    status: data.status || 'draft',
    createdAt: now,
    updatedAt: now,
    createdBy: user.userId,
    updatedBy: user.userId,
  };
  
  // Nettoyer les données avant sauvegarde pour éviter les problèmes DynamoDB
  const sanitizedMatrix = sanitizeForDynamoDB(solutionMatrix);
  
  // Sauvegarde
  await repository.put(sanitizedMatrix);
  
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
  
  // Si les dimensions changent, réinitialiser les cellules
  let updatedCells = existing.cells;
  if (data.verticals || data.horizontals) {
    const newVerticals = data.verticals || existing.verticals;
    const newHorizontals = data.horizontals || existing.horizontals;
    updatedCells = initializeEmptyCells(newVerticals, newHorizontals, user.userId);
  }
  
  // Mise à jour
  const updatedMatrix: SolutionMatrix = {
    ...existing,
    ...data,
    id, // S'assurer que l'ID ne change pas
    cells: data.cells || updatedCells,
    updatedAt: generateTimestamp(),
    updatedBy: user.userId,
  };
  
  // Nettoyer les données avant sauvegarde pour éviter les problèmes DynamoDB
  const sanitizedMatrix = sanitizeForDynamoDB(updatedMatrix);
  
  await repository.put(sanitizedMatrix);
  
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
    return corsResponse();
  }
  
  const method = event.httpMethod;
  const pathParameters = event.pathParameters;
  const path = event.path || event.resource || '';
  
  // Routage basé sur la méthode HTTP et les paramètres
  switch (method) {
    case 'GET':
      if (path.includes('/linked-data')) {
        return await getLinkedData(event, context);
      } else if (pathParameters?.id) {
        return await getSolutionMatrix(event, context);
      } else {
        return await listSolutionMatrices(event, context);
      }
    
    case 'POST':
      if (path.includes('/validate-links')) {
        return await validateLinks(event, context);
      } else {
        return await createSolutionMatrix(event, context);
      }
    
    case 'PUT':
      if (path.includes('/cell/')) {
        return await updateMatrixCell(event, context);
      } else if (pathParameters?.id) {
        return await updateSolutionMatrix(event, context);
      }
      break;
    
    case 'DELETE':
      if (pathParameters?.id) {
        return await deleteSolutionMatrix(event, context);
      }
      break;
  }
  
  return methodNotAllowedResponse(method, context.awsRequestId);
});