import { APIGatewayProxyEvent, APIGatewayProxyResult, Context } from 'aws-lambda';
import {
  CreateRoadmapRequest,
  UpdateRoadmapRequest,
  CreateWorkstreamRequest,
  CreateActivityRequest,
  CreateMilestoneRequest
} from '../../../shared/types';
import {
  successResponse,
  noContentResponse
} from '../../../shared/utils/response.utils';
import {
  parseJsonBody,
  getPathParameter,
  getUserFromEvent,
  generateTimestamp,
  logInfo
} from '../../../shared/utils/error.utils';
import { matrixStorageService } from '../services/matrix-storage.service';
import { matrixValidationService } from '../services/matrix-validation.service';
import { roadmapService } from '../services/roadmap.service';
import { completionCalculatorService } from '../../../shared/services/completion-calculator.service';

/**
 * Handler pour la gestion des roadmaps
 * Gère toutes les opérations liées aux roadmaps et leurs éléments
 */

/**
 * POST /solution-matrix/{id}/roadmap - Crée une roadmap
 */
export async function createRoadmap(event: APIGatewayProxyEvent, context: Context): Promise<APIGatewayProxyResult> {
  const id = getPathParameter(event, 'id');
  const user = getUserFromEvent(event);
  const data = parseJsonBody<CreateRoadmapRequest>(event.body, event.isBase64Encoded);
  
  logInfo('Creating roadmap for solution matrix', { id }, context.awsRequestId);
  
  // Validation
  matrixValidationService.validateRoadmapConfig(data);
  
  // Vérifier que la matrice existe
  const existing = await matrixStorageService.getMatrix(id);
  if (!existing) {
    throw new Error(`Solution matrix with id ${id} not found`);
  }
  
  // Vérifier qu'il n'y a pas déjà une roadmap
  if (existing.roadmap) {
    throw new Error('Roadmap already exists for this matrix');
  }
  
  // Créer la roadmap
  const roadmap = roadmapService.createRoadmap(data, user.userId);
  
  // Mettre à jour la matrice
  const now = generateTimestamp();
  existing.roadmap = roadmap;
  existing.updatedAt = now;
  existing.updatedBy = user.userId;
  
  await matrixStorageService.saveMatrix(existing);
  
  // Invalider le cache de completion si la matrice est associée à un Business Plan
  if (existing.businessPlanId) {
    completionCalculatorService.invalidateCompletionCache(existing.businessPlanId);
    logInfo('Completion cache invalidated for Business Plan', { businessPlanId: existing.businessPlanId }, context.awsRequestId);
  }
  
  logInfo('Roadmap created successfully', { id }, context.awsRequestId);
  return successResponse(roadmap, 201, context.awsRequestId);
}

/**
 * GET /solution-matrix/{id}/roadmap - Obtient la roadmap
 */
export async function getRoadmap(event: APIGatewayProxyEvent, context: Context): Promise<APIGatewayProxyResult> {
  const id = getPathParameter(event, 'id');
  logInfo('Getting roadmap for solution matrix', { id }, context.awsRequestId);
  
  const matrix = await matrixStorageService.getMatrix(id);
  if (!matrix) {
    throw new Error(`Solution matrix with id ${id} not found`);
  }
  
  if (!matrix.roadmap) {
    throw new Error('No roadmap found for this matrix');
  }
  
  logInfo('Roadmap retrieved successfully', { id }, context.awsRequestId);
  return successResponse(matrix.roadmap, 200, context.awsRequestId);
}

/**
 * PUT /solution-matrix/{id}/roadmap - Met à jour la roadmap
 */
export async function updateRoadmap(event: APIGatewayProxyEvent, context: Context): Promise<APIGatewayProxyResult> {
  const id = getPathParameter(event, 'id');
  const user = getUserFromEvent(event);
  const data = parseJsonBody<UpdateRoadmapRequest>(event.body, event.isBase64Encoded);
  
  logInfo('Updating roadmap for solution matrix', { id }, context.awsRequestId);
  
  const existing = await matrixStorageService.getMatrix(id);
  if (!existing) {
    throw new Error(`Solution matrix with id ${id} not found`);
  }
  
  if (!existing.roadmap) {
    throw new Error('No roadmap found for this matrix');
  }
  
  // Validation
  matrixValidationService.validateRoadmapUpdate(data);
  
  // Mettre à jour la roadmap
  const updatedRoadmap = roadmapService.updateRoadmap(existing.roadmap, data, user.userId);
  
  const now = generateTimestamp();
  existing.roadmap = updatedRoadmap;
  existing.updatedAt = now;
  existing.updatedBy = user.userId;
  
  await matrixStorageService.saveMatrix(existing);
  
  // Invalider le cache de completion si la matrice est associée à un Business Plan
  if (existing.businessPlanId) {
    completionCalculatorService.invalidateCompletionCache(existing.businessPlanId);
    logInfo('Completion cache invalidated for Business Plan', { businessPlanId: existing.businessPlanId }, context.awsRequestId);
  }
  
  logInfo('Roadmap updated successfully', { id }, context.awsRequestId);
  return successResponse(updatedRoadmap, 200, context.awsRequestId);
}

/**
 * DELETE /solution-matrix/{id}/roadmap - Supprime la roadmap
 */
