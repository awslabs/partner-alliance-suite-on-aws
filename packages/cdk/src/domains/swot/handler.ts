import { APIGatewayProxyEvent, APIGatewayProxyResult, Context } from 'aws-lambda';
import {
  SwotItem,
  CreateSwotItemRequest,
  UpdateSwotItemRequest,
  BusinessPlan,
  SWOT_CATEGORIES
} from '../../shared/types';
import { createRepository } from '../../shared/infrastructure/dynamodb-client';
import { completionCalculatorService } from '../../shared/services/completion-calculator.service';
import {
  successResponse,
  noContentResponse,
  methodNotAllowedResponse,
  corsResponse
} from '../../shared/utils/response.utils';
import {
  withErrorHandling,
  parseJsonBody,
  getPathParameter,
  getUserFromEvent,
  generateId,
  generateTimestamp,
  logInfo,
  getHttpMethod
} from '../../shared/utils/error.utils';
import {
  validateRequiredFields,
  validateFieldTypes,
  validateStringLength,
  validateEnumField
} from '../../shared/utils/validation.utils';
import { SwotPptxService } from '../business-plan/services/swot-pptx.service';

// Repository DynamoDB pour SWOT
const repository = createRepository<SwotItem>(process.env.SWOT_TABLE_NAME!);
const businessPlansRepository = createRepository<BusinessPlan>(process.env.BUSINESS_PLANS_TABLE_NAME!);

// Validation spécifique au domaine SWOT
function validateSwotItem(data: CreateSwotItemRequest): void {
  // Champs requis
  validateRequiredFields(data, ['businessPlanId', 'category', 'title', 'description', 'actionPlan', 'position']);

  // Types de champs
  validateFieldTypes(data, {
    businessPlanId: 'string',
    category: 'string',
    title: 'string',
    description: 'string',
    actionPlan: 'string',
    position: 'object'
  });

  // Validation du titre
  validateStringLength(data.title, 1, 100, 'title');
  
  // Validation de la description
  validateStringLength(data.description, 1, 1000, 'description');
  
  // Validation du plan d'action
  validateStringLength(data.actionPlan, 1, 1000, 'actionPlan');
  
  // Validation de la catégorie
  const validCategories = SWOT_CATEGORIES.map(cat => cat.value);
  validateEnumField(data.category, validCategories, 'category');
  
  // Validation de la position
  if (!data.position || typeof data.position.x !== 'number' || typeof data.position.y !== 'number') {
    throw new Error('Position must be an object with numeric x and y properties');
  }
}

// GET /swot/business-plan/{businessPlanId} - Récupérer tous les éléments SWOT d'un Business Plan
async function getSwotItemsByBusinessPlan(event: APIGatewayProxyEvent, context: Context): Promise<APIGatewayProxyResult> {
  const businessPlanId = getPathParameter(event, 'businessPlanId');
  logInfo('Getting SWOT items for business plan', { businessPlanId }, context.awsRequestId);
  
  // Vérifier que le Business Plan existe
  const businessPlan = await businessPlansRepository.get(businessPlanId);
  if (!businessPlan) {
    const error = new Error(`Business plan with id ${businessPlanId} not found`);
    (error as any).statusCode = 404;
    throw error;
  }
  
  // Récupérer les éléments SWOT via l'index BusinessPlanIndex
  const result = await repository.queryByIndex(
    'BusinessPlanIndex',
    'businessPlanId = :businessPlanId',
    { ':businessPlanId': businessPlanId }
  );
  
  // Organiser par catégorie
  const swotByCategory = {
    strengths: result.filter(item => item.category === 'strengths'),
    weaknesses: result.filter(item => item.category === 'weaknesses'),
    opportunities: result.filter(item => item.category === 'opportunities'),
    threats: result.filter(item => item.category === 'threats')
  };
  
  logInfo('SWOT items retrieved successfully', { 
    businessPlanId, 
    total: result.length,
    strengths: swotByCategory.strengths.length,
    weaknesses: swotByCategory.weaknesses.length,
    opportunities: swotByCategory.opportunities.length,
    threats: swotByCategory.threats.length
  }, context.awsRequestId);
  
  return successResponse({
    businessPlanId,
    items: result,
    itemsByCategory: swotByCategory
  }, 200, context.awsRequestId);
}

