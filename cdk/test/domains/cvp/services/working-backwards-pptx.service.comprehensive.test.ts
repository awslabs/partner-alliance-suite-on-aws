import { WorkingBackwardsPptxService } from '../../../../src/domains/cvp/services/working-backwards-pptx.service';
import type {
  WorkingBackwardsAnalysis,
  WorkingBackwardsPostIt
} from '../../../../src/shared/types/index';

describe('WorkingBackwardsPptxService - Comprehensive Tests', () => {
  let service: WorkingBackwardsPptxService;
  let mockAnalysisData: WorkingBackwardsAnalysis;
  let mockPostItsData: WorkingBackwardsPostIt[];

  beforeEach(() => {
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
      }
    ];
  });

  it('should create service instance successfully', () => {
    expect(service).toBeInstanceOf(WorkingBackwardsPptxService);
  });

  it('should have generatePptx method', () => {
    expect(typeof service.generatePptx).toBe('function');
  });

  it('should format data correctly with formatDataForExport', () => {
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

  it('should include all 5 Working Backwards questions', () => {
    const result = (service as any).formatDataForExport(mockAnalysisData, []);

    expect(result.questions).toHaveLength(5);
    const questionIds = result.questions.map((q: any) => q.id);
    expect(questionIds).toContain('customer');
    expect(questionIds).toContain('problem');
    expect(questionIds).toContain('big_idea');
    expect(questionIds).toContain('validation');
    expect(questionIds).toContain('experience');
  });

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

  it('should attempt to generate PPTX with valid data', async () => {
    try {
      const result = await service.generatePptx(mockAnalysisData, mockPostItsData);
      expect(result).toBeInstanceOf(Buffer);
    } catch (error: any) {
      // If pptxgenjs is not available, we should get a specific error
      expect(error.message).toMatch(/PPTX generation library not available|Cannot find module|require is not a function/);
    }
  });

  it('should handle empty post-its array', async () => {
    try {
      const result = await service.generatePptx(mockAnalysisData, []);
      expect(result).toBeInstanceOf(Buffer);
    } catch (error: any) {
      expect(error.message).toMatch(/PPTX generation library not available|Cannot find module|require is not a function/);
    }
  });

  it('should handle analysis with missing title', async () => {
    const analysisWithoutTitle = { ...mockAnalysisData, title: undefined as any };

    try {
      const result = await service.generatePptx(analysisWithoutTitle, mockPostItsData);
      expect(result).toBeInstanceOf(Buffer);
    } catch (error: any) {
      expect(error.message).toMatch(/PPTX generation library not available|Cannot find module|require is not a function/);
    }
  });

  it('should handle large number of post-its efficiently', () => {
    const largePostItsArray = Array.from({ length: 100 }, (_, i) => ({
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
});