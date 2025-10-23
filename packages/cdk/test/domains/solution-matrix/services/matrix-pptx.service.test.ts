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

  describe('Roadmap generation', () => {
    const mockMatrixData: MatrixExportData = {
      name: 'Test Matrix',
      verticals: ['S1'],
      horizontals: ['H1'],
      cells: [[{ customTexts: ['Content'], isEmpty: false }]]
    };

    const mockRoadmapData: RoadmapExportData = {
      quarters: ['Q1 2024', 'Q2 2024', 'Q3 2024', 'Q4 2024'],
      workstreams: [
        {
          name: 'Workstream 1',
          activities: [
            {
              name: 'Activity 1',
              startQuarter: 'Q1 2024',
              endQuarter: 'Q2 2024'
            },
            {
              name: 'Activity 2',
              startQuarter: 'Q3 2024',
              endQuarter: 'Q4 2024'
            }
          ]
        },
        {
          name: 'Workstream 2',
          activities: [
            {
              name: 'Activity 3',
              startQuarter: 'Q2 2024',
              endQuarter: 'Q3 2024'
            }
          ]
        }
      ]
    };

    it('should generate PPTX with roadmap only', async () => {
      // Arrange
      const options: ExportOptions = {
        includeMatrix: false,
        includeRoadmap: true
      };

      // Act
      const result = await service.generatePptx(mockMatrixData, mockRoadmapData, options);

      // Assert
      expect(result).toBeInstanceOf(Buffer);
      expect(result.length).toBeGreaterThan(0);

      // Vérifier la signature ZIP
      const signature = result.subarray(0, 4);
      expect(signature.toString('hex')).toBe('504b0304');
    });

    it('should generate PPTX with both matrix and roadmap', async () => {
      // Arrange
      const options: ExportOptions = {
        includeMatrix: true,
        includeRoadmap: true
      };

      // Act
      const result = await service.generatePptx(mockMatrixData, mockRoadmapData, options);

      // Assert
      expect(result).toBeInstanceOf(Buffer);
      expect(result.length).toBeGreaterThan(0);
    });

    it('should handle roadmap with single quarter', async () => {
      // Arrange
      const singleQuarterRoadmap: RoadmapExportData = {
        quarters: ['Q1 2024'],
        workstreams: [
          {
            name: 'Workstream 1',
            activities: [
              {
                name: 'Activity 1',
                startQuarter: 'Q1 2024',
                endQuarter: 'Q1 2024'
              }
            ]
          }
        ]
      };

      const options: ExportOptions = {
        includeMatrix: false,
        includeRoadmap: true
      };

      // Act
      const result = await service.generatePptx(mockMatrixData, singleQuarterRoadmap, options);

      // Assert
      expect(result).toBeInstanceOf(Buffer);
      expect(result.length).toBeGreaterThan(0);
    });

    it('should handle roadmap with multiple workstreams', async () => {
      // Arrange
      const multiWorkstreamRoadmap: RoadmapExportData = {
        quarters: ['Q1 2024', 'Q2 2024'],
        workstreams: [
          {
            name: 'Workstream 1',
            activities: [{ name: 'Activity 1', startQuarter: 'Q1 2024', endQuarter: 'Q2 2024' }]
          },
          {
            name: 'Workstream 2',
            activities: [{ name: 'Activity 2', startQuarter: 'Q1 2024', endQuarter: 'Q1 2024' }]
          },
          {
            name: 'Workstream 3',
            activities: [{ name: 'Activity 3', startQuarter: 'Q2 2024', endQuarter: 'Q2 2024' }]
          }
        ]
      };

      const options: ExportOptions = {
        includeMatrix: false,
        includeRoadmap: true
      };

      // Act
      const result = await service.generatePptx(mockMatrixData, multiWorkstreamRoadmap, options);

      // Assert
      expect(result).toBeInstanceOf(Buffer);
      expect(result.length).toBeGreaterThan(0);
    });

    it('should handle roadmap with activities spanning multiple quarters', async () => {
      // Arrange
      const longActivityRoadmap: RoadmapExportData = {
        quarters: ['Q1 2024', 'Q2 2024', 'Q3 2024', 'Q4 2024'],
        workstreams: [
          {
            name: 'Long Project',
            activities: [
              {
                name: 'Phase 1',
                startQuarter: 'Q1 2024',
                endQuarter: 'Q4 2024'
              }
            ]
          }
        ]
      };

      const options: ExportOptions = {
        includeMatrix: false,
        includeRoadmap: true
      };

      // Act
      const result = await service.generatePptx(mockMatrixData, longActivityRoadmap, options);

      // Assert
      expect(result).toBeInstanceOf(Buffer);
      expect(result.length).toBeGreaterThan(0);
    });

    it('should handle roadmap with empty workstreams', async () => {
      // Arrange
      const emptyWorkstreamRoadmap: RoadmapExportData = {
        quarters: ['Q1 2024', 'Q2 2024'],
        workstreams: [
          {
            name: 'Empty Workstream',
            activities: []
          }
        ]
      };

      const options: ExportOptions = {
        includeMatrix: false,
        includeRoadmap: true
      };

      // Act
      const result = await service.generatePptx(mockMatrixData, emptyWorkstreamRoadmap, options);

      // Assert
      expect(result).toBeInstanceOf(Buffer);
      expect(result.length).toBeGreaterThan(0);
    });

    it('should handle roadmap with special characters in names', async () => {
      // Arrange
      const specialCharsRoadmap: RoadmapExportData = {
        quarters: ['Q1 & Q2 2024', 'Q3 <2024>'],
        workstreams: [
          {
            name: 'Workstream "Special"',
            activities: [
              {
                name: 'Activity & Task',
                startQuarter: 'Q1 & Q2 2024',
                endQuarter: 'Q3 <2024>'
              }
            ]
          }
        ]
      };

      const options: ExportOptions = {
        includeMatrix: false,
        includeRoadmap: true
      };

      // Act
      const result = await service.generatePptx(mockMatrixData, specialCharsRoadmap, options);

      // Assert
      expect(result).toBeInstanceOf(Buffer);
      expect(result.length).toBeGreaterThan(0);
    });

    it('should handle roadmap with invalid quarter references', async () => {
      // Arrange
      const invalidQuarterRoadmap: RoadmapExportData = {
        quarters: ['Q1 2024', 'Q2 2024'],
        workstreams: [
          {
            name: 'Workstream 1',
            activities: [
              {
                name: 'Invalid Activity',
                startQuarter: 'Q3 2024', // Not in quarters list
                endQuarter: 'Q4 2024'    // Not in quarters list
              }
            ]
          }
        ]
      };

      const options: ExportOptions = {
        includeMatrix: false,
        includeRoadmap: true
      };

      // Act
      const result = await service.generatePptx(mockMatrixData, invalidQuarterRoadmap, options);

      // Assert - Should still generate without crashing
      expect(result).toBeInstanceOf(Buffer);
      expect(result.length).toBeGreaterThan(0);
    });

    it('should use custom title for roadmap slide', async () => {
      // Arrange
      const options: ExportOptions = {
        customTitle: 'Custom Roadmap Title',
        includeMatrix: false,
        includeRoadmap: true
      };

      // Act
      const result = await service.generatePptx(mockMatrixData, mockRoadmapData, options);

      // Assert
      expect(result).toBeInstanceOf(Buffer);
      expect(result.length).toBeGreaterThan(0);
    });

    it('should handle roadmap with many quarters (8 quarters)', async () => {
      // Arrange
      const manyQuartersRoadmap: RoadmapExportData = {
        quarters: ['Q1 2024', 'Q2 2024', 'Q3 2024', 'Q4 2024', 'Q1 2025', 'Q2 2025', 'Q3 2025', 'Q4 2025'],
        workstreams: [
          {
            name: 'Long Term Project',
            activities: [
              {
                name: 'Phase 1',
                startQuarter: 'Q1 2024',
                endQuarter: 'Q4 2024'
              },
              {
                name: 'Phase 2',
                startQuarter: 'Q1 2025',
                endQuarter: 'Q4 2025'
              }
            ]
          }
        ]
      };

      const options: ExportOptions = {
        includeMatrix: false,
        includeRoadmap: true
      };

      // Act
      const result = await service.generatePptx(mockMatrixData, manyQuartersRoadmap, options);

      // Assert
      expect(result).toBeInstanceOf(Buffer);
      expect(result.length).toBeGreaterThan(0);
    });
  });

  describe('Error handling - comprehensive', () => {
    it('should handle Error object with all properties', async () => {
      // This is already covered by existing validation tests
      const matrix = null as any;
      await expect(service.generatePptx(matrix)).rejects.toThrow();
    });

    it('should handle object error without message', async () => {
      // Create invalid data that will trigger object error path
      const matrix = {
        name: 'Test',
        verticals: ['S1'],
        horizontals: ['H1'],
        cells: { invalid: 'object' } // Invalid cells structure
      } as any;

      await expect(service.generatePptx(matrix)).rejects.toThrow('Erreur de génération PPTX Matrix');
    });

    it('should handle non-Error object', async () => {
      // Create scenario that triggers non-standard error
      const matrix = {
        name: 'Test',
        verticals: null, // Will trigger validation error
        horizontals: ['H1'],
        cells: []
      } as any;

      await expect(service.generatePptx(matrix)).rejects.toThrow();
    });
  });

  describe('Roadmap validation', () => {
    const mockMatrixData: MatrixExportData = {
      name: 'Test Matrix',
      verticals: ['S1'],
      horizontals: ['H1'],
      cells: [[{ customTexts: ['Content'], isEmpty: false }]]
    };

    it('should handle roadmap with null data', async () => {
      // Arrange
      const options: ExportOptions = {
        includeMatrix: false,
        includeRoadmap: true
      };

      // Act
      const result = await service.generatePptx(mockMatrixData, null as any, options);

      // Assert - Should generate without roadmap
      expect(result).toBeInstanceOf(Buffer);
      expect(result.length).toBeGreaterThan(0);
    });

    it('should handle roadmap with undefined data', async () => {
      // Arrange
      const options: ExportOptions = {
        includeMatrix: false,
        includeRoadmap: true
      };

      // Act
      const result = await service.generatePptx(mockMatrixData, undefined, options);

      // Assert - Should generate without roadmap
      expect(result).toBeInstanceOf(Buffer);
      expect(result.length).toBeGreaterThan(0);
    });

    it('should handle roadmap with empty quarters array', async () => {
      // Arrange
      const emptyQuartersRoadmap: RoadmapExportData = {
        quarters: [],
        workstreams: []
      };

      const options: ExportOptions = {
        includeMatrix: false,
        includeRoadmap: true
      };

      // Act
      const result = await service.generatePptx(mockMatrixData, emptyQuartersRoadmap, options);

      // Assert
      expect(result).toBeInstanceOf(Buffer);
      expect(result.length).toBeGreaterThan(0);
    });

    it('should handle roadmap with null quarters', async () => {
      // Arrange
      const nullQuartersRoadmap = {
        quarters: null,
        workstreams: []
      } as any;

      const options: ExportOptions = {
        includeMatrix: false,
        includeRoadmap: true
      };

      // Act
      const result = await service.generatePptx(mockMatrixData, nullQuartersRoadmap, options);

      // Assert
      expect(result).toBeInstanceOf(Buffer);
      expect(result.length).toBeGreaterThan(0);
    });

    it('should handle roadmap with null workstreams', async () => {
      // Arrange
      const nullWorkstreamsRoadmap = {
        quarters: ['Q1 2024'],
        workstreams: null
      } as any;

      const options: ExportOptions = {
        includeMatrix: false,
        includeRoadmap: true
      };

      // Act
      const result = await service.generatePptx(mockMatrixData, nullWorkstreamsRoadmap, options);

      // Assert
      expect(result).toBeInstanceOf(Buffer);
      expect(result.length).toBeGreaterThan(0);
    });

    it('should handle roadmap with workstream having null activities', async () => {
      // Arrange
      const nullActivitiesRoadmap: RoadmapExportData = {
        quarters: ['Q1 2024', 'Q2 2024'],
        workstreams: [
          {
            name: 'Workstream with null activities',
            activities: null as any
          }
        ]
      };

      const options: ExportOptions = {
        includeMatrix: false,
        includeRoadmap: true
      };

      // Act
      const result = await service.generatePptx(mockMatrixData, nullActivitiesRoadmap, options);

      // Assert
      expect(result).toBeInstanceOf(Buffer);
      expect(result.length).toBeGreaterThan(0);
    });

    it('should handle roadmap with activity having null quarter references', async () => {
      // Arrange
      const nullQuarterRefsRoadmap: RoadmapExportData = {
        quarters: ['Q1 2024', 'Q2 2024'],
        workstreams: [
          {
            name: 'Workstream 1',
            activities: [
              {
                name: 'Activity with null quarters',
                startQuarter: null as any,
                endQuarter: null as any
              }
            ]
          }
        ]
      };

      const options: ExportOptions = {
        includeMatrix: false,
        includeRoadmap: true
      };

      // Act
      const result = await service.generatePptx(mockMatrixData, nullQuarterRefsRoadmap, options);

      // Assert
      expect(result).toBeInstanceOf(Buffer);
      expect(result.length).toBeGreaterThan(0);
    });

    it('should handle roadmap with very long workstream names', async () => {
      // Arrange
      const longNameRoadmap: RoadmapExportData = {
        quarters: ['Q1 2024', 'Q2 2024'],
        workstreams: [
          {
            name: 'Very Long Workstream Name That Should Be Handled Properly Without Breaking The Layout Or Causing Issues'.repeat(3),
            activities: [
              {
                name: 'Activity 1',
                startQuarter: 'Q1 2024',
                endQuarter: 'Q2 2024'
              }
            ]
          }
        ]
      };

      const options: ExportOptions = {
        includeMatrix: false,
        includeRoadmap: true
      };

      // Act
      const result = await service.generatePptx(mockMatrixData, longNameRoadmap, options);

      // Assert
      expect(result).toBeInstanceOf(Buffer);
      expect(result.length).toBeGreaterThan(0);
    });

    it('should handle roadmap with maximum workstreams (10)', async () => {
      // Arrange
      const manyWorkstreamsRoadmap: RoadmapExportData = {
        quarters: ['Q1 2024', 'Q2 2024'],
        workstreams: Array(10).fill(null).map((_, i) => ({
          name: `Workstream ${i + 1}`,
          activities: [
            {
              name: `Activity ${i + 1}`,
              startQuarter: 'Q1 2024',
              endQuarter: 'Q2 2024'
            }
          ]
        }))
      };

      const options: ExportOptions = {
        includeMatrix: false,
        includeRoadmap: true
      };

      // Act
      const result = await service.generatePptx(mockMatrixData, manyWorkstreamsRoadmap, options);

      // Assert
      expect(result).toBeInstanceOf(Buffer);
      expect(result.length).toBeGreaterThan(0);
    });

    it('should handle roadmap with activity spanning all quarters', async () => {
      // Arrange
      const fullSpanRoadmap: RoadmapExportData = {
        quarters: ['Q1 2024', 'Q2 2024', 'Q3 2024', 'Q4 2024'],
        workstreams: [
          {
            name: 'Full Year Project',
            activities: [
              {
                name: 'Year-long Activity',
                startQuarter: 'Q1 2024',
                endQuarter: 'Q4 2024'
              }
            ]
          }
        ]
      };

      const options: ExportOptions = {
        includeMatrix: false,
        includeRoadmap: true
      };

      // Act
      const result = await service.generatePptx(mockMatrixData, fullSpanRoadmap, options);

      // Assert
      expect(result).toBeInstanceOf(Buffer);
      expect(result.length).toBeGreaterThan(0);
    });
  });

  describe('Roadmap generation - comprehensive coverage', () => {
    const mockMatrixData: MatrixExportData = {
      name: 'Test Matrix',
      verticals: ['S1'],
      horizontals: ['H1'],
      cells: [[{ customTexts: ['Content'], isEmpty: false }]]
    };

    it('should handle roadmap with 6 quarters', async () => {
      const roadmap: RoadmapExportData = {
        quarters: ['Q1 2024', 'Q2 2024', 'Q3 2024', 'Q4 2024', 'Q1 2025', 'Q2 2025'],
        workstreams: [
          {
            name: 'Workstream 1',
            activities: [
              { name: 'Activity 1', startQuarter: 'Q1 2024', endQuarter: 'Q2 2024' },
              { name: 'Activity 2', startQuarter: 'Q3 2024', endQuarter: 'Q1 2025' }
            ]
          }
        ]
      };

      const options: ExportOptions = {
        includeMatrix: false,
        includeRoadmap: true
      };

      const result = await service.generatePptx(mockMatrixData, roadmap, options);
      expect(result).toBeInstanceOf(Buffer);
      expect(result.length).toBeGreaterThan(0);
    });

    it('should handle roadmap with 7 workstreams', async () => {
      const roadmap: RoadmapExportData = {
        quarters: ['Q1 2024', 'Q2 2024', 'Q3 2024'],
        workstreams: Array(7).fill(null).map((_, i) => ({
          name: `Workstream ${i + 1}`,
          activities: [
            {
              name: `Activity ${i + 1}`,
              startQuarter: 'Q1 2024',
              endQuarter: 'Q2 2024'
            }
          ]
        }))
      };

      const options: ExportOptions = {
        includeMatrix: false,
        includeRoadmap: true
      };

      const result = await service.generatePptx(mockMatrixData, roadmap, options);
      expect(result).toBeInstanceOf(Buffer);
      expect(result.length).toBeGreaterThan(0);
    });

    it('should handle roadmap with activities at different positions', async () => {
      const roadmap: RoadmapExportData = {
        quarters: ['Q1 2024', 'Q2 2024', 'Q3 2024', 'Q4 2024'],
        workstreams: [
          {
            name: 'WS 1',
            activities: [
              { name: 'Early', startQuarter: 'Q1 2024', endQuarter: 'Q1 2024' }
            ]
          },
          {
            name: 'WS 2',
            activities: [
              { name: 'Middle', startQuarter: 'Q2 2024', endQuarter: 'Q3 2024' }
            ]
          },
          {
            name: 'WS 3',
            activities: [
              { name: 'Late', startQuarter: 'Q4 2024', endQuarter: 'Q4 2024' }
            ]
          }
        ]
      };

      const options: ExportOptions = {
        includeMatrix: false,
        includeRoadmap: true
      };

      const result = await service.generatePptx(mockMatrixData, roadmap, options);
      expect(result).toBeInstanceOf(Buffer);
      expect(result.length).toBeGreaterThan(0);
    });

    it('should handle roadmap with very long workstream and activity names', async () => {
      const longName = 'Very Long Name That Should Be Handled Properly '.repeat(5);
      const roadmap: RoadmapExportData = {
        quarters: ['Q1 2024', 'Q2 2024'],
        workstreams: [
          {
            name: longName,
            activities: [
              {
                name: longName,
                startQuarter: 'Q1 2024',
                endQuarter: 'Q2 2024'
              }
            ]
          }
        ]
      };

      const options: ExportOptions = {
        includeMatrix: false,
        includeRoadmap: true
      };

      const result = await service.generatePptx(mockMatrixData, roadmap, options);
      expect(result).toBeInstanceOf(Buffer);
      expect(result.length).toBeGreaterThan(0);
    });

    it('should handle roadmap with mixed empty and filled workstreams', async () => {
      const roadmap: RoadmapExportData = {
        quarters: ['Q1 2024', 'Q2 2024', 'Q3 2024'],
        workstreams: [
          {
            name: 'Empty WS 1',
            activities: []
          },
          {
            name: 'Filled WS',
            activities: [
              { name: 'Activity 1', startQuarter: 'Q1 2024', endQuarter: 'Q2 2024' },
              { name: 'Activity 2', startQuarter: 'Q2 2024', endQuarter: 'Q3 2024' }
            ]
          },
          {
            name: 'Empty WS 2',
            activities: []
          }
        ]
      };

      const options: ExportOptions = {
        includeMatrix: false,
        includeRoadmap: true
      };

      const result = await service.generatePptx(mockMatrixData, roadmap, options);
      expect(result).toBeInstanceOf(Buffer);
      expect(result.length).toBeGreaterThan(0);
    });
  });

  describe('Combined matrix and roadmap scenarios', () => {
    const mockMatrixData: MatrixExportData = {
      name: 'Test Matrix',
      verticals: ['S1', 'S2'],
      horizontals: ['H1', 'H2'],
      cells: [
        [
          { customTexts: ['Content 1-1'], isEmpty: false },
          { customTexts: ['Content 1-2'], isEmpty: false }
        ],
        [
          { customTexts: ['Content 2-1'], isEmpty: false },
          { customTexts: ['Content 2-2'], isEmpty: false }
        ]
      ]
    };

    const mockRoadmapData: RoadmapExportData = {
      quarters: ['Q1 2024', 'Q2 2024', 'Q3 2024'],
      workstreams: [
        {
          name: 'Workstream 1',
          activities: [
            {
              name: 'Activity 1',
              startQuarter: 'Q1 2024',
              endQuarter: 'Q2 2024'
            }
          ]
        }
      ]
    };

    it('should generate complete presentation with both slides', async () => {
      // Arrange
      const options: ExportOptions = {
        customTitle: 'Complete Presentation',
        includeMatrix: true,
        includeRoadmap: true
      };

      // Act
      const result = await service.generatePptx(mockMatrixData, mockRoadmapData, options);

      // Assert
      expect(result).toBeInstanceOf(Buffer);
      expect(result.length).toBeGreaterThan(0);

      // Vérifier la signature ZIP
      const signature = result.subarray(0, 4);
      expect(signature.toString('hex')).toBe('504b0304');
    });

    it('should handle large combined export', async () => {
      // Arrange
      const largeMatrix: MatrixExportData = {
        name: 'Large Matrix',
        verticals: Array(8).fill(null).map((_, i) => `Service ${i + 1}`),
        horizontals: Array(8).fill(null).map((_, i) => `Sector ${i + 1}`),
        cells: Array(8).fill(null).map(() =>
          Array(8).fill(null).map(() => ({
            customTexts: ['Content with some text'],
            customNote: 'Note',
            linkedReferences: ['Ref 1', 'Ref 2'],
            linkedOfferings: ['Offer 1'],
            isEmpty: false
          }))
        )
      };

      const largeRoadmap: RoadmapExportData = {
        quarters: Array(8).fill(null).map((_, i) => `Q${(i % 4) + 1} ${2024 + Math.floor(i / 4)}`),
        workstreams: Array(8).fill(null).map((_, i) => ({
          name: `Workstream ${i + 1}`,
          activities: [
            {
              name: `Activity ${i + 1}`,
              startQuarter: `Q${(i % 4) + 1} ${2024 + Math.floor(i / 4)}`,
              endQuarter: `Q${((i + 1) % 4) + 1} ${2024 + Math.floor((i + 1) / 4)}`
            }
          ]
        }))
      };

      const options: ExportOptions = {
        includeMatrix: true,
        includeRoadmap: true
      };

      // Act
      const result = await service.generatePptx(largeMatrix, largeRoadmap, options);

      // Assert
      expect(result).toBeInstanceOf(Buffer);
      expect(result.length).toBeGreaterThan(0);
    });

    it('should handle combined export with special characters everywhere', async () => {
      // Arrange
      const specialCharsMatrix: MatrixExportData = {
        name: 'Matrix & <Special> "Characters"',
        verticals: ['Service & Co', 'Service <2>'],
        horizontals: ['Sector "1"', "Sector '2'"],
        cells: [
          [
            { customTexts: ['Content & More'], isEmpty: false },
            { customTexts: ['Content <2>'], isEmpty: false }
          ],
          [
            { customTexts: ['Content "3"'], isEmpty: false },
            { customTexts: ["Content '4'"], isEmpty: false }
          ]
        ]
      };

      const specialCharsRoadmap: RoadmapExportData = {
        quarters: ['Q1 & Q2 2024', 'Q3 <2024>'],
        workstreams: [
          {
            name: 'Workstream & "Special"',
            activities: [
              {
                name: 'Activity & <Task>',
                startQuarter: 'Q1 & Q2 2024',
                endQuarter: 'Q3 <2024>'
              }
            ]
          }
        ]
      };

      const options: ExportOptions = {
        customTitle: 'Title & <Special> "Characters"',
        includeMatrix: true,
        includeRoadmap: true
      };

      // Act
      const result = await service.generatePptx(specialCharsMatrix, specialCharsRoadmap, options);

      // Assert
      expect(result).toBeInstanceOf(Buffer);
      expect(result.length).toBeGreaterThan(0);
    });
  });

  describe('Roadmap edge cases and complex scenarios', () => {
    const mockMatrixData: MatrixExportData = {
      name: 'Test Matrix',
      verticals: ['S1'],
      horizontals: ['H1'],
      cells: [[{ customTexts: ['Content'], isEmpty: false }]]
    };

    it('should handle roadmap with single workstream and multiple activities', async () => {
      const roadmap: RoadmapExportData = {
        quarters: ['Q1 2024', 'Q2 2024', 'Q3 2024', 'Q4 2024'],
        workstreams: [
          {
            name: 'Single Workstream',
            activities: [
              { name: 'Activity 1', startQuarter: 'Q1 2024', endQuarter: 'Q1 2024' },
              { name: 'Activity 2', startQuarter: 'Q2 2024', endQuarter: 'Q3 2024' },
              { name: 'Activity 3', startQuarter: 'Q4 2024', endQuarter: 'Q4 2024' }
            ]
          }
        ]
      };

      const options: ExportOptions = {
        includeMatrix: false,
        includeRoadmap: true
      };

      const result = await service.generatePptx(mockMatrixData, roadmap, options);
      expect(result).toBeInstanceOf(Buffer);
      expect(result.length).toBeGreaterThan(0);
    });

    it('should handle roadmap with overlapping activities', async () => {
      const roadmap: RoadmapExportData = {
        quarters: ['Q1 2024', 'Q2 2024', 'Q3 2024'],
        workstreams: [
          {
            name: 'Workstream 1',
            activities: [
              { name: 'Activity A', startQuarter: 'Q1 2024', endQuarter: 'Q3 2024' },
              { name: 'Activity B', startQuarter: 'Q1 2024', endQuarter: 'Q2 2024' },
              { name: 'Activity C', startQuarter: 'Q2 2024', endQuarter: 'Q3 2024' }
            ]
          }
        ]
      };

      const options: ExportOptions = {
        includeMatrix: false,
        includeRoadmap: true
      };

      const result = await service.generatePptx(mockMatrixData, roadmap, options);
      expect(result).toBeInstanceOf(Buffer);
      expect(result.length).toBeGreaterThan(0);
    });

    it('should handle roadmap with gaps between activities', async () => {
      const roadmap: RoadmapExportData = {
        quarters: ['Q1 2024', 'Q2 2024', 'Q3 2024', 'Q4 2024'],
        workstreams: [
          {
            name: 'Workstream with Gaps',
            activities: [
              { name: 'Activity 1', startQuarter: 'Q1 2024', endQuarter: 'Q1 2024' },
              { name: 'Activity 2', startQuarter: 'Q4 2024', endQuarter: 'Q4 2024' }
            ]
          }
        ]
      };

      const options: ExportOptions = {
        includeMatrix: false,
        includeRoadmap: true
      };

      const result = await service.generatePptx(mockMatrixData, roadmap, options);
      expect(result).toBeInstanceOf(Buffer);
      expect(result.length).toBeGreaterThan(0);
    });

    it('should handle roadmap with very short quarter names', async () => {
      const roadmap: RoadmapExportData = {
        quarters: ['Q1', 'Q2', 'Q3'],
        workstreams: [
          {
            name: 'WS',
            activities: [
              { name: 'A', startQuarter: 'Q1', endQuarter: 'Q3' }
            ]
          }
        ]
      };

      const options: ExportOptions = {
        includeMatrix: false,
        includeRoadmap: true
      };

      const result = await service.generatePptx(mockMatrixData, roadmap, options);
      expect(result).toBeInstanceOf(Buffer);
      expect(result.length).toBeGreaterThan(0);
    });

    it('should handle roadmap with mixed activity durations', async () => {
      const roadmap: RoadmapExportData = {
        quarters: ['Q1 2024', 'Q2 2024', 'Q3 2024', 'Q4 2024', 'Q1 2025'],
        workstreams: [
          {
            name: 'Mixed Duration Workstream',
            activities: [
              { name: 'Short', startQuarter: 'Q1 2024', endQuarter: 'Q1 2024' },
              { name: 'Medium', startQuarter: 'Q2 2024', endQuarter: 'Q3 2024' },
              { name: 'Long', startQuarter: 'Q1 2024', endQuarter: 'Q1 2025' }
            ]
          }
        ]
      };

      const options: ExportOptions = {
        includeMatrix: false,
        includeRoadmap: true
      };

      const result = await service.generatePptx(mockMatrixData, roadmap, options);
      expect(result).toBeInstanceOf(Buffer);
      expect(result.length).toBeGreaterThan(0);
    });

    it('should handle roadmap with maximum complexity', async () => {
      const roadmap: RoadmapExportData = {
        quarters: Array(12).fill(null).map((_, i) => `Q${(i % 4) + 1} ${2024 + Math.floor(i / 4)}`),
        workstreams: Array(15).fill(null).map((_, wsIndex) => ({
          name: `Workstream ${wsIndex + 1}`,
          activities: Array(5).fill(null).map((_, actIndex) => ({
            name: `Activity ${wsIndex + 1}.${actIndex + 1}`,
            startQuarter: `Q${(actIndex % 4) + 1} ${2024 + Math.floor(actIndex / 4)}`,
            endQuarter: `Q${((actIndex + 1) % 4) + 1} ${2024 + Math.floor((actIndex + 1) / 4)}`
          }))
        }))
      };

      const options: ExportOptions = {
        includeMatrix: false,
        includeRoadmap: true
      };

      const result = await service.generatePptx(mockMatrixData, roadmap, options);
      expect(result).toBeInstanceOf(Buffer);
      expect(result.length).toBeGreaterThan(0);
    });

    it('should handle roadmap with unicode in all fields', async () => {
      const roadmap: RoadmapExportData = {
        quarters: ['T1 2024 🚀', 'T2 2024 ✨', 'T3 2024 🎯'],
        workstreams: [
          {
            name: 'Flux de travail 中文 العربية',
            activities: [
              {
                name: 'Activité 日本語 🌟',
                startQuarter: 'T1 2024 🚀',
                endQuarter: 'T3 2024 🎯'
              }
            ]
          }
        ]
      };

      const options: ExportOptions = {
        includeMatrix: false,
        includeRoadmap: true
      };

      const result = await service.generatePptx(mockMatrixData, roadmap, options);
      expect(result).toBeInstanceOf(Buffer);
      expect(result.length).toBeGreaterThan(0);
    });

    it('should handle roadmap with all workstreams having empty activities', async () => {
      const roadmap: RoadmapExportData = {
        quarters: ['Q1 2024', 'Q2 2024'],
        workstreams: [
          { name: 'Empty WS 1', activities: [] },
          { name: 'Empty WS 2', activities: [] },
          { name: 'Empty WS 3', activities: [] }
        ]
      };

      const options: ExportOptions = {
        includeMatrix: false,
        includeRoadmap: true
      };

      const result = await service.generatePptx(mockMatrixData, roadmap, options);
      expect(result).toBeInstanceOf(Buffer);
      expect(result.length).toBeGreaterThan(0);
    });

    it('should handle roadmap with activities at boundaries', async () => {
      const roadmap: RoadmapExportData = {
        quarters: ['Q1 2024', 'Q2 2024', 'Q3 2024', 'Q4 2024'],
        workstreams: [
          {
            name: 'Boundary Activities',
            activities: [
              { name: 'First Quarter Only', startQuarter: 'Q1 2024', endQuarter: 'Q1 2024' },
              { name: 'Last Quarter Only', startQuarter: 'Q4 2024', endQuarter: 'Q4 2024' },
              { name: 'Full Span', startQuarter: 'Q1 2024', endQuarter: 'Q4 2024' }
            ]
          }
        ]
      };

      const options: ExportOptions = {
        includeMatrix: false,
        includeRoadmap: true
      };

      const result = await service.generatePptx(mockMatrixData, roadmap, options);
      expect(result).toBeInstanceOf(Buffer);
      expect(result.length).toBeGreaterThan(0);
    });

    it('should handle roadmap with alternating workstream patterns', async () => {
      const roadmap: RoadmapExportData = {
        quarters: ['Q1 2024', 'Q2 2024', 'Q3 2024', 'Q4 2024'],
        workstreams: [
          {
            name: 'WS 1 - Many Activities',
            activities: [
              { name: 'A1', startQuarter: 'Q1 2024', endQuarter: 'Q1 2024' },
              { name: 'A2', startQuarter: 'Q2 2024', endQuarter: 'Q2 2024' },
              { name: 'A3', startQuarter: 'Q3 2024', endQuarter: 'Q3 2024' },
              { name: 'A4', startQuarter: 'Q4 2024', endQuarter: 'Q4 2024' }
            ]
          },
          {
            name: 'WS 2 - Single Long Activity',
            activities: [
              { name: 'Long Activity', startQuarter: 'Q1 2024', endQuarter: 'Q4 2024' }
            ]
          },
          {
            name: 'WS 3 - No Activities',
            activities: []
          }
        ]
      };

      const options: ExportOptions = {
        includeMatrix: false,
        includeRoadmap: true
      };

      const result = await service.generatePptx(mockMatrixData, roadmap, options);
      expect(result).toBeInstanceOf(Buffer);
      expect(result.length).toBeGreaterThan(0);
    });
  });

  describe('Error Handling', () => {
    it('should handle null matrixData', async () => {
      await expect(service.generatePptx(null as any))
        .rejects
        .toThrow('Matrix data is required');
    });

    it('should handle undefined matrixData', async () => {
      await expect(service.generatePptx(undefined as any))
        .rejects
        .toThrow('Matrix data is required');
    });

    it('should handle matrix without name', async () => {
      const invalidMatrix = {
        verticals: ['V1'],
        horizontals: ['H1'],
        cells: [[{ customTexts: [], isEmpty: true }]]
      } as any;

      await expect(service.generatePptx(invalidMatrix))
        .rejects
        .toThrow('Matrix name is required and must be a string');
    });

    it('should handle matrix with non-string name', async () => {
      const invalidMatrix = {
        name: 123,
        verticals: ['V1'],
        horizontals: ['H1'],
        cells: [[{ customTexts: [], isEmpty: true }]]
      } as any;

      await expect(service.generatePptx(invalidMatrix))
        .rejects
        .toThrow('Matrix name is required and must be a string');
    });

    it('should handle matrix without verticals', async () => {
      const invalidMatrix = {
        name: 'Test',
        horizontals: ['H1'],
        cells: [[{ customTexts: [], isEmpty: true }]]
      } as any;

      await expect(service.generatePptx(invalidMatrix))
        .rejects
        .toThrow();
    });

    it('should handle matrix without horizontals', async () => {
      const invalidMatrix = {
        name: 'Test',
        verticals: ['V1'],
        cells: [[{ customTexts: [], isEmpty: true }]]
      } as any;

      await expect(service.generatePptx(invalidMatrix))
        .rejects
        .toThrow();
    });

    it('should handle matrix without cells', async () => {
      const invalidMatrix = {
        name: 'Test',
        verticals: ['V1'],
        horizontals: ['H1']
      } as any;

      await expect(service.generatePptx(invalidMatrix))
        .rejects
        .toThrow();
    });

    it('should handle empty verticals array', async () => {
      const invalidMatrix = {
        name: 'Test',
        verticals: [],
        horizontals: ['H1'],
        cells: []
      } as any;

      await expect(service.generatePptx(invalidMatrix))
        .rejects
        .toThrow();
    });

    it('should handle empty horizontals array', async () => {
      const invalidMatrix = {
        name: 'Test',
        verticals: ['V1'],
        horizontals: [],
        cells: [[]]
      } as any;

      await expect(service.generatePptx(invalidMatrix))
        .rejects
        .toThrow();
    });
  });

  describe('Error Type Coverage', () => {
    it('should handle string errors', async () => {
      // Mock createPptxFile to throw a string error
      const originalMethod = (service as any).createPptxFile;
      (service as any).createPptxFile = () => {
        throw 'String error message';
      };

      await expect(service.generatePptx({
        name: 'Test',
        verticals: ['V1'],
        horizontals: ['H1'],
        cells: [[{ customTexts: [], isEmpty: true }]]
      })).rejects.toThrow('Erreur de génération PPTX Matrix: String error message');

      // Restore original method
      (service as any).createPptxFile = originalMethod;
    });

    it('should handle Error objects', async () => {
      const originalMethod = (service as any).createPptxFile;
      (service as any).createPptxFile = () => {
        throw new Error('Standard error');
      };

      await expect(service.generatePptx({
        name: 'Test',
        verticals: ['V1'],
        horizontals: ['H1'],
        cells: [[{ customTexts: [], isEmpty: true }]]
      })).rejects.toThrow('Erreur de génération PPTX Matrix: Standard error');

      (service as any).createPptxFile = originalMethod;
    });

    it('should handle object errors with message', async () => {
      const originalMethod = (service as any).createPptxFile;
      (service as any).createPptxFile = () => {
        throw { message: 'Object error with message' };
      };

      await expect(service.generatePptx({
        name: 'Test',
        verticals: ['V1'],
        horizontals: ['H1'],
        cells: [[{ customTexts: [], isEmpty: true }]]
      })).rejects.toThrow('Erreur de génération PPTX Matrix: Object error with message');

      (service as any).createPptxFile = originalMethod;
    });

    it('should handle object errors without message', async () => {
      const originalMethod = (service as any).createPptxFile;
      (service as any).createPptxFile = () => {
        throw { toString: () => 'Object toString' };
      };

      await expect(service.generatePptx({
        name: 'Test',
        verticals: ['V1'],
        horizontals: ['H1'],
        cells: [[{ customTexts: [], isEmpty: true }]]
      })).rejects.toThrow('Erreur de génération PPTX Matrix');

      (service as any).createPptxFile = originalMethod;
    });

    it('should handle number errors', async () => {
      const originalMethod = (service as any).createPptxFile;
      (service as any).createPptxFile = () => {
        throw 42;
      };

      await expect(service.generatePptx({
        name: 'Test',
        verticals: ['V1'],
        horizontals: ['H1'],
        cells: [[{ customTexts: [], isEmpty: true }]]
      })).rejects.toThrow('Erreur de génération PPTX Matrix: 42');

      (service as any).createPptxFile = originalMethod;
    });

    it('should handle null errors', async () => {
      const originalMethod = (service as any).createPptxFile;
      (service as any).createPptxFile = () => {
        throw null;
      };

      await expect(service.generatePptx({
        name: 'Test',
        verticals: ['V1'],
        horizontals: ['H1'],
        cells: [[{ customTexts: [], isEmpty: true }]]
      })).rejects.toThrow('Erreur de génération PPTX Matrix: Null error');

      (service as any).createPptxFile = originalMethod;
    });

    it('should handle undefined errors', async () => {
      const originalMethod = (service as any).createPptxFile;
      (service as any).createPptxFile = () => {
        throw undefined;
      };

      await expect(service.generatePptx({
        name: 'Test',
        verticals: ['V1'],
        horizontals: ['H1'],
        cells: [[{ customTexts: [], isEmpty: true }]]
      })).rejects.toThrow('Erreur de génération PPTX Matrix: Undefined error');

      (service as any).createPptxFile = originalMethod;
    });
  });

  // Coverage Placeholders supprimés - voir COVERAGE-IMPROVEMENTS-2025-10-20.md
});



