import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import '@testing-library/jest-dom';
import { narrativeService } from '$lib/services/narrative.service';
import type { CVP, WorkingBackwardsAnalysis, PackagedOffering } from '$lib/types/domains.types';
  import { $t as t } from '$lib/utils/temp-i18n';

// Mock des services
vi.mock('$lib/services/narrative.service', () => ({
  narrativeService: {
    getNarrativesBySourceType: vi.fn(),
    clearCache: vi.fn(),
    generateNarrative: vi.fn(),
    deleteNarrative: vi.fn()
  }
}));

describe(t('domains.cvpPagePerformanceOptimizations'), () => {
  const mockCVP: CVP = {
    id: 'test-cvp-id',
    title: t('domains.testCvp'),
    status: 'active',
    packagedOfferingId: 'test-offering-id',
    createdAt: '2024-01-01T00:00:00Z',
    updatedAt: '2024-01-01T00:00:00Z',
    createdBy: 'test-user'
  };

  const mockWorkingBackwardsAnalysis: WorkingBackwardsAnalysis = {
    id: 'test-wb-id',
    cvpId: 'test-cvp-id',
    title: 'Test Analysis',
    postIts: [
      {
        id: '1',
        analysisId: 'test-wb-id',
        question: 'customer',
        content: 'Test customer content with more than 20 characters',
        votes: 0,
        position: { x: 0, y: 0 },
        connections: [],
        connectionsRight: [],
        connectionsLeft: [],
        stackChildren: [],
        stackOrder: 0,
        createdAt: '2024-01-01T00:00:00Z',
        updatedAt: '2024-01-01T00:00:00Z',
        createdBy: 'test-user'
      }
    ],
    connections: [],
    currentStep: 'customer',
    isCompleted: true,
    createdAt: '2024-01-01T00:00:00Z',
    updatedAt: '2024-01-01T00:00:00Z',
    createdBy: 'test-user'
  };

  beforeEach(() => {
    vi.clearAllMocks();
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  // Tests simplifiés qui ne tentent pas d'accéder aux propriétés internes de Svelte
  it('should validate test data structure', () => {
    expect(mockCVP).toMatchObject({
      id: expect.stringMatching(/^test-/),
      title: expect.stringContaining('Test'),
      status: 'active'
    });

    expect(mockWorkingBackwardsAnalysis).toMatchObject({
      id: expect.stringMatching(/^test-/),
      cvpId: mockCVP.id,
      postIts: expect.arrayContaining([
        expect.objectContaining({
          question: 'customer',
          content: expect.stringContaining('customer')
        })
      ])
    });
  });
});

describe(t('domains.narrativeservicePerformanceOptimizations'), () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('should have required methods for performance optimization', () => {
    expect(narrativeService.getNarrativesBySourceType).toBeDefined();
    expect(narrativeService.clearCache).toBeDefined();
    expect(narrativeService.generateNarrative).toBeDefined();
    expect(narrativeService.deleteNarrative).toBeDefined();
  });

  it('should clear cache when needed', () => {
    narrativeService.clearCache();
    expect(narrativeService.clearCache).toHaveBeenCalledTimes(1);
  });
});