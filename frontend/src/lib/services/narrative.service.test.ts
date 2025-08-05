import { describe, it, expect, vi, beforeEach } from 'vitest';
import { NarrativeService, narrativeService } from './narrative.service';
import { apiService } from './api.service';
import { NarrativeExportService } from './narrative-export.service';
import type { 
  Narrative, 
  NarrativeListResponse, 
  NarrativeResponse,
  GenerateNarrativeRequest,
  UpdateNarrativeRequest 
} from '../../shared-types';

// Mock dependencies
vi.mock('./api.service', () => ({
  apiService: {
    get: vi.fn(),
    post: vi.fn(),
    put: vi.fn(),
    delete: vi.fn(),
  }
}));

vi.mock('./narrative-export.service', () => ({
  NarrativeExportService: {
    exportToDocx: vi.fn(),
    downloadDocx: vi.fn(),
    estimateFileSize: vi.fn(),
  }
}));

describe('NarrativeService', () => {
  const mockApiService = apiService as any;
  const mockExportService = NarrativeExportService as any;

  const mockNarrative: Narrative = {
    id: 'narrative-123',
    version: 1,
    solutionMatrixId: 'matrix-456',
    content: '# Test Narrative\n\nThis is a test narrative.',
    createdAt: '2024-01-01T00:00:00.000Z',
    updatedAt: '2024-01-01T00:00:00.000Z',
    createdBy: 'user-789',
    isGenerated: true
  };

  const mockNarrativeListResponse: NarrativeListResponse = {
    narratives: [
      {
        id: 'narrative-123',
        version: 1,
        createdAt: '2024-01-01T00:00:00.000Z',
        createdBy: 'user-789',
        isGenerated: true
      }
    ],
    sourceType: 'solution-matrix',
    sourceName: 'Test Solution Matrix'
  };

  const mockNarrativeResponse: NarrativeResponse = {
    narrative: mockNarrative,
    sourceType: 'solution-matrix',
    sourceName: 'Test Solution Matrix',
    versions: [
      {
        id: 'narrative-123',
        version: 1,
        createdAt: '2024-01-01T00:00:00.000Z',
        createdBy: 'user-789',
        isGenerated: true
      }
    ]
  };

  beforeEach(() => {
    vi.clearAllMocks();
  });

  describe('getNarrativesForSolutionMatrix', () => {
    it('should retrieve narratives for solution matrix successfully', async () => {
      mockApiService.get.mockResolvedValueOnce({ data: mockNarrativeListResponse });

      const result = await narrativeService.getNarrativesForSolutionMatrix('matrix-456');

      expect(result).toEqual(mockNarrativeListResponse);
      expect(mockApiService.get).toHaveBeenCalledWith('/api/narratives/solution-matrix/matrix-456');
    });

    it('should handle API errors', async () => {
      const error = new Error('API Error');
      mockApiService.get.mockRejectedValueOnce(error);

      await expect(narrativeService.getNarrativesForSolutionMatrix('matrix-456'))
        .rejects.toThrow('API Error');

      expect(mockApiService.get).toHaveBeenCalledWith('/api/narratives/solution-matrix/matrix-456');
    });
  });

  describe('getNarrativesForCVP', () => {
    it('should retrieve narratives for CVP successfully', async () => {
      mockApiService.get.mockResolvedValueOnce({ data: mockNarrativeListResponse });

      const result = await narrativeService.getNarrativesForCVP('cvp-789');

      expect(result).toEqual(mockNarrativeListResponse);
      expect(mockApiService.get).toHaveBeenCalledWith('/api/narratives/cvp/cvp-789');
    });

    it('should handle API errors', async () => {
      const error = new Error('API Error');
      mockApiService.get.mockRejectedValueOnce(error);

      await expect(narrativeService.getNarrativesForCVP('cvp-789'))
        .rejects.toThrow('API Error');
    });
  });

  describe('getNarrativeVersion', () => {
    it('should retrieve specific narrative version successfully', async () => {
      mockApiService.get.mockResolvedValueOnce({ data: mockNarrativeResponse });

      const result = await narrativeService.getNarrativeVersion('narrative-123', 1);

      expect(result).toEqual(mockNarrativeResponse);
      expect(mockApiService.get).toHaveBeenCalledWith('/api/narratives/narrative-123/1');
    });

    it('should handle API errors', async () => {
      const error = new Error('Narrative not found');
      mockApiService.get.mockRejectedValueOnce(error);

      await expect(narrativeService.getNarrativeVersion('non-existent', 1))
        .rejects.toThrow('Narrative not found');
    });
  });

  describe('generateNarrative', () => {
    it('should generate narrative for solution matrix successfully', async () => {
      const request: GenerateNarrativeRequest = {
        solutionMatrixId: 'matrix-456',
        userId: 'user-789'
      };
      mockApiService.post.mockResolvedValueOnce({ data: mockNarrativeResponse });

      const result = await narrativeService.generateNarrative(request);

      expect(result).toEqual(mockNarrativeResponse);
      expect(mockApiService.post).toHaveBeenCalledWith('/api/narratives/generate', request);
    });

    it('should generate narrative for CVP successfully', async () => {
      const request: GenerateNarrativeRequest = {
        cvpId: 'cvp-789',
        userId: 'user-789'
      };
      mockApiService.post.mockResolvedValueOnce({ data: mockNarrativeResponse });

      const result = await narrativeService.generateNarrative(request);

      expect(result).toEqual(mockNarrativeResponse);
      expect(mockApiService.post).toHaveBeenCalledWith('/api/narratives/generate', request);
    });

    it('should handle generation errors', async () => {
      const request: GenerateNarrativeRequest = {
        solutionMatrixId: 'matrix-456',
        userId: 'user-789'
      };
      const error = new Error('Generation failed');
      mockApiService.post.mockRejectedValueOnce(error);

      await expect(narrativeService.generateNarrative(request))
        .rejects.toThrow('Generation failed');
    });
  });

  describe('updateNarrative', () => {
    it('should update narrative successfully', async () => {
      const request: UpdateNarrativeRequest = {
        id: 'narrative-123',
        content: 'Updated content',
        userId: 'user-789'
      };
      mockApiService.put.mockResolvedValueOnce({ data: mockNarrativeResponse });

      const result = await narrativeService.updateNarrative(request);

      expect(result).toEqual(mockNarrativeResponse);
      expect(mockApiService.put).toHaveBeenCalledWith('/api/narratives/narrative-123', request);
    });

    it('should handle update errors', async () => {
      const request: UpdateNarrativeRequest = {
        id: 'narrative-123',
        content: 'Updated content',
        userId: 'user-789'
      };
      const error = new Error('Update failed');
      mockApiService.put.mockRejectedValueOnce(error);

      await expect(narrativeService.updateNarrative(request))
        .rejects.toThrow('Update failed');
    });
  });

  describe('deleteNarrative', () => {
    it('should delete narrative successfully', async () => {
      mockApiService.delete.mockResolvedValueOnce({});

      await narrativeService.deleteNarrative('narrative-123');

      expect(mockApiService.delete).toHaveBeenCalledWith('/api/narratives/narrative-123');
    });

    it('should handle delete errors', async () => {
      const error = new Error('Delete failed');
      mockApiService.delete.mockRejectedValueOnce(error);

      await expect(narrativeService.deleteNarrative('narrative-123'))
        .rejects.toThrow('Delete failed');
    });
  });

  describe('getNarrativesBySourceType', () => {
    it('should call getNarrativesForSolutionMatrix for solution-matrix type', async () => {
      const spy = vi.spyOn(narrativeService, 'getNarrativesForSolutionMatrix')
        .mockResolvedValueOnce(mockNarrativeListResponse);

      const result = await narrativeService.getNarrativesBySourceType('solution-matrix', 'matrix-456');

      expect(result).toEqual(mockNarrativeListResponse);
      expect(spy).toHaveBeenCalledWith('matrix-456');
    });

    it('should call getNarrativesForCVP for cvp type', async () => {
      const spy = vi.spyOn(narrativeService, 'getNarrativesForCVP')
        .mockResolvedValueOnce(mockNarrativeListResponse);

      const result = await narrativeService.getNarrativesBySourceType('cvp', 'cvp-789');

      expect(result).toEqual(mockNarrativeListResponse);
      expect(spy).toHaveBeenCalledWith('cvp-789');
    });
  });

  describe('exportToDocx', () => {
    it('should export narrative to DOCX successfully', async () => {
      const mockBlob = new Blob(['test'], { type: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document' });
      mockExportService.exportToDocx.mockResolvedValueOnce(mockBlob);

      const result = await narrativeService.exportToDocx(mockNarrative, 'Test Source');

      expect(result).toBe(mockBlob);
      expect(mockExportService.exportToDocx).toHaveBeenCalledWith(mockNarrative, 'Test Source');
    });

    it('should handle export errors', async () => {
      const error = new Error('Export failed');
      mockExportService.exportToDocx.mockRejectedValueOnce(error);

      await expect(narrativeService.exportToDocx(mockNarrative, 'Test Source'))
        .rejects.toThrow('Erreur lors de la génération du document DOCX');
    });
  });

  describe('downloadDocx', () => {
    it('should download narrative as DOCX successfully', async () => {
      mockExportService.downloadDocx.mockResolvedValueOnce(undefined);

      await narrativeService.downloadDocx(mockNarrative, 'Test Source');

      expect(mockExportService.downloadDocx).toHaveBeenCalledWith(mockNarrative, 'Test Source');
    });

    it('should handle download errors', async () => {
      const error = new Error('Download failed');
      mockExportService.downloadDocx.mockRejectedValueOnce(error);

      await expect(narrativeService.downloadDocx(mockNarrative, 'Test Source'))
        .rejects.toThrow('Download failed');
    });
  });

  describe('estimateFileSize', () => {
    it('should estimate file size correctly', () => {
      mockExportService.estimateFileSize.mockReturnValueOnce(0.15);

      const result = narrativeService.estimateFileSize(mockNarrative);

      expect(result).toBe(0.15);
      expect(mockExportService.estimateFileSize).toHaveBeenCalledWith(mockNarrative.content);
    });
  });

  describe('Service instance', () => {
    it('should be an instance of NarrativeService', () => {
      expect(narrativeService).toBeInstanceOf(NarrativeService);
    });
  });
});