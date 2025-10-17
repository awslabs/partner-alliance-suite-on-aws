import { describe, it, expect, beforeEach, vi } from 'vitest';
import { validationService, ValidationErrorCode } from '../../../../src/domains/narratives/services/validation.service';
import { sourceDataService } from '../../../../src/domains/narratives/services/source-data.service';
import { SourceType } from '../../../../src/domains/narratives/types/narrative.types';

// Mock du service de données source
vi.mock('../../../../src/domains/narratives/services/source-data.service', () => ({
  sourceDataService: {
    getSourceData: vi.fn(),
    isSourceDataComplete: vi.fn(),
    isRoadmapComplete: vi.fn(),
    isSwotAnalysisComplete: vi.fn()
  }
}));

describe('ValidationService - Coverage 100%', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  describe('Default case in switch statement', () => {
    it('should throw error for truly unsupported source type in switch default', async () => {
      // Forcer le passage par le default du switch en mockant isValidSourceType
      const originalIsValidSourceType = (validationService as any).isValidSourceType;
      (validationService as any).isValidSourceType = vi.fn().mockReturnValue(true);

      // Mock getSourceData pour simuler un type invalide qui passe la validation initiale
      vi.mocked(sourceDataService.getSourceData).mockRejectedValue(
        new Error('Type de source non supporté: invalid-type')
      );

      const result = await validationService.validateSourceData('invalid-type', 'test-id');
      
      expect(result.isValid).toBe(false);
      expect(result.errorCode).toBe(ValidationErrorCode.UNKNOWN_ERROR);
      
      // Restaurer la méthode originale
      (validationService as any).isValidSourceType = originalIsValidSourceType;
    });
  });

  describe('Outer catch block for unexpected errors', () => {
    it('should catch unexpected errors in outer try-catch', async () => {
      // Forcer une erreur dans isValidSourceType pour déclencher le catch externe
      const originalIsValidSourceType = (validationService as any).isValidSourceType;
      (validationService as any).isValidSourceType = vi.fn().mockImplementation(() => {
        throw new Error('Unexpected validation error');
      });

      const result = await validationService.validateSourceData('cvp', 'test-id');
      
      expect(result.isValid).toBe(false);
      expect(result.errorCode).toBe(ValidationErrorCode.UNKNOWN_ERROR);
      expect(result.errorMessage).toContain('Erreur inattendue');
      
      // Restaurer la méthode originale
      (validationService as any).isValidSourceType = originalIsValidSourceType;
    });

    it('should handle non-Error objects in outer catch', async () => {
      const originalIsValidSourceType = (validationService as any).isValidSourceType;
      (validationService as any).isValidSourceType = vi.fn().mockImplementation(() => {
        throw 'String error';
      });

      const result = await validationService.validateSourceData('cvp', 'test-id');
      
      expect(result.isValid).toBe(false);
      expect(result.errorCode).toBe(ValidationErrorCode.UNKNOWN_ERROR);
      expect(result.errorMessage).toContain('Erreur inconnue');
      
      // Restaurer la méthode originale
      (validationService as any).isValidSourceType = originalIsValidSourceType;
    });
  });

  describe('Inner catch - non-Error object handling', () => {
    it('should handle non-Error object in inner catch', async () => {
      vi.mocked(sourceDataService.getSourceData).mockRejectedValue('String error');

      const result = await validationService.validateSourceData('cvp', 'test-id');
      
      expect(result.isValid).toBe(false);
      expect(result.errorCode).toBe(ValidationErrorCode.UNKNOWN_ERROR);
      expect(result.errorMessage).toContain('Erreur inconnue');
    });

    it('should handle null error in inner catch', async () => {
      vi.mocked(sourceDataService.getSourceData).mockRejectedValue(null);

      const result = await validationService.validateSourceData('cvp', 'test-id');
      
      expect(result.isValid).toBe(false);
      expect(result.errorCode).toBe(ValidationErrorCode.UNKNOWN_ERROR);
      expect(result.errorMessage).toContain('Erreur inconnue');
    });

    it('should handle undefined error in inner catch', async () => {
      vi.mocked(sourceDataService.getSourceData).mockRejectedValue(undefined);

      const result = await validationService.validateSourceData('cvp', 'test-id');
      
      expect(result.isValid).toBe(false);
      expect(result.errorCode).toBe(ValidationErrorCode.UNKNOWN_ERROR);
      expect(result.errorMessage).toContain('Erreur inconnue');
    });
  });

  describe('Successful validation paths', () => {
    it('should validate CVP successfully', async () => {
      vi.mocked(sourceDataService.getSourceData).mockResolvedValue({
        id: 'cvp-1',
        name: 'Test CVP',
        data: { title: 'Test', problem: 'Problem', solution: 'Solution' },
        roadmap: { workstreams: [], milestones: [] }
      } as any);
      vi.mocked(sourceDataService.isSourceDataComplete).mockReturnValue(true);
      vi.mocked(sourceDataService.isRoadmapComplete).mockReturnValue(true);

      const result = await validationService.validateSourceData('cvp', 'cvp-1');
      
      expect(result.isValid).toBe(true);
      expect(result.errorCode).toBeUndefined();
    });

    it('should validate business-plan successfully', async () => {
      vi.mocked(sourceDataService.getSourceData).mockResolvedValue({
        id: 'bp-1',
        name: 'Test BP',
        data: { title: 'Test', date: '2024-01-01' },
        swotAnalysis: { strengths: [], weaknesses: [], opportunities: [], threats: [] },
        roadmap: { workstreams: [], milestones: [] }
      } as any);
      vi.mocked(sourceDataService.isSourceDataComplete).mockReturnValue(true);
      vi.mocked(sourceDataService.isSwotAnalysisComplete).mockReturnValue(true);

      const result = await validationService.validateSourceData('business-plan', 'bp-1');
      
      expect(result.isValid).toBe(true);
    });

    it('should validate solution-matrix successfully', async () => {
      vi.mocked(sourceDataService.getSourceData).mockResolvedValue({
        id: 'matrix-1',
        name: 'Test Matrix',
        data: { name: 'Matrix', cells: {} },
        roadmap: { workstreams: [], milestones: [] }
      } as any);
      vi.mocked(sourceDataService.isSourceDataComplete).mockReturnValue(true);
      vi.mocked(sourceDataService.isRoadmapComplete).mockReturnValue(true);

      const result = await validationService.validateSourceData('solution-matrix', 'matrix-1');
      
      expect(result.isValid).toBe(true);
    });
  });
});