// POST /swot/{businessPlanId}/items - Créer un nouvel élément SWOT
async function createSwotItem(event: APIGatewayProxyEvent, context: Context): Promise<APIGatewayProxyResult> {
  const businessPlanId = getPathParameter(event, 'businessPlanId');
  const user = getUserFromEvent(event);
  const data = parseJsonBody<CreateSwotItemRequest>(event.body, event.isBase64Encoded);
  
  // S'assurer que le businessPlanId correspond
  data.businessPlanId = businessPlanId;
  
  logInfo('Creating SWOT item', { businessPlanId, category: data.category, title: data.title }, context.awsRequestId);
  
  // Vérifier que le Business Plan existe
  const businessPlan = await businessPlansRepository.get(businessPlanId);
  if (!businessPlan) {
    const error = new Error(`Business plan with id ${businessPlanId} not found`);
    (error as any).statusCode = 404;
    throw error;
  }
  
  // Validation
  try {
    validateSwotItem(data);
  } catch (validationError) {
    const error = validationError as Error;
    (error as any).statusCode = 400;
    throw error;
  }
  
  // Création de l'entité
  const now = generateTimestamp();
  const swotItem: SwotItem = {
    id: generateId(),
    businessPlanId: data.businessPlanId,
    category: data.category,
    title: data.title,
    description: data.description,
    actionPlan: data.actionPlan,
    position: data.position,
    createdAt: now,
    updatedAt: now,
    createdBy: user.userId,
    updatedBy: user.userId,
  };
  
  // Sauvegarde
  await repository.put(swotItem);
  
  // Invalider le cache de completion pour le Business Plan
  completionCalculatorService.invalidateCompletionCache(businessPlanId);
  logInfo('Completion cache invalidated for Business Plan', { businessPlanId }, context.awsRequestId);
  
  logInfo('SWOT item created successfully', { id: swotItem.id, businessPlanId }, context.awsRequestId);
  return successResponse(swotItem, 201, context.awsRequestId);
}

// PUT /swot/items/{id} - Mettre à jour un élément SWOT
async function updateSwotItem(event: APIGatewayProxyEvent, context: Context): Promise<APIGatewayProxyResult> {
  const id = getPathParameter(event, 'id');
  const user = getUserFromEvent(event);
  const data = parseJsonBody<UpdateSwotItemRequest>(event.body, event.isBase64Encoded);
  
  logInfo('Updating SWOT item', { id }, context.awsRequestId);
  
  // Vérifier que l'élément SWOT existe
  const existing = await repository.get(id);
  if (!existing) {
    const error = new Error(`SWOT item with id ${id} not found`);
    (error as any).statusCode = 404;
    throw error;
  }
  
  // Validation des données de mise à jour
  try {
    if (data.title) validateStringLength(data.title, 1, 100, 'title');
    if (data.description) validateStringLength(data.description, 1, 1000, 'description');
    if (data.actionPlan) validateStringLength(data.actionPlan, 1, 1000, 'actionPlan');
    if (data.category) {
      const validCategories = SWOT_CATEGORIES.map(cat => cat.value);
      validateEnumField(data.category, validCategories, 'category');
    }
    if (data.position && (typeof data.position.x !== 'number' || typeof data.position.y !== 'number')) {
      const error = new Error('Position must be an object with numeric x and y properties');
      (error as any).statusCode = 400;
      throw error;
    }
  } catch (validationError) {
    const error = validationError as Error;
    if (!(error as any).statusCode) {
      (error as any).statusCode = 400;
    }
    throw error;
  }
  
  // Mise à jour
  const updatedSwotItem: SwotItem = {
    ...existing,
    ...data,
    id, // S'assurer que l'ID ne change pas
    businessPlanId: existing.businessPlanId, // Ne pas permettre de changer le Business Plan
    updatedAt: generateTimestamp(),
    updatedBy: user.userId,
  };
  
  await repository.put(updatedSwotItem);
  
  // Invalider le cache de completion pour le Business Plan
  completionCalculatorService.invalidateCompletionCache(existing.businessPlanId);
  logInfo('Completion cache invalidated for Business Plan', { businessPlanId: existing.businessPlanId }, context.awsRequestId);
  
  logInfo('SWOT item updated successfully', { id }, context.awsRequestId);
  return successResponse(updatedSwotItem, 200, context.awsRequestId);
}

