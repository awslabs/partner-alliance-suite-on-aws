import { ValidationService, ValidationErrorCode, validationService } from '../../../../src/domains/narratives/services/validation.service';
import { sourceDataService } from '../../../../src/domains/narratives/services/source-data.service';
import { SourceType, SourceData } from '../../../../src/domains/narratives/types/narrative.types';

// Mock du service de récupération des données
jest.mock('../../../../src/domains/narratives/services/source-data.service', () => {
  return {
    sourceDataService: {
      getSourceData: jest.fn(),
      isSourceDataComplete: jest.fn(),
      isRoadmapComplete: jest.fn(),
      isSwotAnalysisComplete: jest.fn()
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

  describe('Business Plan Support', () => {
    const mockCompleteBusinessPlan = {
      id: 'bp-123',
      name: 'Business Plan Test',
      description: 'Description',
      data: {
        title: 'Partenariat AWS 2024',
        date: '2024-01-15'
      },
      swotAnalysis: {
        strengths: [
          {
            id: 'str-1',
            category: 'strengths' as const,
            title: 'Force 1',
            description: 'Description',
            actionPlan: 'Plan d\'action',
            position: { x: 100, y: 100 }
          }
        ],
        weaknesses: [
          {
            id: 'weak-1',
            category: 'weaknesses' as const,
            title: 'Faiblesse 1',
            description: 'Description',
            actionPlan: 'Plan d\'action',
            position: { x: 100, y: 200 }
          }
        ],
        opportunities: [
          {
            id: 'opp-1',
            category: 'opportunities' as const,
            title: 'Opportunité 1',
            description: 'Description',
            actionPlan: 'Plan d\'action',
            position: { x: 200, y: 100 }
          }
        ],
        threats: [
          {
            id: 'thr-1',
            category: 'threats' as const,
            title: 'Risque 1',
            description: 'Description',
            actionPlan: 'Plan d\'action',
            position: { x: 200, y: 200 }
          }
        ]
      },
      roadmap: {
        workstreams: [
          {
            id: 'ws-1',
            name: 'Workstream 1',
            description: 'Description',
            activities: [
              {
                id: 'act-1',
                name: 'Activité 1',
                description: 'Description',
                startDate: '2024-01-01',
                endDate: '2024-01-15'
              }
            ]
          }
        ],
        milestones: []
      }
    };

    describe('validateSourceData pour Business Plan', () => {
      it('should validate complete Business Plan with SWOT', async () => {
        // Arrange
        mockSourceDataService.getSourceData.mockResolvedValue(mockCompleteBusinessPlan);
        mockSourceDataService.isSourceDataComplete.mockReturnValue(true);
        mockSourceDataService.isSwotAnalysisComplete.mockReturnValue(true);

        // Act
        const result = await service.validateSourceData('business-plan', 'bp-123');

        // Assert
        expect(result.isValid).toBe(true);
        expect(result.errorCode).toBeUndefined();
        expect(result.errorMessage).toBeUndefined();
        
        // Vérifier que les bonnes méthodes ont été appelées
        expect(mockSourceDataService.getSourceData).toHaveBeenCalledWith(SourceType.BUSINESS_PLAN, 'bp-123');
        expect(mockSourceDataService.isSourceDataComplete).toHaveBeenCalledWith(mockCompleteBusinessPlan);
        expect(mockSourceDataService.isSwotAnalysisComplete).toHaveBeenCalledWith(mockCompleteBusinessPlan.swotAnalysis);
      });

      it('should validate Business Plan with incomplete SWOT (but allow generation)', async () => {
        // Arrange
        const businessPlanWithIncompleteSwot = {
          ...mockCompleteBusinessPlan,
          swotAnalysis: {
            strengths: mockCompleteBusinessPlan.swotAnalysis.strengths,
            weaknesses: [], // Manquant
            opportunities: mockCompleteBusinessPlan.swotAnalysis.opportunities,
            threats: [] // Manquant
          }
        };

        mockSourceDataService.getSourceData.mockResolvedValue(businessPlanWithIncompleteSwot);
        mockSourceDataService.isSourceDataComplete.mockReturnValue(true);
        mockSourceDataService.isSwotAnalysisComplete.mockReturnValue(false);

        // Act
        const result = await service.validateSourceData('business-plan', 'bp-123');

        // Assert
        expect(result.isValid).toBe(true); // Doit rester valide même avec SWOT incomplet
        expect(result.errorCode).toBeUndefined();
        expect(result.errorMessage).toBeUndefined();
      });

      it('should validate Business Plan without roadmap (roadmap optional)', async () => {
        // Arrange
        const businessPlanWithoutRoadmap = {
          ...mockCompleteBusinessPlan,
          roadmap: {
            workstreams: [],
            milestones: []
          }
        };

        mockSourceDataService.getSourceData.mockResolvedValue(businessPlanWithoutRoadmap);
        mockSourceDataService.isSourceDataComplete.mockReturnValue(true);
        mockSourceDataService.isSwotAnalysisComplete.mockReturnValue(true);
        mockSourceDataService.isRoadmapComplete.mockReturnValue(false);

        // Act
        const result = await service.validateSourceData('business-plan', 'bp-123');

        // Assert
        expect(result.isValid).toBe(true); // Roadmap optionnelle pour business plans
        expect(result.errorCode).toBeUndefined();
        expect(result.errorMessage).toBeUndefined();
      });

      it('should fail if Business Plan basic data is incomplete', async () => {
        // Arrange
        const incompleteBusinessPlan = {
          ...mockCompleteBusinessPlan,
          name: '' // Nom manquant
        };

        mockSourceDataService.getSourceData.mockResolvedValue(incompleteBusinessPlan);
        mockSourceDataService.isSourceDataComplete.mockReturnValue(false);

        // Act
        const result = await service.validateSourceData('business-plan', 'bp-123');

        // Assert
        expect(result.isValid).toBe(false);
        expect(result.errorCode).toBe(ValidationErrorCode.SOURCE_INCOMPLETE);
        expect(result.errorMessage).toContain('Les données de la source business-plan avec ID bp-123 sont incomplètes');
      });

      it('should fail if Business Plan is not found', async () => {
        // Arrange
        mockSourceDataService.getSourceData.mockRejectedValue(new Error('Source business-plan avec ID bp-invalid non trouvée'));

        // Act
        const result = await service.validateSourceData('business-plan', 'bp-invalid');

        // Assert
        expect(result.isValid).toBe(false);
        expect(result.errorCode).toBe(ValidationErrorCode.SOURCE_NOT_FOUND);
        expect(result.errorMessage).toContain('Source business-plan avec ID bp-invalid non trouvée');
      });
    });

    describe('Source type validation', () => {
      it('should accept business-plan as valid type', async () => {
        // Arrange
        mockSourceDataService.getSourceData.mockResolvedValue(mockCompleteBusinessPlan);
        mockSourceDataService.isSourceDataComplete.mockReturnValue(true);
        mockSourceDataService.isSwotAnalysisComplete.mockReturnValue(true);

        // Act
        const result = await service.validateSourceData('business-plan', 'bp-123');

        // Assert
        expect(result.isValid).toBe(true);
      });

      it('should reject invalid source types', async () => {
        // Act
        const result = await service.validateSourceData('invalid-type', 'id-123');

        // Assert
        expect(result.isValid).toBe(false);
        expect(result.errorCode).toBe(ValidationErrorCode.INVALID_SOURCE_TYPE);
        expect(result.errorMessage).toContain('Type de source invalide: invalid-type. Les types valides sont: solution-matrix, cvp, business-plan');
      });
    });

    describe('Compatibility with existing sources', () => {
      it('should continue to validate solution matrices', async () => {
        // Arrange
        const mockMatrix = {
          id: 'matrix-123',
          name: 'Matrice Test',
          description: 'Description',
          data: {
            verticalHeaders: ['Service 1'],
            horizontalHeaders: ['Secteur 1'],
            cells: { '0-0': 'Contenu' }
          },
          roadmap: {
            workstreams: [
              {
                id: 'ws-1',
                name: 'Workstream 1',
                description: 'Description',
                activities: [
                  {
                    id: 'act-1',
                    name: 'Activité 1',
                    description: 'Description',
                    startDate: '2024-01-01',
                    endDate: '2024-01-15'
                  }
                ]
              }
            ],
            milestones: []
          }
        };

        mockSourceDataService.getSourceData.mockResolvedValue(mockMatrix);
        mockSourceDataService.isSourceDataComplete.mockReturnValue(true);
        mockSourceDataService.isRoadmapComplete.mockReturnValue(true);

        // Act
        const result = await service.validateSourceData('solution-matrix', 'matrix-123');

        // Assert
        expect(result.isValid).toBe(true);
        expect(mockSourceDataService.getSourceData).toHaveBeenCalledWith(SourceType.SOLUTION_MATRIX, 'matrix-123');
      });

      it('should require complete roadmap for matrices and CVPs', async () => {
        // Arrange
        const mockMatrixWithoutRoadmap = {
          id: 'matrix-123',
          name: 'Matrice Test',
          description: 'Description',
          data: {
            verticalHeaders: ['Service 1'],
            horizontalHeaders: ['Secteur 1'],
            cells: { '0-0': 'Contenu' }
          },
          roadmap: {
            workstreams: [],
            milestones: []
          }
        };

        mockSourceDataService.getSourceData.mockResolvedValue(mockMatrixWithoutRoadmap);
        mockSourceDataService.isSourceDataComplete.mockReturnValue(true);
        mockSourceDataService.isRoadmapComplete.mockReturnValue(false);

        // Act
        const result = await service.validateSourceData('solution-matrix', 'matrix-123');

        // Assert
        expect(result.isValid).toBe(false);
        expect(result.errorCode).toBe(ValidationErrorCode.ROADMAP_INCOMPLETE);
        expect(result.errorMessage).toContain('La roadmap de la source solution-matrix avec ID matrix-123 est incomplète');
      });
    });
  });
});