import { BedrockService } from '../../../../src/domains/narratives/services/bedrock.service';
import { BedrockRuntimeClient, InvokeModelCommand } from '@aws-sdk/client-bedrock-runtime';

// Mock de AWS SDK
jest.mock('@aws-sdk/client-bedrock-runtime', () => {
  const mockSend = jest.fn();
  
  return {
    BedrockRuntimeClient: jest.fn(() => ({
      send: mockSend
    })),
    InvokeModelCommand: jest.fn()
  };
});

describe('BedrockService', () => {
  let service: BedrockService;
  let mockBedrockClient: any;

  beforeEach(() => {
    // Réinitialiser les mocks
    jest.clearAllMocks();
    
    // Configurer les variables d'environnement
    process.env.AWS_REGION = 'us-east-1';
    process.env.BEDROCK_MODEL_ID = 'anthropic.claude-v2';
    process.env.BEDROCK_MAX_TOKENS = '4096';
    process.env.BEDROCK_TEMPERATURE = '0.7';
    process.env.BEDROCK_TOP_P = '0.9';
    
    // Créer une nouvelle instance du service
    service = new BedrockService();
    
    // Récupérer l'instance mockée de BedrockClient
    mockBedrockClient = new BedrockRuntimeClient({});
  });

  describe('generateText', () => {
    it('should generate text using Claude model', async () => {
      // Configurer le mock pour retourner une réponse
      const mockResponse = {
        body: new TextEncoder().encode(JSON.stringify({
          completion: 'Generated text from Claude'
        }))
      };
      
      mockBedrockClient.send.mockResolvedValueOnce(mockResponse);
      
      // Appeler la méthode
      const result = await service.generateText('Test prompt');
      
      // Vérifier que InvokeModelCommand a été appelé correctement
      expect(InvokeModelCommand).toHaveBeenCalledWith({
        modelId: 'anthropic.claude-v2',
        body: expect.stringContaining('Test prompt'),
        contentType: 'application/json',
        accept: 'application/json'
      });
      
      // Vérifier que le client a été appelé avec la commande
      expect(mockBedrockClient.send).toHaveBeenCalled();
      
      // Vérifier le résultat
      expect(result).toBe('Generated text from Claude');
    });

    it('should generate text using Titan model', async () => {
      // Changer le modèle
      process.env.BEDROCK_MODEL_ID = 'amazon.titan-text-express-v1';
      service = new BedrockService();
      
      // Configurer le mock pour retourner une réponse
      const mockResponse = {
        body: new TextEncoder().encode(JSON.stringify({
          results: [
            {
              outputText: 'Generated text from Titan'
            }
          ]
        }))
      };
      
      mockBedrockClient.send.mockResolvedValueOnce(mockResponse);
      
      // Appeler la méthode
      const result = await service.generateText('Test prompt');
      
      // Vérifier que le corps de la requête est formaté correctement pour Titan
      expect(InvokeModelCommand).toHaveBeenCalledWith(expect.objectContaining({
        modelId: 'amazon.titan-text-express-v1',
        body: expect.stringContaining('inputText')
      }));
      
      // Vérifier le résultat
      expect(result).toBe('Generated text from Titan');
    });

    it('should handle errors during text generation', async () => {
      // Configurer le mock pour lancer une erreur
      mockBedrockClient.send.mockRejectedValueOnce(new Error('Bedrock API error'));
      
      // Vérifier que la méthode lance une erreur
      await expect(service.generateText('Test prompt'))
        .rejects
        .toThrow('Erreur lors de la génération du texte');
    });
  });

  describe('isConfigured', () => {
    it('should return true when model ID is configured', () => {
      expect(service.isConfigured()).toBe(true);
    });

    it('should return false when model ID is not configured', () => {
      process.env.BEDROCK_MODEL_ID = '';
      service = new BedrockService();
      
      expect(service.isConfigured()).toBe(false);
    });
  });
});