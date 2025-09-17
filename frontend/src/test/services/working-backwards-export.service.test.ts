import { describe, it, expect, vi, beforeEach } from 'vitest';
import { get } from 'svelte/store';
import { WorkingBackwardsExportService } from '$lib/services/working-backwards-export.service';
import { apiService } from '$lib/services/api.service';
import { workingBackwardsStore } from '$lib/stores/working-backwards';
import type { WorkingBackwardsAnalysis, WorkingBackwardsPostIt } from '$lib/types/domains.types';
  import { t } from '$lib/utils/temp-i18n';

// Mock des dépendances
vi.mock('$lib/services/api.service', () => ({
  apiService: {
    postDownloadFile: vi.fn()
  }
}));

vi.mock('$lib/stores/working-backwards', () => ({
  workingBackwardsStore: {
    subscribe: vi.fn()
  }
}));

vi.mock('$lib/utils/logger', () => ({
  logger: {
    debug: vi.fn(),
    info: vi.fn(),
    error: vi.fn()
  }
}));

// Mock de get pour svelte/store
vi.mock('svelte/store', () => ({
  get: vi.fn()
}));

describe(t('common.workingbackwardsexportservice'), () => {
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
      content: t('common.clientCibleIdentifie'),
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
      content: t('common.problemeBienDefini'),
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
    }
  ];

  beforeEach(() => {
    vi.clearAllMocks();
    
    // Mock du store
    vi.mocked(get).mockReturnValue({
      currentAnalysis: mockAnalysis,
      postIts: mockPostIts,
      error: null
    });

    // Mock de l'API sera configuré dans chaque test individuellement

    // Mock des méthodes DOM
    Object.defineProperty(window, 'URL', {
      value: {
        createObjectURL: vi.fn(() => 'blob:mock-url'),
        revokeObjectURL: vi.fn()
      }
    });

    // Mock de document.createElement et appendChild/removeChild
    const mockLink = {
      href: '',
      download: '',
      click: vi.fn()
    };
    
    vi.spyOn(document, 'createElement').mockReturnValue(mockLink as any);
    vi.spyOn(document.body, 'appendChild').mockImplementation(() => mockLink as any);
    vi.spyOn(document.body, 'removeChild').mockImplementation(() => mockLink as any);

    // Mock de la méthode downloadBlob de la classe de base
    vi.spyOn(WorkingBackwardsExportService as any, 'downloadBlob').mockImplementation(() => {
      // Ne fait rien dans les tests
    });
  });

  describe('exportToPptx', () => {
    it('should export PPTX successfully with default options', async () => {
      // Mock successful API response
      const mockBlob = new Blob(['mock-pptx-content'], { 
        type: 'application/vnd.openxmlformats-officedocument.presentationml.presentation' 
      });
      vi.mocked(apiService.postDownloadFile).mockResolvedValue(mockBlob);

      await WorkingBackwardsExportService.exportToPptx('test-cvp-001');

      expect(apiService.postDownloadFile).toHaveBeenCalledWith(
        '/cvp/test-cvp-001/working-backwards-export/pptx',
        expect.objectContaining({
          analysisData: expect.objectContaining({
            id: 'test-analysis-001',
            title: 'Test Working Backwards Analysis',
            currentStep: 'experience',
            status: 'draft'
          }),
          postItsData: mockPostIts,
          options: expect.objectContaining({
            includeConnections: true,
            includeVotes: true
          })
        })
      );
    });

    it('should export PPTX with custom options', async () => {
      // Mock successful API response
      const mockBlob = new Blob(['mock-pptx-content'], { 
        type: 'application/vnd.openxmlformats-officedocument.presentationml.presentation' 
      });
      vi.mocked(apiService.postDownloadFile).mockResolvedValue(mockBlob);

      const customOptions = {
        customTitle: t('forms.titrePersonnalise'),
        includeVotes: false,
        includeConnections: false
      };

      await WorkingBackwardsExportService.exportToPptx('test-cvp-001', customOptions);

      expect(apiService.postDownloadFile).toHaveBeenCalledWith(
        '/cvp/test-cvp-001/working-backwards-export/pptx',
        expect.objectContaining({
          options: expect.objectContaining({
            customTitle: t('forms.titrePersonnalise'),
            includeVotes: false,
            includeConnections: false
          })
        })
      );
    });

    it('should handle missing analysis error', async () => {
      vi.mocked(get).mockReturnValue({
        currentAnalysis: null,
        postIts: [],
        error: null
      });

      await expect(
        WorkingBackwardsExportService.exportToPptx('test-cvp-001')
      ).rejects.toThrow(t('states.aucuneAnalyseWorkingBackwardsChargeePourL') + ' export');
    });

    it('should handle incomplete analysis data', async () => {
      const incompleteAnalysis = {
        ...mockAnalysis,
        id: '',
        title: ''
      };

      vi.mocked(get).mockReturnValue({
        currentAnalysis: incompleteAnalysis,
        postIts: mockPostIts,
        error: null
      });

      await expect(
        WorkingBackwardsExportService.exportToPptx('test-cvp-001')
      ).rejects.toThrow(t('common.donneesD') + ' analyse incomplètes (id ou title manquant)');
    });

    it('should handle API errors', async () => {
      const apiError = new Error('API Error');
      (apiError as any).response = {
        data: { message: 'Server error' }
      };
      
      vi.mocked(apiService.postDownloadFile).mockRejectedValue(apiError);

      await expect(
        WorkingBackwardsExportService.exportToPptx('test-cvp-001')
      ).rejects.toThrow(t('states.erreurLorsDeL') + ' export: API Error');
    });

    it('should trigger file download', async () => {
      // Mock successful API response
      const mockBlob = new Blob(['mock-pptx-content'], { 
        type: 'application/vnd.openxmlformats-officedocument.presentationml.presentation' 
      });
      vi.mocked(apiService.postDownloadFile).mockResolvedValue(mockBlob);

      await WorkingBackwardsExportService.exportToPptx('test-cvp-001');

      // Vérifier que la méthode downloadBlob a été appelée
      expect(WorkingBackwardsExportService['downloadBlob']).toHaveBeenCalledWith(
        mockBlob,
        expect.stringContaining('Working_Backwards_Analysis_Test_Working_Backwards_Analysis')
      );
    });

    it('should map frontend analysis to backend format correctly', async () => {
      // Mock successful API response
      const mockBlob = new Blob(['mock-pptx-content'], { 
        type: 'application/vnd.openxmlformats-officedocument.presentationml.presentation' 
      });
      vi.mocked(apiService.postDownloadFile).mockResolvedValue(mockBlob);

      const frontendAnalysis = {
        ...mockAnalysis,
        isCompleted: true,
        status: undefined // Pas de status dans le frontend
      };

      vi.mocked(get).mockReturnValue({
        currentAnalysis: frontendAnalysis,
        postIts: mockPostIts,
        error: null
      });

      await WorkingBackwardsExportService.exportToPptx('test-cvp-001');

      expect(apiService.postDownloadFile).toHaveBeenCalledWith(
        '/cvp/test-cvp-001/working-backwards-export/pptx',
        expect.objectContaining({
          analysisData: expect.objectContaining({
            status: 'completed' // Mappé depuis isCompleted: true
          })
        })
      );
    });
  });

  // Tests pour generateFileName supprimés car la méthode n'existe plus
  // La génération de nom de fichier est maintenant gérée par la classe de base

  describe('estimateFileSize', () => {
    it('should return 0 for missing data', () => {
      const size = WorkingBackwardsExportService.estimateFileSize();
      expect(size).toBe(0);
    });

    it('should estimate file size correctly', () => {
      const size = WorkingBackwardsExportService.estimateFileSize(mockAnalysis, mockPostIts);
      
      // Base PPTX (0.3 MB) + 2 post-its (2 * 0.005 MB) = 0.31 MB
      expect(size).toBe(0.31);
    });

    it('should include connections in size estimation', () => {
      const postItsWithConnections = [
        {
          ...mockPostIts[0],
          connectionsRight: ['postit-2', 'postit-3']
        },
        ...mockPostIts.slice(1)
      ];

      const size = WorkingBackwardsExportService.estimateFileSize(mockAnalysis, postItsWithConnections);
      
      // Base (0.3) + post-its (2 * 0.005) + connexions (2 * 0.001) = 0.312 MB
      expect(size).toBe(0.31); // Arrondi à 2 décimales
    });
  });

  // Tests pour validateExportOptions supprimés car la méthode n'existe plus
  // La validation est maintenant gérée par la classe de base
});