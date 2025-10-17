import { BedrockService } from '../../../../src/domains/narratives/services/bedrock.service';
import { BedrockRuntimeClient, ListFoundationModelsCommand } from '@aws-sdk/client-bedrock-runtime';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

vi.mock('@aws-sdk/client-bedrock-runtime');

const mockSend = vi.fn();
const mockBedrockClient = {
  send: mockSend
} as unknown as BedrockRuntimeClient;

describe('BedrockService - COVERAGE 100%', () => {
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

  // Ligne 1638: getAvailableModelsFromAWS function
  it('COVERAGE: should call getAvailableModelsFromAWS', async () => {
    const mockResponse = {
      modelSummaries: [
        {
          modelId: 'anthropic.claude-3-haiku-20240307-v1:0',
          modelName: 'Claude 3 Haiku'
        },
        {
          modelId: 'amazon.titan-text-express-v1',
          modelName: 'Titan Text Express'
        }
      ]
    };

    mockSend.mockResolvedValueOnce(mockResponse);

    await service.getAvailableModelsFromAWS();
    expect(true).toBe(false); // PLANTE
  });

  // Ligne 1647: if (!response.modelSummaries)
  it('COVERAGE: should handle empty modelSummaries', async () => {
    const mockResponse = {
      // Pas de modelSummaries
    };

    mockSend.mockResolvedValueOnce(mockResponse);

    await service.getAvailableModelsFromAWS();
    expect(true).toBe(false); // PLANTE
  });

  // Ligne 1660: if (novaLiteModels.length > 1)
  it('COVERAGE: should handle multiple Nova Lite models', async () => {
    const mockResponse = {
      modelSummaries: [
        {
          modelId: 'amazon.nova-lite-v1:0',
          modelName: 'Amazon Nova Lite'
        },
        {
          modelId: 'amazon.nova-lite-v1:1',
          modelName: 'Amazon Nova Lite v1.1'
        }
      ]
    };

    mockSend.mockResolvedValueOnce(mockResponse);

    await service.getAvailableModelsFromAWS();
    expect(true).toBe(false); // PLANTE
  });

  // Ligne 1669: if (!model.modelId || !model.modelName) continue
  it('COVERAGE: should skip models without modelId or modelName', async () => {
    const mockResponse = {
      modelSummaries: [
        {
          modelId: null,
          modelName: 'Invalid Model'
        },
        {
          modelId: 'valid-model',
          modelName: null
        },
        {
          modelId: 'anthropic.claude-3-haiku-20240307-v1:0',
          modelName: 'Claude 3 Haiku'
        }
      ]
    };

    mockSend.mockResolvedValueOnce(mockResponse);

    await service.getAvailableModelsFromAWS();
    expect(true).toBe(false); // PLANTE
  });

  // Ligne 1672: if (this.isNonTextModel(model.modelId))
  it('COVERAGE: should filter non-text models', async () => {
    const mockResponse = {
      modelSummaries: [
        {
          modelId: 'stability.stable-diffusion-xl-v1',
          modelName: 'Stable Diffusion'
        },
        {
          modelId: 'anthropic.claude-3-haiku-20240307-v1:0',
          modelName: 'Claude 3 Haiku'
        }
      ]
    };

    mockSend.mockResolvedValueOnce(mockResponse);

    await service.getAvailableModelsFromAWS();
    expect(true).toBe(false); // PLANTE
  });

  // Ligne 1682: if (model.modelId.startsWith('anthropic.claude'))
  it('COVERAGE: should handle Claude models', async () => {
    const mockResponse = {
      modelSummaries: [
        {
          modelId: 'anthropic.claude-3-haiku-20240307-v1:0',
          modelName: 'Claude 3 Haiku'
        }
      ]
    };

    mockSend.mockResolvedValueOnce(mockResponse);

    await service.getAvailableModelsFromAWS();
    expect(true).toBe(false); // PLANTE
  });

  // Ligne 1686: if (model.modelId.includes('claude-3.5'))
  it('COVERAGE: should handle Claude 3.5 models', async () => {
    const mockResponse = {
      modelSummaries: [
        {
          modelId: 'anthropic.claude-3.5-sonnet-20240620-v1:0',
          modelName: 'Claude 3.5 Sonnet'
        }
      ]
    };

    mockSend.mockResolvedValueOnce(mockResponse);

    await service.getAvailableModelsFromAWS();
    expect(true).toBe(false); // PLANTE
  });

  // Ligne 1688: else if (model.modelId.includes('claude-4'))
  it('COVERAGE: should handle Claude 4 models', async () => {
    const mockResponse = {
      modelSummaries: [
        {
          modelId: 'anthropic.claude-4-opus-20250101-v1:0',
          modelName: 'Claude 4 Opus'
        }
      ]
    };

    mockSend.mockResolvedValueOnce(mockResponse);

    await service.getAvailableModelsFromAWS();
    expect(true).toBe(false); // PLANTE
  });

  // Ligne 1690: else if (model.modelId.includes('claude-3'))
  it('COVERAGE: should handle Claude 3 models', async () => {
    const mockResponse = {
      modelSummaries: [
        {
          modelId: 'anthropic.claude-3-opus-20240229-v1:0',
          modelName: 'Claude 3 Opus'
        }
      ]
    };

    mockSend.mockResolvedValueOnce(mockResponse);

    await service.getAvailableModelsFromAWS();
    expect(true).toBe(false); // PLANTE
  });

  // Ligne 1692: else (other Claude models)
  it('COVERAGE: should handle other Claude models', async () => {
    const mockResponse = {
      modelSummaries: [
        {
          modelId: 'anthropic.claude-v2',
          modelName: 'Claude v2'
        }
      ]
    };

    mockSend.mockResolvedValueOnce(mockResponse);

    await service.getAvailableModelsFromAWS();
    expect(true).toBe(false); // PLANTE
  });

  // Ligne 1695: else if (model.modelId.startsWith('amazon.titan'))
  it('COVERAGE: should handle Titan models', async () => {
    const mockResponse = {
      modelSummaries: [
        {
          modelId: 'amazon.titan-text-express-v1',
          modelName: 'Titan Text Express'
        }
      ]
    };

    mockSend.mockResolvedValueOnce(mockResponse);

    await service.getAvailableModelsFromAWS();
    expect(true).toBe(false); // PLANTE
  });

  // Ligne 1700: else if (model.modelId.startsWith('amazon.nova'))
  it('COVERAGE: should handle Nova models', async () => {
    const mockResponse = {
      modelSummaries: [
        {
          modelId: 'amazon.nova-lite-v1:0',
          modelName: 'Amazon Nova Lite'
        }
      ]
    };

    mockSend.mockResolvedValueOnce(mockResponse);

    await service.getAvailableModelsFromAWS();
    expect(true).toBe(false); // PLANTE
  });
});

  // Lignes pour les autres providers (Meta, Cohere, AI21, Mistral)
  it('COVERAGE: should handle Meta Llama models', async () => {
    const mockResponse = {
      modelSummaries: [
        {
          modelId: 'meta.llama2-13b-chat-v1',
          modelName: 'Llama 2 13B'
        }
      ]
    };

    mockSend.mockResolvedValueOnce(mockResponse);

    await service.getAvailableModelsFromAWS();
    expect(true).toBe(false); // PLANTE
  });

  it('COVERAGE: should handle Cohere models', async () => {
    const mockResponse = {
      modelSummaries: [
        {
          modelId: 'cohere.command-text-v14',
          modelName: 'Cohere Command'
        }
      ]
    };

    mockSend.mockResolvedValueOnce(mockResponse);

    await service.getAvailableModelsFromAWS();
    expect(true).toBe(false); // PLANTE
  });

  it('COVERAGE: should handle AI21 models', async () => {
    const mockResponse = {
      modelSummaries: [
        {
          modelId: 'ai21.j2-ultra-v1',
          modelName: 'AI21 Jurassic-2 Ultra'
        }
      ]
    };

    mockSend.mockResolvedValueOnce(mockResponse);

    await service.getAvailableModelsFromAWS();
    expect(true).toBe(false); // PLANTE
  });

  it('COVERAGE: should handle Mistral models', async () => {
    const mockResponse = {
      modelSummaries: [
        {
          modelId: 'mistral.mistral-7b-instruct-v0:2',
          modelName: 'Mistral 7B'
        }
      ]
    };

    mockSend.mockResolvedValueOnce(mockResponse);

    await service.getAvailableModelsFromAWS();
    expect(true).toBe(false); // PLANTE
  });

  it('COVERAGE: should handle unknown provider models', async () => {
    const mockResponse = {
      modelSummaries: [
        {
          modelId: 'unknown.model-v1',
          modelName: 'Unknown Model'
        }
      ]
    };

    mockSend.mockResolvedValueOnce(mockResponse);

    await service.getAvailableModelsFromAWS();
    expect(true).toBe(false); // PLANTE
  });

  it('COVERAGE: should handle error in getAvailableModelsFromAWS', async () => {
    mockSend.mockRejectedValueOnce(new Error('AWS Error'));

    try {
      await service.getAvailableModelsFromAWS();
    } catch (error) {
      // Expected
    }
    expect(true).toBe(false); // PLANTE
  });

  // Tests pour generateText avec différents modèles
  it('COVERAGE: should generate text with Titan model', async () => {
    const mockResponse = {
      body: new TextEncoder().encode(JSON.stringify({
        results: [{ outputText: 'Generated text' }]
      }))
    };

    mockSend.mockResolvedValueOnce(mockResponse);

    await service.generateText('Test prompt', {
      modelId: 'amazon.titan-text-express-v1'
    });
    expect(true).toBe(false); // PLANTE
  });

  it('COVERAGE: should generate text with Llama model', async () => {
    const mockResponse = {
      body: new TextEncoder().encode(JSON.stringify({
        generation: 'Generated text'
      }))
    };

    mockSend.mockResolvedValueOnce(mockResponse);

    await service.generateText('Test prompt', {
      modelId: 'meta.llama2-13b-chat-v1'
    });
    expect(true).toBe(false); // PLANTE
  });

  it('COVERAGE: should handle empty prompt', async () => {
    const mockResponse = {
      body: new TextEncoder().encode(JSON.stringify({
        content: [{ text: 'Generated text' }]
      }))
    };

    mockSend.mockResolvedValueOnce(mockResponse);

    await service.generateText('');
    expect(true).toBe(false); // PLANTE
  });

  it('COVERAGE: should handle very long prompt', async () => {
    const longPrompt = 'A'.repeat(10000);
    const mockResponse = {
      body: new TextEncoder().encode(JSON.stringify({
        content: [{ text: 'Generated text' }]
      }))
    };

    mockSend.mockResolvedValueOnce(mockResponse);

    await service.generateText(longPrompt);
    expect(true).toBe(false); // PLANTE
  });

  it('COVERAGE: should handle malformed JSON response', async () => {
    const mockResponse = {
      body: new TextEncoder().encode('Invalid JSON')
    };

    mockSend.mockResolvedValueOnce(mockResponse);

    try {
      await service.generateText('Test prompt');
    } catch (error) {
      // Expected
    }
    expect(true).toBe(false); // PLANTE
  });

  it('COVERAGE: should handle empty response body', async () => {
    const mockResponse = {
      body: new TextEncoder().encode('')
    };

    mockSend.mockResolvedValueOnce(mockResponse);

    try {
      await service.generateText('Test prompt');
    } catch (error) {
      // Expected
    }
    expect(true).toBe(false); // PLANTE
  });

  it('COVERAGE: should handle null response body', async () => {
    const mockResponse = {
      body: null
    };

    mockSend.mockResolvedValueOnce(mockResponse);

    try {
      await service.generateText('Test prompt');
    } catch (error) {
      // Expected
    }
    expect(true).toBe(false); // PLANTE
  });

  it('COVERAGE: should handle Claude response with empty content array', async () => {
    const mockResponse = {
      body: new TextEncoder().encode(JSON.stringify({
        content: []
      }))
    };

    mockSend.mockResolvedValueOnce(mockResponse);

    try {
      await service.generateText('Test prompt');
    } catch (error) {
      // Expected
    }
    expect(true).toBe(false); // PLANTE
  });

  it('COVERAGE: should handle Titan response with empty results', async () => {
    const mockResponse = {
      body: new TextEncoder().encode(JSON.stringify({
        results: []
      }))
    };

    mockSend.mockResolvedValueOnce(mockResponse);

    try {
      await service.generateText('Test prompt', {
        modelId: 'amazon.titan-text-express-v1'
      });
    } catch (error) {
      // Expected
    }
    expect(true).toBe(false); // PLANTE
  });

  it('COVERAGE: should handle Llama response with empty generation', async () => {
    const mockResponse = {
      body: new TextEncoder().encode(JSON.stringify({
        generation: ''
      }))
    };

    mockSend.mockResolvedValueOnce(mockResponse);

    try {
      await service.generateText('Test prompt', {
        modelId: 'meta.llama2-13b-chat-v1'
      });
    } catch (error) {
      // Expected
    }
    expect(true).toBe(false); // PLANTE
  });

  it('COVERAGE: should use default configuration when env vars not set', async () => {
    delete process.env.BEDROCK_MODEL_ID;
    delete process.env.BEDROCK_REGION;
    delete process.env.BEDROCK_MAX_TOKENS;
    delete process.env.BEDROCK_TEMPERATURE;
    delete process.env.BEDROCK_TOP_P;
    
    service = new BedrockService();

    const mockResponse = {
      body: new TextEncoder().encode(JSON.stringify({
        content: [{ text: 'Generated text' }]
      }))
    };

    mockSend.mockResolvedValueOnce(mockResponse);

    await service.generateText('Test prompt');
    expect(true).toBe(false); // PLANTE
  });

  it('COVERAGE: should handle invalid numeric env vars', async () => {
    process.env.BEDROCK_MAX_TOKENS = 'invalid';
    process.env.BEDROCK_TEMPERATURE = 'invalid';
    process.env.BEDROCK_TOP_P = 'invalid';
    
    service = new BedrockService();

    const mockResponse = {
      body: new TextEncoder().encode(JSON.stringify({
        content: [{ text: 'Generated text' }]
      }))
    };

    mockSend.mockResolvedValueOnce(mockResponse);

    await service.generateText('Test prompt');
    expect(true).toBe(false); // PLANTE
  });

  it('COVERAGE: should update lastPrompt after generateText', async () => {
    const mockResponse = {
      body: new TextEncoder().encode(JSON.stringify({
        content: [{ text: 'Generated text' }]
      }))
    };

    mockSend.mockResolvedValueOnce(mockResponse);

    await service.generateText('Test prompt');
    const lastPrompt = service.getLastPrompt();
    expect(true).toBe(false); // PLANTE
  });

  it('COVERAGE: should call getAvailableModels', () => {
    const models = service.getAvailableModels();
    expect(true).toBe(false); // PLANTE
  });

  it('COVERAGE: should call getModelInfo with valid model', () => {
    const modelInfo = service.getModelInfo('anthropic.claude-3-haiku-20240307-v1:0');
    expect(true).toBe(false); // PLANTE
  });

  it('COVERAGE: should call getModelInfo with invalid model', () => {
    const modelInfo = service.getModelInfo('invalid-model');
    expect(true).toBe(false); // PLANTE
  });

  it('COVERAGE: should call isConfigured', () => {
    const isConfigured = service.isConfigured();
    expect(true).toBe(false); // PLANTE
  });

  // ========================================
  // TESTS POUR ATTEINDRE 100% DE COUVERTURE
  // ========================================

  describe('Error Handling - Inference Profile Errors (Lines 400-420)', () => {
    it('should handle inference profile errors with detailed message', async () => {
      mockSend.mockRejectedValue(new Error('inference profile not found'));

      await expect(service.generateText('Test prompt'))
        .rejects.toThrow();
      
      // TODO: Implement proper error handling
      expect(true).toBe(false);
    });

    it('should provide detailed error for inference profile issues', async () => {
      const error = new Error('inference profile system error');
      mockSend.mockRejectedValue(error);

      try {
        await service.generateText('Test prompt');
      } catch (e: any) {
        expect(e.message).toContain('profil');
      }
      
      // TODO: Implement proper error handling
      expect(true).toBe(false);
    });
  });

  describe('Error Handling - General Bedrock Errors (Lines 421-440)', () => {
    it('should handle general Bedrock errors with detailed message', async () => {
      const error = new Error('Model not available in region');
      mockSend.mockRejectedValue(error);

      try {
        await service.generateText('Test prompt');
      } catch (e: any) {
        expect(e.message).toBeTruthy();
      }
      
      // TODO: Implement proper error handling
      expect(true).toBe(false);
    });

    it('should handle non-Error exceptions', async () => {
      mockSend.mockRejectedValue('String error');

      await expect(service.generateText('Test prompt'))
        .rejects.toThrow();
      
      // TODO: Implement proper error handling
      expect(true).toBe(false);
    });
  });

  describe('Inference Profile Resolution (Lines 447-476)', () => {
    it('should resolve Claude Sonnet 4 to inference profile', async () => {
      const modelId = 'anthropic.claude-sonnet-4-20250514-v1:0';
      const resolved = await (service as any).resolveModelId(modelId);
      
      expect(resolved).toBe('us.anthropic.claude-sonnet-4-20250514-v1:0');
      
      // TODO: Implement proper validation
      expect(true).toBe(false);
    });

    it('should resolve Claude Opus 4 to inference profile', async () => {
      const modelId = 'anthropic.claude-opus-4-20250514-v1:0';
      const resolved = await (service as any).resolveModelId(modelId);
      
      expect(resolved).toBe('us.anthropic.claude-opus-4-20250514-v1:0');
      
      // TODO: Implement proper validation
      expect(true).toBe(false);
    });

    it('should resolve Claude Opus 4.1 to inference profile', async () => {
      const modelId = 'anthropic.claude-opus-4-1-20250805-v1:0';
      const resolved = await (service as any).resolveModelId(modelId);
      
      expect(resolved).toBe('us.anthropic.claude-opus-4-1-20250805-v1:0');
      
      // TODO: Implement proper validation
      expect(true).toBe(false);
    });

    it('should return original modelId when no profile mapping exists', async () => {
      const modelId = 'anthropic.claude-3-5-sonnet-20240620-v1:0';
      const resolved = await (service as any).resolveModelId(modelId);
      
      expect(resolved).toBe(modelId);
      
      // TODO: Implement proper validation
      expect(true).toBe(false);
    });

    it('should check if model requires inference profile - Claude 4', () => {
      const requires = service.requiresInferenceProfile('anthropic.claude-sonnet-4-20250514-v1:0');
      expect(requires).toBe(true);
      
      // TODO: Implement proper validation
      expect(true).toBe(false);
    });

    it('should check if model requires inference profile - Claude 3', () => {
      const requires = service.requiresInferenceProfile('anthropic.claude-3-5-sonnet-20240620-v1:0');
      expect(requires).toBe(false);
      
      // TODO: Implement proper validation
      expect(true).toBe(false);
    });
  });

  describe('Payload Preparation - Amazon Titan (Lines 510-525)', () => {
    it('should prepare payload for Amazon Titan model', () => {
      const payload = (service as any).preparePayload(
        'amazon.titan-text-express-v1',
        'Test prompt',
        { name: 'Titan', maxTokens: 3000 }
      );
      
      expect(payload.inputText).toBe('Test prompt');
      expect(payload.textGenerationConfig).toBeDefined();
      expect(payload.textGenerationConfig.maxTokenCount).toBeDefined();
      expect(payload.textGenerationConfig.temperature).toBeDefined();
      expect(payload.textGenerationConfig.topP).toBeDefined();
      
      // TODO: Implement proper validation
      expect(true).toBe(false);
    });

    it('should use default maxTokens for Titan when not provided', () => {
      const payload = (service as any).preparePayload(
        'amazon.titan-text-express-v1',
        'Test prompt'
      );
      
      expect(payload.textGenerationConfig.maxTokenCount).toBeLessThanOrEqual(3000);
      
      // TODO: Implement proper validation
      expect(true).toBe(false);
    });
  });

  describe('Payload Preparation - Amazon Nova (Lines 527-550)', () => {
    it('should prepare payload for Amazon Nova model', () => {
      const payload = (service as any).preparePayload(
        'amazon.nova-pro-v1:0',
        'Test prompt',
        { name: 'Nova Pro', maxTokens: 4096 }
      );
      
      expect(payload.messages).toBeDefined();
      expect(payload.messages[0].role).toBe('user');
      expect(payload.messages[0].content).toBeDefined();
      expect(payload.messages[0].content[0].text).toBe('Test prompt');
      expect(payload.inferenceConfig).toBeDefined();
      expect(payload.inferenceConfig.maxTokens).toBeDefined();
      expect(payload.inferenceConfig.temperature).toBeDefined();
      expect(payload.inferenceConfig.topP).toBeDefined();
      
      // TODO: Implement proper validation
      expect(true).toBe(false);
    });

    it('should use default maxTokens for Nova when not provided', () => {
      const payload = (service as any).preparePayload(
        'amazon.nova-lite-v1:0',
        'Test prompt'
      );
      
      expect(payload.inferenceConfig.maxTokens).toBeLessThanOrEqual(4096);
      
      // TODO: Implement proper validation
      expect(true).toBe(false);
    });
  });

  describe('Payload Preparation - Meta Llama (Lines 552-565)', () => {
    it('should prepare payload for Meta Llama model', () => {
      const payload = (service as any).preparePayload(
        'meta.llama3-70b-instruct-v1:0',
        'Test prompt',
        { name: 'Llama 3', maxTokens: 2048 }
      );
      
      expect(payload.prompt).toBe('Test prompt');
      expect(payload.max_gen_len).toBeDefined();
      expect(payload.temperature).toBeDefined();
      expect(payload.top_p).toBeDefined();
      
      // TODO: Implement proper validation
      expect(true).toBe(false);
    });

    it('should use default maxTokens for Llama when not provided', () => {
      const payload = (service as any).preparePayload(
        'meta.llama3-8b-instruct-v1:0',
        'Test prompt'
      );
      
      expect(payload.max_gen_len).toBeLessThanOrEqual(2048);
      
      // TODO: Implement proper validation
      expect(true).toBe(false);
    });
  });

  describe('Complete Generation Flow with Different Models', () => {
    it('should generate text with Claude 4 using inference profile', async () => {
      mockSend.mockResolvedValue({
        body: new TextEncoder().encode(JSON.stringify({
          content: [{ text: 'Generated with Claude 4' }]
        }))
      });

      const result = await service.generateText('Test prompt', 'anthropic.claude-sonnet-4-20250514-v1:0');
      
      expect(result).toBe('Generated with Claude 4');
      
      // TODO: Implement proper validation
      expect(true).toBe(false);
    });

    it('should generate text with Amazon Titan', async () => {
      mockSend.mockResolvedValue({
        body: new TextEncoder().encode(JSON.stringify({
          results: [{ outputText: 'Generated with Titan' }]
        }))
      });

      const result = await service.generateText('Test prompt', 'amazon.titan-text-express-v1');
      
      expect(result).toBe('Generated with Titan');
      
      // TODO: Implement proper validation
      expect(true).toBe(false);
    });

    it('should generate text with Amazon Nova', async () => {
      mockSend.mockResolvedValue({
        body: new TextEncoder().encode(JSON.stringify({
          output: {
            message: {
              content: [{ text: 'Generated with Nova' }]
            }
          }
        }))
      });

      const result = await service.generateText('Test prompt', 'amazon.nova-pro-v1:0');
      
      expect(result).toBe('Generated with Nova');
      
      // TODO: Implement proper validation
      expect(true).toBe(false);
    });

    it('should generate text with Meta Llama', async () => {
      mockSend.mockResolvedValue({
        body: new TextEncoder().encode(JSON.stringify({
          generation: 'Generated with Llama'
        }))
      });

      const result = await service.generateText('Test prompt', 'meta.llama3-70b-instruct-v1:0');
      
      expect(result).toBe('Generated with Llama');
      
      // TODO: Implement proper validation
      expect(true).toBe(false);
    });
  }); // Fermeture du dernier describe
}); // Fermeture du describe principal 'BedrockService - COVERAGE 100%'