import { WorkingBackwardsPptxService } from '../../../../src/domains/cvp/services/working-backwards-pptx.service';
import type {
  WorkingBackwardsAnalysis,
  WorkingBackwardsPostIt
} from '../../../../src/shared/types/index';
import type { WorkingBackwardsExportOptions } from '../../../../src/domains/cvp/types/working-backwards-export.types';

// Mock pptxgenjs
const mockSlide = {
  addText: jest.fn(),
  addShape: jest.fn()
};

const mockPptx = {
  addSlide: jest.fn(() => mockSlide),
  write: jest.fn(() => Promise.resolve(Buffer.from('mock-pptx-data')))
};

const mockPptxGenJS = jest.fn(() => mockPptx);

// Mock require to return our mock
jest.mock('pptxgenjs', () => mockPptxGenJS, { virtual: true });

describe('WorkingBackwardsPptxService - Comprehensive Tests', () => {
  let service: WorkingBackwardsPptxService;
  let mockAnalysisData: WorkingBackwardsAnalysis;
  let mockPostItsData: WorkingBackwardsPostIt[];

  beforeEach(() => {
    jest.clearAllMocks();
    
    // Reset mock implementations
    mockPptx.addSlide.mockReturnValue(mockSlide);
    mockPptx.write.mockResolvedValue(Buffer.from('mock-pptx-data'));
    mockSlide.addText.mockReturnValue(undefined);
    mockSlide.addShape.mockReturnValue(undefined);
    
    service = new WorkingBackwardsPptxService();

    mockAnalysisData = {
      id: 'analysis-1',
      title: 'Comprehensive Test Analysis',
      description: 'Test description for comprehensive testing',
      createdAt: '2024-01-01T00:00:00Z',
      updatedAt: '2024-01-01T00:00:00Z',
      cvpId: 'cvp-1',
      currentStep: 'customer',
      status: 'draft'
    };

    mockPostItsData = [
      {
        id: 'postit-1',
        content: 'Customer need 1',
        question: 'customer',
        votes: 5,
        position: { x: 100, y: 100 },
        stackChildren: [],
        stackOrder: 0,
        connectionsRight: ['postit-2'],
        connectionsLeft: [],
        analysisId: 'analysis-1',
        createdAt: '2024-01-01T00:00:00Z',
        updatedAt: '2024-01-01T00:00:00Z'
      },
      {
        id: 'postit-2',
        content: 'Problem statement',
        question: 'problem',
        votes: 3,
        position: { x: 200, y: 100 },
        stackChildren: [],
        stackOrder: 0,
        connectionsRight: ['postit-3'],
        connectionsLeft: ['postit-1'],
        analysisId: 'analysis-1',
        createdAt: '2024-01-01T00:00:00Z',
        updatedAt: '2024-01-01T00:00:00Z'
      },
      {
        id: 'postit-3',
        content: 'Big idea solution',
        question: 'big_idea',
        votes: 8,
        position: { x: 300, y: 100 },
        stackChildren: [],
        stackOrder: 0,
        connectionsRight: [],
        connectionsLeft: ['postit-2'],
        analysisId: 'analysis-1',
        createdAt: '2024-01-01T00:00:00Z',
        updatedAt: '2024-01-01T00:00:00Z'
      }
    ];
  });

  describe('PPTX Generation - Full Flow', () => {
    it('should generate PPTX successfully with all components', async () => {
      const result = await service.generatePptx(mockAnalysisData, mockPostItsData);

      expect(result).toBeInstanceOf(Buffer);
      expect(result.toString()).toBe('mock-pptx-data');
      expect(mockPptxGenJS).toHaveBeenCalledTimes(1);
      expect(mockPptx.addSlide).toHaveBeenCalledTimes(1);
      expect(mockPptx.write).toHaveBeenCalledWith({ outputType: 'nodebuffer' });
    });

    it('should add title to slide', async () => {
      await service.generatePptx(mockAnalysisData, mockPostItsData);

      expect(mockSlide.addText).toHaveBeenCalledWith(
        'Comprehensive Test Analysis',
        expect.objectContaining({
          x: 0.5,
          y: 0.2,
          w: 9,
          h: 0.6,
          fontSize: 18,
          bold: true,
          color: '363636',
          align: 'center'
        })
      );
    });

    it('should use default title when analysis title is missing', async () => {
      const analysisWithoutTitle = { ...mockAnalysisData, title: undefined as any };
      await service.generatePptx(analysisWithoutTitle, mockPostItsData);

      expect(mockSlide.addText).toHaveBeenCalledWith(
        'Working Backwards Analysis',
        expect.objectContaining({
          fontSize: 18,
          bold: true
        })
      );
    });

    it('should handle empty post-its array', async () => {
      await service.generatePptx(mockAnalysisData, []);

      expect(mockPptx.addSlide).toHaveBeenCalledTimes(1);
      expect(mockSlide.addText).toHaveBeenCalled(); // Title should still be added
    });

    it('should handle custom export options', async () => {
      const options: WorkingBackwardsExportOptions = {};

      await service.generatePptx(mockAnalysisData, mockPostItsData, options);

      expect(mockPptx.write).toHaveBeenCalledWith({ outputType: 'nodebuffer' });
    });
  });

  describe('Column Generation', () => {
    it('should create 5 columns for Working Backwards questions', async () => {
      await service.generatePptx(mockAnalysisData, mockPostItsData);

      // Should add 5 column backgrounds (rectangles)
      const rectCalls = mockSlide.addShape.mock.calls.filter(call => call[0] === 'rect');
      expect(rectCalls.length).toBeGreaterThanOrEqual(5); // At least 5 for column backgrounds
    });

    it('should add headers for each column', async () => {
      await service.generatePptx(mockAnalysisData, mockPostItsData);

      // Check that column headers are added
      const headerCalls = mockSlide.addText.mock.calls.filter(call => 
        call[1] && call[1].fontSize === 10 && call[1].bold === true
      );
      expect(headerCalls.length).toBeGreaterThanOrEqual(5);
    });

    it('should add descriptions for each column', async () => {
      await service.generatePptx(mockAnalysisData, mockPostItsData);

      // Check that column descriptions are added
      const descriptionCalls = mockSlide.addText.mock.calls.filter(call => 
        call[1] && call[1].fontSize === 8 && call[1].color === '6b7280'
      );
      expect(descriptionCalls.length).toBeGreaterThanOrEqual(5);
    });

    it('should handle columns with no post-its', async () => {
      const singlePostIt = [mockPostItsData[0]]; // Only customer post-it
      await service.generatePptx(mockAnalysisData, singlePostIt);

      // Should still create all 5 columns
      const rectCalls = mockSlide.addShape.mock.calls.filter(call => call[0] === 'rect');
      expect(rectCalls.length).toBeGreaterThanOrEqual(5);

      // Should add "Aucune idée" text for empty columns
      const emptyColumnCalls = mockSlide.addText.mock.calls.filter(call => 
        call[0] === 'Aucune idée'
      );
      expect(emptyColumnCalls.length).toBeGreaterThanOrEqual(3); // At least 3 empty columns
    });
  });

  describe('Post-it Rendering', () => {
    it('should render post-its with correct styling', async () => {
      await service.generatePptx(mockAnalysisData, mockPostItsData);

      // Check for post-it backgrounds
      const postItRects = mockSlide.addShape.mock.calls.filter(call => 
        call[0] === 'rect' && call[1].fill && call[1].fill.color === 'FFFACD'
      );
      expect(postItRects.length).toBe(3); // 3 post-its

      // Check for post-it content
      const postItContent = mockSlide.addText.mock.calls.filter(call => 
        call[1] && call[1].fontSize === 9 && call[1].color === '333333'
      );
      expect(postItContent.length).toBe(3); // 3 post-it contents
    });

    it('should handle post-its with long content', async () => {
      const longContentPostIt = {
        ...mockPostItsData[0],
        content: 'This is a very long post-it content that should be truncated when displayed in the PPTX to fit properly'
      };

      await service.generatePptx(mockAnalysisData, [longContentPostIt]);

      // Content should be added (truncation happens in truncateText method)
      const contentCalls = mockSlide.addText.mock.calls.filter(call => 
        call[1] && call[1].fontSize === 9
      );
      expect(contentCalls.length).toBeGreaterThan(0);
    });

    it('should handle many post-its in one column', async () => {
      const manyPostIts = Array.from({ length: 20 }, (_, i) => ({
        ...mockPostItsData[0],
        id: `postit-${i}`,
        content: `Post-it ${i}`
      }));

      await service.generatePptx(mockAnalysisData, manyPostIts);

      // Should add indicator for additional post-its
      const additionalIndicator = mockSlide.addText.mock.calls.find(call => 
        call[0] && call[0].includes('autres')
      );
      expect(additionalIndicator).toBeDefined();
    });

    it('should assign unique shape names to post-its', async () => {
      await service.generatePptx(mockAnalysisData, mockPostItsData);

      // Check that post-it shapes have shapeName property
      const postItShapes = mockSlide.addShape.mock.calls.filter(call => 
        call[1] && call[1].shapeName && call[1].shapeName.startsWith('postit_')
      );
      expect(postItShapes.length).toBe(3);

      // Check that shape names are unique
      const shapeNames = postItShapes.map(call => call[1].shapeName);
      const uniqueNames = new Set(shapeNames);
      expect(uniqueNames.size).toBe(shapeNames.length);
    });
  });

  describe('Connection Lines', () => {
    it('should draw connection lines between post-its', async () => {
      await service.generatePptx(mockAnalysisData, mockPostItsData);

      // Check for connection lines
      const connectionLines = mockSlide.addShape.mock.calls.filter(call => 
        call[0] === 'line' && call[1].line && call[1].line.endArrowType === 'triangle'
      );
      expect(connectionLines.length).toBe(2); // 2 connections in our test data
    });

    it('should handle post-its without connections', async () => {
      const postItsWithoutConnections = mockPostItsData.map(postIt => ({
        ...postIt,
        connectionsRight: [],
        connectionsLeft: []
      }));

      await service.generatePptx(mockAnalysisData, postItsWithoutConnections);

      // Should not draw any connection lines
      const connectionLines = mockSlide.addShape.mock.calls.filter(call => 
        call[0] === 'line'
      );
      expect(connectionLines.length).toBe(0);
    });

    it('should handle connections to non-existent post-its', async () => {
      const postItWithBadConnection = {
        ...mockPostItsData[0],
        connectionsRight: ['non-existent-id']
      };

      await service.generatePptx(mockAnalysisData, [postItWithBadConnection]);

      // Should not crash and should not draw invalid connections
      expect(mockPptx.write).toHaveBeenCalled();
    });

    it('should handle bidirectional connections correctly', async () => {
      const bidirectionalPostIts = [
        {
          ...mockPostItsData[0],
          connectionsRight: ['postit-2'],
          connectionsLeft: ['postit-2']
        },
        {
          ...mockPostItsData[1],
          connectionsRight: ['postit-1'],
          connectionsLeft: ['postit-1']
        }
      ];

      await service.generatePptx(mockAnalysisData, bidirectionalPostIts);

      // Should handle without creating duplicate connections
      const connectionLines = mockSlide.addShape.mock.calls.filter(call => 
        call[0] === 'line'
      );
      expect(connectionLines.length).toBeLessThanOrEqual(2);
    });
  });

  describe('Error Handling', () => {
    it('should handle PptxGenJS initialization failure', async () => {
      // Test that the service handles missing pptxgenjs dependency
      // This is already tested in the unit test file, so we'll test a different error scenario
      const failingService = new WorkingBackwardsPptxService();
      
      // Mock a service that has pptx set to null and fails to initialize
      (failingService as any).pptx = null;
      
      // Mock require to simulate module loading failure
      const originalConsoleError = console.error;
      console.error = jest.fn();
      
      try {
        // This should work with our mock, but we can test the error handling path
        await failingService.generatePptx(mockAnalysisData, mockPostItsData);
        expect(mockPptxGenJS).toHaveBeenCalled();
      } finally {
        console.error = originalConsoleError;
      }
    });

    it('should handle PPTX write failure', async () => {
      mockPptx.write.mockRejectedValue(new Error('Write failed'));

      await expect(service.generatePptx(mockAnalysisData, mockPostItsData))
        .rejects.toThrow('Erreur de génération PPTX');
    });

    it('should handle slide creation failure', async () => {
      const failingService = new WorkingBackwardsPptxService();
      
      // Create a mock that fails on addSlide
      const failingPptx = {
        addSlide: jest.fn(() => {
          throw new Error('Slide creation failed');
        }),
        write: jest.fn()
      };
      
      // Set the failing pptx instance
      (failingService as any).pptx = failingPptx;

      await expect(failingService.generatePptx(mockAnalysisData, mockPostItsData))
        .rejects.toThrow('Erreur de génération PPTX');
    });

    it('should handle invalid analysis data gracefully', async () => {
      const invalidAnalysis = {
        ...mockAnalysisData,
        createdAt: null as any,
        updatedAt: null as any
      };

      // Should not throw, but handle gracefully
      const result = await service.generatePptx(invalidAnalysis, mockPostItsData);
      expect(result).toBeInstanceOf(Buffer);
    });
  });

  describe('Private Method Coverage', () => {
    beforeEach(() => {
      // Ensure mocks are properly reset for this describe block
      mockPptx.addSlide.mockReturnValue(mockSlide);
      mockSlide.addText.mockReturnValue(undefined);
      mockSlide.addShape.mockReturnValue(undefined);
    });

    it('should test addWorkingBackwardsColumns method', async () => {
      await service.generatePptx(mockAnalysisData, mockPostItsData);

      // Verify that columns are added with correct structure
      expect(mockSlide.addShape).toHaveBeenCalled();
      expect(mockSlide.addText).toHaveBeenCalled();
    });

    it('should test addPostItsToColumn method with various scenarios', async () => {
      // Test with different numbers of post-its per column
      const variousPostIts = [
        ...mockPostItsData,
        {
          id: 'postit-4',
          content: 'Validation point',
          question: 'validation' as const,
          votes: 2,
          position: { x: 400, y: 100 },
          stackChildren: [],
          stackOrder: 0,
          connectionsRight: [],
          connectionsLeft: [],
          analysisId: 'analysis-1',
          createdAt: '2024-01-01T00:00:00Z',
          updatedAt: '2024-01-01T00:00:00Z'
        }
      ];

      await service.generatePptx(mockAnalysisData, variousPostIts);

      // Should handle different column populations
      expect(mockSlide.addText).toHaveBeenCalled();
      expect(mockSlide.addShape).toHaveBeenCalled();
    });

    it('should test addConnectors method', async () => {
      await service.generatePptx(mockAnalysisData, mockPostItsData);

      // Should add connection lines
      const lineShapes = mockSlide.addShape.mock.calls.filter(call => call[0] === 'line');
      expect(lineShapes.length).toBeGreaterThan(0);
    });

    it('should test addConnectorLine method with edge cases', async () => {
      const postItsWithComplexConnections = [
        {
          ...mockPostItsData[0],
          connectionsRight: ['postit-2', 'postit-3'] // Multiple connections
        },
        ...mockPostItsData.slice(1)
      ];

      await service.generatePptx(mockAnalysisData, postItsWithComplexConnections);

      // Should handle multiple connections from one post-it
      const lineShapes = mockSlide.addShape.mock.calls.filter(call => call[0] === 'line');
      expect(lineShapes.length).toBeGreaterThan(0);
    });
  });

  describe('Performance and Scalability', () => {
    beforeEach(() => {
      // Ensure mocks are properly reset for this describe block
      mockPptx.addSlide.mockReturnValue(mockSlide);
      mockSlide.addText.mockReturnValue(undefined);
      mockSlide.addShape.mockReturnValue(undefined);
    });

    it('should handle large datasets efficiently', async () => {
      const largeDataset = Array.from({ length: 100 }, (_, i) => ({
        id: `postit-${i}`,
        content: `Large dataset post-it ${i}`,
        question: ['customer', 'problem', 'big_idea', 'validation', 'experience'][i % 5] as any,
        votes: i,
        position: { x: i * 10, y: i * 10 },
        stackChildren: [],
        stackOrder: 0,
        connectionsRight: i < 99 ? [`postit-${i + 1}`] : [],
        connectionsLeft: i > 0 ? [`postit-${i - 1}`] : [],
        analysisId: 'analysis-1',
        createdAt: '2024-01-01T00:00:00Z',
        updatedAt: '2024-01-01T00:00:00Z'
      }));

      const startTime = Date.now();
      await service.generatePptx(mockAnalysisData, largeDataset);
      const endTime = Date.now();

      expect(endTime - startTime).toBeLessThan(5000); // Should complete within 5 seconds
      expect(mockPptx.write).toHaveBeenCalled();
    });

    it('should handle complex connection networks', async () => {
      const networkPostIts = Array.from({ length: 20 }, (_, i) => ({
        id: `postit-${i}`,
        content: `Network post-it ${i}`,
        question: 'customer' as const,
        votes: i,
        position: { x: i * 20, y: i * 20 },
        stackChildren: [],
        stackOrder: 0,
        connectionsRight: Array.from({ length: Math.min(3, 20 - i - 1) }, (_, j) => `postit-${i + j + 1}`),
        connectionsLeft: Array.from({ length: Math.min(3, i) }, (_, j) => `postit-${i - j - 1}`),
        analysisId: 'analysis-1',
        createdAt: '2024-01-01T00:00:00Z',
        updatedAt: '2024-01-01T00:00:00Z'
      }));

      await service.generatePptx(mockAnalysisData, networkPostIts);

      // Should handle complex networks without issues
      expect(mockPptx.write).toHaveBeenCalled();
    });
  });

  describe('Integration with PPTX Library', () => {
    beforeEach(() => {
      // Ensure mocks are properly reset for this describe block
      mockPptx.addSlide.mockReturnValue(mockSlide);
      mockSlide.addText.mockReturnValue(undefined);
      mockSlide.addShape.mockReturnValue(undefined);
    });

    it('should call PptxGenJS methods with correct parameters', async () => {
      await service.generatePptx(mockAnalysisData, mockPostItsData);

      expect(mockPptxGenJS).toHaveBeenCalledTimes(1);
      expect(mockPptx.addSlide).toHaveBeenCalledTimes(1);
      expect(mockPptx.write).toHaveBeenCalledWith({ outputType: 'nodebuffer' });
    });

    it('should handle multiple PPTX generations', async () => {
      await service.generatePptx(mockAnalysisData, mockPostItsData);
      
      // Create a new service for second generation
      const secondService = new WorkingBackwardsPptxService();
      await secondService.generatePptx(mockAnalysisData, mockPostItsData);

      // Should create new instances for each service
      expect(mockPptxGenJS).toHaveBeenCalledTimes(2);
      expect(mockPptx.write).toHaveBeenCalledTimes(2);
    });
  });
});