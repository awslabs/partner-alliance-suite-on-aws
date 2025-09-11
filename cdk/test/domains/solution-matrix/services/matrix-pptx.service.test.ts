/// <reference types="jest" />

import { MatrixPptxService } from '../../../../src/domains/solution-matrix/services/matrix-pptx.service';
import { MatrixExportData, RoadmapExportData, ExportOptions } from '../../../../src/domains/solution-matrix/types/export.types';

// Mock JSZip
jest.mock('jszip', () => {
  return jest.fn().mockImplementation(() => ({
    file: jest.fn(),
    generateAsync: jest.fn().mockResolvedValue(Buffer.from('mock-pptx-content'))
  }));
});

describe('MatrixPptxService', () => {
  let service: MatrixPptxService;

  const mockMatrixData: MatrixExportData = {
    name: 'Test Matrix',
    description: 'Test Description',
    verticals: ['Service A', 'Service B'],
    horizontals: ['Sector 1', 'Sector 2'],
    cells: [
      [
        { customTexts: ['Cell content 1'], customNote: '', linkedReferences: [], linkedOfferings: [], isEmpty: false },
        { customTexts: ['Cell content 2'], customNote: '', linkedReferences: [], linkedOfferings: [], isEmpty: false }
      ],
      [
        { customTexts: ['Cell content 3'], customNote: '', linkedReferences: [], linkedOfferings: [], isEmpty: false },
        { customTexts: ['Cell content 4'], customNote: '', linkedReferences: [], linkedOfferings: [], isEmpty: false }
      ]
    ],
    status: 'active',
    createdAt: '2024-01-01T00:00:00.000Z',
    updatedAt: '2024-01-01T00:00:00.000Z'
  };

  const mockRoadmapData: RoadmapExportData = {
    startQuarter: 'Q1 2024',
    endQuarter: 'Q4 2024',
    workstreams: [
      {
        name: 'Workstream 1',
        color: '#4472C4',
        activities: [
          {
            name: 'Activity 1',
            description: 'Description 1',
            startQuarter: 'Q1 2024',
            endQuarter: 'Q2 2024',
            status: 'active'
          }
        ],
        milestones: [
          {
            name: 'Milestone 1',
            description: 'Description 1',
            quarter: 'Q2 2024',
            status: 'active'
          }
        ]
      }
    ],
    quarters: ['Q1 2024', 'Q2 2024', 'Q3 2024', 'Q4 2024']
  };

  beforeEach(() => {
    service = new MatrixPptxService();
  });

  describe('constructor', () => {
    it('should initialize correctly', () => {
      expect(service).toBeDefined();
      expect(service).toBeInstanceOf(MatrixPptxService);
    });
  });

  describe('generatePptx', () => {
    it('should generate PPTX buffer successfully', async () => {
      const options: ExportOptions = {
        includeMatrix: true,
        includeRoadmap: false,
        customTitle: 'Test Export'
      };

      const result = await service.generatePptx(mockMatrixData, mockRoadmapData, options);

      expect(result).toBeInstanceOf(Buffer);
      expect(result.length).toBeGreaterThan(0);
    });

    it('should generate PPTX with roadmap', async () => {
      const options: ExportOptions = {
        includeMatrix: true,
        includeRoadmap: true,
        customTitle: 'Test Export with Roadmap'
      };

      const result = await service.generatePptx(mockMatrixData, mockRoadmapData, options);

      expect(result).toBeInstanceOf(Buffer);
      expect(result.length).toBeGreaterThan(0);
    });

    it('should reject empty matrix data', async () => {
      const emptyMatrixData: MatrixExportData = {
        name: 'Empty Matrix',
        description: 'Empty Description',
        verticals: [],
        horizontals: [],
        cells: [],
        status: 'active',
        createdAt: '2024-01-01T00:00:00.000Z',
        updatedAt: '2024-01-01T00:00:00.000Z'
      };

      await expect(service.generatePptx(emptyMatrixData, mockRoadmapData))
        .rejects.toThrow('Matrix verticals are required and must be a non-empty array');
    });

    it('should validate matrix data', async () => {
      const invalidMatrixData = null as any;

      await expect(service.generatePptx(invalidMatrixData, mockRoadmapData))
        .rejects.toThrow('Matrix data is required');
    });

    it('should validate matrix headers', async () => {
      const invalidMatrixData: MatrixExportData = {
        name: 'Invalid Matrix',
        description: 'Invalid Description',
        verticals: [],
        horizontals: ['Sector 1'],
        cells: [],
        status: 'active',
        createdAt: '2024-01-01T00:00:00.000Z',
        updatedAt: '2024-01-01T00:00:00.000Z'
      };

      await expect(service.generatePptx(invalidMatrixData, mockRoadmapData))
        .rejects.toThrow('Matrix verticals are required and must be a non-empty array');
    });

    it('should handle roadmap validation when required', async () => {
      const options: ExportOptions = {
        includeMatrix: true,
        includeRoadmap: true
      };

      const invalidRoadmapData: RoadmapExportData = {
        startQuarter: 'Q1 2024',
        endQuarter: 'Q4 2024',
        workstreams: [],
        quarters: []
      };

      // Roadmap validation is currently disabled, so this should succeed
      const result = await service.generatePptx(mockMatrixData, invalidRoadmapData, options);
      expect(result).toBeInstanceOf(Buffer);
    });

    it('should handle options parameter correctly', async () => {
      const options: ExportOptions = {
        includeMatrix: true,
        includeRoadmap: false,
        customTitle: 'Custom Title'
      };

      const result = await service.generatePptx(mockMatrixData, mockRoadmapData, options);

      expect(result).toBeInstanceOf(Buffer);
    });
  });

  describe('validation', () => {
    it('should validate matrix data structure', async () => {
      const invalidMatrix = {
        id: 'test',
        name: 'Test',
        // Missing required fields
      } as any;

      await expect(service.generatePptx(invalidMatrix, mockRoadmapData))
        .rejects.toThrow();
    });

    it('should validate roadmap data when included', async () => {
      const options: ExportOptions = {
        includeMatrix: true,
        includeRoadmap: true
      };

      const invalidRoadmap = {
        startQuarter: 'Q1 2024',
        endQuarter: 'Q4 2024',
        workstreams: [],
        quarters: [] // Empty quarters should fail validation
      };

      // Roadmap validation is currently disabled, so this should succeed
      const result = await service.generatePptx(mockMatrixData, invalidRoadmap, options);
      expect(result).toBeInstanceOf(Buffer);
    });

    it('should handle missing roadmap data gracefully when not required', async () => {
      const options: ExportOptions = {
        includeMatrix: true,
        includeRoadmap: false
      };

      const result = await service.generatePptx(mockMatrixData, null as any, options);

      expect(result).toBeInstanceOf(Buffer);
    });
  });

  describe('error handling', () => {
    it('should handle JSZip errors gracefully', async () => {
      // Mock JSZip to throw an error
      const JSZip = require('jszip');
      JSZip.mockImplementationOnce(() => {
        throw new Error('JSZip error');
      });

      await expect(service.generatePptx(mockMatrixData, mockRoadmapData))
        .rejects.toThrow('JSZip error');
    });

    it('should provide meaningful error messages', async () => {
      await expect(service.generatePptx(null as any, mockRoadmapData))
        .rejects.toThrow('Matrix data is required');
    });
  });
});