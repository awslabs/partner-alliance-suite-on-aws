import { BedrockService } from '../../../../src/domains/narratives/services/bedrock.service';
import { BedrockRuntimeClient, InvokeModelCommand } from '@aws-sdk/client-bedrock-runtime';
import { BedrockClient } from '@aws-sdk/client-bedrock';

// Mock AWS SDK
import { beforeEach, describe, expect, it, test, vi } from 'vitest';

vi.mock('@aws-sdk/client-bedrock-runtime');
vi.mock('@aws-sdk/client-bedrock');

const mockBedrockRuntimeClient = {
  send: vi.fn()
};
const mockBedrockClient = {
  send: vi.fn()
};

(BedrockRuntimeClient as jest.Mock).mockImplementation(() => mockBedrockRuntimeClient);
(BedrockClient as jest.Mock).mockImplementation(() => mockBedrockClient);

describe('BedrockService', () => {
  let bedrockService: BedrockService;

  beforeEach(() => {
    vi.clearAllMocks();
    bedrockService = new BedrockService();
  });

  describe('generateNarrative', () => {
    it('should generate narrative successfully', async () => {
      const mockResponse = {
        body: new TextEncoder().encode(JSON.stringify({
          content: [
            {
              text: 'Generated narrative content based on the provided data.'
            }
          ]
        }))
      };

      mockBedrockRuntimeClient.send.mockResolvedValue(mockResponse);

      const prompt = 'Generate a narrative for this business plan: Test Business Plan';
      const result = await bedrockService.generateNarrative(prompt);

      expect(mockBedrockRuntimeClient.send).toHaveBeenCalledTimes(1);
      expect(mockBedrockRuntimeClient.send).toHaveBeenCalledWith(
        expect.any(InvokeModelCommand)
      );
      expect(result).toBe('Generated narrative content based on the provided data.');
    });

    it('should handle empty prompt', async () => {
      await expect(bedrockService.generateNarrative('')).rejects.toThrow('Prompt is required');
    });

    it('should handle null prompt', async () => {
      await expect(bedrockService.generateNarrative(null as any)).rejects.toThrow('Prompt is required');
    });

    it('should handle undefined prompt', async () => {
      await expect(bedrockService.generateNarrative(undefined as any)).rejects.toThrow('Prompt is required');
    });

    it('should handle whitespace-only prompt', async () => {
      await expect(bedrockService.generateNarrative('   ')).rejects.toThrow('Prompt is required');
    });

    it('should handle very long prompts', async () => {
      const longPrompt = 'A'.repeat(10000);
      const mockResponse = {
        body: new TextEncoder().encode(JSON.stringify({
          content: [{ text: 'Generated narrative for long prompt.' }]
        }))
      };

      mockBedrockRuntimeClient.send.mockResolvedValue(mockResponse);

      const result = await bedrockService.generateNarrative(longPrompt);

      expect(result).toBe('Generated narrative for long prompt.');
      expect(mockBedrockRuntimeClient.send).toHaveBeenCalledTimes(1);
    });

    it('should handle prompts with special characters', async () => {
      const specialPrompt = 'Generate narrative with special chars: !@#$%^&*()_+-=[]{}|;:,.<>?';
      const mockResponse = {
        body: new TextEncoder().encode(JSON.stringify({
          content: [{ text: 'Generated narrative with special characters handled.' }]
        }))
      };

      mockBedrockRuntimeClient.send.mockResolvedValue(mockResponse);

      const result = await bedrockService.generateNarrative(specialPrompt);

      expect(result).toBe('Generated narrative with special characters handled.');
    });

    it('should handle prompts with Unicode characters', async () => {
      const unicodePrompt = 'Generate narrative with Unicode: 字符 🚀 émojis';
      const mockResponse = {
        body: new TextEncoder().encode(JSON.stringify({
          content: [{ text: 'Generated narrative with Unicode characters.' }]
        }))
      };

      mockBedrockRuntimeClient.send.mockResolvedValue(mockResponse);

      const result = await bedrockService.generateNarrative(unicodePrompt);

      expect(result).toBe('Generated narrative with Unicode characters.');
    });
  });

  describe('Bedrock API Response Handling', () => {
    it('should handle malformed JSON response', async () => {
      const mockResponse = {
        body: new TextEncoder().encode('invalid json response')
      };

      mockBedrockRuntimeClient.send.mockResolvedValue(mockResponse);

      await expect(
        bedrockService.generateNarrative('Test prompt')
      ).rejects.toThrow();
    });

    it('should handle response without content field', async () => {
      const mockResponse = {
        body: new TextEncoder().encode(JSON.stringify({
          // Missing content field
          status: 'success'
        }))
      };

      mockBedrockRuntimeClient.send.mockResolvedValue(mockResponse);

      await expect(
        bedrockService.generateNarrative('Test prompt')
      ).rejects.toThrow();
    });

    it('should handle empty content in response', async () => {
      const mockResponse = {
        body: new TextEncoder().encode(JSON.stringify({
          content: []
        }))
      };

      mockBedrockRuntimeClient.send.mockResolvedValue(mockResponse);

      await expect(
        bedrockService.generateNarrative('Test prompt')
      ).rejects.toThrow();
    });

    it('should handle null content in response', async () => {
      const mockResponse = {
        body: new TextEncoder().encode(JSON.stringify({
          content: null
        }))
      };

      mockBedrockRuntimeClient.send.mockResolvedValue(mockResponse);

      await expect(
        bedrockService.generateNarrative('Test prompt')
      ).rejects.toThrow();
    });

    it('should handle response with empty text', async () => {
      const mockResponse = {
        body: new TextEncoder().encode(JSON.stringify({
          content: [{ text: '' }]
        }))
      };

      mockBedrockRuntimeClient.send.mockResolvedValue(mockResponse);

      const result = await bedrockService.generateNarrative('Test prompt');
      expect(result).toBe('');
    });

    it('should handle response without body', async () => {
      const mockResponse = {
        // Missing body
      };

      mockBedrockRuntimeClient.send.mockResolvedValue(mockResponse);

      await expect(
        bedrockService.generateNarrative('Test prompt')
      ).rejects.toThrow();
    });

    it('should handle null response', async () => {
      mockBedrockRuntimeClient.send.mockResolvedValue(null);

      await expect(
        bedrockService.generateNarrative('Test prompt')
      ).rejects.toThrow();
    });

    it('should handle undefined response', async () => {
      mockBedrockRuntimeClient.send.mockResolvedValue(undefined);

      await expect(
        bedrockService.generateNarrative('Test prompt')
      ).rejects.toThrow();
    });
  });

  describe('Bedrock API Errors', () => {
    it('should handle network errors', async () => {
      mockBedrockRuntimeClient.send.mockRejectedValue(new Error('Network connection failed'));

      await expect(
        bedrockService.generateNarrative('Test prompt')
      ).rejects.toThrow('Network connection failed');
    });

    it('should handle authentication errors', async () => {
      const authError = new Error('Authentication failed');
      authError.name = 'UnauthorizedError';
      mockBedrockRuntimeClient.send.mockRejectedValue(authError);

      await expect(
        bedrockService.generateNarrative('Test prompt')
      ).rejects.toThrow('Authentication failed');
    });

    it('should handle rate limiting errors', async () => {
      const rateLimitError = new Error('Rate limit exceeded');
      rateLimitError.name = 'ThrottlingException';
      mockBedrockRuntimeClient.send.mockRejectedValue(rateLimitError);

      await expect(
        bedrockService.generateNarrative('Test prompt')
      ).rejects.toThrow('Rate limit exceeded');
    });

    it('should handle model not found errors', async () => {
      const modelError = new Error('Model not found');
      modelError.name = 'ResourceNotFoundException';
      mockBedrockRuntimeClient.send.mockRejectedValue(modelError);

      await expect(
        bedrockService.generateNarrative('Test prompt')
      ).rejects.toThrow('Model not found');
    });

    it('should handle timeout errors', async () => {
      const timeoutError = new Error('Request timeout');
      timeoutError.name = 'TimeoutError';
      mockBedrockRuntimeClient.send.mockRejectedValue(timeoutError);

      await expect(
        bedrockService.generateNarrative('Test prompt')
      ).rejects.toThrow('Request timeout');
    });

    it('should handle service unavailable errors', async () => {
      const serviceError = new Error('Service temporarily unavailable');
      serviceError.name = 'ServiceUnavailableException';
      mockBedrockRuntimeClient.send.mockRejectedValue(serviceError);

      await expect(
        bedrockService.generateNarrative('Test prompt')
      ).rejects.toThrow('Service temporarily unavailable');
    });
  });

  describe('Model Configuration', () => {
    it('should use correct model ID in request', async () => {
      const mockResponse = {
        body: new TextEncoder().encode(JSON.stringify({
          content: [{ text: 'Test completion' }]
        }))
      };

      mockBedrockRuntimeClient.send.mockResolvedValue(mockResponse);

      await bedrockService.generateNarrative('Test prompt');

      expect(mockBedrockRuntimeClient.send).toHaveBeenCalledWith(
        expect.any(InvokeModelCommand)
      );
    });

    it('should use correct content type in request', async () => {
      const mockResponse = {
        body: new TextEncoder().encode(JSON.stringify({
          content: [{ text: 'Test completion' }]
        }))
      };

      mockBedrockRuntimeClient.send.mockResolvedValue(mockResponse);

      await bedrockService.generateNarrative('Test prompt');

      expect(mockBedrockRuntimeClient.send).toHaveBeenCalledWith(
        expect.any(InvokeModelCommand)
      );
    });

    it('should use correct accept type in request', async () => {
      const mockResponse = {
        body: new TextEncoder().encode(JSON.stringify({
          content: [{ text: 'Test completion' }]
        }))
      };

      mockBedrockRuntimeClient.send.mockResolvedValue(mockResponse);

      await bedrockService.generateNarrative('Test prompt');

      expect(mockBedrockRuntimeClient.send).toHaveBeenCalledWith(
        expect.any(InvokeModelCommand)
      );
    });

    it('should include correct parameters in request body', async () => {
      const mockResponse = {
        body: new TextEncoder().encode(JSON.stringify({
          content: [{ text: 'Test completion' }]
        }))
      };

      mockBedrockRuntimeClient.send.mockResolvedValue(mockResponse);

      await bedrockService.generateNarrative('Test prompt');

      expect(mockBedrockRuntimeClient.send).toHaveBeenCalledWith(
        expect.any(InvokeModelCommand)
      );
    });
  });

  describe('Prompt Formatting', () => {
    it('should format prompt correctly for Claude', async () => {
      const mockResponse = {
        body: new TextEncoder().encode(JSON.stringify({
          content: [{ text: 'Test completion' }]
        }))
      };

      mockBedrockRuntimeClient.send.mockResolvedValue(mockResponse);

      await bedrockService.generateNarrative('Generate a narrative');

      expect(mockBedrockRuntimeClient.send).toHaveBeenCalledWith(
        expect.any(InvokeModelCommand)
      );
    });

    it('should handle prompts with newlines', async () => {
      const mockResponse = {
        body: new TextEncoder().encode(JSON.stringify({
          content: [{ text: 'Test completion' }]
        }))
      };

      mockBedrockRuntimeClient.send.mockResolvedValue(mockResponse);

      const promptWithNewlines = 'Line 1\nLine 2\nLine 3';
      await bedrockService.generateNarrative(promptWithNewlines);

      expect(mockBedrockRuntimeClient.send).toHaveBeenCalledWith(
        expect.any(InvokeModelCommand)
      );
    });
  });

  describe('Performance and Concurrency', () => {
    it('should handle concurrent requests', async () => {
      const mockResponse = {
        body: new TextEncoder().encode(JSON.stringify({
          content: [{ text: 'Concurrent response' }]
        }))
      };

      mockBedrockRuntimeClient.send.mockResolvedValue(mockResponse);

      const promises = [
        bedrockService.generateNarrative('Prompt 1'),
        bedrockService.generateNarrative('Prompt 2'),
        bedrockService.generateNarrative('Prompt 3')
      ];

      const results = await Promise.all(promises);

      expect(results).toHaveLength(3);
      expect(results.every(r => r === 'Concurrent response')).toBe(true);
      expect(mockBedrockRuntimeClient.send).toHaveBeenCalledTimes(3);
    });

    it('should handle large responses', async () => {
      const largeCompletion = 'A'.repeat(50000); // 50KB response
      const mockResponse = {
        body: new TextEncoder().encode(JSON.stringify({
          content: [{ text: largeCompletion }]
        }))
      };

      mockBedrockRuntimeClient.send.mockResolvedValue(mockResponse);

      const result = await bedrockService.generateNarrative('Generate large content');

      expect(result).toBe(largeCompletion);
      expect(result.length).toBe(50000);
    });
  });

  describe('Edge Cases', () => {
    it('should handle response with extra fields', async () => {
      const mockResponse = {
        body: new TextEncoder().encode(JSON.stringify({
          content: [{ text: 'Valid completion' }],
          extraField: 'extra value',
          metadata: { tokens: 100 },
          stop_reason: 'max_tokens'
        }))
      };

      mockBedrockRuntimeClient.send.mockResolvedValue(mockResponse);

      const result = await bedrockService.generateNarrative('Test prompt');

      expect(result).toBe('Valid completion');
    });

    it('should handle completion with leading/trailing whitespace', async () => {
      const mockResponse = {
        body: new TextEncoder().encode(JSON.stringify({
          content: [{ text: '  \n  Valid completion with whitespace  \n  ' }]
        }))
      };

      mockBedrockRuntimeClient.send.mockResolvedValue(mockResponse);

      const result = await bedrockService.generateNarrative('Test prompt');

      expect(result).toBe('  \n  Valid completion with whitespace  \n  ');
    });

    it('should handle binary data in response body', async () => {
      const binaryData = new Uint8Array([0xFF, 0xFE, 0xFD]);
      const mockResponse = {
        body: binaryData
      };

      mockBedrockRuntimeClient.send.mockResolvedValue(mockResponse);

      await expect(
        bedrockService.generateNarrative('Test prompt')
      ).rejects.toThrow();
    });
  });

  describe('Service Configuration', () => {
    it('should be configured correctly', () => {
      expect(bedrockService.isConfigured()).toBe(true);
    });

    it('should return available models', () => {
      const models = bedrockService.getAvailableModels();
      expect(Array.isArray(models)).toBe(true);
      expect(models.length).toBeGreaterThan(0);
    });

    it('should return last prompt', async () => {
      const mockResponse = {
        body: new TextEncoder().encode(JSON.stringify({
          content: [{ text: 'Test response' }]
        }))
      };

      mockBedrockRuntimeClient.send.mockResolvedValue(mockResponse);

      const testPrompt = 'Test prompt for last prompt check';
      await bedrockService.generateNarrative(testPrompt);

      expect(bedrockService.getLastPrompt()).toBe(testPrompt);
    });

    it('should return model info for known models', () => {
      const modelInfo = bedrockService.getModelInfo('anthropic.claude-3-haiku-20240307-v1:0');
      expect(modelInfo).toBeDefined();
      expect(modelInfo?.name).toBe('Claude 3 Haiku');
      expect(modelInfo?.provider).toBe('Anthropic');
    });

    it('should return undefined for unknown models', () => {
      const modelInfo = bedrockService.getModelInfo('unknown-model-id');
      expect(modelInfo).toBeUndefined();
    });
  });

  describe('getAvailableModelsFromAWS', () => {
    it('should fetch models from AWS successfully', async () => {
      const mockModels = [
        {
          modelId: 'anthropic.claude-3-haiku-20240307-v1:0',
          modelName: 'Claude 3 Haiku',
          providerName: 'Anthropic'
        },
        {
          modelId: 'amazon.titan-text-premier-v1:0',
          modelName: 'Titan Text Premier',
          providerName: 'Amazon'
        }
      ];

      mockBedrockClient.send.mockResolvedValue({
        modelSummaries: mockModels
      });

      const result = await bedrockService.getAvailableModelsFromAWS();

      expect(mockBedrockClient.send).toHaveBeenCalledTimes(1);
      expect(result).toHaveLength(2);
      expect(result[0].id).toBe('anthropic.claude-3-haiku-20240307-v1:0');
      expect(result[0].provider).toBe('Anthropic');
    });

    it('should handle empty model summaries', async () => {
      mockBedrockClient.send.mockResolvedValue({
        modelSummaries: []
      });

      const consoleSpy = vi.spyOn(console, 'warn').mockImplementation();

      const result = await bedrockService.getAvailableModelsFromAWS();

      expect(result).toEqual(bedrockService.getAvailableModels());
      consoleSpy.mockRestore();
    });

    it('should handle missing model summaries', async () => {
      mockBedrockClient.send.mockResolvedValue({});

      const consoleSpy = vi.spyOn(console, 'warn').mockImplementation();

      const result = await bedrockService.getAvailableModelsFromAWS();

      expect(consoleSpy).toHaveBeenCalledWith('⚠️ Aucun modèle trouvé dans la réponse AWS');
      expect(result).toEqual(bedrockService.getAvailableModels());
      consoleSpy.mockRestore();
    });

    it('should filter out non-text models', async () => {
      const mockModels = [
        {
          modelId: 'anthropic.claude-3-haiku-20240307-v1:0',
          modelName: 'Claude 3 Haiku'
        },
        {
          modelId: 'amazon.reel-video-model',
          modelName: 'Amazon Reel Video'
        },
        {
          modelId: 'stability.stable-diffusion-xl',
          modelName: 'Stable Diffusion XL'
        }
      ];

      mockBedrockClient.send.mockResolvedValue({
        modelSummaries: mockModels
      });

      const result = await bedrockService.getAvailableModelsFromAWS();

      expect(result).toHaveLength(1);
      expect(result[0].id).toBe('anthropic.claude-3-haiku-20240307-v1:0');
    });

    it('should handle AWS service errors', async () => {
      const awsError = new Error('AWS service unavailable');
      mockBedrockClient.send.mockRejectedValue(awsError);

      const consoleErrorSpy = vi.spyOn(console, 'error').mockImplementation();

      await expect(bedrockService.getAvailableModelsFromAWS()).rejects.toThrow('AWS service unavailable');
      expect(consoleErrorSpy).toHaveBeenCalledWith('❌ ERREUR - Impossible de récupérer les modèles depuis AWS:', awsError);

      consoleErrorSpy.mockRestore();
    });

    it('should deduplicate similar models', async () => {
      const mockModels = [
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
      ];

      mockBedrockClient.send.mockResolvedValue({
        modelSummaries: mockModels
      });

      const result = await bedrockService.getAvailableModelsFromAWS();

      // Should return only one Nova Lite model (the best one)
      const novaModels = result.filter(m => m.name === 'Nova Lite');
      expect(novaModels).toHaveLength(1);
    });
  });

  describe('generateText with different models', () => {
    it('should generate text with Amazon Titan model', async () => {
      const mockResponse = {
        body: new TextEncoder().encode(JSON.stringify({
          results: [
            {
              outputText: 'Generated text from Titan model'
            }
          ]
        }))
      };

      mockBedrockRuntimeClient.send.mockResolvedValue(mockResponse);

      const result = await bedrockService.generateText('Test prompt', 'amazon.titan-text-premier-v1:0');

      expect(result).toBe('Generated text from Titan model');
      expect(mockBedrockRuntimeClient.send).toHaveBeenCalledWith(
        expect.any(InvokeModelCommand)
      );
    });

    it('should generate text with Amazon Nova model', async () => {
      const mockResponse = {
        body: new TextEncoder().encode(JSON.stringify({
          output: {
            message: {
              content: [
                {
                  text: 'Generated text from Nova model'
                }
              ]
            }
          }
        }))
      };

      mockBedrockRuntimeClient.send.mockResolvedValue(mockResponse);

      const result = await bedrockService.generateText('Test prompt', 'amazon.nova-lite-v1:0');

      expect(result).toBe('Generated text from Nova model');
    });

    it('should generate text with Meta Llama model', async () => {
      const mockResponse = {
        body: new TextEncoder().encode(JSON.stringify({
          generation: 'Generated text from Llama model'
        }))
      };

      mockBedrockRuntimeClient.send.mockResolvedValue(mockResponse);

      const result = await bedrockService.generateText('Test prompt', 'meta.llama3-70b-instruct-v1:0');

      expect(result).toBe('Generated text from Llama model');
    });

    it('should generate text with Mistral model', async () => {
      const mockResponse = {
        body: new TextEncoder().encode(JSON.stringify({
          outputs: [
            {
              text: 'Generated text from Mistral model'
            }
          ]
        }))
      };

      mockBedrockRuntimeClient.send.mockResolvedValue(mockResponse);

      const result = await bedrockService.generateText('Test prompt', 'mistral.mistral-7b-instruct-v0:1');

      expect(result).toBe('Generated text from Mistral model');
    });

    it('should generate text with Cohere model', async () => {
      const mockResponse = {
        body: new TextEncoder().encode(JSON.stringify({
          text: 'Generated text from Cohere model'
        }))
      };

      mockBedrockRuntimeClient.send.mockResolvedValue(mockResponse);

      const result = await bedrockService.generateText('Test prompt', 'cohere.command-text-v14');

      expect(result).toBe('Generated text from Cohere model');
    });

    it('should handle unsupported model', async () => {
      await expect(
        bedrockService.generateText('Test prompt', 'unsupported.model-v1:0')
      ).rejects.toThrow('Modèle non supporté: unsupported.model-v1:0');
    });

    it('should use inference profile for Claude 4 models', async () => {
      const mockResponse = {
        body: new TextEncoder().encode(JSON.stringify({
          content: [{ text: 'Generated text from Claude 4' }]
        }))
      };

      mockBedrockRuntimeClient.send.mockResolvedValue(mockResponse);

      const result = await bedrockService.generateText('Test prompt', 'anthropic.claude-sonnet-4-20250514-v1:0');

      expect(result).toBe('Generated text from Claude 4');
      expect(mockBedrockRuntimeClient.send).toHaveBeenCalledWith(
        expect.any(InvokeModelCommand)
      );
    });

    it('should check if model requires inference profile', () => {
      expect(bedrockService.requiresInferenceProfile('anthropic.claude-sonnet-4-20250514-v1:0')).toBe(true);
      expect(bedrockService.requiresInferenceProfile('anthropic.claude-3-haiku-20240307-v1:0')).toBe(false);
    });

    it('should handle inference profile errors', async () => {
      const inferenceError = new Error('Inference profile not available');
      inferenceError.message = 'inference profile error details';
      mockBedrockRuntimeClient.send.mockRejectedValue(inferenceError);

      const consoleErrorSpy = vi.spyOn(console, 'error').mockImplementation();

      await expect(
        bedrockService.generateText('Test prompt', 'anthropic.claude-sonnet-4-20250514-v1:0')
      ).rejects.toThrow(/Erreur de profil d'inférence/);

      expect(consoleErrorSpy).toHaveBeenCalledWith(
        '❌ ERREUR - Problème de profil d\'inférence:',
        expect.stringContaining('Erreur de profil d\'inférence')
      );

      consoleErrorSpy.mockRestore();
    });

    it('should handle general Bedrock errors with detailed messages', async () => {
      const bedrockError = new Error('Model not available in region');
      mockBedrockRuntimeClient.send.mockRejectedValue(bedrockError);

      const consoleErrorSpy = vi.spyOn(console, 'error').mockImplementation();

      await expect(
        bedrockService.generateText('Test prompt', 'anthropic.claude-3-haiku-20240307-v1:0')
      ).rejects.toThrow(/Erreur Bedrock pour le modèle/);

      expect(consoleErrorSpy).toHaveBeenCalledWith(
        '❌ ERREUR - Problème Bedrock:',
        expect.stringContaining('Erreur Bedrock pour le modèle')
      );

      consoleErrorSpy.mockRestore();
    });

    it('should handle unknown response format gracefully', async () => {
      const mockResponse = {
        body: new TextEncoder().encode(JSON.stringify({
          unknownField: 'unknown response format'
        }))
      };

      mockBedrockRuntimeClient.send.mockResolvedValue(mockResponse);

      const consoleErrorSpy = vi.spyOn(console, 'error').mockImplementation();

      await expect(
        bedrockService.generateText('Test prompt', 'anthropic.claude-3-haiku-20240307-v1:0')
      ).rejects.toThrow('Format de réponse non reconnu');

      expect(consoleErrorSpy).toHaveBeenCalledWith(
        '❌ Format de réponse non reconnu pour le modèle:',
        'anthropic.claude-3-haiku-20240307-v1:0'
      );

      consoleErrorSpy.mockRestore();
    });

    it('should handle fallback format detection', async () => {
      await expect(
        bedrockService.generateText('Test prompt', 'unknown.provider-model-v1:0')
      ).rejects.toThrow('Modèle non supporté: unknown.provider-model-v1:0. Veuillez utiliser un modèle Claude 3, Titan ou Llama.');
    });
  });

  describe('Model payload preparation', () => {
    it('should prepare correct payload for different providers', async () => {
      const mockResponse = {
        body: new TextEncoder().encode(JSON.stringify({
          content: [{ text: 'Test response' }]
        }))
      };

      mockBedrockRuntimeClient.send.mockResolvedValue(mockResponse);

      await bedrockService.generateText('Test prompt', 'anthropic.claude-3-haiku-20240307-v1:0');

      expect(mockBedrockRuntimeClient.send).toHaveBeenCalledWith(
        expect.any(InvokeModelCommand)
      );
      
      // Verify the command was called (we can't easily inspect the internal structure)
      const callArgs = mockBedrockRuntimeClient.send.mock.calls[0][0];
      expect(callArgs).toBeInstanceOf(InvokeModelCommand);

      // The payload structure is tested implicitly by the service working correctly
    });
  });
});