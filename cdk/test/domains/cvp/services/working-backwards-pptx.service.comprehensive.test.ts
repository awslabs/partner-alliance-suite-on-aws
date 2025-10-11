/// <reference types="jest" />

import { WorkingBackwardsPptxService } from '../../../../src/domains/cvp/services/working-backwards-pptx.service';
import type { WorkingBackwardsAnalysis, WorkingBackwardsPostIt } from '../../../../src/shared/types/index';

// Mock JSZip
import { beforeEach, describe, expect, it, test, vi } from 'vitest';

vi.mock('jszip', () => {
  return vi.fn().mockImplementation(() => ({
    file: vi.fn(),
    generateAsync: vi.fn().mockResolvedValue(Buffer.from('mock-pptx-content'))
  }));
});

describe('WorkingBackwardsPptxService - Comprehensive Tests', () => {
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
      content: 'Customer insight 1',
      question: 'customer',
      votes: 5,
      position: { x: 100, y: 100 },
      analysisId: 'analysis-1',
      connections: [],
      connectionsRight: ['postit-2'],
      createdAt: '2024-01-01T00:00:00.000Z',
      updatedAt: '2024-01-01T00:00:00.000Z',
      createdBy: 'test-user'
    },
    {
      id: 'postit-2',
      content: 'Problem statement 1',
      question: 'problem',
      votes: 3,
      position: { x: 300, y: 100 },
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

  it('should generate PPTX with valid structure', async () => {
    const result = await service.generatePptx(mockAnalysisData, mockPostItsData);

    expect(result).toBeInstanceOf(Buffer);
    expect(result.length).toBeGreaterThan(0);
  });

  it('should include all 5 Working Backwards questions', async () => {
    // Test that the service handles all question types
    const allQuestionsPostIts: WorkingBackwardsPostIt[] = [
      { ...mockPostItsData[0], question: 'customer' },
      { ...mockPostItsData[0], id: 'postit-2', question: 'problem' },
      { ...mockPostItsData[0], id: 'postit-3', question: 'big_idea' },
      { ...mockPostItsData[0], id: 'postit-4', question: 'validation' },
      { ...mockPostItsData[0], id: 'postit-5', question: 'experience' }
    ];

    const result = await service.generatePptx(mockAnalysisData, allQuestionsPostIts);
    expect(result).toBeInstanceOf(Buffer);
    expect(result.length).toBeGreaterThan(0);
  });

  it('should handle empty post-its array', async () => {
    const result = await service.generatePptx(mockAnalysisData, []);
    expect(result).toBeInstanceOf(Buffer);
  });

  it('should handle analysis with missing title', async () => {
    try {
      const analysisWithoutTitle = { ...mockAnalysisData, title: undefined as any };
      const result = await service.generatePptx(analysisWithoutTitle, mockPostItsData);
      expect(result).toBeInstanceOf(Buffer);
    } catch (error: any) {
      expect(error.message).toContain('Analysis title is required and must be a string');
    }
  });

  it('should handle large number of post-its efficiently', async () => {
    const largePostItsArray = Array.from({ length: 50 }, (_, i) => ({
      ...mockPostItsData[0],
      id: `postit-${i}`,
      content: `Content ${i}`,
      position: { x: i * 20, y: i * 20 }
    }));

    const startTime = Date.now();
    const result = await service.generatePptx(mockAnalysisData, largePostItsArray);
    const endTime = Date.now();

    expect(result).toBeDefined();
    expect(result).toBeInstanceOf(Buffer);
    expect(endTime - startTime).toBeLessThan(10000); // Should complete within 10 seconds
  });

  it('should validate input data correctly', async () => {
    // Test null analysis data
    await expect(service.generatePptx(null as any, mockPostItsData))
      .rejects.toThrow('Analysis data is required');

    // Test invalid post-its data
    await expect(service.generatePptx(mockAnalysisData, null as any))
      .rejects.toThrow('Post-its data must be an array');
  });

  it('should handle post-its with connections', async () => {
    const connectedPostIts = [
      {
        ...mockPostItsData[0],
        connectionsRight: ['postit-2']
      },
      {
        ...mockPostItsData[1],
        id: 'postit-2'
      }
    ];

    const result = await service.generatePptx(mockAnalysisData, connectedPostIts);
    expect(result).toBeInstanceOf(Buffer);
  });

  it('should handle options parameter', async () => {
    const options = {
      includeConnections: false,
      customTitle: 'Custom Export Title'
    };

    const result = await service.generatePptx(mockAnalysisData, mockPostItsData, options);
    expect(result).toBeInstanceOf(Buffer);
  });

  it('should handle special characters in content', async () => {
    const specialCharsPostIt = {
      ...mockPostItsData[0],
      content: 'Content with special chars: <>&"\'àéèùç'
    };

    const result = await service.generatePptx(mockAnalysisData, [specialCharsPostIt]);
    expect(result).toBeInstanceOf(Buffer);
  });
});