import { APIGatewayProxyEvent, APIGatewayProxyResult } from 'aws-lambda';
import { SwotPptxService } from '../services/swot-pptx.service';
import type { SwotExportRequest, SwotExportResponse } from '../types/swot-export.types';

/**
 * Handler pour l'export PPTX des analyses SWOT
 */
export const swotExportHandler = async (
  event: APIGatewayProxyEvent
): Promise<APIGatewayProxyResult> => {

  // Gérer les requêtes OPTIONS pour CORS
  if (event.httpMethod === 'OPTIONS') {
    return swotExportOptionsHandler(event);
  }

  // Vérifier la méthode HTTP
  if (event.httpMethod !== 'POST') {
    return createErrorResponse(405, 'Method Not Allowed');
  }

  // Extraire l'ID du Business Plan
  const businessPlanId = event.pathParameters?.id;
  if (!businessPlanId) {
    return createErrorResponse(400, 'Business Plan ID is required');
  }

  try {
    // Parser le body de la requête
    if (!event.body) {
      return createErrorResponse(400, 'Request body is required');
    }

    const exportRequest: SwotExportRequest = JSON.parse(event.body);
    

    // Valider la requête
    const validationError = validateExportRequest(exportRequest);
    if (validationError) {
      console.error('Validation error:', validationError);
      return createErrorResponse(400, validationError);
    }

    // Générer le fichier PPTX
    const generator = new SwotPptxService();
    
    const pptxBuffer = await generator.generatePptx(
      exportRequest.businessPlanData,
      exportRequest.swotItemsData,
      exportRequest.options
    );
    
    // Vérifier la taille du fichier (limite API Gateway: 10MB)
    const fileSizeInMB = pptxBuffer.length / (1024 * 1024);
    
    if (fileSizeInMB > 10) {
      console.error(`File too large: ${fileSizeInMB}MB`);
      return createErrorResponse(413, 'Generated file is too large (>10MB)');
    }

    // Générer le nom du fichier
    const fileName = generateFileName(exportRequest.businessPlanData.title);

    // Convertir en base64
    const base64String = pptxBuffer.toString('base64');

    // Retourner le fichier PPTX
    const response = {
      statusCode: 200,
      headers: {
        'Content-Type': 'application/vnd.openxmlformats-officedocument.presentationml.presentation',
        'Content-Disposition': `attachment; filename="${fileName}"`,
        'Content-Length': pptxBuffer.length.toString(),
        'Cache-Control': 'no-cache, no-store, must-revalidate',
        'Pragma': 'no-cache',
        'Expires': '0',
        'Access-Control-Allow-Origin': 'http://localhost:5173',
        'Access-Control-Allow-Headers': 'Content-Type,X-Amz-Date,Authorization,X-Api-Key,X-Amz-Security-Token,Accept,Origin,Referer,User-Agent',
        'Access-Control-Allow-Methods': 'POST,OPTIONS',
        'Access-Control-Allow-Credentials': 'false',
        'Access-Control-Expose-Headers': 'Content-Disposition,Content-Length'
      },
      body: base64String,
      isBase64Encoded: true
    };
    
    return response;

  } catch (error: any) {
    console.error('Error in SWOT export handler:', {
      error: error.message,
      stack: error.stack,
      businessPlanId,
      requestBody: event.body || null
    });

    // Erreur générique avec plus de détails
    const errorMessage = error.message || 'Unknown error during SWOT export generation';
    return createErrorResponse(500, `Internal server error: ${errorMessage}`);
  }
};

/**
 * Handler pour les requêtes OPTIONS (CORS preflight)
 */
export const swotExportOptionsHandler = async (
  event: APIGatewayProxyEvent
): Promise<APIGatewayProxyResult> => {
  return {
    statusCode: 200,
    headers: {
      'Access-Control-Allow-Origin': 'http://localhost:5173',
      'Access-Control-Allow-Headers': 'Content-Type,X-Amz-Date,Authorization,X-Api-Key,X-Amz-Security-Token,Accept,Origin,Referer,User-Agent',
      'Access-Control-Allow-Methods': 'POST,OPTIONS',
      'Access-Control-Allow-Credentials': 'false'
    },
    body: ''
  };
};

/**
 * Valide la requête d'export
 */
function validateExportRequest(request: SwotExportRequest): string | null {
  if (!request.businessPlanData) {
    return 'Business Plan data is required';
  }

  if (!request.swotItemsData) {
    return 'SWOT items data is required';
  }

  if (!Array.isArray(request.swotItemsData)) {
    return 'SWOT items data must be an array';
  }

  // Valider les données du Business Plan
  if (!request.businessPlanData.title) {
    return 'Business Plan title is required';
  }

  return null;
}

/**
 * Génère le nom du fichier d'export
 */
function generateFileName(businessPlanTitle: string): string {
  const sanitizedName = businessPlanTitle.replace(/[^a-zA-Z0-9\-_]/g, '_');
  const timestamp = new Date().toISOString().split('T')[0]; // YYYY-MM-DD
  
  return `SWOT_Analysis_${sanitizedName}_${timestamp}.pptx`;
}

/**
 * Crée une réponse d'erreur standardisée
 */
function createErrorResponse(
  statusCode: number, 
  message: string
): APIGatewayProxyResult {
  const response: SwotExportResponse = {
    success: false,
    error: message
  };

  return {
    statusCode,
    headers: {
      'Content-Type': 'application/json',
      'Access-Control-Allow-Origin': 'http://localhost:5173',
      'Access-Control-Allow-Headers': 'Content-Type,X-Amz-Date,Authorization,X-Api-Key,X-Amz-Security-Token,Accept,Origin,Referer,User-Agent',
      'Access-Control-Allow-Methods': 'POST,OPTIONS',
      'Access-Control-Allow-Credentials': 'false'
    },
    body: JSON.stringify(response)
  };
}