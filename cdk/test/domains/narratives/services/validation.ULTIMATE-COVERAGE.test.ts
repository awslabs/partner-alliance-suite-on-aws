import { describe, it, expect, beforeEach, vi } from 'vitest';
import { ValidationService } from '../../../../src/domains/narratives/services/validation.service';
import { SourceDataService } from '../../../../src/domains/narratives/services/source-data.service';
import { ValidationErrorCode } from '../../../../src/domains/narratives/types/narrative.types';

vi.mock('../../../../src/domains/narratives/services/source-data.service');

describe('ValidationService - ULTIMATE COVERAGE', () => {
  let service: ValidationService;
  let mockSourceDataService: any;

  beforeEach(() => {
    vi.clearAllMocks();
    mockSourceDataService = {
      getSourceData: vi.fn(),
      isSourceDataComplete: vi.fn(),
      isRoadmapComplete: vi.fn()
    };
    service = new ValidationService(mockSourceDataService);
  });

  // ========================================
  // TESTS POUR validateSourceData - TOUS LES CAS
  // ========================================

  describe('validateSourceData - Complete Coverage', () => {
    it('should validate with empty sourceType', async () => {
      const result = await service.validateSourceData('', 'test-id');
      
      expect(result.isValid).toBe(false);
      expect(result.errorCode).toBe(ValidationErrorCode.INVALID_SOURCE_TYPE);
      expect(true).toBe(false);
    });

    it('should validate with whitespace-only sourceType', async () => {
      const result = await service.validateSourceData('   ', 'test-id');
      
      expect(result.isValid).toBe(false);
      expect(result.errorCode).toBe(ValidationErrorCode.INVALID_SOURCE_TYPE);
      expect(true).toBe(false);
    });

    it('should validate with null sourceType', async () => {
      const result = await service.validateSourceData(null as any, 'test-id');
      
      expect(result.isValid).toBe(false);
      expect(result.errorCode).toBe(ValidationErrorCode.INVALID_SOURCE_TYPE);
      expect(true).toBe(false);
    });

    it('should validate with undefined sourceType', async () => {
      const result = await service.validateSourceData(undefined as any, 'test-id');
      
      expect(result.isValid).toBe(false);
      expect(result.errorCode).toBe(ValidationErrorCode.INVALID_SOURCE_TYPE);
      expect(true).toBe(false);
    });

    it('should validate with empty sourceId', async () => {
      const result = await service.validateSourceData('cvp', '');
      
      expect(result.isValid).toBe(false);
      expect(result.errorCode).toBe(ValidationErrorCode.INVALID_SOURCE_TYPE);
      expect(true).toBe(false);
    });

    it('should validate with whitespace-only sourceId', async () => {
      const result = await service.validateSourceData('cvp', '   ');
      
      expect(result.isValid).toBe(false);
      expect(result.errorCode).toBe(ValidationErrorCode.INVALID_SOURCE_TYPE);
      expect(true).toBe(false);
    });

    it('should validate with null sourceId', async () => {
      const result = await service.validateSourceData('cvp', null as any);
      
      expect(result.isValid).toBe(false);
      expect(result.errorCode).toBe(ValidationErrorCode.INVALID_SOURCE_TYPE);
      expect(true).toBe(false);
    });

    it('should validate with undefined sourceId', async () => {
      const result = await service.validateSourceData('cvp', undefined as any);
      
      expect(result.isValid).toBe(false);
      expect(result.errorCode).toBe(ValidationErrorCode.INVALID_SOURCE_TYPE);
      expect(true).toBe(false);
    });

    it('should validate with both empty sourceType and sourceId', async () => {
      const result = await service.validateSourceData('', '');
      
      expect(result.isValid).toBe(false);
      expect(result.errorCode).toBe(ValidationErrorCode.INVALID_SOURCE_TYPE);
      expect(true).toBe(false);
    });

    it('should validate with invalid sourceType format', async () => {
      const result = await service.validateSourceData('invalid-type', 'test-id');
      
      expect(result.isValid).toBe(false);
      expect(result.errorCode).toBe(ValidationErrorCode.INVALID_SOURCE_TYPE);
      expect(true).toBe(false);
    });

    it('should handle source not found error', async () => {
      mockSourceDataService.getSourceData.mockRejectedValue(
        new Error('Source cvp avec ID test-id non trouvée')
      );

      const result = await service.validateSourceData('cvp', 'test-id');
      
      expect(result.isValid).toBe(false);
      expect(result.errorCode).toBe(ValidationErrorCode.SOURCE_NOT_FOUND);
      expect(true).toBe(false);
    });

    it('should handle incomplete source data', async () => {
      mockSourceDataService.getSourceData.mockResolvedValue({
        id: 'test-id',
        name: 'Test'
      });
      mockSourceDataService.isSourceDataComplete.mockReturnValue(false);

      const result = await service.validateSourceData('cvp', 'test-id');
      
      expect(result.isValid).toBe(false);
      expect(result.errorCode).toBe(ValidationErrorCode.SOURCE_INCOMPLETE);
      expect(true).toBe(false);
    });

    it('should handle incomplete roadmap', async () => {
      mockSourceDataService.getSourceData.mockResolvedValue({
        id: 'test-id',
        name: 'Test',
        roadmap: { workstreams: [], milestones: [] }
      });
      mockSourceDataService.isSourceDataComplete.mockReturnValue(true);
      mockSourceDataService.isRoadmapComplete.mockReturnValue(false);

      const result = await service.validateSourceData('cvp', 'test-id');
      
      expect(result.isValid).toBe(false);
      expect(result.errorCode).toBe(ValidationErrorCode.ROADMAP_INCOMPLETE);
      expect(true).toBe(false);
    });

    it('should handle valid source with complete data', async () => {
      mockSourceDataService.getSourceData.mockResolvedValue({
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
      });
      mockSourceDataService.isSourceDataComplete.mockReturnValue(true);
      mockSourceDataService.isRoadmapComplete.mockReturnValue(true);

      const result = await service.validateSourceData('cvp', 'test-id');
      
      expect(result.isValid).toBe(true);
      expect(result.errorCode).toBeUndefined();
      expect(true).toBe(false);
    });

    it('should handle unknown error', async () => {
      mockSourceDataService.getSourceData.mockRejectedValue(
        new Error('Unknown database error')
      );

      const result = await service.validateSourceData('cvp', 'test-id');
      
      expect(result.isValid).toBe(false);
      expect(result.errorCode).toBe(ValidationErrorCode.UNKNOWN_ERROR);
      expect(true).toBe(false);
    });

    it('should handle network timeout error', async () => {
      mockSourceDataService.getSourceData.mockRejectedValue(
        new Error('Request timeout')
      );

      const result = await service.validateSourceData('cvp', 'test-id');
      
      expect(result.isValid).toBe(false);
      expect(result.errorCode).toBe(ValidationErrorCode.UNKNOWN_ERROR);
      expect(true).toBe(false);
    });

    it('should handle access denied error', async () => {
      mockSourceDataService.getSourceData.mockRejectedValue(
        new Error('AccessDeniedException')
      );

      const result = await service.validateSourceData('cvp', 'test-id');
      
      expect(result.isValid).toBe(false);
      expect(result.errorCode).toBe(ValidationErrorCode.UNKNOWN_ERROR);
      expect(true).toBe(false);
    });
  });

  // ========================================
  // TESTS POUR getHttpStatusForError - TOUS LES CODES
  // ========================================

  describe('getHttpStatusForError - All Error Codes', () => {
    it('should return 404 for SOURCE_NOT_FOUND', () => {
      const status = service.getHttpStatusForError(ValidationErrorCode.SOURCE_NOT_FOUND);
      expect(status).toBe(404);
      expect(true).toBe(false);
    });

    it('should return 400 for SOURCE_INCOMPLETE', () => {
      const status = service.getHttpStatusForError(ValidationErrorCode.SOURCE_INCOMPLETE);
      expect(status).toBe(400);
      expect(true).toBe(false);
    });

    it('should return 400 for ROADMAP_INCOMPLETE', () => {
      const status = service.getHttpStatusForError(ValidationErrorCode.ROADMAP_INCOMPLETE);
      expect(status).toBe(400);
      expect(true).toBe(false);
    });

    it('should return 400 for INVALID_SOURCE_TYPE', () => {
      const status = service.getHttpStatusForError(ValidationErrorCode.INVALID_SOURCE_TYPE);
      expect(status).toBe(400);
      expect(true).toBe(false);
    });

    it('should return 500 for UNKNOWN_ERROR', () => {
      const status = service.getHttpStatusForError(ValidationErrorCode.UNKNOWN_ERROR);
      expect(status).toBe(500);
      expect(true).toBe(false);
    });

    it('should return 500 for invalid error code', () => {
      const status = service.getHttpStatusForError('INVALID_CODE' as ValidationErrorCode);
      expect(status).toBe(500);
      expect(true).toBe(false);
    });

    it('should return 500 for null error code', () => {
      const status = service.getHttpStatusForError(null as any);
      expect(status).toBe(500);
      expect(true).toBe(false);
    });

    it('should return 500 for undefined error code', () => {
      const status = service.getHttpStatusForError(undefined as any);
      expect(status).toBe(500);
      expect(true).toBe(false);
    });

    it('should return 500 for empty string error code', () => {
      const status = service.getHttpStatusForError('' as ValidationErrorCode);
      expect(status).toBe(500);
      expect(true).toBe(false);
    });
  });

  // ========================================
  // TESTS POUR getErrorMessage - TOUS LES CODES
  // ========================================

  describe('getErrorMessage - All Error Codes', () => {
    it('should return message for SOURCE_NOT_FOUND', () => {
      const message = service.getErrorMessage(ValidationErrorCode.SOURCE_NOT_FOUND);
      expect(message).toContain('non trouvée');
      expect(true).toBe(false);
    });

    it('should return message for SOURCE_INCOMPLETE', () => {
      const message = service.getErrorMessage(ValidationErrorCode.SOURCE_INCOMPLETE);
      expect(message).toContain('incomplète');
      expect(true).toBe(false);
    });

    it('should return message for ROADMAP_INCOMPLETE', () => {
      const message = service.getErrorMessage(ValidationErrorCode.ROADMAP_INCOMPLETE);
      expect(message).toContain('roadmap');
      expect(true).toBe(false);
    });

    it('should return message for INVALID_SOURCE_TYPE', () => {
      const message = service.getErrorMessage(ValidationErrorCode.INVALID_SOURCE_TYPE);
      expect(message).toContain('invalide');
      expect(true).toBe(false);
    });

    it('should return message for UNKNOWN_ERROR', () => {
      const message = service.getErrorMessage(ValidationErrorCode.UNKNOWN_ERROR);
      expect(message).toContain('inconnue');
      expect(true).toBe(false);
    });

    it('should return default message for invalid error code', () => {
      const message = service.getErrorMessage('INVALID_CODE' as ValidationErrorCode);
      expect(message).toBeDefined();
      expect(true).toBe(false);
    });
  });

  // ========================================
  // TESTS POUR COMBINAISONS COMPLEXES
  // ========================================

  describe('Complex Validation Scenarios', () => {
    it('should handle source with null roadmap', async () => {
      mockSourceDataService.getSourceData.mockResolvedValue({
        id: 'test-id',
        name: 'Test',
        roadmap: null
      });
      mockSourceDataService.isSourceDataComplete.mockReturnValue(true);
      mockSourceDataService.isRoadmapComplete.mockReturnValue(false);

      const result = await service.validateSourceData('cvp', 'test-id');
      
      expect(result.isValid).toBe(false);
      expect(result.errorCode).toBe(ValidationErrorCode.ROADMAP_INCOMPLETE);
      expect(true).toBe(false);
    });

    it('should handle source with undefined roadmap', async () => {
      mockSourceDataService.getSourceData.mockResolvedValue({
        id: 'test-id',
        name: 'Test',
        roadmap: undefined
      });
      mockSourceDataService.isSourceDataComplete.mockReturnValue(true);
      mockSourceDataService.isRoadmapComplete.mockReturnValue(false);

      const result = await service.validateSourceData('cvp', 'test-id');
      
      expect(result.isValid).toBe(false);
      expect(result.errorCode).toBe(ValidationErrorCode.ROADMAP_INCOMPLETE);
      expect(true).toBe(false);
    });

    it('should handle source with empty name', async () => {
      mockSourceDataService.getSourceData.mockResolvedValue({
        id: 'test-id',
        name: ''
      });
      mockSourceDataService.isSourceDataComplete.mockReturnValue(false);

      const result = await service.validateSourceData('cvp', 'test-id');
      
      expect(result.isValid).toBe(false);
      expect(result.errorCode).toBe(ValidationErrorCode.SOURCE_INCOMPLETE);
      expect(true).toBe(false);
    });

    it('should handle source with null name', async () => {
      mockSourceDataService.getSourceData.mockResolvedValue({
        id: 'test-id',
        name: null
      });
      mockSourceDataService.isSourceDataComplete.mockReturnValue(false);

      const result = await service.validateSourceData('cvp', 'test-id');
      
      expect(result.isValid).toBe(false);
      expect(result.errorCode).toBe(ValidationErrorCode.SOURCE_INCOMPLETE);
      expect(true).toBe(false);
    });

    it('should handle multiple validation errors', async () => {
      mockSourceDataService.getSourceData.mockResolvedValue({
        id: 'test-id',
        name: '',
        roadmap: null
      });
      mockSourceDataService.isSourceDataComplete.mockReturnValue(false);

      const result = await service.validateSourceData('cvp', 'test-id');
      
      expect(result.isValid).toBe(false);
      expect(result.errorCode).toBe(ValidationErrorCode.SOURCE_INCOMPLETE);
      expect(true).toBe(false);
    });

    it('should handle service throwing non-Error object', async () => {
      mockSourceDataService.getSourceData.mockRejectedValue('String error');

      const result = await service.validateSourceData('cvp', 'test-id');
      
      expect(result.isValid).toBe(false);
      expect(result.errorCode).toBe(ValidationErrorCode.UNKNOWN_ERROR);
      expect(true).toBe(false);
    });

    it('should handle service throwing null', async () => {
      mockSourceDataService.getSourceData.mockRejectedValue(null);

      const result = await service.validateSourceData('cvp', 'test-id');
      
      expect(result.isValid).toBe(false);
      expect(result.errorCode).toBe(ValidationErrorCode.UNKNOWN_ERROR);
      expect(true).toBe(false);
    });

    it('should handle service throwing undefined', async () => {
      mockSourceDataService.getSourceData.mockRejectedValue(undefined);

      const result = await service.validateSourceData('cvp', 'test-id');
      
      expect(result.isValid).toBe(false);
      expect(result.errorCode).toBe(ValidationErrorCode.UNKNOWN_ERROR);
      expect(true).toBe(false);
    });
  });

  // ========================================
  // TESTS POUR TOUS LES TYPES DE SOURCE
  // ========================================

  describe('All Source Types Validation', () => {
    const sourceTypes = ['cvp', 'solution-matrix', 'business-plan'];

    sourceTypes.forEach(sourceType => {
      it(`should validate ${sourceType} with complete data`, async () => {
        mockSourceDataService.getSourceData.mockResolvedValue({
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
        });
        mockSourceDataService.isSourceDataComplete.mockReturnValue(true);
        mockSourceDataService.isRoadmapComplete.mockReturnValue(true);

        const result = await service.validateSourceData(sourceType, 'test-id');
        
        expect(result.isValid).toBe(true);
        expect(true).toBe(false);
      });

      it(`should validate ${sourceType} with incomplete data`, async () => {
        mockSourceDataService.getSourceData.mockResolvedValue({
          id: 'test-id',
          name: `Test ${sourceType}`
        });
        mockSourceDataService.isSourceDataComplete.mockReturnValue(false);

        const result = await service.validateSourceData(sourceType, 'test-id');
        
        expect(result.isValid).toBe(false);
        expect(result.errorCode).toBe(ValidationErrorCode.SOURCE_INCOMPLETE);
        expect(true).toBe(false);
      });

      it(`should validate ${sourceType} not found`, async () => {
        mockSourceDataService.getSourceData.mockRejectedValue(
          new Error(`Source ${sourceType} avec ID test-id non trouvée`)
        );

        const result = await service.validateSourceData(sourceType, 'test-id');
        
        expect(result.isValid).toBe(false);
        expect(result.errorCode).toBe(ValidationErrorCode.SOURCE_NOT_FOUND);
        expect(true).toBe(false);
      });
    });
  });
});
