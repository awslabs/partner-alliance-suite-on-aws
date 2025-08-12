import { WorkingBackwardsPptxService } from '../../../../src/domains/cvp/services/working-backwards-pptx.service';
import type {
  WorkingBackwardsAnalysis,
  WorkingBackwardsPostIt
} from '../../../../src/shared/types/index';
import type { WorkingBackwardsExportOptions } from '../../../../src/domains/cvp/types/working-backwards-export.types';

describe('WorkingBackwardsPptxService - Unit Tests', () => {
  let service: WorkingBackwardsPptxService;
  let mockAnalysisData: WorkingBackwardsAnalysis;
  let mockPostItsData: WorkingBackwardsPostIt[];

  beforeEach(() => {
    service = new WorkingBackwardsPptxService();

    mockAnalysisData = {
      id: 'analysis-1',
      title: 'Test Working Backwards Analysis',
      description: 'Test description',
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
        connectionsRight: [],
        connectionsLeft: ['postit-1'],
        analysisId: 'analysis-1',
        createdAt: '2024-01-01T00:00:00Z',
        updatedAt: '2024-01-01T00:00:00Z'
      }
    ];
  });

  describe('Service structure', () => {
    it('should be a class that can be instantiated', () => {
      expect(() => new WorkingBackwardsPptxService()).not.toThrow();
    });

    it('should have generatePptx method', () => {
      expect(typeof service.generatePptx).toBe('function');
    });

    it('should be properly exported', () => {
      expect(WorkingBackwardsPptxService).toBeDefined();
      expect(typeof WorkingBackwardsPptxService).toBe('function');
    });

    it('should initialize with null pptx instance', () => {
      expect((service as any).pptx).toBeNull();
    });
  });

  describe('Method signatures', () => {
    it('should have correct method signature for generatePptx', () => {
      expect(service.generatePptx).toBeDefined();
      expect(typeof service.generatePptx).toBe('function');
      expect(service.generatePptx.length).toBe(2); // analysisData, postItsData (options is optional with default)
    });
  });

  describe('formatDataForExport', () => {
    it('should format data correctly with all questions', () => {
      const result = (service as any).formatDataForExport(mockAnalysisData, mockPostItsData);

      expect(result).toEqual({
        title: mockAnalysisData.title,
        description: mockAnalysisData.description,
        questions: expect.arrayContaining([
          expect.objectContaining({
            id: 'customer',
            label: expect.any(String),
            description: expect.any(String),
            postIts: expect.arrayContaining([
              expect.objectContaining({
                id: 'postit-1',
                content: 'Customer need 1',
                votes: 5
              })
            ])
          })
        ]),
        connections: [],
        createdAt: mockAnalysisData.createdAt,
        updatedAt: mockAnalysisData.updatedAt
      });
    });

    it('should filter out stacked post-its', () => {
      const postItsWithStack = [
        ...mockPostItsData,
        {
          id: 'postit-3',
          content: 'Stacked post-it',
          question: 'customer' as const,
          votes: 1,
          position: { x: 100, y: 120 },
          stackChildren: [],
          stackOrder: 0,
          stackParentId: 'postit-1',
          connectionsRight: [],
          connectionsLeft: [],
          analysisId: 'analysis-1',
          createdAt: '2024-01-01T00:00:00Z',
          updatedAt: '2024-01-01T00:00:00Z'
        }
      ];

      const result = (service as any).formatDataForExport(mockAnalysisData, postItsWithStack);
      
      const customerQuestion = result.questions.find((q: any) => q.id === 'customer');
      expect(customerQuestion.postIts).toHaveLength(1);
      expect(customerQuestion.postIts[0].id).toBe('postit-1');
    });

    it('should handle empty post-its array', () => {
      const result = (service as any).formatDataForExport(mockAnalysisData, []);

      expect(result.questions).toHaveLength(5); // All 5 Working Backwards questions
      result.questions.forEach((question: any) => {
        expect(question.postIts).toHaveLength(0);
      });
    });

    it('should include all Working Backwards questions', () => {
      const result = (service as any).formatDataForExport(mockAnalysisData, []);

      const questionIds = result.questions.map((q: any) => q.id);
      expect(questionIds).toContain('customer');
      expect(questionIds).toContain('problem');
      expect(questionIds).toContain('big_idea');
      expect(questionIds).toContain('validation');
      expect(questionIds).toContain('experience');
    });

    it('should preserve post-it connections', () => {
      const result = (service as any).formatDataForExport(mockAnalysisData, mockPostItsData);
      
      const customerQuestion = result.questions.find((q: any) => q.id === 'customer');
      const customerPostIt = customerQuestion.postIts[0];
      
      expect(customerPostIt.connectionsRight).toEqual(['postit-2']);
      expect(customerPostIt.connectionsLeft).toEqual([]);
    });
  });

  describe('truncateText', () => {
    it('should truncate long text correctly', () => {
      const longText = 'This is a very long text that should be truncated';
      const result = (service as any).truncateText(longText, 20);
      
      expect(result).toBe('This is a very lo...');
      expect(result.length).toBe(20);
    });

    it('should not truncate short text', () => {
      const shortText = 'Short text';
      const result = (service as any).truncateText(shortText, 20);
      
      expect(result).toBe('Short text');
    });

    it('should handle empty text', () => {
      const result = (service as any).truncateText('', 20);
      expect(result).toBe('');
    });

    it('should handle null text', () => {
      const result = (service as any).truncateText(null, 20);
      expect(result).toBe('');
    });

    it('should handle undefined text', () => {
      const result = (service as any).truncateText(undefined, 20);
      expect(result).toBe('');
    });

    it('should handle text exactly at max length', () => {
      const exactText = '12345678901234567890';
      const result = (service as any).truncateText(exactText, 20);
      
      expect(result).toBe('12345678901234567890');
    });

    it('should handle very short max length', () => {
      const text = 'Hello World';
      const result = (service as any).truncateText(text, 5);
      
      expect(result).toBe('He...');
      expect(result.length).toBe(5);
    });
  });

  describe('Error handling scenarios', () => {
    it('should handle generatePptx with missing pptxgenjs dependency', async () => {
      // Since pptxgenjs might actually be available in the test environment,
      // we'll test that the service can handle the case gracefully
      try {
        const result = await service.generatePptx(mockAnalysisData, mockPostItsData);
        // If it succeeds, it should return a Buffer
        expect(result).toBeInstanceOf(Buffer);
      } catch (error: any) {
        // If it fails, it should be due to missing pptxgenjs or similar
        expect(error.message).toMatch(/PPTX generation library not available|Cannot find module|require is not a function/);
      }
    });

    it('should handle generatePptx with invalid analysis data', async () => {
      const invalidAnalysis = null as any;
      
      await expect(service.generatePptx(invalidAnalysis, mockPostItsData))
        .rejects.toThrow();
    });

    it('should handle generatePptx with invalid post-its data', async () => {
      const invalidPostIts = null as any;
      
      await expect(service.generatePptx(mockAnalysisData, invalidPostIts))
        .rejects.toThrow();
    });
  });

  describe('Data validation', () => {
    it('should handle analysis with missing title', () => {
      const analysisWithoutTitle = { ...mockAnalysisData, title: undefined as any };
      const result = (service as any).formatDataForExport(analysisWithoutTitle, mockPostItsData);
      
      expect(result.title).toBeUndefined();
    });

    it('should handle analysis with missing description', () => {
      const analysisWithoutDescription = { ...mockAnalysisData, description: undefined as any };
      const result = (service as any).formatDataForExport(analysisWithoutDescription, mockPostItsData);
      
      expect(result.description).toBeUndefined();
    });

    it('should handle post-its with missing connections', () => {
      const postItsWithoutConnections = mockPostItsData.map(postIt => ({
        ...postIt,
        connectionsRight: undefined as any,
        connectionsLeft: undefined as any
      }));

      const result = (service as any).formatDataForExport(mockAnalysisData, postItsWithoutConnections);
      
      const customerQuestion = result.questions.find((q: any) => q.id === 'customer');
      const customerPostIt = customerQuestion.postIts[0];
      
      expect(customerPostIt.connectionsRight).toEqual([]);
      expect(customerPostIt.connectionsLeft).toEqual([]);
    });

    it('should handle post-its with empty content', () => {
      const postItsWithEmptyContent = [
        {
          ...mockPostItsData[0],
          content: ''
        }
      ];

      const result = (service as any).formatDataForExport(mockAnalysisData, postItsWithEmptyContent);
      
      const customerQuestion = result.questions.find((q: any) => q.id === 'customer');
      const customerPostIt = customerQuestion.postIts[0];
      
      expect(customerPostIt.content).toBe('');
    });
  });

  describe('Performance considerations', () => {
    it('should handle large number of post-its efficiently', () => {
      const largePostItsArray = Array.from({ length: 1000 }, (_, i) => ({
        id: `postit-${i}`,
        content: `Post-it content ${i}`,
        question: ['customer', 'problem', 'big_idea', 'validation', 'experience'][i % 5] as any,
        votes: i,
        position: { x: i * 10, y: i * 10 },
        stackChildren: [],
        stackOrder: 0,
        connectionsRight: [],
        connectionsLeft: [],
        analysisId: 'analysis-1',
        createdAt: '2024-01-01T00:00:00Z',
        updatedAt: '2024-01-01T00:00:00Z'
      }));

      const startTime = Date.now();
      const result = (service as any).formatDataForExport(mockAnalysisData, largePostItsArray);
      const endTime = Date.now();

      expect(result).toBeDefined();
      expect(endTime - startTime).toBeLessThan(1000); // Should complete within 1 second
    });

    it('should handle complex connection networks', () => {
      const complexPostIts = Array.from({ length: 50 }, (_, i) => ({
        id: `postit-${i}`,
        content: `Post-it ${i}`,
        question: 'customer' as const,
        votes: i,
        position: { x: i * 20, y: i * 20 },
        stackChildren: [],
        stackOrder: 0,
        connectionsRight: i < 49 ? [`postit-${i + 1}`] : [],
        connectionsLeft: i > 0 ? [`postit-${i - 1}`] : [],
        analysisId: 'analysis-1',
        createdAt: '2024-01-01T00:00:00Z',
        updatedAt: '2024-01-01T00:00:00Z'
      }));

      const result = (service as any).formatDataForExport(mockAnalysisData, complexPostIts);
      
      const customerQuestion = result.questions.find((q: any) => q.id === 'customer');
      expect(customerQuestion.postIts).toHaveLength(50);
      
      // Verify connections are preserved
      const firstPostIt = customerQuestion.postIts.find((p: any) => p.id === 'postit-0');
      const lastPostIt = customerQuestion.postIts.find((p: any) => p.id === 'postit-49');
      
      expect(firstPostIt.connectionsRight).toEqual(['postit-1']);
      expect(firstPostIt.connectionsLeft).toEqual([]);
      expect(lastPostIt.connectionsRight).toEqual([]);
      expect(lastPostIt.connectionsLeft).toEqual(['postit-48']);
    });
  });

  describe('Edge cases', () => {
    it('should handle post-its with special characters in content', () => {
      const specialCharsPostIt = {
        ...mockPostItsData[0],
        content: 'Content with special chars: @#$%^&*()[]{}|\\:";\'<>?,./`~'
      };

      const result = (service as any).formatDataForExport(mockAnalysisData, [specialCharsPostIt]);
      
      const customerQuestion = result.questions.find((q: any) => q.id === 'customer');
      const postIt = customerQuestion.postIts[0];
      
      expect(postIt.content).toBe('Content with special chars: @#$%^&*()[]{}|\\:";\'<>?,./`~');
    });

    it('should handle post-its with very long content', () => {
      const longContent = 'A'.repeat(10000);
      const longContentPostIt = {
        ...mockPostItsData[0],
        content: longContent
      };

      const result = (service as any).formatDataForExport(mockAnalysisData, [longContentPostIt]);
      
      const customerQuestion = result.questions.find((q: any) => q.id === 'customer');
      const postIt = customerQuestion.postIts[0];
      
      expect(postIt.content).toBe(longContent);
    });

    it('should handle post-its with negative votes', () => {
      const negativeVotesPostIt = {
        ...mockPostItsData[0],
        votes: -5
      };

      const result = (service as any).formatDataForExport(mockAnalysisData, [negativeVotesPostIt]);
      
      const customerQuestion = result.questions.find((q: any) => q.id === 'customer');
      const postIt = customerQuestion.postIts[0];
      
      expect(postIt.votes).toBe(-5);
    });

    it('should handle post-its with extreme position values', () => {
      const extremePositionPostIt = {
        ...mockPostItsData[0],
        position: { x: -999999, y: 999999 }
      };

      const result = (service as any).formatDataForExport(mockAnalysisData, [extremePositionPostIt]);
      
      const customerQuestion = result.questions.find((q: any) => q.id === 'customer');
      const postIt = customerQuestion.postIts[0];
      
      expect(postIt.position).toEqual({ x: -999999, y: 999999 });
    });
  });
});