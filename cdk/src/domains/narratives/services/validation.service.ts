import { sourceDataService } from './source-data.service';
import { SourceType } from '../types/narrative.types';

/**
 * Erreurs de validation possibles
 */
export enum ValidationErrorCode {
  SOURCE_NOT_FOUND = 'SOURCE_NOT_FOUND',
  SOURCE_INCOMPLETE = 'SOURCE_INCOMPLETE',
  ROADMAP_INCOMPLETE = 'ROADMAP_INCOMPLETE',
  INVALID_SOURCE_TYPE = 'INVALID_SOURCE_TYPE',
  UNKNOWN_ERROR = 'UNKNOWN_ERROR'
}

/**
 * Résultat de validation
 */
export interface ValidationResult {
  isValid: boolean;
  errorCode?: ValidationErrorCode;
  errorMessage?: string;
}

/**
 * Service de validation des données requises pour la génération de narratives
 */
export class ValidationService {
  /**
   * Valide que les données de la source et de la roadmap sont complètes
   * @param sourceType Type de source (solution-matrix, cvp ou business-plan)
   * @param sourceId Identifiant de la source
   * @returns Résultat de la validation
   */
  public async validateSourceData(sourceType: string, sourceId: string): Promise<ValidationResult> {
    try {
      // Valider le type de source
      if (!this.isValidSourceType(sourceType)) {
        return {
          isValid: false,
          errorCode: ValidationErrorCode.INVALID_SOURCE_TYPE,
          errorMessage: `Type de source invalide: ${sourceType}. Les types valides sont: solution-matrix, cvp, business-plan`
        };
      }

      // Convertir le type de source en enum
      let sourceTypeEnum: SourceType;
      switch (sourceType) {
        case 'solution-matrix':
          sourceTypeEnum = SourceType.SOLUTION_MATRIX;
          break;
        case 'cvp':
          sourceTypeEnum = SourceType.CVP;
          break;
        case 'business-plan':
          sourceTypeEnum = SourceType.BUSINESS_PLAN;
          break;
        default:
          throw new Error(`Type de source non supporté: ${sourceType}`);
      }

      try {
        // Récupérer les données de la source
        const sourceData = await sourceDataService.getSourceData(sourceTypeEnum, sourceId);

        // Vérifier que les données de la source sont complètes
        if (!sourceDataService.isSourceDataComplete(sourceData)) {
          return {
            isValid: false,
            errorCode: ValidationErrorCode.SOURCE_INCOMPLETE,
            errorMessage: `Les données de la source ${sourceType} avec ID ${sourceId} sont incomplètes`
          };
        }

        // Pour les business plans, vérifier l'analyse SWOT (optionnelle mais recommandée)
        if (sourceTypeEnum === SourceType.BUSINESS_PLAN) {
          const isSwotComplete = sourceDataService.isSwotAnalysisComplete(sourceData.swotAnalysis);
          if (!isSwotComplete) {
            console.log('⚠️ DEBUG - Analyse SWOT incomplète pour le Business Plan, mais génération autorisée');
            // Ne pas faire échouer la validation, mais logger l'avertissement
          }
        }

        // Vérifier que la roadmap est complète (optionnelle pour les business plans)
        const isRoadmapRequired = sourceTypeEnum !== SourceType.BUSINESS_PLAN;
        if (isRoadmapRequired && !sourceDataService.isRoadmapComplete(sourceData.roadmap)) {
          return {
            isValid: false,
            errorCode: ValidationErrorCode.ROADMAP_INCOMPLETE,
            errorMessage: `La roadmap de la source ${sourceType} avec ID ${sourceId} est incomplète`
          };
        }

        // Tout est valide
        return {
          isValid: true
        };
      } catch (error) {
        // Gérer le cas où la source n'est pas trouvée
        if (error instanceof Error && error.message.includes('non trouvée')) {
          return {
            isValid: false,
            errorCode: ValidationErrorCode.SOURCE_NOT_FOUND,
            errorMessage: `Source ${sourceType} avec ID ${sourceId} non trouvée`
          };
        }

        // Autres erreurs
        console.error('Erreur lors de la validation des données:', error);
        return {
          isValid: false,
          errorCode: ValidationErrorCode.UNKNOWN_ERROR,
          errorMessage: `Erreur lors de la validation: ${error instanceof Error ? error.message : 'Erreur inconnue'}`
        };
      }
    } catch (error) {
      console.error('Erreur inattendue lors de la validation:', error);
      return {
        isValid: false,
        errorCode: ValidationErrorCode.UNKNOWN_ERROR,
        errorMessage: `Erreur inattendue: ${error instanceof Error ? error.message : 'Erreur inconnue'}`
      };
    }
  }

  /**
   * Vérifie si le type de source est valide
   * @param sourceType Type de source à vérifier
   * @returns true si le type est valide, false sinon
   */
  private isValidSourceType(sourceType: string): boolean {
    return sourceType === 'solution-matrix' || sourceType === 'cvp' || sourceType === 'business-plan';
  }

  /**
   * Convertit un code d'erreur en message HTTP approprié
   * @param errorCode Code d'erreur de validation
   * @returns Code HTTP correspondant
   */
  public getHttpStatusForError(errorCode: ValidationErrorCode): number {
    switch (errorCode) {
      case ValidationErrorCode.SOURCE_NOT_FOUND:
        return 404; // Not Found
      case ValidationErrorCode.SOURCE_INCOMPLETE:
      case ValidationErrorCode.ROADMAP_INCOMPLETE:
      case ValidationErrorCode.INVALID_SOURCE_TYPE:
        return 400; // Bad Request
      case ValidationErrorCode.UNKNOWN_ERROR:
      default:
        return 500; // Internal Server Error
    }
  }
}

// Export d'une instance singleton
export const validationService = new ValidationService();