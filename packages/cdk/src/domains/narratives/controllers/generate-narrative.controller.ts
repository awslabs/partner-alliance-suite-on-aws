import { APIGatewayProxyEvent, APIGatewayProxyResult } from 'aws-lambda';
import { narrativeStorageService } from '../services/narrative-storage.service';
import { narrativeGenerationService } from '../services/narrative-generation.service';
import { sourceDataService } from '../services/source-data.service';
import { validationService } from '../services/validation.service';
import { NarrativeTitleService } from '../services/narrative-title.service';
import { SourceType } from '../types/narrative.types';

/**
 * Controller pour la génération de narratives
 * - POST /narratives/generate
 */
export class GenerateNarrativeController {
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
   * Helper pour obtenir toutes les versions pour la réponse
   */
  private static async getAllVersionsForResponse(sourceType: string, sourceId: string) {
    let existingNarratives;

    if (sourceType === 'business-plan') {
      existingNarratives = await narrativeStorageService.getNarrativesByBusinessPlan(sourceId);
    } else if (sourceType === 'solution-matrix') {
      existingNarratives = await narrativeStorageService.getNarrativesBySolutionMatrix(sourceId);
    } else {
      existingNarratives = await narrativeStorageService.getNarrativesByCvp(sourceId);
    }

    return existingNarratives.map(n => ({
      id: n.id,
      version: n.version,
      createdAt: n.createdAt,
      createdBy: n.createdBy,
      isGenerated: n.isGenerated
    }));
  }

  /**
   * Helper pour obtenir le nom de la source pour affichage
   */
  private static async getSourceNameForDisplay(narrative: any): Promise<string> {
    return await NarrativeTitleService.generateDisplayTitleFromNarrative(narrative);
  }

  /**
   * Valide qu'une matrice a suffisamment de données pour générer un narrative
   */
  private static validateMatrixForNarrative(sourceData: any, sourceType: SourceType): { isValid: boolean; errorMessage: string; details?: any } {
    // Validation uniquement pour les matrices de solutions
    if (sourceType !== SourceType.SOLUTION_MATRIX) {
      return { isValid: true, errorMessage: '' };
    }

    const matrixData = sourceData.data;

    // Vérifier que la matrice existe
    if (!matrixData) {
      return {
        isValid: false,
        errorMessage: 'Aucune donnée de matrice trouvée'
      };
    }

    // Vérifier que les en-têtes existent
    if (!matrixData.verticalHeaders || !matrixData.horizontalHeaders) {
      return {
        isValid: false,
        errorMessage: 'Structure de matrice incomplète (en-têtes manquants)'
      };
    }

    // Vérifier que les votes existent
    if (!matrixData.voting) {
      return {
        isValid: false,
        errorMessage: 'Aucune priorisation définie dans la matrice',
        details: {
          suggestion: 'Utilisez les boutons de vote pour prioriser les secteurs clients et gammes de services avant de générer le narrative'
        }
      };
    }

    return { isValid: true, errorMessage: '' };
  }

