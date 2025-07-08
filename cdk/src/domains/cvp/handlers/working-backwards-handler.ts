import { APIGatewayProxyEvent, APIGatewayProxyResult } from 'aws-lambda';
import { WorkingBackwardsService } from '../services/working-backwards.service';
import { 
  CreateWorkingBackwardsAnalysisRequest,
  UpdateWorkingBackwardsAnalysisRequest,
  CreateWorkingBackwardsPostItRequest,
  UpdateWorkingBackwardsPostItRequest
} from '../types';

const workingBackwardsService = new WorkingBackwardsService();

/**
 * Utilitaire pour créer une réponse HTTP avec structure ApiResponse
 */
function createResponse(statusCode: number, data: any, message?: string): APIGatewayProxyResult {
  const success = statusCode >= 200 && statusCode < 300;
  const responseBody = success ? {
    success: true,
    data,
    message,
    timestamp: new Date().toISOString()
  } : {
    success: false,
    error: data.error || data,
    message: message || 'Une erreur est survenue',
    timestamp: new Date().toISOString()
  };

  return {
    statusCode,
    headers: {
      'Content-Type': 'application/json',
      'Access-Control-Allow-Origin': '*',
      'Access-Control-Allow-Methods': 'GET, POST, PUT, DELETE, OPTIONS',
      'Access-Control-Allow-Headers': 'Content-Type, Authorization'
    },
    body: JSON.stringify(responseBody)
  };
}

/**
 * Utilitaire pour extraire l'ID utilisateur du contexte (si disponible)
 */
function getUserId(event: APIGatewayProxyEvent): string | undefined {
  return event.requestContext?.authorizer?.claims?.sub;
}

/**
 * Handler principal pour les analyses Working Backwards
 */
export const workingBackwardsAnalysisHandler = async (event: APIGatewayProxyEvent): Promise<APIGatewayProxyResult> => {
  console.log('Working Backwards Analysis Handler - Event:', JSON.stringify(event, null, 2));

  try {
    const method = event.httpMethod;
    const pathParameters = event.pathParameters || {};
    const queryStringParameters = event.queryStringParameters || {};
    const userId = getUserId(event);

    switch (method) {
      case 'GET':
        if (pathParameters.id) {
          // GET /working-backwards-analysis/{id}
          const analysis = await workingBackwardsService.getAnalysisById(pathParameters.id);
          if (!analysis) {
            return createResponse(404, { error: 'Analyse Working Backwards non trouvée' }, 'Analyse non trouvée');
          }
          return createResponse(200, analysis, 'Analyse récupérée avec succès');
        } else if (queryStringParameters.cvpId) {
          // GET /working-backwards-analysis?cvpId={cvpId}
          const analysis = await workingBackwardsService.getAnalysisByCvpId(queryStringParameters.cvpId);
          return createResponse(200, analysis, analysis ? 'Analyse récupérée avec succès' : 'Aucune analyse trouvée');
        } else {
          return createResponse(400, { error: 'ID ou cvpId requis' });
        }

      case 'POST':
        // POST /working-backwards-analysis
        if (!event.body) {
          return createResponse(400, { error: 'Corps de requête requis' });
        }

        const createRequest: CreateWorkingBackwardsAnalysisRequest = JSON.parse(event.body);
        
        // Validation basique
        if (!createRequest.cvpId || !createRequest.title) {
          return createResponse(400, { error: 'cvpId et title sont requis' });
        }

        const newAnalysis = await workingBackwardsService.createAnalysis(createRequest, userId);
        return createResponse(201, newAnalysis);

      case 'PUT':
        // PUT /working-backwards-analysis/{id}
        if (!pathParameters.id) {
          return createResponse(400, { error: 'ID requis' });
        }

        if (!event.body) {
          return createResponse(400, { error: 'Corps de requête requis' });
        }

        const updateRequest: UpdateWorkingBackwardsAnalysisRequest = {
          id: pathParameters.id,
          ...JSON.parse(event.body)
        };

        const updatedAnalysis = await workingBackwardsService.updateAnalysis(updateRequest, userId);
        return createResponse(200, updatedAnalysis);

      case 'DELETE':
        // DELETE /working-backwards-analysis/{id}
        if (!pathParameters.id) {
          return createResponse(400, { error: 'ID requis' });
        }

        await workingBackwardsService.deleteAnalysis(pathParameters.id);
        return createResponse(204, {});

      default:
        return createResponse(405, { error: 'Méthode non autorisée' });
    }
  } catch (error) {
    console.error('Erreur dans workingBackwardsAnalysisHandler:', error);
    return createResponse(500, { 
      error: 'Erreur interne du serveur',
      details: error instanceof Error ? error.message : 'Erreur inconnue'
    });
  }
};

/**
 * Handler pour les post-its Working Backwards
 */
