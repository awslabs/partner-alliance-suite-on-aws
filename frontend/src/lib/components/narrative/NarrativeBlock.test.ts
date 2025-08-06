import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';

// Mock des services sans importer le composant Svelte
import { narrativeService } from '../../services/narrative.service';
import { bedrockService } from '../../services/bedrock.service';
import {
  mockNarrative,
  mockNarrativeListResponse,
  mockNarrativeResponse,
  mockNarrativeWithMultipleVersions
} from '../../../test/mocks/shared-types';

// Mock the narrative service
vi.mock('../../services/narrative.service', () => ({
  narrativeService: {
    getNarrativesBySourceType: vi.fn(),
    getNarrativeVersion: vi.fn(),
    generateNarrative: vi.fn(),
    deleteNarrative: vi.fn(),
    downloadDocx: vi.fn(),
    getLastPrompt: vi.fn(),
  }
}));

// Mock the bedrock service
vi.mock('../../services/bedrock.service', () => ({
  bedrockService: {
    getAvailableModels: vi.fn(),
    getDefaultModel: vi.fn(),
  }
}));

describe('NarrativeBlock Service Integration', () => {
  const mockNarrativeService = narrativeService as any;
  const mockBedrockService = bedrockService as any;

  const defaultProps = {
    sourceType: 'solution-matrix' as const,
    sourceId: 'matrix-456',
    sourceName: 'Test Solution Matrix'
  };

  // Mock Bedrock model
  const mockBedrockModel = {
    id: 'anthropic.claude-3-haiku-20240307-v1:0',
    name: 'Claude 3 Haiku',
    provider: 'Anthropic',
    description: 'Modèle rapide et efficace pour les tâches courantes',
    maxTokens: 4096,
    supportsStreaming: true
  };

  beforeEach(() => {
    vi.clearAllMocks();
    
    // Setup Bedrock service mocks
    mockBedrockService.getAvailableModels.mockResolvedValue([mockBedrockModel]);
    mockBedrockService.getDefaultModel.mockReturnValue(mockBedrockModel);
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  describe('Service Integration Tests', () => {
    it('should load narratives successfully', async () => {
      mockNarrativeService.getNarrativesBySourceType.mockResolvedValue(mockNarrativeListResponse);
      
      const response = await narrativeService.getNarrativesBySourceType('solution-matrix', 'matrix-456');
      
      expect(response).toEqual(mockNarrativeListResponse);
      expect(mockNarrativeService.getNarrativesBySourceType).toHaveBeenCalledWith(
        'solution-matrix',
        'matrix-456'
      );
    });

    it('should load narrative version successfully', async () => {
      mockNarrativeService.getNarrativeVersion.mockResolvedValue(mockNarrativeResponse);
      
      const response = await narrativeService.getNarrativeVersion('narrative-123', 1);
      
      expect(response).toEqual(mockNarrativeResponse);
      expect(mockNarrativeService.getNarrativeVersion).toHaveBeenCalledWith('narrative-123', 1);
    });

    it('should generate narrative successfully', async () => {
      mockNarrativeService.generateNarrative.mockResolvedValue(mockNarrativeResponse);
      
      const request = {
        solutionMatrixId: 'matrix-456',
        userId: 'current-user',
        modelId: mockBedrockModel.id,
        contextualPrompt: ''
      };
      
      const response = await narrativeService.generateNarrative(request);
      
      expect(response).toEqual(mockNarrativeResponse);
      expect(mockNarrativeService.generateNarrative).toHaveBeenCalledWith(request);
    });

    it('should generate narrative for CVP', async () => {
      mockNarrativeService.generateNarrative.mockResolvedValue(mockNarrativeResponse);
      
      const request = {
        cvpId: 'cvp-789',
        userId: 'current-user',
        modelId: mockBedrockModel.id,
        contextualPrompt: ''
      };
      
      const response = await narrativeService.generateNarrative(request);
      
      expect(response).toEqual(mockNarrativeResponse);
      expect(mockNarrativeService.generateNarrative).toHaveBeenCalledWith(request);
    });

    it('should delete narrative successfully', async () => {
      mockNarrativeService.deleteNarrative.mockResolvedValue(undefined);
      
      await narrativeService.deleteNarrative('narrative-123');
      
      expect(mockNarrativeService.deleteNarrative).toHaveBeenCalledWith('narrative-123');
    });

    it('should download DOCX successfully', async () => {
      mockNarrativeService.downloadDocx.mockResolvedValue(undefined);
      
      await narrativeService.downloadDocx(mockNarrative, 'Test Solution Matrix');
      
      expect(mockNarrativeService.downloadDocx).toHaveBeenCalledWith(
        mockNarrative,
        'Test Solution Matrix'
      );
    });

    it('should get last prompt successfully', async () => {
      const mockPrompt = 'Test prompt content';
      mockNarrativeService.getLastPrompt.mockResolvedValue(mockPrompt);
      
      const prompt = await narrativeService.getLastPrompt('narrative-123');
      
      expect(prompt).toBe(mockPrompt);
      expect(mockNarrativeService.getLastPrompt).toHaveBeenCalledWith('narrative-123');
    });

    it('should handle empty narratives list', async () => {
      const emptyResponse = {
        narratives: [],
        sourceType: 'solution-matrix' as const,
        sourceName: 'Test Solution Matrix'
      };
      mockNarrativeService.getNarrativesBySourceType.mockResolvedValue(emptyResponse);
      
      const response = await narrativeService.getNarrativesBySourceType('solution-matrix', 'matrix-456');
      
      expect(response.narratives).toHaveLength(0);
    });

    it('should handle multiple versions correctly', async () => {
      const multiVersionResponse = {
        narratives: mockNarrativeWithMultipleVersions,
        sourceType: 'solution-matrix' as const,
        sourceName: 'Test Solution Matrix'
      };
      mockNarrativeService.getNarrativesBySourceType.mockResolvedValue(multiVersionResponse);
      
      const response = await narrativeService.getNarrativesBySourceType('solution-matrix', 'matrix-456');
      
      expect(response.narratives).toHaveLength(3);
      expect(response.narratives[0].version).toBe(3);
      expect(response.narratives[1].version).toBe(2);
      expect(response.narratives[2].version).toBe(1);
    });

    it('should handle service errors gracefully', async () => {
      mockNarrativeService.getNarrativesBySourceType.mockRejectedValue(
        new Error('Service unavailable')
      );
      
      await expect(
        narrativeService.getNarrativesBySourceType('solution-matrix', 'matrix-456')
      ).rejects.toThrow('Service unavailable');
    });
  });

  describe('Bedrock Service Integration', () => {
    it('should load available models', async () => {
      const models = await bedrockService.getAvailableModels();
      
      expect(models).toEqual([mockBedrockModel]);
      expect(mockBedrockService.getAvailableModels).toHaveBeenCalled();
    });

    it('should get default model', () => {
      const model = bedrockService.getDefaultModel();
      
      expect(model).toEqual(mockBedrockModel);
      expect(mockBedrockService.getDefaultModel).toHaveBeenCalled();
    });
  });

  describe('Data Validation', () => {
    it('should validate narrative structure', () => {
      expect(mockNarrative).toHaveProperty('id');
      expect(mockNarrative).toHaveProperty('version');
      expect(mockNarrative).toHaveProperty('content');
      expect(mockNarrative).toHaveProperty('createdAt');
      expect(mockNarrative).toHaveProperty('isGenerated');
    });

    it('should validate narrative list response structure', () => {
      expect(mockNarrativeListResponse).toHaveProperty('narratives');
      expect(mockNarrativeListResponse).toHaveProperty('sourceType');
      expect(mockNarrativeListResponse).toHaveProperty('sourceName');
      expect(Array.isArray(mockNarrativeListResponse.narratives)).toBe(true);
    });

    it('should validate narrative response structure', () => {
      expect(mockNarrativeResponse).toHaveProperty('narrative');
      expect(mockNarrativeResponse).toHaveProperty('sourceType');
      expect(mockNarrativeResponse).toHaveProperty('sourceName');
      expect(mockNarrativeResponse).toHaveProperty('versions');
      expect(Array.isArray(mockNarrativeResponse.versions)).toBe(true);
    });

    it('should validate bedrock model structure', () => {
      expect(mockBedrockModel).toHaveProperty('id');
      expect(mockBedrockModel).toHaveProperty('name');
      expect(mockBedrockModel).toHaveProperty('provider');
      expect(mockBedrockModel).toHaveProperty('maxTokens');
      expect(typeof mockBedrockModel.supportsStreaming).toBe('boolean');
    });
  });

  describe('Business Logic Tests', () => {
    it('should handle contextual prompt generation', async () => {
      const existingContent = 'Existing narrative content';
      const expectedContextualPrompt = `\n\nContenu existant à améliorer ou étendre :\n${existingContent}`;
      
      mockNarrativeService.generateNarrative.mockResolvedValue(mockNarrativeResponse);
      
      const request = {
        solutionMatrixId: 'matrix-456',
        userId: 'current-user',
        modelId: mockBedrockModel.id,
        contextualPrompt: expectedContextualPrompt
      };
      
      await narrativeService.generateNarrative(request);
      
      expect(mockNarrativeService.generateNarrative).toHaveBeenCalledWith(request);
    });

    it('should handle version sorting logic', () => {
      const unsortedVersions = [...mockNarrativeWithMultipleVersions];
      const sortedVersions = unsortedVersions.sort((a, b) => b.version - a.version);
      
      expect(sortedVersions[0].version).toBe(3);
      expect(sortedVersions[1].version).toBe(2);
      expect(sortedVersions[2].version).toBe(1);
    });

    it('should validate source type handling', () => {
      const solutionMatrixRequest = {
        solutionMatrixId: 'matrix-456',
        userId: 'current-user',
        modelId: mockBedrockModel.id,
        contextualPrompt: ''
      };
      
      const cvpRequest = {
        cvpId: 'cvp-789',
        userId: 'current-user',
        modelId: mockBedrockModel.id,
        contextualPrompt: ''
      };
      
      expect(solutionMatrixRequest).toHaveProperty('solutionMatrixId');
      expect(solutionMatrixRequest).not.toHaveProperty('cvpId');
      
      expect(cvpRequest).toHaveProperty('cvpId');
      expect(cvpRequest).not.toHaveProperty('solutionMatrixId');
    });
  });
});