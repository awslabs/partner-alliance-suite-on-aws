import { APIGatewayProxyEvent, APIGatewayProxyResult, Context } from 'aws-lambda';
import {
  APNDesignation,
  CreateAPNDesignationRequest,
  UpdateAPNDesignationRequest,
  APNDesignationType,
  APNDesignationStatus,
  APN_DESIGNATION_TYPES,
  APN_DESIGNATION_STATUSES,
  AVAILABLE_DESIGNATIONS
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
import { ValidationError } from '../../shared/types';
import {
  validateRequiredFields,
  validateFieldTypes,
  validateEnumField,
  validateStringLength,
  isValidISODate
} from '../../shared/utils/validation.utils';

// Repository DynamoDB pour APN Designations
const repository = createRepository<APNDesignation>(process.env.APN_DESIGNATIONS_TABLE_NAME!);

// Validation spécifique au domaine APN Designations
function validateAPNDesignation(data: CreateAPNDesignationRequest): void {
  // Champs requis
  validateRequiredFields(data, [
    'nom', 'type', 'designation', 'statut'
  ]);

  // Types de champs
  validateFieldTypes(data, {
    nom: 'string',
    type: 'string',
    designation: 'string',
    statut: 'string',
    dateObtention: 'string',
    dateRenouvellement: 'string',
    packagedOfferingId: 'string'
  });

  // Validation des références clients (avec valeur par défaut si non fournie)
  if (data.customerReferenceIds === undefined) {
    data.customerReferenceIds = [];
  }
  
  if (!Array.isArray(data.customerReferenceIds)) {
    throw new Error('customerReferenceIds doit être un tableau');
  }
  
  if (data.customerReferenceIds.length > 4) {
    throw new Error('Maximum 4 références clients autorisées');
  }

  // Validation des IDs de références clients
  data.customerReferenceIds.forEach((id, index) => {
    if (typeof id !== 'string' || id.trim().length === 0) {
      throw new Error(`ID de référence client invalide à l'index ${index}`);
    }
  });

  // Validation de l'ID d'offre packagée si fourni
  if (data.packagedOfferingId && (typeof data.packagedOfferingId !== 'string' || data.packagedOfferingId.trim().length === 0)) {
    throw new Error('ID d\'offre packagée invalide');
  }

  // Validation des longueurs
  validateStringLength(data.nom, 2, 200, 'nom');
  validateStringLength(data.designation, 2, 200, 'designation');

  // Validation des énumérations
  const validTypes = APN_DESIGNATION_TYPES.map(t => t.value);
  validateEnumField(data.type, validTypes, 'type');

  const validStatuses = APN_DESIGNATION_STATUSES.map(s => s.value);
  validateEnumField(data.statut, validStatuses, 'statut');

  // Validation que la désignation existe pour le type donné
  const availableDesignations = AVAILABLE_DESIGNATIONS[data.type];
  if (!availableDesignations.includes(data.designation)) {
    throw new ValidationError(`La désignation "${data.designation}" n'est pas disponible pour le type "${data.type}"`);
  }

  // Validation des dates si fournies
  if (data.dateObtention && !isValidISODate(data.dateObtention)) {
    throw new ValidationError('Format de date d\'obtention invalide');
  }
  if (data.dateRenouvellement && !isValidISODate(data.dateRenouvellement)) {
    throw new ValidationError('Format de date de renouvellement invalide');
  }

  // Validation logique des dates
  if (data.dateObtention && data.dateRenouvellement) {
    const dateObtention = new Date(data.dateObtention);
    const dateRenouvellement = new Date(data.dateRenouvellement);
    if (dateRenouvellement <= dateObtention) {
      throw new Error('La date de renouvellement doit être postérieure à la date d\'obtention');
    }
  }

  // Validation logique du statut et des dates
  if (data.statut === 'passée' && !data.dateObtention) {
    throw new Error('Une date d\'obtention est requise pour une désignation passée');
  }
}

// GET /api/apn-designations - Lister toutes les désignations
async function listAPNDesignations(event: APIGatewayProxyEvent, context: Context): Promise<APIGatewayProxyResult> {
  logInfo('Listing APN designations', undefined, context.awsRequestId);

  const { page, limit } = getPaginationParams(event);

  // Filtrage par statut si spécifié
  const statut = event.queryStringParameters?.statut;
  const type = event.queryStringParameters?.type;
  const search = event.queryStringParameters?.search;

  let items: APNDesignation[];
  
  if (statut) {
    // Utiliser l'index StatusIndex si disponible
    try {
      items = await repository.queryByIndex(
        'StatusIndex',
        '#status = :status',
        { ':status': statut },
        undefined,
        { '#status': 'status' }
      );
    } catch (error) {
      // Fallback vers scan si l'index n'existe pas
      const result = await repository.scan();
      items = result.items.filter((item: APNDesignation) => item.statut === statut);
    }
  } else {
    // Scan général
    const result = await repository.scan();
    items = result.items;
  }
  
  // Migration des données existantes pour compatibilité
  items = items.map((item: APNDesignation) => ({
    ...item,
    customerReferenceIds: item.customerReferenceIds || [],
    packagedOfferingId: item.packagedOfferingId || undefined
  }));

  // Filtrage côté application
  if (type) {
    items = items.filter((item: APNDesignation) => item.type === type);
  }

  if (search) {
    const searchLower = search.toLowerCase();
    items = items.filter((item: APNDesignation) =>
      item.nom.toLowerCase().includes(searchLower) ||
      item.designation.toLowerCase().includes(searchLower)
    );
  }

  // Tri par date de création (plus récent en premier)
  items.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());

  // Pagination côté application
  const total = items.length;
  const offset = (page - 1) * limit;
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

  logInfo('APN designations listed successfully', { count: paginatedItems.length, total }, context.awsRequestId);
  return response;
}

