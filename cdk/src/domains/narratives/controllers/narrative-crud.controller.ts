import { APIGatewayProxyEvent, APIGatewayProxyResult } from 'aws-lambda';
import { narrativeStorageService } from '../services/narrative-storage.service';
import { NarrativeTitleService } from '../services/narrative-title.service';
import { SourceType } from '../types/narrative.types';

/**
 * Controller pour les opérations CRUD sur les narratives individuelles
 * - GET /narratives/{id}/latest
 * - GET /narratives/{id}/{version}
 * - PUT /narratives/{id}
 * - DELETE /narratives/{id}
 */
export class NarrativeCrudController {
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
   * Helper pour obtenir le nom de la source pour affichage
   */
  private static async getSourceNameForDisplay(narrative: any): Promise<string> {
    return await NarrativeTitleService.generateDisplayTitleFromNarrative(narrative);
  }

  /**
   * Helper pour déterminer le type de source
   */
  private static getSourceType(narrative: any): string {
    if (narrative.businessPlanId) return 'business-plan';
    if (narrative.solutionMatrixId) return 'solution-matrix';
    return 'cvp';
  }

  /**
   * GET /narratives/{id}/latest
   * Récupère la dernière version d'un narrative
   */
  static async getLatest(event: APIGatewayProxyEvent): Promise<APIGatewayProxyResult> {
    const id = event.pathParameters?.id || 'unknown';

    try {
      // Récupérer la dernière version (sans spécifier de version)
      const narrative = await narrativeStorageService.getNarrative(id);

      if (!narrative) {
        return {
          statusCode: 404,
          headers: this.corsHeaders,
          body: JSON.stringify({
            success: false,
            error: 'Narrative non trouvé',
            message: `Aucun narrative trouvé avec l'ID ${id}`,
            timestamp: new Date().toISOString()
          })
        };
      }

      // Récupérer toutes les versions pour la liste déroulante
      const allVersions = await narrativeStorageService.getNarrativeVersions(id);

      const versionMetadata = allVersions.map(v => ({
        id: v.id,
        version: v.version,
        createdAt: v.createdAt,
        createdBy: v.createdBy,
        isGenerated: v.isGenerated
      }));

      return {
        statusCode: 200,
        headers: this.corsHeaders,
        body: JSON.stringify({
          success: true,
          data: {
            narrative: narrative,
            sourceType: this.getSourceType(narrative),
            sourceName: await this.getSourceNameForDisplay(narrative),
            versions: versionMetadata
          },
          timestamp: new Date().toISOString()
        })
      };
    } catch (error) {
      console.error('❌ ERREUR - Échec de la récupération du narrative:', error);

      return {
        statusCode: 404,
        headers: this.corsHeaders,
        body: JSON.stringify({
          success: false,
          error: 'Narrative non trouvé',
          message: `Aucun narrative trouvé avec l'ID ${id}`,
          timestamp: new Date().toISOString()
        })
      };
    }
  }

  /**
   * GET /narratives/{id}/{version}
   * Récupère une version spécifique d'un narrative
   */
  static async getVersion(event: APIGatewayProxyEvent): Promise<APIGatewayProxyResult> {
    const id = event.pathParameters?.id || 'unknown';
    const versionParam = event.pathParameters?.version || '1';

    // Si c'est "latest", ne pas spécifier de version pour récupérer la dernière
    const version = versionParam === 'latest' ? undefined : parseInt(versionParam);

    try {
      const narrative = await narrativeStorageService.getNarrative(id, version);

      if (!narrative) {
        return {
          statusCode: 404,
          headers: this.corsHeaders,
          body: JSON.stringify({
            success: false,
            error: 'Narrative non trouvé',
            message: `Aucun narrative trouvé avec l'ID ${id}${version ? ` et la version ${version}` : ''}`,
            timestamp: new Date().toISOString()
          })
        };
      }

      // Récupérer toutes les versions pour la liste déroulante
      const allVersions = await narrativeStorageService.getNarrativeVersions(id);

      const versionMetadata = allVersions.map(v => ({
        id: v.id,
        version: v.version,
        createdAt: v.createdAt,
        createdBy: v.createdBy,
        isGenerated: v.isGenerated
      }));

      return {
        statusCode: 200,
        headers: this.corsHeaders,
        body: JSON.stringify({
          success: true,
          data: {
            narrative: narrative,
            sourceType: this.getSourceType(narrative),
            sourceName: await this.getSourceNameForDisplay(narrative),
            versions: versionMetadata
          },
          timestamp: new Date().toISOString()
        })
      };
    } catch (error) {
      console.error('❌ ERREUR - Échec de la récupération du narrative:', error);
      return {
        statusCode: 500,
        headers: this.corsHeaders,
        body: JSON.stringify({
          success: false,
          error: 'Erreur lors de la récupération du narrative',
          message: error instanceof Error ? error.message : 'Erreur technique inconnue',
          timestamp: new Date().toISOString()
        })
      };
    }
  }

