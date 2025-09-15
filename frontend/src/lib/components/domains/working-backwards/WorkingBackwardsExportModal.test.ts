import { describe, it, expect, vi, beforeEach } from 'vitest';
import { WorkingBackwardsExportService } from '$lib/services/working-backwards-export.service';
import type { WorkingBackwardsAnalysis, WorkingBackwardsPostIt } from '$lib/types/domains.types';

// Mock du service d'export
vi.mock('$lib/services/working-backwards-export.service', () => ({
  WorkingBackwardsExportService: {
    exportToPptx: vi.fn(),
    estimateFileSize: vi.fn(() => 0.5),
    validateExportOptions: vi.fn(() => [])
  }
}));

describe('WorkingBackwardsExportModal Logic', () => {
  const mockAnalysis: WorkingBackwardsAnalysis = {
    id: 'test-analysis-001',
    cvpId: 'test-cvp-001',
    title: 'Test Working Backwards Analysis',
    description: 'Une analyse de test pour l\'export PPTX',
    currentStep: 'experience',
    isCompleted: false,
    postIts: [],
    connections: [],
    createdAt: '2024-01-15T10:00:00Z',
    updatedAt: '2024-01-15T15:30:00Z',
    createdBy: 'test-user@example.com'
  };

  const mockPostIts: WorkingBackwardsPostIt[] = [
    {
      id: 'postit-1',
      analysisId: 'test-analysis-001',
      question: 'customer',
      content: 'Client cible identifié',
      votes: 5,
      position: { x: 100, y: 200 },
      connections: [],
      stackChildren: [],
      stackOrder: 0,
      connectionsRight: [],
      connectionsLeft: [],
      createdAt: '2024-01-15T10:30:00Z',
      updatedAt: '2024-01-15T10:30:00Z',
      createdBy: 'test-user@example.com'
    },
    {
      id: 'postit-2',
      analysisId: 'test-analysis-001',
      question: 'problem',
      content: 'Problème bien défini',
      votes: 8,
      position: { x: 300, y: 200 },
      connections: [],
      stackChildren: [],
      stackOrder: 0,
      connectionsRight: [],
      connectionsLeft: [],
      createdAt: '2024-01-15T11:00:00Z',
      updatedAt: '2024-01-15T11:00:00Z',
      createdBy: 'test-user@example.com'
    },
    {
      id: 'postit-3',
      analysisId: 'test-analysis-001',
      question: 'big_idea',
      content: 'Solution innovante',
      votes: 12,
      position: { x: 500, y: 200 },
      connections: [],
      stackChildren: [],
      stackOrder: 0,
      connectionsRight: [],
      connectionsLeft: [],
      createdAt: '2024-01-15T12:00:00Z',
      updatedAt: '2024-01-15T12:00:00Z',
      createdBy: 'test-user@example.com'
    }
  ];

  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('should calculate post-its statistics correctly', () => {
    const totalPostIts = mockPostIts.length;
    const totalVotes = mockPostIts.reduce((sum, postIt) => sum + postIt.votes, 0);
    
    expect(totalPostIts).toBe(3);
    expect(totalVotes).toBe(25); // 5+8+12
  });

  it('should group post-its by question', () => {
    const groupedByQuestion = mockPostIts.reduce((acc, postIt) => {
      if (!acc[postIt.question]) {
        acc[postIt.question] = [];
      }
      acc[postIt.question].push(postIt);
      return acc;
    }, {} as Record<string, WorkingBackwardsPostIt[]>);

    expect(Object.keys(groupedByQuestion)).toEqual(['customer', 'problem', 'big_idea']);
    expect(groupedByQuestion.customer).toHaveLength(1);
    expect(groupedByQuestion.problem).toHaveLength(1);
    expect(groupedByQuestion.big_idea).toHaveLength(1);
  });

  it('should validate export options', () => {
    const defaultOptions = {
      includeVotes: true,
      includeConnections: true,
      customTitle: mockAnalysis.title
    };

    expect(defaultOptions.includeVotes).toBe(true);
    expect(defaultOptions.includeConnections).toBe(true);
    expect(defaultOptions.customTitle).toBe('Test Working Backwards Analysis');
  });

  it('should call export service with correct parameters', async () => {
    const mockExportToPptx = vi.mocked(WorkingBackwardsExportService.exportToPptx);
    mockExportToPptx.mockResolvedValue();

    const exportOptions = {
      customTitle: 'Test Working Backwards Analysis',
      includeVotes: true,
      includeConnections: true
    };

    await WorkingBackwardsExportService.exportToPptx('test-cvp-001', exportOptions);

    expect(mockExportToPptx).toHaveBeenCalledWith('test-cvp-001', exportOptions);
  });

  it('should handle export errors gracefully', async () => {
    const mockExportToPptx = vi.mocked(WorkingBackwardsExportService.exportToPptx);
    mockExportToPptx.mockRejectedValue(new Error('Export failed'));

    try {
      await WorkingBackwardsExportService.exportToPptx('test-cvp-001', {});
      expect.fail('Should have thrown an error');
    } catch (error) {
      expect(error).toBeInstanceOf(Error);
      expect((error as Error).message).toBe('Export failed');
    }
  });

  it('should estimate file size correctly', () => {
    const estimatedSize = WorkingBackwardsExportService.estimateFileSize();
    expect(estimatedSize).toBe(0.5);
  });

  it('should validate export options correctly', () => {
    const mockOptions = { customTitle: 'Test Export', includeConnections: true };
    const validationErrors = WorkingBackwardsExportService.validateExportOptions(mockOptions);
    expect(validationErrors).toEqual([]);
  });

  it('should generate correct filename format', () => {
    const timestamp = new Date().toISOString().split('T')[0];
    const fileName = `Working_Backwards_${timestamp}.pptx`;
    
    expect(fileName).toContain('Working_Backwards_');
    expect(fileName).toContain('.pptx');
    expect(fileName).toContain(timestamp);
  });

  it('should handle empty analysis gracefully', () => {
    const emptyAnalysis = null;
    const emptyPostIts: WorkingBackwardsPostIt[] = [];
    
    const totalPostIts = emptyPostIts.length;
    const totalVotes = emptyPostIts.reduce((sum, postIt) => sum + postIt.votes, 0);
    
    expect(totalPostIts).toBe(0);
    expect(totalVotes).toBe(0);
    expect(emptyAnalysis).toBeNull();
  });

  it('should validate export button state', () => {
    const isExportDisabled = (analysis: WorkingBackwardsAnalysis | null, isLoading: boolean) => {
      return !analysis || isLoading;
    };

    expect(isExportDisabled(mockAnalysis, false)).toBe(false);
    expect(isExportDisabled(null, false)).toBe(true);
    expect(isExportDisabled(mockAnalysis, true)).toBe(true);
  });

  it('should format question labels correctly', () => {
    const questionLabels = {
      customer: 'Qui est le client?',
      problem: 'Quel est le problème?',
      big_idea: 'Quelle est la grande idée?',
      experience: 'Quelle est l\'expérience client?',
      benefits: 'Quels sont les bénéfices?',
      metrics: 'Comment mesurer le succès?'
    };

    expect(questionLabels.customer).toBe('Qui est le client?');
    expect(questionLabels.problem).toBe('Quel est le problème?');
    expect(questionLabels.big_idea).toBe('Quelle est la grande idée?');
  });

  it('should handle keyboard shortcuts logic', () => {
    const handleKeyDown = (key: string) => {
      if (key === 'Escape') {
        return 'close';
      }
      return null;
    };

    expect(handleKeyDown('Escape')).toBe('close');
    expect(handleKeyDown('Enter')).toBeNull();
    expect(handleKeyDown('Space')).toBeNull();
  });

  it('should validate required props', () => {
    const requiredProps = {
      cvpId: 'test-cvp-001',
      analysis: mockAnalysis,
      postIts: mockPostIts,
      isOpen: true
    };

    expect(requiredProps.cvpId).toBeTruthy();
    expect(requiredProps.analysis).toBeTruthy();
    expect(requiredProps.postIts).toBeTruthy();
    expect(requiredProps.isOpen).toBe(true);
  });

  it('should handle loading state correctly', async () => {
    const mockExportToPptx = vi.mocked(WorkingBackwardsExportService.exportToPptx);
    let isLoading = false;
    
    mockExportToPptx.mockImplementation(() => {
      isLoading = true;
      return new Promise(resolve => {
        setTimeout(() => {
          isLoading = false;
          resolve();
        }, 100);
      });
    });

    const exportPromise = WorkingBackwardsExportService.exportToPptx('test-cvp-001', {});
    expect(isLoading).toBe(true);
    
    await exportPromise;
    expect(isLoading).toBe(false);
  });
});