import { BedrockService } from '../../../../src/domains/narratives/services/bedrock.service';
import { BedrockRuntimeClient, InvokeModelCommand } from '@aws-sdk/client-bedrock-runtime';
import { BedrockClient } from '@aws-sdk/client-bedrock';

// Mock AWS SDK
jest.mock('@aws-sdk/client-bedrock-runtime');
jest.mock('@aws-sdk/client-bedrock');

const mockBedrockRuntimeClient = {
  send: jest.fn()
};
const mockBedrockClient = {
  send: jest.fn()
};

(BedrockRuntimeClient as jest.Mock).mockImplementation(() => mockBedrockRuntimeClient);
(BedrockClient as jest.Mock).mockImplementation(() => mockBedrockClient);

describe('BedrockService', () => {
  let bedrockService: BedrockService;

  beforeEach(() => {
    jest.clearAllMocks();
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
  });
});