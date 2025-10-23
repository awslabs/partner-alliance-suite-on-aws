import { APIGatewayProxyEvent, APIGatewayProxyResult, Context } from 'aws-lambda';
import {
  SolutionMatrix,
  VotingData
} from '../../../shared/types/index';
import {
  successResponse,
  errorResponse,
  corsResponse,
  methodNotAllowedResponse
} from '../../../shared/utils/response.utils';
import {
  withErrorHandling,
  getPathParameter,
  generateTimestamp,
  logInfo,
  logError
} from '../../../shared/utils/error.utils';
import {
  ValidationError
} from '../../../shared/types';
import { createRepository } from '../../../shared/infrastructure/dynamodb-client';

// Repository DynamoDB pour Solution Matrix
const repository = createRepository<SolutionMatrix>(process.env.SOLUTION_MATRIX_TABLE_NAME!);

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
      if (typeof value === 'string' && value.trim() === '') {
        // Ignorer les chaînes vides
        continue;
      } else if (value !== null && value !== undefined && value !== '') {
        cleaned[key] = sanitizeForDynamoDB(value);
      }
    }
    return cleaned;
  }
  
  return obj;
}

// POST /solution-matrix/{id}/vote/vertical/{index} - Voter pour une colonne
async function voteForVertical(event: APIGatewayProxyEvent, context: Context): Promise<APIGatewayProxyResult> {
  const id = getPathParameter(event, 'id');
  const verticalIndex = parseInt(getPathParameter(event, 'index'));
  
  logInfo('Voting for vertical', { id, verticalIndex }, context.awsRequestId);
  
  // Validation de l'index
  if (isNaN(verticalIndex) || verticalIndex < 0) {
    return errorResponse('VALIDATION_ERROR', 'Invalid vertical index', 400, undefined, context.awsRequestId);
  }
  
  // Récupérer la matrice existante
  const existingMatrix = await repository.get(id);
  if (!existingMatrix) {
    return errorResponse('NOT_FOUND', `Solution matrix with id ${id} not found`, 500, undefined, context.awsRequestId);
  }
  
  // Validation de l'index par rapport à la matrice
  if (verticalIndex >= existingMatrix.verticals.length) {
    return errorResponse('VALIDATION_ERROR', `Vertical index ${verticalIndex} is out of bounds`, 400, undefined, context.awsRequestId);
  }
  
  // Initialiser les votes si nécessaire
  if (!existingMatrix.voting) {
    existingMatrix.voting = {
      verticalVotes: Array(existingMatrix.verticals.length).fill(0),
      horizontalVotes: Array(existingMatrix.horizontals.length).fill(0)
    };
  }
  
  // Incrémenter le vote
  existingMatrix.voting.verticalVotes[verticalIndex] = (existingMatrix.voting.verticalVotes[verticalIndex] || 0) + 1;
  
  // Mettre à jour les métadonnées
  const now = generateTimestamp();
  existingMatrix.updatedAt = now;
  
  // Sauvegarder
  const sanitizedMatrix = sanitizeForDynamoDB(existingMatrix);
  await repository.put(sanitizedMatrix);
  
  logInfo('Vote for vertical recorded successfully', { id, verticalIndex, newVoteCount: existingMatrix.voting.verticalVotes[verticalIndex] }, context.awsRequestId);
  return successResponse({ voting: sanitizedMatrix.voting }, 200, context.awsRequestId);
}

