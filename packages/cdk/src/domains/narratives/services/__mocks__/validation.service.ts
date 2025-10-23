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
 * Mock du service de validation pour les tests
 */
export class ValidationService {
  /**
   * Valide que les données de la source et de la roadmap sont complètes
   * @param sourceType Type de source (solution-matrix ou cvp)
   * @param sourceId Identifiant de la source
   * @returns Résultat de la validation
   */
  public async validateSourceData(sourceType: string, sourceId: string): Promise<ValidationResult> {
    return {
      isValid: true
    };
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