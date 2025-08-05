import { APIGatewayProxyEvent, APIGatewayProxyResult } from 'aws-lambda';
import { narrativeController } from '../controllers/narrative.controller';
import { corsResponse } from '../../../shared/utils/response.utils';

/**
 * Handler pour les requêtes API des narratives
 * @param event Événement API Gateway
 * @returns Réponse API Gateway
 */
export const handler = async (event: APIGatewayProxyEvent): Promise<APIGatewayProxyResult> => {
  try {
    console.log('Requête reçue:', {
      path: event.path,
      method: event.httpMethod,
      pathParameters: event.pathParameters,
      queryStringParameters: event.queryStringParameters
    });
    
    // Gestion CORS preflight
    if (event.httpMethod === 'OPTIONS') {
      return corsResponse();
    }
    
    // Normaliser le chemin pour gérer à la fois /api/narratives et /narratives
    const normalizedPath = event.path.replace(/^\/api/, '');
    
    // Gérer les requêtes selon le chemin et la méthode
    if (normalizedPath.match(/^\/narratives\/solution-matrix\/[\w-]+$/) && event.httpMethod === 'GET') {
      // GET /narratives/solution-matrix/{solutionMatrixId}
      return await narrativeController.getNarrativesBySolutionMatrix(event);
    }
    
    if (normalizedPath.match(/^\/narratives\/cvp\/[\w-]+$/) && event.httpMethod === 'GET') {
      // GET /narratives/cvp/{cvpId}
      return await narrativeController.getNarrativesByCvp(event);
    }
    
    if (normalizedPath.match(/^\/narratives\/[\w-]+\/\d+$/) && event.httpMethod === 'GET') {
      // GET /narratives/{id}/{version}
      return await narrativeController.getNarrativeByIdAndVersion(event);
    }
    
    if (normalizedPath === '/narratives/generate' && event.httpMethod === 'POST') {
      // POST /narratives/generate
      return await narrativeController.generateNarrative(event);
    }
    
    if (normalizedPath.match(/^\/narratives\/[\w-]+$/) && event.httpMethod === 'PUT') {
      // PUT /narratives/{id}
      return await narrativeController.updateNarrative(event);
    }
    
    if (normalizedPath.match(/^\/narratives\/[\w-]+$/) && event.httpMethod === 'DELETE') {
      // DELETE /narratives/{id}
      return await narrativeController.deleteNarrative(event);
    }
    
    // Route de test pour vérifier le fonctionnement de base
    if (normalizedPath === '/narratives/test' && event.httpMethod === 'GET') {
      return {
        statusCode: 200,
        headers: {
          'Content-Type': 'application/json',
          'Access-Control-Allow-Origin': '*',
          'Access-Control-Allow-Methods': 'GET, POST, PUT, DELETE, OPTIONS',
          'Access-Control-Allow-Headers': 'Content-Type, Authorization'
        },
        body: JSON.stringify({
          success: true,
          message: 'Narrative API is working',
          path: event.path,
          normalizedPath,
          method: event.httpMethod
        })
      };
    }
    
    // Route non trouvée
    return {
      statusCode: 404,
      headers: {
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({
        success: false,
        error: 'Route non trouvée'
      })
    };
  } catch (error) {
    console.error('Erreur non gérée:', error);
    
    // Erreur serveur
    return {
      statusCode: 500,
      headers: {
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({
        success: false,
        error: `Erreur serveur: ${error instanceof Error ? error.message : 'Erreur inconnue'}`
      })
    };
  }
};