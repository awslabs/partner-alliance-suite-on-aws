import { APIGatewayProxyEvent, APIGatewayProxyResult, Context } from 'aws-lambda';
import { ValidateLinksRequest } from '../../../shared/types';
import { successResponse } from '../../../shared/utils/response.utils';
import {
  parseJsonBody,
  getPathParameter,
  logInfo
} from '../../../shared/utils/error.utils';
import { matrixStorageService } from '../services/matrix-storage.service';
import { linkedDataService } from '../services/linked-data.service';

/**
 * Handler pour la gestion des données liées
 * Gère les références clients et offres packagées liées aux cellules
 */

/**
 * GET /solution-matrix/{id}/linked-data - Récupère les données liées
 */
export async function getLinkedData(event: APIGatewayProxyEvent, context: Context): Promise<APIGatewayProxyResult> {
  const id = getPathParameter(event, 'id');
  logInfo('Getting linked data for solution matrix', { id }, context.awsRequestId);
  
  // Vérifier que la matrice existe
  const matrix = await matrixStorageService.getMatrix(id);
  if (!matrix) {
    throw new Error(`Solution matrix with id ${id} not found`);
  }
  
  // Récupérer les données liées
  const linkedData = await linkedDataService.getLinkedData(matrix);
  
  // Compter les liens
  const linkCounts = linkedDataService.countLinks(matrix);
  
  logInfo('Linked data retrieved successfully', {
    customerReferences: linkedData.customerReferences.length,
    packagedOfferings: linkedData.packagedOfferings.length,
    uniqueCustomerReferences: linkCounts.customerReferences,
    uniquePackagedOfferings: linkCounts.packagedOfferings
  }, context.awsRequestId);
  
  return successResponse(linkedData, 200, context.awsRequestId);
}

/**
 * POST /solution-matrix/{id}/validate-links - Valide des liens
 */
export async function validateLinks(event: APIGatewayProxyEvent, context: Context): Promise<APIGatewayProxyResult> {
  const id = getPathParameter(event, 'id');
  const data = parseJsonBody<ValidateLinksRequest>(event.body, event.isBase64Encoded);
  
  logInfo('Validating links for solution matrix', { id, linksCount: data.links.length }, context.awsRequestId);
  
  // Valider les liens
  const validationResult = await linkedDataService.validateLinks(data.links);
  
  logInfo('Links validation completed', {
    valid: validationResult.validLinks.length,
    invalid: validationResult.invalidLinks.length
  }, context.awsRequestId);
  
  return successResponse(validationResult, 200, context.awsRequestId);
}
