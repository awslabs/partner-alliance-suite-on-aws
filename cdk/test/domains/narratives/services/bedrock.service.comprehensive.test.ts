/// <reference types="jest" />

import { BedrockService, BedrockModel } from '../../../../src/domains/narratives/services/bedrock.service';
import { BedrockRuntimeClient, InvokeModelCommand } from '@aws-sdk/client-bedrock-runtime';

// Mock AWS SDK
import { afterEach, beforeEach, describe, expect, it, test, vi } from 'vitest';

vi.mock('@aws-sdk/client-bedrock-runtime');

const mockSend = vi.fn();
const mockBedrockRuntimeClient = {
  send: mockSend
} as unknown as BedrockRuntimeClient;

// Mock BedrockRuntimeClient constructor
vi.mocked(BedrockRuntimeClient).mockImplementation(() => mockBedrockRuntimeClient);

// Mock responses for different models
const mockClaude3Response = {
  body: new TextEncoder().encode(JSON.stringify({
    content: [
      {
        text: 'This is a response from Claude 3 model. The narrative has been generated successfully based on the provided data.'
      }
    ]
  }))
};

const mockTitanResponse = {
  body: new TextEncoder().encode(JSON.stringify({
    results: [
      {
        outputText: 'This is a response from Amazon Titan model. The content has been generated according to the specifications.'
      }
    ]
  }))
};

const mockLlamaResponse = {
  body: new TextEncoder().encode(JSON.stringify({
    generation: 'This is a response from Meta Llama model. The text generation is complete.'
  }))
};