export const workingBackwardsPostItHandler = async (event: APIGatewayProxyEvent): Promise<APIGatewayProxyResult> => {
  console.log('Working Backwards Post-it Handler - Event:', JSON.stringify(event, null, 2));

  try {
    const method = event.httpMethod;
    const pathParameters = event.pathParameters || {};
    const queryStringParameters = event.queryStringParameters || {};
    const userId = getUserId(event);

    switch (method) {
      case 'GET':
        if (pathParameters.id) {
          // GET /working-backwards-postit/{id}
          const postIt = await workingBackwardsService.getPostItById(pathParameters.id);
          if (!postIt) {
            return createResponse(404, { error: 'Post-it non trouvé' });
          }
          return createResponse(200, postIt);
        } else if (queryStringParameters.analysisId) {
          // GET /working-backwards-postit?analysisId={analysisId}
          const postIts = await workingBackwardsService.getPostItsByAnalysisId(queryStringParameters.analysisId);
          return createResponse(200, postIts);
        } else {
          return createResponse(400, { error: 'ID ou analysisId requis' });
        }

      case 'POST':
        // POST /working-backwards-postit
        if (!event.body) {
          return createResponse(400, { error: 'Corps de requête requis' });
        }

        const createRequest: CreateWorkingBackwardsPostItRequest = JSON.parse(event.body);
        
        // Validation basique
        if (!createRequest.analysisId || !createRequest.content || !createRequest.question) {
          return createResponse(400, { error: 'analysisId, content et question sont requis' });
        }

        const newPostIt = await workingBackwardsService.createPostIt(createRequest, userId);
        return createResponse(201, newPostIt);

      case 'PUT':
        // PUT /working-backwards-postit/{id}
        console.log('🔄 PUT working-backwards-postit - pathParameters:', pathParameters);
        console.log('🔄 PUT working-backwards-postit - body:', event.body);
        
        if (!pathParameters.id) {
          console.log('❌ PUT working-backwards-postit - ID manquant');
          return createResponse(400, { error: 'ID requis' });
        }

        if (!event.body) {
          console.log('❌ PUT working-backwards-postit - Corps de requête manquant');
          return createResponse(400, { error: 'Corps de requête requis' });
        }

        try {
          const bodyData = JSON.parse(event.body);
          console.log('📋 PUT working-backwards-postit - Données parsées:', JSON.stringify(bodyData, null, 2));
          
          const updateRequest: UpdateWorkingBackwardsPostItRequest = {
            id: pathParameters.id,
            ...bodyData
          };
          
          console.log('📤 PUT working-backwards-postit - Requête finale:', JSON.stringify(updateRequest, null, 2));

          const updatedPostIt = await workingBackwardsService.updatePostIt(updateRequest, userId);
          console.log('✅ PUT working-backwards-postit - Mise à jour réussie:', updatedPostIt.id);
          return createResponse(200, updatedPostIt);
        } catch (parseError) {
          console.error('❌ PUT working-backwards-postit - Erreur parsing JSON:', parseError);
          return createResponse(400, { error: 'Format JSON invalide', details: parseError instanceof Error ? parseError.message : 'Erreur inconnue' });
        }

      case 'DELETE':
        // DELETE /working-backwards-postit/{id}
        if (!pathParameters.id) {
          return createResponse(400, { error: 'ID requis' });
        }

        await workingBackwardsService.deletePostIt(pathParameters.id);
        return createResponse(204, {});

      default:
        return createResponse(405, { error: 'Méthode non autorisée' });
    }
  } catch (error) {
    console.error('Erreur dans workingBackwardsPostItHandler:', error);
    return createResponse(500, { 
      error: 'Erreur interne du serveur',
      details: error instanceof Error ? error.message : 'Erreur inconnue'
    });
  }
};

/**
 * Handler pour les actions spéciales sur les post-its (vote/unvote)
 */
export const workingBackwardsPostItActionHandler = async (event: APIGatewayProxyEvent): Promise<APIGatewayProxyResult> => {
  console.log('Working Backwards Post-it Action Handler - Event:', JSON.stringify(event, null, 2));

  try {
    const method = event.httpMethod;
    const pathParameters = event.pathParameters || {};
    const action = pathParameters.action; // 'vote' ou 'unvote'

    if (method !== 'POST') {
      return createResponse(405, { error: 'Seule la méthode POST est autorisée' });
    }

    if (!pathParameters.id) {
      return createResponse(400, { error: 'ID du post-it requis' });
    }

    let updatedPostIt;
    switch (action) {
      case 'vote':
        updatedPostIt = await workingBackwardsService.voteForPostIt(pathParameters.id);
        break;
      case 'unvote':
        updatedPostIt = await workingBackwardsService.unvoteForPostIt(pathParameters.id);
        break;
      default:
        return createResponse(400, { error: 'Action non reconnue. Utilisez "vote" ou "unvote"' });
    }

    return createResponse(200, updatedPostIt);
  } catch (error) {
    console.error('Erreur dans workingBackwardsPostItActionHandler:', error);
    return createResponse(500, { 
      error: 'Erreur interne du serveur',
      details: error instanceof Error ? error.message : 'Erreur inconnue'
    });
  }
};