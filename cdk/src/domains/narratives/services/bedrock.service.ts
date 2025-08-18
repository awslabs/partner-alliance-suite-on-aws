import { BedrockRuntimeClient, InvokeModelCommand } from '@aws-sdk/client-bedrock-runtime';
import { BedrockClient, ListFoundationModelsCommand } from '@aws-sdk/client-bedrock';

/**
 * Interface pour définir un modèle Bedrock
 */
export interface BedrockModel {
  id: string;
  name: string;
  provider: string;
  description: string;
  maxTokens: number;
  supportsStreaming: boolean;
}

/**
 * Service pour interagir avec Amazon Bedrock
 */
export class BedrockService {
  private client: BedrockRuntimeClient;
  private bedrockClient: BedrockClient;
  private defaultModelId: string;
  private maxTokens: number;
  private temperature: number;
  private topP: number;
  // Stockage du dernier prompt pour le débogage et l'affichage dans le frontend
  private lastPrompt: string = '';

  // Liste des modèles disponibles dans Bedrock
  private availableModels: BedrockModel[] = [
    {
      id: 'anthropic.claude-3-haiku-20240307-v1:0',
      name: 'Claude 3 Haiku',
      provider: 'Anthropic',
      description: 'Modèle rapide et efficace pour les tâches courantes',
      maxTokens: 4096,
      supportsStreaming: true
    },
    {
      id: 'anthropic.claude-3-sonnet-20240229-v1:0',
      name: 'Claude 3 Sonnet',
      provider: 'Anthropic',
      description: 'Équilibre entre performance et vitesse',
      maxTokens: 4096,
      supportsStreaming: true
    },
    {
      id: 'anthropic.claude-3-opus-20240229-v1:0',
      name: 'Claude 3 Opus',
      provider: 'Anthropic',
      description: 'Modèle le plus puissant pour les tâches complexes',
      maxTokens: 4096,
      supportsStreaming: true
    },
    {
      id: 'amazon.titan-text-premier-v1:0',
      name: 'Titan Text Premier',
      provider: 'Amazon',
      description: 'Modèle Amazon optimisé pour le texte',
      maxTokens: 3000,
      supportsStreaming: false
    },
    {
      id: 'meta.llama3-70b-instruct-v1:0',
      name: 'Llama 3 70B Instruct',
      provider: 'Meta',
      description: 'Modèle open source performant',
      maxTokens: 2048,
      supportsStreaming: true
    }
  ];

  constructor() {
    // Initialiser les clients Bedrock
    const region = process.env.AWS_REGION || 'us-east-1';
    console.log('🔍 DEBUG - Initialisation Bedrock dans la région:', region);
    this.client = new BedrockRuntimeClient({ region });
    this.bedrockClient = new BedrockClient({ region });

    // Configurer les paramètres par défaut
    this.defaultModelId = process.env.BEDROCK_MODEL_ID || 'anthropic.claude-3-haiku-20240307-v1:0';
    this.maxTokens = parseInt(process.env.BEDROCK_MAX_TOKENS || '2048', 10);
    this.temperature = parseFloat(process.env.BEDROCK_TEMPERATURE || '0.5');
    this.topP = parseFloat(process.env.BEDROCK_TOP_P || '0.8');
  }

  /**
   * Retourne la liste des modèles disponibles (statique)
   */
  public getAvailableModels(): BedrockModel[] {
    return this.availableModels;
  }