// DELETE /swot/items/{id} - Supprimer un élément SWOT
async function deleteSwotItem(event: APIGatewayProxyEvent, context: Context): Promise<APIGatewayProxyResult> {
  const id = getPathParameter(event, 'id');
  logInfo('Deleting SWOT item', { id }, context.awsRequestId);
  
  // Vérifier que l'élément SWOT existe
  const existing = await repository.get(id);
  if (!existing) {
    const error = new Error(`SWOT item with id ${id} not found`);
    (error as any).statusCode = 404;
    throw error;
  }
  
  await repository.delete(id);
  
  // Invalider le cache de completion pour le Business Plan
  completionCalculatorService.invalidateCompletionCache(existing.businessPlanId);
  logInfo('Completion cache invalidated for Business Plan', { businessPlanId: existing.businessPlanId }, context.awsRequestId);
  
  logInfo('SWOT item deleted successfully', { id }, context.awsRequestId);
  return noContentResponse();
}

// GET /swot/business-plan/{businessPlanId}/export/powerpoint - Générer et télécharger un export PowerPoint
async function exportSwotToPowerPoint(event: APIGatewayProxyEvent, context: Context): Promise<APIGatewayProxyResult> {
  const businessPlanId = getPathParameter(event, 'businessPlanId');
  logInfo('Exporting SWOT to PowerPoint', { businessPlanId }, context.awsRequestId);
  
  // Vérifier que le Business Plan existe
  const businessPlan = await businessPlansRepository.get(businessPlanId);
  if (!businessPlan) {
    const error = new Error(`Business plan with id ${businessPlanId} not found`);
    (error as any).statusCode = 404;
    throw error;
  }
  
  // Récupérer les éléments SWOT
  const swotItems = await repository.queryByIndex(
    'BusinessPlanIndex',
    'businessPlanId = :businessPlanId',
    { ':businessPlanId': businessPlanId }
  );
  
  logInfo('Generating PowerPoint presentation', { 
    businessPlanId, 
    businessPlanTitle: businessPlan.title,
    itemsCount: swotItems.length 
  }, context.awsRequestId);
  
  try {
    logInfo('🔍 DEBUG: Starting PPTX generation', { 
      businessPlanId,
      businessPlanTitle: businessPlan.title,
      swotItemsCount: swotItems.length,
      businessPlanData: JSON.stringify(businessPlan, null, 2),
      swotItemsData: JSON.stringify(swotItems, null, 2)
    }, context.awsRequestId);

    // Créer le service d'export SWOT PPTX
    const swotPptxService = new SwotPptxService();
    logInfo('🔍 DEBUG: SwotPptxService created', {}, context.awsRequestId);
    
    // Générer la présentation PowerPoint avec le nouveau service
    logInfo('🔍 DEBUG: Calling generatePptx...', {}, context.awsRequestId);
    const pptxBuffer = await swotPptxService.generatePptx(businessPlan, swotItems, {
      includeActionPlans: true
    });
    
    logInfo('🔍 DEBUG: PPTX buffer generated', { 
      bufferSize: pptxBuffer.length,
      isBuffer: Buffer.isBuffer(pptxBuffer),
      firstBytes: pptxBuffer.slice(0, 10).toString('hex'),
      lastBytes: pptxBuffer.slice(-10).toString('hex')
    }, context.awsRequestId);
    
    // Générer le nom de fichier
    const sanitizedTitle = businessPlan.title.replace(/[^a-zA-Z0-9\-_]/g, '_');
    const timestamp = new Date().toISOString().split('T')[0];
    const fileName = `SWOT_Analysis_${sanitizedTitle}_${timestamp}.pptx`;
    
    logInfo('🔍 DEBUG: Converting buffer to base64...', { 
      fileName,
      bufferLength: pptxBuffer.length
    }, context.awsRequestId);
    
    // Convertir en base64 et vérifier
    const base64String = pptxBuffer.toString('base64');
    logInfo('🔍 DEBUG: Base64 conversion completed', { 
      base64Length: base64String.length,
      base64Start: base64String.substring(0, 50),
      base64End: base64String.substring(base64String.length - 50)
    }, context.awsRequestId);
    
    logInfo('PowerPoint presentation generated successfully', { 
      businessPlanId, 
      fileName,
      bufferSize: pptxBuffer.length,
      base64Size: base64String.length
    }, context.awsRequestId);
    
    // Retourner le fichier en tant que réponse binaire
    const response = {
      statusCode: 200,
      headers: {
        'Content-Type': 'application/vnd.openxmlformats-officedocument.presentationml.presentation',
        'Content-Disposition': `attachment; filename="${fileName}"`,
        'Access-Control-Allow-Origin': '*',
        'Access-Control-Allow-Headers': 'Content-Type,X-Amz-Date,Authorization,X-Api-Key,X-Amz-Security-Token',
        'Access-Control-Allow-Methods': 'GET,OPTIONS',
        'X-Request-ID': context.awsRequestId
      },
      body: base64String,
      isBase64Encoded: true
    };
    
    logInfo('🔍 DEBUG: Response prepared', { 
      statusCode: response.statusCode,
      bodyLength: response.body.length,
      isBase64Encoded: response.isBase64Encoded,
      headers: response.headers
    }, context.awsRequestId);
    
    return response;
    
  } catch (error) {
    logInfo('Error generating PowerPoint presentation', { 
      businessPlanId, 
      error: error instanceof Error ? error.message : 'Unknown error' 
    }, context.awsRequestId);
    
    throw new Error(`Failed to generate PowerPoint presentation: ${error instanceof Error ? error.message : 'Unknown error'}`);
  }
}

