import { APIGatewayProxyEvent, APIGatewayProxyResult, Context } from 'aws-lambda';
import { UpdateCellContentRequest } from '../../../shared/types';
import { successResponse } from '../../../shared/utils/response.utils';
import {
  parseJsonBody,
  getPathParameter,
  getUserFromEvent,
  generateTimestamp,
  logInfo
} from '../../../shared/utils/error.utils';
import { matrixStorageService } from '../services/matrix-storage.service';
import { matrixValidationService } from '../services/matrix-validation.service';
import { cellManagementService } from '../services/cell-management.service';

/**
 * Handler pour la gestion des cellules de matrice
 * Gère les opérations sur les cellules individuelles
 */

/**
 * PUT /solution-matrix/{id}/cell/{vertical}/{horizontal} - Met à jour une cellule spécifique
 */
export async function updateCell(event: APIGatewayProxyEvent, context: Context): Promise<APIGatewayProxyResult> {
  const id = getPathParameter(event, 'id');
  const verticalStr = getPathParameter(event, 'vertical');
  const horizontalStr = getPathParameter(event, 'horizontal');
  const user = getUserFromEvent(event);
  const data = parseJsonBody<UpdateCellContentRequest>(event.body, event.isBase64Encoded);
  
  const verticalIndex = parseInt(verticalStr, 10);
  const horizontalIndex = parseInt(horizontalStr, 10);
  
  logInfo('Updating matrix cell', { id, verticalIndex, horizontalIndex }, context.awsRequestId);
  
  // Vérifier que la matrice existe
  const existing = await matrixStorageService.getMatrix(id);
  if (!existing) {
    throw new Error(`Solution matrix with id ${id} not found`);
  }
  
  // Validation des indices
  matrixValidationService.validateCellIndices(
    verticalIndex,
    horizontalIndex,
    existing.verticals,
    existing.horizontals
  );
  
  // Validation du contenu
  matrixValidationService.validateCellUpdate(data);
  
  // Mettre à jour la cellule
  const updatedContent = cellManagementService.updateCellContent(
    existing.cells[verticalIndex][horizontalIndex].content,
    data,
    user.userId
  );
  
  existing.cells[verticalIndex][horizontalIndex].content = updatedContent;
  existing.updatedAt = generateTimestamp();
  existing.updatedBy = user.userId;
  
  // Sauvegarder
  await matrixStorageService.saveMatrix(existing);
  
  logInfo('Matrix cell updated successfully', { id, verticalIndex, horizontalIndex }, context.awsRequestId);
  return successResponse(existing.cells[verticalIndex][horizontalIndex], 200, context.awsRequestId);
}