// GET /api/apn-designations/{id} - Obtenir une désignation spécifique
async function getAPNDesignation(event: APIGatewayProxyEvent, context: Context): Promise<APIGatewayProxyResult> {
  const id = getPathParameter(event, 'id');
  logInfo('Getting APN designation', { id }, context.awsRequestId);

  const item = await repository.get(id);
  if (!item) {
    throw new Error(`Désignation APN avec l'ID ${id} introuvable`);
  }

  // Migration des données existantes pour compatibilité
  const migratedItem = {
    ...item,
    customerReferenceIds: item.customerReferenceIds || [],
    packagedOfferingId: item.packagedOfferingId || undefined
  };

  logInfo('APN designation retrieved successfully', { id }, context.awsRequestId);
  return successResponse(migratedItem, 200, context.awsRequestId);
}

// POST /api/apn-designations - Créer une nouvelle désignation
async function createAPNDesignation(event: APIGatewayProxyEvent, context: Context): Promise<APIGatewayProxyResult> {
  const user = getUserFromEvent(event);
  const data = parseJsonBody<CreateAPNDesignationRequest>(event.body, event.isBase64Encoded);

  logInfo('Creating APN designation', { nom: data.nom, type: data.type, designation: data.designation }, context.awsRequestId);

  // Validation
  validateAPNDesignation(data);

  // Vérifier qu'une désignation avec le même nom n'existe pas déjà
  const existingItems = await repository.scan(100, undefined);
  const duplicateName = existingItems.items.find((item: APNDesignation) => 
    item.nom.toLowerCase() === data.nom.toLowerCase()
  );
  
  if (duplicateName) {
    throw new Error(`Une désignation avec le nom "${data.nom}" existe déjà`);
  }

  // Création de l'entité
  const now = generateTimestamp();
  const apnDesignation: APNDesignation = {
    id: generateId(),
    nom: data.nom,
    type: data.type,
    designation: data.designation,
    statut: data.statut,
    dateObtention: data.dateObtention,
    dateRenouvellement: data.dateRenouvellement,
    customerReferenceIds: data.customerReferenceIds || [],
    packagedOfferingId: data.packagedOfferingId || undefined,
    createdAt: now,
    updatedAt: now,
    createdBy: user.userId,
    updatedBy: user.userId,
  };

  // Sauvegarde
  await repository.put(apnDesignation);

  logInfo('APN designation created successfully', { id: apnDesignation.id }, context.awsRequestId);
  return successResponse(apnDesignation, 201, context.awsRequestId);
}