export async function deleteRoadmap(event: APIGatewayProxyEvent, context: Context): Promise<APIGatewayProxyResult> {
  const id = getPathParameter(event, 'id');
  const user = getUserFromEvent(event);
  
  logInfo('Deleting roadmap for solution matrix', { id }, context.awsRequestId);
  
  const existing = await matrixStorageService.getMatrix(id);
  if (!existing) {
    throw new Error(`Solution matrix with id ${id} not found`);
  }
  
  if (!existing.roadmap) {
    throw new Error('No roadmap found for this matrix');
  }
  
  // Supprimer la roadmap
  existing.roadmap = undefined;
  existing.updatedAt = generateTimestamp();
  existing.updatedBy = user.userId;
  
  await matrixStorageService.saveMatrix(existing);
  
  // Invalider le cache de completion si la matrice était associée à un Business Plan
  if (existing.businessPlanId) {
    completionCalculatorService.invalidateCompletionCache(existing.businessPlanId);
    logInfo('Completion cache invalidated for Business Plan', { businessPlanId: existing.businessPlanId }, context.awsRequestId);
  }
  
  logInfo('Roadmap deleted successfully', { id }, context.awsRequestId);
  return noContentResponse();
}

/**
 * POST /solution-matrix/{id}/roadmap/workstreams - Crée un chantier
 */
export async function createWorkstream(event: APIGatewayProxyEvent, context: Context): Promise<APIGatewayProxyResult> {
  const id = getPathParameter(event, 'id');
  const user = getUserFromEvent(event);
  const data = parseJsonBody<CreateWorkstreamRequest>(event.body, event.isBase64Encoded);
  
  logInfo('Creating workstream for roadmap', { id }, context.awsRequestId);
  
  // Validation
  matrixValidationService.validateWorkstream(data);
  
  const existing = await matrixStorageService.getMatrix(id);
  if (!existing || !existing.roadmap) {
    throw new Error('Matrix or roadmap not found');
  }
  
  // Créer le chantier
  const newWorkstream = roadmapService.createWorkstream(data, existing.roadmap.workstreams.length);
  
  // Ajouter à la roadmap
  const now = generateTimestamp();
  existing.roadmap.workstreams.push(newWorkstream);
  existing.roadmap.updatedAt = now;
  existing.roadmap.updatedBy = user.userId;
  existing.updatedAt = now;
  existing.updatedBy = user.userId;
  
  await matrixStorageService.saveMatrix(existing);
  
  logInfo('Workstream created successfully', { id, workstreamId: newWorkstream.id }, context.awsRequestId);
  return successResponse(newWorkstream, 201, context.awsRequestId);
}

/**
 * POST /solution-matrix/{id}/roadmap/workstreams/{workstreamId}/activities - Crée une activité
 */
export async function createActivity(event: APIGatewayProxyEvent, context: Context): Promise<APIGatewayProxyResult> {
  const id = getPathParameter(event, 'id');
  const workstreamId = getPathParameter(event, 'workstreamId');
  const user = getUserFromEvent(event);
  const data = parseJsonBody<CreateActivityRequest>(event.body, event.isBase64Encoded);
  
  logInfo('Creating activity for workstream', { id, workstreamId }, context.awsRequestId);
  
  // Validation
  matrixValidationService.validateActivity(data);
  
  const existing = await matrixStorageService.getMatrix(id);
  if (!existing || !existing.roadmap) {
    throw new Error('Matrix or roadmap not found');
  }
  
  const workstream = roadmapService.findWorkstream(existing.roadmap, workstreamId);
  if (!workstream) {
    throw new Error('Workstream not found');
  }
  
  // Créer l'activité
  const newActivity = roadmapService.createActivity(data, user.userId);
  
  // Ajouter au chantier
  workstream.activities.push(newActivity);
  
  const now = generateTimestamp();
  existing.roadmap.updatedAt = now;
  existing.roadmap.updatedBy = user.userId;
  existing.updatedAt = now;
  existing.updatedBy = user.userId;
  
  await matrixStorageService.saveMatrix(existing);
  
  logInfo('Activity created successfully', { id, workstreamId, activityId: newActivity.id }, context.awsRequestId);
  return successResponse(newActivity, 201, context.awsRequestId);
}

/**
 * POST /solution-matrix/{id}/roadmap/workstreams/{workstreamId}/milestones - Crée un milestone
 */
export async function createMilestone(event: APIGatewayProxyEvent, context: Context): Promise<APIGatewayProxyResult> {
  const id = getPathParameter(event, 'id');
  const workstreamId = getPathParameter(event, 'workstreamId');
  const user = getUserFromEvent(event);
  const data = parseJsonBody<CreateMilestoneRequest>(event.body, event.isBase64Encoded);
  
  logInfo('Creating milestone for workstream', { id, workstreamId }, context.awsRequestId);
  
  // Validation
  matrixValidationService.validateMilestone(data);
  
  const existing = await matrixStorageService.getMatrix(id);
  if (!existing || !existing.roadmap) {
    throw new Error('Matrix or roadmap not found');
  }
  
  const workstream = roadmapService.findWorkstream(existing.roadmap, workstreamId);
  if (!workstream) {
    throw new Error('Workstream not found');
  }
  
  // Créer le milestone
  const newMilestone = roadmapService.createMilestone(data, user.userId);
  
  // Ajouter au chantier
  workstream.milestones.push(newMilestone);
  
  const now = generateTimestamp();
  existing.roadmap.updatedAt = now;
  existing.roadmap.updatedBy = user.userId;
  existing.updatedAt = now;
  existing.updatedBy = user.userId;
  
  await matrixStorageService.saveMatrix(existing);
  
  logInfo('Milestone created successfully', { id, workstreamId, milestoneId: newMilestone.id }, context.awsRequestId);
  return successResponse(newMilestone, 201, context.awsRequestId);
}
