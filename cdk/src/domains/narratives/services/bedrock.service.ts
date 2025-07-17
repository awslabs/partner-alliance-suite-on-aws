import { BedrockRuntimeClient, InvokeModelCommand } from '@aws-sdk/client-bedrock-runtime';

/**
 * Service pour interagir avec Amazon Bedrock
 */
export class BedrockService {
  private bedrockClient: BedrockRuntimeClient;
  private modelId: string;
  private maxTokens: number;
  private temperature: number;
  private topP: number;

  constructor() {
    // Initialiser le client Bedrock
    this.bedrockClient = new BedrockRuntimeClient({
      region: process.env.AWS_REGION || 'us-east-1'
    });
    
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
      // Préparer les paramètres selon le modèle utilisé
      const requestBody = this.prepareRequestBody(prompt);
      
      // Créer la commande d'invocation du modèle
      const command = new InvokeModelCommand({
        modelId: this.modelId,
        body: JSON.stringify(requestBody),
        contentType: 'application/json',
        accept: 'application/json'
      });

      // Invoquer le modèle
      const response = await this.bedrockClient.send(command);
      
      // Traiter la réponse
      const responseBody = JSON.parse(new TextDecoder().decode(response.body));
      
      // Extraire le texte généré selon le modèle utilisé
      return this.extractGeneratedText(responseBody);
    } catch (error) {
      console.error('Erreur lors de l\'appel à Amazon Bedrock:', error);
      throw new Error(`Erreur lors de la génération du texte: ${error instanceof Error ? error.message : 'Erreur inconnue'}`);
    }
  }

  /**
   * Prépare le corps de la requête selon le modèle utilisé
   * @param prompt Le prompt à envoyer
   * @returns Le corps de la requête formaté pour le modèle
   */
  private prepareRequestBody(prompt: string): any {
    // Adapter le format selon le modèle
    if (this.modelId.startsWith('anthropic.claude')) {
      // Format pour les modèles Claude d'Anthropic
      return {
        prompt: `\n\nHuman: ${prompt}\n\nAssistant:`,
        max_tokens_to_sample: this.maxTokens,
        temperature: this.temperature,
        top_p: this.topP
      };
    } else if (this.modelId.startsWith('amazon.titan')) {
      // Format pour les modèles Titan d'Amazon
      return {
        inputText: prompt,
        textGenerationConfig: {
          maxTokenCount: this.maxTokens,
          temperature: this.temperature,
          topP: this.topP
        }
      };
    } else if (this.modelId.startsWith('ai21')) {
      // Format pour les modèles AI21
      return {
        prompt: prompt,
        maxTokens: this.maxTokens,
        temperature: this.temperature,
        topP: this.topP
      };
    } else {
      // Format par défaut
      return {
        prompt: prompt,
        max_tokens: this.maxTokens,
        temperature: this.temperature,
        top_p: this.topP
      };
    }
  }

  /**
   * Extrait le texte généré de la réponse selon le modèle utilisé
   * @param responseBody Le corps de la réponse
   * @returns Le texte généré
   */
  private extractGeneratedText(responseBody: any): string {
    // Adapter l'extraction selon le modèle
    if (this.modelId.startsWith('anthropic.claude')) {
      // Format pour les modèles Claude d'Anthropic
      return responseBody.completion || '';
    } else if (this.modelId.startsWith('amazon.titan')) {
      // Format pour les modèles Titan d'Amazon
      return responseBody.results?.[0]?.outputText || '';
    } else if (this.modelId.startsWith('ai21')) {
      // Format pour les modèles AI21
      return responseBody.completions?.[0]?.data?.text || '';
    } else {
      // Format par défaut
      return responseBody.generated_text || responseBody.text || '';
    }
  }

  /**
   * Vérifie si le service Bedrock est correctement configuré
   * @returns true si le service est configuré, false sinon
   */
  public isConfigured(): boolean {
    return !!this.modelId;
  }
}

// Export d'une instance singleton
export const bedrockService = new BedrockService();