import { APIGatewayProxyEvent, APIGatewayProxyResult, Context } from 'aws-lambda';
import {
  successResponse,
  methodNotAllowedResponse,
  corsResponse
} from '../../shared/utils/response.utils';
import {
  withErrorHandling,
  generateTimestamp,
  logInfo
} from '../../shared/utils/error.utils';

// Handlers CRUD
import * as crudHandler from './handlers/crud-handler';

// Handler cellules
import * as cellHandler from './handlers/cell-handler';

// Handler données liées
import * as linkedDataHandler from './handlers/linked-data-handler';

// Handler roadmap
import * as roadmapHandler from './handlers/roadmap-handler';

// Handlers existants
import { exportHandler } from './handlers/export-handler';
import { handler as votingHandler } from './handlers/voting-handler';

/**
 * Handler principal pour les matrices de solutions
 * Route les requêtes vers les handlers appropriés
 */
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
  
  // ============================================================================
  // ROUTING PRINCIPAL
  // ============================================================================
  
  // Export PPTX
  if (path.includes('/export/pptx')) {
    return await exportHandler(event, context);
  }
  
  // Voting
  if (path.includes('/vote')) {
    return await votingHandler(event, context);
  }
  
  // Roadmap - Milestones
  if (path.includes('/roadmap/workstreams') && path.includes('/milestones') && method === 'POST') {
    return await roadmapHandler.createMilestone(event, context);
  }
  
  // Roadmap - Activities
  if (path.includes('/roadmap/workstreams') && path.includes('/activities') && method === 'POST') {
    return await roadmapHandler.createActivity(event, context);
  }
  
  // Roadmap - Workstreams
  if (path.includes('/roadmap/workstreams') && method === 'POST') {
    return await roadmapHandler.createWorkstream(event, context);
  }
  
  // Roadmap - CRUD
  if (path.includes('/roadmap')) {
    switch (method) {
      case 'GET':
        return await roadmapHandler.getRoadmap(event, context);
      case 'POST':
        return await roadmapHandler.createRoadmap(event, context);
      case 'PUT':
        return await roadmapHandler.updateRoadmap(event, context);
      case 'DELETE':
        return await roadmapHandler.deleteRoadmap(event, context);
    }
  }
  
  // Cellules
  if (path.includes('/cell/') && method === 'PUT') {
    return await cellHandler.updateCell(event, context);
  }
  
  // Données liées
  if (path.includes('/linked-data') && method === 'GET') {
    return await linkedDataHandler.getLinkedData(event, context);
  }
  
  if (path.includes('/validate-links') && method === 'POST') {
    return await linkedDataHandler.validateLinks(event, context);
  }
  
  // CRUD de base
  switch (method) {
    case 'GET':
      if (path.includes('/by-business-plan/')) {
        return await crudHandler.getMatrixByBusinessPlan(event, context);
      } else if (pathParameters?.id) {
        return await crudHandler.getMatrix(event, context);
      } else {
        return await crudHandler.listMatrices(event, context);
      }
    
    case 'POST':
      return await crudHandler.createMatrix(event, context);
    
    case 'PUT':
      if (pathParameters?.id) {
        return await crudHandler.updateMatrix(event, context);
      }
      break;
    
    case 'PATCH':
      if (pathParameters?.id) {
        return await crudHandler.patchMatrix(event, context);
      }
      break;
    
    case 'DELETE':
      if (pathParameters?.id) {
        return await crudHandler.deleteMatrix(event, context);
      }
      break;
  }
  
  return methodNotAllowedResponse(method, context.awsRequestId);
});