// PUT /api/apn-designations/{id} - Mettre à jour une désignation
async function updateAPNDesignation(event: APIGatewayProxyEvent, context: Context): Promise<APIGatewayProxyResult> {
  const id = getPathParameter(event, 'id');
  const user = getUserFromEvent(event);
  const data = parseJsonBody<UpdateAPNDesignationRequest>(event.body, event.isBase64Encoded);

  logInfo('Updating APN designation', { id, data }, context.awsRequestId);

  // Vérifier que la désignation existe
  const existing = await repository.get(id);
  if (!existing) {
    throw new Error(`Désignation APN avec l'ID ${id} introuvable`);
  }

  // Validation des données de mise à jour
  if (data.nom) {
    validateStringLength(data.nom, 2, 200, 'nom');
    
    // Vérifier qu'une autre désignation avec le même nom n'existe pas déjà
    const existingItems = await repository.scan(100, undefined);
    const duplicateName = existingItems.items.find((item: APNDesignation) =>
      item.id !== id && item.nom.toLowerCase() === data.nom!.toLowerCase()
    );
    
    if (duplicateName) {
      throw new Error(`Une autre désignation avec le nom "${data.nom}" existe déjà`);
    }
  }

  if (data.designation) {
    validateStringLength(data.designation, 2, 200, 'designation');
  }

  if (data.type) {
    const validTypes = APN_DESIGNATION_TYPES.map(t => t.value);
    validateEnumField(data.type, validTypes, 'type');
    
    // Si le type change, vérifier que la désignation est compatible
    if (data.designation || data.type !== existing.type) {
      const designationToCheck = data.designation || existing.designation;
      const typeToCheck = data.type;
      const availableDesignations = AVAILABLE_DESIGNATIONS[typeToCheck];
      if (!availableDesignations.includes(designationToCheck)) {
        throw new ValidationError(`La désignation "${designationToCheck}" n'est pas disponible pour le type "${typeToCheck}"`);
      }
    }
  }

  if (data.statut) {
    const validStatuses = APN_DESIGNATION_STATUSES.map(s => s.value);
    validateEnumField(data.statut, validStatuses, 'statut');
  }

  // Validation des dates si fournies
  if (data.dateObtention && !isValidISODate(data.dateObtention)) {
    throw new ValidationError('Format de date d\'obtention invalide');
  }
  if (data.dateRenouvellement && !isValidISODate(data.dateRenouvellement)) {
    throw new ValidationError('Format de date de renouvellement invalide');
  }

  // Validation logique des dates
  const finalDateObtention = data.dateObtention || existing.dateObtention;
  const finalDateRenouvellement = data.dateRenouvellement || existing.dateRenouvellement;
  
  if (finalDateObtention && finalDateRenouvellement) {
    const dateObtention = new Date(finalDateObtention);
    const dateRenouvellement = new Date(finalDateRenouvellement);
    if (dateRenouvellement <= dateObtention) {
      throw new Error('La date de renouvellement doit être postérieure à la date d\'obtention');
    }
  }

  // Validation logique du statut et des dates
  const finalStatut = data.statut || existing.statut;
  if (finalStatut === 'passée' && !finalDateObtention) {
    throw new Error('Une date d\'obtention est requise pour une désignation passée');
  }

  // Validation des références clients si fournies
  if (data.customerReferenceIds !== undefined) {
    if (!Array.isArray(data.customerReferenceIds)) {
      throw new Error('customerReferenceIds doit être un tableau');
    }
    
    if (data.customerReferenceIds.length > 4) {
      throw new Error('Maximum 4 références clients autorisées');
    }

    // Validation des IDs de références clients
    data.customerReferenceIds.forEach((id, index) => {
      if (typeof id !== 'string' || id.trim().length === 0) {
        throw new Error(`ID de référence client invalide à l'index ${index}`);
      }
    });
  }

  // Validation de l'ID d'offre packagée si fourni
  if (data.packagedOfferingId !== undefined && data.packagedOfferingId !== "" && (typeof data.packagedOfferingId !== 'string' || data.packagedOfferingId.trim().length === 0)) {
    throw new Error('ID d\'offre packagée invalide');
  }

  // Mise à jour
  const updatedDesignation: APNDesignation = {
    ...existing,
    ...data,
    id, // S'assurer que l'ID ne change pas
    updatedAt: generateTimestamp(),
    updatedBy: user.userId,
  };

  await repository.put(updatedDesignation);

  logInfo('APN designation updated successfully', { id }, context.awsRequestId);
  return successResponse(updatedDesignation, 200, context.awsRequestId);
}

