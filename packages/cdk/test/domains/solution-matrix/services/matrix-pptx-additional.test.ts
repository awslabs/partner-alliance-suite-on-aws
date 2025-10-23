import { MatrixPptxService } from '../../../../src/domains/solution-matrix/services/matrix-pptx.service';
import type { MatrixExportData, RoadmapExportData, ExportOptions } from '../../../../src/domains/solution-matrix/types/export.types';
import { beforeEach, describe, expect, it } from 'vitest';

/**
 * Tests supplémentaires pour améliorer le coverage de MatrixPptxService
 * Focus sur les cas limites et les branches non couvertes
 */
describe('MatrixPptxService - Additional Coverage', () => {
  let service: MatrixPptxService;

  beforeEach(() => {
    service = new MatrixPptxService();
  });

  describe('Edge cases for cell content formatting', () => {
    it('should handle cell with only linkedReferences', async () => {
      const matrix: MatrixExportData = {
        name: 'Test Matrix',
        verticals: ['S1'],
        horizontals: ['H1'],
        cells: [[{
          linkedReferences: ['Ref 1', 'Ref 2', 'Ref 3'],
          isEmpty: false
        }]]
      };

      const result = await service.generatePptx(matrix);
      expect(result).toBeInstanceOf(Buffer);
      expect(result.length).toBeGreaterThan(0);
    });

    it('should handle cell with only linkedOfferings', async () => {
      const matrix: MatrixExportData = {
        name: 'Test Matrix',
        verticals: ['S1'],
        horizontals: ['H1'],
        cells: [[{
          linkedOfferings: ['Offer 1', 'Offer 2'],
          isEmpty: false
        }]]
      };

      const result = await service.generatePptx(matrix);
      expect(result).toBeInstanceOf(Buffer);
      expect(result.length).toBeGreaterThan(0);
    });

    it('should handle cell with empty arrays for all fields', async () => {
      const matrix: MatrixExportData = {
        name: 'Test Matrix',
        verticals: ['S1'],
        horizontals: ['H1'],
        cells: [[{
          customTexts: [],
          customNote: '',
          linkedReferences: [],
          linkedOfferings: [],
          isEmpty: true
        }]]
      };

      const result = await service.generatePptx(matrix);
      expect(result).toBeInstanceOf(Buffer);
      expect(result.length).toBeGreaterThan(0);
    });

    it('should handle cell with whitespace-only customNote', async () => {
      const matrix: MatrixExportData = {
        name: 'Test Matrix',
        verticals: ['S1'],
        horizontals: ['H1'],
        cells: [[{
          customNote: '   \n\t   ',
          isEmpty: false
        }]]
      };

      const result = await service.generatePptx(matrix);
      expect(result).toBeInstanceOf(Buffer);
      expect(result.length).toBeGreaterThan(0);
    });

    it('should handle cell with mixed empty and non-empty linkedReferences', async () => {
      const matrix: MatrixExportData = {
        name: 'Test Matrix',
        verticals: ['S1'],
        horizontals: ['H1'],
        cells: [[{
          linkedReferences: ['', 'Valid Ref', '  ', 'Another Ref', ''],
          isEmpty: false
        }]]
      };

      const result = await service.generatePptx(matrix);
      expect(result).toBeInstanceOf(Buffer);
      expect(result.length).toBeGreaterThan(0);
    });

    it('should handle cell with mixed empty and non-empty linkedOfferings', async () => {
      const matrix: MatrixExportData = {
        name: 'Test Matrix',
        verticals: ['S1'],
        horizontals: ['H1'],
        cells: [[{
          linkedOfferings: ['', 'Valid Offer', '  ', 'Another Offer'],
          isEmpty: false
        }]]
      };

      const result = await service.generatePptx(matrix);
      expect(result).toBeInstanceOf(Buffer);
      expect(result.length).toBeGreaterThan(0);
    });
  });

  describe('Matrix dimension edge cases', () => {
    it('should handle matrix with 1 vertical and multiple horizontals', async () => {
      const matrix: MatrixExportData = {
        name: 'Narrow Matrix',
        verticals: ['Single Service'],
        horizontals: ['H1', 'H2', 'H3', 'H4', 'H5'],
        cells: [
          [{ customTexts: ['Content 1'], isEmpty: false }],
          [{ customTexts: ['Content 2'], isEmpty: false }],
          [{ customTexts: ['Content 3'], isEmpty: false }],
          [{ customTexts: ['Content 4'], isEmpty: false }],
          [{ customTexts: ['Content 5'], isEmpty: false }]
        ]
      };

      const result = await service.generatePptx(matrix);
      expect(result).toBeInstanceOf(Buffer);
      expect(result.length).toBeGreaterThan(0);
    });

    it('should handle matrix with multiple verticals and 1 horizontal', async () => {
      const matrix: MatrixExportData = {
        name: 'Wide Matrix',
        verticals: ['S1', 'S2', 'S3', 'S4', 'S5'],
        horizontals: ['Single Sector'],
        cells: [[
          { customTexts: ['C1'], isEmpty: false },
          { customTexts: ['C2'], isEmpty: false },
          { customTexts: ['C3'], isEmpty: false },
          { customTexts: ['C4'], isEmpty: false },
          { customTexts: ['C5'], isEmpty: false }
        ]]
      };

      const result = await service.generatePptx(matrix);
      expect(result).toBeInstanceOf(Buffer);
      expect(result.length).toBeGreaterThan(0);
    });

    it('should handle matrix with 2x2 dimensions', async () => {
      const matrix: MatrixExportData = {
        name: 'Small Matrix',
        verticals: ['S1', 'S2'],
        horizontals: ['H1', 'H2'],
        cells: [
          [
            { customTexts: ['C1-1'], isEmpty: false },
            { customTexts: ['C1-2'], isEmpty: false }
          ],
          [
            { customTexts: ['C2-1'], isEmpty: false },
            { customTexts: ['C2-2'], isEmpty: false }
          ]
        ]
      };

      const result = await service.generatePptx(matrix);
      expect(result).toBeInstanceOf(Buffer);
      expect(result.length).toBeGreaterThan(0);
    });

    it('should handle matrix with 3x3 dimensions', async () => {
      const matrix: MatrixExportData = {
        name: 'Medium Matrix',
        verticals: ['S1', 'S2', 'S3'],
        horizontals: ['H1', 'H2', 'H3'],
        cells: [
          [
            { customTexts: ['C1-1'], isEmpty: false },
            { customTexts: ['C1-2'], isEmpty: false },
            { customTexts: ['C1-3'], isEmpty: false }
          ],
          [
            { customTexts: ['C2-1'], isEmpty: false },
            { customTexts: ['C2-2'], isEmpty: false },
            { customTexts: ['C2-3'], isEmpty: false }
          ],
          [
            { customTexts: ['C3-1'], isEmpty: false },
            { customTexts: ['C3-2'], isEmpty: false },
            { customTexts: ['C3-3'], isEmpty: false }
          ]
        ]
      };

      const result = await service.generatePptx(matrix);
      expect(result).toBeInstanceOf(Buffer);
      expect(result.length).toBeGreaterThan(0);
    });
  });

  describe('Title and naming edge cases', () => {
    it('should handle matrix with very short name', async () => {
      const matrix: MatrixExportData = {
        name: 'M',
        verticals: ['S'],
        horizontals: ['H'],
        cells: [[{ customTexts: [], isEmpty: true }]]
      };

      const result = await service.generatePptx(matrix);
      expect(result).toBeInstanceOf(Buffer);
      expect(result.length).toBeGreaterThan(0);
    });

    it('should handle matrix with name containing numbers', async () => {
      const matrix: MatrixExportData = {
        name: 'Matrix 2024 Q1',
        verticals: ['Service 1'],
        horizontals: ['Sector 1'],
        cells: [[{ customTexts: ['Content'], isEmpty: false }]]
      };

      const result = await service.generatePptx(matrix);
      expect(result).toBeInstanceOf(Buffer);
      expect(result.length).toBeGreaterThan(0);
    });

    it('should handle matrix with name containing special punctuation', async () => {
      const matrix: MatrixExportData = {
        name: 'Matrix: Analysis (2024)',
        verticals: ['Service'],
        horizontals: ['Sector'],
        cells: [[{ customTexts: ['Content'], isEmpty: false }]]
      };

      const result = await service.generatePptx(matrix);
      expect(result).toBeInstanceOf(Buffer);
      expect(result.length).toBeGreaterThan(0);
    });

    it('should handle custom title with special characters', async () => {
      const matrix: MatrixExportData = {
        name: 'Test Matrix',
        verticals: ['S1'],
        horizontals: ['H1'],
        cells: [[{ customTexts: ['Content'], isEmpty: false }]]
      };

      const options: ExportOptions = {
        customTitle: 'Custom & Title <2024> "Special"',
        includeMatrix: true,
        includeRoadmap: false
      };

      const result = await service.generatePptx(matrix, undefined, options);
      expect(result).toBeInstanceOf(Buffer);
      expect(result.length).toBeGreaterThan(0);
    });
  });

  describe('Roadmap generation edge cases', () => {
    const mockMatrixData: MatrixExportData = {
      name: 'Test Matrix',
      verticals: ['S1'],
      horizontals: ['H1'],
      cells: [[{ customTexts: ['Content'], isEmpty: false }]]
    };

    it('should handle roadmap with 2 quarters', async () => {
      const roadmap: RoadmapExportData = {
        quarters: ['Q1 2024', 'Q2 2024'],
        workstreams: [
          {
            name: 'Workstream 1',
            activities: [
              { name: 'Activity 1', startQuarter: 'Q1 2024', endQuarter: 'Q2 2024' }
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

    it('should handle roadmap with 3 quarters', async () => {
      const roadmap: RoadmapExportData = {
        quarters: ['Q1 2024', 'Q2 2024', 'Q3 2024'],
        workstreams: [
          {
            name: 'Workstream 1',
            activities: [
              { name: 'Activity 1', startQuarter: 'Q1 2024', endQuarter: 'Q3 2024' }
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

    it('should handle roadmap with 5 quarters', async () => {
      const roadmap: RoadmapExportData = {
        quarters: ['Q1 2024', 'Q2 2024', 'Q3 2024', 'Q4 2024', 'Q1 2025'],
        workstreams: [
          {
            name: 'Workstream 1',
            activities: [
              { name: 'Activity 1', startQuarter: 'Q1 2024', endQuarter: 'Q1 2025' }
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

    it('should handle roadmap with 2 workstreams', async () => {
      const roadmap: RoadmapExportData = {
        quarters: ['Q1 2024', 'Q2 2024', 'Q3 2024'],
        workstreams: [
          {
            name: 'Workstream 1',
            activities: [
              { name: 'Activity 1', startQuarter: 'Q1 2024', endQuarter: 'Q2 2024' }
            ]
          },
          {
            name: 'Workstream 2',
            activities: [
              { name: 'Activity 2', startQuarter: 'Q2 2024', endQuarter: 'Q3 2024' }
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

    it('should handle roadmap with 4 workstreams', async () => {
      const roadmap: RoadmapExportData = {
        quarters: ['Q1 2024', 'Q2 2024'],
        workstreams: Array(4).fill(null).map((_, i) => ({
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

    it('should handle roadmap with 6 workstreams', async () => {
      const roadmap: RoadmapExportData = {
        quarters: ['Q1 2024', 'Q2 2024', 'Q3 2024'],
        workstreams: Array(6).fill(null).map((_, i) => ({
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

    it('should handle roadmap with workstream having 2 activities', async () => {
      const roadmap: RoadmapExportData = {
        quarters: ['Q1 2024', 'Q2 2024', 'Q3 2024', 'Q4 2024'],
        workstreams: [
          {
            name: 'Workstream 1',
            activities: [
              { name: 'Activity 1', startQuarter: 'Q1 2024', endQuarter: 'Q2 2024' },
              { name: 'Activity 2', startQuarter: 'Q3 2024', endQuarter: 'Q4 2024' }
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

    it('should handle roadmap with workstream having 4 activities', async () => {
      const roadmap: RoadmapExportData = {
        quarters: ['Q1 2024', 'Q2 2024', 'Q3 2024', 'Q4 2024'],
        workstreams: [
          {
            name: 'Workstream 1',
            activities: [
              { name: 'Activity 1', startQuarter: 'Q1 2024', endQuarter: 'Q1 2024' },
              { name: 'Activity 2', startQuarter: 'Q2 2024', endQuarter: 'Q2 2024' },
              { name: 'Activity 3', startQuarter: 'Q3 2024', endQuarter: 'Q3 2024' },
              { name: 'Activity 4', startQuarter: 'Q4 2024', endQuarter: 'Q4 2024' }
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

    it('should handle roadmap with activity starting at last quarter', async () => {
      const roadmap: RoadmapExportData = {
        quarters: ['Q1 2024', 'Q2 2024', 'Q3 2024', 'Q4 2024'],
        workstreams: [
          {
            name: 'Workstream 1',
            activities: [
              { name: 'Late Activity', startQuarter: 'Q4 2024', endQuarter: 'Q4 2024' }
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

    it('should handle roadmap with activity ending at first quarter', async () => {
      const roadmap: RoadmapExportData = {
        quarters: ['Q1 2024', 'Q2 2024', 'Q3 2024'],
        workstreams: [
          {
            name: 'Workstream 1',
            activities: [
              { name: 'Early Activity', startQuarter: 'Q1 2024', endQuarter: 'Q1 2024' }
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
  });

  describe('Combined scenarios with specific configurations', () => {
    it('should handle matrix with all cells filled', async () => {
      const matrix: MatrixExportData = {
        name: 'Fully Filled Matrix',
        verticals: ['S1', 'S2', 'S3'],
        horizontals: ['H1', 'H2', 'H3'],
        cells: Array(3).fill(null).map(() =>
          Array(3).fill(null).map(() => ({
            customTexts: ['Content line 1', 'Content line 2'],
            customNote: 'Important note',
            linkedReferences: ['Ref 1'],
            linkedOfferings: ['Offer 1'],
            isEmpty: false
          }))
        )
      };

      const result = await service.generatePptx(matrix);
      expect(result).toBeInstanceOf(Buffer);
      expect(result.length).toBeGreaterThan(0);
    });

    it('should handle matrix with alternating filled and empty cells', async () => {
      const matrix: MatrixExportData = {
        name: 'Alternating Matrix',
        verticals: ['S1', 'S2', 'S3'],
        horizontals: ['H1', 'H2', 'H3'],
        cells: [
          [
            { customTexts: ['Content'], isEmpty: false },
            { customTexts: [], isEmpty: true },
            { customTexts: ['Content'], isEmpty: false }
          ],
          [
            { customTexts: [], isEmpty: true },
            { customTexts: ['Content'], isEmpty: false },
            { customTexts: [], isEmpty: true }
          ],
          [
            { customTexts: ['Content'], isEmpty: false },
            { customTexts: [], isEmpty: true },
            { customTexts: ['Content'], isEmpty: false }
          ]
        ]
      };

      const result = await service.generatePptx(matrix);
      expect(result).toBeInstanceOf(Buffer);
      expect(result.length).toBeGreaterThan(0);
    });

    it('should handle matrix with diagonal filled cells', async () => {
      const matrix: MatrixExportData = {
        name: 'Diagonal Matrix',
        verticals: ['S1', 'S2', 'S3'],
        horizontals: ['H1', 'H2', 'H3'],
        cells: [
          [
            { customTexts: ['Content 1'], isEmpty: false },
            { customTexts: [], isEmpty: true },
            { customTexts: [], isEmpty: true }
          ],
          [
            { customTexts: [], isEmpty: true },
            { customTexts: ['Content 2'], isEmpty: false },
            { customTexts: [], isEmpty: true }
          ],
          [
            { customTexts: [], isEmpty: true },
            { customTexts: [], isEmpty: true },
            { customTexts: ['Content 3'], isEmpty: false }
          ]
        ]
      };

      const result = await service.generatePptx(matrix);
      expect(result).toBeInstanceOf(Buffer);
      expect(result.length).toBeGreaterThan(0);
    });
  });

  describe('XML escaping comprehensive coverage', () => {
    it('should handle all XML special characters in matrix name', async () => {
      const matrix: MatrixExportData = {
        name: 'Test & Matrix <2024> "Special" \'Chars\'',
        verticals: ['S1'],
        horizontals: ['H1'],
        cells: [[{ customTexts: ['Content'], isEmpty: false }]]
      };

      const result = await service.generatePptx(matrix);
      expect(result).toBeInstanceOf(Buffer);
      expect(result.length).toBeGreaterThan(0);
    });

    it('should handle all XML special characters in verticals', async () => {
      const matrix: MatrixExportData = {
        name: 'Test Matrix',
        verticals: ['Service & Co <2024> "Special" \'Name\''],
        horizontals: ['H1'],
        cells: [[{ customTexts: ['Content'], isEmpty: false }]]
      };

      const result = await service.generatePptx(matrix);
      expect(result).toBeInstanceOf(Buffer);
      expect(result.length).toBeGreaterThan(0);
    });

    it('should handle all XML special characters in horizontals', async () => {
      const matrix: MatrixExportData = {
        name: 'Test Matrix',
        verticals: ['S1'],
        horizontals: ['Sector & Industry <2024> "Special" \'Name\''],
        cells: [[{ customTexts: ['Content'], isEmpty: false }]]
      };

      const result = await service.generatePptx(matrix);
      expect(result).toBeInstanceOf(Buffer);
      expect(result.length).toBeGreaterThan(0);
    });

    it('should handle all XML special characters in cell content', async () => {
      const matrix: MatrixExportData = {
        name: 'Test Matrix',
        verticals: ['S1'],
        horizontals: ['H1'],
        cells: [[{
          customTexts: ['Content & More <2024> "Special" \'Text\''],
          customNote: 'Note & More <2024> "Special" \'Text\'',
          linkedReferences: ['Ref & More <2024> "Special" \'Text\''],
          linkedOfferings: ['Offer & More <2024> "Special" \'Text\''],
          isEmpty: false
        }]]
      };

      const result = await service.generatePptx(matrix);
      expect(result).toBeInstanceOf(Buffer);
      expect(result.length).toBeGreaterThan(0);
    });

    it('should handle null text in escapeXml', async () => {
      const matrix: MatrixExportData = {
        name: 'Test Matrix',
        verticals: ['S1'],
        horizontals: ['H1'],
        cells: [[{
          customTexts: [null as any],
          customNote: null as any,
          isEmpty: true
        }]]
      };

      const result = await service.generatePptx(matrix);
      expect(result).toBeInstanceOf(Buffer);
      expect(result.length).toBeGreaterThan(0);
    });

    it('should handle undefined text in escapeXml', async () => {
      const matrix: MatrixExportData = {
        name: 'Test Matrix',
        verticals: ['S1'],
        horizontals: ['H1'],
        cells: [[{
          customTexts: [undefined as any],
          customNote: undefined as any,
          isEmpty: true
        }]]
      };

      const result = await service.generatePptx(matrix);
      expect(result).toBeInstanceOf(Buffer);
      expect(result.length).toBeGreaterThan(0);
    });
  });
});