  /**
   * PUT /narratives/{id}
   * Met à jour le contenu d'un narrative (crée une nouvelle version)
   */
  static async update(event: APIGatewayProxyEvent): Promise<APIGatewayProxyResult> {
    const id = event.pathParameters?.id || 'unknown';
    const requestBody = event.body ? JSON.parse(event.body) : {};
    const userId = requestBody.userId || 'handler';

    try {
      // Mettre à jour le narrative
      const updatedNarrative = await narrativeStorageService.updateNarrative(id, requestBody.content, userId);

      // Récupérer toutes les versions pour la réponse
      const allVersions = await narrativeStorageService.getNarrativeVersions(id);

      // Convertir en métadonnées pour la réponse
      const versionMetadata = allVersions.map(v => ({
        id: v.id,
        version: v.version,
        createdAt: v.createdAt,
        createdBy: v.createdBy,
        isGenerated: v.isGenerated
      }));

      // Utiliser le service de titre pour obtenir le nom correct
      let sourceName: string | null = null;
      try {
        sourceName = await this.getSourceNameForDisplay(updatedNarrative);
      } catch (error) {
        console.warn('⚠️ Impossible de récupérer le titre après mise à jour:', error);
        // Essayer avec le service de titre direct
        try {
          if (updatedNarrative.businessPlanId) {
            sourceName = await NarrativeTitleService.generateDisplayTitle(SourceType.BUSINESS_PLAN, updatedNarrative.businessPlanId);
          } else if (updatedNarrative.solutionMatrixId) {
            sourceName = await NarrativeTitleService.generateDisplayTitle(SourceType.SOLUTION_MATRIX, updatedNarrative.solutionMatrixId);
          } else if (updatedNarrative.cvpId) {
            sourceName = await NarrativeTitleService.generateDisplayTitle(SourceType.CVP, updatedNarrative.cvpId);
          }
        } catch (titleError) {
          console.warn('⚠️ Impossible de récupérer le titre avec le service direct:', titleError);
          // Pas de fallback - laisser sourceName à null
        }
      }

      return {
        statusCode: 200,
        headers: this.corsHeaders,
        body: JSON.stringify({
          success: true,
          data: {
            narrative: updatedNarrative,
            sourceType: this.getSourceType(updatedNarrative),
            sourceName: sourceName,
            versions: versionMetadata
          },
          timestamp: new Date().toISOString()
        })
      };
    } catch (error) {
      console.error('❌ ERREUR - Échec de la mise à jour du narrative:', error);
      return {
        statusCode: 500,
        headers: this.corsHeaders,
        body: JSON.stringify({
          success: false,
          error: 'Erreur lors de la mise à jour du narrative',
          message: error instanceof Error ? error.message : 'Erreur technique inconnue',
          timestamp: new Date().toISOString()
        })
      };
    }
  }

  /**
   * DELETE /narratives/{id}
   * Supprime un narrative et toutes ses versions
   */
  static async delete(event: APIGatewayProxyEvent): Promise<APIGatewayProxyResult> {
    const id = event.pathParameters?.id || 'unknown';

    try {
      await narrativeStorageService.deleteNarrative(id);

      return {
        statusCode: 200,
        headers: this.corsHeaders,
        body: JSON.stringify({
          success: true,
          message: 'Narrative supprimé avec succès',
          timestamp: new Date().toISOString()
        })
      };
    } catch (error) {
      console.error('❌ ERREUR - Échec de la suppression du narrative:', error);
      return {
        statusCode: 500,
        headers: this.corsHeaders,
        body: JSON.stringify({
          success: false,
          error: 'Erreur lors de la suppression du narrative',
          message: error instanceof Error ? error.message : 'Erreur technique inconnue',
          timestamp: new Date().toISOString()
        })
      };
    }
  }
}
