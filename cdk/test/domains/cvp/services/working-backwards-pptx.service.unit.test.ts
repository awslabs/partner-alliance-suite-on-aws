/// <reference types="jest" />

import { WorkingBackwardsPptxService } from '../../../../src/domains/cvp/services/working-backwards-pptx.service';
import type { WorkingBackwardsAnalysis, WorkingBackwardsPostIt, WorkingBackwardsQuestion } from '../../../../src/shared/types/index';

// Mock JSZip
import { beforeEach, describe, expect, it, test, vi } from 'vitest';

vi.mock('jszip', () => {
  return vi.fn().mockImplementation(() => ({
    file: vi.fn(),
    generateAsync: vi.fn().mockResolvedValue(Buffer.from('mock-pptx-content'))
  }));
});

describe('WorkingBackwardsPptxService - Unit Tests', () => {
  let service: WorkingBackwardsPptxService;

  const mockAnalysisData: WorkingBackwardsAnalysis = {
    id: 'analysis-1',
    title: 'Test Analysis',
    description: 'Test Description',
    cvpId: 'cvp-1',
    currentStep: 'customer',
    status: 'draft',
    createdAt: '2024-01-01T00:00:00.000Z',
    updatedAt: '2024-01-01T00:00:00.000Z',
    createdBy: 'test-user'
  };

  const mockPostItsData: WorkingBackwardsPostIt[] = [
    {
      id: 'postit-1',
      content: 'Test content 1',
      question: 'customer',
      votes: 3,
      position: { x: 100, y: 100 },
      analysisId: 'analysis-1',
      connections: [],
      connectionsRight: [],
      createdAt: '2024-01-01T00:00:00.000Z',
      updatedAt: '2024-01-01T00:00:00.000Z',
      createdBy: 'test-user'
    }
  ];

  beforeEach(() => {
    service = new WorkingBackwardsPptxService();
  });

  describe('Service structure', () => {
    it('should create service instance', () => {
      expect(service).toBeDefined();
      expect(service).toBeInstanceOf(WorkingBackwardsPptxService);
      expect(typeof WorkingBackwardsPptxService).toBe('function');
    });

    it('should initialize correctly', () => {
      expect(service).toBeDefined();
      expect(typeof service.generatePptx).toBe('function');
    });
  });

  describe('Method signatures', () => {
    it('should have correct method signature for generatePptx', () => {
      expect(service.generatePptx).toBeDefined();
      expect(typeof service.generatePptx).toBe('function');
      expect(service.generatePptx.length).toBe(2); // analysisData, postItsData (options is optional with default)
    });
  });

  describe('generatePptx', () => {
    it('should generate PPTX buffer successfully', async () => {
      const result = await service.generatePptx(mockAnalysisData, mockPostItsData);
      
      expect(result).toBeInstanceOf(Buffer);
      expect(result.length).toBeGreaterThan(0);
    });

    it('should handle empty post-its array', async () => {
      const result = await service.generatePptx(mockAnalysisData, []);
      
      expect(result).toBeInstanceOf(Buffer);
      expect(result.length).toBeGreaterThan(0);
    });

    it('should validate analysis data', async () => {
      await expect(service.generatePptx(null as any, mockPostItsData))
        .rejects.toThrow('Analysis data is required');
    });

    it('should validate analysis title', async () => {
      const invalidAnalysis = { ...mockAnalysisData, title: '' };
      await expect(service.generatePptx(invalidAnalysis, mockPostItsData))
        .rejects.toThrow('Analysis title is required and must be a string');
    });

    it('should validate post-its data', async () => {
      await expect(service.generatePptx(mockAnalysisData, null as any))
        .rejects.toThrow('Post-its data must be an array');
    });
  });

  describe('Data validation', () => {
    it('should handle analysis with missing title', async () => {
      const analysisWithoutTitle = { ...mockAnalysisData, title: undefined as any };
      await expect(service.generatePptx(analysisWithoutTitle, mockPostItsData))
        .rejects.toThrow('Analysis title is required and must be a string');
    });

    it('should handle analysis with missing description', async () => {
      const analysisWithoutDescription = { ...mockAnalysisData, description: undefined as any };
      // Should not throw - description is optional
      const result = await service.generatePptx(analysisWithoutDescription, mockPostItsData);
      expect(result).toBeInstanceOf(Buffer);
    });

    it('should handle post-its with missing connections', async () => {
      const postItsWithoutConnections = mockPostItsData.map(postIt => ({
        ...postIt,
        connections: undefined as any,
        connectionsRight: undefined as any
      }));

      const result = await service.generatePptx(mockAnalysisData, postItsWithoutConnections);
      expect(result).toBeInstanceOf(Buffer);
    });

    it('should handle post-its with empty content', async () => {
      const postItsWithEmptyContent = [
        {
          ...mockPostItsData[0],
          content: ''
        }
      ];

      await expect(service.generatePptx(mockAnalysisData, postItsWithEmptyContent))
        .rejects.toThrow('Post-it at index 0 must have valid content');
    });
  });

  describe('Performance considerations', () => {
    it('should handle large number of post-its efficiently', async () => {
      const largePostItsArray = Array.from({ length: 100 }, (_, i) => ({
        ...mockPostItsData[0],
        id: `postit-${i}`,
        content: `Test content ${i}`,
        position: { x: i * 10, y: i * 10 }
      }));

      const startTime = Date.now();
      const result = await service.generatePptx(mockAnalysisData, largePostItsArray);
      const endTime = Date.now();

      expect(result).toBeDefined();
      expect(result).toBeInstanceOf(Buffer);
      expect(endTime - startTime).toBeLessThan(5000); // Should complete within 5 seconds
    });

    it('should handle complex connection networks', async () => {
      const complexPostIts = Array.from({ length: 50 }, (_, i) => ({
        ...mockPostItsData[0],
        id: `postit-${i}`,
        content: `Content ${i}`,
        question: (['customer', 'problem', 'big_idea', 'validation', 'experience'] as WorkingBackwardsQuestion[])[i % 5],
        connectionsRight: i < 25 ? [`postit-${i + 25}`] : []
      }));

      const result = await service.generatePptx(mockAnalysisData, complexPostIts);
      expect(result).toBeInstanceOf(Buffer);
    });
  });

  describe('Edge cases', () => {
    it('should handle post-its with special characters in content', async () => {
      const specialCharsPostIt = {
        ...mockPostItsData[0],
        content: 'Content with special chars: <>&"\'àéèùç'
      };

      const result = await service.generatePptx(mockAnalysisData, [specialCharsPostIt]);
      expect(result).toBeInstanceOf(Buffer);
    });

    it('should handle post-its with very long content', async () => {
      const longContentPostIt = {
        ...mockPostItsData[0],
        content: 'A'.repeat(1000)
      };

      const result = await service.generatePptx(mockAnalysisData, [longContentPostIt]);
      expect(result).toBeInstanceOf(Buffer);
    });

    it('should handle post-its with negative votes', async () => {
      const negativeVotesPostIt = {
        ...mockPostItsData[0],
        votes: -1
      };

      await expect(service.generatePptx(mockAnalysisData, [negativeVotesPostIt]))
        .rejects.toThrow('Post-it at index 0 must have valid votes (non-negative number)');
    });

    it('should handle post-its with extreme position values', async () => {
      const extremePositionPostIt = {
        ...mockPostItsData[0],
        position: { x: 999999, y: 999999 }
      };

      const result = await service.generatePptx(mockAnalysisData, [extremePositionPostIt]);
      expect(result).toBeInstanceOf(Buffer);
    });
  });
});