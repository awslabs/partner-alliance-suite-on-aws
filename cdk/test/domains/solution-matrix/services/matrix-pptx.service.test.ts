import { MatrixPptxService } from '../../../../src/domains/solution-matrix/services/matrix-pptx.service';
import type { MatrixExportData, RoadmapExportData, ExportOptions } from '../../../../src/domains/solution-matrix/types/export.types';

describe('MatrixPptxService', () => {
  let service: MatrixPptxService;

  beforeEach(() => {
    service = new MatrixPptxService();
  });

  describe('generatePptx', () => {
    const mockMatrixData: MatrixExportData = {
      name: 'Test Matrix',
      description: 'Test matrix description',
      verticals: ['Finance', 'Healthcare', 'Retail'],
      horizontals: ['Data Analytics', 'Cloud Migration', 'DevOps'],
      cells: [
        [
          { customTexts: ['Text 1'], customNote: 'Note 1', linkedReferences: [], linkedOfferings: [], isEmpty: false },
          { customTexts: [], customNote: '', linkedReferences: [], linkedOfferings: [], isEmpty: true },
          { customTexts: ['Text 3'], customNote: '', linkedReferences: ['Ref 1'], linkedOfferings: [], isEmpty: false }
        ],
        [
          { customTexts: [], customNote: '', linkedReferences: [], linkedOfferings: [], isEmpty: true },
          { customTexts: ['Text 4', 'Text 5'], customNote: 'Note 2', linkedReferences: [], linkedOfferings: ['Offer 1'], isEmpty: false },
          { customTexts: [], customNote: '', linkedReferences: [], linkedOfferings: [], isEmpty: true }
        ],
        [
          { customTexts: ['Text 6'], customNote: '', linkedReferences: [], linkedOfferings: [], isEmpty: false },
          { customTexts: [], customNote: '', linkedReferences: [], linkedOfferings: [], isEmpty: true },
          { customTexts: ['Text 7'], customNote: 'Note 3', linkedReferences: ['Ref 2'], linkedOfferings: ['Offer 2'], isEmpty: false }
        ]
      ],
      voting: {
        verticalVotes: [5, 3, 8],
        horizontalVotes: [2, 7, 4]
      },
      status: 'published',
      createdAt: '2024-01-01T00:00:00Z',
      updatedAt: '2024-01-02T00:00:00Z'
    };

    const mockRoadmapData: RoadmapExportData = {
      startQuarter: 'Q1 2024',
      endQuarter: 'Q4 2024',
      quarters: ['Q1 2024', 'Q2 2024', 'Q3 2024', 'Q4 2024'],
      workstreams: [
        {
          name: 'Data Platform',
          color: '#2196F3',
          activities: [
            {
              name: 'Setup Infrastructure',
              description: 'Setup cloud infrastructure',
              startQuarter: 'Q1 2024',
              endQuarter: 'Q2 2024',
              status: 'in-progress'
            },
            {
              name: 'Data Migration',
              description: 'Migrate existing data',
              startQuarter: 'Q3 2024',
              endQuarter: 'Q4 2024',
              status: 'planned'
            }
          ],
          milestones: [
            {
              name: 'Infrastructure Ready',
              description: 'Cloud infrastructure is ready',
              quarter: 'Q2 2024',
              status: 'planned'
            }
          ]
        },
        {
          name: 'Analytics',
          color: '#4CAF50',
          activities: [
            {
              name: 'Build Dashboards',
              description: 'Create analytics dashboards',
              startQuarter: 'Q2 2024',
              endQuarter: 'Q3 2024',
              status: 'planned'
            }
          ],
          milestones: [
            {
              name: 'Dashboards Live',
              description: 'Analytics dashboards are live',
              quarter: 'Q3 2024',
              status: 'planned'
            }
          ]
        }
      ]
    };

    it('should generate valid PPTX buffer with matrix only', async () => {
      const options: ExportOptions = {
        includeMatrix: true,
        includeRoadmap: false
      };

      const result = await service.generatePptx(mockMatrixData, undefined, options);

      expect(result).toBeInstanceOf(Buffer);
      expect(result.length).toBeGreaterThan(0);

      // Vérifier la signature ZIP
      const signature = result.subarray(0, 4);
      expect(signature.toString('hex')).toBe('504b0304');
    });

    it('should generate valid PPTX buffer with roadmap only', async () => {
      const options: ExportOptions = {
        includeMatrix: false,
        includeRoadmap: true
      };

      const result = await service.generatePptx(mockMatrixData, mockRoadmapData, options);

      expect(result).toBeInstanceOf(Buffer);
      expect(result.length).toBeGreaterThan(0);

      // Vérifier la signature ZIP
      const signature = result.subarray(0, 4);
      expect(signature.toString('hex')).toBe('504b0304');
    });

    it('should generate valid PPTX buffer with both matrix and roadmap', async () => {
      const options: ExportOptions = {
        includeMatrix: true,
        includeRoadmap: true,
        customTitle: 'Custom Export Title'
      };

      const result = await service.generatePptx(mockMatrixData, mockRoadmapData, options);

      expect(result).toBeInstanceOf(Buffer);
      expect(result.length).toBeGreaterThan(0);

      // Vérifier la signature ZIP
      const signature = result.subarray(0, 4);
      expect(signature.toString('hex')).toBe('504b0304');
    });

    it('should generate empty slide when no options are selected', async () => {
      const options: ExportOptions = {
        includeMatrix: false,
        includeRoadmap: false
      };

      const result = await service.generatePptx(mockMatrixData, undefined, options);

      expect(result).toBeInstanceOf(Buffer);
      expect(result.length).toBeGreaterThan(0);

      // Vérifier la signature ZIP
      const signature = result.subarray(0, 4);
      expect(signature.toString('hex')).toBe('504b0304');
    });

    it('should use custom title when provided', async () => {
      const customTitle = 'My Custom Matrix Title';
      const options: ExportOptions = {
        includeMatrix: true,
        includeRoadmap: false,
        customTitle: customTitle
      };

      // Le test vérifie que le service n'échoue pas avec un titre personnalisé
      const result = await service.generatePptx(mockMatrixData, undefined, options);

      expect(result).toBeInstanceOf(Buffer);
      expect(result.length).toBeGreaterThan(0);
    });
  });

  describe('validation', () => {
    it('should throw error when matrix data is missing', async () => {
      await expect(service.generatePptx(null as any))
        .rejects.toThrow('Matrix data is required');
    });

    it('should throw error when matrix name is missing', async () => {
      const invalidData = {
        name: '',
        verticals: ['A'],
        horizontals: ['B'],
        cells: [[{ customTexts: [], customNote: '', linkedReferences: [], linkedOfferings: [], isEmpty: true }]],
        status: 'draft',
        createdAt: '2024-01-01T00:00:00Z',
        updatedAt: '2024-01-01T00:00:00Z'
      } as MatrixExportData;

      await expect(service.generatePptx(invalidData))
        .rejects.toThrow('Matrix name is required and must be a string');
    });

    it('should throw error when verticals are empty', async () => {
      const invalidData = {
        name: 'Test',
        verticals: [],
        horizontals: ['B'],
        cells: [],
        status: 'draft',
        createdAt: '2024-01-01T00:00:00Z',
        updatedAt: '2024-01-01T00:00:00Z'
      } as MatrixExportData;

      await expect(service.generatePptx(invalidData))
        .rejects.toThrow('Matrix verticals are required and must be a non-empty array');
    });

    it('should throw error when horizontals are empty', async () => {
      const invalidData = {
        name: 'Test',
        verticals: ['A'],
        horizontals: [],
        cells: [],
        status: 'draft',
        createdAt: '2024-01-01T00:00:00Z',
        updatedAt: '2024-01-01T00:00:00Z'
      } as MatrixExportData;

      await expect(service.generatePptx(invalidData))
        .rejects.toThrow('Matrix horizontals are required and must be a non-empty array');
    });

    it('should throw error when cells dimensions do not match', async () => {
      const invalidData = {
        name: 'Test',
        verticals: ['A', 'B'],
        horizontals: ['X', 'Y'],
        cells: [
          [{ customTexts: [], customNote: '', linkedReferences: [], linkedOfferings: [], isEmpty: true }] // Only 1 cell instead of 2
        ],
        status: 'draft',
        createdAt: '2024-01-01T00:00:00Z',
        updatedAt: '2024-01-01T00:00:00Z'
      } as MatrixExportData;

      await expect(service.generatePptx(invalidData))
        .rejects.toThrow('Matrix cells rows count must match horizontals count');
    });

    it('should throw error when roadmap is required but missing quarters', async () => {
      const matrixData = {
        name: 'Test',
        verticals: ['A'],
        horizontals: ['B'],
        cells: [[{ customTexts: [], customNote: '', linkedReferences: [], linkedOfferings: [], isEmpty: true }]],
        status: 'draft',
        createdAt: '2024-01-01T00:00:00Z',
        updatedAt: '2024-01-01T00:00:00Z'
      } as MatrixExportData;

      const invalidRoadmapData = {
        startQuarter: 'Q1 2024',
        endQuarter: 'Q4 2024',
        quarters: [], // Empty quarters
        workstreams: []
      } as RoadmapExportData;

      const options: ExportOptions = {
        includeMatrix: false,
        includeRoadmap: true
      };

      await expect(service.generatePptx(matrixData, invalidRoadmapData, options))
        .rejects.toThrow('Roadmap quarters are required and must be a non-empty array');
    });
  });

  describe('cell content formatting', () => {
    it('should handle empty cells correctly', async () => {
      const matrixData: MatrixExportData = {
        name: 'Test Matrix',
        verticals: ['A'],
        horizontals: ['B'],
        cells: [[
          { customTexts: [], customNote: '', linkedReferences: [], linkedOfferings: [], isEmpty: true }
        ]],
        status: 'draft',
        createdAt: '2024-01-01T00:00:00Z',
        updatedAt: '2024-01-01T00:00:00Z'
      };

      const result = await service.generatePptx(matrixData);

      expect(result).toBeInstanceOf(Buffer);
      expect(result.length).toBeGreaterThan(0);
    });

    it('should handle cells with multiple content types', async () => {
      const matrixData: MatrixExportData = {
        name: 'Test Matrix',
        verticals: ['A'],
        horizontals: ['B'],
        cells: [[
          {
            customTexts: ['Custom text 1', 'Custom text 2'],
            customNote: 'Important note',
            linkedReferences: ['Ref 1', 'Ref 2'],
            linkedOfferings: ['Offer 1'],
            isEmpty: false
          }
        ]],
        status: 'draft',
        createdAt: '2024-01-01T00:00:00Z',
        updatedAt: '2024-01-01T00:00:00Z'
      };

      const result = await service.generatePptx(matrixData);

      expect(result).toBeInstanceOf(Buffer);
      expect(result.length).toBeGreaterThan(0);
    });
  });

  describe('error handling', () => {
    it('should provide detailed error messages', async () => {
      try {
        await service.generatePptx(null as any);
      } catch (error: any) {
        expect(error.message).toContain('Erreur de génération PPTX Matrix');
        expect(error.message).toContain('Matrix data is required');
      }
    });
  });
});