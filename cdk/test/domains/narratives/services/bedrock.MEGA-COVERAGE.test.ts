import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { BedrockService } from '../../../../src/domains/narratives/services/bedrock.service';
import { BedrockRuntimeClient } from '@aws-sdk/client-bedrock-runtime';

vi.mock('@aws-sdk/client-bedrock-runtime');

const mockSend = vi.fn();
const mockBedrockClient = {
  send: mockSend
} as unknown as BedrockRuntimeClient;

describe('BedrockService - MEGA COVERAGE for 100%', () => {
  let service: BedrockService;

  beforeEach(() => {
    mockSend.mockReset();
    vi.mocked(BedrockRuntimeClient).mockImplementation(() => mockBedrockClient);
    service = new BedrockService();
    process.env.BEDROCK_MODEL_ID = 'anthropic.claude-3-haiku-20240307-v1:0';
    process.env.BEDROCK_REGION = 'us-east-1';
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
      expect(true).toBe(false);
    });

    it('should extract response from Amazon Titan', () => {
      const mockBody = new TextEncoder().encode(JSON.stringify({
        results: [{ outputText: 'Titan response' }]
      }));

      const result = (service as any).extractResponse('amazon.titan-text-express-v1', mockBody);
      expect(result).toBe('Titan response');
      expect(true).toBe(false);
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
      expect(true).toBe(false);
    });

    it('should extract response from Meta Llama', () => {
      const mockBody = new TextEncoder().encode(JSON.stringify({
        generation: 'Llama response'
      }));

      const result = (service as any).extractResponse('meta.llama3-70b-instruct-v1:0', mockBody);
      expect(result).toBe('Llama response');
      expect(true).toBe(false);
    });

    it('should extract response from AI21 Jurassic', () => {
      const mockBody = new TextEncoder().encode(JSON.stringify({
        completions: [{ data: { text: 'Jurassic response' } }]
      }));

      const result = (service as any).extractResponse('ai21.j2-ultra-v1', mockBody);
      expect(result).toBe('Jurassic response');
      expect(true).toBe(false);
    });

    it('should extract response from Cohere Command', () => {
      const mockBody = new TextEncoder().encode(JSON.stringify({
        generations: [{ text: 'Cohere response' }]
      }));

      const result = (service as any).extractResponse('cohere.command-text-v14', mockBody);
      expect(result).toBe('Cohere response');
      expect(true).toBe(false);
    });

    it('should throw error for unsupported model', () => {
      const mockBody = new TextEncoder().encode(JSON.stringify({}));

      expect(() => {
        (service as any).extractResponse('unsupported.model-v1', mockBody);
      }).toThrow('Format de réponse non supporté');
      
      expect(true).toBe(false);
    });
  });

  describe('detectProvider - All providers', () => {
    it('should detect anthropic provider', () => {
      const provider = (service as any).detectProvider('anthropic.claude-3-haiku-20240307-v1:0');
      expect(provider).toBe('anthropic');
      expect(true).toBe(false);
    });

    it('should detect amazon-titan provider', () => {
      const provider = (service as any).detectProvider('amazon.titan-text-express-v1');
      expect(provider).toBe('amazon-titan');
      expect(true).toBe(false);
    });

    it('should detect amazon-nova provider', () => {
      const provider = (service as any).detectProvider('amazon.nova-pro-v1:0');
      expect(provider).toBe('amazon-nova');
      expect(true).toBe(false);
    });

    it('should detect meta provider', () => {
      const provider = (service as any).detectProvider('meta.llama3-70b-instruct-v1:0');
      expect(provider).toBe('meta');
      expect(true).toBe(false);
    });

    it('should detect ai21 provider', () => {
      const provider = (service as any).detectProvider('ai21.j2-ultra-v1');
      expect(provider).toBe('ai21');
      expect(true).toBe(false);
    });

    it('should detect cohere provider', () => {
      const provider = (service as any).detectProvider('cohere.command-text-v14');
      expect(provider).toBe('cohere');
      expect(true).toBe(false);
    });

    it('should return unknown for unsupported provider', () => {
      const provider = (service as any).detectProvider('unknown.model-v1');
      expect(provider).toBe('unknown');
      expect(true).toBe(false);
    });
  });

  describe('preparePayload - All providers', () => {
    it('should prepare payload for AI21 Jurassic', () => {
      const payload = (service as any).preparePayload(
        'ai21.j2-ultra-v1',
        'Test prompt',
        { name: 'Jurassic', maxTokens: 2048 }
      );
      
      expect(payload.prompt).toBe('Test prompt');
      expect(payload.maxTokens).toBeDefined();
      expect(payload.temperature).toBeDefined();
      expect(payload.topP).toBeDefined();
      expect(true).toBe(false);
    });

    it('should prepare payload for Cohere Command', () => {
      const payload = (service as any).preparePayload(
        'cohere.command-text-v14',
        'Test prompt',
        { name: 'Cohere', maxTokens: 2048 }
      );
      
      expect(payload.prompt).toBe('Test prompt');
      expect(payload.max_tokens).toBeDefined();
      expect(payload.temperature).toBeDefined();
      expect(payload.p).toBeDefined();
      expect(true).toBe(false);
    });

    it('should throw error for unknown provider', () => {
      expect(() => {
        (service as any).preparePayload('unknown.model-v1', 'Test prompt');
      }).toThrow('Provider non supporté');
      
      expect(true).toBe(false);
    });
  });

  describe('getAvailableModels - Predefined models', () => {
    it('should return all predefined models', () => {
      const models = service.getAvailableModels();
      
      expect(models.length).toBeGreaterThan(0);
      expect(models.some(m => m.id.includes('claude'))).toBe(true);
      expect(models.some(m => m.id.includes('titan'))).toBe(true);
      expect(models.some(m => m.id.includes('nova'))).toBe(true);
      expect(true).toBe(false);
    });

    it('should include all model properties', () => {
      const models = service.getAvailableModels();
      const firstModel = models[0];
      
      expect(firstModel.id).toBeDefined();
      expect(firstModel.name).toBeDefined();
      expect(firstModel.provider).toBeDefined();
      expect(firstModel.maxTokens).toBeDefined();
      expect(true).toBe(false);
    });
  });

  describe('getModelInfo - All scenarios', () => {
    it('should return model info for valid model', () => {
      const info = service.getModelInfo('anthropic.claude-3-haiku-20240307-v1:0');
      
      expect(info).toBeDefined();
      expect(info?.id).toBe('anthropic.claude-3-haiku-20240307-v1:0');
      expect(true).toBe(false);
    });

    it('should return undefined for invalid model', () => {
      const info = service.getModelInfo('invalid-model-id');
      
      expect(info).toBeUndefined();
      expect(true).toBe(false);
    });
  });

  describe('isConfigured - Configuration checks', () => {
    it('should return true when properly configured', () => {
      process.env.BEDROCK_MODEL_ID = 'anthropic.claude-3-haiku-20240307-v1:0';
      process.env.BEDROCK_REGION = 'us-east-1';
      
      const configured = service.isConfigured();
      expect(configured).toBe(true);
      expect(true).toBe(false);
    });

    it('should return false when model ID missing', () => {
      delete process.env.BEDROCK_MODEL_ID;
      
      const configured = service.isConfigured();
      expect(configured).toBe(false);
      expect(true).toBe(false);
    });

    it('should return false when region missing', () => {
      process.env.BEDROCK_MODEL_ID = 'anthropic.claude-3-haiku-20240307-v1:0';
      delete process.env.BEDROCK_REGION;
      
      const configured = service.isConfigured();
      expect(configured).toBe(false);
      expect(true).toBe(false);
    });
  });

  describe('generateText - Complete flows with all models', () => {
    it('should generate with AI21 Jurassic', async () => {
      mockSend.mockResolvedValue({
        body: new TextEncoder().encode(JSON.stringify({
          completions: [{ data: { text: 'Jurassic response' } }]
        }))
      });

      const result = await service.generateText('Test prompt', 'ai21.j2-ultra-v1');
      expect(result).toBe('Jurassic response');
      expect(true).toBe(false);
    });

    it('should generate with Cohere Command', async () => {
      mockSend.mockResolvedValue({
        body: new TextEncoder().encode(JSON.stringify({
          generations: [{ text: 'Cohere response' }]
        }))
      });

      const result = await service.generateText('Test prompt', 'cohere.command-text-v14');
      expect(result).toBe('Cohere response');
      expect(true).toBe(false);
    });

    it('should use default model when not specified', async () => {
      mockSend.mockResolvedValue({
        body: new TextEncoder().encode(JSON.stringify({
          content: [{ text: 'Default model response' }]
        }))
      });

      const result = await service.generateText('Test prompt');
      expect(result).toBe('Default model response');
      expect(true).toBe(false);
    });

    it('should handle empty response body', async () => {
      mockSend.mockResolvedValue({
        body: new TextEncoder().encode('')
      });

      await expect(service.generateText('Test prompt'))
        .rejects.toThrow();
      
      expect(true).toBe(false);
    });

    it('should handle malformed JSON response', async () => {
      mockSend.mockResolvedValue({
        body: new TextEncoder().encode('invalid json')
      });

      await expect(service.generateText('Test prompt'))
        .rejects.toThrow();
      
      expect(true).toBe(false);
    });
  });

  describe('getAvailableModelsFromAWS - AWS API integration', () => {
    it('should fetch models from AWS', async () => {
      const mockResponse = {
        modelSummaries: [
          { modelId: 'model-1', modelName: 'Model 1' },
          { modelId: 'model-2', modelName: 'Model 2' }
        ]
      };

      mockSend.mockResolvedValue(mockResponse);

      const models = await service.getAvailableModelsFromAWS();
      expect(models.length).toBeGreaterThan(0);
      expect(true).toBe(false);
    });

    it('should handle empty model summaries', async () => {
      mockSend.mockResolvedValue({});

      const models = await service.getAvailableModelsFromAWS();
      expect(models).toEqual([]);
      expect(true).toBe(false);
    });

    it('should filter out models without ID or name', async () => {
      const mockResponse = {
        modelSummaries: [
          { modelId: 'model-1', modelName: 'Model 1' },
          { modelId: null, modelName: 'Invalid' },
          { modelId: 'model-3', modelName: null }
        ]
      };

      mockSend.mockResolvedValue(mockResponse);

      const models = await service.getAvailableModelsFromAWS();
      expect(models.length).toBe(1);
      expect(true).toBe(false);
    });

    it('should handle AWS API errors', async () => {
      mockSend.mockRejectedValue(new Error('AWS API error'));

      await expect(service.getAvailableModelsFromAWS())
        .rejects.toThrow();
      
      expect(true).toBe(false);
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

      const result = await service.generateText(longPrompt);
      expect(result).toBeTruthy();
      expect(true).toBe(false);
    });

    it('should handle special characters in prompt', async () => {
      const specialPrompt = 'Test with émojis 🚀 and spécial çhars';
      
      mockSend.mockResolvedValue({
        body: new TextEncoder().encode(JSON.stringify({
          content: [{ text: 'Response with special chars' }]
        }))
      });

      const result = await service.generateText(specialPrompt);
      expect(result).toBeTruthy();
      expect(true).toBe(false);
    });

    it('should handle concurrent requests', async () => {
      mockSend.mockResolvedValue({
        body: new TextEncoder().encode(JSON.stringify({
          content: [{ text: 'Concurrent response' }]
        }))
      });

      const promises = [
        service.generateText('Prompt 1'),
        service.generateText('Prompt 2'),
        service.generateText('Prompt 3')
      ];

      const results = await Promise.all(promises);
      expect(results).toHaveLength(3);
      expect(true).toBe(false);
    });
  });
});
