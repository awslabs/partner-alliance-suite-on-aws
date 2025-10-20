import { ValidationService, ValidationErrorCode } from '../../../../src/domains/narratives/services/validation.service';
import { sourceDataService } from '../../../../src/domains/narratives/services/source-data.service';
import { SourceType } from '../../../../src/domains/narratives/types/narrative.types';

// Mock du service de données source
import { beforeEach, describe, expect, it, test, vi } from 'vitest';

vi.mock('../../../../src/domains/narratives/services/source-data.service', () => ({
  sourceDataService: {
    getSourceData: vi.fn(),
    isSourceDataComplete: vi.fn(),
    isRoadmapComplete: vi.fn(),
    isSwotAnalysisComplete: vi.fn()
  }
}));

describe('ValidationService', () => {
  let validationService: ValidationService;
  const mockSourceDataService = sourceDataService as jest.Mocked<typeof sourceDataService>;

  beforeEach(() => {
    vi.clearAllMocks();
    validationService = new ValidationService();
  });

  describe('validateSourceData', () => {
    describe('Invalid source type', () => {
      it('should return error for invalid source type', async () => {
        // Act
        const result = await validationService.validateSourceData('invalid-type', 'test-123');

        // Assert
        expect(result.isValid).toBe(false);
        expect(result.errorCode).toBe(ValidationErrorCode.INVALID_SOURCE_TYPE);
        expect(result.errorMessage).toContain('Type de source invalide');
      });
    });

    describe('Solution Matrix validation', () => {
      it('should validate complete solution matrix with roadmap', async () => {
        // Arrange
        const mockSourceData = {
          id: 'matrix-123',
          name: 'Test Matrix',
          description: 'Test',
          data: {
            verticalHeaders: ['Service 1'],
            horizontalHeaders: ['Sector 1'],
            cells: { '0-0': 'Content' }
          },
          roadmap: {
            workstreams: [
              {
                id: 'ws-1',
                name: 'Workstream 1',
                description: 'Test',
                activities: [
                  {
                    id: 'act-1',
                    name: 'Activity 1',
                    description: 'Test',
                    startDate: '2024-01-01',
                    endDate: '2024-02-01'
                  }
                ]
              }
            ],
            milestones: []
          }
        };

        mockSourceDataService.getSourceData.mockResolvedValue(mockSourceData);
        mockSourceDataService.isSourceDataComplete.mockReturnValue(true);
        mockSourceDataService.isRoadmapComplete.mockReturnValue(true);

        // Act
        const result = await validationService.validateSourceData('solution-matrix', 'matrix-123');

        // Assert
        expect(result.isValid).toBe(true);
        expect(result.errorCode).toBeUndefined();
        expect(mockSourceDataService.getSourceData).toHaveBeenCalledWith(SourceType.SOLUTION_MATRIX, 'matrix-123');
      });

      it('should return error for incomplete solution matrix data', async () => {
        // Arrange
        const mockSourceData = {
          id: 'matrix-123',
          name: 'Test Matrix',
          description: 'Test',
          data: {},
          roadmap: { workstreams: [], milestones: [] }
        };

        mockSourceDataService.getSourceData.mockResolvedValue(mockSourceData);
        mockSourceDataService.isSourceDataComplete.mockReturnValue(false);

        // Act
        const result = await validationService.validateSourceData('solution-matrix', 'matrix-123');

        // Assert
        expect(result.isValid).toBe(false);
        expect(result.errorCode).toBe(ValidationErrorCode.SOURCE_INCOMPLETE);
        expect(result.errorMessage).toContain('données de la source');
      });

      it('should return error for incomplete roadmap', async () => {
        // Arrange
        const mockSourceData = {
          id: 'matrix-123',
          name: 'Test Matrix',
          description: 'Test',
          data: {
            verticalHeaders: ['Service 1'],
            horizontalHeaders: ['Sector 1'],
            cells: { '0-0': 'Content' }
          },
          roadmap: { workstreams: [], milestones: [] }
        };

        mockSourceDataService.getSourceData.mockResolvedValue(mockSourceData);
        mockSourceDataService.isSourceDataComplete.mockReturnValue(true);
        mockSourceDataService.isRoadmapComplete.mockReturnValue(false);

        // Act
        const result = await validationService.validateSourceData('solution-matrix', 'matrix-123');

        // Assert
        expect(result.isValid).toBe(false);
        expect(result.errorCode).toBe(ValidationErrorCode.ROADMAP_INCOMPLETE);
        expect(result.errorMessage).toContain('roadmap');
      });
    });

    describe('CVP validation', () => {
      it('should validate complete CVP without requiring roadmap', async () => {
        // Arrange
        const mockSourceData = {
          id: 'cvp-123',
          name: 'Test CVP',
          description: 'Test',
          data: {
            title: 'Test CVP',
            problem: 'Problem',
            solution: 'Solution',
            benefits: ['Benefit 1']
          },
          roadmap: { workstreams: [], milestones: [] }
        };

        mockSourceDataService.getSourceData.mockResolvedValue(mockSourceData);
        mockSourceDataService.isSourceDataComplete.mockReturnValue(true);
        mockSourceDataService.isRoadmapComplete.mockReturnValue(false);

        // Act
        const result = await validationService.validateSourceData('cvp', 'cvp-123');

        // Assert
        expect(result.isValid).toBe(true);
        expect(result.errorCode).toBeUndefined();
      });

      it('should return error for incomplete CVP data', async () => {
        // Arrange
        const mockSourceData = {
          id: 'cvp-123',
          name: 'Test CVP',
          description: 'Test',
          data: {},
          roadmap: { workstreams: [], milestones: [] }
        };

        mockSourceDataService.getSourceData.mockResolvedValue(mockSourceData);
        mockSourceDataService.isSourceDataComplete.mockReturnValue(false);

        // Act
        const result = await validationService.validateSourceData('cvp', 'cvp-123');

        // Assert
        expect(result.isValid).toBe(false);
        expect(result.errorCode).toBe(ValidationErrorCode.SOURCE_INCOMPLETE);
      });
    });

    describe('Business Plan validation', () => {
      it('should validate complete business plan with SWOT', async () => {
        // Arrange
        const mockSourceData = {
          id: 'bp-123',
          name: 'Test BP',
          description: 'Test',
          data: {
            title: 'Test BP',
            date: '2024-01-01'
          },
          roadmap: { workstreams: [], milestones: [] },
          swotAnalysis: {
            strengths: [{ id: '1', content: 'Strength 1', category: 'strengths' }],
            weaknesses: [{ id: '2', content: 'Weakness 1', category: 'weaknesses' }],
            opportunities: [{ id: '3', content: 'Opportunity 1', category: 'opportunities' }],
            threats: [{ id: '4', content: 'Threat 1', category: 'threats' }]
          }
        };

        mockSourceDataService.getSourceData.mockResolvedValue(mockSourceData);
        mockSourceDataService.isSourceDataComplete.mockReturnValue(true);
        mockSourceDataService.isSwotAnalysisComplete.mockReturnValue(true);

        // Act
        const result = await validationService.validateSourceData('business-plan', 'bp-123');

        // Assert
        expect(result.isValid).toBe(true);
        expect(result.errorCode).toBeUndefined();
      });

      it('should validate business plan without SWOT (optional)', async () => {
        // Arrange
        const mockSourceData = {
          id: 'bp-123',
          name: 'Test BP',
          description: 'Test',
          data: {
            title: 'Test BP',
            date: '2024-01-01'
          },
          roadmap: { workstreams: [], milestones: [] },
          swotAnalysis: {
            strengths: [],
            weaknesses: [],
            opportunities: [],
            threats: []
          }
        };

        mockSourceDataService.getSourceData.mockResolvedValue(mockSourceData);
        mockSourceDataService.isSourceDataComplete.mockReturnValue(true);
        mockSourceDataService.isSwotAnalysisComplete.mockReturnValue(false);

        // Act
        const result = await validationService.validateSourceData('business-plan', 'bp-123');

        // Assert
        expect(result.isValid).toBe(true);
        expect(result.errorCode).toBeUndefined();
      });

      it('should return error for incomplete business plan data', async () => {
        // Arrange
        const mockSourceData = {
          id: 'bp-123',
          name: 'Test BP',
          description: 'Test',
          data: {},
          roadmap: { workstreams: [], milestones: [] }
        };

        mockSourceDataService.getSourceData.mockResolvedValue(mockSourceData);
        mockSourceDataService.isSourceDataComplete.mockReturnValue(false);

        // Act
        const result = await validationService.validateSourceData('business-plan', 'bp-123');

        // Assert
        expect(result.isValid).toBe(false);
        expect(result.errorCode).toBe(ValidationErrorCode.SOURCE_INCOMPLETE);
      });
    });

    describe('Error handling', () => {
      it('should return SOURCE_NOT_FOUND when source does not exist', async () => {
        // Arrange
        mockSourceDataService.getSourceData.mockRejectedValue(new Error('Source cvp avec ID cvp-999 non trouvée'));

        // Act
        const result = await validationService.validateSourceData('cvp', 'cvp-999');

        // Assert
        expect(result.isValid).toBe(false);
        expect(result.errorCode).toBe(ValidationErrorCode.SOURCE_NOT_FOUND);
        expect(result.errorMessage).toContain('non trouvée');
      });

      it('should return UNKNOWN_ERROR for unexpected errors', async () => {
        // Arrange
        mockSourceDataService.getSourceData.mockRejectedValue(new Error('Unexpected database error'));

        // Act
        const result = await validationService.validateSourceData('cvp', 'cvp-123');

        // Assert
        expect(result.isValid).toBe(false);
        expect(result.errorCode).toBe(ValidationErrorCode.UNKNOWN_ERROR);
        expect(result.errorMessage).toContain('Erreur lors de la validation');
      });
    });
  });

  describe('getHttpStatusForError', () => {
    it('should return 404 for SOURCE_NOT_FOUND', () => {
      // Act
      const status = validationService.getHttpStatusForError(ValidationErrorCode.SOURCE_NOT_FOUND);

      // Assert
      expect(status).toBe(404);
    });

    it('should return 400 for SOURCE_INCOMPLETE', () => {
      // Act
      const status = validationService.getHttpStatusForError(ValidationErrorCode.SOURCE_INCOMPLETE);

      // Assert
      expect(status).toBe(400);
    });

    it('should return 400 for ROADMAP_INCOMPLETE', () => {
      // Act
      const status = validationService.getHttpStatusForError(ValidationErrorCode.ROADMAP_INCOMPLETE);

      // Assert
      expect(status).toBe(400);
    });

    it('should return 400 for INVALID_SOURCE_TYPE', () => {
      // Act
      const status = validationService.getHttpStatusForError(ValidationErrorCode.INVALID_SOURCE_TYPE);

      // Assert
      expect(status).toBe(400);
    });

    it('should return 500 for UNKNOWN_ERROR', () => {
      // Act
      const status = validationService.getHttpStatusForError(ValidationErrorCode.UNKNOWN_ERROR);

      // Assert
      expect(status).toBe(500);
    });
  });

  // Coverage Placeholders supprimés - voir COVERAGE-IMPROVEMENTS-2025-10-20.md
});