  /**
   * Récupère dynamiquement les modèles disponibles depuis AWS Bedrock
   */
  public async getAvailableModelsFromAWS(): Promise<BedrockModel[]> {
    try {
      console.log('🔍 DEBUG - Récupération des modèles disponibles depuis AWS Bedrock...');

      const command = new ListFoundationModelsCommand({
        byOutputModality: 'TEXT' // Filtrer uniquement les modèles orientés texte
      });

      console.log('🔍 DEBUG - Envoi de la commande ListFoundationModels...');
      const response = await this.bedrockClient.send(command);

      console.log('🔍 DEBUG - Réponse reçue de AWS Bedrock');
      console.log('🔍 DEBUG - Nombre total de modèles retournés par AWS:', response.modelSummaries?.length || 0);

      if (!response.modelSummaries) {
        console.warn('⚠️ Aucun modèle trouvé dans la réponse AWS');
        return this.availableModels;
      }

      // Log des premiers modèles pour debug
      console.log('🔍 DEBUG - Premiers modèles retournés par AWS:');
      response.modelSummaries.slice(0, 10).forEach((model, index) => {
        console.log(`  ${index + 1}. ${model.modelId} - ${model.modelName} (${model.providerName})`);
      });

      // Filtrer et mapper les modèles supportés
      const supportedModels: BedrockModel[] = [];

      for (const model of response.modelSummaries) {
        if (!model.modelId || !model.modelName) continue;

        // Filtrer les modèles non-texte (vidéo, image, etc.)
        if (this.isNonTextModel(model.modelId)) {
          console.log(`🚫 Modèle exclu (non-texte): ${model.modelId} - ${model.modelName}`);
          continue;
        }

        // Mapper TOUS les modèles disponibles (pas seulement les connus)
        let provider = 'Unknown';
        let maxTokens = 4096;
        let supportsStreaming = true;
        let description = model.modelName;

        if (model.modelId.startsWith('anthropic.claude')) {
          provider = 'Anthropic';
          maxTokens = 4096;
          supportsStreaming = true;
          if (model.modelId.includes('claude-3.5')) {
            description = `Claude 3.5 - ${model.modelName}`;
          } else if (model.modelId.includes('claude-4')) {
            description = `Claude 4 - ${model.modelName}`;
          } else if (model.modelId.includes('claude-3')) {
            description = `Claude 3 - ${model.modelName}`;
          } else {
            description = `Claude - ${model.modelName}`;
          }
        } else if (model.modelId.startsWith('amazon.titan')) {
          provider = 'Amazon';
          maxTokens = 3000;
          supportsStreaming = false;
          description = `Amazon Titan - ${model.modelName}`;
        } else if (model.modelId.startsWith('amazon.nova')) {
          provider = 'Amazon';
          maxTokens = 4096;
          supportsStreaming = true;
          description = `Amazon Nova - ${model.modelName}`;
        } else if (model.modelId.startsWith('meta.llama')) {
          provider = 'Meta';
          maxTokens = 2048;
          supportsStreaming = true;
          description = `Meta Llama - ${model.modelName}`;
        } else if (model.modelId.startsWith('mistral.')) {
          provider = 'Mistral AI';
          maxTokens = 4096;
          supportsStreaming = true;
          description = `Mistral - ${model.modelName}`;
        } else if (model.modelId.startsWith('cohere.')) {
          provider = 'Cohere';
          maxTokens = 4096;
          supportsStreaming = true;
          description = `Cohere - ${model.modelName}`;
        } else {
          // Pour tous les autres modèles, essayer de deviner le provider
          const parts = model.modelId.split('.');
          if (parts.length > 0) {
            provider = parts[0].charAt(0).toUpperCase() + parts[0].slice(1);
          }
          description = model.modelName;
        }

        supportedModels.push({
          id: model.modelId,
          name: model.modelName,
          provider: provider,
          description: description,
          maxTokens: maxTokens,
          supportsStreaming: supportsStreaming
        });
      }

      console.log(`🔍 DEBUG - ${supportedModels.length} modèles supportés trouvés sur ${response.modelSummaries.length} modèles AWS`);
      
      // Log des modèles finalement retournés
      console.log('🔍 DEBUG - Modèles finalement retournés:');
      supportedModels.forEach((model, index) => {
        console.log(`  ${index + 1}. ${model.id} - ${model.name} (${model.provider})`);
      });

      // Si aucun modèle supporté n'est trouvé, utiliser la liste statique
      return supportedModels.length > 0 ? supportedModels : this.availableModels;

    } catch (error) {
      console.error('❌ ERREUR - Impossible de récupérer les modèles depuis AWS:', error);
      throw error;
    }
  }

  /**
   * Vérifie si un modèle est orienté non-texte (vidéo, image, etc.)
   * @param modelId ID du modèle à vérifier
   * @returns true si le modèle n'est pas orienté texte
   */
  private isNonTextModel(modelId: string): boolean {
    const nonTextModels = [
      // Modèles vidéo
      'amazon.reel',
      'amazon.nova-reel',
      
      // Modèles image
      'amazon.titan-image',
      'stability.stable-diffusion',
      'amazon.nova-canvas',
      
      // Modèles multimodaux orientés image/vidéo
      'anthropic.claude-3-5-sonnet-20241022-v2:0', // Version multimodale
      
      // Autres modèles non-texte
      'ai21.j2-ultra-v1', // Modèle deprecated
      'ai21.j2-mid-v1',   // Modèle deprecated
    ];

    // Vérifier si le modelId commence par un des préfixes non-texte
    return nonTextModels.some(nonTextModel => modelId.startsWith(nonTextModel));
  }

  /**
   * Récupère le dernier prompt envoyé à Bedrock pour affichage dans le frontend
   * @returns Le dernier prompt envoyé
   */
  public getLastPrompt(): string {
    return this.lastPrompt;
  }

  /**
   * Retourne les informations d'un modèle spécifique
   */
  public getModelInfo(modelId: string): BedrockModel | undefined {
    return this.availableModels.find(model => model.id === modelId);
  }

