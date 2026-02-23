import { APIGatewayProxyEvent, APIGatewayProxyResult } from 'aws-lambda';
import { NarrativeMetadataController } from './controllers/narrative-metadata.controller';
import { NarrativeCrudController } from './controllers/narrative-crud.controller';
import { GenerateNarrativeController } from './controllers/generate-narrative.controller';
import { NarrativeListController } from './controllers/narrative-list.controller';

/**
 * Handler refactorisé pour les narratives
 * Architecture modulaire avec controllers séparés
 * 
 * Routes gérées:
 * - GET /narratives/cvp/{cvpId}
 * - GET /narratives/business-plan/{businessPlanId}
 * - GET /narratives/solution-matrix/{solutionMatrixId}
 * - GET /narratives/{id}/latest
 * - GET /narratives/{id}/{version}
 * - POST /narratives/generate
 * - PUT /narratives/{id}
 * - DELETE /narratives/{id}
 * - GET /narratives/prompt
 * - GET /narratives/models
 * - GET /narratives/test
 */
export const handler = async (event: APIGatewayProxyEvent): Promise<APIGatewayProxyResult> => {
  // Normaliser le chemin pour gérer à la fois /api/narratives et /narratives
  const normalizedPath = event.path.replace(/^\/api/, '');

  // Headers CORS communs
  const corsHeaders = {
    'Content-Type': 'application/json',
    'Access-Control-Allow-Origin': '*',
    'Access-Control-Allow-Methods': 'GET, POST, PUT, DELETE, OPTIONS',
    'Access-Control-Allow-Headers': 'Content-Type, Authorization'
  };

  // Si c'est une requête OPTIONS, renvoyer une réponse CORS
  if (event.httpMethod === 'OPTIONS') {
    return {
      statusCode: 204,
      headers: corsHeaders,
      body: ''
    };
  }

  try {
    // Routes de listing par source
    if (normalizedPath.match(/^\/narratives\/cvp\/[\w-]+$/) && event.httpMethod === 'GET') {
      return await NarrativeListController.listByCvp(event);
    }

    if (normalizedPath.match(/^\/narratives\/business-plan\/[\w-]+$/) && event.httpMethod === 'GET') {
      return await NarrativeListController.listByBusinessPlan(event);
    }

    if (normalizedPath.match(/^\/narratives\/solution-matrix\/[\w-]+$/) && event.httpMethod === 'GET') {
      return await NarrativeListController.listBySolutionMatrix(event);
    }

    // Routes CRUD sur narratives individuelles
    if (normalizedPath.match(/^\/narratives\/[\w-]+\/latest$/) && event.httpMethod === 'GET') {
      return await NarrativeCrudController.getLatest(event);
    }

    if (normalizedPath.match(/^\/narratives\/[\w-]+\/(\d+|latest)$/) && event.httpMethod === 'GET') {
      return await NarrativeCrudController.getVersion(event);
    }

    if (normalizedPath.match(/^\/narratives\/[\w-]+$/) && event.httpMethod === 'PUT') {
      return await NarrativeCrudController.update(event);
    }

    if (normalizedPath.match(/^\/narratives\/[\w-]+$/) && event.httpMethod === 'DELETE') {
      return await NarrativeCrudController.delete(event);
    }

    // Route de génération
    if (normalizedPath === '/narratives/generate' && event.httpMethod === 'POST') {
      return await GenerateNarrativeController.generate(event);
    }

    // Routes de métadonnées
    if (normalizedPath === '/narratives/prompt' && event.httpMethod === 'GET') {
      return await NarrativeMetadataController.getPrompt(event);
    }

    if (normalizedPath === '/narratives/models' && event.httpMethod === 'GET') {
      return await NarrativeMetadataController.getModels(event);
    }

    if (normalizedPath === '/narratives/test' && event.httpMethod === 'GET') {
      return await NarrativeMetadataController.getTest(event);
    }

    // Route non trouvée
    return {
      statusCode: 404,
      headers: corsHeaders,
      body: JSON.stringify({
        success: false,
        error: 'Route non trouvée',
        path: event.path,
        normalizedPath,
        method: event.httpMethod,
        timestamp: new Date().toISOString()
      })
    };

  } catch (error) {
    console.error('Erreur non gérée dans le handler refactorisé:', error);

    return {
      statusCode: 500,
      headers: corsHeaders,
      body: JSON.stringify({
        success: false,
        error: 'Erreur interne du serveur',
        message: error instanceof Error ? error.message : 'Erreur inconnue',
        timestamp: new Date().toISOString()
      })
    };
  }
};
