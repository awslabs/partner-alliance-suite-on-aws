import { describe, it, expect, beforeEach, vi } from 'vitest';
import { BedrockService } from '../../../../src/domains/narratives/services/bedrock.service';
import { BedrockRuntimeClient } from '@aws-sdk/client-bedrock-runtime';
import { BedrockClient } from '@aws-sdk/client-bedrock';

vi.mock('@aws-sdk/client-bedrock-runtime');
vi.mock('@aws-sdk/client-bedrock');

describe('BedrockService - FINAL 100%', () => {
  let service: BedrockService;
  let mockSend: any;

  beforeEach(() => {
    vi.clearAllMocks();
    mockSend = vi.fn();
    (BedrockRuntimeClient as any).mockImplementation(() => ({ send: mockSend }));
    (BedrockClient as any).mockImplementation(() => ({ send: mockSend }));
    service = new BedrockService();
  });

  describe('Mistral Models', () => {
    it('should extract Mistral response with outputs', () => {
      const mockBody = new TextEncoder().encode(JSON.stringify({
        outputs: [{ text: 'Mistral response' }]
      }));
      const result = (service as any).extractResponse('mistral.mistral-7b-instruct-v0:2', mockBody);
      expect(result).toBe('Mistral response');
      expect(typeof result).toBe('string');
      expect(result.length).toBeGreaterThan(0);
    });

    it('should prepare Mistral payload', () => {
      const payload = (service as any).preparePayload('mistral.mistral-7b-instruct-v0:2', 'Test');
      expect(payload.prompt).toBe('Test');
      expect(payload.max_tokens).toBeDefined();
      expect(payload.temperature).toBeDefined();
      expect(payload.top_p).toBeDefined();
      expect(typeof payload.max_tokens).toBe('number');
      expect(typeof payload.temperature).toBe('number');
      expect(typeof payload.top_p).toBe('number');
    });
  });

  describe('Cohere Models', () => {
    it('should extract Cohere response with text', () => {
      const mockBody = new TextEncoder().encode(JSON.stringify({ text: 'Cohere response' }));
      const result = (service as any).extractResponse('cohere.command-text-v14', mockBody);
      expect(result).toBe('Cohere response');
      expect(typeof result).toBe('string');
      expect(result.length).toBeGreaterThan(0);
    });
  });

  describe('Fallback Extraction', () => {
    it('should extract with content fallback', () => {
      const mockBody = new TextEncoder().encode(JSON.stringify({
        content: [{ text: 'Fallback content' }]
      }));
      const result = (service as any).extractResponse('unknown.model-v1:0', mockBody);
      expect(result).toBe('Fallback content');
      expect(typeof result).toBe('string');
      expect(result.length).toBeGreaterThan(0);
    });

    it('should extract with text fallback', () => {
      const mockBody = new TextEncoder().encode(JSON.stringify({ text: 'Fallback text' }));
      const result = (service as any).extractResponse('unknown.model-v1:0', mockBody);
      expect(result).toBe('Fallback text');
      expect(typeof result).toBe('string');
      expect(result.length).toBeGreaterThan(0);
    });

    it('should extract with generation fallback', () => {
      const mockBody = new TextEncoder().encode(JSON.stringify({ generation: 'Fallback generation' }));
      const result = (service as any).extractResponse('unknown.model-v1:0', mockBody);
      expect(result).toBe('Fallback generation');
      expect(typeof result).toBe('string');
      expect(result.length).toBeGreaterThan(0);
    });

    it('should extract with results fallback', () => {
      const mockBody = new TextEncoder().encode(JSON.stringify({
        results: [{ outputText: 'Fallback results' }]
      }));
      const result = (service as any).extractResponse('unknown.model-v1:0', mockBody);
      expect(result).toBe('Fallback results');
      expect(typeof result).toBe('string');
      expect(result.length).toBeGreaterThan(0);
    });
  });

  describe('generateNarrative', () => {
    it('should validate and trim prompt', async () => {
      mockSend.mockResolvedValue({
        body: new TextEncoder().encode(JSON.stringify({ content: [{ text: 'Response' }] }))
      });
      const result = await service.generateNarrative('  Test  ');
      expect(result).toBe('Response');
      expect(typeof result).toBe('string');
      expect(result.length).toBeGreaterThan(0);
      expect(mockSend).toHaveBeenCalledTimes(1);
    });

    it('should throw for empty prompt', async () => {
      await expect(service.generateNarrative('')).rejects.toThrow('Prompt is required');
      expect(mockSend).not.toHaveBeenCalled();
    });

    it('should throw for whitespace prompt', async () => {
      await expect(service.generateNarrative('   ')).rejects.toThrow('Prompt is required');
      expect(mockSend).not.toHaveBeenCalled();
    });

    it('should throw for null prompt', async () => {
      await expect(service.generateNarrative(null as any)).rejects.toThrow('Prompt is required');
      expect(mockSend).not.toHaveBeenCalled();
    });

    it('should throw for non-string prompt', async () => {
      await expect(service.generateNarrative(123 as any)).rejects.toThrow('Prompt is required');
      expect(mockSend).not.toHaveBeenCalled();
    });
  });

  describe('Model Descriptions', () => {
    it('should generate Claude 3.5 description', async () => {
      mockSend.mockResolvedValue({
        modelSummaries: [{
          modelId: 'anthropic.claude-3-5-sonnet-20240620-v1:0',
          modelName: 'Claude 3.5 Sonnet',
          provider: 'anthropic'
        }]
      });
      const models = await service.getAvailableModelsFromAWS();
      expect(models.length).toBeGreaterThan(0);
      expect(models[0].description).toContain('Claude 3.5');
      expect(models[0].provider).toBe('Anthropic');
      expect(models[0].id).toBe('anthropic.claude-3-5-sonnet-20240620-v1:0');
      expect(models[0].name).toBe('Claude 3.5 Sonnet');
      expect(models[0].maxTokens).toBeDefined();
      expect(models[0].supportsStreaming).toBeDefined();
    });

    it('should generate Claude 4 description', async () => {
      mockSend.mockResolvedValue({
        modelSummaries: [{
          modelId: 'anthropic.claude-sonnet-4-20250514-v1:0',
          modelName: 'Claude Sonnet 4',
          provider: 'anthropic'
        }]
      });
      const models = await service.getAvailableModelsFromAWS();
      expect(models.length).toBeGreaterThan(0);
      expect(models[0].description).toContain('Claude 4');
      expect(models[0].provider).toBe('Anthropic');
      expect(models[0].id).toBe('anthropic.claude-sonnet-4-20250514-v1:0');
      expect(models[0].name).toBe('Claude Sonnet 4');
      expect(models[0].maxTokens).toBe(4096);
      expect(models[0].supportsStreaming).toBe(true);
    });
  });
});
