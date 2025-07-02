import { APIGatewayProxyEvent, APIGatewayProxyResult } from 'aws-lambda';
import { PptxGeneratorService } from '../services/pptx-generator.service';
import type { ExportRequest, ExportResponse } from '../types/export.types';
import { ExportError, ExportErrorCodes } from '../types/export.types';

/**
 * Handler pour l'export PPTX des matrices de solutions
 */
export const exportHandler = async (
  event: APIGatewayProxyEvent
): Promise<APIGatewayProxyResult> => {
  console.log('Export handler called:', {
    httpMethod: event.httpMethod,
    path: event.path,
    pathParameters: event.pathParameters
  });

  // Vérifier la méthode HTTP
  if (event.httpMethod !== 'POST') {
    return createErrorResponse(405, 'Method Not Allowed');
  }

  // Extraire l'ID de la matrice
  const matrixId = event.pathParameters?.id;
  if (!matrixId) {
    return createErrorResponse(400, 'Matrix ID is required');
  }

  try {
    // Parser le body de la requête
    if (!event.body) {
      return createErrorResponse(400, 'Request body is required');
    }

    const exportRequest: ExportRequest = JSON.parse(event.body);

    // Valider la requête
    const validationError = validateExportRequest(exportRequest);
    if (validationError) {
      return createErrorResponse(400, validationError);
    }

    // Générer le fichier PPTX
    console.log('Creating PptxGeneratorService...');
    const generator = new PptxGeneratorService();
    
    console.log('Generating PPTX with options:', {
      includeMatrix: exportRequest.options.includeMatrix,
      includeRoadmap: exportRequest.options.includeRoadmap,
      matrixName: exportRequest.matrixData.name,
      hasRoadmap: !!exportRequest.roadmapData
    });
    
    const pptxBuffer = await generator.generatePptx(
      exportRequest.matrixData,
      exportRequest.roadmapData,
      exportRequest.options
    );
    
    console.log('PPTX generated successfully, buffer size:', pptxBuffer.length);

    // Vérifier la taille du fichier (limite API Gateway: 10MB)
    const fileSizeInMB = pptxBuffer.length / (1024 * 1024);
    if (fileSizeInMB > 10) {
      console.error(`File too large: ${fileSizeInMB}MB`);
      return createErrorResponse(413, 'Generated file is too large (>10MB)');
    }

    // Générer le nom du fichier
    const fileName = generateFileName(exportRequest.matrixData.name, exportRequest.options);

    console.log(`Generated PPTX file: ${fileName}, size: ${fileSizeInMB.toFixed(2)}MB`);

    // Retourner le fichier directement
    return {
      statusCode: 200,
      headers: {
        'Content-Type': 'application/vnd.openxmlformats-officedocument.presentationml.presentation',
        'Content-Disposition': `attachment; filename="${fileName}"`,
        'Content-Length': pptxBuffer.length.toString(),
        'Access-Control-Allow-Origin': '*',
        'Access-Control-Allow-Headers': 'Content-Type,X-Amz-Date,Authorization,X-Api-Key,X-Amz-Security-Token',
        'Access-Control-Allow-Methods': 'POST,OPTIONS'
      },
      body: pptxBuffer.toString('base64'),
      isBase64Encoded: true
    };

  } catch (error: any) {
    console.error('Error in export handler:', {
      error: error.message,
      stack: error.stack,
      matrixId,
      requestBody: event.body ? JSON.parse(event.body) : null
    });

    if (error instanceof ExportError) {
      return createErrorResponse(400, error.message, error.code);
    }

    // Erreur générique avec plus de détails
    const errorMessage = error.message || 'Unknown error during export generation';
    return createErrorResponse(500, `Internal server error: ${errorMessage}`);
  }
};

/**
 * Handler pour les requêtes OPTIONS (CORS preflight)
 */
export const exportOptionsHandler = async (
  event: APIGatewayProxyEvent
): Promise<APIGatewayProxyResult> => {
  return {
    statusCode: 200,
    headers: {
      'Access-Control-Allow-Origin': '*',
      'Access-Control-Allow-Headers': 'Content-Type,X-Amz-Date,Authorization,X-Api-Key,X-Amz-Security-Token',
      'Access-Control-Allow-Methods': 'POST,OPTIONS'
    },
    body: ''
  };
};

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
  const sanitizedName = matrixName.replace(/[^a-zA-Z0-9\-_]/g, '_');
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
 * Crée une réponse d'erreur standardisée
 */
function createErrorResponse(
  statusCode: number, 
  message: string, 
  errorCode?: string
): APIGatewayProxyResult {
  const response: ExportResponse = {
    success: false,
    error: message
  };

  return {
    statusCode,
    headers: {
      'Content-Type': 'application/json',
      'Access-Control-Allow-Origin': '*',
      'Access-Control-Allow-Headers': 'Content-Type,X-Amz-Date,Authorization,X-Api-Key,X-Amz-Security-Token',
      'Access-Control-Allow-Methods': 'POST,OPTIONS'
    },
    body: JSON.stringify(response)
  };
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
  console.log('Export metrics:', {
    matrixId,
    includeMatrix: options.includeMatrix,
    includeRoadmap: options.includeRoadmap,
    fileSizeInMB: fileSizeInMB.toFixed(2),
    durationMs: duration,
    timestamp: new Date().toISOString()
  });
}