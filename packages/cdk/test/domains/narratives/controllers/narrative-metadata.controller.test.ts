import { describe, it, expect, beforeEach, vi } from 'vitest';
import { APIGatewayProxyEvent } from 'aws-lambda';
import { NarrativeMetadataController } from '../../../../src/domains/narratives/controllers/narrative-metadata.controller';

// Mock des services
vi.mock('../../../../src/domains/narratives/services/bedrock.service', () => ({
  bedrockService: {
    getAvailableModelsFromAWS: vi.fn()
  }
}));

vi.mock('../../../../src/domains/narratives/services/narrative-storage.service', () => ({
  narrativeStorageService: {
    getNarrative: vi.fn()
  }
}));

// Helper pour créer un événement mock
function createMockEvent(
  method: string,
  path: string,
  queryStringParameters?: Record<string, string>
): APIGatewayProxyEvent {
  return {
    httpMethod: method,
    path: path,
    queryStringParameters: queryStringParameters || null,
    headers: {},
    body: null,
    isBase64Encoded: false,
    pathParameters: null,
    stageVariables: null,
    requestContext: {} as any,
    resource: '',
    multiValueHeaders: {},
    multiValueQueryStringParameters: null
  };
}

describe('NarrativeMetadataController', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  describe('getPrompt', () => {
    it('should return prompt successfully', async () => {
      const { narrativeStorageService } = await import('../../../../src/domains/narratives/services/narrative-storage.service');
      
      const mockNarrative = {
        id: 'narrative-1',
        prompt: 'Test prompt content',
        content: 'Test content',
        version: 1,
        createdAt: '2024-01-01T00:00:00Z',
        createdBy: 'user-1',
        isGenerated: true
      };

      vi.mocked(narrativeStorageService.getNarrative).mockResolvedValue(mockNarrative);

      const event = createMockEvent('GET', '/narratives/prompt', { narrativeId: 'narrative-1' });
      const result = await NarrativeMetadataController.getPrompt(event);

      expect(result.statusCode).toBe(200);
      const body = JSON.parse(result.body);
      expect(body.success).toBe(true);
      expect(body.data.prompt).toBe('Test prompt content');
      expect(body.timestamp).toBeDefined();
    });

    it('should return 400 when narrativeId is missing', async () => {
      const event = createMockEvent('GET', '/narratives/prompt');
      const result = await NarrativeMetadataController.getPrompt(event);

      expect(result.statusCode).toBe(400);
      const body = JSON.parse(result.body);
      expect(body.success).toBe(false);
      expect(body.error).toBe('Paramètre manquant');
    });

    it('should return 404 when narrative not found', async () => {
      const { narrativeStorageService } = await import('../../../../src/domains/narratives/services/narrative-storage.service');
      
      vi.mocked(narrativeStorageService.getNarrative).mockResolvedValue(null);

      const event = createMockEvent('GET', '/narratives/prompt', { narrativeId: 'non-existent' });
      const result = await NarrativeMetadataController.getPrompt(event);

      expect(result.statusCode).toBe(404);
      const body = JSON.parse(result.body);
      expect(body.success).toBe(false);
      expect(body.error).toBe('Prompt non trouvé');
    });

    it('should return 404 when narrative has no prompt', async () => {
      const { narrativeStorageService } = await import('../../../../src/domains/narratives/services/narrative-storage.service');
      
      const mockNarrative = {
        id: 'narrative-1',
        prompt: null,
        content: 'Test content',
        version: 1,
        createdAt: '2024-01-01T00:00:00Z',
        createdBy: 'user-1',
        isGenerated: true
      };

      vi.mocked(narrativeStorageService.getNarrative).mockResolvedValue(mockNarrative as any);

      const event = createMockEvent('GET', '/narratives/prompt', { narrativeId: 'narrative-1' });
      const result = await NarrativeMetadataController.getPrompt(event);

      expect(result.statusCode).toBe(404);
      const body = JSON.parse(result.body);
      expect(body.success).toBe(false);
    });

    it('should handle service errors', async () => {
      const { narrativeStorageService } = await import('../../../../src/domains/narratives/services/narrative-storage.service');
      
      vi.mocked(narrativeStorageService.getNarrative).mockRejectedValue(new Error('Database error'));

      const event = createMockEvent('GET', '/narratives/prompt', { narrativeId: 'narrative-1' });
      const result = await NarrativeMetadataController.getPrompt(event);

      expect(result.statusCode).toBe(500);
      const body = JSON.parse(result.body);
      expect(body.success).toBe(false);
      expect(body.error).toBe('Erreur lors de la récupération du prompt');
    });
  });

  describe('getModels', () => {
    it('should return available models successfully', async () => {
      const { bedrockService } = await import('../../../../src/domains/narratives/services/bedrock.service');
      
      const mockModels = [
        { id: 'claude-3-haiku', name: 'Claude 3 Haiku' },
        { id: 'claude-3-sonnet', name: 'Claude 3 Sonnet' }
      ];

      vi.mocked(bedrockService.getAvailableModelsFromAWS).mockResolvedValue(mockModels);

      const event = createMockEvent('GET', '/narratives/models');
      const result = await NarrativeMetadataController.getModels(event);

      expect(result.statusCode).toBe(200);
      const body = JSON.parse(result.body);
      expect(body.success).toBe(true);
      expect(body.data.models).toEqual(mockModels);
      expect(body.timestamp).toBeDefined();
    });

    it('should handle service errors', async () => {
      const { bedrockService } = await import('../../../../src/domains/narratives/services/bedrock.service');
      
      vi.mocked(bedrockService.getAvailableModelsFromAWS).mockRejectedValue(new Error('Bedrock error'));

      const event = createMockEvent('GET', '/narratives/models');
      const result = await NarrativeMetadataController.getModels(event);

      expect(result.statusCode).toBe(500);
      const body = JSON.parse(result.body);
      expect(body.success).toBe(false);
      expect(body.error).toBe('Erreur lors de la récupération des modèles disponibles');
    });
  });

  describe('getTest', () => {
    it('should return test data successfully', async () => {
      const event = createMockEvent('GET', '/narratives/test');
      const result = await NarrativeMetadataController.getTest(event);

      expect(result.statusCode).toBe(200);
      const body = JSON.parse(result.body);
      expect(body.success).toBe(true);
      expect(body.data.narratives).toBeDefined();
      expect(body.data.narratives).toHaveLength(1);
      expect(body.data.narratives[0].id).toBe('test-narrative-id');
      expect(body.data.sourceType).toBe('solution-matrix');
      expect(body.data.sourceName).toBe('Test Matrix');
      expect(body.timestamp).toBeDefined();
    });
  });
});