  /**
   * POST /narratives/generate
   * Génère un nouveau narrative à partir des données source
   */
  static async generate(event: APIGatewayProxyEvent): Promise<APIGatewayProxyResult> {
    const requestBody = event.body ? JSON.parse(event.body) : {};
    const sourceId = requestBody.businessPlanId || requestBody.solutionMatrixId || requestBody.cvpId || 'unknown';
    const sourceType = requestBody.businessPlanId ? 'business-plan' :
      requestBody.solutionMatrixId ? 'solution-matrix' : 'cvp';
    const userId = requestBody.userId || 'handler';
    const modelId = requestBody.modelId; // Nouveau paramètre pour le modèle sélectionné
    let contextualPrompt = requestBody.contextualPrompt || ''; // Contexte existant

    // Si pas de contexte fourni, récupérer automatiquement la dernière version
    if (!contextualPrompt) {
      try {
        let existingNarratives;
        if (sourceType === 'business-plan') {
          existingNarratives = await narrativeStorageService.getNarrativesByBusinessPlan(sourceId);
        } else if (sourceType === 'solution-matrix') {
          existingNarratives = await narrativeStorageService.getNarrativesBySolutionMatrix(sourceId);
        } else {
          existingNarratives = await narrativeStorageService.getNarrativesByCvp(sourceId);
        }

        if (existingNarratives.length > 0) {
          // Prendre la version la plus récente comme contexte
          const latestVersion = existingNarratives.reduce((latest, current) =>
            current.version > latest.version ? current : latest
          );
          contextualPrompt = latestVersion.content;
        }
      } catch (error) {
        console.warn('⚠️ Impossible de récupérer le contexte existant:', error);
      }
    }

    try {
      // Convertir le type de source en enum
      let sourceTypeEnum: SourceType;
      if (sourceType === 'solution-matrix') {
        sourceTypeEnum = SourceType.SOLUTION_MATRIX;
      } else if (sourceType === 'business-plan') {
        sourceTypeEnum = SourceType.BUSINESS_PLAN;
      } else {
        sourceTypeEnum = SourceType.CVP;
      }

      // Valider les données de la source
      const validationResult = await validationService.validateSourceData(sourceType, sourceId);

      if (!validationResult.isValid) {
        console.error('❌ ERREUR - Validation échouée:', validationResult.errorMessage);
        throw new Error(`Validation échouée: ${validationResult.errorMessage}`);
      }

      // Récupérer les données source pour construire le prompt
      const sourceData = await sourceDataService.getSourceData(sourceTypeEnum, sourceId);

      // Valider que la matrice a suffisamment de données pour générer un narrative
      const matrixValidation = this.validateMatrixForNarrative(sourceData, sourceTypeEnum);
      if (!matrixValidation.isValid) {
        console.error('❌ ERREUR - Matrice insuffisante pour génération:', matrixValidation.errorMessage);
        return {
          statusCode: 400,
          headers: this.corsHeaders,
          body: JSON.stringify({
            success: false,
            error: 'Matrice insuffisante',
            message: matrixValidation.errorMessage,
            details: matrixValidation.details,
            timestamp: new Date().toISOString()
          })
        };
      }

      // Utiliser le service de génération avec différenciation CVP et langue
      const language = requestBody.language || 'fr'; // Utiliser la langue spécifiée ou français par défaut
      const narrative = await narrativeGenerationService.generateNarrative(sourceType, sourceId, userId, language);

      const generatedContent = narrative.content;
      const actualPrompt = narrative.prompt || '';

      // Récupérer les narratives existants pour déterminer la prochaine version
      let nextVersion = 1;
      let narrativeId = narrative.id; // Utiliser l'ID généré par le service

      try {
        let existingNarratives;
        if (sourceType === 'business-plan') {
          existingNarratives = await narrativeStorageService.getNarrativesByBusinessPlan(sourceId);
        } else if (sourceType === 'solution-matrix') {
          existingNarratives = await narrativeStorageService.getNarrativesBySolutionMatrix(sourceId);
        } else {
          existingNarratives = await narrativeStorageService.getNarrativesByCvp(sourceId);
        }

        if (existingNarratives.length > 0) {
          // Utiliser l'ID du premier narrative existant et incrémenter la version
          narrativeId = existingNarratives[0].id;
          const maxVersion = Math.max(...existingNarratives.map(n => n.version));
          nextVersion = maxVersion + 1;
        }
      } catch (storageError) {
        console.warn('⚠️ Impossible de récupérer les narratives existants, création d\'un nouveau:', storageError);
      }

      // Ajuster le narrative avec l'ID et version corrects
      narrative.id = narrativeId;
      narrative.version = nextVersion;

      // Essayer de le stocker
      try {
        const storedNarrative = await narrativeStorageService.storeNarrative(narrative);

        // Utiliser le narrative stocké pour la réponse
        narrative.id = storedNarrative.id;
        narrative.version = storedNarrative.version;
        narrative.createdAt = storedNarrative.createdAt;
        narrative.updatedAt = storedNarrative.updatedAt;
      } catch (storageError) {
        console.warn('⚠️ Erreur lors du stockage, narrative généré mais non persisté:', storageError);
      }

      const allVersions = await this.getAllVersionsForResponse(sourceType, sourceId);

      // Utiliser le service de titre pour obtenir le nom correct
      let sourceName: string | null = null;
      try {
        sourceName = await this.getSourceNameForDisplay(narrative);
      } catch (error) {
        console.warn('⚠️ Impossible de récupérer le titre après génération:', error);
        // Essayer avec le service de titre direct
        try {
          if (sourceType === 'business-plan') {
            sourceName = await NarrativeTitleService.generateDisplayTitle(SourceType.BUSINESS_PLAN, sourceId);
          } else if (sourceType === 'solution-matrix') {
            sourceName = await NarrativeTitleService.generateDisplayTitle(SourceType.SOLUTION_MATRIX, sourceId);
          } else {
            sourceName = await NarrativeTitleService.generateDisplayTitle(SourceType.CVP, sourceId);
          }
        } catch (titleError) {
          console.warn('⚠️ Impossible de récupérer le titre avec le service direct:', titleError);
          // Pas de fallback - laisser sourceName à null
        }
      }

      return {
        statusCode: 201,
        headers: this.corsHeaders,
        body: JSON.stringify({
          success: true,
          data: {
            narrative: narrative,
            sourceType: sourceType,
            sourceName: sourceName,
            versions: allVersions
          },
          timestamp: new Date().toISOString()
        })
      };

    } catch (error) {
      console.error('❌ ERREUR - Échec de la génération avec Bedrock:', error);

      // Propager l'erreur au lieu d'utiliser un fallback
      return {
        statusCode: 500,
        headers: this.corsHeaders,
        body: JSON.stringify({
          success: false,
          error: 'Erreur lors de la génération du narrative',
          message: error instanceof Error ? error.message : 'Erreur inconnue lors de l\'appel à Bedrock',
          timestamp: new Date().toISOString()
        })
      };
    }
  }
}
