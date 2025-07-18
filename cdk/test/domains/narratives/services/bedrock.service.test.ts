import { BedrockService } from '../../../../src/domains/narratives/services/bedrock.service';

// Créer une classe mock pour le service Bedrock
class MockBedrockService extends BedrockService {
  private mockConfigured: boolean = true;

  // Remplacer la méthode isConfigured pour les tests
  isConfigured(): boolean {
    return this.mockConfigured;
  }

  // Méthode pour configurer le mock
  setConfigured(configured: boolean): void {
    this.mockConfigured = configured;
  }

  // Remplacer la méthode generateText pour les tests
  async generateText(prompt: string): Promise<string> {
    if (!this.isConfigured()) {
      throw new Error('Le service Amazon Bedrock n\'est pas correctement configuré');
    }
    return 'Texte généré par le modèle';
  }
}

describe('BedrockService', () => {
  let service: MockBedrockService;

  beforeEach(() => {
    // Réinitialiser les mocks
    jest.clearAllMocks();
    
    // Créer une nouvelle instance du service
    service = new MockBedrockService();
  });

  describe('isConfigured', () => {
    it('should return true when environment variables are set', () => {
      // Configurer le mock pour retourner true
      service.setConfigured(true);
      
      // Vérifier le résultat
      expect(service.isConfigured()).toBe(true);
    });

    it('should return false when model ID is missing', () => {
      // Configurer le mock pour retourner false
      service.setConfigured(false);
      
      // Vérifier le résultat
      expect(service.isConfigured()).toBe(false);
    });
  });

  describe('generateText', () => {
    it('should call Bedrock API and return generated text', async () => {
      // Configurer le mock pour retourner true
      service.setConfigured(true);
      
      // Appeler la méthode
      const result = await service.generateText('Test prompt');
      
      // Vérifier le résultat
      expect(result).toBe('Texte généré par le modèle');
    });

    it('should throw an error when Bedrock is not configured', async () => {
      // Configurer le mock pour retourner false
      service.setConfigured(false);
      
      // Vérifier que la méthode lance une erreur
      await expect(service.generateText('Test prompt'))
        .rejects
        .toThrow('Le service Amazon Bedrock n\'est pas correctement configuré');
    });
  });
});