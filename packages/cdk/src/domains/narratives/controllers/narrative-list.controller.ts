import { APIGatewayProxyEvent, APIGatewayProxyResult } from 'aws-lambda';
import { narrativeStorageService } from '../services/narrative-storage.service';
import { NarrativeTitleService } from '../services/narrative-title.service';
import { SourceType } from '../types/narrative.types';

/**
 * Controller pour lister les narratives par source
 * - GET /narratives/cvp/{cvpId}
 * - GET /narratives/business-plan/{businessPlanId}
 * - GET /narratives/solution-matrix/{solutionMatrixId}
 */
export class NarrativeListController {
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
   * GET /narratives/cvp/{cvpId}
   * Liste tous les narratives pour un CVP donné
   */
  static async listByCvp(event: APIGatewayProxyEvent): Promise<APIGatewayProxyResult> {
    const cvpId = event.pathParameters?.cvpId || 'unknown';

    try {
      const narratives = await narrativeStorageService.getNarrativesByCvp(cvpId);

      const narrativeMetadata = narratives.map(narrative => ({
        id: narrative.id,
        version: narrative.version,
        createdAt: narrative.createdAt,
        createdBy: narrative.createdBy,
        isGenerated: narrative.isGenerated
      }));

      // Utiliser le service de titre pour obtenir le nom correct
      let sourceName: string | null = null;
      try {
        sourceName = await NarrativeTitleService.generateDisplayTitle(SourceType.CVP, cvpId);
      } catch (error) {
        console.warn('⚠️ Impossible de récupérer le titre du CVP:', error);
        // Pas de fallback - laisser sourceName à null
      }

      return {
        statusCode: 200,
        headers: this.corsHeaders,
        body: JSON.stringify({
          success: true,
          data: {
            narratives: narrativeMetadata,
            sourceType: 'cvp',
            sourceName: sourceName
          }
        })
      };
    } catch (error) {
      console.error('Erreur lors de la récupération des narratives pour le CVP:', error);
      return {
        statusCode: 500,
        headers: this.corsHeaders,
        body: JSON.stringify({
          success: false,
          error: 'Erreur serveur lors de la récupération des narratives'
        })
      };
    }
  }

  /**
   * GET /narratives/business-plan/{businessPlanId}
   * Liste tous les narratives pour un Business Plan donné
   */
  static async listByBusinessPlan(event: APIGatewayProxyEvent): Promise<APIGatewayProxyResult> {
    const businessPlanId = event.pathParameters?.businessPlanId || 'unknown';

    try {
      const narratives = await narrativeStorageService.getNarrativesByBusinessPlan(businessPlanId);

      const narrativeMetadata = narratives.map(narrative => ({
        id: narrative.id,
        version: narrative.version,
        createdAt: narrative.createdAt,
        createdBy: narrative.createdBy,
        isGenerated: narrative.isGenerated
      }));

      // Utiliser le service de titre pour obtenir le nom correct
      let sourceName: string | null = null;
      try {
        sourceName = await NarrativeTitleService.generateDisplayTitle(SourceType.BUSINESS_PLAN, businessPlanId);
      } catch (error) {
        console.warn('⚠️ Impossible de récupérer le titre du Business Plan:', error);
        // Pas de fallback - laisser sourceName à null
      }

      return {
        statusCode: 200,
        headers: this.corsHeaders,
        body: JSON.stringify({
          success: true,
          data: {
            narratives: narrativeMetadata,
            sourceType: 'business-plan',
            sourceName: sourceName
          },
          timestamp: new Date().toISOString()
        })
      };
    } catch (error) {
      console.error('❌ ERREUR - Échec de la récupération des narratives pour Business Plan:', error);

      // Handle table not found errors gracefully
      if (error instanceof Error && error.message.includes('ResourceNotFoundException')) {
        // Essayer de récupérer le vrai titre même en cas d'erreur
        let sourceName: string | null = null;
        try {
          sourceName = await NarrativeTitleService.generateDisplayTitle(SourceType.BUSINESS_PLAN, businessPlanId);
        } catch (titleError) {
          console.warn('⚠️ Impossible de récupérer le titre du Business Plan en cas d\'erreur:', titleError);
          // Pas de fallback - laisser sourceName à null
        }

        return {
          statusCode: 200,
          headers: this.corsHeaders,
          body: JSON.stringify({
            success: true,
            data: {
              narratives: [],
              sourceType: 'business-plan',
              sourceName: sourceName
            },
            timestamp: new Date().toISOString()
          })
        };
      }

      return {
        statusCode: 500,
        headers: this.corsHeaders,
        body: JSON.stringify({
          success: false,
          error: 'Erreur lors de la récupération des narratives',
          message: error instanceof Error ? error.message : 'Erreur technique inconnue',
          timestamp: new Date().toISOString()
        })
      };
    }
  }

  /**
   * GET /narratives/solution-matrix/{solutionMatrixId}
   * Liste tous les narratives pour une Solution Matrix donnée
   */
  static async listBySolutionMatrix(event: APIGatewayProxyEvent): Promise<APIGatewayProxyResult> {
    const solutionMatrixId = event.pathParameters?.solutionMatrixId || 'unknown';

    try {
      const narratives = await narrativeStorageService.getNarrativesBySolutionMatrix(solutionMatrixId);

      const narrativeMetadata = narratives.map(narrative => ({
        id: narrative.id,
        version: narrative.version,
        createdAt: narrative.createdAt,
        createdBy: narrative.createdBy,
        isGenerated: narrative.isGenerated
      }));

      // Utiliser le service de titre pour obtenir le nom correct
      let sourceName: string | null = null;
      try {
        sourceName = await NarrativeTitleService.generateDisplayTitle(SourceType.SOLUTION_MATRIX, solutionMatrixId);
      } catch (error) {
        console.warn('⚠️ Impossible de récupérer le titre de la Solution Matrix:', error);
        // Pas de fallback - laisser sourceName à null
      }

      return {
        statusCode: 200,
        headers: this.corsHeaders,
        body: JSON.stringify({
          success: true,
          data: {
            narratives: narrativeMetadata,
            sourceType: 'solution-matrix',
            sourceName: sourceName
          }
        })
      };
    } catch (error) {
      console.error('Erreur lors de la récupération des narratives pour la Solution Matrix:', error);
      return {
        statusCode: 500,
        headers: this.corsHeaders,
        body: JSON.stringify({
          success: false,
          error: 'Erreur serveur lors de la récupération des narratives'
        })
      };
    }
  }
}