// POST /solution-matrix/{id}/vote/horizontal/{index} - Voter pour une ligne
async function voteForHorizontal(event: APIGatewayProxyEvent, context: Context): Promise<APIGatewayProxyResult> {
  const id = getPathParameter(event, 'id');
  const horizontalIndex = parseInt(getPathParameter(event, 'index'));
  
  logInfo('Voting for horizontal', { id, horizontalIndex }, context.awsRequestId);
  
  // Validation de l'index
  if (isNaN(horizontalIndex) || horizontalIndex < 0) {
    return errorResponse('VALIDATION_ERROR', 'Invalid horizontal index', 400, undefined, context.awsRequestId);
  }
  
  // Récupérer la matrice existante
  const existingMatrix = await repository.get(id);
  if (!existingMatrix) {
    return errorResponse('NOT_FOUND', `Solution matrix with id ${id} not found`, 500, undefined, context.awsRequestId);
  }
  
  // Validation de l'index par rapport à la matrice
  if (horizontalIndex >= existingMatrix.horizontals.length) {
    return errorResponse('VALIDATION_ERROR', `Horizontal index ${horizontalIndex} is out of bounds`, 400, undefined, context.awsRequestId);
  }
  
  // Initialiser les votes si nécessaire
  if (!existingMatrix.voting) {
    existingMatrix.voting = {
      verticalVotes: Array(existingMatrix.verticals.length).fill(0),
      horizontalVotes: Array(existingMatrix.horizontals.length).fill(0)
    };
  }
  
  // Incrémenter le vote
  existingMatrix.voting.horizontalVotes[horizontalIndex] = (existingMatrix.voting.horizontalVotes[horizontalIndex] || 0) + 1;
  
  // Mettre à jour les métadonnées
  const now = generateTimestamp();
  existingMatrix.updatedAt = now;
  
  // Sauvegarder
  const sanitizedMatrix = sanitizeForDynamoDB(existingMatrix);
  await repository.put(sanitizedMatrix);
  
  logInfo('Vote for horizontal recorded successfully', { id, horizontalIndex, newVoteCount: existingMatrix.voting.horizontalVotes[horizontalIndex] }, context.awsRequestId);
  return successResponse({ voting: sanitizedMatrix.voting }, 200, context.awsRequestId);
}

// DELETE /solution-matrix/{id}/votes - Réinitialiser tous les votes
async function resetVotes(event: APIGatewayProxyEvent, context: Context): Promise<APIGatewayProxyResult> {
  const id = getPathParameter(event, 'id');
  
  logInfo('Resetting votes', { id }, context.awsRequestId);
  
  // Récupérer la matrice existante
  const existingMatrix = await repository.get(id);
  if (!existingMatrix) {
    return errorResponse('NOT_FOUND', `Solution matrix with id ${id} not found`, 500, undefined, context.awsRequestId);
  }
  
  // Réinitialiser les votes
  existingMatrix.voting = {
    verticalVotes: Array(existingMatrix.verticals.length).fill(0),
    horizontalVotes: Array(existingMatrix.horizontals.length).fill(0)
  };
  
  // Mettre à jour les métadonnées
  const now = generateTimestamp();
  existingMatrix.updatedAt = now;
  
  // Sauvegarder
  const sanitizedMatrix = sanitizeForDynamoDB(existingMatrix);
  await repository.put(sanitizedMatrix);
  
  logInfo('Votes reset successfully', { id }, context.awsRequestId);
  return successResponse({ voting: sanitizedMatrix.voting }, 200, context.awsRequestId);
}

// Handler principal avec routage
export const handler = withErrorHandling(async (event: APIGatewayProxyEvent, context: Context): Promise<APIGatewayProxyResult> => {
  // Gestion des événements de test direct (non API Gateway)
  if (!event.httpMethod) {
    logInfo('Direct Lambda test event received', event, context.awsRequestId);
    return successResponse({ message: 'Solution Matrix Voting Handler is running' }, 200, context.awsRequestId);
  }

  const method = event.httpMethod;
  const pathParameters = event.pathParameters;

  // Gestion spéciale pour les requêtes OPTIONS (CORS)
  if (method === 'OPTIONS') {
    return corsResponse();
  }
  
  const path = event.path || event.resource || '';
  
  // Routage basé sur la méthode HTTP et les paramètres
  switch (method) {
    case 'POST':
      if (path.includes('/vote/vertical/')) {
        return await voteForVertical(event, context);
      } else if (path.includes('/vote/horizontal/')) {
        return await voteForHorizontal(event, context);
      }
      break;
    
    case 'DELETE':
      if (path.includes('/votes')) {
        return await resetVotes(event, context);
      }
      break;
  }
  
  return methodNotAllowedResponse(method, context.awsRequestId);
});