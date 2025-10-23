/**
 * Mock du service Bedrock pour les tests
 */
export class BedrockService {
  /**
   * Vérifie si le service Bedrock est correctement configuré
   * @returns true si le service est configuré, false sinon
   */
  public isConfigured(): boolean {
    return true;
  }

  /**
   * Appelle le modèle Bedrock pour générer du texte
   * @param prompt Le prompt à envoyer au modèle
   * @returns Le texte généré
   */
  public async generateText(prompt: string): Promise<string> {
    return `Contenu généré pour le prompt: ${prompt.substring(0, 20)}...`;
  }
}

// Export d'une instance singleton
export const bedrockService = new BedrockService();