// Handler principal
export const handler = withErrorHandling(async (event: APIGatewayProxyEvent, context: Context): Promise<APIGatewayProxyResult> => {
  const method = getHttpMethod(event);
  const path = event.path;
  
  logInfo('SWOT handler invoked', { method, path }, context.awsRequestId);
  
  // Gestion CORS
  if (method === 'OPTIONS') {
    return corsResponse();
  }
  
  // Routes
  if (path.match(/^\/swot\/business-plan\/[^\/]+$/)) {
    switch (method) {
      case 'GET':
        return await getSwotItemsByBusinessPlan(event, context);
      default:
        return methodNotAllowedResponse(method!, context.awsRequestId);
    }
  }
  
  if (path.match(/^\/swot\/[^\/]+\/items$/)) {
    switch (method) {
      case 'POST':
        return await createSwotItem(event, context);
      default:
        return methodNotAllowedResponse(method!, context.awsRequestId);
    }
  }
  
  if (path.match(/^\/swot\/items\/[^\/]+$/)) {
    switch (method) {
      case 'PUT':
        return await updateSwotItem(event, context);
      case 'DELETE':
        return await deleteSwotItem(event, context);
      default:
        return methodNotAllowedResponse(method!, context.awsRequestId);
    }
  }
  
  if (path.match(/^\/swot\/business-plan\/[^\/]+\/export\/powerpoint$/)) {
    switch (method) {
      case 'GET':
        return await exportSwotToPowerPoint(event, context);
      default:
        return methodNotAllowedResponse(method!, context.awsRequestId);
    }
  }
  
  logInfo('No matching route found', { method, path }, context.awsRequestId);
  
  return methodNotAllowedResponse(method!, context.awsRequestId);
});