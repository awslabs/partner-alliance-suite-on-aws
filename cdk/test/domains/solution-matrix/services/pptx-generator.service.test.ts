/// <reference types="jest" />

import { PptxGeneratorService } from '../../../../src/domains/solution-matrix/services/pptx-generator.service';
import { MatrixExportData, RoadmapExportData, ExportOptions } from '../../../../src/domains/solution-matrix/types/export.types';

// Mock de pptxgenjs
const mockPptxInstance = {
  defineLayout: jest.fn(),
  addSlide: jest.fn(),
  write: jest.fn(),
  author: '',
  company: '',
  subject: '',
  layout: ''
};

const mockSlide = {
  addText: jest.fn(),
  addTable: jest.fn(),
  addShape: jest.fn()
};

const mockPptxGenJS = jest.fn(() => mockPptxInstance);

// Mock du require pour pptxgenjs
jest.mock('pptxgenjs', () => mockPptxGenJS, { virtual: true });

// Mock global de require pour Node.js
const originalRequire = require;
(global as any).require = jest.fn((module: string) => {
  if (module === 'pptxgenjs') {
    return mockPptxGenJS;
  }
  return originalRequire(module);
});

// Données de test
const mockMatrixData: MatrixExportData = {
  name: 'Test Matrix',
  description: 'Test description',
  verticals: ['Vertical 1', 'Vertical 2', 'Vertical 3'],
  horizontals: ['Horizontal 1', 'Horizontal 2'],
  cells: [
    [
      {
        customTexts: ['Cell 1,1 content'],
        customNote: 'Note 1,1',
        linkedReferences: ['ref-1'],
        linkedOfferings: ['offer-1'],
        isEmpty: false
      },
      {
        customTexts: ['Cell 1,2 content'],
        linkedReferences: [],
        linkedOfferings: [],
        isEmpty: false
      },
      {
        customTexts: [],
        linkedReferences: [],
        linkedOfferings: [],
        isEmpty: true
      }
    ],
    [
      {
        customTexts: ['Cell 2,1 content'],
        linkedReferences: [],
        linkedOfferings: [],
        isEmpty: false
      },
      {
        customTexts: [],
        linkedReferences: [],
        linkedOfferings: [],
        isEmpty: true
      },
      {
        customTexts: ['Cell 2,3 content'],
        linkedReferences: [],
        linkedOfferings: [],
        isEmpty: false
      }
    ]
  ],
  status: 'published',
  createdAt: '2024-01-01T00:00:00Z',
  updatedAt: '2024-01-01T00:00:00Z'
};

const mockRoadmapData: RoadmapExportData = {
  startQuarter: 'Q1 2024',
  endQuarter: 'Q4 2024',
  quarters: ['Q1 2024', 'Q2 2024', 'Q3 2024', 'Q4 2024'],
  workstreams: [
    {
      name: 'Workstream 1',
      color: '#FF5733',
      activities: [
        {
          name: 'Activity 1',
          description: 'Test activity',
          startQuarter: 'Q1 2024',
          endQuarter: 'Q2 2024',
          status: 'in-progress'
        },
        {
          name: 'Activity 2',
          startQuarter: 'Q3 2024',
          endQuarter: 'Q4 2024',
          status: 'planned'
        }
      ],
      milestones: [
        {
          name: 'Milestone 1',
          description: 'Test milestone',
          quarter: 'Q2 2024',
          status: 'planned'
        }
      ]
    },
    {
      name: 'Workstream 2',
      color: '#33FF57',
      activities: [
        {
          name: 'Activity 3',
          startQuarter: 'Q2 2024',
          endQuarter: 'Q3 2024',
          status: 'completed'
        }
      ],
      milestones: []
    }
  ]
};

