import { APIGatewayProxyEvent, APIGatewayProxyResult } from 'aws-lambda';
import { WorkingBackwardsPptxService } from '../services/working-backwards-pptx.service';
import type { WorkingBackwardsExportRequest, WorkingBackwardsExportResponse } from '../types/working-backwards-export.types';

/**
 * Handler pour l'export PPTX des analyses Working Backwards
 */
export const workingBackwardsExportHandler = async (
  event: APIGatewayProxyEvent
): Promise<APIGatewayProxyResult> => {
  console.log('Working Backwards export handler called:', {
    httpMethod: event.httpMethod,
    path: event.path,
    pathParameters: event.pathParameters
  });

  // Vérifier la méthode HTTP
  if (event.httpMethod !== 'POST') {
    return createErrorResponse(405, 'Method Not Allowed');
  }

  // Extraire l'ID de la CVP
  const cvpId = event.pathParameters?.id;
  if (!cvpId) {
    return createErrorResponse(400, 'CVP ID is required');
  }

  try {
    // Parser le body de la requête
    if (!event.body) {
      return createErrorResponse(400, 'Request body is required');
    }

    const exportRequest: WorkingBackwardsExportRequest = JSON.parse(event.body);

    // Valider la requête
    const validationError = validateExportRequest(exportRequest);
    if (validationError) {
      return createErrorResponse(400, validationError);
    }

    // Générer le fichier PPTX
    console.log('Creating WorkingBackwardsPptxService...');
    const generator = new WorkingBackwardsPptxService();
    
    console.log('Generating Working Backwards PPTX with data:', {
      analysisTitle: exportRequest.analysisData.title,
      postItsCount: exportRequest.postItsData.length,
      cvpId
    });
    
    const pptxBuffer = await generator.generatePptx(
      exportRequest.analysisData,
      exportRequest.postItsData,
      exportRequest.options
    );
    
    console.log('Working Backwards PPTX generated successfully, buffer size:', pptxBuffer.length);

    // Vérifier la taille du fichier (limite API Gateway: 10MB)
    const fileSizeInMB = pptxBuffer.length / (1024 * 1024);
    if (fileSizeInMB > 10) {
      console.error(`File too large: ${fileSizeInMB}MB`);
      return createErrorResponse(413, 'Generated file is too large (>10MB)');
    }

    // Générer le nom du fichier
    const fileName = generateFileName(exportRequest.analysisData.title);

    console.log(`Generated Working Backwards PPTX file: ${fileName}, size: ${fileSizeInMB.toFixed(2)}MB`);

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
    console.error('Error in Working Backwards export handler:', {
      error: error.message,
      stack: error.stack,
      cvpId,
      requestBody: event.body ? JSON.parse(event.body) : null
    });

    // Erreur générique avec plus de détails
    const errorMessage = error.message || 'Unknown error during Working Backwards export generation';
    return createErrorResponse(500, `Internal server error: ${errorMessage}`);
  }
};

/**
 * Handler pour les requêtes OPTIONS (CORS preflight)
 */
export const workingBackwardsExportOptionsHandler = async (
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
function validateExportRequest(request: WorkingBackwardsExportRequest): string | null {
  if (!request.analysisData) {
    return 'Analysis data is required';
  }

  if (!request.postItsData) {
    return 'Post-its data is required';
  }

  if (!Array.isArray(request.postItsData)) {
    return 'Post-its data must be an array';
  }

  // Valider les données de l'analyse
  if (!request.analysisData.title) {
    return 'Analysis title is required';
  }

  return null;
}

/**
 * Génère le nom du fichier d'export
 */
function generateFileName(analysisTitle: string): string {
  const sanitizedName = analysisTitle.replace(/[^a-zA-Z0-9\-_]/g, '_');
  const timestamp = new Date().toISOString().split('T')[0]; // YYYY-MM-DD
  
  return `Working_Backwards_${sanitizedName}_${timestamp}.pptx`;
}

/**
 * Crée une réponse d'erreur standardisée
 */
function createErrorResponse(
  statusCode: number, 
  message: string
): APIGatewayProxyResult {
  const response: WorkingBackwardsExportResponse = {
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