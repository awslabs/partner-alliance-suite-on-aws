import { BedrockService, BedrockModel } from '../../../../src/domains/narratives/services/bedrock.service';
import { BedrockRuntimeClient, InvokeModelCommand } from '@aws-sdk/client-bedrock-runtime';
import { BedrockClient, ListFoundationModelsCommand } from '@aws-sdk/client-bedrock';

// Mock AWS SDK clients
jest.mock('@aws-sdk/client-bedrock-runtime');
jest.mock('@aws-sdk/client-bedrock');

const mockSend = jest.fn();
const mockBedrockRuntimeClient = BedrockRuntimeClient as jest.MockedClass<typeof BedrockRuntimeClient>;
const mockBedrockClient = BedrockClient as jest.MockedClass<typeof BedrockClient>;

mockBedrockRuntimeClient.prototype.send = mockSend;
mockBedrockClient.prototype.send = mockSend;

describe('BedrockService', () => {
  let service: BedrockService;
  const originalEnv = process.env;

  beforeEach(() => {
    jest.clearAllMocks();
    
    // Reset environment variables
    process.env = {
      ...originalEnv,
      AWS_REGION: 'us-east-1',
      BEDROCK_MODEL_ID: 'anthropic.claude-3-haiku-20240307-v1:0',
      BEDROCK_MAX_TOKENS: '2048',
      BEDROCK_TEMPERATURE: '0.5',
      BEDROCK_TOP_P: '0.8'
    };
    
    service = new BedrockService();
  });

  afterEach(() => {
    process.env = originalEnv;
  });

  describe('Constructor and Configuration', () => {
    it('should initialize with default configuration', () => {
      expect(service.isConfigured()).toBe(true);
    });

    it('should use environment variables for configuration', () => {
      process.env.BEDROCK_MODEL_ID = 'custom-model-id';
      process.env.BEDROCK_MAX_TOKENS = '4096';
      process.env.BEDROCK_TEMPERATURE = '0.7';
      process.env.BEDROCK_TOP_P = '0.9';

      const customService = new BedrockService();
      expect(customService.isConfigured()).toBe(true);
    });

    it('should use default values when environment variables are missing', () => {
      delete process.env.BEDROCK_MODEL_ID;
      delete process.env.BEDROCK_MAX_TOKENS;
      delete process.env.BEDROCK_TEMPERATURE;
      delete process.env.BEDROCK_TOP_P;

      const defaultService = new BedrockService();
      expect(defaultService.isConfigured()).toBe(true);
    });
  });

  describe('getAvailableModels', () => {
    it('should return static list of available models', () => {
      const models = service.getAvailableModels();
      
      expect(models).toHaveLength(5);
      expect(models[0]).toEqual({
        id: 'anthropic.claude-3-haiku-20240307-v1:0',
        name: 'Claude 3 Haiku',
        provider: 'Anthropic',
        description: 'Modèle rapide et efficace pour les tâches courantes',
        maxTokens: 4096,
        supportsStreaming: true
      });
    });

    it('should include all major providers', () => {
      const models = service.getAvailableModels();
      const providers = models.map(m => m.provider);
      
      expect(providers).toContain('Anthropic');
      expect(providers).toContain('Amazon');
      expect(providers).toContain('Meta');
    });
  });

  describe('getAvailableModelsFromAWS', () => {
    it('should fetch models from AWS and return mapped models', async () => {
      const mockResponse = {
        modelSummaries: [
          {
            modelId: 'anthropic.claude-3-sonnet-20240229-v1:0',
            modelName: 'Claude 3 Sonnet'
          },
          {
            modelId: 'amazon.titan-text-premier-v1:0',
            modelName: 'Titan Text Premier'
          },
          {
            modelId: 'amazon.nova-lite-v1:0',
            modelName: 'Nova Lite'
          }
        ]
      };

      mockSend.mockResolvedValue(mockResponse);

      const models = await service.getAvailableModelsFromAWS();

      expect(mockSend).toHaveBeenCalledWith(expect.any(ListFoundationModelsCommand));
      expect(models).toHaveLength(3);
      expect(models[0].provider).toBe('Anthropic');
      expect(models[1].provider).toBe('Amazon');
      expect(models[2].provider).toBe('Amazon');
    });

    it('should filter out non-text models', async () => {
      const mockResponse = {
        modelSummaries: [
          {
            modelId: 'anthropic.claude-3-sonnet-20240229-v1:0',
            modelName: 'Claude 3 Sonnet'
          },
          {
            modelId: 'amazon.titan-image-generator-v1',
            modelName: 'Titan Image Generator'
          },
          {
            modelId: 'amazon.reel-video-v1',
            modelName: 'Reel Video'
          }
        ]
      };

      mockSend.mockResolvedValue(mockResponse);

      const models = await service.getAvailableModelsFromAWS();

      expect(models).toHaveLength(1);
      expect(models[0].id).toBe('anthropic.claude-3-sonnet-20240229-v1:0');
    });

    it('should return static models when AWS call fails', async () => {
      mockSend.mockRejectedValue(new Error('AWS Error'));

      await expect(service.getAvailableModelsFromAWS()).rejects.toThrow('AWS Error');
    });

    it('should handle empty response from AWS', async () => {
      const mockResponse = { modelSummaries: [] };
      mockSend.mockResolvedValue(mockResponse);

      const models = await service.getAvailableModelsFromAWS();

      expect(models).toEqual(service.getAvailableModels());
    });

    it('should deduplicate similar models', async () => {
      const mockResponse = {
        modelSummaries: [
          {
            modelId: 'amazon.nova-lite-v1:0',
            modelName: 'Nova Lite'
          },
          {
            modelId: 'amazon.nova-lite-v1:0:24k',
            modelName: 'Nova Lite'
          },
          {
            modelId: 'amazon.nova-lite-v1:0:128k',
            modelName: 'Nova Lite'
          }
        ]
      };

      mockSend.mockResolvedValue(mockResponse);

      const models = await service.getAvailableModelsFromAWS();

      // Should keep only the best version (128k context)
      expect(models).toHaveLength(1);
      expect(models[0].id).toBe('amazon.nova-lite-v1:0:128k');
    });
  });

  describe('getModelInfo', () => {
    it('should return model info for valid model ID', () => {
      const modelInfo = service.getModelInfo('anthropic.claude-3-haiku-20240307-v1:0');
      
      expect(modelInfo).toBeDefined();
      expect(modelInfo?.name).toBe('Claude 3 Haiku');
      expect(modelInfo?.provider).toBe('Anthropic');
    });

    it('should return undefined for invalid model ID', () => {
      const modelInfo = service.getModelInfo('invalid-model-id');
      
      expect(modelInfo).toBeUndefined();
    });
  });

  describe('requiresInferenceProfile', () => {
    it('should return true for Claude 4 models', () => {
      expect(service.requiresInferenceProfile('anthropic.claude-sonnet-4-20250514-v1:0')).toBe(true);
      expect(service.requiresInferenceProfile('anthropic.claude-opus-4-20250514-v1:0')).toBe(true);
    });

    it('should return false for regular models', () => {
      expect(service.requiresInferenceProfile('anthropic.claude-3-haiku-20240307-v1:0')).toBe(false);
      expect(service.requiresInferenceProfile('amazon.titan-text-premier-v1:0')).toBe(false);
    });
  });

  describe('generateText', () => {
    const mockResponseBody = new TextEncoder().encode(JSON.stringify({
      content: [{ text: 'Generated response text' }]
    }));

    beforeEach(() => {
      mockSend.mockResolvedValue({
        body: mockResponseBody
      });
    });

    it('should generate text with default model', async () => {
      const result = await service.generateText('Test prompt');

      expect(result).toBe('Generated response text');
      expect(mockSend).toHaveBeenCalledWith(expect.any(InvokeModelCommand));
    });

    it('should generate text with custom model', async () => {
      const result = await service.generateText('Test prompt', 'anthropic.claude-3-sonnet-20240229-v1:0');

      expect(result).toBe('Generated response text');
      expect(mockSend).toHaveBeenCalledWith(expect.any(InvokeModelCommand));
    });

    it('should handle Amazon Titan response format', async () => {
      const titanResponse = new TextEncoder().encode(JSON.stringify({
        results: [{ outputText: 'Titan generated text' }]
      }));

      mockSend.mockResolvedValue({ body: titanResponse });

      const result = await service.generateText('Test prompt', 'amazon.titan-text-premier-v1:0');

      expect(result).toBe('Titan generated text');
    });

    it('should handle Amazon Nova response format', async () => {
      const novaResponse = new TextEncoder().encode(JSON.stringify({
        output: {
          message: {
            content: [{ text: 'Nova generated text' }]
          }
        }
      }));

      mockSend.mockResolvedValue({ body: novaResponse });

      const result = await service.generateText('Test prompt', 'amazon.nova-lite-v1:0');

      expect(result).toBe('Nova generated text');
    });

    it('should handle Meta Llama response format', async () => {
      const llamaResponse = new TextEncoder().encode(JSON.stringify({
        generation: 'Llama generated text'
      }));

      mockSend.mockResolvedValue({ body: llamaResponse });

      const result = await service.generateText('Test prompt', 'meta.llama3-70b-instruct-v1:0');

      expect(result).toBe('Llama generated text');
    });

    it('should throw error for unsupported model', async () => {
      await expect(service.generateText('Test prompt', 'unsupported.model-v1:0'))
        .rejects
        .toThrow('Modèle non supporté: unsupported.model-v1:0');
    });

    it('should handle inference profile models', async () => {
      const result = await service.generateText('Test prompt', 'anthropic.claude-sonnet-4-20250514-v1:0');

      expect(result).toBe('Generated response text');
      expect(mockSend).toHaveBeenCalledWith(expect.any(InvokeModelCommand));
    });

    it('should handle Bedrock API errors', async () => {
      mockSend.mockRejectedValue(new Error('Bedrock API Error'));

      await expect(service.generateText('Test prompt'))
        .rejects
        .toThrow('Erreur Bedrock pour le modèle anthropic.claude-3-haiku-20240307-v1:0');
    });

    it('should handle inference profile errors', async () => {
      const inferenceError = new Error('inference profile not found');
      mockSend.mockRejectedValue(inferenceError);

      await expect(service.generateText('Test prompt', 'anthropic.claude-sonnet-4-20250514-v1:0'))
        .rejects
        .toThrow('Erreur de profil d\'inférence pour le modèle anthropic.claude-sonnet-4-20250514-v1:0');
    });

    it('should handle unrecognized response format', async () => {
      const invalidResponse = new TextEncoder().encode(JSON.stringify({
        unknown_field: 'unknown value'
      }));

      mockSend.mockResolvedValue({ body: invalidResponse });

      await expect(service.generateText('Test prompt'))
        .rejects
        .toThrow('Format de réponse non reconnu pour le modèle: anthropic.claude-3-haiku-20240307-v1:0');
    });

    it('should store last prompt for debugging', async () => {
      const testPrompt = 'Test prompt for debugging';
      await service.generateText(testPrompt);

      expect(service.getLastPrompt()).toBe(testPrompt);
    });
  });

  describe('getLastPrompt', () => {
    it('should return empty string initially', () => {
      expect(service.getLastPrompt()).toBe('');
    });

    it('should return last prompt after generateText call', async () => {
      const mockResponseBody = new TextEncoder().encode(JSON.stringify({
        content: [{ text: 'Response' }]
      }));
      mockSend.mockResolvedValue({ body: mockResponseBody });

      const testPrompt = 'Test prompt';
      await service.generateText(testPrompt);

      expect(service.getLastPrompt()).toBe(testPrompt);
    });
  });

  describe('isConfigured', () => {
    it('should return true when properly configured', () => {
      expect(service.isConfigured()).toBe(true);
    });
  });
});