// DELETE /api/apn-designations/{id} - Supprimer une désignation
async function deleteAPNDesignation(event: APIGatewayProxyEvent, context: Context): Promise<APIGatewayProxyResult> {
  const id = getPathParameter(event, 'id');
  logInfo('Deleting APN designation', { id }, context.awsRequestId);

  // Vérifier que la désignation existe
  const existing = await repository.get(id);
  if (!existing) {
    throw new Error(`Désignation APN avec l'ID ${id} introuvable`);
  }

  await repository.delete(id);

  logInfo('APN designation deleted successfully', { id }, context.awsRequestId);
  return noContentResponse();
}

// GET /api/apn-designations/stats - Obtenir les statistiques
async function getAPNDesignationsStats(event: APIGatewayProxyEvent, context: Context): Promise<APIGatewayProxyResult> {
  logInfo('Getting APN designations stats', undefined, context.awsRequestId);

  const result = await repository.scan(1000, undefined);
  const items = result.items;

  // Calculer les statistiques
  const stats = {
    total: items.length,
    byStatut: {} as Record<string, number>,
    byType: {} as Record<string, number>,
    passees: items.filter((item: APNDesignation) => item.statut === 'passée').length,
    enCours: items.filter((item: APNDesignation) => item.statut === 'en cours').length,
    aRenouveler: items.filter((item: APNDesignation) => {
      if (!item.dateRenouvellement) return false;
      const renewalDate = new Date(item.dateRenouvellement);
      const threeMonthsFromNow = new Date();
      threeMonthsFromNow.setMonth(threeMonthsFromNow.getMonth() + 3);
      return renewalDate <= threeMonthsFromNow;
    }).length
  };

  // Compter par statut
  APN_DESIGNATION_STATUSES.forEach(status => {
    stats.byStatut[status.value] = items.filter((item: APNDesignation) => item.statut === status.value).length;
  });

  // Compter par type
  APN_DESIGNATION_TYPES.forEach(type => {
    stats.byType[type.value] = items.filter((item: APNDesignation) => item.type === type.value).length;
  });

  logInfo('APN designations stats retrieved successfully', stats, context.awsRequestId);
  return successResponse(stats, 200, context.awsRequestId);
}

// GET /api/apn-designations/metadata - Obtenir les métadonnées (types, statuts, désignations disponibles)
async function getAPNDesignationsMetadata(event: APIGatewayProxyEvent, context: Context): Promise<APIGatewayProxyResult> {
  logInfo('Getting APN designations metadata', undefined, context.awsRequestId);

  const metadata = {
    types: APN_DESIGNATION_TYPES,
    statuses: APN_DESIGNATION_STATUSES,
    availableDesignations: AVAILABLE_DESIGNATIONS
  };

  logInfo('APN designations metadata retrieved successfully', undefined, context.awsRequestId);
  return successResponse(metadata, 200, context.awsRequestId);
}

// Handler principal avec routage
export const handler = withErrorHandling(async (event: APIGatewayProxyEvent, context: Context): Promise<APIGatewayProxyResult> => {
  // Gestion des événements de test direct (non API Gateway)
  if (!event.httpMethod) {
    logInfo('Direct Lambda test event received', event, context.awsRequestId);
    return successResponse({
      message: 'APN Designations Lambda function is working correctly',
      timestamp: generateTimestamp(),
      functionName: 'apn-designations',
      testEvent: event
    }, 200, context.awsRequestId);
  }

  // Gestion CORS preflight
  if (event.httpMethod === 'OPTIONS') {
    return corsResponse();
  }

  const method = event.httpMethod;
  const pathParameters = event.pathParameters;
  const path = event.path;

  // Routage basé sur la méthode HTTP et les paramètres
  switch (method) {
    case 'GET':
      // Routes spéciales
      if (path.endsWith('/stats')) {
        return await getAPNDesignationsStats(event, context);
      }
      if (path.endsWith('/metadata')) {
        return await getAPNDesignationsMetadata(event, context);
      }
      
      // Routes standard
      if (pathParameters?.id) {
        return await getAPNDesignation(event, context);
      } else {
        return await listAPNDesignations(event, context);
      }

    case 'POST':
      return await createAPNDesignation(event, context);

    case 'PUT':
      if (pathParameters?.id) {
        return await updateAPNDesignation(event, context);
      }
      break;

    case 'DELETE':
      if (pathParameters?.id) {
        return await deleteAPNDesignation(event, context);
      }
      break;
  }

  return methodNotAllowedResponse(method, context.awsRequestId);
});
