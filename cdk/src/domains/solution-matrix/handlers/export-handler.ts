import { APIGatewayProxyEvent, APIGatewayProxyResult } from 'aws-lambda';
import type { ExportRequest, ExportResponse } from '../types/export.types';
import { MatrixPptxService } from '../services/matrix-pptx.service';

import { withErrorHandling } from '../../../shared/utils/error.utils';
import { corsResponse, errorResponse } from '../../../shared/utils/response.utils';

/**
 * Handler pour l'export PPTX des matrices de solutions
 */
export const exportHandler = withErrorHandling(async (event: APIGatewayProxyEvent): Promise<APIGatewayProxyResult> => {
  console.log('🚀 Export handler called - v2.1', { method: event.httpMethod, path: event.path });
  
  // Gestion CORS pour les requêtes OPTIONS
  if (event.httpMethod === 'OPTIONS') {
    return corsResponse(200, { message: 'CORS preflight successful' });
  }

  // Vérifier la méthode HTTP
  if (event.httpMethod !== 'POST') {
    return errorResponse('METHOD_NOT_ALLOWED', 'Method Not Allowed', 405);
  }

  // Extraire l'ID de la matrice
  const matrixId = event.pathParameters?.id;
  if (!matrixId) {
    return errorResponse('MISSING_MATRIX_ID', 'Matrix ID is required', 400);
  }

  // Parser le body de la requête
  if (!event.body) {
    return errorResponse('MISSING_REQUEST_BODY', 'Request body is required', 400);
  }

  const exportRequest: ExportRequest = JSON.parse(event.body);

  // Valider la requête
  const validationError = validateExportRequest(exportRequest);
  if (validationError) {
    return errorResponse('VALIDATION_ERROR', validationError, 400);
  }

  // Générer le fichier PPTX avec le nouveau service JSZip
  const matrixPptxService = new MatrixPptxService();
  const pptxBuffer = await matrixPptxService.generatePptx(
    exportRequest.matrixData,
    exportRequest.roadmapData,
    exportRequest.options
  );

  // Générer le nom du fichier
  const fileName = generateFileName(exportRequest.matrixData.name, exportRequest.options);

  // Calculer la taille du fichier en MB pour les métriques
  const fileSizeInMB = pptxBuffer.length / (1024 * 1024);

  // Logger les métriques d'export
  logExportMetrics(matrixId, exportRequest.options, fileSizeInMB, Date.now());

  // Retourner le fichier PPTX encodé en base64
  return {
    statusCode: 200,
    headers: {
      'Content-Type': 'application/vnd.openxmlformats-officedocument.presentationml.presentation',
      'Content-Disposition': `attachment; filename=\"${fileName}\"`,
      'Access-Control-Allow-Origin': '*',
      'Access-Control-Allow-Headers': 'Content-Type,X-Amz-Date,Authorization,X-Api-Key,X-Amz-Security-Token',
      'Access-Control-Allow-Methods': 'POST,OPTIONS'
    },
    body: pptxBuffer.toString('base64'),
    isBase64Encoded: true
  };
});

/**
 * Valide la requête d'export
 */
function validateExportRequest(request: ExportRequest): string | null {
  if (!request.matrixData) {
    return 'Matrix data is required';
  }

  if (!request.options) {
    return 'Export options are required';
  }

  if (!request.options.includeMatrix && !request.options.includeRoadmap) {
    return 'At least one export option (matrix or roadmap) must be selected';
  }

  if (request.options.includeRoadmap && !request.roadmapData) {
    return 'Roadmap data is required when includeRoadmap is true';
  }

  // Valider les données de la matrice
  if (!request.matrixData.name || !request.matrixData.verticals || !request.matrixData.horizontals) {
    return 'Invalid matrix data: name, verticals, and horizontals are required';
  }

  if (!Array.isArray(request.matrixData.verticals) || !Array.isArray(request.matrixData.horizontals)) {
    return 'Invalid matrix data: verticals and horizontals must be arrays';
  }

  if (request.matrixData.verticals.length === 0 || request.matrixData.horizontals.length === 0) {
    return 'Invalid matrix data: verticals and horizontals cannot be empty';
  }

  // Valider les données de la roadmap si présentes
  if (request.roadmapData) {
    if (!request.roadmapData.startQuarter || !request.roadmapData.endQuarter) {
      return 'Invalid roadmap data: startQuarter and endQuarter are required';
    }

    if (!Array.isArray(request.roadmapData.workstreams)) {
      return 'Invalid roadmap data: workstreams must be an array';
    }
  }

  return null;
}

/**
 * Génère le nom du fichier d'export
 */
function generateFileName(matrixName: string, options: any): string {
  const sanitizedName = matrixName.replace(/[^a-zA-Z0-9\\-_]/g, '_');
  const timestamp = new Date().toISOString().split('T')[0]; // YYYY-MM-DD
  
  let suffix = '';
  if (options.includeMatrix && options.includeRoadmap) {
    suffix = '_complet';
  } else if (options.includeMatrix) {
    suffix = '_matrice';
  } else if (options.includeRoadmap) {
    suffix = '_roadmap';
  }

  return `${sanitizedName}${suffix}_${timestamp}.pptx`;
}

/**
 * Utilitaire pour logger les métriques d'export
 */
function logExportMetrics(
  matrixId: string,
  options: any,
  fileSizeInMB: number,
  duration: number
): void {
  console.log('📊 Export metrics:', {
    matrixId,
    options,
    fileSizeInMB: fileSizeInMB.toFixed(2),
    duration
  });
}