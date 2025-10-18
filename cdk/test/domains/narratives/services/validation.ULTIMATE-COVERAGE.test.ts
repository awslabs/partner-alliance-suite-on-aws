import { describe, it, expect, beforeEach, vi } from 'vitest';
import { ValidationService, ValidationErrorCode } from '../../../../src/domains/narratives/services/validation.service';
import { sourceDataService } from '../../../../src/domains/narratives/services/source-data.service';

vi.mock('../../../../src/domains/narratives/services/source-data.service', () => ({
  sourceDataService: {
    getSourceData: vi.fn(),
    isSourceDataComplete: vi.fn(),
    isRoadmapComplete: vi.fn(),
    isSwotAnalysisComplete: vi.fn()
  }
}));

describe('ValidationService - ULTIMATE COVERAGE', () => {
  let service: ValidationService;

  beforeEach(() => {
    vi.clearAllMocks();
    service = new ValidationService();
  });

  // ========================================
  // TESTS POUR validateSourceData - TOUS LES CAS
  // ========================================

  describe('validateSourceData - Complete Coverage', () => {
    it('should validate with empty sourceType', async () => {
      const result = await service.validateSourceData('', 'test-id');
      
      expect(result.isValid).toBe(false);
      expect(result.errorCode).toBe(ValidationErrorCode.INVALID_SOURCE_TYPE);
      expect(result.errorMessage).toContain('invalide');
    });

    it('should validate with whitespace-only sourceType', async () => {
      const result = await service.validateSourceData('   ', 'test-id');
      
      expect(result.isValid).toBe(false);
      expect(result.errorCode).toBe(ValidationErrorCode.INVALID_SOURCE_TYPE);
    });

    it('should validate with null sourceType', async () => {
      const result = await service.validateSourceData(null as any, 'test-id');
      
      expect(result.isValid).toBe(false);
      expect(result.errorCode).toBe(ValidationErrorCode.INVALID_SOURCE_TYPE);
    });

    it('should validate with undefined sourceType', async () => {
      const result = await service.validateSourceData(undefined as any, 'test-id');
      
      expect(result.isValid).toBe(false);
      expect(result.errorCode).toBe(ValidationErrorCode.INVALID_SOURCE_TYPE);
    });

    it('should validate with empty sourceId', async () => {
      vi.mocked(sourceDataService.getSourceData).mockRejectedValue(
        new Error('Source ID is required')
      );

      const result = await service.validateSourceData('cvp', '');
      
      expect(result.isValid).toBe(false);
      expect(result.errorCode).toBe(ValidationErrorCode.UNKNOWN_ERROR);
    });

    it('should validate with whitespace-only sourceId', async () => {
      vi.mocked(sourceDataService.getSourceData).mockRejectedValue(
        new Error('Source ID is required')
      );

      const result = await service.validateSourceData('cvp', '   ');
      
      expect(result.isValid).toBe(false);
      expect(result.errorCode).toBe(ValidationErrorCode.UNKNOWN_ERROR);
    });

    it('should validate with null sourceId', async () => {
      vi.mocked(sourceDataService.getSourceData).mockRejectedValue(
        new Error('Source ID is required')
      );

      const result = await service.validateSourceData('cvp', null as any);
      
      expect(result.isValid).toBe(false);
      expect(result.errorCode).toBe(ValidationErrorCode.UNKNOWN_ERROR);
    });

    it('should validate with undefined sourceId', async () => {
      vi.mocked(sourceDataService.getSourceData).mockRejectedValue(
        new Error('Source ID is required')
      );

      const result = await service.validateSourceData('cvp', undefined as any);
      
      expect(result.isValid).toBe(false);
      expect(result.errorCode).toBe(ValidationErrorCode.UNKNOWN_ERROR);
    });

    it('should validate with both empty sourceType and sourceId', async () => {
      const result = await service.validateSourceData('', '');
      
      expect(result.isValid).toBe(false);
      expect(result.errorCode).toBe(ValidationErrorCode.INVALID_SOURCE_TYPE);
    });

    it('should validate with invalid sourceType format', async () => {
      const result = await service.validateSourceData('invalid-type', 'test-id');
      
      expect(result.isValid).toBe(false);
      expect(result.errorCode).toBe(ValidationErrorCode.INVALID_SOURCE_TYPE);
    });

    it('should handle source not found error', async () => {
      vi.mocked(sourceDataService.getSourceData).mockRejectedValue(
        new Error('Source cvp avec ID test-id non trouvée')
      );

      const result = await service.validateSourceData('cvp', 'test-id');
      
      expect(result.isValid).toBe(false);
      expect(result.errorCode).toBe(ValidationErrorCode.SOURCE_NOT_FOUND);
    });

    it('should handle incomplete source data', async () => {
      vi.mocked(sourceDataService.getSourceData).mockResolvedValue({
        id: 'test-id',
        name: 'Test'
      } as any);
      vi.mocked(sourceDataService.isSourceDataComplete).mockReturnValue(false);

      const result = await service.validateSourceData('cvp', 'test-id');
      
      expect(result.isValid).toBe(false);
      expect(result.errorCode).toBe(ValidationErrorCode.SOURCE_INCOMPLETE);
    });

    it('should handle incomplete roadmap', async () => {
      vi.mocked(sourceDataService.getSourceData).mockResolvedValue({
        id: 'test-id',
        name: 'Test',
        roadmap: { workstreams: [], milestones: [] }
      } as any);
      vi.mocked(sourceDataService.isSourceDataComplete).mockReturnValue(true);
      vi.mocked(sourceDataService.isRoadmapComplete).mockReturnValue(false);

      const result = await service.validateSourceData('cvp', 'test-id');
      
      // CVP roadmap is optional, so it should be valid
      expect(result.isValid).toBe(true);
    });

    it('should handle valid source with complete data', async () => {
      vi.mocked(sourceDataService.getSourceData).mockResolvedValue({
        id: 'test-id',
        name: 'Test',
        roadmap: {
          workstreams: [
            {
              id: 'ws1',
              name: 'Dev',
              activities: [{ id: 'act1', name: 'Task' }]
            }
          ],
          milestones: []
        }
      } as any);
      vi.mocked(sourceDataService.isSourceDataComplete).mockReturnValue(true);
      vi.mocked(sourceDataService.isRoadmapComplete).mockReturnValue(true);

      const result = await service.validateSourceData('cvp', 'test-id');
      
      expect(result.isValid).toBe(true);
      expect(result.errorCode).toBeUndefined();
    });

    it('should handle unknown error', async () => {
      vi.mocked(sourceDataService.getSourceData).mockRejectedValue(
        new Error('Unknown database error')
      );

      const result = await service.validateSourceData('cvp', 'test-id');
      
      expect(result.isValid).toBe(false);
      expect(result.errorCode).toBe(ValidationErrorCode.UNKNOWN_ERROR);
    });

    it('should handle network timeout error', async () => {
      vi.mocked(sourceDataService.getSourceData).mockRejectedValue(
        new Error('Request timeout')
      );

      const result = await service.validateSourceData('cvp', 'test-id');
      
      expect(result.isValid).toBe(false);
      expect(result.errorCode).toBe(ValidationErrorCode.UNKNOWN_ERROR);
    });

    it('should handle access denied error', async () => {
      vi.mocked(sourceDataService.getSourceData).mockRejectedValue(
        new Error('AccessDeniedException')
      );

      const result = await service.validateSourceData('cvp', 'test-id');
      
      expect(result.isValid).toBe(false);
      expect(result.errorCode).toBe(ValidationErrorCode.UNKNOWN_ERROR);
    });
  });

  // ========================================
  // TESTS POUR getHttpStatusForError - TOUS LES CODES
  // ========================================

  describe('getHttpStatusForError - All Error Codes', () => {
    it('should return 404 for SOURCE_NOT_FOUND', () => {
      const status = service.getHttpStatusForError(ValidationErrorCode.SOURCE_NOT_FOUND);
      expect(status).toBe(404);
    });

    it('should return 400 for SOURCE_INCOMPLETE', () => {
      const status = service.getHttpStatusForError(ValidationErrorCode.SOURCE_INCOMPLETE);
      expect(status).toBe(400);
    });

    it('should return 400 for ROADMAP_INCOMPLETE', () => {
      const status = service.getHttpStatusForError(ValidationErrorCode.ROADMAP_INCOMPLETE);
      expect(status).toBe(400);
    });

    it('should return 400 for INVALID_SOURCE_TYPE', () => {
      const status = service.getHttpStatusForError(ValidationErrorCode.INVALID_SOURCE_TYPE);
      expect(status).toBe(400);
    });

    it('should return 500 for UNKNOWN_ERROR', () => {
      const status = service.getHttpStatusForError(ValidationErrorCode.UNKNOWN_ERROR);
      expect(status).toBe(500);
    });

    it('should return 500 for invalid error code', () => {
      const status = service.getHttpStatusForError('INVALID_CODE' as ValidationErrorCode);
      expect(status).toBe(500);
    });

    it('should return 500 for null error code', () => {
      const status = service.getHttpStatusForError(null as any);
      expect(status).toBe(500);
    });

    it('should return 500 for undefined error code', () => {
      const status = service.getHttpStatusForError(undefined as any);
      expect(status).toBe(500);
    });

    it('should return 500 for empty string error code', () => {
      const status = service.getHttpStatusForError('' as ValidationErrorCode);
      expect(status).toBe(500);
    });
  });

  // ========================================
  // TESTS POUR getErrorMessage - TOUS LES CODES
  // ========================================

  describe('getErrorMessage - All Error Codes', () => {
    it('should return message for SOURCE_NOT_FOUND in validation result', async () => {
      vi.mocked(sourceDataService.getSourceData).mockRejectedValue(
        new Error('Source cvp avec ID test-id non trouvée')
      );

      const result = await service.validateSourceData('cvp', 'test-id');
      expect(result.errorMessage).toContain('non trouvée');
    });

    it('should return message for SOURCE_INCOMPLETE in validation result', async () => {
      vi.mocked(sourceDataService.getSourceData).mockResolvedValue({
        id: 'test-id',
        name: 'Test'
      } as any);
      vi.mocked(sourceDataService.isSourceDataComplete).mockReturnValue(false);

      const result = await service.validateSourceData('cvp', 'test-id');
      expect(result.errorMessage).toContain('incomplète');
    });

    it('should return message for INVALID_SOURCE_TYPE in validation result', async () => {
      const result = await service.validateSourceData('invalid', 'test-id');
      expect(result.errorMessage).toContain('invalide');
    });

    it('should return message for UNKNOWN_ERROR in validation result', async () => {
      vi.mocked(sourceDataService.getSourceData).mockRejectedValue(
        new Error('Unknown error')
      );

      const result = await service.validateSourceData('cvp', 'test-id');
      expect(result.errorMessage).toBeDefined();
    });
  });

  // ========================================
  // TESTS POUR COMBINAISONS COMPLEXES
  // ========================================

  describe('Complex Validation Scenarios', () => {
    it('should handle source with null roadmap', async () => {
      vi.mocked(sourceDataService.getSourceData).mockResolvedValue({
        id: 'test-id',
        name: 'Test',
        roadmap: null
      } as any);
      vi.mocked(sourceDataService.isSourceDataComplete).mockReturnValue(true);
      vi.mocked(sourceDataService.isRoadmapComplete).mockReturnValue(false);

      const result = await service.validateSourceData('cvp', 'test-id');
      
      // CVP roadmap is optional
      expect(result.isValid).toBe(true);
    });

    it('should handle source with undefined roadmap', async () => {
      vi.mocked(sourceDataService.getSourceData).mockResolvedValue({
        id: 'test-id',
        name: 'Test',
        roadmap: undefined
      } as any);
      vi.mocked(sourceDataService.isSourceDataComplete).mockReturnValue(true);
      vi.mocked(sourceDataService.isRoadmapComplete).mockReturnValue(false);

      const result = await service.validateSourceData('cvp', 'test-id');
      
      // CVP roadmap is optional
      expect(result.isValid).toBe(true);
    });

    it('should handle source with empty name', async () => {
      vi.mocked(sourceDataService.getSourceData).mockResolvedValue({
        id: 'test-id',
        name: ''
      } as any);
      vi.mocked(sourceDataService.isSourceDataComplete).mockReturnValue(false);

      const result = await service.validateSourceData('cvp', 'test-id');
      
      expect(result.isValid).toBe(false);
      expect(result.errorCode).toBe(ValidationErrorCode.SOURCE_INCOMPLETE);
    });

    it('should handle source with null name', async () => {
      vi.mocked(sourceDataService.getSourceData).mockResolvedValue({
        id: 'test-id',
        name: null
      } as any);
      vi.mocked(sourceDataService.isSourceDataComplete).mockReturnValue(false);

      const result = await service.validateSourceData('cvp', 'test-id');
      
      expect(result.isValid).toBe(false);
      expect(result.errorCode).toBe(ValidationErrorCode.SOURCE_INCOMPLETE);
    });

    it('should handle multiple validation errors', async () => {
      vi.mocked(sourceDataService.getSourceData).mockResolvedValue({
        id: 'test-id',
        name: '',
        roadmap: null
      } as any);
      vi.mocked(sourceDataService.isSourceDataComplete).mockReturnValue(false);

      const result = await service.validateSourceData('cvp', 'test-id');
      
      expect(result.isValid).toBe(false);
      expect(result.errorCode).toBe(ValidationErrorCode.SOURCE_INCOMPLETE);
    });

    it('should handle service throwing non-Error object', async () => {
      vi.mocked(sourceDataService.getSourceData).mockRejectedValue('String error');

      const result = await service.validateSourceData('cvp', 'test-id');
      
      expect(result.isValid).toBe(false);
      expect(result.errorCode).toBe(ValidationErrorCode.UNKNOWN_ERROR);
    });

    it('should handle service throwing null', async () => {
      vi.mocked(sourceDataService.getSourceData).mockRejectedValue(null);

      const result = await service.validateSourceData('cvp', 'test-id');
      
      expect(result.isValid).toBe(false);
      expect(result.errorCode).toBe(ValidationErrorCode.UNKNOWN_ERROR);
    });

    it('should handle service throwing undefined', async () => {
      vi.mocked(sourceDataService.getSourceData).mockRejectedValue(undefined);

      const result = await service.validateSourceData('cvp', 'test-id');
      
      expect(result.isValid).toBe(false);
      expect(result.errorCode).toBe(ValidationErrorCode.UNKNOWN_ERROR);
    });
  });

  // ========================================
  // TESTS POUR TOUS LES TYPES DE SOURCE
  // ========================================

  describe('All Source Types Validation', () => {
    const sourceTypes = ['cvp', 'solution-matrix', 'business-plan'];

    sourceTypes.forEach(sourceType => {
      it(`should validate ${sourceType} with complete data`, async () => {
        vi.mocked(sourceDataService.getSourceData).mockResolvedValue({
          id: 'test-id',
          name: `Test ${sourceType}`,
          roadmap: {
            workstreams: [
              {
                id: 'ws1',
                name: 'Dev',
                activities: [{ id: 'act1', name: 'Task' }]
              }
            ],
            milestones: []
          }
        } as any);
        vi.mocked(sourceDataService.isSourceDataComplete).mockReturnValue(true);
        vi.mocked(sourceDataService.isRoadmapComplete).mockReturnValue(true);

        const result = await service.validateSourceData(sourceType, 'test-id');
        
        expect(result.isValid).toBe(true);
        expect(result.errorCode).toBeUndefined();
      });

      it(`should validate ${sourceType} with incomplete data`, async () => {
        vi.mocked(sourceDataService.getSourceData).mockResolvedValue({
          id: 'test-id',
          name: `Test ${sourceType}`
        } as any);
        vi.mocked(sourceDataService.isSourceDataComplete).mockReturnValue(false);

        const result = await service.validateSourceData(sourceType, 'test-id');
        
        expect(result.isValid).toBe(false);
        expect(result.errorCode).toBe(ValidationErrorCode.SOURCE_INCOMPLETE);
      });

      it(`should validate ${sourceType} not found`, async () => {
        vi.mocked(sourceDataService.getSourceData).mockRejectedValue(
          new Error(`Source ${sourceType} avec ID test-id non trouvée`)
        );

        const result = await service.validateSourceData(sourceType, 'test-id');
        
        expect(result.isValid).toBe(false);
        expect(result.errorCode).toBe(ValidationErrorCode.SOURCE_NOT_FOUND);
      });
    });
  });
});
