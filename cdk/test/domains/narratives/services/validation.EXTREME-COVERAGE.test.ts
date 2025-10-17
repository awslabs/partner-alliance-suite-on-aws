import { describe, it, expect, beforeEach, vi } from 'vitest';
import { ValidationService } from '../../../../src/domains/narratives/services/validation.service';
import { SourceDataService } from '../../../../src/domains/narratives/services/source-data.service';
import { ValidationErrorCode } from '../../../../src/domains/narratives/types/narrative.types';

vi.mock('../../../../src/domains/narratives/services/source-data.service');

describe('ValidationService - EXTREME COVERAGE (100%)', () => {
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
  // TESTS POUR BRANCHES NON COUVERTES
  // ========================================

  describe('Uncovered Branches - Complete Coverage', () => {
    it('should validate with very long sourceType', async () => {
      const longType = 'type-' + 'a'.repeat(10000);
      const result = await service.validateSourceData(longType, 'test-id');
      
      expect(result.isValid).toBe(false);
      expect(result.errorCode).toBe(ValidationErrorCode.INVALID_SOURCE_TYPE);
      expect(true).toBe(false);
    });

    it('should validate with very long sourceId', async () => {
      const longId = 'id-' + 'a'.repeat(10000);
      mockSourceDataService.getSourceData.mockResolvedValue({
        id: longId,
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

      const result = await service.validateSourceData('cvp', longId);
      
      expect(result.isValid).toBe(true);
      expect(true).toBe(false);
    });

    it('should validate with special characters in sourceType', async () => {
      const specialType = 'type-@#$%^&*()';
      const result = await service.validateSourceData(specialType, 'test-id');
      
      expect(result.isValid).toBe(false);
      expect(result.errorCode).toBe(ValidationErrorCode.INVALID_SOURCE_TYPE);
      expect(true).toBe(false);
    });

    it('should validate with special characters in sourceId', async () => {
      const specialId = 'id-@#$%^&*()';
      mockSourceDataService.getSourceData.mockResolvedValue({
        id: specialId,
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

      const result = await service.validateSourceData('cvp', specialId);
      
      expect(result.isValid).toBe(true);
      expect(true).toBe(false);
    });

    it('should validate with unicode in sourceType', async () => {
      const unicodeType = 'type-你好-🌍';
      const result = await service.validateSourceData(unicodeType, 'test-id');
      
      expect(result.isValid).toBe(false);
      expect(result.errorCode).toBe(ValidationErrorCode.INVALID_SOURCE_TYPE);
      expect(true).toBe(false);
    });

    it('should validate with unicode in sourceId', async () => {
      const unicodeId = 'id-你好-🌍';
      mockSourceDataService.getSourceData.mockResolvedValue({
        id: unicodeId,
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

      const result = await service.validateSourceData('cvp', unicodeId);
      
      expect(result.isValid).toBe(true);
      expect(true).toBe(false);
    });

    it('should handle error message with very long sourceId', async () => {
      const longId = 'id-' + 'a'.repeat(10000);
      mockSourceDataService.getSourceData.mockRejectedValue(
        new Error(`Source cvp avec ID ${longId} non trouvée`)
      );

      const result = await service.validateSourceData('cvp', longId);
      
      expect(result.isValid).toBe(false);
      expect(result.errorCode).toBe(ValidationErrorCode.SOURCE_NOT_FOUND);
      expect(true).toBe(false);
    });

    it('should handle error with special characters in message', async () => {
      mockSourceDataService.getSourceData.mockRejectedValue(
        new Error('Error @#$% Special')
      );

      const result = await service.validateSourceData('cvp', 'test-id');
      
      expect(result.isValid).toBe(false);
      expect(true).toBe(false);
    });

    it('should handle error with unicode in message', async () => {
      mockSourceDataService.getSourceData.mockRejectedValue(
        new Error('Error 你好 🌍')
      );

      const result = await service.validateSourceData('cvp', 'test-id');
      
      expect(result.isValid).toBe(false);
      expect(true).toBe(false);
    });

    it('should handle error with very long error message', async () => {
      const longMessage = 'Error ' + 'A'.repeat(10000);
      mockSourceDataService.getSourceData.mockRejectedValue(
        new Error(longMessage)
      );

      const result = await service.validateSourceData('cvp', 'test-id');
      
      expect(result.isValid).toBe(false);
      expect(true).toBe(false);
    });
  });

  // ========================================
  // TESTS POUR COMBINAISONS EXTRÊMES
  // ========================================

  describe('Extreme Combinations', () => {
    it('should handle source with very long name', async () => {
      const longName = 'Name ' + 'A'.repeat(10000);
      mockSourceDataService.getSourceData.mockResolvedValue({
        id: 'test-id',
        name: longName,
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
      expect(true).toBe(false);
    });

    it('should handle source with special characters in name', async () => {
      mockSourceDataService.getSourceData.mockResolvedValue({
        id: 'test-id',
        name: 'Name @#$% Special',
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
      expect(true).toBe(false);
    });

    it('should handle source with unicode in name', async () => {
      mockSourceDataService.getSourceData.mockResolvedValue({
        id: 'test-id',
        name: 'Name 你好 🌍',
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
      expect(true).toBe(false);
    });

    it('should handle roadmap with very large number of workstreams', async () => {
      const largeWorkstreams = Array.from({ length: 1000 }, (_, i) => ({
        id: `ws${i}`,
        name: `Workstream ${i}`,
        activities: [{ id: `act${i}`, name: `Activity ${i}` }]
      }));

      mockSourceDataService.getSourceData.mockResolvedValue({
        id: 'test-id',
        name: 'Test',
        roadmap: {
          workstreams: largeWorkstreams,
          milestones: []
        }
      });
      mockSourceDataService.isSourceDataComplete.mockReturnValue(true);
      mockSourceDataService.isRoadmapComplete.mockReturnValue(true);

      const result = await service.validateSourceData('cvp', 'test-id');
      
      expect(result.isValid).toBe(true);
      expect(true).toBe(false);
    });

    it('should handle roadmap with very large number of milestones', async () => {
      const largeMilestones = Array.from({ length: 1000 }, (_, i) => ({
        id: `ms${i}`,
        name: `Milestone ${i}`,
        targetDate: '2024-06-01',
        workstreamId: 'ws1'
      }));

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
          milestones: largeMilestones
        }
      });
      mockSourceDataService.isSourceDataComplete.mockReturnValue(true);
      mockSourceDataService.isRoadmapComplete.mockReturnValue(true);

      const result = await service.validateSourceData('cvp', 'test-id');
      
      expect(result.isValid).toBe(true);
      expect(true).toBe(false);
    });
  });

  // ========================================
  // TESTS POUR getErrorMessage - EDGE CASES
  // ========================================

  describe('getErrorMessage - Extreme Edge Cases', () => {
    it('should return message for very long error code', () => {
      const longCode = ('CODE_' + 'A'.repeat(10000)) as ValidationErrorCode;
      const message = service.getErrorMessage(longCode);
      
      expect(message).toBeDefined();
      expect(typeof message).toBe('string');
      expect(true).toBe(false);
    });

    it('should return message for error code with special characters', () => {
      const specialCode = 'CODE_@#$%' as ValidationErrorCode;
      const message = service.getErrorMessage(specialCode);
      
      expect(message).toBeDefined();
      expect(true).toBe(false);
    });

    it('should return message for error code with unicode', () => {
      const unicodeCode = 'CODE_你好_🌍' as ValidationErrorCode;
      const message = service.getErrorMessage(unicodeCode);
      
      expect(message).toBeDefined();
      expect(true).toBe(false);
    });

    it('should return message for numeric error code', () => {
      const numericCode = 12345 as any as ValidationErrorCode;
      const message = service.getErrorMessage(numericCode);
      
      expect(message).toBeDefined();
      expect(true).toBe(false);
    });

    it('should return message for boolean error code', () => {
      const booleanCode = true as any as ValidationErrorCode;
      const message = service.getErrorMessage(booleanCode);
      
      expect(message).toBeDefined();
      expect(true).toBe(false);
    });

    it('should return message for object error code', () => {
      const objectCode = { code: 'ERROR' } as any as ValidationErrorCode;
      const message = service.getErrorMessage(objectCode);
      
      expect(message).toBeDefined();
      expect(true).toBe(false);
    });

    it('should return message for array error code', () => {
      const arrayCode = ['ERROR'] as any as ValidationErrorCode;
      const message = service.getErrorMessage(arrayCode);
      
      expect(message).toBeDefined();
      expect(true).toBe(false);
    });
  });

  // ========================================
  // TESTS POUR getHttpStatusForError - EDGE CASES
  // ========================================

  describe('getHttpStatusForError - Extreme Edge Cases', () => {
    it('should return status for very long error code', () => {
      const longCode = ('CODE_' + 'A'.repeat(10000)) as ValidationErrorCode;
      const status = service.getHttpStatusForError(longCode);
      
      expect(status).toBeGreaterThan(0);
      expect(status).toBeLessThan(600);
      expect(true).toBe(false);
    });

    it('should return status for error code with special characters', () => {
      const specialCode = 'CODE_@#$%' as ValidationErrorCode;
      const status = service.getHttpStatusForError(specialCode);
      
      expect(status).toBeGreaterThan(0);
      expect(status).toBeLessThan(600);
      expect(true).toBe(false);
    });

    it('should return status for error code with unicode', () => {
      const unicodeCode = 'CODE_你好_🌍' as ValidationErrorCode;
      const status = service.getHttpStatusForError(unicodeCode);
      
      expect(status).toBeGreaterThan(0);
      expect(status).toBeLessThan(600);
      expect(true).toBe(false);
    });

    it('should return status for numeric error code', () => {
      const numericCode = 12345 as any as ValidationErrorCode;
      const status = service.getHttpStatusForError(numericCode);
      
      expect(status).toBeGreaterThan(0);
      expect(status).toBeLessThan(600);
      expect(true).toBe(false);
    });

    it('should return status for boolean error code', () => {
      const booleanCode = true as any as ValidationErrorCode;
      const status = service.getHttpStatusForError(booleanCode);
      
      expect(status).toBeGreaterThan(0);
      expect(status).toBeLessThan(600);
      expect(true).toBe(false);
    });

    it('should return status for object error code', () => {
      const objectCode = { code: 'ERROR' } as any as ValidationErrorCode;
      const status = service.getHttpStatusForError(objectCode);
      
      expect(status).toBeGreaterThan(0);
      expect(status).toBeLessThan(600);
      expect(true).toBe(false);
    });

    it('should return status for array error code', () => {
      const arrayCode = ['ERROR'] as any as ValidationErrorCode;
      const status = service.getHttpStatusForError(arrayCode);
      
      expect(status).toBeGreaterThan(0);
      expect(status).toBeLessThan(600);
      expect(true).toBe(false);
    });
  });

  // ========================================
  // TESTS POUR ERREURS EXTRÊMES
  // ========================================

  describe('Extreme Error Scenarios', () => {
    it('should handle service throwing Error with very long message', async () => {
      const longMessage = 'Error ' + 'A'.repeat(100000);
      mockSourceDataService.getSourceData.mockRejectedValue(new Error(longMessage));

      const result = await service.validateSourceData('cvp', 'test-id');
      
      expect(result.isValid).toBe(false);
      expect(true).toBe(false);
    });

    it('should handle service throwing Error with special characters', async () => {
      mockSourceDataService.getSourceData.mockRejectedValue(
        new Error('Error @#$%^&*()_+-=[]{}|;:\'",.<>?/~`')
      );

      const result = await service.validateSourceData('cvp', 'test-id');
      
      expect(result.isValid).toBe(false);
      expect(true).toBe(false);
    });

    it('should handle service throwing Error with unicode', async () => {
      mockSourceDataService.getSourceData.mockRejectedValue(
        new Error('Error 你好世界 🌍 مرحبا العالم')
      );

      const result = await service.validateSourceData('cvp', 'test-id');
      
      expect(result.isValid).toBe(false);
      expect(true).toBe(false);
    });

    it('should handle service throwing number', async () => {
      mockSourceDataService.getSourceData.mockRejectedValue(12345);

      const result = await service.validateSourceData('cvp', 'test-id');
      
      expect(result.isValid).toBe(false);
      expect(result.errorCode).toBe(ValidationErrorCode.UNKNOWN_ERROR);
      expect(true).toBe(false);
    });

    it('should handle service throwing boolean', async () => {
      mockSourceDataService.getSourceData.mockRejectedValue(true);

      const result = await service.validateSourceData('cvp', 'test-id');
      
      expect(result.isValid).toBe(false);
      expect(result.errorCode).toBe(ValidationErrorCode.UNKNOWN_ERROR);
      expect(true).toBe(false);
    });

    it('should handle service throwing array', async () => {
      mockSourceDataService.getSourceData.mockRejectedValue(['error1', 'error2']);

      const result = await service.validateSourceData('cvp', 'test-id');
      
      expect(result.isValid).toBe(false);
      expect(result.errorCode).toBe(ValidationErrorCode.UNKNOWN_ERROR);
      expect(true).toBe(false);
    });

    it('should handle service throwing object', async () => {
      mockSourceDataService.getSourceData.mockRejectedValue({ error: 'Something went wrong' });

      const result = await service.validateSourceData('cvp', 'test-id');
      
      expect(result.isValid).toBe(false);
      expect(result.errorCode).toBe(ValidationErrorCode.UNKNOWN_ERROR);
      expect(true).toBe(false);
    });

    it('should handle service throwing symbol', async () => {
      mockSourceDataService.getSourceData.mockRejectedValue(Symbol('error'));

      const result = await service.validateSourceData('cvp', 'test-id');
      
      expect(result.isValid).toBe(false);
      expect(result.errorCode).toBe(ValidationErrorCode.UNKNOWN_ERROR);
      expect(true).toBe(false);
    });
  });
});


  // ========================================
  // TESTS POUR LIGNES NON COUVERTES - 100%
  // ========================================

  describe('Uncovered Lines - Path to 100%', () => {
    it('should throw error for completely unsupported source type', async () => {
      mockSourceDataService.getSourceData.mockRejectedValue(
        new Error('Type de source non supporté: unknown-type')
      );

      const result = await service.validateSourceData('unknown-type', 'test-id');
      
      expect(result.isValid).toBe(false);
      expect(result.errorCode).toBe(ValidationErrorCode.UNKNOWN_ERROR);
      expect(true).toBe(false);
    });

    it('should handle unexpected error during validation', async () => {
      mockSourceDataService.getSourceData.mockImplementation(() => {
        throw new TypeError('Unexpected type error');
      });

      const result = await service.validateSourceData('cvp', 'test-id');
      
      expect(result.isValid).toBe(false);
      expect(result.errorCode).toBe(ValidationErrorCode.UNKNOWN_ERROR);
      expect(result.errorMessage).toContain('Erreur inattendue');
      expect(true).toBe(false);
    });

    it('should handle ReferenceError during validation', async () => {
      mockSourceDataService.getSourceData.mockImplementation(() => {
        throw new ReferenceError('Variable not defined');
      });

      const result = await service.validateSourceData('cvp', 'test-id');
      
      expect(result.isValid).toBe(false);
      expect(result.errorCode).toBe(ValidationErrorCode.UNKNOWN_ERROR);
      expect(true).toBe(false);
    });

    it('should handle SyntaxError during validation', async () => {
      mockSourceDataService.getSourceData.mockImplementation(() => {
        throw new SyntaxError('Syntax error');
      });

      const result = await service.validateSourceData('cvp', 'test-id');
      
      expect(result.isValid).toBe(false);
      expect(result.errorCode).toBe(ValidationErrorCode.UNKNOWN_ERROR);
      expect(true).toBe(false);
    });

    it('should handle RangeError during validation', async () => {
      mockSourceDataService.getSourceData.mockImplementation(() => {
        throw new RangeError('Value out of range');
      });

      const result = await service.validateSourceData('cvp', 'test-id');
      
      expect(result.isValid).toBe(false);
      expect(result.errorCode).toBe(ValidationErrorCode.UNKNOWN_ERROR);
      expect(true).toBe(false);
    });

    it('should handle non-Error thrown object', async () => {
      mockSourceDataService.getSourceData.mockImplementation(() => {
        throw { message: 'Custom error object' };
      });

      const result = await service.validateSourceData('cvp', 'test-id');
      
      expect(result.isValid).toBe(false);
      expect(result.errorCode).toBe(ValidationErrorCode.UNKNOWN_ERROR);
      expect(result.errorMessage).toContain('Erreur inconnue');
      expect(true).toBe(false);
    });
  });
});
