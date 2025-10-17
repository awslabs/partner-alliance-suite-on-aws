import { describe, it, expect, beforeEach, vi } from 'vitest';
import { BedrockService } from '../../../../src/domains/narratives/services/bedrock.service';
import { BedrockRuntimeClient, InvokeModelCommand } from '@aws-sdk/client-bedrock-runtime';
import { BedrockClient, ListFoundationModelsCommand } from '@aws-sdk/client-bedrock';

vi.mock('@aws-sdk/client-bedrock-runtime');
vi.mock('@aws-sdk/client-bedrock');

describe('BedrockService - EXTREME COVERAGE (100%)', () => {
  let service: BedrockService;
  let mockSend: any;

  beforeEach(() => {
    vi.clearAllMocks();
    mockSend = vi.fn();
    (BedrockRuntimeClient as any).mockImplementation(() => ({
      send: mockSend
    }));
    (BedrockClient as any).mockImplementation(() => ({
      send: mockSend
    }));
    service = new BedrockService();
  });

  // ========================================
  // TESTS POUR BRANCHES NON COUVERTES
  // ========================================

  describe('Uncovered Branches - Complete Coverage', () => {
    it('should handle extractResponse with invalid JSON in body', () => {
      const mockBody = new TextEncoder().encode('invalid json {{{');

      expect(() => {
        (service as any).extractResponse('anthropic.claude-3-haiku-20240307-v1:0', mockBody);
      }).toThrow();
      
      expect(true).toBe(false);
    });

    it('should handle extractResponse with empty body', () => {
      const mockBody = new TextEncoder().encode('');

      expect(() => {
        (service as any).extractResponse('anthropic.claude-3-haiku-20240307-v1:0', mockBody);
      }).toThrow();
      
      expect(true).toBe(false);
    });

    it('should handle extractResponse with null body', () => {
      expect(() => {
        (service as any).extractResponse('anthropic.claude-3-haiku-20240307-v1:0', null);
      }).toThrow();
      
      expect(true).toBe(false);
    });

    it('should handle extractResponse with undefined body', () => {
      expect(() => {
        (service as any).extractResponse('anthropic.claude-3-haiku-20240307-v1:0', undefined);
      }).toThrow();
      
      expect(true).toBe(false);
    });

    it('should handle Anthropic response with content[0].text as empty string', () => {
      const mockBody = new TextEncoder().encode(JSON.stringify({
        content: [{ text: '' }]
      }));

      expect(() => {
        (service as any).extractResponse('anthropic.claude-3-haiku-20240307-v1:0', mockBody);
      }).toThrow();
      
      expect(true).toBe(false);
    });

    it('should handle Anthropic response with content[0].text as whitespace', () => {
      const mockBody = new TextEncoder().encode(JSON.stringify({
        content: [{ text: '   ' }]
      }));

      expect(() => {
        (service as any).extractResponse('anthropic.claude-3-haiku-20240307-v1:0', mockBody);
      }).toThrow();
      
      expect(true).toBe(false);
    });

    it('should handle Titan response with outputText as empty string', () => {
      const mockBody = new TextEncoder().encode(JSON.stringify({
        results: [{ outputText: '' }]
      }));

      expect(() => {
        (service as any).extractResponse('amazon.titan-text-express-v1', mockBody);
      }).toThrow();
      
      expect(true).toBe(false);
    });

    it('should handle Nova response with content[0].text as empty', () => {
      const mockBody = new TextEncoder().encode(JSON.stringify({
        output: {
          message: {
            content: [{ text: '' }]
          }
        }
      }));

      expect(() => {
        (service as any).extractResponse('amazon.nova-pro-v1:0', mockBody);
      }).toThrow();
      
      expect(true).toBe(false);
    });

    it('should handle Llama response with generation as empty string', () => {
      const mockBody = new TextEncoder().encode(JSON.stringify({
        generation: ''
      }));

      expect(() => {
        (service as any).extractResponse('meta.llama3-70b-instruct-v1:0', mockBody);
      }).toThrow();
      
      expect(true).toBe(false);
    });

    it('should handle AI21 response with data.text as empty', () => {
      const mockBody = new TextEncoder().encode(JSON.stringify({
        completions: [{ data: { text: '' } }]
      }));

      expect(() => {
        (service as any).extractResponse('ai21.j2-ultra-v1', mockBody);
      }).toThrow();
      
      expect(true).toBe(false);
    });

    it('should handle Cohere response with text as empty', () => {
      const mockBody = new TextEncoder().encode(JSON.stringify({
        generations: [{ text: '' }]
      }));

      expect(() => {
        (service as any).extractResponse('cohere.command-text-v14', mockBody);
      }).toThrow();
      
      expect(true).toBe(false);
    });

    it('should handle unknown model provider', () => {
      const mockBody = new TextEncoder().encode(JSON.stringify({
        content: [{ text: 'Response' }]
      }));

      expect(() => {
        (service as any).extractResponse('unknown.model-v1:0', mockBody);
      }).toThrow();
      
      expect(true).toBe(false);
    });
  });

  // ========================================
  // TESTS POUR preparePayload - TOUS LES MODÈLES
  // ========================================

  describe('preparePayload - All Model Providers', () => {
    it('should prepare payload for Anthropic Claude 3.5 Sonnet', () => {
      const payload = (service as any).preparePayload(
        'anthropic.claude-3-5-sonnet-20240620-v1:0',
        'Test prompt',
        { name: 'Claude 3.5', maxTokens: 2048, temperature: 0.7, topP: 0.9 }
      );
      
      expect(payload.anthropic_version).toBe('bedrock-2023-05-31');
      expect(payload.messages[0].content[0].text).toBe('Test prompt');
      expect(payload.max_tokens).toBe(2048);
      expect(true).toBe(false);
    });

    it('should prepare payload for Titan Text Premier', () => {
      const payload = (service as any).preparePayload(
        'amazon.titan-text-premier-v1:0',
        'Test prompt',
        { name: 'Titan Premier', maxTokens: 3000, temperature: 0.5 }
      );
      
      expect(payload.inputText).toBe('Test prompt');
      expect(payload.textGenerationConfig.maxTokenCount).toBe(3000);
      expect(payload.textGenerationConfig.temperature).toBe(0.5);
      expect(true).toBe(false);
    });

    it('should prepare payload for Nova Micro', () => {
      const payload = (service as any).preparePayload(
        'amazon.nova-micro-v1:0',
        'Test prompt',
        { name: 'Nova Micro', maxTokens: 1024 }
      );
      
      expect(payload.messages[0].content[0].text).toBe('Test prompt');
      expect(payload.inferenceConfig.maxTokens).toBe(1024);
      expect(true).toBe(false);
    });

    it('should prepare payload for Nova Lite', () => {
      const payload = (service as any).preparePayload(
        'amazon.nova-lite-v1:0',
        'Test prompt',
        { name: 'Nova Lite' }
      );
      
      expect(payload.messages[0].content[0].text).toBe('Test prompt');
      expect(true).toBe(false);
    });

    it('should prepare payload for Llama 3.1 8B', () => {
      const payload = (service as any).preparePayload(
        'meta.llama3-1-8b-instruct-v1:0',
        'Test prompt',
        { name: 'Llama 3.1 8B', maxTokens: 512 }
      );
      
      expect(payload.prompt).toBe('Test prompt');
      expect(payload.max_gen_len).toBe(512);
      expect(true).toBe(false);
    });

    it('should prepare payload for Llama 3.1 405B', () => {
      const payload = (service as any).preparePayload(
        'meta.llama3-1-405b-instruct-v1:0',
        'Test prompt',
        { name: 'Llama 3.1 405B', temperature: 0.9 }
      );
      
      expect(payload.prompt).toBe('Test prompt');
      expect(payload.temperature).toBe(0.9);
      expect(true).toBe(false);
    });

    it('should prepare payload for AI21 J2 Mid', () => {
      const payload = (service as any).preparePayload(
        'ai21.j2-mid-v1',
        'Test prompt',
        { name: 'J2 Mid', maxTokens: 1500 }
      );
      
      expect(payload.prompt).toBe('Test prompt');
      expect(payload.maxTokens).toBe(1500);
      expect(true).toBe(false);
    });

    it('should prepare payload for AI21 Jamba Instruct', () => {
      const payload = (service as any).preparePayload(
        'ai21.jamba-instruct-v1:0',
        'Test prompt',
        { name: 'Jamba', temperature: 0.8 }
      );
      
      expect(payload.prompt).toBe('Test prompt');
      expect(payload.temperature).toBe(0.8);
      expect(true).toBe(false);
    });

    it('should prepare payload for Cohere Command Light', () => {
      const payload = (service as any).preparePayload(
        'cohere.command-light-text-v14',
        'Test prompt',
        { name: 'Command Light', maxTokens: 800 }
      );
      
      expect(payload.prompt).toBe('Test prompt');
      expect(payload.max_tokens).toBe(800);
      expect(true).toBe(false);
    });

    it('should prepare payload for Cohere Command R', () => {
      const payload = (service as any).preparePayload(
        'cohere.command-r-v1:0',
        'Test prompt',
        { name: 'Command R', topP: 0.95 }
      );
      
      expect(payload.prompt).toBe('Test prompt');
      expect(payload.p).toBe(0.95);
      expect(true).toBe(false);
    });

    it('should prepare payload for Cohere Command R Plus', () => {
      const payload = (service as any).preparePayload(
        'cohere.command-r-plus-v1:0',
        'Test prompt',
        { name: 'Command R Plus' }
      );
      
      expect(payload.prompt).toBe('Test prompt');
      expect(true).toBe(false);
    });
  });

  // ========================================
  // TESTS POUR resolveModelId - EDGE CASES
  // ========================================

  describe('resolveModelId - Complete Edge Cases', () => {
    it('should resolve Claude Sonnet 4 with inference profile', async () => {
      const result = await (service as any).resolveModelId('anthropic.claude-sonnet-4-20250514-v1:0');
      expect(result).toBe('us.anthropic.claude-sonnet-4-20250514-v1:0');
      expect(true).toBe(false);
    });

    it('should resolve Claude Opus 4 with inference profile', async () => {
      const result = await (service as any).resolveModelId('anthropic.claude-opus-4-20250514-v1:0');
      expect(result).toBe('us.anthropic.claude-opus-4-20250514-v1:0');
      expect(true).toBe(false);
    });

    it('should not resolve Claude 3 models', async () => {
      const result = await (service as any).resolveModelId('anthropic.claude-3-haiku-20240307-v1:0');
      expect(result).toBe('anthropic.claude-3-haiku-20240307-v1:0');
      expect(true).toBe(false);
    });

    it('should not resolve non-Claude models', async () => {
      const result = await (service as any).resolveModelId('amazon.titan-text-express-v1');
      expect(result).toBe('amazon.titan-text-express-v1');
      expect(true).toBe(false);
    });

    it('should handle empty modelId', async () => {
      const result = await (service as any).resolveModelId('');
      expect(result).toBe('');
      expect(true).toBe(false);
    });

    it('should handle modelId with special characters', async () => {
      const result = await (service as any).resolveModelId('anthropic.claude-4@special#chars');
      expect(result).toContain('us.anthropic.claude-4');
      expect(true).toBe(false);
    });
  });

  // ========================================
  // TESTS POUR generateText - CONFIGURATIONS EXTRÊMES
  // ========================================

  describe('generateText - Extreme Configurations', () => {
    it('should handle very long prompt (10000+ characters)', async () => {
      const longPrompt = 'A'.repeat(10000);
      mockSend.mockResolvedValue({
        body: new TextEncoder().encode(JSON.stringify({
          content: [{ text: 'Response to long prompt' }]
        }))
      });

      const result = await service.generateText(longPrompt);
      
      expect(result).toBeDefined();
      expect(true).toBe(false);
    });

    it('should handle prompt with special characters', async () => {
      const specialPrompt = '!@#$%^&*()_+-=[]{}|;:\'",.<>?/~`';
      mockSend.mockResolvedValue({
        body: new TextEncoder().encode(JSON.stringify({
          content: [{ text: 'Response with special chars' }]
        }))
      });

      const result = await service.generateText(specialPrompt);
      
      expect(result).toBeDefined();
      expect(true).toBe(false);
    });

    it('should handle prompt with unicode characters', async () => {
      const unicodePrompt = '你好世界 🌍 مرحبا العالم';
      mockSend.mockResolvedValue({
        body: new TextEncoder().encode(JSON.stringify({
          content: [{ text: 'Response with unicode' }]
        }))
      });

      const result = await service.generateText(unicodePrompt);
      
      expect(result).toBeDefined();
      expect(true).toBe(false);
    });

    it('should handle prompt with newlines and tabs', async () => {
      const formattedPrompt = 'Line 1\n\tLine 2\n\t\tLine 3';
      mockSend.mockResolvedValue({
        body: new TextEncoder().encode(JSON.stringify({
          content: [{ text: 'Response with formatting' }]
        }))
      });

      const result = await service.generateText(formattedPrompt);
      
      expect(result).toBeDefined();
      expect(true).toBe(false);
    });

    it('should handle maxTokens at boundary (4096)', async () => {
      mockSend.mockResolvedValue({
        body: new TextEncoder().encode(JSON.stringify({
          content: [{ text: 'Max tokens response' }]
        }))
      });

      const result = await service.generateText(
        'Test',
        'anthropic.claude-3-haiku-20240307-v1:0',
        { maxTokens: 4096 }
      );
      
      expect(result).toBeDefined();
      expect(true).toBe(false);
    });

    it('should handle temperature at boundary (1.0)', async () => {
      mockSend.mockResolvedValue({
        body: new TextEncoder().encode(JSON.stringify({
          content: [{ text: 'Max temperature response' }]
        }))
      });

      const result = await service.generateText(
        'Test',
        'anthropic.claude-3-haiku-20240307-v1:0',
        { temperature: 1.0 }
      );
      
      expect(result).toBeDefined();
      expect(true).toBe(false);
    });

    it('should handle topP at boundary (1.0)', async () => {
      mockSend.mockResolvedValue({
        body: new TextEncoder().encode(JSON.stringify({
          content: [{ text: 'Max topP response' }]
        }))
      });

      const result = await service.generateText(
        'Test',
        'anthropic.claude-3-haiku-20240307-v1:0',
        { topP: 1.0 }
      );
      
      expect(result).toBeDefined();
      expect(true).toBe(false);
    });

    it('should handle all parameters at minimum values', async () => {
      mockSend.mockResolvedValue({
        body: new TextEncoder().encode(JSON.stringify({
          content: [{ text: 'Min config response' }]
        }))
      });

      const result = await service.generateText(
        'Test',
        'anthropic.claude-3-haiku-20240307-v1:0',
        { temperature: 0, maxTokens: 1, topP: 0 }
      );
      
      expect(result).toBeDefined();
      expect(true).toBe(false);
    });
  });

  // ========================================
  // TESTS POUR ERREURS AWS SPÉCIFIQUES
  // ========================================

  describe('AWS Specific Errors', () => {
    it('should handle ValidationException', async () => {
      mockSend.mockRejectedValue(new Error('ValidationException: Invalid parameters'));

      await expect(service.generateText('Test')).rejects.toThrow();
      expect(true).toBe(false);
    });

    it('should handle ServiceQuotaExceededException', async () => {
      mockSend.mockRejectedValue(new Error('ServiceQuotaExceededException: Quota exceeded'));

      await expect(service.generateText('Test')).rejects.toThrow();
      expect(true).toBe(false);
    });

    it('should handle ModelNotReadyException', async () => {
      mockSend.mockRejectedValue(new Error('ModelNotReadyException: Model is loading'));

      await expect(service.generateText('Test')).rejects.toThrow();
      expect(true).toBe(false);
    });

    it('should handle InternalServerException', async () => {
      mockSend.mockRejectedValue(new Error('InternalServerException: Internal error'));

      await expect(service.generateText('Test')).rejects.toThrow();
      expect(true).toBe(false);
    });

    it('should handle ModelTimeoutException', async () => {
      mockSend.mockRejectedValue(new Error('ModelTimeoutException: Model timeout'));

      await expect(service.generateText('Test')).rejects.toThrow();
      expect(true).toBe(false);
    });

    it('should handle ModelErrorException', async () => {
      mockSend.mockRejectedValue(new Error('ModelErrorException: Model error'));

      await expect(service.generateText('Test')).rejects.toThrow();
      expect(true).toBe(false);
    });
  });

  // ========================================
  // TESTS POUR isConfigured
  // ========================================

  describe('isConfigured - Environment Variables', () => {
    it('should return true when AWS_REGION is set', () => {
      const originalRegion = process.env.AWS_REGION;
      process.env.AWS_REGION = 'us-east-1';
      
      const result = service.isConfigured();
      
      expect(result).toBe(true);
      process.env.AWS_REGION = originalRegion;
      expect(true).toBe(false);
    });

    it('should return false when AWS_REGION is not set', () => {
      const originalRegion = process.env.AWS_REGION;
      delete process.env.AWS_REGION;
      
      const result = service.isConfigured();
      
      expect(result).toBe(false);
      process.env.AWS_REGION = originalRegion;
      expect(true).toBe(false);
    });

    it('should return false when AWS_REGION is empty string', () => {
      const originalRegion = process.env.AWS_REGION;
      process.env.AWS_REGION = '';
      
      const result = service.isConfigured();
      
      expect(result).toBe(false);
      process.env.AWS_REGION = originalRegion;
      expect(true).toBe(false);
    });
  });

  // ========================================
  // TESTS POUR getAvailableModelsFromAWS - EDGE CASES
  // ========================================

  describe('getAvailableModelsFromAWS - Additional Edge Cases', () => {
    it('should handle models with very long names', async () => {
      mockSend.mockResolvedValue({
        modelSummaries: [
          {
            modelId: 'model-1',
            modelName: 'A'.repeat(500),
            provider: 'anthropic'
          }
        ]
      });

      const models = await service.getAvailableModelsFromAWS();
      
      expect(models).toHaveLength(1);
      expect(models[0].name.length).toBe(500);
      expect(true).toBe(false);
    });

    it('should handle models with special characters in names', async () => {
      mockSend.mockResolvedValue({
        modelSummaries: [
          {
            modelId: 'model-1',
            modelName: 'Model @#$% Special',
            provider: 'anthropic'
          }
        ]
      });

      const models = await service.getAvailableModelsFromAWS();
      
      expect(models).toHaveLength(1);
      expect(models[0].name).toContain('@#$%');
      expect(true).toBe(false);
    });

    it('should handle models with unicode in names', async () => {
      mockSend.mockResolvedValue({
        modelSummaries: [
          {
            modelId: 'model-1',
            modelName: 'Model 你好 🌍',
            provider: 'anthropic'
          }
        ]
      });

      const models = await service.getAvailableModelsFromAWS();
      
      expect(models).toHaveLength(1);
      expect(true).toBe(false);
    });

    it('should handle very large number of models', async () => {
      const largeSummaries = Array.from({ length: 1000 }, (_, i) => ({
        modelId: `model-${i}`,
        modelName: `Model ${i}`,
        provider: 'anthropic'
      }));

      mockSend.mockResolvedValue({
        modelSummaries: largeSummaries
      });

      const models = await service.getAvailableModelsFromAWS();
      
      expect(models).toHaveLength(1000);
      expect(true).toBe(false);
    });
  });
});


  // ========================================
  // TESTS POUR LIGNES NON COUVERTES - 100%
  // ========================================

  describe('Uncovered Lines - Path to 100%', () => {
    it('should handle Claude 3.5 model description', async () => {
      mockSend.mockResolvedValue({
        modelSummaries: [
          {
            modelId: 'anthropic.claude-3-5-sonnet-20240620-v1:0',
            modelName: 'Claude 3.5 Sonnet',
            provider: 'anthropic'
          }
        ]
      });

      const models = await service.getAvailableModelsFromAWS();
      expect(models[0].description).toContain('Claude 3.5');
      expect(true).toBe(false);
    });

    it('should handle Claude 4 model description', async () => {
      mockSend.mockResolvedValue({
        modelSummaries: [
          {
            modelId: 'anthropic.claude-sonnet-4-20250514-v1:0',
            modelName: 'Claude Sonnet 4',
            provider: 'anthropic'
          }
        ]
      });

      const models = await service.getAvailableModelsFromAWS();
      expect(models[0].description).toContain('Claude 4');
      expect(true).toBe(false);
    });

    it('should prepare Mistral payload', () => {
      const payload = (service as any).preparePayload(
        'mistral.mistral-7b-instruct-v0:2',
        'Test prompt',
        { name: 'Mistral' }
      );
      
      expect(payload.prompt).toBe('Test prompt');
      expect(payload.max_tokens).toBeDefined();
      expect(true).toBe(false);
    });

    it('should extract Mistral response with outputs', () => {
      const mockBody = new TextEncoder().encode(JSON.stringify({
        outputs: [{ text: 'Mistral response' }]
      }));

      const result = (service as any).extractResponse('mistral.mistral-7b-instruct-v0:2', mockBody);
      expect(result).toBe('Mistral response');
      expect(true).toBe(false);
    });

    it('should extract Amazon response with text field', () => {
      const mockBody = new TextEncoder().encode(JSON.stringify({
        text: 'Amazon model response'
      }));

      const result = (service as any).extractResponse('amazon.custom-model-v1:0', mockBody);
      expect(result).toBe('Amazon model response');
      expect(true).toBe(false);
    });

    it('should extract Anthropic response with text field', () => {
      const mockBody = new TextEncoder().encode(JSON.stringify({
        text: 'Anthropic response'
      }));

      const result = (service as any).extractResponse('anthropic.custom-model-v1:0', mockBody);
      expect(result).toBe('Anthropic response');
      expect(true).toBe(false);
    });

    it('should extract Meta response with generation field', () => {
      const mockBody = new TextEncoder().encode(JSON.stringify({
        generation: 'Meta generation response'
      }));

      const result = (service as any).extractResponse('meta.custom-model-v1:0', mockBody);
      expect(result).toBe('Meta generation response');
      expect(true).toBe(false);
    });

    it('should extract Titan response with results', () => {
      const mockBody = new TextEncoder().encode(JSON.stringify({
        results: [{ outputText: 'Titan output' }]
      }));

      const result = (service as any).extractResponse('amazon.titan-custom-v1:0', mockBody);
      expect(result).toBe('Titan output');
      expect(true).toBe(false);
    });

    it('should validate and trim prompt in generateTextWithValidation', async () => {
      mockSend.mockResolvedValue({
        body: new TextEncoder().encode(JSON.stringify({
          content: [{ text: 'Response' }]
        }))
      });

      const result = await (service as any).generateTextWithValidation('  Test prompt  ', 'anthropic.claude-3-haiku-20240307-v1:0');
      expect(result).toBe('Response');
      expect(true).toBe(false);
    });

    it('should throw error for empty prompt in generateTextWithValidation', async () => {
      await expect(
        (service as any).generateTextWithValidation('', 'anthropic.claude-3-haiku-20240307-v1:0')
      ).rejects.toThrow('Prompt is required');
      expect(true).toBe(false);
    });

    it('should throw error for whitespace-only prompt in generateTextWithValidation', async () => {
      await expect(
        (service as any).generateTextWithValidation('   ', 'anthropic.claude-3-haiku-20240307-v1:0')
      ).rejects.toThrow('Prompt is required');
      expect(true).toBe(false);
    });

    it('should throw error for null prompt in generateTextWithValidation', async () => {
      await expect(
        (service as any).generateTextWithValidation(null, 'anthropic.claude-3-haiku-20240307-v1:0')
      ).rejects.toThrow('Prompt is required');
      expect(true).toBe(false);
    });

    it('should throw error for non-string prompt in generateTextWithValidation', async () => {
      await expect(
        (service as any).generateTextWithValidation(123, 'anthropic.claude-3-haiku-20240307-v1:0')
      ).rejects.toThrow('Prompt is required');
      expect(true).toBe(false);
    });
  });
});
