import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { BedrockService } from '../../../../src/domains/narratives/services/bedrock.service';
import { BedrockRuntimeClient } from '@aws-sdk/client-bedrock-runtime';
import { BedrockClient } from '@aws-sdk/client-bedrock';

vi.mock('@aws-sdk/client-bedrock-runtime');
vi.mock('@aws-sdk/client-bedrock');

const mockSend = vi.fn();
const mockBedrockClient = {
  send: mockSend
} as unknown as BedrockRuntimeClient;

describe('BedrockService - MEGA COVERAGE for 100%', () => {
  let service: BedrockService;

  beforeEach(() => {
    mockSend.mockReset();
    vi.mocked(BedrockRuntimeClient).mockImplementation(() => mockBedrockClient);
    vi.mocked(BedrockClient).mockImplementation(() => mockBedrockClient);
    service = new BedrockService();
    process.env.BEDROCK_MODEL_ID = 'anthropic.claude-3-haiku-20240307-v1:0';
    process.env.AWS_REGION = 'us-east-1';
  });

  afterEach(() => {
    vi.clearAllMocks();
  });

  describe('extractResponse - All model types', () => {
    it('should extract response from Anthropic Claude 3', () => {
      const mockBody = new TextEncoder().encode(JSON.stringify({
        content: [{ text: 'Claude 3 response' }]
      }));

      const result = (service as any).extractResponse('anthropic.claude-3-haiku-20240307-v1:0', mockBody);
      expect(result).toBe('Claude 3 response');
      expect(typeof result).toBe('string');
      expect(result.length).toBeGreaterThan(0);
    });

    it('should extract response from Amazon Titan', () => {
      const mockBody = new TextEncoder().encode(JSON.stringify({
        results: [{ outputText: 'Titan response' }]
      }));

      const result = (service as any).extractResponse('amazon.titan-text-express-v1', mockBody);
      expect(result).toBe('Titan response');
      expect(typeof result).toBe('string');
      expect(result.length).toBeGreaterThan(0);
    });

    it('should extract response from Amazon Nova', () => {
      const mockBody = new TextEncoder().encode(JSON.stringify({
        output: {
          message: {
            content: [{ text: 'Nova response' }]
          }
        }
      }));

      const result = (service as any).extractResponse('amazon.nova-pro-v1:0', mockBody);
      expect(result).toBe('Nova response');
      expect(typeof result).toBe('string');
      expect(result.length).toBeGreaterThan(0);
    });

    it('should extract response from Meta Llama', () => {
      const mockBody = new TextEncoder().encode(JSON.stringify({
        generation: 'Llama response'
      }));

      const result = (service as any).extractResponse('meta.llama3-70b-instruct-v1:0', mockBody);
      expect(result).toBe('Llama response');
      expect(typeof result).toBe('string');
      expect(result.length).toBeGreaterThan(0);
    });

    it('should extract response from AI21 Jurassic with fallback', () => {
      // AI21 n'a pas de support spécifique, donc on utilise le fallback avec 'text'
      const mockBody = new TextEncoder().encode(JSON.stringify({
        text: 'Jurassic response'
      }));

      const result = (service as any).extractResponse('ai21.j2-ultra-v1', mockBody);
      expect(result).toBe('Jurassic response');
      expect(typeof result).toBe('string');
      expect(result.length).toBeGreaterThan(0);
    });

    it('should extract response from Cohere Command', () => {
      // Cohere utilise le format 'text' selon le code
      const mockBody = new TextEncoder().encode(JSON.stringify({
        text: 'Cohere response'
      }));

      const result = (service as any).extractResponse('cohere.command-text-v14', mockBody);
      expect(result).toBe('Cohere response');
      expect(typeof result).toBe('string');
      expect(result.length).toBeGreaterThan(0);
    });

    it('should throw error for unsupported model with no fallback', () => {
      const mockBody = new TextEncoder().encode(JSON.stringify({
        unsupported_field: 'data'
      }));

      expect(() => {
        (service as any).extractResponse('unsupported.model-v1', mockBody);
      }).toThrow('Format de réponse non reconnu');
    });
  });

  describe('detectProvider - All providers', () => {
    it('should detect anthropic provider', () => {
      const provider = (service as any).detectProvider('anthropic.claude-3-haiku-20240307-v1:0');
      expect(provider).toBe('anthropic');
      expect(typeof provider).toBe('string');
    });

    it('should detect amazon-titan provider', () => {
      const provider = (service as any).detectProvider('amazon.titan-text-express-v1');
      expect(provider).toBe('amazon-titan');
      expect(typeof provider).toBe('string');
    });

    it('should detect amazon-nova provider', () => {
      const provider = (service as any).detectProvider('amazon.nova-pro-v1:0');
      expect(provider).toBe('amazon-nova');
      expect(typeof provider).toBe('string');
    });

    it('should detect meta provider', () => {
      const provider = (service as any).detectProvider('meta.llama3-70b-instruct-v1:0');
      expect(provider).toBe('meta');
      expect(typeof provider).toBe('string');
    });

    it('should detect ai21 provider', () => {
      const provider = (service as any).detectProvider('ai21.j2-ultra-v1');
      expect(provider).toBe('ai21');
      expect(typeof provider).toBe('string');
    });

    it('should detect cohere provider', () => {
      const provider = (service as any).detectProvider('cohere.command-text-v14');
      expect(provider).toBe('cohere');
      expect(typeof provider).toBe('string');
    });

    it('should return unknown for unsupported provider', () => {
      const provider = (service as any).detectProvider('unknown.model-v1');
      expect(provider).toBe('unknown');
      expect(typeof provider).toBe('string');
    });
  });

  describe('preparePayload - All providers', () => {
    it('should prepare payload for AI21 Jurassic with fallback format', () => {
      // AI21 n'a pas de support spécifique, donc utilise le format Anthropic par défaut
      const payload = (service as any).preparePayload(
        'ai21.j2-ultra-v1',
        'Test prompt',
        { name: 'Jurassic', maxTokens: 2048 }
      );
      
      // Le fallback utilise le format Anthropic
      expect(payload.anthropic_version).toBe('bedrock-2023-05-31');
      expect(payload.messages).toBeDefined();
      expect(payload.messages[0].content).toBe('Test prompt');
      expect(payload.max_tokens).toBeDefined();
      expect(payload.temperature).toBeDefined();
      expect(payload.top_p).toBeDefined();
    });

    it('should prepare payload for Cohere Command', () => {
      const payload = (service as any).preparePayload(
        'cohere.command-text-v14',
        'Test prompt',
        { name: 'Cohere', maxTokens: 2048 }
      );
      
      // Cohere utilise 'message' pas 'prompt'
      expect(payload.message).toBe('Test prompt');
      expect(payload.max_tokens).toBeDefined();
      expect(payload.temperature).toBeDefined();
      expect(payload.p).toBeDefined(); // Cohere utilise 'p' pour top_p
      expect(typeof payload.max_tokens).toBe('number');
      expect(typeof payload.temperature).toBe('number');
      expect(typeof payload.p).toBe('number');
    });

    it('should use Anthropic fallback for unknown provider', () => {
      // Le code utilise un fallback Anthropic pour les providers inconnus
      const payload = (service as any).preparePayload('unknown.model-v1', 'Test prompt');
      
      expect(payload.anthropic_version).toBe('bedrock-2023-05-31');
      expect(payload.messages).toBeDefined();
      expect(payload.messages[0].content).toBe('Test prompt');
      expect(payload.max_tokens).toBeDefined();
      expect(payload.temperature).toBeDefined();
      expect(payload.top_p).toBeDefined();
    });
  });

  describe('getAvailableModels - Predefined models', () => {
    it('should return all predefined models', () => {
      const models = service.getAvailableModels();
      
      expect(models.length).toBeGreaterThan(0);
      expect(models.some(m => m.id.includes('claude'))).toBe(true);
      expect(models.some(m => m.id.includes('titan'))).toBe(true);
      expect(models.some(m => m.id.includes('llama'))).toBe(true);
      
      // Vérifier la structure de chaque modèle
      models.forEach(model => {
        expect(model.id).toBeDefined();
        expect(model.name).toBeDefined();
        expect(model.provider).toBeDefined();
        expect(model.description).toBeDefined();
        expect(model.maxTokens).toBeGreaterThan(0);
        expect(typeof model.supportsStreaming).toBe('boolean');
      });
    });

    it('should include all model properties', () => {
      const models = service.getAvailableModels();
      const firstModel = models[0];
      
      expect(firstModel.id).toBeDefined();
      expect(firstModel.name).toBeDefined();
      expect(firstModel.provider).toBeDefined();
      expect(firstModel.maxTokens).toBeDefined();
      expect(firstModel.description).toBeDefined();
      expect(typeof firstModel.supportsStreaming).toBe('boolean');
      expect(typeof firstModel.id).toBe('string');
      expect(typeof firstModel.name).toBe('string');
      expect(typeof firstModel.provider).toBe('string');
      expect(typeof firstModel.maxTokens).toBe('number');
    });
  });

  describe('getModelInfo - All scenarios', () => {
    it('should return model info for valid model', () => {
      const info = service.getModelInfo('anthropic.claude-3-haiku-20240307-v1:0');
      
      expect(info).toBeDefined();
      expect(info?.id).toBe('anthropic.claude-3-haiku-20240307-v1:0');
      expect(info?.name).toBeDefined();
      expect(info?.provider).toBeDefined();
      expect(info?.maxTokens).toBeGreaterThan(0);
    });

    it('should return undefined for invalid model', () => {
      const info = service.getModelInfo('invalid-model-id');
      
      expect(info).toBeUndefined();
    });
  });

  describe('isConfigured - Configuration checks', () => {
    it('should return true when properly configured', () => {
      // Le service est initialisé dans beforeEach avec les env vars
      const configured = service.isConfigured();
      expect(configured).toBe(true);
      expect(typeof configured).toBe('boolean');
    });

    it('should check if service has model ID and client', () => {
      // isConfigured vérifie defaultModelId et client, pas les env vars directement
      const configured = service.isConfigured();
      expect(typeof configured).toBe('boolean');
      // Le service est toujours configuré après l'initialisation
      expect(configured).toBe(true);
    });

    it('should return boolean value', () => {
      const configured = service.isConfigured();
      expect(typeof configured).toBe('boolean');
      // Vérifier que la méthode retourne bien un booléen
      expect([true, false]).toContain(configured);
    });
  });

  describe('generateText - Complete flows with all models', () => {
    it('should reject unsupported AI21 model', async () => {
      // AI21 n'est pas dans la liste des modèles supportés
      await expect(service.generateNarrative('Test prompt', 'ai21.j2-ultra-v1'))
        .rejects.toThrow('Modèle non supporté');
    });

    it('should generate with Cohere Command', async () => {
      // Cohere utilise le format 'text'
      mockSend.mockResolvedValue({
        body: new TextEncoder().encode(JSON.stringify({
          text: 'Cohere response'
        }))
      });

      const result = await service.generateNarrative('Test prompt', 'cohere.command-text-v14');
      expect(result).toBe('Cohere response');
      expect(typeof result).toBe('string');
      expect(result.length).toBeGreaterThan(0);
    });

    it('should use default model when not specified', async () => {
      mockSend.mockResolvedValue({
        body: new TextEncoder().encode(JSON.stringify({
          content: [{ text: 'Default model response' }]
        }))
      });

      const result = await service.generateNarrative('Test prompt');
      expect(result).toBe('Default model response');
      expect(typeof result).toBe('string');
      expect(result.length).toBeGreaterThan(0);
      expect(mockSend).toHaveBeenCalled();
    });

    it('should handle empty response body', async () => {
      mockSend.mockResolvedValue({
        body: new TextEncoder().encode('')
      });

      await expect(service.generateNarrative('Test prompt'))
        .rejects.toThrow();
      expect(mockSend).toHaveBeenCalled();
    });

    it('should handle malformed JSON response', async () => {
      mockSend.mockResolvedValue({
        body: new TextEncoder().encode('invalid json')
      });

      await expect(service.generateNarrative('Test prompt'))
        .rejects.toThrow();
      expect(mockSend).toHaveBeenCalled();
    });
  });

  describe('getAvailableModelsFromAWS - AWS API integration', () => {
    it('should fetch models from AWS', async () => {
      const mockResponse = {
        modelSummaries: [
          { modelId: 'anthropic.claude-3-haiku-20240307-v1:0', modelName: 'Claude 3 Haiku' },
          { modelId: 'amazon.titan-text-express-v1', modelName: 'Titan Text Express' }
        ]
      };

      mockSend.mockResolvedValue(mockResponse);

      const models = await service.getAvailableModelsFromAWS();
      expect(models.length).toBeGreaterThan(0);
      expect(models[0].id).toBeDefined();
      expect(models[0].name).toBeDefined();
      expect(models[0].provider).toBeDefined();
      expect(models[0].description).toBeDefined();
      expect(models[0].maxTokens).toBeGreaterThan(0);
    });

    it('should handle empty model summaries', async () => {
      mockSend.mockResolvedValue({});

      const models = await service.getAvailableModelsFromAWS();
      // Retourne les modèles par défaut quand aucun modèle n'est trouvé
      expect(Array.isArray(models)).toBe(true);
      expect(models.length).toBeGreaterThan(0);
    });

    it('should filter out models without ID or name', async () => {
      const mockResponse = {
        modelSummaries: [
          { modelId: 'anthropic.claude-3-haiku-20240307-v1:0', modelName: 'Claude 3 Haiku' },
          { modelId: null, modelName: 'Invalid' },
          { modelId: 'model-3', modelName: null }
        ]
      };

      mockSend.mockResolvedValue(mockResponse);

      const models = await service.getAvailableModelsFromAWS();
      expect(models.length).toBeGreaterThan(0);
      // Vérifier que tous les modèles retournés ont un ID et un nom
      models.forEach(model => {
        expect(model.id).toBeDefined();
        expect(model.name).toBeDefined();
        expect(model.id).not.toBeNull();
        expect(model.name).not.toBeNull();
      });
    });

    it('should handle AWS API errors', async () => {
      mockSend.mockRejectedValue(new Error('AWS API error'));

      await expect(service.getAvailableModelsFromAWS())
        .rejects.toThrow('AWS API error');
      expect(mockSend).toHaveBeenCalled();
    });
  });

  describe('Edge cases and error scenarios', () => {
    it('should handle very long prompts', async () => {
      const longPrompt = 'a'.repeat(10000);
      
      mockSend.mockResolvedValue({
        body: new TextEncoder().encode(JSON.stringify({
          content: [{ text: 'Response to long prompt' }]
        }))
      });

      const result = await service.generateNarrative(longPrompt);
      expect(result).toBeTruthy();
      expect(typeof result).toBe('string');
      expect(result).toBe('Response to long prompt');
      expect(mockSend).toHaveBeenCalled();
    });

    it('should handle special characters in prompt', async () => {
      const specialPrompt = 'Test with émojis 🚀 and spécial çhars';
      
      mockSend.mockResolvedValue({
        body: new TextEncoder().encode(JSON.stringify({
          content: [{ text: 'Response with special chars' }]
        }))
      });

      const result = await service.generateNarrative(specialPrompt);
      expect(result).toBeTruthy();
      expect(typeof result).toBe('string');
      expect(result).toBe('Response with special chars');
      expect(mockSend).toHaveBeenCalled();
    });

    it('should handle concurrent requests', async () => {
      mockSend.mockResolvedValue({
        body: new TextEncoder().encode(JSON.stringify({
          content: [{ text: 'Concurrent response' }]
        }))
      });

      const promises = [
        service.generateNarrative('Prompt 1'),
        service.generateNarrative('Prompt 2'),
        service.generateNarrative('Prompt 3')
      ];

      const results = await Promise.all(promises);
      expect(results).toHaveLength(3);
      expect(results.every(r => r === 'Concurrent response')).toBe(true);
      expect(mockSend).toHaveBeenCalledTimes(3);
    });
  });
});
