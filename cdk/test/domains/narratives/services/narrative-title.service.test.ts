import { NarrativeTitleService } from '../../../../src/domains/narratives/services/narrative-title.service';
import { SourceType } from '../../../../src/domains/narratives/types/narrative.types';

// Mock the source data service
jest.mock('../../../../src/domains/narratives/services/source-data.service', () => ({
  sourceDataService: {
    getSourceData: jest.fn()
  }
}));

import { sourceDataService } from '../../../../src/domains/narratives/services/source-data.service';
const mockGetSourceData = sourceDataService.getSourceData as jest.MockedFunction<typeof sourceDataService.getSourceData>;

describe('NarrativeTitleService', () => {
    beforeEach(() => {
        jest.clearAllMocks();
        mockGetSourceData.mockReset();
    });

    describe('generateDisplayTitle', () => {
        it('should generate CVP title correctly', async () => {
            // Arrange
            const mockSourceData = {
                id: 'cvp-123',
                name: 'Test CVP Name',
                description: 'Test CVP Description'
            };
            mockGetSourceData.mockResolvedValue(mockSourceData);

            // Act
            const result = await NarrativeTitleService.generateDisplayTitle(SourceType.CVP, 'cvp-123');

            // Assert
            expect(result).toBe('Plan de mise sur marché - Test CVP Name');
            expect(mockGetSourceData).toHaveBeenCalledWith(SourceType.CVP, 'cvp-123');
        });

        it('should generate Business Plan title correctly', async () => {
            // Arrange
            const mockSourceData = {
                id: 'bp-123',
                name: 'Test Business Plan',
                description: 'Test Business Plan Description'
            };
            mockGetSourceData.mockResolvedValue(mockSourceData);

            // Act
            const result = await NarrativeTitleService.generateDisplayTitle(SourceType.BUSINESS_PLAN, 'bp-123');

            // Assert
            expect(result).toBe('Business Plan - Test Business Plan');
            expect(mockGetSourceData).toHaveBeenCalledWith(SourceType.BUSINESS_PLAN, 'bp-123');
        });

        it('should generate Solution Matrix title correctly', async () => {
            // Arrange
            const mockSourceData = {
                id: 'sm-123',
                name: 'Test Solution Matrix',
                description: 'Test Solution Matrix Description'
            };
            mockGetSourceData.mockResolvedValue(mockSourceData);

            // Act
            const result = await NarrativeTitleService.generateDisplayTitle(SourceType.SOLUTION_MATRIX, 'sm-123');

            // Assert
            expect(result).toBe('Matrice de solutions - Test Solution Matrix');
            expect(mockGetSourceData).toHaveBeenCalledWith(SourceType.SOLUTION_MATRIX, 'sm-123');
        });

        it('should throw error for unsupported source type', async () => {
            // Arrange
            const mockSourceData = {
                id: 'test-123',
                name: 'Test',
                description: 'Test Description'
            };
            mockGetSourceData.mockResolvedValue(mockSourceData);

            // Act & Assert
            await expect(
                NarrativeTitleService.generateDisplayTitle('INVALID_TYPE' as SourceType, 'test-123')
            ).rejects.toThrow('Type de source non supporté: INVALID_TYPE');
        });

        it('should propagate error when source data service fails', async () => {
            // Arrange
            const mockError = new Error('Source data not found');
            mockGetSourceData.mockRejectedValue(mockError);

            // Act & Assert
            await expect(
                NarrativeTitleService.generateDisplayTitle(SourceType.CVP, 'invalid-id')
            ).rejects.toThrow('Source data not found');
        });

        it('should handle empty source name gracefully', async () => {
            // Arrange
            const mockSourceData = { id: 'test-id', name: '', description: 'test' };
            mockGetSourceData.mockResolvedValue(mockSourceData);

            // Act
            const result = await NarrativeTitleService.generateDisplayTitle(SourceType.CVP, 'cvp-123');

            // Assert
            expect(result).toBe('Plan de mise sur marché - ');
        });

        it('should handle null source name gracefully', async () => {
            // Arrange
            const mockSourceData = { id: 'test-id', name: null as any, description: 'test' };
            mockGetSourceData.mockResolvedValue(mockSourceData);

            // Act
            const result = await NarrativeTitleService.generateDisplayTitle(SourceType.BUSINESS_PLAN, 'bp-456');

            // Assert
            expect(result).toBe('Business Plan - null');
        });

        it('should handle undefined source name gracefully', async () => {
            // Arrange
            const mockSourceData = { id: 'test-id', name: undefined as any, description: 'test' };
            mockGetSourceData.mockResolvedValue(mockSourceData);

            // Act
            const result = await NarrativeTitleService.generateDisplayTitle(SourceType.SOLUTION_MATRIX, 'sm-789');

            // Assert
            expect(result).toBe('Matrice de solutions - undefined');
        });

        it('should log warning when source data service fails', async () => {
            // Arrange
            const mockError = new Error('Service unavailable');
            mockGetSourceData.mockRejectedValue(mockError);
            const consoleSpy = jest.spyOn(console, 'warn').mockImplementation();

            // Act & Assert
            await expect(
                NarrativeTitleService.generateDisplayTitle(SourceType.CVP, 'invalid-id')
            ).rejects.toThrow('Service unavailable');

            expect(consoleSpy).toHaveBeenCalledWith(
                '⚠️ Impossible de générer le titre depuis la source:',
                mockError
            );

            consoleSpy.mockRestore();
        });
    });

    describe('generateDisplayTitleFromNarrative', () => {
        it('should generate title from CVP narrative', async () => {
            // Arrange
            const narrative = { cvpId: 'cvp-123' };
            const mockSourceData = {
                id: 'cvp-123',
                name: 'Test CVP',
                description: 'Test CVP Description'
            };
            mockGetSourceData.mockResolvedValue(mockSourceData);

            // Act
            const result = await NarrativeTitleService.generateDisplayTitleFromNarrative(narrative);

            // Assert
            expect(result).toBe('Plan de mise sur marché - Test CVP');
            expect(mockGetSourceData).toHaveBeenCalledWith(SourceType.CVP, 'cvp-123');
        });

        it('should generate title from Business Plan narrative', async () => {
            // Arrange
            const narrative = { businessPlanId: 'bp-123' };
            const mockSourceData = {
                id: 'bp-123',
                name: 'Test Business Plan',
                description: 'Test Business Plan Description'
            };
            mockGetSourceData.mockResolvedValue(mockSourceData);

            // Act
            const result = await NarrativeTitleService.generateDisplayTitleFromNarrative(narrative);

            // Assert
            expect(result).toBe('Business Plan - Test Business Plan');
            expect(mockGetSourceData).toHaveBeenCalledWith(SourceType.BUSINESS_PLAN, 'bp-123');
        });

        it('should generate title from Solution Matrix narrative', async () => {
            // Arrange
            const narrative = { solutionMatrixId: 'sm-123' };
            const mockSourceData = {
                id: 'sm-123',
                name: 'Test Solution Matrix',
                description: 'Test Solution Matrix Description'
            };
            mockGetSourceData.mockResolvedValue(mockSourceData);

            // Act
            const result = await NarrativeTitleService.generateDisplayTitleFromNarrative(narrative);

            // Assert
            expect(result).toBe('Matrice de solutions - Test Solution Matrix');
            expect(mockGetSourceData).toHaveBeenCalledWith(SourceType.SOLUTION_MATRIX, 'sm-123');
        });

        it('should throw error for narrative without identifiable source', async () => {
            // Arrange
            const narrative = { id: 'narrative-123' }; // No source IDs

            // Act & Assert
            await expect(
                NarrativeTitleService.generateDisplayTitleFromNarrative(narrative)
            ).rejects.toThrow('Narrative sans source identifiable');
        });

        it('should propagate error when title generation fails', async () => {
            // Arrange
            const narrative = { cvpId: 'cvp-123' };
            const mockError = new Error('Title generation failed');
            mockGetSourceData.mockRejectedValue(mockError);

            // Act & Assert
            await expect(
                NarrativeTitleService.generateDisplayTitleFromNarrative(narrative)
            ).rejects.toThrow('Title generation failed');
        });

        it('should log warning when narrative title generation fails', async () => {
            // Arrange
            const narrative = { cvpId: 'invalid-cvp' };
            const mockError = new Error('CVP not found');
            mockGetSourceData.mockRejectedValue(mockError);
            const consoleSpy = jest.spyOn(console, 'warn').mockImplementation();

            // Act & Assert
            await expect(
                NarrativeTitleService.generateDisplayTitleFromNarrative(narrative)
            ).rejects.toThrow('CVP not found');

            expect(consoleSpy).toHaveBeenCalledWith(
                '⚠️ Impossible de générer le titre du narrative:',
                mockError
            );

            consoleSpy.mockRestore();
        });

        it('should handle empty narrative object in generateDisplayTitleFromNarrative', async () => {
            // Arrange
            const narrative = {};
            const consoleSpy = jest.spyOn(console, 'warn').mockImplementation();

            // Act & Assert
            await expect(
                NarrativeTitleService.generateDisplayTitleFromNarrative(narrative)
            ).rejects.toThrow('Narrative sans source identifiable');

            expect(consoleSpy).toHaveBeenCalledWith(
                '⚠️ Impossible de générer le titre du narrative:',
                expect.any(Error)
            );

            consoleSpy.mockRestore();
        });

        it('should handle null narrative in generateDisplayTitleFromNarrative', async () => {
            // Arrange
            const narrative = null;
            const consoleSpy = jest.spyOn(console, 'warn').mockImplementation();

            // Act & Assert
            await expect(
                NarrativeTitleService.generateDisplayTitleFromNarrative(narrative)
            ).rejects.toThrow('Narrative sans source identifiable');

            consoleSpy.mockRestore();
        });
    });

    describe('getSourceTypeFromNarrative', () => {
        it('should return cvp for narrative with cvpId', () => {
            // Arrange
            const narrative = { cvpId: 'cvp-123' };

            // Act
            const result = NarrativeTitleService.getSourceTypeFromNarrative(narrative);

            // Assert
            expect(result).toBe('cvp');
        });

        it('should return business-plan for narrative with businessPlanId', () => {
            // Arrange
            const narrative = { businessPlanId: 'bp-123' };

            // Act
            const result = NarrativeTitleService.getSourceTypeFromNarrative(narrative);

            // Assert
            expect(result).toBe('business-plan');
        });

        it('should return solution-matrix for narrative with solutionMatrixId', () => {
            // Arrange
            const narrative = { solutionMatrixId: 'sm-123' };

            // Act
            const result = NarrativeTitleService.getSourceTypeFromNarrative(narrative);

            // Assert
            expect(result).toBe('solution-matrix');
        });

        it('should return unknown for narrative without source IDs', () => {
            // Arrange
            const narrative = { id: 'narrative-123' };

            // Act
            const result = NarrativeTitleService.getSourceTypeFromNarrative(narrative);

            // Assert
            expect(result).toBe('unknown');
        });

        it('should prioritize cvpId when multiple IDs are present', () => {
            // Arrange
            const narrative = {
                cvpId: 'cvp-123',
                businessPlanId: 'bp-123',
                solutionMatrixId: 'sm-123'
            };

            // Act
            const result = NarrativeTitleService.getSourceTypeFromNarrative(narrative);

            // Assert
            expect(result).toBe('cvp');
        });

        it('should prioritize businessPlanId when cvpId is not present', () => {
            // Arrange
            const narrative = {
                businessPlanId: 'bp-123',
                solutionMatrixId: 'sm-123'
            };

            // Act
            const result = NarrativeTitleService.getSourceTypeFromNarrative(narrative);

            // Assert
            expect(result).toBe('business-plan');
        });

        it('should handle empty narrative object', () => {
            // Arrange
            const narrative = {};

            // Act
            const result = NarrativeTitleService.getSourceTypeFromNarrative(narrative);

            // Assert
            expect(result).toBe('unknown');
        });

        it('should handle null narrative', () => {
            // Arrange
            const narrative = null;

            // Act
            const result = NarrativeTitleService.getSourceTypeFromNarrative(narrative);

            // Assert
            expect(result).toBe('unknown');
        });

        it('should handle undefined narrative', () => {
            // Arrange
            const narrative = undefined;

            // Act
            const result = NarrativeTitleService.getSourceTypeFromNarrative(narrative);

            // Assert
            expect(result).toBe('unknown');
        });
    });

    describe('instance export compatibility', () => {
        it('should export narrativeTitleService instance', () => {
            // Import the instance
            const { narrativeTitleService } = require('../../../../src/domains/narratives/services/narrative-title.service');

            // Verify it's an instance of the class
            expect(narrativeTitleService).toBeInstanceOf(NarrativeTitleService);
        });
    });
});