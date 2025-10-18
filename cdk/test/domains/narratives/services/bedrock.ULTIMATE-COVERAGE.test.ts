import { describe, it, expect, beforeEach, vi } from 'vitest';
import { BedrockService } from '../../../../src/domains/narratives/services/bedrock.service';
import { BedrockRuntimeClient } from '@aws-sdk/client-bedrock-runtime';
import { BedrockClient } from '@aws-sdk/client-bedrock';

vi.mock('@aws-sdk/client-bedrock-runtime');
vi.mock('@aws-sdk/client-bedrock');

describe('BedrockService - ULTIMATE COVERAGE', () => {
  let service: BedrockService;
  let mockSend: any;

  beforeEach(() => {
    vi.clearAllMocks();
    mockSend = vi.fn();

    // Mock BedrockRuntimeClient avec la structure correcte
    (BedrockRuntimeClient as any).mockImplementation(() => ({
      send: mockSend
    }));

    // Mock BedrockClient avec la structure correcte
    (BedrockClient as any).mockImplementation(() => ({
      send: mockSend
    }));

    service = new BedrockService();
  });

  // ========================================
  // TESTS POUR TOUS LES MODÈLES SUPPORTÉS
  // ========================================

  describe('All Supported Models - Complete Coverage', () => {
    const allModels = [
      'anthropic.claude-3-haiku-20240307-v1:0',
      'anthropic.claude-3-sonnet-20240229-v1:0',
      'anthropic.claude-3-opus-20240229-v1:0',
      'anthropic.claude-3-5-sonnet-20240620-v1:0',
      'anthropic.claude-sonnet-4-20250514-v1:0',
      'amazon.titan-text-express-v1',
      'amazon.titan-text-lite-v1',
      'amazon.titan-text-premier-v1:0',
      'amazon.nova-micro-v1:0',
      'amazon.nova-lite-v1:0',
      'amazon.nova-pro-v1:0',
      'meta.llama3-8b-instruct-v1:0',
      'meta.llama3-70b-instruct-v1:0',
      'meta.llama3-1-8b-instruct-v1:0',
      'meta.llama3-1-70b-instruct-v1:0',
      'meta.llama3-1-405b-instruct-v1:0'
    ];

    allModels.forEach(modelId => {
      it(`should generate text with ${modelId}`, async () => {
        const mockResponse = getMockResponseForModel(modelId);
        mockSend.mockResolvedValue(mockResponse);

        const result = await service.generateText('Test prompt', modelId);

        expect(result).toBeDefined();
        expect(typeof result).toBe('string');
        expect(result.length).toBeGreaterThan(0);
        expect(result).toContain(`Response from ${modelId}`);
        expect(mockSend).toHaveBeenCalledTimes(1);
      });

      it(`should handle error with ${modelId}`, async () => {
        mockSend.mockRejectedValue(new Error(`Model ${modelId} error`));

        await expect(
          service.generateText('Test prompt', modelId)
        ).rejects.toThrow(`Model ${modelId} error`);

        expect(mockSend).toHaveBeenCalledTimes(1);
      });
    });
  });

  // ========================================
  // TESTS POUR INFERENCE PROFILES (CLAUDE 4)
  // ========================================

  describe('Inference Profiles - Claude 4 Models', () => {
    it('should use inference profile for claude-sonnet-4', async () => {
      mockSend.mockResolvedValue({
        body: new TextEncoder().encode(JSON.stringify({
          content: [{ text: 'Response from Claude 4' }]
        }))
      });

      const result = await service.generateText(
        'Test prompt',
        'anthropic.claude-sonnet-4-20250514-v1:0'
      );

      expect(result).toBe('Response from Claude 4');
      expect(mockSend).toHaveBeenCalled();

      // Vérifier que le modèle nécessite un inference profile
      expect(service.requiresInferenceProfile('anthropic.claude-sonnet-4-20250514-v1:0')).toBe(true);
    });

    it('should use inference profile for claude-opus-4', async () => {
      mockSend.mockResolvedValue({
        body: new TextEncoder().encode(JSON.stringify({
          content: [{ text: 'Response from Claude Opus 4' }]
        }))
      });

      const result = await service.generateText(
        'Test prompt',
        'anthropic.claude-opus-4-20250514-v1:0'
      );

      expect(result).toBeDefined();
      expect(result).toBe('Response from Claude Opus 4');
      expect(service.requiresInferenceProfile('anthropic.claude-opus-4-20250514-v1:0')).toBe(true);
    });

    it('should not use inference profile for claude-3', async () => {
      mockSend.mockResolvedValue({
        body: new TextEncoder().encode(JSON.stringify({
          content: [{ text: 'Response from Claude 3' }]
        }))
      });

      const result = await service.generateText(
        'Test prompt',
        'anthropic.claude-3-haiku-20240307-v1:0'
      );

      expect(result).toBe('Response from Claude 3');
      expect(service.requiresInferenceProfile('anthropic.claude-3-haiku-20240307-v1:0')).toBe(false);
    });
  });

  // ========================================
  // TESTS POUR CONFIGURATIONS EXTRÊMES
  // ========================================

  describe('Extreme Model Configurations', () => {
    it('should generate text with Claude models', async () => {
      mockSend.mockResolvedValue({
        body: new TextEncoder().encode(JSON.stringify({
          content: [{ text: 'Claude response' }]
        }))
      });

      const result = await service.generateText(
        'Test prompt',
        'anthropic.claude-3-haiku-20240307-v1:0'
      );

      expect(result).toBeDefined();
      expect(result).toBe('Claude response');
      expect(mockSend).toHaveBeenCalled();
    });

    it('should generate text with Titan models', async () => {
      mockSend.mockResolvedValue({
        body: new TextEncoder().encode(JSON.stringify({
          results: [{ outputText: 'Titan response' }]
        }))
      });

      const result = await service.generateText(
        'Test prompt',
        'amazon.titan-text-express-v1'
      );

      expect(result).toBe('Titan response');
      expect(mockSend).toHaveBeenCalled();
    });

    it('should generate text with Nova models', async () => {
      mockSend.mockResolvedValue({
        body: new TextEncoder().encode(JSON.stringify({
          output: {
            message: {
              content: [{ text: 'Nova response' }]
            }
          }
        }))
      });

      const result = await service.generateText(
        'Test prompt',
        'amazon.nova-micro-v1:0'
      );

      expect(result).toBe('Nova response');
      expect(mockSend).toHaveBeenCalled();
    });

    it('should generate text with Llama models', async () => {
      mockSend.mockResolvedValue({
        body: new TextEncoder().encode(JSON.stringify({
          generation: 'Llama response'
        }))
      });

      const result = await service.generateText(
        'Test prompt',
        'meta.llama3-8b-instruct-v1:0'
      );

      expect(result).toBe('Llama response');
      expect(mockSend).toHaveBeenCalled();
    });
  });

  // ========================================
  // TESTS POUR RÉPONSES MALFORMÉES
  // ========================================

  describe('Malformed Responses - All Model Types', () => {
    it('should handle Anthropic response with empty content array', () => {
      const mockBody = new TextEncoder().encode(JSON.stringify({
        content: []
      }));

      expect(() => {
        (service as any).extractResponse('anthropic.claude-3-haiku-20240307-v1:0', mockBody);
      }).toThrow('Format de réponse non reconnu');

      // Vérifier que l'erreur contient le modelId
      try {
        (service as any).extractResponse('anthropic.claude-3-haiku-20240307-v1:0', mockBody);
      } catch (error: any) {
        expect(error.message).toContain('anthropic.claude-3-haiku-20240307-v1:0');
      }
    });

    it('should handle Anthropic response with null content', () => {
      const mockBody = new TextEncoder().encode(JSON.stringify({
        content: null
      }));

      expect(() => {
        (service as any).extractResponse('anthropic.claude-3-haiku-20240307-v1:0', mockBody);
      }).toThrow('Format de réponse non reconnu');
    });

    it('should handle Anthropic response with missing text field', () => {
      const mockBody = new TextEncoder().encode(JSON.stringify({
        content: [{ type: 'text' }] // Missing text field
      }));

      // Le service retourne undefined ou une chaîne vide pour les contenus manquants
      const result = (service as any).extractResponse('anthropic.claude-3-haiku-20240307-v1:0', mockBody);
      expect(result === undefined || result === '').toBe(true);
    });

    it('should handle Titan response with empty results', () => {
      const mockBody = new TextEncoder().encode(JSON.stringify({
        results: []
      }));

      expect(() => {
        (service as any).extractResponse('amazon.titan-text-express-v1', mockBody);
      }).toThrow();
    });

    it('should handle Titan response with null outputText', () => {
      const mockBody = new TextEncoder().encode(JSON.stringify({
        results: [{ outputText: null }]
      }));

      // Le service retourne null ou une chaîne vide pour les contenus null
      const result = (service as any).extractResponse('amazon.titan-text-express-v1', mockBody);
      expect(result === null || result === '' || result === undefined).toBe(true);
    });

    it('should handle Nova response with empty content', () => {
      const mockBody = new TextEncoder().encode(JSON.stringify({
        output: {
          message: {
            content: []
          }
        }
      }));

      expect(() => {
        (service as any).extractResponse('amazon.nova-pro-v1:0', mockBody);
      }).toThrow();
    });

    it('should handle Nova response with missing message', () => {
      const mockBody = new TextEncoder().encode(JSON.stringify({
        output: {}
      }));

      expect(() => {
        (service as any).extractResponse('amazon.nova-pro-v1:0', mockBody);
      }).toThrow();
    });

    it('should handle Llama response with null generation', () => {
      const mockBody = new TextEncoder().encode(JSON.stringify({
        generation: null
      }));

      expect(() => {
        (service as any).extractResponse('meta.llama3-70b-instruct-v1:0', mockBody);
      }).toThrow();
    });

    it('should handle Llama response with empty generation', () => {
      const mockBody = new TextEncoder().encode(JSON.stringify({
        generation: ''
      }));

      expect(() => {
        (service as any).extractResponse('meta.llama3-70b-instruct-v1:0', mockBody);
      }).toThrow();
    });

    it('should handle unsupported model response gracefully', () => {
      const mockBody = new TextEncoder().encode(JSON.stringify({
        unsupportedFormat: 'test'
      }));

      expect(() => {
        (service as any).extractResponse('unsupported.model-v1', mockBody);
      }).toThrow('Format de réponse non reconnu');
    });
  });

  // ========================================
  // TESTS POUR getAvailableModelsFromAWS
  // ========================================

  describe('getAvailableModelsFromAWS - Complete Coverage', () => {
    it('should handle models with all fields present', async () => {
      mockSend.mockResolvedValue({
        modelSummaries: [
          {
            modelId: 'model-1',
            modelName: 'Model 1',
            provider: 'anthropic',
            inputModalities: ['TEXT'],
            outputModalities: ['TEXT']
          }
        ]
      });

      const models = await service.getAvailableModelsFromAWS();

      expect(models).toHaveLength(1);
      expect(models[0].id).toBe('model-1');
      expect(models[0].name).toBe('Model 1');
    });

    it('should filter out models with empty modelId', async () => {
      mockSend.mockResolvedValue({
        modelSummaries: [
          { modelId: '', modelName: 'Empty ID' },
          { modelId: 'valid-1', modelName: 'Valid Model' }
        ]
      });

      const models = await service.getAvailableModelsFromAWS();

      expect(models).toHaveLength(1);
      expect(models[0].id).toBe('valid-1');
    });

    it('should filter out models with empty modelName', async () => {
      mockSend.mockResolvedValue({
        modelSummaries: [
          { modelId: 'empty-name', modelName: '' },
          { modelId: 'valid-1', modelName: 'Valid Model' }
        ]
      });

      const models = await service.getAvailableModelsFromAWS();

      expect(models).toHaveLength(1);
      expect(models[0].id).toBe('valid-1');
    });

    it('should filter out models with missing modelId', async () => {
      mockSend.mockResolvedValue({
        modelSummaries: [
          { modelName: 'No ID' },
          { modelId: 'valid-1', modelName: 'Valid Model' }
        ]
      });

      const models = await service.getAvailableModelsFromAWS();

      expect(models).toHaveLength(1);
      expect(models[0].id).toBe('valid-1');
    });

    it('should filter out models with missing modelName', async () => {
      mockSend.mockResolvedValue({
        modelSummaries: [
          { modelId: 'no-name' },
          { modelId: 'valid-1', modelName: 'Valid Model' }
        ]
      });

      const models = await service.getAvailableModelsFromAWS();

      expect(models).toHaveLength(1);
      expect(models[0].id).toBe('valid-1');
    });

    it('should handle empty modelSummaries array', async () => {
      mockSend.mockResolvedValue({
        modelSummaries: []
      });

      const models = await service.getAvailableModelsFromAWS();

      // Le service retourne les modèles par défaut si AWS ne retourne rien
      expect(models.length).toBeGreaterThan(0);
    });

    it('should handle null modelSummaries', async () => {
      mockSend.mockResolvedValue({
        modelSummaries: null
      });

      const models = await service.getAvailableModelsFromAWS();

      // Le service retourne les modèles par défaut si AWS ne retourne rien
      expect(models.length).toBeGreaterThan(0);
    });

    it('should handle API error', async () => {
      mockSend.mockRejectedValue(new Error('API Error'));

      await expect(service.getAvailableModelsFromAWS()).rejects.toThrow('API Error');
    });
  });

  // ========================================
  // TESTS POUR requiresInferenceProfile
  // ========================================

  describe('requiresInferenceProfile - Edge Cases', () => {
    it('should return true for claude-4 models', () => {
      // La méthode requiresInferenceProfile vérifie les modèles Claude 4 complets
      expect(service.requiresInferenceProfile('anthropic.claude-sonnet-4-20250514-v1:0')).toBe(true);
      expect(service.requiresInferenceProfile('anthropic.claude-opus-4-20250514-v1:0')).toBe(true);
    });

    it('should return false for claude-3 models', () => {
      expect(service.requiresInferenceProfile('anthropic.claude-3')).toBe(false);
      expect(service.requiresInferenceProfile('anthropic.claude-3-haiku')).toBe(false);
    });

    it('should return false for non-claude models', () => {
      expect(service.requiresInferenceProfile('amazon.titan')).toBe(false);
      expect(service.requiresInferenceProfile('meta.llama')).toBe(false);
    });

    it('should return false for empty string', () => {
      expect(service.requiresInferenceProfile('')).toBe(false);
    });

    it('should return false for null', () => {
      expect(service.requiresInferenceProfile(null as any)).toBe(false);
    });

    it('should return false for undefined', () => {
      expect(service.requiresInferenceProfile(undefined as any)).toBe(false);
    });
  });

  // ========================================
  // TESTS POUR ERREURS RÉSEAU
  // ========================================

  describe('Network Errors - All Scenarios', () => {
    it('should handle connection timeout', async () => {
      mockSend.mockRejectedValue(new Error('Connection timeout'));

      await expect(service.generateText('Test')).rejects.toThrow('Connection timeout');
    });

    it('should handle DNS resolution error', async () => {
      mockSend.mockRejectedValue(new Error('ENOTFOUND'));

      await expect(service.generateText('Test')).rejects.toThrow('ENOTFOUND');
    });

    it('should handle SSL certificate error', async () => {
      mockSend.mockRejectedValue(new Error('SSL certificate problem'));

      await expect(service.generateText('Test')).rejects.toThrow('SSL certificate problem');
    });

    it('should handle network unreachable error', async () => {
      mockSend.mockRejectedValue(new Error('Network is unreachable'));

      await expect(service.generateText('Test')).rejects.toThrow('Network is unreachable');
    });
  });
});

// Helper function to generate mock responses for different models
function getMockResponseForModel(modelId: string): any {
  if (modelId.startsWith('anthropic.claude')) {
    return {
      body: new TextEncoder().encode(JSON.stringify({
        content: [{ text: `Response from ${modelId}` }]
      }))
    };
  } else if (modelId.startsWith('amazon.titan')) {
    return {
      body: new TextEncoder().encode(JSON.stringify({
        results: [{ outputText: `Response from ${modelId}` }]
      }))
    };
  } else if (modelId.startsWith('amazon.nova')) {
    return {
      body: new TextEncoder().encode(JSON.stringify({
        output: {
          message: {
            content: [{ text: `Response from ${modelId}` }]
          }
        }
      }))
    };
  } else if (modelId.startsWith('meta.llama')) {
    return {
      body: new TextEncoder().encode(JSON.stringify({
        generation: `Response from ${modelId}`
      }))
    };
  }
  // Par défaut, retourner un format Claude
  return {
    body: new TextEncoder().encode(JSON.stringify({
      content: [{ text: `Response from ${modelId}` }]
    }))
  };
}
