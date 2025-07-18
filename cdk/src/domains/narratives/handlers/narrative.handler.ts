import { APIGatewayProxyEvent, APIGatewayProxyResult } from 'aws-lambda';
import { narrativeController } from '../controllers/narrative.controller';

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
    
    // Gérer les requêtes selon le chemin et la méthode
    if (event.path.match(/^\/api\/narratives\/solution-matrix\/[\w-]+$/) && event.httpMethod === 'GET') {
      // GET /api/narratives/solution-matrix/{solutionMatrixId}
      return await narrativeController.getNarrativesBySolutionMatrix(event);
    }
    
    if (event.path.match(/^\/api\/narratives\/cvp\/[\w-]+$/) && event.httpMethod === 'GET') {
      // GET /api/narratives/cvp/{cvpId}
      return await narrativeController.getNarrativesByCvp(event);
    }
    
    if (event.path.match(/^\/api\/narratives\/[\w-]+\/\d+$/) && event.httpMethod === 'GET') {
      // GET /api/narratives/{id}/{version}
      return await narrativeController.getNarrativeByIdAndVersion(event);
    }
    
    if (event.path === '/api/narratives/generate' && event.httpMethod === 'POST') {
      // POST /api/narratives/generate
      return await narrativeController.generateNarrative(event);
    }
    
    if (event.path.match(/^\/api\/narratives\/[\w-]+$/) && event.httpMethod === 'PUT') {
      // PUT /api/narratives/{id}
      return await narrativeController.updateNarrative(event);
    }
    
    if (event.path.match(/^\/api\/narratives\/[\w-]+$/) && event.httpMethod === 'DELETE') {
      // DELETE /api/narratives/{id}
      return await narrativeController.deleteNarrative(event);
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