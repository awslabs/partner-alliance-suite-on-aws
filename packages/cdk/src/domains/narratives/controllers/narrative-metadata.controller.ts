import { APIGatewayProxyEvent, APIGatewayProxyResult } from 'aws-lambda';
import { bedrockService } from '../services/bedrock.service';
import { narrativeStorageService } from '../services/narrative-storage.service';

/**
 * Controller pour les routes de métadonnées des narratives
 * - GET /narratives/prompt?narrativeId={id}
 * - GET /narratives/models
 * - GET /narratives/test
 */
export class NarrativeMetadataController {
  /**
   * Headers CORS communs
   */
  private static readonly corsHeaders = {
    'Content-Type': 'application/json',
    'Access-Control-Allow-Origin': '*',
    'Access-Control-Allow-Methods': 'GET, POST, PUT, DELETE, OPTIONS',
    'Access-Control-Allow-Headers': 'Content-Type, Authorization'
  };

  /**
   * GET /narratives/prompt?narrativeId={id}
   * Récupère le prompt utilisé pour générer un narrative
   */
  static async getPrompt(event: APIGatewayProxyEvent): Promise<APIGatewayProxyResult> {
    try {
      const narrativeId = event.queryStringParameters?.narrativeId;

      if (!narrativeId) {
        return {
          statusCode: 400,
          headers: this.corsHeaders,
          body: JSON.stringify({
            success: false,
            error: 'Paramètre manquant',
            message: 'Le paramètre narrativeId est requis',
            timestamp: new Date().toISOString()
          })
        };
      }

      // Récupérer le narrative pour obtenir le prompt
      const narrative = await narrativeStorageService.getNarrative(narrativeId);

      if (!narrative || !narrative.prompt) {
        return {
          statusCode: 404,
          headers: this.corsHeaders,
          body: JSON.stringify({
            success: false,
            error: 'Prompt non trouvé',
            message: `Aucun prompt trouvé pour le narrative ${narrativeId}`,
            timestamp: new Date().toISOString()
          })
        };
      }

      return {
        statusCode: 200,
        headers: this.corsHeaders,
        body: JSON.stringify({
          success: true,
          data: {
            prompt: narrative.prompt
          },
          timestamp: new Date().toISOString()
        })
      };
    } catch (error) {
      console.error('❌ ERREUR - Échec de la récupération du prompt:', error);

      return {
        statusCode: 500,
        headers: this.corsHeaders,
        body: JSON.stringify({
          success: false,
          error: 'Erreur lors de la récupération du prompt',
          message: error instanceof Error ? error.message : 'Erreur inconnue',
          timestamp: new Date().toISOString()
        })
      };
    }
  }

  /**
   * GET /narratives/models
   * Récupère la liste des modèles Bedrock disponibles
   */
  static async getModels(event: APIGatewayProxyEvent): Promise<APIGatewayProxyResult> {
    try {
      const models = await bedrockService.getAvailableModelsFromAWS();

      return {
        statusCode: 200,
        headers: this.corsHeaders,
        body: JSON.stringify({
          success: true,
          data: {
            models: models
          },
          timestamp: new Date().toISOString()
        })
      };
    } catch (error) {
      console.error('❌ ERREUR - Échec de la récupération des modèles:', error);

      return {
        statusCode: 500,
        headers: this.corsHeaders,
        body: JSON.stringify({
          success: false,
          error: 'Erreur lors de la récupération des modèles disponibles',
          message: error instanceof Error ? error.message : 'Erreur inconnue lors de la récupération des modèles',
          timestamp: new Date().toISOString()
        })
      };
    }
  }

  /**
   * GET /narratives/test
   * Route de test pour vérifier que l'API fonctionne
   */
  static async getTest(event: APIGatewayProxyEvent): Promise<APIGatewayProxyResult> {
    return {
      statusCode: 200,
      headers: this.corsHeaders,
      body: JSON.stringify({
        success: true,
        data: {
          narratives: [
            {
              id: 'test-narrative-id',
              version: 1,
              createdAt: new Date().toISOString(),
              createdBy: 'handler',
              isGenerated: true
            }
          ],
          sourceType: 'solution-matrix',
          sourceName: 'Test Matrix'
        },
        timestamp: new Date().toISOString()
      })
    };
  }
}
