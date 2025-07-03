import { APIGatewayProxyEvent, APIGatewayProxyResult } from 'aws-lambda';
import { CVPService } from '../services/cvp.service';
import { CreateCVPRequest, UpdateCVPRequest } from '../types';
import { 
  successResponse, 
  errorResponse, 
  paginatedResponse, 
  corsResponse,
  notFoundResponse,
  validationErrorResponse,
  internalServerErrorResponse,
  methodNotAllowedResponse
} from '../../../shared/utils/response.utils';

const cvpService = new CVPService();

export const handler = async (event: APIGatewayProxyEvent): Promise<APIGatewayProxyResult> => {
  console.log('📥 CVP Handler - Event:', JSON.stringify(event, null, 2));

  try {
    // Gestion CORS pour les requêtes OPTIONS
    if (event.httpMethod === 'OPTIONS') {
      return corsResponse();
    }

    const method = event.httpMethod;
    const pathParameters = event.pathParameters || {};
    const queryStringParameters = event.queryStringParameters || {};
    const userId = event.requestContext?.authorizer?.claims?.sub || 'anonymous';

    console.log('🔍 Method:', method, 'Path:', pathParameters, 'Query:', queryStringParameters);

    switch (method) {
      case 'GET':
        if (pathParameters.id) {
          if (pathParameters.id === 'stats') {
            // GET /cvp/stats - Récupérer les statistiques
            return await handleGetStats();
          } else {
            // GET /cvp/{id} - Récupérer une CVP spécifique
            return await handleGetCVP(pathParameters.id);
          }
        } else {
          // GET /cvp - Lister les CVP avec pagination
          return await handleListCVPs(queryStringParameters);
        }

      case 'POST':
        if (pathParameters.id === 'stats') {
          // POST /cvp/stats - Récupérer les statistiques (alternative)
          return await handleGetStats();
        } else {
          // POST /cvp - Créer une nouvelle CVP
          return await handleCreateCVP(event.body, userId);
        }

      case 'PUT':
        if (pathParameters.id) {
          // PUT /cvp/{id} - Mettre à jour une CVP
          return await handleUpdateCVP(pathParameters.id, event.body, userId);
        } else {
          return validationErrorResponse('ID requis pour la mise à jour');
        }

      case 'DELETE':
        if (pathParameters.id) {
          // DELETE /cvp/{id} - Supprimer une CVP
          return await handleDeleteCVP(pathParameters.id);
        } else {
          return validationErrorResponse('ID requis pour la suppression');
        }

      default:
        return methodNotAllowedResponse(method);
    }
  } catch (error) {
    console.error('❌ Erreur dans CVP handler:', error);
    return internalServerErrorResponse(
      error instanceof Error ? error.message : 'Erreur inconnue'
    );
  }
};

/**
 * Créer une nouvelle CVP
 */
async function handleCreateCVP(body: string | null, userId?: string): Promise<APIGatewayProxyResult> {
  try {
    if (!body) {
      return validationErrorResponse('Corps de requête requis');
    }

    const data: CreateCVPRequest = JSON.parse(body);
    console.log('📝 Création CVP:', data);

    const cvp = await cvpService.createCVP(data, userId);

    return successResponse(cvp, 201);
  } catch (error) {
    console.error('❌ Erreur création CVP:', error);
    return validationErrorResponse(
      error instanceof Error ? error.message : 'Erreur lors de la création'
    );
  }
}

/**
 * Récupérer une CVP par ID
 */
async function handleGetCVP(id: string): Promise<APIGatewayProxyResult> {
  try {
    console.log('🔍 Récupération CVP:', id);

    const cvp = await cvpService.getCVP(id);

    if (!cvp) {
      return notFoundResponse('CVP', id);
    }

    return successResponse(cvp);
  } catch (error) {
    console.error('❌ Erreur récupération CVP:', error);
    return internalServerErrorResponse(
      error instanceof Error ? error.message : 'Erreur lors de la récupération'
    );
  }
}

/**
 * Mettre à jour une CVP
 */
async function handleUpdateCVP(id: string, body: string | null, userId?: string): Promise<APIGatewayProxyResult> {
  try {
    if (!body) {
      return validationErrorResponse('Corps de requête requis');
    }

    const data: UpdateCVPRequest = JSON.parse(body);
    console.log('✏️ Mise à jour CVP:', id, data);

    const cvp = await cvpService.updateCVP(id, data, userId);

    return successResponse(cvp);
  } catch (error) {
    console.error('❌ Erreur mise à jour CVP:', error);
    if (error instanceof Error && error.message === 'CVP non trouvée') {
      return notFoundResponse('CVP', id);
    }
    return validationErrorResponse(
      error instanceof Error ? error.message : 'Erreur lors de la mise à jour'
    );
  }
}

/**
 * Supprimer une CVP
 */
async function handleDeleteCVP(id: string): Promise<APIGatewayProxyResult> {
  try {
    console.log('🗑️ Suppression CVP:', id);

    await cvpService.deleteCVP(id);

    return successResponse({ message: 'CVP supprimée avec succès' });
  } catch (error) {
    console.error('❌ Erreur suppression CVP:', error);
    if (error instanceof Error && error.message === 'CVP non trouvée') {
      return notFoundResponse('CVP', id);
    }
    return internalServerErrorResponse(
      error instanceof Error ? error.message : 'Erreur lors de la suppression'
    );
  }
}

/**
 * Lister les CVP avec pagination
 */
async function handleListCVPs(queryParams: Record<string, string | undefined>): Promise<APIGatewayProxyResult> {
  try {
    const page = queryParams.page ? parseInt(queryParams.page, 10) : 1;
    const limit = queryParams.limit ? parseInt(queryParams.limit, 10) : 10;
    const status = queryParams.status;
    const search = queryParams.search;

    console.log('📋 Liste CVP:', { page, limit, status, search });

    const result = await cvpService.listCVPs({
      page,
      limit,
      status,
      search,
    });

    return paginatedResponse(result.items, result.pagination);
  } catch (error) {
    console.error('❌ Erreur liste CVP:', error);
    return internalServerErrorResponse(
      error instanceof Error ? error.message : 'Erreur lors de la récupération'
    );
  }
}

/**
 * Récupérer les statistiques des CVP
 */
async function handleGetStats(): Promise<APIGatewayProxyResult> {
  try {
    console.log('📊 Statistiques CVP');

    const stats = await cvpService.getCVPStats();

    return successResponse(stats);
  } catch (error) {
    console.error('❌ Erreur statistiques CVP:', error);
    return internalServerErrorResponse(
      error instanceof Error ? error.message : 'Erreur lors de la récupération des statistiques'
    );
  }
}