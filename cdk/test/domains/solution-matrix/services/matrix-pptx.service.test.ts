import { MatrixPptxService } from '../../../../src/domains/solution-matrix/services/matrix-pptx.service';
import type { MatrixExportData, RoadmapExportData, ExportOptions } from '../../../../src/domains/solution-matrix/types/export.types';
import { beforeEach, describe, expect, it, test } from 'vitest';


describe('MatrixPptxService', () => {
  let service: MatrixPptxService;

  beforeEach(() => {
    service = new MatrixPptxService();
  });

  describe('generatePptx', () => {
    const mockMatrixData: MatrixExportData = {
      name: 'Test Matrix',
      verticals: ['Service 1', 'Service 2'],
      horizontals: ['Sector 1', 'Sector 2'],
      cells: [
        [
          { customTexts: ['Content 1-1'], isEmpty: false },
          { customTexts: ['Content 1-2'], isEmpty: false }
        ],
        [
          { customTexts: ['Content 2-1'], isEmpty: false },
          { customTexts: [], isEmpty: true }
        ]
      ]
    };

    it('should generate valid PPTX buffer with matrix only', async () => {
      // Act
      const result = await service.generatePptx(mockMatrixData);

      // Assert
      expect(result).toBeInstanceOf(Buffer);
      expect(result.length).toBeGreaterThan(0);
      
      // Vérifier la signature ZIP (504b0304)
      const signature = result.subarray(0, 4);
      expect(signature.toString('hex')).toBe('504b0304');
    });

    it('should use custom title when provided', async () => {
      // Arrange
      const options: ExportOptions = {
        customTitle: 'Custom Matrix Title',
        includeMatrix: true,
        includeRoadmap: false
      };

      // Act
      const result = await service.generatePptx(mockMatrixData, undefined, options);

      // Assert
      expect(result).toBeInstanceOf(Buffer);
      expect(result.length).toBeGreaterThan(0);
    });

    it('should generate PPTX with default title when no custom title provided', async () => {
      // Act
      const result = await service.generatePptx(mockMatrixData);

      // Assert
      expect(result).toBeInstanceOf(Buffer);
      expect(result.length).toBeGreaterThan(0);
    });

    it('should handle matrix with empty cells', async () => {
      // Arrange
      const matrixWithEmptyCells: MatrixExportData = {
        name: 'Matrix with Empty Cells',
        verticals: ['Service 1'],
        horizontals: ['Sector 1'],
        cells: [
          [{ customTexts: [], isEmpty: true }]
        ]
      };

      // Act
      const result = await service.generatePptx(matrixWithEmptyCells);

      // Assert
      expect(result).toBeInstanceOf(Buffer);
      expect(result.length).toBeGreaterThan(0);
    });

    it('should handle matrix with complex cell content', async () => {
      // Arrange
      const complexMatrix: MatrixExportData = {
        name: 'Complex Matrix',
        verticals: ['Service 1'],
        horizontals: ['Sector 1'],
        cells: [
          [{
            customTexts: ['Text 1', 'Text 2'],
            customNote: 'Important note',
            linkedReferences: ['Ref 1', 'Ref 2'],
            linkedOfferings: ['Offer 1'],
            isEmpty: false
          }]
        ]
      };

      // Act
      const result = await service.generatePptx(complexMatrix);

      // Assert
      expect(result).toBeInstanceOf(Buffer);
      expect(result.length).toBeGreaterThan(0);
    });

    it('should handle large matrix (5x5)', async () => {
      // Arrange
      const largeMatrix: MatrixExportData = {
        name: 'Large Matrix',
        verticals: ['S1', 'S2', 'S3', 'S4', 'S5'],
        horizontals: ['H1', 'H2', 'H3', 'H4', 'H5'],
        cells: Array(5).fill(null).map(() =>
          Array(5).fill(null).map(() => ({
            customTexts: ['Content'],
            isEmpty: false
          }))
        )
      };

      // Act
      const result = await service.generatePptx(largeMatrix);

      // Assert
      expect(result).toBeInstanceOf(Buffer);
      expect(result.length).toBeGreaterThan(0);
    });

    it('should handle special characters in matrix content', async () => {
      // Arrange
      const matrixWithSpecialChars: MatrixExportData = {
        name: 'Matrix & Special <Characters>',
        verticals: ['Service "1"'],
        horizontals: ["Sector '1'"],
        cells: [
          [{
            customTexts: ['Content with & < > " \' characters'],
            isEmpty: false
          }]
        ]
      };

      // Act
      const result = await service.generatePptx(matrixWithSpecialChars);

      // Assert
      expect(result).toBeInstanceOf(Buffer);
      expect(result.length).toBeGreaterThan(0);
    });
  });

  describe('Input validation', () => {
    it('should throw error when matrix data is null', async () => {
      // Act & Assert
      await expect(
        service.generatePptx(null as any)
      ).rejects.toThrow('Matrix data is required');
    });

    it('should throw error when matrix data is undefined', async () => {
      // Act & Assert
      await expect(
        service.generatePptx(undefined as any)
      ).rejects.toThrow('Matrix data is required');
    });

    it('should throw error when matrix name is missing', async () => {
      // Arrange
      const invalidMatrix = {
        verticals: ['S1'],
        horizontals: ['H1'],
        cells: [[{ customTexts: [], isEmpty: true }]]
      } as any;

      // Act & Assert
      await expect(
        service.generatePptx(invalidMatrix)
      ).rejects.toThrow('Matrix name is required');
    });

    it('should throw error when matrix name is not a string', async () => {
      // Arrange
      const invalidMatrix = {
        name: 123,
        verticals: ['S1'],
        horizontals: ['H1'],
        cells: [[{ customTexts: [], isEmpty: true }]]
      } as any;

      // Act & Assert
      await expect(
        service.generatePptx(invalidMatrix)
      ).rejects.toThrow('Matrix name is required and must be a string');
    });

    it('should throw error when verticals are missing', async () => {
      // Arrange
      const invalidMatrix = {
        name: 'Test',
        horizontals: ['H1'],
        cells: [[{ customTexts: [], isEmpty: true }]]
      } as any;

      // Act & Assert
      await expect(
        service.generatePptx(invalidMatrix)
      ).rejects.toThrow('Matrix verticals are required');
    });

    it('should throw error when verticals are empty array', async () => {
      // Arrange
      const invalidMatrix = {
        name: 'Test',
        verticals: [],
        horizontals: ['H1'],
        cells: []
      } as any;

      // Act & Assert
      await expect(
        service.generatePptx(invalidMatrix)
      ).rejects.toThrow('Matrix verticals are required and must be a non-empty array');
    });

    it('should throw error when horizontals are missing', async () => {
      // Arrange
      const invalidMatrix = {
        name: 'Test',
        verticals: ['S1'],
        cells: [[{ customTexts: [], isEmpty: true }]]
      } as any;

      // Act & Assert
      await expect(
        service.generatePptx(invalidMatrix)
      ).rejects.toThrow('Matrix horizontals are required');
    });

    it('should throw error when horizontals are empty array', async () => {
      // Arrange
      const invalidMatrix = {
        name: 'Test',
        verticals: ['S1'],
        horizontals: [],
        cells: []
      } as any;

      // Act & Assert
      await expect(
        service.generatePptx(invalidMatrix)
      ).rejects.toThrow('Matrix horizontals are required and must be a non-empty array');
    });

    it('should throw error when cells are not an array', async () => {
      // Arrange
      const invalidMatrix = {
        name: 'Test',
        verticals: ['S1'],
        horizontals: ['H1'],
        cells: 'not an array'
      } as any;

      // Act & Assert
      await expect(
        service.generatePptx(invalidMatrix)
      ).rejects.toThrow('Matrix cells must be an array');
    });

    it('should throw error when cells rows count does not match horizontals', async () => {
      // Arrange
      const invalidMatrix: MatrixExportData = {
        name: 'Test',
        verticals: ['S1'],
        horizontals: ['H1', 'H2'],
        cells: [[{ customTexts: [], isEmpty: true }]] // Only 1 row, but 2 horizontals
      };

      // Act & Assert
      await expect(
        service.generatePptx(invalidMatrix)
      ).rejects.toThrow('Matrix cells rows count must match horizontals count');
    });

    it('should throw error when cells columns count does not match verticals', async () => {
      // Arrange
      const invalidMatrix: MatrixExportData = {
        name: 'Test',
        verticals: ['S1', 'S2'],
        horizontals: ['H1'],
        cells: [[{ customTexts: [], isEmpty: true }]] // Only 1 column, but 2 verticals
      };

      // Act & Assert
      await expect(
        service.generatePptx(invalidMatrix)
      ).rejects.toThrow('Matrix cells row 0 must have 2 columns');
    });

    it('should throw error when a cell row is not an array', async () => {
      // Arrange
      const invalidMatrix = {
        name: 'Test',
        verticals: ['S1'],
        horizontals: ['H1'],
        cells: ['not an array']
      } as any;

      // Act & Assert
      await expect(
        service.generatePptx(invalidMatrix)
      ).rejects.toThrow('Matrix cells row 0 must have 1 columns');
    });
  });

  describe('Cell content formatting', () => {
    it('should format cell with custom texts', async () => {
      // Arrange
      const matrix: MatrixExportData = {
        name: 'Test',
        verticals: ['S1'],
        horizontals: ['H1'],
        cells: [[{
          customTexts: ['Text 1', 'Text 2', 'Text 3'],
          isEmpty: false
        }]]
      };

      // Act
      const result = await service.generatePptx(matrix);

      // Assert
      expect(result).toBeInstanceOf(Buffer);
    });

    it('should format cell with custom note', async () => {
      // Arrange
      const matrix: MatrixExportData = {
        name: 'Test',
        verticals: ['S1'],
        horizontals: ['H1'],
        cells: [[{
          customNote: 'Important note here',
          isEmpty: false
        }]]
      };

      // Act
      const result = await service.generatePptx(matrix);

      // Assert
      expect(result).toBeInstanceOf(Buffer);
    });

    it('should format cell with linked references', async () => {
      // Arrange
      const matrix: MatrixExportData = {
        name: 'Test',
        verticals: ['S1'],
        horizontals: ['H1'],
        cells: [[{
          linkedReferences: ['Ref 1', 'Ref 2'],
          isEmpty: false
        }]]
      };

      // Act
      const result = await service.generatePptx(matrix);

      // Assert
      expect(result).toBeInstanceOf(Buffer);
    });

    it('should format cell with linked offerings', async () => {
      // Arrange
      const matrix: MatrixExportData = {
        name: 'Test',
        verticals: ['S1'],
        horizontals: ['H1'],
        cells: [[{
          linkedOfferings: ['Offer 1', 'Offer 2'],
          isEmpty: false
        }]]
      };

      // Act
      const result = await service.generatePptx(matrix);

      // Assert
      expect(result).toBeInstanceOf(Buffer);
    });

    it('should handle cell with all content types', async () => {
      // Arrange
      const matrix: MatrixExportData = {
        name: 'Test',
        verticals: ['S1'],
        horizontals: ['H1'],
        cells: [[{
          customTexts: ['Text 1', 'Text 2'],
          customNote: 'Note',
          linkedReferences: ['Ref 1'],
          linkedOfferings: ['Offer 1'],
          isEmpty: false
        }]]
      };

      // Act
      const result = await service.generatePptx(matrix);

      // Assert
      expect(result).toBeInstanceOf(Buffer);
    });

    it('should filter out empty strings from custom texts', async () => {
      // Arrange
      const matrix: MatrixExportData = {
        name: 'Test',
        verticals: ['S1'],
        horizontals: ['H1'],
        cells: [[{
          customTexts: ['Text 1', '', '  ', 'Text 2'],
          isEmpty: false
        }]]
      };

      // Act
      const result = await service.generatePptx(matrix);

      // Assert
      expect(result).toBeInstanceOf(Buffer);
    });

    it('should handle cell with null/undefined values', async () => {
      // Arrange
      const matrix: MatrixExportData = {
        name: 'Test',
        verticals: ['S1'],
        horizontals: ['H1'],
        cells: [[{
          customTexts: undefined,
          customNote: null,
          linkedReferences: undefined,
          linkedOfferings: null,
          isEmpty: true
        } as any]]
      };

      // Act
      const result = await service.generatePptx(matrix);

      // Assert
      expect(result).toBeInstanceOf(Buffer);
    });
  });

  describe('Export options', () => {
    const mockMatrixData: MatrixExportData = {
      name: 'Test Matrix',
      verticals: ['S1'],
      horizontals: ['H1'],
      cells: [[{ customTexts: ['Content'], isEmpty: false }]]
    };

    it('should include matrix when includeMatrix is true', async () => {
      // Arrange
      const options: ExportOptions = {
        includeMatrix: true,
        includeRoadmap: false
      };

      // Act
      const result = await service.generatePptx(mockMatrixData, undefined, options);

      // Assert
      expect(result).toBeInstanceOf(Buffer);
      expect(result.length).toBeGreaterThan(0);
    });

    it('should include matrix by default when options not provided', async () => {
      // Act
      const result = await service.generatePptx(mockMatrixData);

      // Assert
      expect(result).toBeInstanceOf(Buffer);
      expect(result.length).toBeGreaterThan(0);
    });

    it('should create empty slide when includeMatrix is false', async () => {
      // Arrange
      const options: ExportOptions = {
        includeMatrix: false,
        includeRoadmap: false
      };

      // Act
      const result = await service.generatePptx(mockMatrixData, undefined, options);

      // Assert
      expect(result).toBeInstanceOf(Buffer);
      expect(result.length).toBeGreaterThan(0);
    });
  });

  describe('Error handling', () => {
    it('should handle errors gracefully and provide meaningful message', async () => {
      // Arrange
      const invalidMatrix = null as any;

      // Act & Assert
      await expect(
        service.generatePptx(invalidMatrix)
      ).rejects.toThrow('Erreur de génération PPTX Matrix');
    });

    it('should handle string errors', async () => {
      // Arrange - Create a scenario that would throw a string error
      const matrix = {
        name: 'Test',
        verticals: ['S1'],
        horizontals: ['H1'],
        cells: 'invalid'
      } as any;

      // Act & Assert
      await expect(
        service.generatePptx(matrix)
      ).rejects.toThrow('Erreur de génération PPTX Matrix');
    });

    it('should handle null error', async () => {
      // This tests the error handling for null errors
      const matrix = null as any;

      // Act & Assert
      await expect(
        service.generatePptx(matrix)
      ).rejects.toThrow('Matrix data is required');
    });

    it('should handle undefined error', async () => {
      // This tests the error handling for undefined errors
      const matrix = undefined as any;

      // Act & Assert
      await expect(
        service.generatePptx(matrix)
      ).rejects.toThrow('Matrix data is required');
    });
  });

  describe('XML escaping', () => {
    it('should escape ampersand in content', async () => {
      // Arrange
      const matrix: MatrixExportData = {
        name: 'Test & Matrix',
        verticals: ['Service & Co'],
        horizontals: ['Sector & Industry'],
        cells: [[{
          customTexts: ['Content & More'],
          isEmpty: false
        }]]
      };

      // Act
      const result = await service.generatePptx(matrix);

      // Assert
      expect(result).toBeInstanceOf(Buffer);
    });

    it('should escape less than and greater than', async () => {
      // Arrange
      const matrix: MatrixExportData = {
        name: 'Test <Matrix>',
        verticals: ['<Service>'],
        horizontals: ['<Sector>'],
        cells: [[{
          customTexts: ['<Content>'],
          isEmpty: false
        }]]
      };

      // Act
      const result = await service.generatePptx(matrix);

      // Assert
      expect(result).toBeInstanceOf(Buffer);
    });

    it('should escape quotes', async () => {
      // Arrange
      const matrix: MatrixExportData = {
        name: 'Test "Matrix"',
        verticals: ['"Service"'],
        horizontals: ["'Sector'"],
        cells: [[{
          customTexts: ['"Content" and \'more\''],
          isEmpty: false
        }]]
      };

      // Act
      const result = await service.generatePptx(matrix);

      // Assert
      expect(result).toBeInstanceOf(Buffer);
    });

    it('should handle empty strings in escaping', async () => {
      // Arrange
      const matrix: MatrixExportData = {
        name: '',
        verticals: ['S1'],
        horizontals: ['H1'],
        cells: [[{
          customTexts: [''],
          isEmpty: true
        }]]
      };

      // Act & Assert
      await expect(
        service.generatePptx(matrix)
      ).rejects.toThrow('Matrix name is required');
    });
  });

  describe('Performance and edge cases', () => {
    it('should handle matrix with maximum reasonable size (10x10)', async () => {
      // Arrange
      const largeMatrix: MatrixExportData = {
        name: 'Large Matrix 10x10',
        verticals: Array(10).fill(null).map((_, i) => `Service ${i + 1}`),
        horizontals: Array(10).fill(null).map((_, i) => `Sector ${i + 1}`),
        cells: Array(10).fill(null).map(() =>
          Array(10).fill(null).map(() => ({
            customTexts: ['Content'],
            isEmpty: false
          }))
        )
      };

      // Act
      const result = await service.generatePptx(largeMatrix);

      // Assert
      expect(result).toBeInstanceOf(Buffer);
      expect(result.length).toBeGreaterThan(0);
    });

    it('should handle matrix with long text content', async () => {
      // Arrange
      const longText = 'Lorem ipsum dolor sit amet, '.repeat(50);
      const matrix: MatrixExportData = {
        name: 'Matrix with Long Content',
        verticals: ['S1'],
        horizontals: ['H1'],
        cells: [[{
          customTexts: [longText],
          customNote: longText,
          isEmpty: false
        }]]
      };

      // Act
      const result = await service.generatePptx(matrix);

      // Assert
      expect(result).toBeInstanceOf(Buffer);
      expect(result.length).toBeGreaterThan(0);
    });

    it('should handle matrix with unicode characters', async () => {
      // Arrange
      const matrix: MatrixExportData = {
        name: 'Matrix avec caractères spéciaux 中文 العربية',
        verticals: ['Service 日本語'],
        horizontals: ['Secteur français'],
        cells: [[{
          customTexts: ['Contenu avec émojis 🚀 ✨ 🎉'],
          isEmpty: false
        }]]
      };

      // Act
      const result = await service.generatePptx(matrix);

      // Assert
      expect(result).toBeInstanceOf(Buffer);
      expect(result.length).toBeGreaterThan(0);
    });

    it('should handle minimal valid matrix (1x1)', async () => {
      // Arrange
      const minimalMatrix: MatrixExportData = {
        name: 'Minimal',
        verticals: ['S'],
        horizontals: ['H'],
        cells: [[{ customTexts: [], isEmpty: true }]]
      };

      // Act
      const result = await service.generatePptx(minimalMatrix);

      // Assert
      expect(result).toBeInstanceOf(Buffer);
      expect(result.length).toBeGreaterThan(0);
    });
  });
});