  /**
   * Génère un texte à partir d'un prompt en utilisant Amazon Bedrock
   * @param prompt Le prompt à envoyer au modèle
   * @param modelId ID du modèle à utiliser (optionnel, utilise le modèle par défaut si non spécifié)
   * @returns Le texte généré
   */
  public async generateText(prompt: string, modelId?: string): Promise<string> {
    const selectedModelId = modelId || this.defaultModelId;
    const modelInfo = this.getModelInfo(selectedModelId);

    console.log('🔍 DEBUG - Génération de texte avec Bedrock:', {
      modelId: selectedModelId,
      modelName: modelInfo?.name || 'Unknown',
      promptLength: prompt.length,
      environment: process.env.NODE_ENV
    });

    // Stocker le prompt pour le débogage et l'affichage dans le frontend
    this.lastPrompt = prompt;

    // Afficher le prompt complet pour le débogage
    console.log('🔍 DEBUG - PROMPT COMPLET ENVOYÉ À BEDROCK:');
    console.log('=== DÉBUT DU PROMPT ===');
    console.log(prompt);
    console.log('=== FIN DU PROMPT ===');

    try {
      // Préparer le payload selon le type de modèle
      const payload = this.preparePayload(selectedModelId, prompt, modelInfo);
      console.log('🔍 DEBUG - Payload préparé:', JSON.stringify(payload).substring(0, 500) + '...');

      // Créer la commande d'invocation
      const command = new InvokeModelCommand({
        modelId: selectedModelId,
        contentType: 'application/json',
        accept: 'application/json',
        body: JSON.stringify(payload)
      });

      // Invoquer le modèle
      console.log('🔍 DEBUG - Envoi de la commande à Bedrock...');
      const response = await this.client.send(command);
      console.log('🔍 DEBUG - Réponse reçue de Bedrock');

      // Décoder et extraire la réponse selon le type de modèle
      const generatedText = this.extractResponse(selectedModelId, response.body);

      console.log('🔍 DEBUG - Texte généré avec succès:', {
        modelId: selectedModelId,
        length: generatedText.length,
        excerpt: generatedText.substring(0, 200) + '...'
      });

      return generatedText;

    } catch (error) {
      console.error('❌ ERREUR - Échec de l\'appel à Amazon Bedrock:', error);
      throw new Error(`Erreur lors de la génération du texte avec ${modelInfo?.name || selectedModelId}: ${error instanceof Error ? error.message : 'Erreur inconnue'}`);
    }
  }

  /**
   * Prépare le payload selon le type de modèle
   */
  private preparePayload(modelId: string, prompt: string, modelInfo?: BedrockModel): any {
    if (modelId.startsWith('anthropic.claude-3')) {
      // Payload pour Claude 3
      return {
        anthropic_version: "bedrock-2023-05-31",
        max_tokens: Math.min(this.maxTokens, modelInfo?.maxTokens || 4096),
        temperature: this.temperature,
        top_p: this.topP,
        messages: [
          {
            role: "user",
            content: prompt
          }
        ]
      };
    } else if (modelId.startsWith('amazon.titan')) {
      // Payload pour Titan
      return {
        inputText: prompt,
        textGenerationConfig: {
          maxTokenCount: Math.min(this.maxTokens, modelInfo?.maxTokens || 3000),
          temperature: this.temperature,
          topP: this.topP
        }
      };
    } else if (modelId.startsWith('meta.llama')) {
      // Payload pour Llama
      return {
        prompt: prompt,
        max_gen_len: Math.min(this.maxTokens, modelInfo?.maxTokens || 2048),
        temperature: this.temperature,
        top_p: this.topP
      };
    } else {
      // Au lieu d'un fallback, lancer une erreur explicite
      throw new Error(`Modèle non supporté: ${modelId}. Veuillez utiliser un modèle Claude 3, Titan ou Llama.`);
    }
  }

  /**
   * Extrait la réponse selon le type de modèle
   */
  private extractResponse(modelId: string, responseBody: Uint8Array): string {
    const responseText = new TextDecoder().decode(responseBody);
    const responseJson = JSON.parse(responseText);

    if (modelId.startsWith('anthropic.claude-3')) {
      // Réponse Claude 3
      if (responseJson.content && responseJson.content.length > 0) {
        return responseJson.content[0].text;
      }
    } else if (modelId.startsWith('amazon.titan')) {
      // Réponse Titan
      if (responseJson.results && responseJson.results.length > 0) {
        return responseJson.results[0].outputText;
      }
    } else if (modelId.startsWith('meta.llama')) {
      // Réponse Llama
      if (responseJson.generation) {
        return responseJson.generation;
      }
    }

    throw new Error('Format de réponse non reconnu pour le modèle: ' + modelId);
  }


  /**
   * Vérifie si le service Bedrock est correctement configuré
   * @returns true si le service est configuré, false sinon
   */
  public isConfigured(): boolean {
    return !!this.defaultModelId && !!this.client;
  }
}

// Export d'une instance singleton
export const bedrockService = new BedrockService();