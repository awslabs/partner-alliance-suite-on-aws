import { APIGatewayProxyEvent, APIGatewayProxyResult } from 'aws-lambda';
import { RoadmapPptxFixedService } from '../services/roadmap-pptx-fixed.service';
import type { RoadmapConfig } from '../../../shared/types/index';

import { withErrorHandling } from '../../../shared/utils/error.utils';
import { corsResponse, errorResponse } from '../../../shared/utils/response.utils';

export interface RoadmapExportRequest {
  roadmapData: RoadmapConfig;
  businessPlanName: string;
  options?: {
    customTitle?: string;
  };
}

/**
 * Handler pour l'export PPTX des roadmaps de business plans
 */
export const roadmapExportHandler = withErrorHandling(async (event: APIGatewayProxyEvent): Promise<APIGatewayProxyResult> => {
  console.log('🚀 Roadmap export handler called - v1.0', { method: event.httpMethod, path: event.path });
  
  // Gestion CORS pour les requêtes OPTIONS
  if (event.httpMethod === 'OPTIONS') {
    return corsResponse(200, { message: 'CORS preflight successful' });
  }

  // Vérifier la méthode HTTP
  if (event.httpMethod !== 'POST') {
    return errorResponse('METHOD_NOT_ALLOWED', 'Method Not Allowed', 405);
  }

  // Extraire l'ID du business plan
  const businessPlanId = event.pathParameters?.id;
  if (!businessPlanId) {
    return errorResponse('MISSING_BUSINESS_PLAN_ID', 'Business Plan ID is required', 400);
  }

  // Parser le body de la requête
  if (!event.body) {
    return errorResponse('MISSING_REQUEST_BODY', 'Request body is required', 400);
  }

  const exportRequest: RoadmapExportRequest = JSON.parse(event.body);

  // Valider la requête
  const validationError = validateExportRequest(exportRequest);
  if (validationError) {
    return errorResponse('VALIDATION_ERROR', validationError, 400);
  }

  // Générer le fichier PPTX avec le service JSZip corrigé
  const roadmapPptxService = new RoadmapPptxFixedService();
  const pptxBuffer = await roadmapPptxService.generatePptx(
    exportRequest.roadmapData,
    exportRequest.businessPlanName,
    exportRequest.options || {}
  );

  // Générer le nom du fichier
  const fileName = generateFileName(exportRequest.businessPlanName, exportRequest.options);

  // Calculer la taille du fichier en MB pour les métriques
  const fileSizeInMB = pptxBuffer.length / (1024 * 1024);

  // Logger les métriques d'export
  logExportMetrics(businessPlanId, exportRequest.options, fileSizeInMB, Date.now());

  // Retourner le fichier PPTX encodé en base64
  return {
    statusCode: 200,
    headers: {
      'Content-Type': 'application/vnd.openxmlformats-officedocument.presentationml.presentation',
      'Content-Disposition': `attachment; filename="${fileName}"`,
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
function validateExportRequest(request: RoadmapExportRequest): string | null {
  if (!request.roadmapData) {
    return 'Roadmap data is required';
  }

  if (!request.businessPlanName || typeof request.businessPlanName !== 'string') {
    return 'Business plan name is required and must be a string';
  }

  // Valider les données de la roadmap
  if (!request.roadmapData.startQuarter || !request.roadmapData.endQuarter) {
    return 'Invalid roadmap data: startQuarter and endQuarter are required';
  }

  if (!Array.isArray(request.roadmapData.workstreams)) {
    return 'Invalid roadmap data: workstreams must be an array';
  }

  return null;
}

/**
 * Génère le nom du fichier d'export
 */
function generateFileName(businessPlanName: string, options: any): string {
  const sanitizedName = businessPlanName.replace(/[^a-zA-Z0-9\\-_]/g, '_');
  const timestamp = new Date().toISOString().split('T')[0]; // YYYY-MM-DD
  
  const customTitle = options?.customTitle;
  const suffix = customTitle ? `_${customTitle.replace(/[^a-zA-Z0-9\\-_]/g, '_')}` : '_roadmap';

  return `${sanitizedName}${suffix}_${timestamp}.pptx`;
}

/**
 * Utilitaire pour logger les métriques d'export
 */
function logExportMetrics(
  businessPlanId: string,
  options: any,
  fileSizeInMB: number,
  duration: number
): void {
  console.log('📊 Roadmap export metrics:', {
    businessPlanId,
    options,
    fileSizeInMB: fileSizeInMB.toFixed(2),
    duration
  });
}