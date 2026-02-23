import { NarrativeTitleService } from '../../../../src/domains/narratives/services/narrative-title.service';
import { sourceDataService } from '../../../../src/domains/narratives/services/source-data.service';
import { SourceType } from '../../../../src/domains/narratives/types/narrative.types';

// Mock du service de données source
import { beforeEach, describe, expect, it, test, vi } from 'vitest';

vi.mock('../../../../src/domains/narratives/services/source-data.service', () => ({
  sourceDataService: {
    getSourceData: vi.fn()
  }
}));

describe('NarrativeTitleService', () => {
  const mockSourceDataService = sourceDataService as jest.Mocked<typeof sourceDataService>;

  beforeEach(() => {
    vi.clearAllMocks();
  });

  describe('generateDisplayTitle', () => {
    it('should generate title for CVP source', async () => {
      // Arrange
      const mockSourceData = {
        id: 'cvp-123',
        name: 'Mon CVP Test',
        description: 'Description test',
        data: {}
      };
      mockSourceDataService.getSourceData.mockResolvedValue(mockSourceData);

      // Act
      const result = await NarrativeTitleService.generateDisplayTitle(SourceType.CVP, 'cvp-123');

      // Assert
      expect(result).toBe('Plan de mise sur marché - Mon CVP Test');
      expect(mockSourceDataService.getSourceData).toHaveBeenCalledWith(SourceType.CVP, 'cvp-123');
    });

    it('should generate title for Business Plan source', async () => {
      // Arrange
      const mockSourceData = {
        id: 'bp-123',
        name: 'Mon Business Plan',
        description: 'Description test',
        data: {}
      };
      mockSourceDataService.getSourceData.mockResolvedValue(mockSourceData);

      // Act
      const result = await NarrativeTitleService.generateDisplayTitle(SourceType.BUSINESS_PLAN, 'bp-123');

      // Assert
      expect(result).toBe('Business Plan - Mon Business Plan');
      expect(mockSourceDataService.getSourceData).toHaveBeenCalledWith(SourceType.BUSINESS_PLAN, 'bp-123');
    });

    it('should generate title for Solution Matrix source', async () => {
      // Arrange
      const mockSourceData = {
        id: 'matrix-123',
        name: 'Ma Matrice',
        description: 'Description test',
        data: {}
      };
      mockSourceDataService.getSourceData.mockResolvedValue(mockSourceData);

      // Act
      const result = await NarrativeTitleService.generateDisplayTitle(SourceType.SOLUTION_MATRIX, 'matrix-123');

      // Assert
      expect(result).toBe('Matrice de solutions - Ma Matrice');
      expect(mockSourceDataService.getSourceData).toHaveBeenCalledWith(SourceType.SOLUTION_MATRIX, 'matrix-123');
    });

    it('should throw error for unsupported source type', async () => {
      // Arrange
      const mockSourceData = {
        id: 'test-123',
        name: 'Test',
        description: 'Description test',
        data: {}
      };
      mockSourceDataService.getSourceData.mockResolvedValue(mockSourceData);

      // Act & Assert
      await expect(
        NarrativeTitleService.generateDisplayTitle('INVALID_TYPE' as SourceType, 'test-123')
      ).rejects.toThrow('Type de source non supporté');
    });

    it('should propagate error when source data service fails', async () => {
      // Arrange
      mockSourceDataService.getSourceData.mockRejectedValue(new Error('Source not found'));

      // Act & Assert
      await expect(
        NarrativeTitleService.generateDisplayTitle(SourceType.CVP, 'cvp-999')
      ).rejects.toThrow('Source not found');
    });
  });

  describe('generateDisplayTitleFromNarrative', () => {
    it('should generate title from narrative with cvpId', async () => {
      // Arrange
      const mockNarrative = {
        id: 'narrative-1',
        cvpId: 'cvp-123',
        content: 'Test content'
      };
      const mockSourceData = {
        id: 'cvp-123',
        name: 'Mon CVP',
        description: 'Description',
        data: {}
      };
      mockSourceDataService.getSourceData.mockResolvedValue(mockSourceData);

      // Act
      const result = await NarrativeTitleService.generateDisplayTitleFromNarrative(mockNarrative);

      // Assert
      expect(result).toBe('Plan de mise sur marché - Mon CVP');
      expect(mockSourceDataService.getSourceData).toHaveBeenCalledWith(SourceType.CVP, 'cvp-123');
    });

    it('should generate title from narrative with businessPlanId', async () => {
      // Arrange
      const mockNarrative = {
        id: 'narrative-1',
        businessPlanId: 'bp-123',
        content: 'Test content'
      };
      const mockSourceData = {
        id: 'bp-123',
        name: 'Mon BP',
        description: 'Description',
        data: {}
      };
      mockSourceDataService.getSourceData.mockResolvedValue(mockSourceData);

      // Act
      const result = await NarrativeTitleService.generateDisplayTitleFromNarrative(mockNarrative);

      // Assert
      expect(result).toBe('Business Plan - Mon BP');
      expect(mockSourceDataService.getSourceData).toHaveBeenCalledWith(SourceType.BUSINESS_PLAN, 'bp-123');
    });

    it('should generate title from narrative with solutionMatrixId', async () => {
      // Arrange
      const mockNarrative = {
        id: 'narrative-1',
        solutionMatrixId: 'matrix-123',
        content: 'Test content'
      };
      const mockSourceData = {
        id: 'matrix-123',
        name: 'Ma Matrice',
        description: 'Description',
        data: {}
      };
      mockSourceDataService.getSourceData.mockResolvedValue(mockSourceData);

      // Act
      const result = await NarrativeTitleService.generateDisplayTitleFromNarrative(mockNarrative);

      // Assert
      expect(result).toBe('Matrice de solutions - Ma Matrice');
      expect(mockSourceDataService.getSourceData).toHaveBeenCalledWith(SourceType.SOLUTION_MATRIX, 'matrix-123');
    });

    it('should throw error when narrative is null', async () => {
      // Act & Assert
      await expect(
        NarrativeTitleService.generateDisplayTitleFromNarrative(null)
      ).rejects.toThrow('Narrative sans source identifiable');
    });

    it('should throw error when narrative has no source ID', async () => {
      // Arrange
      const mockNarrative = {
        id: 'narrative-1',
        content: 'Test content'
      };

      // Act & Assert
      await expect(
        NarrativeTitleService.generateDisplayTitleFromNarrative(mockNarrative)
      ).rejects.toThrow('Narrative sans source identifiable');
    });

    it('should propagate error when source data service fails', async () => {
      // Arrange
      const mockNarrative = {
        id: 'narrative-1',
        cvpId: 'cvp-999',
        content: 'Test content'
      };
      mockSourceDataService.getSourceData.mockRejectedValue(new Error('Source not found'));

      // Act & Assert
      await expect(
        NarrativeTitleService.generateDisplayTitleFromNarrative(mockNarrative)
      ).rejects.toThrow('Source not found');
    });
  });

  describe('getSourceTypeFromNarrative', () => {
    it('should return "cvp" for narrative with cvpId', () => {
      // Arrange
      const mockNarrative = {
        id: 'narrative-1',
        cvpId: 'cvp-123',
        content: 'Test'
      };

      // Act
      const result = NarrativeTitleService.getSourceTypeFromNarrative(mockNarrative);

      // Assert
      expect(result).toBe('cvp');
    });

    it('should return "business-plan" for narrative with businessPlanId', () => {
      // Arrange
      const mockNarrative = {
        id: 'narrative-1',
        businessPlanId: 'bp-123',
        content: 'Test'
      };

      // Act
      const result = NarrativeTitleService.getSourceTypeFromNarrative(mockNarrative);

      // Assert
      expect(result).toBe('business-plan');
    });

    it('should return "solution-matrix" for narrative with solutionMatrixId', () => {
      // Arrange
      const mockNarrative = {
        id: 'narrative-1',
        solutionMatrixId: 'matrix-123',
        content: 'Test'
      };

      // Act
      const result = NarrativeTitleService.getSourceTypeFromNarrative(mockNarrative);

      // Assert
      expect(result).toBe('solution-matrix');
    });

    it('should return "unknown" for narrative without source ID', () => {
      // Arrange
      const mockNarrative = {
        id: 'narrative-1',
        content: 'Test'
      };

      // Act
      const result = NarrativeTitleService.getSourceTypeFromNarrative(mockNarrative);

      // Assert
      expect(result).toBe('unknown');
    });

    it('should return "unknown" for null narrative', () => {
      // Act
      const result = NarrativeTitleService.getSourceTypeFromNarrative(null);

      // Assert
      expect(result).toBe('unknown');
    });

    it('should prioritize cvpId when multiple IDs are present', () => {
      // Arrange
      const mockNarrative = {
        id: 'narrative-1',
        cvpId: 'cvp-123',
        businessPlanId: 'bp-123',
        solutionMatrixId: 'matrix-123',
        content: 'Test'
      };

      // Act
      const result = NarrativeTitleService.getSourceTypeFromNarrative(mockNarrative);

      // Assert
      expect(result).toBe('cvp');
    });
  });
});