describe('PptxGeneratorService', () => {
  let service: PptxGeneratorService;

  beforeEach(() => {
    jest.clearAllMocks();
    
    // Reset mock instances
    mockPptxInstance.addSlide.mockReturnValue(mockSlide);
    mockPptxInstance.write.mockResolvedValue(Buffer.from('mock-pptx-content'));
    
    // Mock console methods to avoid noise in tests
    jest.spyOn(console, 'log').mockImplementation(() => {});
    jest.spyOn(console, 'error').mockImplementation(() => {});
    
    service = new PptxGeneratorService();
  });

  afterEach(() => {
    jest.restoreAllMocks();
  });

  describe('constructor', () => {
    it('should initialize with null pptx instance', () => {
      const newService = new PptxGeneratorService();
      expect(newService).toBeDefined();
      // pptx is private, but we can test that it doesn't throw
    });
  });

  describe('generatePptx', () => {
    it('should generate PPTX with matrix only', async () => {
      const options: ExportOptions = { includeMatrix: true, includeRoadmap: false };
      
      const result = await service.generatePptx(mockMatrixData, undefined, options);
      
      expect(result).toBeInstanceOf(Buffer);
      expect(result.toString()).toBe('mock-pptx-content');
      expect(mockPptxGenJS).toHaveBeenCalled();
      expect(mockPptxInstance.defineLayout).toHaveBeenCalledWith({
        name: 'MATRIX_LAYOUT',
        width: 10,
        height: 7.5
      });
      expect(mockPptxInstance.addSlide).toHaveBeenCalled();
      expect(mockPptxInstance.write).toHaveBeenCalledWith({ outputType: 'nodebuffer' });
    });

    it('should generate PPTX with roadmap only', async () => {
      const options: ExportOptions = { includeMatrix: false, includeRoadmap: true };
      
      const result = await service.generatePptx(mockMatrixData, mockRoadmapData, options);
      
      expect(result).toBeInstanceOf(Buffer);
      expect(mockPptxInstance.addSlide).toHaveBeenCalled();
      expect(mockSlide.addText).toHaveBeenCalled();
      expect(mockPptxInstance.write).toHaveBeenCalledWith({ outputType: 'nodebuffer' });
    });

    it('should generate PPTX with both matrix and roadmap', async () => {
      const options: ExportOptions = { includeMatrix: true, includeRoadmap: true };
      
      const result = await service.generatePptx(mockMatrixData, mockRoadmapData, options);
      
      expect(result).toBeInstanceOf(Buffer);
      expect(mockPptxInstance.addSlide).toHaveBeenCalledTimes(2); // One for matrix, one for roadmap
      expect(mockSlide.addTable).toHaveBeenCalled(); // Matrix table
      expect(mockSlide.addText).toHaveBeenCalled(); // Roadmap text
      expect(mockPptxInstance.write).toHaveBeenCalledWith({ outputType: 'nodebuffer' });
    });

    it('should use default options when not provided', async () => {
      const result = await service.generatePptx(mockMatrixData);
      
      expect(result).toBeInstanceOf(Buffer);
      expect(mockPptxInstance.addSlide).toHaveBeenCalled();
      expect(mockSlide.addTable).toHaveBeenCalled(); // Should include matrix by default
    });



    it('should handle PPTX generation error', async () => {
      mockPptxInstance.write.mockRejectedValue(new Error('Write failed'));

      await expect(service.generatePptx(mockMatrixData)).rejects.toThrow('Erreur de génération PPTX: Write failed');
    });

    it('should set presentation metadata correctly', async () => {
      await service.generatePptx(mockMatrixData);
      
      expect(mockPptxInstance.author).toBe('AWS Partner Alliance Suite');
      expect(mockPptxInstance.company).toBe('AWS Solutions');
      expect(mockPptxInstance.subject).toBe('Matrice de Solutions - Export');
      expect(mockPptxInstance.layout).toBe('MATRIX_LAYOUT');
    });
  });

  describe('matrix slide generation', () => {
    it('should generate single slide for small matrix', async () => {
      const smallMatrix = {
        ...mockMatrixData,
        verticals: ['V1', 'V2'],
        horizontals: ['H1', 'H2'],
        cells: [
          [
            { customTexts: ['Cell 1'], linkedReferences: [], linkedOfferings: [], isEmpty: false },
            { customTexts: ['Cell 2'], linkedReferences: [], linkedOfferings: [], isEmpty: false }
          ],
          [
            { customTexts: ['Cell 3'], linkedReferences: [], linkedOfferings: [], isEmpty: false },
            { customTexts: ['Cell 4'], linkedReferences: [], linkedOfferings: [], isEmpty: false }
          ]
        ]
      };

      await service.generatePptx(smallMatrix);
      
      expect(mockPptxInstance.addSlide).toHaveBeenCalledTimes(1);
      expect(mockSlide.addTable).toHaveBeenCalled();
    });

    it('should generate multiple slides for large matrix', async () => {
      const largeMatrix = {
        ...mockMatrixData,
        verticals: Array(10).fill(null).map((_, i) => `Vertical ${i + 1}`),
        horizontals: Array(10).fill(null).map((_, i) => `Horizontal ${i + 1}`),
        cells: Array(10).fill(null).map(() => 
          Array(10).fill(null).map(() => ({
            customTexts: ['Content'],
            linkedReferences: [],
            linkedOfferings: [],
            isEmpty: false
          }))
        )
      };

      await service.generatePptx(largeMatrix);
      
      // Should create multiple slides for large matrix
      expect(mockPptxInstance.addSlide).toHaveBeenCalledTimes(4); // 2x2 grid of slides
    });

    it('should format cell content correctly', async () => {
      const matrixWithVariedContent = {
        ...mockMatrixData,
        cells: [
          [
            {
              customTexts: ['Text 1', 'Text 2'],
              customNote: 'Important note',
              linkedReferences: ['ref-1', 'ref-2'],
              linkedOfferings: ['offer-1'],
              isEmpty: false
            },
            {
              customTexts: [],
              linkedReferences: [],
              linkedOfferings: [],
              isEmpty: true
            }
          ]
        ]
      };

      await service.generatePptx(matrixWithVariedContent);
      
      expect(mockSlide.addTable).toHaveBeenCalled();
      const tableCall = mockSlide.addTable.mock.calls[0];
      const tableData = tableCall[0];
      
      // Check that table data includes formatted content
      expect(tableData).toBeDefined();
      expect(Array.isArray(tableData)).toBe(true);
      expect(tableData.length).toBeGreaterThan(1); // Header + data rows
    });

    it('should add slide title with matrix name', async () => {
      await service.generatePptx(mockMatrixData);
      
      expect(mockSlide.addText).toHaveBeenCalledWith(
        expect.stringContaining('Test Matrix'),
        expect.objectContaining({
          fontSize: expect.any(Number),
          bold: true
        })
      );
    });

    it('should calculate appropriate font size based on matrix size', async () => {
      const largeMatrix = {
        ...mockMatrixData,
        verticals: Array(8).fill(null).map((_, i) => `V${i + 1}`),
        horizontals: Array(10).fill(null).map((_, i) => `H${i + 1}`)
      };

      await service.generatePptx(largeMatrix);
      
      expect(mockSlide.addTable).toHaveBeenCalled();
      const tableCall = mockSlide.addTable.mock.calls[0];
      const tableOptions = tableCall[1];
      
      // Font size should be adjusted for large matrices
      expect(tableOptions.fontSize).toBeLessThanOrEqual(10);
      expect(tableOptions.fontSize).toBeGreaterThanOrEqual(6);
    });
  });

  describe('roadmap slide generation', () => {
    it('should generate roadmap slide with timeline', async () => {
      const options: ExportOptions = { includeMatrix: false, includeRoadmap: true };
      
      await service.generatePptx(mockMatrixData, mockRoadmapData, options);
      
      expect(mockSlide.addText).toHaveBeenCalledWith(
        expect.stringContaining('Q1 2024 - Q4 2024'),
        expect.any(Object)
      );
    });

    it('should add workstreams to roadmap slide', async () => {
      const options: ExportOptions = { includeMatrix: false, includeRoadmap: true };
      
      await service.generatePptx(mockMatrixData, mockRoadmapData, options);
      
      // Should add text for each workstream
      expect(mockSlide.addText).toHaveBeenCalledWith(
        expect.stringContaining('Workstream 1'),
        expect.any(Object)
      );
      expect(mockSlide.addText).toHaveBeenCalledWith(
        expect.stringContaining('Workstream 2'),
        expect.any(Object)
      );
    });

    it('should add activities as shapes on timeline', async () => {
      const options: ExportOptions = { includeMatrix: false, includeRoadmap: true };
      
      await service.generatePptx(mockMatrixData, mockRoadmapData, options);
      
      // Should add shapes for activities
      expect(mockSlide.addShape).toHaveBeenCalledWith(
        'rect',
        expect.objectContaining({
          fill: expect.objectContaining({
            color: expect.any(String)
          })
        })
      );
    });

    it('should add milestones as shapes on timeline', async () => {
      const options: ExportOptions = { includeMatrix: false, includeRoadmap: true };
      
      await service.generatePptx(mockMatrixData, mockRoadmapData, options);
      
      // Should add shapes for milestones (could be rectangles or ellipses)
      expect(mockSlide.addShape).toHaveBeenCalledWith(
        expect.any(String), // Shape type (rect, ellipse, etc.)
        expect.objectContaining({
          fill: expect.objectContaining({
            color: expect.any(String)
          })
        })
      );
    });

    it('should add roadmap legend', async () => {
      const options: ExportOptions = { includeMatrix: false, includeRoadmap: true };
      
      await service.generatePptx(mockMatrixData, mockRoadmapData, options);
      
      // Should add legend text
      expect(mockSlide.addText).toHaveBeenCalledWith(
        'Statuts :',
        expect.any(Object)
      );
    });

    it('should handle roadmap with no workstreams', async () => {
      const emptyRoadmap = {
        ...mockRoadmapData,
        workstreams: []
      };
      const options: ExportOptions = { includeMatrix: false, includeRoadmap: true };
      
      await service.generatePptx(mockMatrixData, emptyRoadmap, options);
      
      expect(mockSlide.addText).toHaveBeenCalled(); // Should still add title
    });
  });

  describe('utility methods', () => {
    it('should truncate long text correctly', async () => {
      const matrixWithLongText = {
        ...mockMatrixData,
        verticals: ['This is a very long vertical header that should be truncated'],
        horizontals: ['This is a very long horizontal header that should also be truncated']
      };

      await service.generatePptx(matrixWithLongText);
      
      expect(mockSlide.addTable).toHaveBeenCalled();
      const tableCall = mockSlide.addTable.mock.calls[0];
      const tableData = tableCall[0];
      
      // Check that headers are truncated
      const headerRow = tableData[0];
      expect(headerRow[1]).toMatch(/\.\.\.$/); // Should end with ...
    });

    it('should format cell content with custom texts', async () => {
      const matrixWithContent = {
        ...mockMatrixData,
        cells: [
          [
            {
              customTexts: ['First text', 'Second text'],
              customNote: 'Note',
              linkedReferences: [],
              linkedOfferings: [],
              isEmpty: false
            }
          ]
        ]
      };

      await service.generatePptx(matrixWithContent);
      
      expect(mockSlide.addTable).toHaveBeenCalled();
    });

    it('should handle empty cells correctly', async () => {
      const matrixWithEmptyCells = {
        ...mockMatrixData,
        cells: [
          [
            {
              customTexts: [],
              linkedReferences: [],
              linkedOfferings: [],
              isEmpty: true
            }
          ]
        ]
      };

      await service.generatePptx(matrixWithEmptyCells);
      
      expect(mockSlide.addTable).toHaveBeenCalled();
      const tableCall = mockSlide.addTable.mock.calls[0];
      const tableData = tableCall[0];
      
      // Empty cell should have empty or minimal content
      expect(tableData[1][1]).toBe(''); // First data cell should be empty
    });

    it('should calculate column widths appropriately', async () => {
      await service.generatePptx(mockMatrixData);
      
      expect(mockSlide.addTable).toHaveBeenCalled();
      const tableCall = mockSlide.addTable.mock.calls[0];
      const tableOptions = tableCall[1];
      
      expect(tableOptions.colW).toBeDefined();
      expect(Array.isArray(tableOptions.colW)).toBe(true);
    });

    it('should calculate row heights appropriately', async () => {
      await service.generatePptx(mockMatrixData);
      
      expect(mockSlide.addTable).toHaveBeenCalled();
      const tableCall = mockSlide.addTable.mock.calls[0];
      const tableOptions = tableCall[1];
      
      expect(tableOptions.rowH).toBeDefined();
      expect(Array.isArray(tableOptions.rowH)).toBe(true);
    });
  });

  describe('error handling', () => {
    it('should handle missing matrix data gracefully', async () => {
      const invalidMatrix = null as any;
      
      await expect(service.generatePptx(invalidMatrix)).rejects.toThrow();
    });

    it('should handle PptxGenJS write failure', async () => {
      mockPptxInstance.write.mockRejectedValue(new Error('Buffer generation failed'));
      
      await expect(service.generatePptx(mockMatrixData)).rejects.toThrow('Erreur de génération PPTX: Buffer generation failed');
    });

    it('should handle slide creation failure', async () => {
      mockPptxInstance.addSlide.mockImplementation(() => {
        throw new Error('Slide creation failed');
      });
      
      await expect(service.generatePptx(mockMatrixData)).rejects.toThrow('Erreur de génération PPTX: Slide creation failed');
    });
  });
});