describe('BedrockService - Comprehensive Tests', () => {
  let service: BedrockService;

  beforeEach(() => {
    vi.clearAllMocks();
    
    // Mock console methods to avoid noise in tests
    vi.spyOn(console, 'log').mockImplementation(() => {});
    vi.spyOn(console, 'error').mockImplementation(() => {});
    
    // Reset environment variables
    process.env.AWS_REGION = 'us-east-1';
    process.env.BEDROCK_MODEL_ID = 'anthropic.claude-3-haiku-20240307-v1:0';
    process.env.BEDROCK_MAX_TOKENS = '2048';
    process.env.BEDROCK_TEMPERATURE = '0.5';
    process.env.BEDROCK_TOP_P = '0.8';
    process.env.NODE_ENV = 'test';
    
    // Configure default mock response for Claude 3
    mockSend.mockResolvedValue(mockClaude3Response);
    
    service = new BedrockService();
    // Replace the client with our mock
    (service as any).client = mockBedrockRuntimeClient;
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  describe('constructor', () => {
    it('should initialize with default configuration', () => {
      expect(service).toBeDefined();
      expect(BedrockRuntimeClient).toHaveBeenCalledWith({
        region: 'us-east-1'
      });
    });

    it('should use environment variables for configuration', () => {
      process.env.AWS_REGION = 'eu-west-1';
      process.env.BEDROCK_MODEL_ID = 'anthropic.claude-3-sonnet-20240229-v1:0';
      process.env.BEDROCK_MAX_TOKENS = '4096';
      process.env.BEDROCK_TEMPERATURE = '0.7';
      process.env.BEDROCK_TOP_P = '0.9';
      
      const newService = new BedrockService();
      
      expect(newService).toBeDefined();
      expect(BedrockRuntimeClient).toHaveBeenCalledWith({
        region: 'eu-west-1'
      });
    });

    it('should use default values when environment variables are not set', () => {
      delete process.env.AWS_REGION;
      delete process.env.BEDROCK_MODEL_ID;
      delete process.env.BEDROCK_MAX_TOKENS;
      delete process.env.BEDROCK_TEMPERATURE;
      delete process.env.BEDROCK_TOP_P;
      
      const newService = new BedrockService();
      
      expect(newService).toBeDefined();
      expect(BedrockRuntimeClient).toHaveBeenCalledWith({
        region: 'us-east-1'
      });
    });
  });

  describe('getAvailableModels', () => {
    it('should return list of available models', () => {
      const models = service.getAvailableModels();
      
      expect(models).toBeDefined();
      expect(Array.isArray(models)).toBe(true);
      expect(models.length).toBeGreaterThan(0);
      
      // Check that all models have required properties
      models.forEach(model => {
        expect(model).toHaveProperty('id');
        expect(model).toHaveProperty('name');
        expect(model).toHaveProperty('provider');
        expect(model).toHaveProperty('description');
        expect(model).toHaveProperty('maxTokens');
        expect(model).toHaveProperty('supportsStreaming');
      });
    });

    it('should include Claude 3 models', () => {
      const models = service.getAvailableModels();
      
      const claudeModels = models.filter(model => model.provider === 'Anthropic');
      expect(claudeModels.length).toBeGreaterThan(0);
      
      const haiku = models.find(model => model.id === 'anthropic.claude-3-haiku-20240307-v1:0');
      expect(haiku).toBeDefined();
      expect(haiku!.name).toBe('Claude 3 Haiku');
      expect(haiku!.maxTokens).toBe(4096);
      expect(haiku!.supportsStreaming).toBe(true);
    });

    it('should include Amazon Titan models', () => {
      const models = service.getAvailableModels();
      
      const titanModels = models.filter(model => model.provider === 'Amazon');
      expect(titanModels.length).toBeGreaterThan(0);
      
      const titan = models.find(model => model.id === 'amazon.titan-text-premier-v1:0');
      expect(titan).toBeDefined();
      expect(titan!.name).toBe('Titan Text Premier');
      expect(titan!.maxTokens).toBe(3000);
      expect(titan!.supportsStreaming).toBe(false);
    });

    it('should include Meta Llama models', () => {
      const models = service.getAvailableModels();
      
      const llamaModels = models.filter(model => model.provider === 'Meta');
      expect(llamaModels.length).toBeGreaterThan(0);
      
      const llama = models.find(model => model.id === 'meta.llama3-70b-instruct-v1:0');
      expect(llama).toBeDefined();
      expect(llama!.name).toBe('Llama 3 70B Instruct');
      expect(llama!.maxTokens).toBe(2048);
      expect(llama!.supportsStreaming).toBe(true);
    });
  });

  describe('getModelInfo', () => {
    it('should return model info for valid model ID', () => {
      const modelInfo = service.getModelInfo('anthropic.claude-3-haiku-20240307-v1:0');
      
      expect(modelInfo).toBeDefined();
      expect(modelInfo!.id).toBe('anthropic.claude-3-haiku-20240307-v1:0');
      expect(modelInfo!.name).toBe('Claude 3 Haiku');
      expect(modelInfo!.provider).toBe('Anthropic');
    });

    it('should return undefined for invalid model ID', () => {
      const modelInfo = service.getModelInfo('invalid-model-id');
      
      expect(modelInfo).toBeUndefined();
    });

    it('should return correct info for all available models', () => {
      const models = service.getAvailableModels();
      
      models.forEach(model => {
        const info = service.getModelInfo(model.id);
        expect(info).toBeDefined();
        expect(info!.id).toBe(model.id);
        expect(info!.name).toBe(model.name);
        expect(info!.provider).toBe(model.provider);
      });
    });
  });

  describe('getLastPrompt', () => {
    it('should return empty string initially', () => {
      const lastPrompt = service.getLastPrompt();
      expect(lastPrompt).toBe('');
    });

    it('should return last prompt after generateText call', async () => {
      mockSend.mockResolvedValue(mockClaude3Response);
      
      const prompt = 'Generate a narrative about cloud computing';
      await service.generateText(prompt);
      
      const lastPrompt = service.getLastPrompt();
      expect(lastPrompt).toBe(prompt);
    });

    it('should update with new prompt on subsequent calls', async () => {
      mockSend.mockResolvedValue(mockClaude3Response);
      
      const firstPrompt = 'First prompt';
      const secondPrompt = 'Second prompt';
      
      await service.generateText(firstPrompt);
      expect(service.getLastPrompt()).toBe(firstPrompt);
      
      await service.generateText(secondPrompt);
      expect(service.getLastPrompt()).toBe(secondPrompt);
    });
  });

  describe('generateText', () => {
    describe('Claude 3 models', () => {
      it('should generate text with Claude 3 Haiku (default model)', async () => {
        mockSend.mockResolvedValue(mockClaude3Response);
        
        const prompt = 'Generate a narrative about AWS services';
        const result = await service.generateText(prompt);
        
        expect(result).toBe('This is a response from Claude 3 model. The narrative has been generated successfully based on the provided data.');
        expect(mockSend).toHaveBeenCalledWith(expect.any(InvokeModelCommand));
        
        // Verify the command was called (detailed structure may vary)
        expect(mockSend).toHaveBeenCalledTimes(1);
      });

      it('should generate text with Claude 3 Sonnet', async () => {
        mockSend.mockResolvedValue(mockClaude3Response);
        
        const prompt = 'Generate a narrative';
        const modelId = 'anthropic.claude-3-sonnet-20240229-v1:0';
        const result = await service.generateText(prompt, modelId);
        
        expect(result).toBeDefined();
        expect(mockSend).toHaveBeenCalled();
      });

      it('should generate text with Claude 3 Opus', async () => {
        mockSend.mockResolvedValue(mockClaude3Response);
        
        const prompt = 'Generate a narrative';
        const modelId = 'anthropic.claude-3-opus-20240229-v1:0';
        const result = await service.generateText(prompt, modelId);
        
        expect(result).toBeDefined();
        expect(mockSend).toHaveBeenCalled();
      });

      it('should respect model max tokens for Claude 3', async () => {
        mockSend.mockResolvedValue(mockClaude3Response);
        
        // Set high max tokens in environment
        process.env.BEDROCK_MAX_TOKENS = '10000';
        const newService = new BedrockService();
        (newService as any).client = mockBedrockRuntimeClient;
        
        const prompt = 'Generate text';
        const result = await newService.generateText(prompt);
        
        expect(result).toBeDefined();
        expect(mockSend).toHaveBeenCalled();
      });
    });

    describe('Amazon Titan models', () => {
      it('should generate text with Titan model', async () => {
        mockSend.mockResolvedValue(mockTitanResponse);
        
        const prompt = 'Generate a narrative with Titan';
        const modelId = 'amazon.titan-text-premier-v1:0';
        const result = await service.generateText(prompt, modelId);
        
        expect(result).toBe('This is a response from Amazon Titan model. The content has been generated according to the specifications.');
        expect(mockSend).toHaveBeenCalled();
      });

      it('should respect Titan model max tokens', async () => {
        mockSend.mockResolvedValue(mockTitanResponse);
        
        // Set high max tokens in environment
        process.env.BEDROCK_MAX_TOKENS = '10000';
        const newService = new BedrockService();
        (newService as any).client = mockBedrockRuntimeClient;
        
        const prompt = 'Generate text';
        const modelId = 'amazon.titan-text-premier-v1:0';
        const result = await newService.generateText(prompt, modelId);
        
        expect(result).toBeDefined();
        expect(mockSend).toHaveBeenCalled();
      });
    });

    describe('Meta Llama models', () => {
      it('should generate text with Llama model', async () => {
        mockSend.mockResolvedValue(mockLlamaResponse);
        
        const prompt = 'Generate a narrative with Llama';
        const modelId = 'meta.llama3-70b-instruct-v1:0';
        const result = await service.generateText(prompt, modelId);
        
        expect(result).toBe('This is a response from Meta Llama model. The text generation is complete.');
        expect(mockSend).toHaveBeenCalled();
      });

      it('should respect Llama model max tokens', async () => {
        mockSend.mockResolvedValue(mockLlamaResponse);
        
        // Set high max tokens in environment
        process.env.BEDROCK_MAX_TOKENS = '10000';
        const newService = new BedrockService();
        (newService as any).client = mockBedrockRuntimeClient;
        
        const prompt = 'Generate text';
        const modelId = 'meta.llama3-70b-instruct-v1:0';
        const result = await newService.generateText(prompt, modelId);
        
        expect(result).toBeDefined();
        expect(mockSend).toHaveBeenCalled();
      });
    });

    describe('error handling', () => {
      it('should throw error for unsupported model', async () => {
        const prompt = 'Generate text';
        const unsupportedModelId = 'unsupported.model-v1:0';
        
        await expect(service.generateText(prompt, unsupportedModelId))
          .rejects
          .toThrow('Modèle non supporté: unsupported.model-v1:0. Veuillez utiliser un modèle Claude 3, Titan ou Llama.');
      });

      it('should handle Bedrock API errors', async () => {
        mockSend.mockRejectedValue(new Error('Bedrock API error'));
        
        const prompt = 'Generate text';
        
        await expect(service.generateText(prompt))
          .rejects
          .toThrow('Erreur Bedrock pour le modèle anthropic.claude-3-haiku-20240307-v1:0');
      });

      it('should handle invalid response format for Claude 3', async () => {
        const invalidResponse = {
          body: new TextEncoder().encode(JSON.stringify({
            // Missing content field
            invalid: 'response'
          }))
        };
        mockSend.mockResolvedValue(invalidResponse);
        
        const prompt = 'Generate text';
        
        await expect(service.generateText(prompt))
          .rejects
          .toThrow('Format de réponse non reconnu pour le modèle: anthropic.claude-3-haiku-20240307-v1:0');
      });

      it('should handle invalid response format for Titan', async () => {
        const invalidResponse = {
          body: new TextEncoder().encode(JSON.stringify({
            // Missing results field
            invalid: 'response'
          }))
        };
        mockSend.mockResolvedValue(invalidResponse);
        
        const prompt = 'Generate text';
        const modelId = 'amazon.titan-text-premier-v1:0';
        
        await expect(service.generateText(prompt, modelId))
          .rejects
          .toThrow('Format de réponse non reconnu pour le modèle: amazon.titan-text-premier-v1:0');
      });

      it('should handle invalid response format for Llama', async () => {
        const invalidResponse = {
          body: new TextEncoder().encode(JSON.stringify({
            // Missing generation field
            invalid: 'response'
          }))
        };
        mockSend.mockResolvedValue(invalidResponse);
        
        const prompt = 'Generate text';
        const modelId = 'meta.llama3-70b-instruct-v1:0';
        
        await expect(service.generateText(prompt, modelId))
          .rejects
          .toThrow('Format de réponse non reconnu pour le modèle: meta.llama3-70b-instruct-v1:0');
      });

      it('should handle malformed JSON response', async () => {
        const malformedResponse = {
          body: new TextEncoder().encode('invalid json')
        };
        mockSend.mockResolvedValue(malformedResponse);
        
        const prompt = 'Generate text';
        
        await expect(service.generateText(prompt))
          .rejects
          .toThrow();
      });

      it('should handle network errors', async () => {
        mockSend.mockRejectedValue(new Error('Network timeout'));
        
        const prompt = 'Generate text';
        
        await expect(service.generateText(prompt))
          .rejects
          .toThrow('Erreur Bedrock pour le modèle anthropic.claude-3-haiku-20240307-v1:0');
      });
    });

    describe('configuration parameters', () => {
      it('should use custom temperature and top_p', async () => {
        mockSend.mockResolvedValue(mockClaude3Response);
        
        process.env.BEDROCK_TEMPERATURE = '0.7';
        process.env.BEDROCK_TOP_P = '0.9';
        const newService = new BedrockService();
        (newService as any).client = mockBedrockRuntimeClient;
        
        const prompt = 'Generate text';
        const result = await newService.generateText(prompt);
        
        expect(result).toBeDefined();
        expect(mockSend).toHaveBeenCalled();
      });

      it('should handle invalid numeric environment variables', async () => {
        mockSend.mockResolvedValue(mockClaude3Response);
        
        process.env.BEDROCK_MAX_TOKENS = 'invalid';
        process.env.BEDROCK_TEMPERATURE = 'invalid';
        process.env.BEDROCK_TOP_P = 'invalid';
        
        // Should not throw during construction
        const newService = new BedrockService();
        (newService as any).client = mockBedrockRuntimeClient;
        expect(newService).toBeDefined();
        
        // Should still work with fallback values
        const prompt = 'Generate text';
        await newService.generateText(prompt);
        
        expect(mockSend).toHaveBeenCalled();
      });
    });
  });

  describe('isConfigured', () => {
    it('should return true when properly configured', () => {
      const isConfigured = service.isConfigured();
      expect(isConfigured).toBe(true);
    });

    it('should return true even with minimal configuration', () => {
      // The service should be configured as long as it has a client and model ID
      const isConfigured = service.isConfigured();
      expect(isConfigured).toBe(true);
    });
  });

  describe('integration scenarios', () => {
    it('should handle long prompts correctly', async () => {
      mockSend.mockResolvedValue(mockClaude3Response);
      
      const longPrompt = 'A'.repeat(5000); // Very long prompt
      const result = await service.generateText(longPrompt);
      
      expect(result).toBeDefined();
      expect(service.getLastPrompt()).toBe(longPrompt);
      expect(mockSend).toHaveBeenCalled();
    });

    it('should handle empty prompts', async () => {
      mockSend.mockResolvedValue(mockClaude3Response);
      
      const emptyPrompt = '';
      const result = await service.generateText(emptyPrompt);
      
      expect(result).toBeDefined();
      expect(service.getLastPrompt()).toBe(emptyPrompt);
    });

    it('should handle special characters in prompts', async () => {
      mockSend.mockResolvedValue(mockClaude3Response);
      
      const specialPrompt = 'Generate text with special chars: éàü 中文 🚀 "quotes" & <tags>';
      const result = await service.generateText(specialPrompt);
      
      expect(result).toBeDefined();
      expect(service.getLastPrompt()).toBe(specialPrompt);
    });

    it('should maintain state across multiple calls', async () => {
      mockSend.mockResolvedValue(mockClaude3Response);
      
      const prompts = ['First prompt', 'Second prompt', 'Third prompt'];
      const results = [];
      
      for (const prompt of prompts) {
        const result = await service.generateText(prompt);
        results.push(result);
        expect(service.getLastPrompt()).toBe(prompt);
      }
      
      expect(results).toHaveLength(3);
      expect(mockSend).toHaveBeenCalledTimes(3);
    });

    it('should work with different models in sequence', async () => {
      const models = [
        { id: 'anthropic.claude-3-haiku-20240307-v1:0', response: mockClaude3Response },
        { id: 'amazon.titan-text-premier-v1:0', response: mockTitanResponse },
        { id: 'meta.llama3-70b-instruct-v1:0', response: mockLlamaResponse }
      ];
      
      for (const model of models) {
        mockSend.mockResolvedValue(model.response);
        
        const prompt = `Generate text with ${model.id}`;
        const result = await service.generateText(prompt, model.id);
        
        expect(result).toBeDefined();
        expect(result.length).toBeGreaterThan(0);
      }
      
      expect(mockSend).toHaveBeenCalledTimes(3);
    });
  });
});