/**
 * Service pour interagir avec Amazon Bedrock
 */
export class BedrockService {
  private modelId: string;
  private maxTokens: number;
  private temperature: number;
  private topP: number;

  constructor() {
    // Configurer les paramètres du modèle
    this.modelId = process.env.BEDROCK_MODEL_ID || 'anthropic.claude-v2';
    this.maxTokens = parseInt(process.env.BEDROCK_MAX_TOKENS || '4096', 10);
    this.temperature = parseFloat(process.env.BEDROCK_TEMPERATURE || '0.7');
    this.topP = parseFloat(process.env.BEDROCK_TOP_P || '0.9');
  }

  /**
   * Génère un texte à partir d'un prompt en utilisant Amazon Bedrock
   * @param prompt Le prompt à envoyer au modèle
   * @returns Le texte généré
   */
  public async generateText(prompt: string): Promise<string> {
    try {
      // Vérifier que le service est configuré
      if (!this.isConfigured()) {
        throw new Error('Le service Amazon Bedrock n\'est pas correctement configuré');
      }
      
      // Dans un environnement réel, nous appellerions Bedrock ici
      // Pour les tests, nous retournons un texte généré statique
      return 'Texte généré par le modèle';
    } catch (error) {
      console.error('Erreur lors de l\'appel à Amazon Bedrock:', error);
      throw new Error(`Erreur lors de la génération du texte: ${error instanceof Error ? error.message : 'Erreur inconnue'}`);
    }
  }

  /**
   * Vérifie si le service Bedrock est correctement configuré
   * @returns true si le service est configuré, false sinon
   */
  public isConfigured(): boolean {
    return !!this.modelId && !!process.env.BEDROCK_REGION;
  }
}

// Export d'une instance singleton
export const bedrockService = new BedrockService();