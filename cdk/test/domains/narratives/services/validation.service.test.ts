import { ValidationService, ValidationErrorCode, validationService } from '../../../../src/domains/narratives/services/validation.service';
import { sourceDataService } from '../../../../src/domains/narratives/services/source-data.service';
import { SourceType, SourceData } from '../../../../src/domains/narratives/types/narrative.types';

// Mock du service de récupération des données
jest.mock('../../../../src/domains/narratives/services/source-data.service', () => {
  return {
    sourceDataService: {
      getSourceData: jest.fn(),
      isSourceDataComplete: jest.fn(),
      isRoadmapComplete: jest.fn()
    }
  };
});

describe('ValidationService', () => {
  let service: ValidationService;
  const mockSourceDataService = sourceDataService as jest.Mocked<typeof sourceDataService>;

  beforeEach(() => {
    // Réinitialiser les mocks
    jest.clearAllMocks();
    
    // Créer une nouvelle instance du service
    service = new ValidationService();
  });

  describe('validateSourceData', () => {
    it('should return valid result when source and roadmap are complete', async () => {
      // Configurer les mocks
      const mockSourceData: SourceData = {
        id: 'matrix-123',
        name: 'Test Matrix',
        description: 'Test Description',
        data: { /* données de la matrice */ },
        roadmap: { workstreams: [], milestones: [] }
      };
      
      mockSourceDataService.getSourceData.mockResolvedValueOnce(mockSourceData);
      mockSourceDataService.isSourceDataComplete.mockReturnValueOnce(true);
      mockSourceDataService.isRoadmapComplete.mockReturnValueOnce(true);

      // Appeler la méthode
      const result = await service.validateSourceData('solution-matrix', 'matrix-123');

      // Vérifier le résultat
      expect(result).toEqual({
        isValid: true
      });

      // Vérifier que les méthodes du service de données ont été appelées correctement
      expect(mockSourceDataService.getSourceData).toHaveBeenCalledWith(SourceType.SOLUTION_MATRIX, 'matrix-123');
      expect(mockSourceDataService.isSourceDataComplete).toHaveBeenCalledWith(mockSourceData);
      expect(mockSourceDataService.isRoadmapComplete).toHaveBeenCalledWith(mockSourceData.roadmap);
    });

    it('should return invalid result when source type is invalid', async () => {
      // Appeler la méthode avec un type de source invalide
      const result = await service.validateSourceData('invalid-type', 'matrix-123');

      // Vérifier le résultat
      expect(result).toEqual({
        isValid: false,
        errorCode: ValidationErrorCode.INVALID_SOURCE_TYPE,
        errorMessage: expect.stringContaining('Type de source invalide')
      });

      // Vérifier que les méthodes du service de données n'ont pas été appelées
      expect(mockSourceDataService.getSourceData).not.toHaveBeenCalled();
    });

    it('should return invalid result when source is not found', async () => {
      // Configurer le mock pour lancer une erreur
      mockSourceDataService.getSourceData.mockRejectedValueOnce(
        new Error('Source solution-matrix avec ID non-existent non trouvée')
      );

      // Appeler la méthode
      const result = await service.validateSourceData('solution-matrix', 'non-existent');

      // Vérifier le résultat
      expect(result).toEqual({
        isValid: false,
        errorCode: ValidationErrorCode.SOURCE_NOT_FOUND,
        errorMessage: expect.stringContaining('non trouvée')
      });
    });

    it('should return invalid result when source data is incomplete', async () => {
      // Configurer les mocks
      const mockSourceData: SourceData = {
        id: 'matrix-123',
        name: 'Test Matrix',
        description: 'Test Description',
        data: { /* données incomplètes */ },
        roadmap: { workstreams: [], milestones: [] }
      };
      
      mockSourceDataService.getSourceData.mockResolvedValueOnce(mockSourceData);
      mockSourceDataService.isSourceDataComplete.mockReturnValueOnce(false);

      // Appeler la méthode
      const result = await service.validateSourceData('solution-matrix', 'matrix-123');

      // Vérifier le résultat
      expect(result).toEqual({
        isValid: false,
        errorCode: ValidationErrorCode.SOURCE_INCOMPLETE,
        errorMessage: expect.stringContaining('incomplètes')
      });

      // Vérifier que isRoadmapComplete n'a pas été appelé
      expect(mockSourceDataService.isRoadmapComplete).not.toHaveBeenCalled();
    });

    it('should return invalid result when roadmap is incomplete', async () => {
      // Configurer les mocks
      const mockSourceData: SourceData = {
        id: 'matrix-123',
        name: 'Test Matrix',
        description: 'Test Description',
        data: { /* données complètes */ },
        roadmap: { workstreams: [], milestones: [] }
      };
      
      mockSourceDataService.getSourceData.mockResolvedValueOnce(mockSourceData);
      mockSourceDataService.isSourceDataComplete.mockReturnValueOnce(true);
      mockSourceDataService.isRoadmapComplete.mockReturnValueOnce(false);

      // Appeler la méthode
      const result = await service.validateSourceData('solution-matrix', 'matrix-123');

      // Vérifier le résultat
      expect(result).toEqual({
        isValid: false,
        errorCode: ValidationErrorCode.ROADMAP_INCOMPLETE,
        errorMessage: expect.stringContaining('roadmap')
      });
    });

    it('should handle unexpected errors', async () => {
      // Configurer le mock pour lancer une erreur inattendue
      mockSourceDataService.getSourceData.mockRejectedValueOnce(new Error('Unexpected error'));

      // Appeler la méthode
      const result = await service.validateSourceData('solution-matrix', 'matrix-123');

      // Vérifier le résultat
      expect(result).toEqual({
        isValid: false,
        errorCode: ValidationErrorCode.UNKNOWN_ERROR,
        errorMessage: expect.stringContaining('Erreur lors de la validation')
      });
    });
  });

  describe('getHttpStatusForError', () => {
    it('should return 404 for SOURCE_NOT_FOUND', () => {
      expect(service.getHttpStatusForError(ValidationErrorCode.SOURCE_NOT_FOUND)).toBe(404);
    });

    it('should return 400 for SOURCE_INCOMPLETE', () => {
      expect(service.getHttpStatusForError(ValidationErrorCode.SOURCE_INCOMPLETE)).toBe(400);
    });

    it('should return 400 for ROADMAP_INCOMPLETE', () => {
      expect(service.getHttpStatusForError(ValidationErrorCode.ROADMAP_INCOMPLETE)).toBe(400);
    });

    it('should return 400 for INVALID_SOURCE_TYPE', () => {
      expect(service.getHttpStatusForError(ValidationErrorCode.INVALID_SOURCE_TYPE)).toBe(400);
    });

    it('should return 500 for UNKNOWN_ERROR', () => {
      expect(service.getHttpStatusForError(ValidationErrorCode.UNKNOWN_ERROR)).toBe(500);
    });
  });
});