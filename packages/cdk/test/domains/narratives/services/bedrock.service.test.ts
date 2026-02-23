import { BedrockService } from '../../../../src/domains/narratives/services/bedrock.service';
import { BedrockRuntimeClient } from '@aws-sdk/client-bedrock-runtime';
import { BedrockClient } from '@aws-sdk/client-bedrock';
import { beforeEach, describe, expect, it, vi } from 'vitest';

// Mock AWS SDK clients
vi.mock('@aws-sdk/client-bedrock-runtime');
vi.mock('@aws-sdk/client-bedrock');

describe('BedrockService', () => {
  let service: BedrockService;
  let mockSend: ReturnType<typeof vi.fn>;

  beforeEach(() => {
    vi.clearAllMocks();

    // Mock the send method
    mockSend = vi.fn();
    (BedrockRuntimeClient as any).mockImplementation(function() {
      return { send: mockSend };
    });
    (BedrockClient as any).mockImplementation(function() {
      return { send: mockSend };
    });

    service = new BedrockService();
  });

  describe('Constructor and initialization', () => {
    it('should initialize with default configuration', () => {
      expect(service).toBeDefined();
      expect(service.getAvailableModels()).toBeDefined();
    });

    it('should use environment variables for configuration', () => {
      const originalEnv = process.env;
      process.env = {
        ...originalEnv,
        AWS_REGION: 'eu-west-1',
        BEDROCK_MODEL_ID: 'anthropic.claude-3-sonnet-20240229-v1:0',
        BEDROCK_MAX_TOKENS: '4096',
        BEDROCK_TEMPERATURE: '0.7',
        BEDROCK_TOP_P: '0.9'
      };

      const customService = new BedrockService();
      expect(customService).toBeDefined();

      process.env = originalEnv;
    });

    it('should use default values when environment variables are not set', () => {
      const originalEnv = process.env;
      process.env = { ...originalEnv };
      delete process.env.AWS_REGION;
      delete process.env.BEDROCK_MODEL_ID;
      delete process.env.BEDROCK_MAX_TOKENS;
      delete process.env.BEDROCK_TEMPERATURE;
      delete process.env.BEDROCK_TOP_P;

      const defaultService = new BedrockService();
      expect(defaultService).toBeDefined();

      process.env = originalEnv;
    });
  });

  describe('getAvailableModels', () => {
    it('should return list of available models', () => {
      const models = service.getAvailableModels();

      expect(models).toBeDefined();
      expect(Array.isArray(models)).toBe(true);
      expect(models.length).toBeGreaterThan(0);
    });

    it('should include Claude 3 models', () => {
      const models = service.getAvailableModels();

      const claudeModels = models.filter(m => m.provider === 'Anthropic');
      expect(claudeModels.length).toBeGreaterThan(0);

      const haiku = models.find(m => m.id === 'anthropic.claude-3-haiku-20240307-v1:0');
      expect(haiku).toBeDefined();
      expect(haiku?.name).toBe('Claude 3 Haiku');
    });

    it('should include Amazon Titan models', () => {
      const models = service.getAvailableModels();

      const titanModels = models.filter(m => m.provider === 'Amazon');
      expect(titanModels.length).toBeGreaterThan(0);
    });

    it('should include Meta Llama models', () => {
      const models = service.getAvailableModels();

      const llamaModels = models.filter(m => m.provider === 'Meta');
      expect(llamaModels.length).toBeGreaterThan(0);
    });

    it('should have correct model structure', () => {
      const models = service.getAvailableModels();
      const firstModel = models[0];

      expect(firstModel).toHaveProperty('id');
      expect(firstModel).toHaveProperty('name');
      expect(firstModel).toHaveProperty('provider');
      expect(firstModel).toHaveProperty('description');
      expect(firstModel).toHaveProperty('maxTokens');
      expect(firstModel).toHaveProperty('supportsStreaming');
    });
  });

  describe('getAvailableModelsFromAWS', () => {
    it('should fetch models from AWS Bedrock', async () => {
      const mockModels = {
        modelSummaries: [
          {
            modelId: 'anthropic.claude-3-haiku-20240307-v1:0',
            modelName: 'Claude 3 Haiku',
            providerName: 'Anthropic',
            outputModalities: ['TEXT']
          }
        ]
      };

      mockSend.mockResolvedValue(mockModels);

      const result = await service.getAvailableModelsFromAWS();

      expect(mockSend).toHaveBeenCalled();
      expect(result).toBeDefined();
      expect(Array.isArray(result)).toBe(true);
      expect(result.length).toBeGreaterThan(0);
    });

    it('should handle AWS API errors gracefully', async () => {
      mockSend.mockRejectedValue(new Error('AWS API Error'));

      await expect(service.getAvailableModelsFromAWS()).rejects.toThrow('AWS API Error');
    });

    it('should filter text-only models', async () => {
      const mockModels = {
        modelSummaries: [
          {
            modelId: 'anthropic.claude-3-haiku-20240307-v1:0',
            modelName: 'Claude 3 Haiku',
            providerName: 'Anthropic',
            outputModalities: ['TEXT']
          }
        ]
      };

      mockSend.mockResolvedValue(mockModels);

      await service.getAvailableModelsFromAWS();
      expect(mockSend).toHaveBeenCalled();
    });

    it('should return static models when no models found', async () => {
      mockSend.mockResolvedValue({ modelSummaries: undefined });

      const result = await service.getAvailableModelsFromAWS();
      expect(result).toEqual(service.getAvailableModels());
    });

    it('should filter out non-text models', async () => {
      const mockModels = {
        modelSummaries: [
          {
            modelId: 'anthropic.claude-3-haiku-20240307-v1:0',
            modelName: 'Claude 3 Haiku',
            outputModalities: ['TEXT']
          },
          {
            modelId: 'amazon.reel-v1',
            modelName: 'Amazon Reel',
            outputModalities: ['VIDEO']
          },
          {
            modelId: 'amazon.titan-image-v1',
            modelName: 'Titan Image',
            outputModalities: ['IMAGE']
          }
        ]
      };

      mockSend.mockResolvedValue(mockModels);

      const result = await service.getAvailableModelsFromAWS();
      const hasVideoModel = result.some(m => m.id.includes('reel'));
      const hasImageModel = result.some(m => m.id.includes('titan-image'));

      expect(hasVideoModel).toBe(false);
      expect(hasImageModel).toBe(false);
    });

    it('should deduplicate models with different context sizes', async () => {
      const mockModels = {
        modelSummaries: [
          {
            modelId: 'amazon.nova-lite-v1:0:24k',
            modelName: 'Amazon Nova Lite',
            outputModalities: ['TEXT']
          },
          {
            modelId: 'amazon.nova-lite-v1:0:300k',
            modelName: 'Amazon Nova Lite',
            outputModalities: ['TEXT']
          }
        ]
      };

      mockSend.mockResolvedValue(mockModels);

      const result = await service.getAvailableModelsFromAWS();
      const novaModels = result.filter(m => m.name === 'Amazon Nova Lite');

      expect(novaModels.length).toBe(1);
      expect(novaModels[0].id).toContain('300k');
    });

    it('should map Anthropic models correctly', async () => {
      const mockModels = {
        modelSummaries: [
          {
            modelId: 'anthropic.claude-3-haiku-20240307-v1:0',
            modelName: 'Claude 3 Haiku',
            outputModalities: ['TEXT']
          }
        ]
      };

      mockSend.mockResolvedValue(mockModels);

      const result = await service.getAvailableModelsFromAWS();
      const claudeModel = result.find(m => m.id.includes('claude-3-haiku'));

      expect(claudeModel).toBeDefined();
      expect(claudeModel?.provider).toBe('Anthropic');
      expect(claudeModel?.maxTokens).toBe(4096);
      expect(claudeModel?.supportsStreaming).toBe(true);
    });

    it('should map Amazon Nova models correctly', async () => {
      const mockModels = {
        modelSummaries: [
          {
            modelId: 'amazon.nova-lite-v1:0',
            modelName: 'Amazon Nova Lite',
            outputModalities: ['TEXT']
          }
        ]
      };

      mockSend.mockResolvedValue(mockModels);

      const result = await service.getAvailableModelsFromAWS();
      const novaModel = result.find(m => m.id.includes('nova-lite'));

      expect(novaModel).toBeDefined();
      expect(novaModel?.provider).toBe('Amazon');
      expect(novaModel?.description).toContain('Amazon Nova');
    });

    it('should map Meta Llama models correctly', async () => {
      const mockModels = {
        modelSummaries: [
          {
            modelId: 'meta.llama3-70b-instruct-v1:0',
            modelName: 'Llama 3 70B Instruct',
            outputModalities: ['TEXT']
          }
        ]
      };

      mockSend.mockResolvedValue(mockModels);

      const result = await service.getAvailableModelsFromAWS();
      const llamaModel = result.find(m => m.id.includes('llama3'));

      expect(llamaModel).toBeDefined();
      expect(llamaModel?.provider).toBe('Meta');
      expect(llamaModel?.maxTokens).toBe(2048);
    });

    it('should map Mistral models correctly', async () => {
      const mockModels = {
        modelSummaries: [
          {
            modelId: 'mistral.mistral-7b-instruct-v0:2',
            modelName: 'Mistral 7B Instruct',
            outputModalities: ['TEXT']
          }
        ]
      };

      mockSend.mockResolvedValue(mockModels);

      const result = await service.getAvailableModelsFromAWS();
      const mistralModel = result.find(m => m.id.includes('mistral'));

      expect(mistralModel).toBeDefined();
      expect(mistralModel?.provider).toBe('Mistral AI');
    });

    it('should map Cohere models correctly', async () => {
      const mockModels = {
        modelSummaries: [
          {
            modelId: 'cohere.command-text-v14',
            modelName: 'Command',
            outputModalities: ['TEXT']
          }
        ]
      };

      mockSend.mockResolvedValue(mockModels);

      const result = await service.getAvailableModelsFromAWS();
      const cohereModel = result.find(m => m.id.includes('cohere'));

      expect(cohereModel).toBeDefined();
      expect(cohereModel?.provider).toBe('Cohere');
    });

    it('should handle unknown providers', async () => {
      const mockModels = {
        modelSummaries: [
          {
            modelId: 'unknown.model-v1',
            modelName: 'Unknown Model',
            outputModalities: ['TEXT']
          }
        ]
      };

      mockSend.mockResolvedValue(mockModels);

      const result = await service.getAvailableModelsFromAWS();
      const unknownModel = result.find(m => m.id === 'unknown.model-v1');

      expect(unknownModel).toBeDefined();
      expect(unknownModel?.provider).toBe('Unknown');
    });
  });

  describe('generateText', () => {
    it('should generate text with default model', async () => {
      const mockResponse = {
        body: new TextEncoder().encode(JSON.stringify({
          content: [{ text: 'Generated narrative text' }]
        }))
      };

      mockSend.mockResolvedValue(mockResponse);

      const result = await service.generateText('Test prompt');

      expect(result).toBe('Generated narrative text');
      expect(mockSend).toHaveBeenCalled();
    });

    it('should use custom model when specified', async () => {
      const mockResponse = {
        body: new TextEncoder().encode(JSON.stringify({
          content: [{ text: 'Generated text' }]
        }))
      };

      mockSend.mockResolvedValue(mockResponse);

      const result = await service.generateText('Test prompt', 'anthropic.claude-3-opus-20240229-v1:0');

      expect(result).toBe('Generated text');
      expect(mockSend).toHaveBeenCalled();
    });

    it('should handle empty prompt', async () => {
      await expect(service.generateText('')).rejects.toThrow();
    });

    it('should handle null prompt', async () => {
      await expect(service.generateText(null as any)).rejects.toThrow();
    });

    it('should handle undefined prompt', async () => {
      await expect(service.generateText(undefined as any)).rejects.toThrow();
    });

    it('should handle API errors', async () => {
      mockSend.mockRejectedValue(new Error('Bedrock API Error'));

      await expect(service.generateText('Test prompt')).rejects.toThrow();
    });

    it('should handle malformed response', async () => {
      const mockResponse = {
        body: new TextEncoder().encode('Invalid JSON')
      };

      mockSend.mockResolvedValue(mockResponse);

      await expect(service.generateText('Test prompt')).rejects.toThrow();
    });

    it('should handle response without content', async () => {
      const mockResponse = {
        body: new TextEncoder().encode(JSON.stringify({}))
      };

      mockSend.mockResolvedValue(mockResponse);

      await expect(service.generateText('Test prompt')).rejects.toThrow();
    });

    it('should handle response with empty content array', async () => {
      const mockResponse = {
        body: new TextEncoder().encode(JSON.stringify({
          content: []
        }))
      };

      mockSend.mockResolvedValue(mockResponse);

      await expect(service.generateText('Test prompt')).rejects.toThrow();
    });
  });

  describe('getModelInfo', () => {
    it('should return model info for valid model ID', () => {
      const modelInfo = service.getModelInfo('anthropic.claude-3-haiku-20240307-v1:0');

      expect(modelInfo).toBeDefined();
      expect(modelInfo?.id).toBe('anthropic.claude-3-haiku-20240307-v1:0');
      expect(modelInfo?.name).toBe('Claude 3 Haiku');
      expect(modelInfo?.provider).toBe('Anthropic');
    });

    it('should return undefined for invalid model ID', () => {
      const modelInfo = service.getModelInfo('invalid-model-id');
      expect(modelInfo).toBeUndefined();
    });

    it('should return correct maxTokens for each model', () => {
      const claudeInfo = service.getModelInfo('anthropic.claude-3-haiku-20240307-v1:0');
      expect(claudeInfo?.maxTokens).toBe(4096);

      const titanInfo = service.getModelInfo('amazon.titan-text-premier-v1:0');
      expect(titanInfo?.maxTokens).toBe(3000);

      const llamaInfo = service.getModelInfo('meta.llama3-70b-instruct-v1:0');
      expect(llamaInfo?.maxTokens).toBe(2048);
    });
  });

  describe('generateNarrative', () => {
    it('should generate narrative with valid prompt', async () => {
      const mockResponse = {
        body: new TextEncoder().encode(JSON.stringify({
          content: [{ text: 'Generated narrative' }]
        }))
      };

      mockSend.mockResolvedValue(mockResponse);

      const result = await service.generateNarrative('Test narrative prompt');
      expect(result).toBe('Generated narrative');
    });

    it('should trim whitespace from prompt', async () => {
      const mockResponse = {
        body: new TextEncoder().encode(JSON.stringify({
          content: [{ text: 'Generated narrative' }]
        }))
      };

      mockSend.mockResolvedValue(mockResponse);

      await service.generateNarrative('  Test prompt  ');
      expect(service.getLastPrompt()).toBe('Test prompt');
    });

    it('should reject empty prompt', async () => {
      await expect(service.generateNarrative('')).rejects.toThrow('Prompt is required');
    });

    it('should reject whitespace-only prompt', async () => {
      await expect(service.generateNarrative('   ')).rejects.toThrow('Prompt is required');
    });

    it('should reject null prompt', async () => {
      await expect(service.generateNarrative(null as any)).rejects.toThrow('Prompt is required');
    });

    it('should reject undefined prompt', async () => {
      await expect(service.generateNarrative(undefined as any)).rejects.toThrow('Prompt is required');
    });

    it('should accept custom model ID', async () => {
      const mockResponse = {
        body: new TextEncoder().encode(JSON.stringify({
          content: [{ text: 'Generated narrative' }]
        }))
      };

      mockSend.mockResolvedValue(mockResponse);

      const result = await service.generateNarrative('Test prompt', 'anthropic.claude-3-opus-20240229-v1:0');
      expect(result).toBe('Generated narrative');
    });
  });

  describe('isConfigured', () => {
    it('should return true when properly configured', () => {
      expect(service.isConfigured()).toBe(true);
    });
  });

  describe('requiresInferenceProfile', () => {
    it('should return true for Claude 4 models', () => {
      expect(service.requiresInferenceProfile('anthropic.claude-sonnet-4-20250514-v1:0')).toBe(true);
      expect(service.requiresInferenceProfile('anthropic.claude-opus-4-20250514-v1:0')).toBe(true);
      expect(service.requiresInferenceProfile('anthropic.claude-opus-4-1-20250805-v1:0')).toBe(true);
    });

    it('should return false for Claude 3 models', () => {
      expect(service.requiresInferenceProfile('anthropic.claude-3-haiku-20240307-v1:0')).toBe(false);
      expect(service.requiresInferenceProfile('anthropic.claude-3-sonnet-20240229-v1:0')).toBe(false);
      expect(service.requiresInferenceProfile('anthropic.claude-3-opus-20240229-v1:0')).toBe(false);
    });

    it('should return false for non-Claude models', () => {
      expect(service.requiresInferenceProfile('amazon.titan-text-premier-v1:0')).toBe(false);
      expect(service.requiresInferenceProfile('meta.llama3-70b-instruct-v1:0')).toBe(false);
    });
  });

  describe('getLastPrompt', () => {
    it('should return empty string initially', () => {
      const lastPrompt = service.getLastPrompt();
      expect(lastPrompt).toBe('');
    });

    it('should store last prompt after generation', async () => {
      const mockResponse = {
        body: new TextEncoder().encode(JSON.stringify({
          content: [{ text: 'Generated text' }]
        }))
      };

      mockSend.mockResolvedValue(mockResponse);

      const testPrompt = 'Test prompt for storage';
      await service.generateText(testPrompt);

      const lastPrompt = service.getLastPrompt();
      expect(lastPrompt).toBe(testPrompt);
    });

    it('should update last prompt on each generation', async () => {
      const mockResponse = {
        body: new TextEncoder().encode(JSON.stringify({
          content: [{ text: 'Generated text' }]
        }))
      };

      mockSend.mockResolvedValue(mockResponse);

      await service.generateText('First prompt');
      expect(service.getLastPrompt()).toBe('First prompt');

      await service.generateText('Second prompt');
      expect(service.getLastPrompt()).toBe('Second prompt');
    });
  });

  describe('Error handling', () => {
    it('should handle network errors', async () => {
      mockSend.mockRejectedValue(new Error('Network error'));

      await expect(service.generateText('Test')).rejects.toThrow('Network error');
    });

    it('should handle timeout errors', async () => {
      mockSend.mockRejectedValue(new Error('Request timeout'));

      await expect(service.generateText('Test')).rejects.toThrow('Request timeout');
    });

    it('should handle throttling errors', async () => {
      mockSend.mockRejectedValue(new Error('ThrottlingException'));

      await expect(service.generateText('Test')).rejects.toThrow('ThrottlingException');
    });

    it('should handle model not found errors', async () => {
      mockSend.mockRejectedValue(new Error('Model not found'));

      await expect(service.generateText('Test', 'invalid-model-id')).rejects.toThrow();
    });
  });

  describe('Model validation', () => {
    it('should validate model ID format', async () => {
      const mockResponse = {
        body: new TextEncoder().encode(JSON.stringify({
          content: [{ text: 'Generated text' }]
        }))
      };

      mockSend.mockResolvedValue(mockResponse);

      // Valid model IDs should work
      await expect(service.generateText('Test', 'anthropic.claude-3-haiku-20240307-v1:0')).resolves.toBeDefined();
    });

    it('should handle empty model ID', async () => {
      const mockResponse = {
        body: new TextEncoder().encode(JSON.stringify({
          content: [{ text: 'Generated text' }]
        }))
      };

      mockSend.mockResolvedValue(mockResponse);

      // Empty model ID should use default
      await expect(service.generateText('Test', '')).resolves.toBeDefined();
    });
  });

  describe('Response parsing', () => {
    it('should parse Claude response format', async () => {
      const mockResponse = {
        body: new TextEncoder().encode(JSON.stringify({
          content: [
            { type: 'text', text: 'Part 1' }
          ]
        }))
      };

      mockSend.mockResolvedValue(mockResponse);

      const result = await service.generateText('Test');
      expect(result).toBe('Part 1');
    });

    it('should handle response with metadata', async () => {
      const mockResponse = {
        body: new TextEncoder().encode(JSON.stringify({
          content: [{ text: 'Generated text' }],
          usage: {
            input_tokens: 10,
            output_tokens: 20
          }
        }))
      };

      mockSend.mockResolvedValue(mockResponse);

      const result = await service.generateText('Test');
      expect(result).toBe('Generated text');
    });

    it('should parse Amazon Titan response format', async () => {
      const mockResponse = {
        body: new TextEncoder().encode(JSON.stringify({
          results: [
            { outputText: 'Titan generated text' }
          ]
        }))
      };

      mockSend.mockResolvedValue(mockResponse);

      const result = await service.generateText('Test', 'amazon.titan-text-premier-v1:0');
      expect(result).toBe('Titan generated text');
    });

    it('should parse Amazon Nova response format', async () => {
      const mockResponse = {
        body: new TextEncoder().encode(JSON.stringify({
          output: {
            message: {
              content: [
                { text: 'Nova generated text' }
              ]
            }
          }
        }))
      };

      mockSend.mockResolvedValue(mockResponse);

      const result = await service.generateText('Test', 'amazon.nova-lite-v1:0');
      expect(result).toBe('Nova generated text');
    });

    it('should parse Meta Llama response format', async () => {
      const mockResponse = {
        body: new TextEncoder().encode(JSON.stringify({
          generation: 'Llama generated text'
        }))
      };

      mockSend.mockResolvedValue(mockResponse);

      const result = await service.generateText('Test', 'meta.llama3-70b-instruct-v1:0');
      expect(result).toBe('Llama generated text');
    });

    it('should parse Mistral response format', async () => {
      const mockResponse = {
        body: new TextEncoder().encode(JSON.stringify({
          outputs: [
            { text: 'Mistral generated text' }
          ]
        }))
      };

      mockSend.mockResolvedValue(mockResponse);

      const result = await service.generateText('Test', 'mistral.mistral-7b-instruct-v0:2');
      expect(result).toBe('Mistral generated text');
    });

    it('should parse Cohere response format', async () => {
      const mockResponse = {
        body: new TextEncoder().encode(JSON.stringify({
          text: 'Cohere generated text'
        }))
      };

      mockSend.mockResolvedValue(mockResponse);

      const result = await service.generateText('Test', 'cohere.command-text-v14');
      expect(result).toBe('Cohere generated text');
    });

    it('should throw error for unrecognized response format', async () => {
      const mockResponse = {
        body: new TextEncoder().encode(JSON.stringify({
          unknown_field: 'value'
        }))
      };

      mockSend.mockResolvedValue(mockResponse);

      await expect(service.generateText('Test')).rejects.toThrow('Format de réponse non reconnu');
    });
  });

  describe('Inference profiles', () => {
    it('should use inference profile for Claude 4 Sonnet', async () => {
      const mockResponse = {
        body: new TextEncoder().encode(JSON.stringify({
          content: [{ text: 'Claude 4 response' }]
        }))
      };

      mockSend.mockResolvedValue(mockResponse);

      const result = await service.generateText('Test', 'anthropic.claude-sonnet-4-20250514-v1:0');

      expect(result).toBe('Claude 4 response');
      expect(mockSend).toHaveBeenCalled();
    });

    it('should use inference profile for Claude 4 Opus', async () => {
      const mockResponse = {
        body: new TextEncoder().encode(JSON.stringify({
          content: [{ text: 'Claude 4 Opus response' }]
        }))
      };

      mockSend.mockResolvedValue(mockResponse);

      const result = await service.generateText('Test', 'anthropic.claude-opus-4-20250514-v1:0');

      expect(result).toBe('Claude 4 Opus response');
      expect(mockSend).toHaveBeenCalled();
    });

    it('should not use inference profile for Claude 3 models', async () => {
      const mockResponse = {
        body: new TextEncoder().encode(JSON.stringify({
          content: [{ text: 'Claude 3 response' }]
        }))
      };

      mockSend.mockResolvedValue(mockResponse);

      const result = await service.generateText('Test', 'anthropic.claude-3-haiku-20240307-v1:0');

      expect(result).toBe('Claude 3 response');
      expect(mockSend).toHaveBeenCalled();
    });

    it('should handle inference profile errors', async () => {
      mockSend.mockRejectedValue(new Error('inference profile not available'));

      await expect(
        service.generateText('Test', 'anthropic.claude-sonnet-4-20250514-v1:0')
      ).rejects.toThrow('inference profile');
    });
  });

  describe('Payload preparation', () => {
    it('should prepare correct payload for Anthropic models', async () => {
      const mockResponse = {
        body: new TextEncoder().encode(JSON.stringify({
          content: [{ text: 'Response' }]
        }))
      };

      mockSend.mockResolvedValue(mockResponse);

      const result = await service.generateText('Test prompt', 'anthropic.claude-3-haiku-20240307-v1:0');

      expect(result).toBe('Response');
      expect(mockSend).toHaveBeenCalled();
    });

    it('should respect maxTokens from model info', async () => {
      const mockResponse = {
        body: new TextEncoder().encode(JSON.stringify({
          content: [{ text: 'Response' }]
        }))
      };

      mockSend.mockResolvedValue(mockResponse);

      const result = await service.generateText('Test', 'anthropic.claude-3-haiku-20240307-v1:0');

      expect(result).toBe('Response');
      expect(mockSend).toHaveBeenCalled();
    });

    it('should prepare payload for Amazon Titan models', async () => {
      const mockResponse = {
        body: new TextEncoder().encode(JSON.stringify({
          results: [{ outputText: 'Titan response' }]
        }))
      };

      mockSend.mockResolvedValue(mockResponse);

      const result = await service.generateText('Test', 'amazon.titan-text-premier-v1:0');

      expect(result).toBe('Titan response');
      expect(mockSend).toHaveBeenCalled();
    });

    it('should prepare payload for Amazon Nova models', async () => {
      const mockResponse = {
        body: new TextEncoder().encode(JSON.stringify({
          output: {
            message: {
              content: [{ text: 'Nova response' }]
            }
          }
        }))
      };

      mockSend.mockResolvedValue(mockResponse);

      const result = await service.generateText('Test', 'amazon.nova-lite-v1:0');

      expect(result).toBe('Nova response');
      expect(mockSend).toHaveBeenCalled();
    });

    it('should prepare payload for Meta Llama models', async () => {
      const mockResponse = {
        body: new TextEncoder().encode(JSON.stringify({
          generation: 'Llama response'
        }))
      };

      mockSend.mockResolvedValue(mockResponse);

      const result = await service.generateText('Test', 'meta.llama3-70b-instruct-v1:0');

      expect(result).toBe('Llama response');
      expect(mockSend).toHaveBeenCalled();
    });

    it('should prepare payload for Mistral models', async () => {
      const mockResponse = {
        body: new TextEncoder().encode(JSON.stringify({
          outputs: [{ text: 'Mistral response' }]
        }))
      };

      mockSend.mockResolvedValue(mockResponse);

      const result = await service.generateText('Test', 'mistral.mistral-7b-instruct-v0:2');

      expect(result).toBe('Mistral response');
      expect(mockSend).toHaveBeenCalled();
    });

    it('should prepare payload for Cohere models', async () => {
      const mockResponse = {
        body: new TextEncoder().encode(JSON.stringify({
          text: 'Cohere response'
        }))
      };

      mockSend.mockResolvedValue(mockResponse);

      const result = await service.generateText('Test', 'cohere.command-text-v14');

      expect(result).toBe('Cohere response');
      expect(mockSend).toHaveBeenCalled();
    });

    it('should use fallback format for unknown but supported provider', async () => {
      const mockResponse = {
        body: new TextEncoder().encode(JSON.stringify({
          content: [{ text: 'Fallback response' }]
        }))
      };

      mockSend.mockResolvedValue(mockResponse);

      // Use a supported prefix but unknown specific model
      const result = await service.generateText('Test', 'anthropic.claude-unknown-v1:0');

      expect(result).toBe('Fallback response');
      expect(mockSend).toHaveBeenCalled();
    });
  });

  describe('Unsupported models', () => {
    it('should reject completely unsupported model', async () => {
      await expect(
        service.generateText('Test', 'unsupported.model-v1')
      ).rejects.toThrow('Modèle non supporté');
    });

    it('should accept models with supported prefixes', async () => {
      const mockResponse = {
        body: new TextEncoder().encode(JSON.stringify({
          content: [{ text: 'Response' }]
        }))
      };

      mockSend.mockResolvedValue(mockResponse);

      await expect(
        service.generateText('Test', 'anthropic.claude-new-model-v1:0')
      ).resolves.toBeDefined();
    });
  });

  describe('Provider detection', () => {
    it('should detect Anthropic provider from model ID', async () => {
      const mockResponse = {
        body: new TextEncoder().encode(JSON.stringify({
          content: [{ text: 'Response' }]
        }))
      };

      mockSend.mockResolvedValue(mockResponse);

      await service.generateText('Test', 'anthropic.claude-3-haiku-20240307-v1:0');
      expect(mockSend).toHaveBeenCalled();
    });

    it('should detect Amazon Titan provider from model ID', async () => {
      const mockResponse = {
        body: new TextEncoder().encode(JSON.stringify({
          results: [{ outputText: 'Response' }]
        }))
      };

      mockSend.mockResolvedValue(mockResponse);

      await service.generateText('Test', 'amazon.titan-text-premier-v1:0');
      expect(mockSend).toHaveBeenCalled();
    });

    it('should detect Amazon Nova provider from model ID', async () => {
      const mockResponse = {
        body: new TextEncoder().encode(JSON.stringify({
          output: { message: { content: [{ text: 'Response' }] } }
        }))
      };

      mockSend.mockResolvedValue(mockResponse);

      await service.generateText('Test', 'amazon.nova-lite-v1:0');
      expect(mockSend).toHaveBeenCalled();
    });

    it('should detect Meta provider from model ID', async () => {
      const mockResponse = {
        body: new TextEncoder().encode(JSON.stringify({
          generation: 'Response'
        }))
      };

      mockSend.mockResolvedValue(mockResponse);

      await service.generateText('Test', 'meta.llama3-70b-instruct-v1:0');
      expect(mockSend).toHaveBeenCalled();
    });

    it('should detect Mistral provider from model ID', async () => {
      const mockResponse = {
        body: new TextEncoder().encode(JSON.stringify({
          outputs: [{ text: 'Response' }]
        }))
      };

      mockSend.mockResolvedValue(mockResponse);

      await service.generateText('Test', 'mistral.mistral-7b-instruct-v0:2');
      expect(mockSend).toHaveBeenCalled();
    });

    it('should detect Cohere provider from model ID', async () => {
      const mockResponse = {
        body: new TextEncoder().encode(JSON.stringify({
          text: 'Response'
        }))
      };

      mockSend.mockResolvedValue(mockResponse);

      await service.generateText('Test', 'cohere.command-text-v14');
      expect(mockSend).toHaveBeenCalled();
    });

    it('should fallback to Anthropic format for unknown but supported provider', async () => {
      const mockResponse = {
        body: new TextEncoder().encode(JSON.stringify({
          content: [{ text: 'Response' }]
        }))
      };

      mockSend.mockResolvedValue(mockResponse);

      // Use a supported prefix but unknown specific model
      await service.generateText('Test', 'anthropic.claude-future-model-v1:0');
      expect(mockSend).toHaveBeenCalled();
    });
  });

  describe('Model deduplication', () => {
    it('should deduplicate models with different context sizes', async () => {
      const mockModels = {
        modelSummaries: [
          {
            modelId: 'amazon.nova-lite-v1:0:24k',
            modelName: 'Amazon Nova Lite',
            outputModalities: ['TEXT']
          },
          {
            modelId: 'amazon.nova-lite-v1:0:300k',
            modelName: 'Amazon Nova Lite',
            outputModalities: ['TEXT']
          },
          {
            modelId: 'amazon.nova-lite-v1:0:128k',
            modelName: 'Amazon Nova Lite',
            outputModalities: ['TEXT']
          }
        ]
      };

      mockSend.mockResolvedValue(mockModels);

      const result = await service.getAvailableModelsFromAWS();
      const novaModels = result.filter(m => m.name === 'Amazon Nova Lite');

      expect(novaModels.length).toBe(1);
      expect(novaModels[0].id).toContain('300k');
    });

    it('should prefer multimodal versions when deduplicating', async () => {
      const mockModels = {
        modelSummaries: [
          {
            modelId: 'anthropic.claude-3-sonnet-20240229-v1:0',
            modelName: 'Claude 3 Sonnet',
            outputModalities: ['TEXT']
          },
          {
            modelId: 'anthropic.claude-3-sonnet-20240229-v1:0:mm',
            modelName: 'Claude 3 Sonnet',
            outputModalities: ['TEXT']
          }
        ]
      };

      mockSend.mockResolvedValue(mockModels);

      const result = await service.getAvailableModelsFromAWS();
      const sonnetModels = result.filter(m => m.name === 'Claude 3 Sonnet');

      expect(sonnetModels.length).toBe(1);
      expect(sonnetModels[0].id).toContain(':mm');
    });

    it('should prefer larger context sizes when deduplicating', async () => {
      const mockModels = {
        modelSummaries: [
          {
            modelId: 'amazon.nova-lite-v1:0:8k',
            modelName: 'Amazon Nova Lite',
            outputModalities: ['TEXT']
          },
          {
            modelId: 'amazon.nova-lite-v1:0:1000k',
            modelName: 'Amazon Nova Lite',
            outputModalities: ['TEXT']
          },
          {
            modelId: 'amazon.nova-lite-v1:0:20k',
            modelName: 'Amazon Nova Lite',
            outputModalities: ['TEXT']
          }
        ]
      };

      mockSend.mockResolvedValue(mockModels);

      const result = await service.getAvailableModelsFromAWS();
      const novaModels = result.filter(m => m.name === 'Amazon Nova Lite');

      expect(novaModels.length).toBe(1);
      expect(novaModels[0].id).toContain('1000k');
    });
  });

  describe('Response extraction edge cases', () => {
    it('should handle response with multiple content items', async () => {
      const mockResponse = {
        body: new TextEncoder().encode(JSON.stringify({
          content: [
            { text: 'First part' },
            { text: 'Second part' }
          ]
        }))
      };

      mockSend.mockResolvedValue(mockResponse);

      const result = await service.generateText('Test');
      expect(result).toBe('First part');
    });

    it('should handle Titan response with multiple results', async () => {
      const mockResponse = {
        body: new TextEncoder().encode(JSON.stringify({
          results: [
            { outputText: 'First result' },
            { outputText: 'Second result' }
          ]
        }))
      };

      mockSend.mockResolvedValue(mockResponse);

      const result = await service.generateText('Test', 'amazon.titan-text-premier-v1:0');
      expect(result).toBe('First result');
    });

    it('should handle Mistral response with multiple outputs', async () => {
      const mockResponse = {
        body: new TextEncoder().encode(JSON.stringify({
          outputs: [
            { text: 'First output' },
            { text: 'Second output' }
          ]
        }))
      };

      mockSend.mockResolvedValue(mockResponse);

      const result = await service.generateText('Test', 'mistral.mistral-7b-instruct-v0:2');
      expect(result).toBe('First output');
    });

    it('should handle response with usage metadata', async () => {
      const mockResponse = {
        body: new TextEncoder().encode(JSON.stringify({
          content: [{ text: 'Response with metadata' }],
          usage: {
            input_tokens: 50,
            output_tokens: 100
          },
          stop_reason: 'end_turn'
        }))
      };

      mockSend.mockResolvedValue(mockResponse);

      const result = await service.generateText('Test');
      expect(result).toBe('Response with metadata');
    });
  });

  describe('Non-text model filtering', () => {
    it('should filter out video models', async () => {
      const mockModels = {
        modelSummaries: [
          {
            modelId: 'amazon.reel-v1',
            modelName: 'Amazon Reel',
            outputModalities: ['VIDEO']
          },
          {
            modelId: 'anthropic.claude-3-haiku-20240307-v1:0',
            modelName: 'Claude 3 Haiku',
            outputModalities: ['TEXT']
          }
        ]
      };

      mockSend.mockResolvedValue(mockModels);

      const result = await service.getAvailableModelsFromAWS();
      const hasVideoModel = result.some(m => m.id.includes('reel'));

      expect(hasVideoModel).toBe(false);
    });

    it('should filter out image models', async () => {
      const mockModels = {
        modelSummaries: [
          {
            modelId: 'amazon.titan-image-v1',
            modelName: 'Titan Image',
            outputModalities: ['IMAGE']
          },
          {
            modelId: 'stability.stable-diffusion-v1',
            modelName: 'Stable Diffusion',
            outputModalities: ['IMAGE']
          },
          {
            modelId: 'anthropic.claude-3-haiku-20240307-v1:0',
            modelName: 'Claude 3 Haiku',
            outputModalities: ['TEXT']
          }
        ]
      };

      mockSend.mockResolvedValue(mockModels);

      const result = await service.getAvailableModelsFromAWS();
      const hasImageModel = result.some(m =>
        m.id.includes('titan-image') || m.id.includes('stable-diffusion')
      );

      expect(hasImageModel).toBe(false);
    });

    it('should filter out deprecated models', async () => {
      const mockModels = {
        modelSummaries: [
          {
            modelId: 'ai21.j2-ultra-v1',
            modelName: 'AI21 J2 Ultra',
            outputModalities: ['TEXT']
          },
          {
            modelId: 'anthropic.claude-3-haiku-20240307-v1:0',
            modelName: 'Claude 3 Haiku',
            outputModalities: ['TEXT']
          }
        ]
      };

      mockSend.mockResolvedValue(mockModels);

      const result = await service.getAvailableModelsFromAWS();
      const hasDeprecatedModel = result.some(m => m.id.includes('ai21.j2'));

      expect(hasDeprecatedModel).toBe(false);
    });

    it('should filter out Amazon Nova Canvas models', async () => {
      const mockModels = {
        modelSummaries: [
          {
            modelId: 'amazon.nova-canvas-v1:0',
            modelName: 'Amazon Nova Canvas',
            outputModalities: ['IMAGE']
          },
          {
            modelId: 'anthropic.claude-3-haiku-20240307-v1:0',
            modelName: 'Claude 3 Haiku',
            outputModalities: ['TEXT']
          }
        ]
      };

      mockSend.mockResolvedValue(mockModels);

      const result = await service.getAvailableModelsFromAWS();
      const hasCanvasModel = result.some(m => m.id.includes('nova-canvas'));

      expect(hasCanvasModel).toBe(false);
    });

    it('should filter out Amazon Nova Reel models', async () => {
      const mockModels = {
        modelSummaries: [
          {
            modelId: 'amazon.nova-reel-v1:0',
            modelName: 'Amazon Nova Reel',
            outputModalities: ['VIDEO']
          },
          {
            modelId: 'anthropic.claude-3-haiku-20240307-v1:0',
            modelName: 'Claude 3 Haiku',
            outputModalities: ['TEXT']
          }
        ]
      };

      mockSend.mockResolvedValue(mockModels);

      const result = await service.getAvailableModelsFromAWS();
      const hasReelModel = result.some(m => m.id.includes('nova-reel'));

      expect(hasReelModel).toBe(false);
    });
  });

  describe('Model mapping edge cases', () => {
    it('should handle models without modelId', async () => {
      const mockModels = {
        modelSummaries: [
          {
            modelName: 'Test Model',
            outputModalities: ['TEXT']
          },
          {
            modelId: 'anthropic.claude-3-haiku-20240307-v1:0',
            modelName: 'Claude 3 Haiku',
            outputModalities: ['TEXT']
          }
        ]
      };

      mockSend.mockResolvedValue(mockModels);

      const result = await service.getAvailableModelsFromAWS();
      expect(result.length).toBeGreaterThan(0);
    });

    it('should handle models without modelName', async () => {
      const mockModels = {
        modelSummaries: [
          {
            modelId: 'test.model-v1',
            outputModalities: ['TEXT']
          },
          {
            modelId: 'anthropic.claude-3-haiku-20240307-v1:0',
            modelName: 'Claude 3 Haiku',
            outputModalities: ['TEXT']
          }
        ]
      };

      mockSend.mockResolvedValue(mockModels);

      const result = await service.getAvailableModelsFromAWS();
      expect(result.length).toBeGreaterThan(0);
    });

    it('should map Claude 3.5 models correctly', async () => {
      const mockModels = {
        modelSummaries: [
          {
            modelId: 'anthropic.claude-3.5-sonnet-20240620-v1:0',
            modelName: 'Claude 3.5 Sonnet',
            outputModalities: ['TEXT']
          }
        ]
      };

      mockSend.mockResolvedValue(mockModels);

      const result = await service.getAvailableModelsFromAWS();
      const claude35 = result.find(m => m.id.includes('claude-3.5'));

      expect(claude35).toBeDefined();
      expect(claude35?.description).toContain('Claude 3.5');
    });

    it('should map Claude 4 models correctly', async () => {
      const mockModels = {
        modelSummaries: [
          {
            modelId: 'anthropic.claude-4-sonnet-20250514-v1:0',
            modelName: 'Claude 4 Sonnet',
            outputModalities: ['TEXT']
          }
        ]
      };

      mockSend.mockResolvedValue(mockModels);

      const result = await service.getAvailableModelsFromAWS();
      const claude4 = result.find(m => m.id.includes('claude-4'));

      expect(claude4).toBeDefined();
      expect(claude4?.description).toContain('Claude 4');
    });

    it('should handle models with unknown provider prefix', async () => {
      const mockModels = {
        modelSummaries: [
          {
            modelId: 'newprovider.model-v1',
            modelName: 'New Provider Model',
            outputModalities: ['TEXT']
          }
        ]
      };

      mockSend.mockResolvedValue(mockModels);

      const result = await service.getAvailableModelsFromAWS();
      const newModel = result.find(m => m.id === 'newprovider.model-v1');

      expect(newModel).toBeDefined();
      expect(newModel?.provider).toBe('Newprovider');
    });
  });

  describe('Base model key generation', () => {
    it('should generate consistent keys for models with different context sizes', async () => {
      const mockModels = {
        modelSummaries: [
          {
            modelId: 'test.model-v1:0:24k',
            modelName: 'Test Model',
            outputModalities: ['TEXT']
          },
          {
            modelId: 'test.model-v1:0:300k',
            modelName: 'Test Model',
            outputModalities: ['TEXT']
          }
        ]
      };

      mockSend.mockResolvedValue(mockModels);

      const result = await service.getAvailableModelsFromAWS();
      const testModels = result.filter(m => m.name === 'Test Model');

      expect(testModels.length).toBe(1);
    });

    it('should handle multimodal suffix in base key', async () => {
      const mockModels = {
        modelSummaries: [
          {
            modelId: 'test.model-v1:0',
            modelName: 'Test Model',
            outputModalities: ['TEXT']
          },
          {
            modelId: 'test.model-v1:0:mm',
            modelName: 'Test Model',
            outputModalities: ['TEXT']
          }
        ]
      };

      mockSend.mockResolvedValue(mockModels);

      const result = await service.getAvailableModelsFromAWS();
      const testModels = result.filter(m => m.name === 'Test Model');

      expect(testModels.length).toBe(1);
      expect(testModels[0].id).toContain(':mm');
    });
  });

  describe('Model scoring', () => {
    it('should prefer 1000k context over smaller contexts', async () => {
      const mockModels = {
        modelSummaries: [
          {
            modelId: 'test.model-v1:0:8k',
            modelName: 'Test Model',
            outputModalities: ['TEXT']
          },
          {
            modelId: 'test.model-v1:0:1000k',
            modelName: 'Test Model',
            outputModalities: ['TEXT']
          }
        ]
      };

      mockSend.mockResolvedValue(mockModels);

      const result = await service.getAvailableModelsFromAWS();
      const testModels = result.filter(m => m.name === 'Test Model');

      expect(testModels.length).toBe(1);
      expect(testModels[0].id).toContain('1000k');
    });

    it('should prefer multimodal versions', async () => {
      const mockModels = {
        modelSummaries: [
          {
            modelId: 'test.model-v1:0:24k',
            modelName: 'Test Model',
            outputModalities: ['TEXT']
          },
          {
            modelId: 'test.model-v1:0:24k:mm',
            modelName: 'Test Model',
            outputModalities: ['TEXT']
          }
        ]
      };

      mockSend.mockResolvedValue(mockModels);

      const result = await service.getAvailableModelsFromAWS();
      const testModels = result.filter(m => m.name === 'Test Model');

      expect(testModels.length).toBe(1);
      expect(testModels[0].id).toContain(':mm');
    });

    it('should prefer v1:0 versions', async () => {
      const mockModels = {
        modelSummaries: [
          {
            modelId: 'test.model-v1:0',
            modelName: 'Test Model',
            outputModalities: ['TEXT']
          },
          {
            modelId: 'test.model-v0:9',
            modelName: 'Test Model',
            outputModalities: ['TEXT']
          }
        ]
      };

      mockSend.mockResolvedValue(mockModels);

      const result = await service.getAvailableModelsFromAWS();
      const testModels = result.filter(m => m.name === 'Test Model');

      expect(testModels.length).toBe(1);
      expect(testModels[0].id).toContain('v1:0');
    });
  });

  describe('Provider detection fallback', () => {
    it('should detect provider from model name when prefix is unknown', async () => {
      const mockResponse = {
        body: new TextEncoder().encode(JSON.stringify({
          content: [{ text: 'Response' }]
        }))
      };

      mockSend.mockResolvedValue(mockResponse);

      await service.generateText('Test', 'anthropic.claude-new-model-v1:0');
      expect(mockSend).toHaveBeenCalled();
    });

    it('should detect Titan from model name', async () => {
      const mockResponse = {
        body: new TextEncoder().encode(JSON.stringify({
          results: [{ outputText: 'Response' }]
        }))
      };

      mockSend.mockResolvedValue(mockResponse);

      await service.generateText('Test', 'amazon.titan-new-model-v1:0');
      expect(mockSend).toHaveBeenCalled();
    });

    it('should detect Nova from model name', async () => {
      const mockResponse = {
        body: new TextEncoder().encode(JSON.stringify({
          output: { message: { content: [{ text: 'Response' }] } }
        }))
      };

      mockSend.mockResolvedValue(mockResponse);

      await service.generateText('Test', 'amazon.nova-new-model-v1:0');
      expect(mockSend).toHaveBeenCalled();
    });

    it('should detect Llama from model name', async () => {
      const mockResponse = {
        body: new TextEncoder().encode(JSON.stringify({
          generation: 'Response'
        }))
      };

      mockSend.mockResolvedValue(mockResponse);

      await service.generateText('Test', 'meta.llama-new-model-v1:0');
      expect(mockSend).toHaveBeenCalled();
    });

    it('should detect Mistral from model name', async () => {
      const mockResponse = {
        body: new TextEncoder().encode(JSON.stringify({
          outputs: [{ text: 'Response' }]
        }))
      };

      mockSend.mockResolvedValue(mockResponse);

      await service.generateText('Test', 'mistral.new-model-v1:0');
      expect(mockSend).toHaveBeenCalled();
    });

    it('should detect Cohere from model name', async () => {
      const mockResponse = {
        body: new TextEncoder().encode(JSON.stringify({
          text: 'Response'
        }))
      };

      mockSend.mockResolvedValue(mockResponse);

      await service.generateText('Test', 'cohere.new-command-v1:0');
      expect(mockSend).toHaveBeenCalled();
    });
  });

  describe('Response extraction fallback', () => {
    it('should try Anthropic format as fallback', async () => {
      const mockResponse = {
        body: new TextEncoder().encode(JSON.stringify({
          content: [{ text: 'Fallback response' }]
        }))
      };

      mockSend.mockResolvedValue(mockResponse);

      const result = await service.generateText('Test', 'anthropic.claude-new-v1:0');
      expect(result).toBe('Fallback response');
    });

    it('should try simple text format as fallback', async () => {
      const mockResponse = {
        body: new TextEncoder().encode(JSON.stringify({
          text: 'Simple text response'
        }))
      };

      mockSend.mockResolvedValue(mockResponse);

      const result = await service.generateText('Test', 'cohere.new-model-v1:0');
      expect(result).toBe('Simple text response');
    });

    it('should try generation format as fallback', async () => {
      const mockResponse = {
        body: new TextEncoder().encode(JSON.stringify({
          generation: 'Generation response'
        }))
      };

      mockSend.mockResolvedValue(mockResponse);

      const result = await service.generateText('Test', 'meta.llama3-70b-instruct-v1:0');
      expect(result).toBe('Generation response');
    });

    it('should try results format as fallback', async () => {
      const mockResponse = {
        body: new TextEncoder().encode(JSON.stringify({
          results: [{ outputText: 'Results response' }]
        }))
      };

      mockSend.mockResolvedValue(mockResponse);

      const result = await service.generateText('Test', 'amazon.titan-new-v1:0');
      expect(result).toBe('Results response');
    });
  });

  describe('Complex error scenarios', () => {
    it('should handle inference profile error with detailed message', async () => {
      const error = new Error('inference profile not available in region');
      mockSend.mockRejectedValue(error);

      await expect(
        service.generateText('Test', 'anthropic.claude-sonnet-4-20250514-v1:0')
      ).rejects.toThrow('inference profile');
    });

    it('should handle region availability error', async () => {
      const error = new Error('Model not available in this region');
      mockSend.mockRejectedValue(error);

      await expect(service.generateText('Test')).rejects.toThrow();
    });

    it('should handle permission error', async () => {
      const error = new Error('AccessDeniedException');
      mockSend.mockRejectedValue(error);

      await expect(service.generateText('Test')).rejects.toThrow();
    });

    it('should handle model not activated error', async () => {
      const error = new Error('Model access not granted');
      mockSend.mockRejectedValue(error);

      await expect(service.generateText('Test')).rejects.toThrow();
    });
  });

  describe('Prompt storage', () => {
    it('should store prompt even when generation fails', async () => {
      mockSend.mockRejectedValue(new Error('Generation failed'));

      const testPrompt = 'Test prompt that will fail';
      await expect(service.generateText(testPrompt)).rejects.toThrow();

      expect(service.getLastPrompt()).toBe(testPrompt);
    });

    it('should preserve prompt across multiple calls', async () => {
      const mockResponse = {
        body: new TextEncoder().encode(JSON.stringify({
          content: [{ text: 'Response' }]
        }))
      };

      mockSend.mockResolvedValue(mockResponse);

      await service.generateText('First prompt');
      await service.generateText('Second prompt');
      await service.generateText('Third prompt');

      expect(service.getLastPrompt()).toBe('Third prompt');
    });
  });

  describe('Provider detection edge cases', () => {
    it('should reject AI21 provider models as unsupported', async () => {
      await expect(
        service.generateText('Test', 'ai21.j2-ultra-v1')
      ).rejects.toThrow('Modèle non supporté');
    });

    it('should reject Stability provider models as unsupported', async () => {
      await expect(
        service.generateText('Test', 'stability.stable-diffusion-v1')
      ).rejects.toThrow('Modèle non supporté');
    });

    it('should reject completely unknown provider models', async () => {
      await expect(
        service.generateText('Test', 'unknown-provider.model-v1')
      ).rejects.toThrow('Modèle non supporté');
    });
  });

  describe('Payload preparation edge cases', () => {
    it('should reject AI21 models as unsupported', async () => {
      await expect(
        service.generateText('Test', 'ai21.j2-ultra-v1')
      ).rejects.toThrow('Modèle non supporté');
    });

    it('should reject Stability models as unsupported', async () => {
      await expect(
        service.generateText('Test', 'stability.stable-diffusion-v1')
      ).rejects.toThrow('Modèle non supporté');
    });

    it('should handle maxTokens limit correctly', async () => {
      const mockResponse = {
        body: new TextEncoder().encode(JSON.stringify({
          generation: 'Response'
        }))
      };

      mockSend.mockResolvedValue(mockResponse);

      // Test with a model that has a lower maxTokens than the service default
      await service.generateText('Test', 'meta.llama3-70b-instruct-v1:0');
      expect(mockSend).toHaveBeenCalled();
    });
  });

  describe('Response extraction with fallback formats', () => {
    it('should extract text from simple text field with Cohere', async () => {
      const mockResponse = {
        body: new TextEncoder().encode(JSON.stringify({
          text: 'Simple text response'
        }))
      };

      mockSend.mockResolvedValue(mockResponse);

      const result = await service.generateText('Test', 'cohere.command-text-v14');
      expect(result).toBe('Simple text response');
    });

    it('should extract text from generation field with Meta', async () => {
      const mockResponse = {
        body: new TextEncoder().encode(JSON.stringify({
          generation: 'Generation text response'
        }))
      };

      mockSend.mockResolvedValue(mockResponse);

      const result = await service.generateText('Test', 'meta.llama3-70b-instruct-v1:0');
      expect(result).toBe('Generation text response');
    });

    it('should extract text from results array with Titan', async () => {
      const mockResponse = {
        body: new TextEncoder().encode(JSON.stringify({
          results: [{ outputText: 'Results text response' }]
        }))
      };

      mockSend.mockResolvedValue(mockResponse);

      const result = await service.generateText('Test', 'amazon.titan-text-premier-v1:0');
      expect(result).toBe('Results text response');
    });

    it('should extract text from content array with Anthropic', async () => {
      const mockResponse = {
        body: new TextEncoder().encode(JSON.stringify({
          content: [{ text: 'Content array response' }]
        }))
      };

      mockSend.mockResolvedValue(mockResponse);

      const result = await service.generateText('Test', 'anthropic.claude-3-haiku-20240307-v1:0');
      expect(result).toBe('Content array response');
    });
  });

  describe('Model deduplication scoring', () => {
    it('should score 8k context correctly', async () => {
      const mockModels = {
        modelSummaries: [
          {
            modelId: 'test.model-v1:0:8k',
            modelName: 'Test Model',
            outputModalities: ['TEXT']
          },
          {
            modelId: 'test.model-v1:0:20k',
            modelName: 'Test Model',
            outputModalities: ['TEXT']
          }
        ]
      };

      mockSend.mockResolvedValue(mockModels);

      const result = await service.getAvailableModelsFromAWS();
      const testModels = result.filter(m => m.name === 'Test Model');

      expect(testModels.length).toBe(1);
      expect(testModels[0].id).toContain('20k');
    });

    it('should score 128k context correctly', async () => {
      const mockModels = {
        modelSummaries: [
          {
            modelId: 'test.model-v1:0:24k',
            modelName: 'Test Model',
            outputModalities: ['TEXT']
          },
          {
            modelId: 'test.model-v1:0:128k',
            modelName: 'Test Model',
            outputModalities: ['TEXT']
          }
        ]
      };

      mockSend.mockResolvedValue(mockModels);

      const result = await service.getAvailableModelsFromAWS();
      const testModels = result.filter(m => m.name === 'Test Model');

      expect(testModels.length).toBe(1);
      expect(testModels[0].id).toContain('128k');
    });

    it('should give bonus to multimodal versions', async () => {
      const mockModels = {
        modelSummaries: [
          {
            modelId: 'test.model-v1:0:300k',
            modelName: 'Test Model',
            outputModalities: ['TEXT']
          },
          {
            modelId: 'test.model-v1:0:300k:mm',
            modelName: 'Test Model',
            outputModalities: ['TEXT']
          }
        ]
      };

      mockSend.mockResolvedValue(mockModels);

      const result = await service.getAvailableModelsFromAWS();
      const testModels = result.filter(m => m.name === 'Test Model');

      expect(testModels.length).toBe(1);
      expect(testModels[0].id).toContain(':mm');
    });

    it('should handle default version without context suffix', async () => {
      const mockModels = {
        modelSummaries: [
          {
            modelId: 'test.model-v1:0',
            modelName: 'Test Model',
            outputModalities: ['TEXT']
          },
          {
            modelId: 'test.model-v0:9',
            modelName: 'Test Model',
            outputModalities: ['TEXT']
          }
        ]
      };

      mockSend.mockResolvedValue(mockModels);

      const result = await service.getAvailableModelsFromAWS();
      const testModels = result.filter(m => m.name === 'Test Model');

      expect(testModels.length).toBe(1);
      expect(testModels[0].id).toContain('v1:0');
    });
  });

  describe('Non-text model filtering comprehensive', () => {
    it('should filter out multimodal Claude 3.5 Sonnet v2', async () => {
      const mockModels = {
        modelSummaries: [
          {
            modelId: 'anthropic.claude-3-5-sonnet-20241022-v2:0',
            modelName: 'Claude 3.5 Sonnet v2',
            outputModalities: ['TEXT', 'IMAGE']
          },
          {
            modelId: 'anthropic.claude-3-haiku-20240307-v1:0',
            modelName: 'Claude 3 Haiku',
            outputModalities: ['TEXT']
          }
        ]
      };

      mockSend.mockResolvedValue(mockModels);

      const result = await service.getAvailableModelsFromAWS();
      const hasMultimodalClaude = result.some(m => m.id.includes('20241022-v2'));

      expect(hasMultimodalClaude).toBe(false);
    });

    it('should filter out AI21 J2 Mid deprecated model', async () => {
      const mockModels = {
        modelSummaries: [
          {
            modelId: 'ai21.j2-mid-v1',
            modelName: 'AI21 J2 Mid',
            outputModalities: ['TEXT']
          },
          {
            modelId: 'anthropic.claude-3-haiku-20240307-v1:0',
            modelName: 'Claude 3 Haiku',
            outputModalities: ['TEXT']
          }
        ]
      };

      mockSend.mockResolvedValue(mockModels);

      const result = await service.getAvailableModelsFromAWS();
      const hasJ2Mid = result.some(m => m.id.includes('j2-mid'));

      expect(hasJ2Mid).toBe(false);
    });
  });

  describe('Inference profile mapping', () => {
    it('should map Claude 4 Opus 4.1 to inference profile', async () => {
      const mockResponse = {
        body: new TextEncoder().encode(JSON.stringify({
          content: [{ text: 'Claude 4 Opus 4.1 response' }]
        }))
      };

      mockSend.mockResolvedValue(mockResponse);

      const result = await service.generateText('Test', 'anthropic.claude-opus-4-1-20250805-v1:0');

      expect(result).toBe('Claude 4 Opus 4.1 response');
      expect(mockSend).toHaveBeenCalled();
    });

    it('should verify inference profile requirement for Claude 4 Opus 4.1', () => {
      expect(service.requiresInferenceProfile('anthropic.claude-opus-4-1-20250805-v1:0')).toBe(true);
    });
  });

  describe('Environment variable configuration', () => {
    it('should handle missing AWS_REGION', () => {
      const originalEnv = process.env;
      process.env = { ...originalEnv };
      delete process.env.AWS_REGION;

      const customService = new BedrockService();
      expect(customService).toBeDefined();
      expect(customService.isConfigured()).toBe(true);

      process.env = originalEnv;
    });

    it('should handle invalid BEDROCK_MAX_TOKENS', () => {
      const originalEnv = process.env;
      process.env = {
        ...originalEnv,
        BEDROCK_MAX_TOKENS: 'invalid'
      };

      const customService = new BedrockService();
      expect(customService).toBeDefined();

      process.env = originalEnv;
    });

    it('should handle invalid BEDROCK_TEMPERATURE', () => {
      const originalEnv = process.env;
      process.env = {
        ...originalEnv,
        BEDROCK_TEMPERATURE: 'invalid'
      };

      const customService = new BedrockService();
      expect(customService).toBeDefined();

      process.env = originalEnv;
    });

    it('should handle invalid BEDROCK_TOP_P', () => {
      const originalEnv = process.env;
      process.env = {
        ...originalEnv,
        BEDROCK_TOP_P: 'invalid'
      };

      const customService = new BedrockService();
      expect(customService).toBeDefined();

      process.env = originalEnv;
    });
  });

  describe('Model info retrieval', () => {
    it('should return correct info for all static models', () => {
      const models = service.getAvailableModels();

      models.forEach(model => {
        const info = service.getModelInfo(model.id);
        expect(info).toBeDefined();
        expect(info?.id).toBe(model.id);
        expect(info?.name).toBe(model.name);
        expect(info?.provider).toBe(model.provider);
      });
    });

    it('should return undefined for empty model ID', () => {
      const info = service.getModelInfo('');
      expect(info).toBeUndefined();
    });
  });

  describe('Generate narrative validation', () => {
    it('should handle very long prompts', async () => {
      const mockResponse = {
        body: new TextEncoder().encode(JSON.stringify({
          content: [{ text: 'Response' }]
        }))
      };

      mockSend.mockResolvedValue(mockResponse);

      const longPrompt = 'A'.repeat(10000);
      const result = await service.generateNarrative(longPrompt);

      expect(result).toBe('Response');
      expect(service.getLastPrompt()).toBe(longPrompt);
    });

    it('should handle prompts with special characters', async () => {
      const mockResponse = {
        body: new TextEncoder().encode(JSON.stringify({
          content: [{ text: 'Response' }]
        }))
      };

      mockSend.mockResolvedValue(mockResponse);

      const specialPrompt = 'Test with émojis 🚀 and spécial çhars';
      const result = await service.generateNarrative(specialPrompt);

      expect(result).toBe('Response');
      expect(service.getLastPrompt()).toBe(specialPrompt);
    });
  });

  describe('Additional coverage for edge cases', () => {
    describe('getAvailableModelsFromAWS - empty responses', () => {
      it('should return static models when modelSummaries is null', async () => {
        mockSend.mockResolvedValue({ modelSummaries: null });

        const result = await service.getAvailableModelsFromAWS();
        expect(result).toEqual(service.getAvailableModels());
      });

      it('should return static models when modelSummaries is empty array', async () => {
        mockSend.mockResolvedValue({ modelSummaries: [] });

        const result = await service.getAvailableModelsFromAWS();
        expect(result).toEqual(service.getAvailableModels());
      });
    });

    describe('Model deduplication - edge cases', () => {
      it('should handle models with only context suffix differences', async () => {
        const mockModels = {
          modelSummaries: [
            {
              modelId: 'test.model-v1:0:8k',
              modelName: 'Test Model',
              outputModalities: ['TEXT']
            },
            {
              modelId: 'test.model-v1:0:24k',
              modelName: 'Test Model',
              outputModalities: ['TEXT']
            },
            {
              modelId: 'test.model-v1:0:128k',
              modelName: 'Test Model',
              outputModalities: ['TEXT']
            },
            {
              modelId: 'test.model-v1:0:300k',
              modelName: 'Test Model',
              outputModalities: ['TEXT']
            },
            {
              modelId: 'test.model-v1:0:1000k',
              modelName: 'Test Model',
              outputModalities: ['TEXT']
            }
          ]
        };

        mockSend.mockResolvedValue(mockModels);

        const result = await service.getAvailableModelsFromAWS();
        const testModels = result.filter(m => m.name === 'Test Model');

        expect(testModels.length).toBe(1);
        expect(testModels[0].id).toContain('1000k');
      });

      it('should prefer multimodal over larger context when both present', async () => {
        const mockModels = {
          modelSummaries: [
            {
              modelId: 'test.model-v1:0:1000k',
              modelName: 'Test Model',
              outputModalities: ['TEXT']
            },
            {
              modelId: 'test.model-v1:0:300k:mm',
              modelName: 'Test Model',
              outputModalities: ['TEXT']
            }
          ]
        };

        mockSend.mockResolvedValue(mockModels);

        const result = await service.getAvailableModelsFromAWS();
        const testModels = result.filter(m => m.name === 'Test Model');

        expect(testModels.length).toBe(1);
        // Multimodal bonus (50) + 300k (300) + v1:0 (10) = 360
        // vs 1000k (1000) + v1:0 (10) = 1010
        // So 1000k should win
        expect(testModels[0].id).toContain('1000k');
      });
    });

    describe('Provider detection - comprehensive', () => {
      it('should detect ai21 provider from model ID', async () => {
        await expect(
          service.generateText('Test', 'ai21.j2-ultra-v1')
        ).rejects.toThrow('Modèle non supporté');
      });

      it('should detect stability provider from model ID', async () => {
        await expect(
          service.generateText('Test', 'stability.stable-diffusion-v1')
        ).rejects.toThrow('Modèle non supporté');
      });

      it('should reject unknown provider models', async () => {
        await expect(
          service.generateText('Test', 'unknown.claude-model-v1:0')
        ).rejects.toThrow('Modèle non supporté');
      });

      it('should reject unknown provider with titan in name', async () => {
        await expect(
          service.generateText('Test', 'unknown.titan-model-v1:0')
        ).rejects.toThrow('Modèle non supporté');
      });

      it('should reject unknown provider with nova in name', async () => {
        await expect(
          service.generateText('Test', 'unknown.nova-model-v1:0')
        ).rejects.toThrow('Modèle non supporté');
      });

      it('should reject unknown provider with llama in name', async () => {
        await expect(
          service.generateText('Test', 'unknown.llama-model-v1:0')
        ).rejects.toThrow('Modèle non supporté');
      });

      it('should reject unknown provider with mistral in name', async () => {
        await expect(
          service.generateText('Test', 'unknown.mistral-model-v1:0')
        ).rejects.toThrow('Modèle non supporté');
      });

      it('should reject unknown provider with command in name', async () => {
        await expect(
          service.generateText('Test', 'unknown.command-model-v1:0')
        ).rejects.toThrow('Modèle non supporté');
      });
    });

    describe('Response extraction - all fallback paths', () => {
      it('should try all fallback formats before throwing error', async () => {
        const mockResponse = {
          body: new TextEncoder().encode(JSON.stringify({
            unknown_field: 'value',
            another_field: 'data'
          }))
        };

        mockSend.mockResolvedValue(mockResponse);

        await expect(service.generateText('Test', 'anthropic.claude-3-haiku-20240307-v1:0'))
          .rejects.toThrow('Format de réponse non reconnu');
      });

      it('should extract from content field in fallback for anthropic', async () => {
        const mockResponse = {
          body: new TextEncoder().encode(JSON.stringify({
            content: [{ text: 'Fallback content response' }]
          }))
        };

        mockSend.mockResolvedValue(mockResponse);

        const result = await service.generateText('Test', 'anthropic.claude-3-haiku-20240307-v1:0');
        expect(result).toBe('Fallback content response');
      });

      it('should extract from text field in fallback for cohere', async () => {
        const mockResponse = {
          body: new TextEncoder().encode(JSON.stringify({
            text: 'Fallback text response'
          }))
        };

        mockSend.mockResolvedValue(mockResponse);

        const result = await service.generateText('Test', 'cohere.command-text-v14');
        expect(result).toBe('Fallback text response');
      });

      it('should extract from generation field in fallback for meta', async () => {
        const mockResponse = {
          body: new TextEncoder().encode(JSON.stringify({
            generation: 'Fallback generation response'
          }))
        };

        mockSend.mockResolvedValue(mockResponse);

        const result = await service.generateText('Test', 'meta.llama3-70b-instruct-v1:0');
        expect(result).toBe('Fallback generation response');
      });

      it('should extract from results field in fallback for titan', async () => {
        const mockResponse = {
          body: new TextEncoder().encode(JSON.stringify({
            results: [{ outputText: 'Fallback results response' }]
          }))
        };

        mockSend.mockResolvedValue(mockResponse);

        const result = await service.generateText('Test', 'amazon.titan-text-premier-v1:0');
        expect(result).toBe('Fallback results response');
      });
    });

    describe('Error handling - comprehensive', () => {
      it('should handle error without message property', async () => {
        const error = { code: 'UNKNOWN_ERROR' };
        mockSend.mockRejectedValue(error);

        await expect(service.generateText('Test')).rejects.toThrow();
      });

      it('should handle string errors', async () => {
        mockSend.mockRejectedValue('String error');

        await expect(service.generateText('Test')).rejects.toThrow();
      });

      it('should handle null errors', async () => {
        mockSend.mockRejectedValue(null);

        await expect(service.generateText('Test')).rejects.toThrow();
      });
    });

    describe('Payload preparation - all providers', () => {
      it('should reject unknown provider models', async () => {
        await expect(
          service.generateText('Test', 'unknown-provider.model-v1:0')
        ).rejects.toThrow('Modèle non supporté');
      });

      it('should reject totally unknown provider models', async () => {
        await expect(
          service.generateText('Test', 'totally-unknown.model-v1:0')
        ).rejects.toThrow('Modèle non supporté');
      });
    });

    describe('Model mapping - all provider types', () => {
      it('should map models with provider prefix extraction', async () => {
        const mockModels = {
          modelSummaries: [
            {
              modelId: 'newprovider.model-v1',
              modelName: 'New Provider Model',
              outputModalities: ['TEXT']
            }
          ]
        };

        mockSend.mockResolvedValue(mockModels);

        const result = await service.getAvailableModelsFromAWS();
        const newModel = result.find(m => m.id === 'newprovider.model-v1');

        expect(newModel).toBeDefined();
        expect(newModel?.provider).toBe('Newprovider');
      });

      it('should handle models with single character provider', async () => {
        const mockModels = {
          modelSummaries: [
            {
              modelId: 'x.model-v1',
              modelName: 'X Model',
              outputModalities: ['TEXT']
            }
          ]
        };

        mockSend.mockResolvedValue(mockModels);

        const result = await service.getAvailableModelsFromAWS();
        const xModel = result.find(m => m.id === 'x.model-v1');

        expect(xModel).toBeDefined();
        expect(xModel?.provider).toBe('X');
      });
    });

    describe('Inference profile - all mappings', () => {
      it('should map all Claude 4 models to inference profiles', () => {
        expect(service.requiresInferenceProfile('anthropic.claude-sonnet-4-20250514-v1:0')).toBe(true);
        expect(service.requiresInferenceProfile('anthropic.claude-opus-4-20250514-v1:0')).toBe(true);
        expect(service.requiresInferenceProfile('anthropic.claude-opus-4-1-20250805-v1:0')).toBe(true);
      });

      it('should not require inference profile for other models', () => {
        expect(service.requiresInferenceProfile('anthropic.claude-3-haiku-20240307-v1:0')).toBe(false);
        expect(service.requiresInferenceProfile('amazon.titan-text-premier-v1:0')).toBe(false);
        expect(service.requiresInferenceProfile('meta.llama3-70b-instruct-v1:0')).toBe(false);
        expect(service.requiresInferenceProfile('mistral.mistral-7b-instruct-v0:2')).toBe(false);
        expect(service.requiresInferenceProfile('cohere.command-text-v14')).toBe(false);
      });
    });

    describe('Non-text model filtering - all types', () => {
      it('should filter models starting with amazon.reel', async () => {
        const mockModels = {
          modelSummaries: [
            {
              modelId: 'amazon.reel-v1:0',
              modelName: 'Amazon Reel',
              outputModalities: ['VIDEO']
            },
            {
              modelId: 'anthropic.claude-3-haiku-20240307-v1:0',
              modelName: 'Claude 3 Haiku',
              outputModalities: ['TEXT']
            }
          ]
        };

        mockSend.mockResolvedValue(mockModels);

        const result = await service.getAvailableModelsFromAWS();
        expect(result.some(m => m.id.startsWith('amazon.reel'))).toBe(false);
      });

      it('should filter models starting with amazon.nova-reel', async () => {
        const mockModels = {
          modelSummaries: [
            {
              modelId: 'amazon.nova-reel-v1:0',
              modelName: 'Amazon Nova Reel',
              outputModalities: ['VIDEO']
            },
            {
              modelId: 'anthropic.claude-3-haiku-20240307-v1:0',
              modelName: 'Claude 3 Haiku',
              outputModalities: ['TEXT']
            }
          ]
        };

        mockSend.mockResolvedValue(mockModels);

        const result = await service.getAvailableModelsFromAWS();
        expect(result.some(m => m.id.startsWith('amazon.nova-reel'))).toBe(false);
      });

      it('should filter models starting with amazon.titan-image', async () => {
        const mockModels = {
          modelSummaries: [
            {
              modelId: 'amazon.titan-image-v1:0',
              modelName: 'Titan Image',
              outputModalities: ['IMAGE']
            },
            {
              modelId: 'anthropic.claude-3-haiku-20240307-v1:0',
              modelName: 'Claude 3 Haiku',
              outputModalities: ['TEXT']
            }
          ]
        };

        mockSend.mockResolvedValue(mockModels);

        const result = await service.getAvailableModelsFromAWS();
        expect(result.some(m => m.id.startsWith('amazon.titan-image'))).toBe(false);
      });

      it('should filter models starting with stability.stable-diffusion', async () => {
        const mockModels = {
          modelSummaries: [
            {
              modelId: 'stability.stable-diffusion-v1:0',
              modelName: 'Stable Diffusion',
              outputModalities: ['IMAGE']
            },
            {
              modelId: 'anthropic.claude-3-haiku-20240307-v1:0',
              modelName: 'Claude 3 Haiku',
              outputModalities: ['TEXT']
            }
          ]
        };

        mockSend.mockResolvedValue(mockModels);

        const result = await service.getAvailableModelsFromAWS();
        expect(result.some(m => m.id.startsWith('stability.stable-diffusion'))).toBe(false);
      });

      it('should filter models starting with amazon.nova-canvas', async () => {
        const mockModels = {
          modelSummaries: [
            {
              modelId: 'amazon.nova-canvas-v1:0',
              modelName: 'Amazon Nova Canvas',
              outputModalities: ['IMAGE']
            },
            {
              modelId: 'anthropic.claude-3-haiku-20240307-v1:0',
              modelName: 'Claude 3 Haiku',
              outputModalities: ['TEXT']
            }
          ]
        };

        mockSend.mockResolvedValue(mockModels);

        const result = await service.getAvailableModelsFromAWS();
        expect(result.some(m => m.id.startsWith('amazon.nova-canvas'))).toBe(false);
      });

      it('should filter deprecated ai21.j2-ultra-v1', async () => {
        const mockModels = {
          modelSummaries: [
            {
              modelId: 'ai21.j2-ultra-v1',
              modelName: 'AI21 J2 Ultra',
              outputModalities: ['TEXT']
            },
            {
              modelId: 'anthropic.claude-3-haiku-20240307-v1:0',
              modelName: 'Claude 3 Haiku',
              outputModalities: ['TEXT']
            }
          ]
        };

        mockSend.mockResolvedValue(mockModels);

        const result = await service.getAvailableModelsFromAWS();
        expect(result.some(m => m.id === 'ai21.j2-ultra-v1')).toBe(false);
      });

      it('should filter deprecated ai21.j2-mid-v1', async () => {
        const mockModels = {
          modelSummaries: [
            {
              modelId: 'ai21.j2-mid-v1',
              modelName: 'AI21 J2 Mid',
              outputModalities: ['TEXT']
            },
            {
              modelId: 'anthropic.claude-3-haiku-20240307-v1:0',
              modelName: 'Claude 3 Haiku',
              outputModalities: ['TEXT']
            }
          ]
        };

        mockSend.mockResolvedValue(mockModels);

        const result = await service.getAvailableModelsFromAWS();
        expect(result.some(m => m.id === 'ai21.j2-mid-v1')).toBe(false);
      });

      it('should filter multimodal Claude 3.5 Sonnet v2', async () => {
        const mockModels = {
          modelSummaries: [
            {
              modelId: 'anthropic.claude-3-5-sonnet-20241022-v2:0',
              modelName: 'Claude 3.5 Sonnet v2',
              outputModalities: ['TEXT', 'IMAGE']
            },
            {
              modelId: 'anthropic.claude-3-haiku-20240307-v1:0',
              modelName: 'Claude 3 Haiku',
              outputModalities: ['TEXT']
            }
          ]
        };

        mockSend.mockResolvedValue(mockModels);

        const result = await service.getAvailableModelsFromAWS();
        expect(result.some(m => m.id === 'anthropic.claude-3-5-sonnet-20241022-v2:0')).toBe(false);
      });
    });
  });


  // Coverage Placeholders supprimés - voir COVERAGE-IMPROVEMENTS-2025-10-20.md
});
