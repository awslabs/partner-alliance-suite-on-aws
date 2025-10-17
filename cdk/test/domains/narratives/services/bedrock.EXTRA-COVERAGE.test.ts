import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { BedrockService } from '../../../../src/domains/narratives/services/bedrock.service';
import { BedrockRuntimeClient } from '@aws-sdk/client-bedrock-runtime';

vi.mock('@aws-sdk/client-bedrock-runtime');

const mockSend = vi.fn();
const mockBedrockClient = {
  send: mockSend
} as unknown as BedrockRuntimeClient;

describe('BedrockService - EXTRA COVERAGE for 100%', () => {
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

  describe('Error Handling - Inference Profile Errors', () => {
    it('should handle inference profile errors with detailed message', async () => {
      mockSend.mockRejectedValue(new Error('inference profile not found'));

      await expect(service.generateText('Test prompt'))
        .rejects.toThrow(/profil d'inférence/i);
    });

    it('should provide detailed error for inference profile issues', async () => {
      const error = new Error('inference profile system error');
      mockSend.mockRejectedValue(error);

      try {
        await service.generateText('Test prompt');
        fail('Should have thrown an error');
      } catch (e: any) {
        expect(e.message).toContain('profil');
        expect(e.message).toContain('inférence');
      }
    });
  });

  describe('Error Handling - General Bedrock Errors', () => {
    it('should handle general Bedrock errors with detailed message', async () => {
      const error = new Error('Model not available in region');
      mockSend.mockRejectedValue(error);

      try {
        await service.generateText('Test prompt');
        fail('Should have thrown an error');
      } catch (e: any) {
        expect(e.message).toBeTruthy();
        expect(e.message).toContain('Bedrock');
      }
    });

    it('should handle non-Error exceptions', async () => {
      mockSend.mockRejectedValue('String error');

      await expect(service.generateText('Test prompt'))
        .rejects.toThrow();
    });
  });

  describe('Inference Profile Resolution', () => {
    it('should resolve Claude Sonnet 4 to inference profile', async () => {
      const modelId = 'anthropic.claude-sonnet-4-20250514-v1:0';
      const resolved = await (service as any).resolveModelId(modelId);
      
      expect(resolved).toBe('us.anthropic.claude-sonnet-4-20250514-v1:0');
    });

    it('should resolve Claude Opus 4 to inference profile', async () => {
      const modelId = 'anthropic.claude-opus-4-20250514-v1:0';
      const resolved = await (service as any).resolveModelId(modelId);
      
      expect(resolved).toBe('us.anthropic.claude-opus-4-20250514-v1:0');
    });

    it('should resolve Claude Opus 4.1 to inference profile', async () => {
      const modelId = 'anthropic.claude-opus-4-1-20250805-v1:0';
      const resolved = await (service as any).resolveModelId(modelId);
      
      expect(resolved).toBe('us.anthropic.claude-opus-4-1-20250805-v1:0');
    });

    it('should return original modelId when no profile mapping exists', async () => {
      const modelId = 'anthropic.claude-3-5-sonnet-20240620-v1:0';
      const resolved = await (service as any).resolveModelId(modelId);
      
      expect(resolved).toBe(modelId);
    });

    it('should check if model requires inference profile - Claude 4', () => {
      const requires = service.requiresInferenceProfile('anthropic.claude-sonnet-4-20250514-v1:0');
      expect(requires).toBe(true);
    });

    it('should check if model requires inference profile - Claude 3', () => {
      const requires = service.requiresInferenceProfile('anthropic.claude-3-5-sonnet-20240620-v1:0');
      expect(requires).toBe(false);
    });
  });

  describe('Payload Preparation - Amazon Titan', () => {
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
    });

    it('should use default maxTokens for Titan when not provided', () => {
      const payload = (service as any).preparePayload(
        'amazon.titan-text-express-v1',
        'Test prompt'
      );
      
      expect(payload.textGenerationConfig.maxTokenCount).toBeLessThanOrEqual(3000);
      expect(payload.textGenerationConfig.maxTokenCount).toBeGreaterThan(0);
    });
  });

  describe('Payload Preparation - Amazon Nova', () => {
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
    });

    it('should use default maxTokens for Nova when not provided', () => {
      const payload = (service as any).preparePayload(
        'amazon.nova-lite-v1:0',
        'Test prompt'
      );
      
      expect(payload.inferenceConfig.maxTokens).toBeLessThanOrEqual(4096);
      expect(payload.inferenceConfig.maxTokens).toBeGreaterThan(0);
    });
  });

  describe('Payload Preparation - Meta Llama', () => {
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
    });

    it('should use default maxTokens for Llama when not provided', () => {
      const payload = (service as any).preparePayload(
        'meta.llama3-8b-instruct-v1:0',
        'Test prompt'
      );
      
      expect(payload.max_gen_len).toBeLessThanOrEqual(2048);
      expect(payload.max_gen_len).toBeGreaterThan(0);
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
      expect(mockSend).toHaveBeenCalledTimes(1);
    });

    it('should generate text with Amazon Titan', async () => {
      mockSend.mockResolvedValue({
        body: new TextEncoder().encode(JSON.stringify({
          results: [{ outputText: 'Generated with Titan' }]
        }))
      });

      const result = await service.generateText('Test prompt', 'amazon.titan-text-express-v1');
      
      expect(result).toBe('Generated with Titan');
      expect(mockSend).toHaveBeenCalledTimes(1);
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
      expect(mockSend).toHaveBeenCalledTimes(1);
    });

    it('should generate text with Meta Llama', async () => {
      mockSend.mockResolvedValue({
        body: new TextEncoder().encode(JSON.stringify({
          generation: 'Generated with Llama'
        }))
      });

      const result = await service.generateText('Test prompt', 'meta.llama3-70b-instruct-v1:0');
      
      expect(result).toBe('Generated with Llama');
      expect(mockSend).toHaveBeenCalledTimes(1);
    });
  });
});
