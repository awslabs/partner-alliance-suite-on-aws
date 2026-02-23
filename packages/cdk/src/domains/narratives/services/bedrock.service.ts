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

      const command = new ListFoundationModelsCommand({
        byOutputModality: 'TEXT' // Filtrer uniquement les modèles orientés texte
      });

      const response = await this.bedrockClient.send(command);


      if (!response.modelSummaries) {
        console.warn('⚠️ Aucun modèle trouvé dans la réponse AWS');
        return this.availableModels;
      }

      // Log des premiers modèles pour debug avec structure complète
      response.modelSummaries.slice(0, 10).forEach((model, index) => {
      });

      // Log spécial pour analyser les doublons Amazon Nova Lite
      const novaLiteModels = response.modelSummaries.filter(m =>
        m.modelName?.toLowerCase().includes('nova') && m.modelName?.toLowerCase().includes('lite')
      );
      if (novaLiteModels.length > 1) {
        novaLiteModels.forEach((model, index) => {
        });
      }

      // Filtrer et mapper les modèles supportés
      const supportedModels: BedrockModel[] = [];

      for (const model of response.modelSummaries) {
        if (!model.modelId || !model.modelName) continue;

        // Filtrer les modèles non-texte (vidéo, image, etc.)
        if (this.isNonTextModel(model.modelId)) {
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
          } else if (model.modelId.match(/claude-(?:sonnet-|opus-|haiku-)?4/)) {
            // Détecte claude-4, claude-sonnet-4, claude-opus-4, etc.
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


      // Log des modèles finalement retournés
      supportedModels.forEach((model, index) => {
      });

      // Dédupliquer les modèles avant de les retourner
      const deduplicatedModels = this.deduplicateModels(supportedModels);

      // Si aucun modèle supporté n'est trouvé, utiliser la liste statique
      return deduplicatedModels.length > 0 ? deduplicatedModels : this.availableModels;

    } catch (error) {
      console.error('❌ ERREUR - Impossible de récupérer les modèles depuis AWS:', error);
      throw error;
    }
  }

  /**
   * Déduplique les modèles en gardant la meilleure version de chaque modèle de base
   * @param models Liste des modèles à dédupliquer
   * @returns Liste des modèles dédupliqués
   */
  private deduplicateModels(models: BedrockModel[]): BedrockModel[] {
    const modelGroups = new Map<string, BedrockModel[]>();

    // Grouper les modèles par nom de base (sans les suffixes de contexte)
    models.forEach(model => {
      const baseKey = this.getBaseModelKey(model.id, model.name);
      if (!modelGroups.has(baseKey)) {
        modelGroups.set(baseKey, []);
      }
      modelGroups.get(baseKey)!.push(model);
    });

    const deduplicatedModels: BedrockModel[] = [];

    // Pour chaque groupe, sélectionner le meilleur modèle
    modelGroups.forEach((groupModels, baseKey) => {
      if (groupModels.length === 1) {
        // Pas de doublon, garder le modèle unique
        deduplicatedModels.push(groupModels[0]);
      } else {
        // Plusieurs versions, sélectionner la meilleure
        const bestModel = this.selectBestModel(groupModels);
        deduplicatedModels.push(bestModel);
      }
    });

    return deduplicatedModels;
  }

  /**
   * Génère une clé de base pour grouper les modèles similaires
   * @param modelId ID du modèle
   * @param modelName Nom du modèle
   * @returns Clé de base pour le groupement
   */
  private getBaseModelKey(modelId: string, modelName: string): string {
    // Supprimer les suffixes de contexte et de version spécifiques
    let baseId = modelId
      .replace(/:24k$/, '')
      .replace(/:300k$/, '')
      .replace(/:128k$/, '')
      .replace(/:1000k$/, '')
      .replace(/:8k$/, '')
      .replace(/:20k$/, '')
      .replace(/:mm$/, ''); // multimodal

    // Utiliser le nom + provider pour une clé plus stable
    return `${modelName.toLowerCase().replace(/\s+/g, '-')}`;
  }

  /**
   * Sélectionne le meilleur modèle parmi un groupe de modèles similaires
   * @param models Groupe de modèles similaires
   * @returns Le meilleur modèle du groupe
   */
  private selectBestModel(models: BedrockModel[]): BedrockModel {
    // Trier par priorité décroissante
    return models.sort((a, b) => {
      const scoreA = this.getModelScore(a.id);
      const scoreB = this.getModelScore(b.id);
      return scoreB - scoreA; // Score décroissant
    })[0];
  }

  /**
   * Calcule un score de priorité pour un modèle
   * @param modelId ID du modèle
   * @returns Score de priorité (plus élevé = meilleur)
   */
  private getModelScore(modelId: string): number {
    let score = 0;

    // Privilégier les contextes plus larges
    if (modelId.includes(':1000k')) score += 1000;
    else if (modelId.includes(':300k')) score += 300;
    else if (modelId.includes(':128k')) score += 128;
    else if (modelId.includes(':24k')) score += 24;
    else if (modelId.includes(':20k')) score += 20;
    else if (modelId.includes(':8k')) score += 8;
    else score += 1; // Version par défaut

    // Bonus pour les versions multimodales
    if (modelId.includes(':mm')) score += 50;

    // Bonus pour les versions plus récentes (v1:0 est standard)
    if (modelId.includes('v1:0')) score += 10;

    return score;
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

    // Vérifier si le modèle est supporté
    if (!modelInfo && !this.isSupportedModel(selectedModelId)) {
      throw new Error(`Modèle non supporté: ${selectedModelId}. Veuillez utiliser un modèle Claude 3, Titan ou Llama.`);
    }


    // Stocker le prompt pour le débogage et l'affichage dans le frontend
    this.lastPrompt = prompt;

    // Afficher le prompt complet pour le débogage

    try {
      // Déterminer si le modèle nécessite un inference profile
      const effectiveModelId = await this.resolveModelId(selectedModelId);

      // Préparer le payload selon le type de modèle
      const payload = this.preparePayload(selectedModelId, prompt, modelInfo);

      // Créer la commande d'invocation avec le model ID effectif
      const command = new InvokeModelCommand({
        modelId: effectiveModelId,
        contentType: 'application/json',
        accept: 'application/json',
        body: JSON.stringify(payload)
      });

      // Invoquer le modèle
      const response = await this.client.send(command);

      // Décoder et extraire la réponse selon le type de modèle
      const generatedText = this.extractResponse(selectedModelId, response.body);


      return generatedText;

    } catch (error) {
      console.error('❌ ERREUR - Échec de l\'appel à Amazon Bedrock:', error);

      // Gestion d'erreur spécifique aux profils d'inférence
      if (error instanceof Error && error.message.includes('inference profile')) {
        const detailedError = `Erreur de profil d'inférence pour le modèle ${selectedModelId}. 
        
Cela peut indiquer :
1. Le modèle nécessite un profil d'inférence mais le mapping est manquant
2. Le profil d'inférence système AWS n'est pas disponible dans cette région
3. Les permissions Bedrock sont insuffisantes pour les profils d'inférence

Modèle demandé: ${selectedModelId}
Profil requis: ${this.requiresInferenceProfile(selectedModelId) ? 'Oui' : 'Non'}
Région: ${process.env.AWS_REGION || 'us-east-1'}

Erreur originale: ${error.message}`;

        console.error('❌ ERREUR - Problème de profil d\'inférence:', detailedError);
        throw new Error(detailedError);
      }

      // Autres erreurs Bedrock
      if (error instanceof Error) {
        const detailedError = `Erreur Bedrock pour le modèle ${selectedModelId}. 
        
Cela peut indiquer :
1. Le modèle n'est pas disponible dans cette région (${process.env.AWS_REGION || 'us-east-1'})
2. Les permissions Bedrock sont insuffisantes
3. Le modèle n'est pas activé dans votre compte AWS

Erreur originale: ${error.message}`;

        console.error('❌ ERREUR - Problème Bedrock:', detailedError);
        throw new Error(detailedError);
      }

      throw new Error(`Erreur lors de la génération du texte avec ${modelInfo?.name || selectedModelId}: ${error instanceof Error ? error.message : 'Erreur inconnue'}`);
    }
  }

  /**
   * Résout l'ID du modèle en utilisant un profil d'inférence système si nécessaire
   * 
   * Certains modèles (comme Claude 4) nécessitent des profils d'inférence pour fonctionner.
   * AWS fournit des profils système automatiquement pour ces modèles.
   * Cette méthode fait le mapping entre l'ID du modèle et son profil système AWS.
   */
  private async resolveModelId(modelId: string): Promise<string> {
    const modelToProfileMapping = this.getInferenceProfileMapping();

    // Vérifier si le modèle nécessite un profil d'inférence
    if (modelToProfileMapping[modelId]) {
      const profileId = modelToProfileMapping[modelId];
      return profileId;
    }

    // Pour les modèles qui ne nécessitent pas de profil d'inférence
    return modelId;
  }

  /**
   * Vérifie si un modèle nécessite un profil d'inférence
   */
  public requiresInferenceProfile(modelId: string): boolean {
    return this.getInferenceProfileMapping()[modelId] !== undefined;
  }

  /**
   * Retourne le mapping des modèles vers leurs profils d'inférence système AWS
   * 
   * Ces profils sont créés et maintenus par AWS (SYSTEM_DEFINED).
   * Ils permettent le routage automatique vers plusieurs régions.
   */
  private getInferenceProfileMapping(): { [key: string]: string } {
    return {
      'anthropic.claude-sonnet-4-20250514-v1:0': 'us.anthropic.claude-sonnet-4-20250514-v1:0',
      'anthropic.claude-opus-4-20250514-v1:0': 'us.anthropic.claude-opus-4-20250514-v1:0',
      'anthropic.claude-opus-4-1-20250805-v1:0': 'us.anthropic.claude-opus-4-1-20250805-v1:0'
    };
  }









  /**
   * Prépare le payload selon le type de modèle
   */
  private preparePayload(modelId: string, prompt: string, modelInfo?: BedrockModel): any {
    // Détecter le provider automatiquement
    const provider = this.detectProvider(modelId);

    switch (provider) {
      case 'anthropic':
        // Format standard Anthropic (Claude 3, 4, Opus, Sonnet, Haiku, etc.)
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

      case 'amazon-titan':
        // Format Amazon Titan
        return {
          inputText: prompt,
          textGenerationConfig: {
            maxTokenCount: Math.min(this.maxTokens, modelInfo?.maxTokens || 3000),
            temperature: this.temperature,
            topP: this.topP
          }
        };

      case 'amazon-nova':
        // Format Amazon Nova (nouveau format)
        return {
          messages: [
            {
              role: "user",
              content: [
                {
                  text: prompt
                }
              ]
            }
          ],
          inferenceConfig: {
            maxTokens: Math.min(this.maxTokens, modelInfo?.maxTokens || 4096),
            temperature: this.temperature,
            topP: this.topP
          }
        };

      case 'meta':
        // Format Meta Llama
        return {
          prompt: prompt,
          max_gen_len: Math.min(this.maxTokens, modelInfo?.maxTokens || 2048),
          temperature: this.temperature,
          top_p: this.topP
        };

      case 'mistral':
        // Format Mistral
        return {
          prompt: prompt,
          max_tokens: Math.min(this.maxTokens, modelInfo?.maxTokens || 4096),
          temperature: this.temperature,
          top_p: this.topP
        };

      case 'cohere':
        // Format Cohere
        return {
          message: prompt,
          max_tokens: Math.min(this.maxTokens, modelInfo?.maxTokens || 4096),
          temperature: this.temperature,
          p: this.topP
        };

      default:
        // Fallback générique - essayer le format Anthropic qui est le plus commun
        console.warn(`⚠️ Provider non reconnu pour ${modelId}, utilisation du format Anthropic par défaut`);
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
    }
  }

  /**
   * Détecte automatiquement le provider d'un modèle
   */
  private detectProvider(modelId: string): string {
    if (modelId.startsWith('anthropic.')) return 'anthropic';
    if (modelId.startsWith('amazon.titan')) return 'amazon-titan';
    if (modelId.startsWith('amazon.nova')) return 'amazon-nova';
    if (modelId.startsWith('meta.')) return 'meta';
    if (modelId.startsWith('mistral.')) return 'mistral';
    if (modelId.startsWith('cohere.')) return 'cohere';
    if (modelId.startsWith('ai21.')) return 'ai21';
    if (modelId.startsWith('stability.')) return 'stability';

    // Fallback basé sur le nom du modèle
    const lowerModelId = modelId.toLowerCase();
    if (lowerModelId.includes('claude')) return 'anthropic';
    if (lowerModelId.includes('titan')) return 'amazon-titan';
    if (lowerModelId.includes('nova')) return 'amazon-nova';
    if (lowerModelId.includes('llama')) return 'meta';
    if (lowerModelId.includes('mistral')) return 'mistral';
    if (lowerModelId.includes('command')) return 'cohere';

    return 'unknown';
  }

  /**
   * Extrait la réponse selon le provider du modèle
   */
  private extractResponse(modelId: string, responseBody: Uint8Array): string {
    const responseText = new TextDecoder().decode(responseBody);
    const responseJson = JSON.parse(responseText);
    const provider = this.detectProvider(modelId);

    switch (provider) {
      case 'anthropic':
        // Format Anthropic (Claude 3, 4, Opus, etc.)
        if (responseJson.content && responseJson.content.length > 0) {
          return responseJson.content[0].text;
        }
        break;

      case 'amazon-titan':
        // Format Amazon Titan
        if (responseJson.results && responseJson.results.length > 0) {
          return responseJson.results[0].outputText;
        }
        break;

      case 'amazon-nova':
        // Format Amazon Nova
        if (responseJson.output && responseJson.output.message && responseJson.output.message.content) {
          return responseJson.output.message.content[0].text;
        }
        break;

      case 'meta':
        // Format Meta Llama
        if (responseJson.generation) {
          return responseJson.generation;
        }
        break;

      case 'mistral':
        // Format Mistral
        if (responseJson.outputs && responseJson.outputs.length > 0) {
          return responseJson.outputs[0].text;
        }
        break;

      case 'cohere':
        // Format Cohere
        if (responseJson.text) {
          return responseJson.text;
        }
        break;

      default:
        // Fallback générique - essayer plusieurs formats communs
        console.warn(`⚠️ Provider non reconnu pour ${modelId}, tentative d'extraction générique`);

        // Essayer le format Anthropic
        if (responseJson.content && responseJson.content.length > 0 && responseJson.content[0].text) {
          return responseJson.content[0].text;
        }

        // Essayer le format simple text
        if (responseJson.text) {
          return responseJson.text;
        }

        // Essayer le format generation
        if (responseJson.generation) {
          return responseJson.generation;
        }

        // Essayer le format results
        if (responseJson.results && responseJson.results.length > 0 && responseJson.results[0].outputText) {
          return responseJson.results[0].outputText;
        }
    }

    // Si aucun format n'a fonctionné, logger la réponse pour debug
    console.error('❌ Format de réponse non reconnu pour le modèle:', modelId);
    console.error('❌ Réponse reçue:', JSON.stringify(responseJson, null, 2));
    throw new Error(`Format de réponse non reconnu pour le modèle: ${modelId}. Voir les logs pour plus de détails.`);
  }


  /**
   * Vérifie si un modèle est supporté
   * @param modelId ID du modèle à vérifier
   * @returns true si le modèle est supporté
   */
  private isSupportedModel(modelId: string): boolean {
    const supportedPrefixes = [
      'anthropic.claude',
      'amazon.titan',
      'amazon.nova',
      'meta.llama',
      'mistral.',
      'cohere.'
    ];

    return supportedPrefixes.some(prefix => modelId.startsWith(prefix));
  }

  /**
   * Génère une narrative à partir d'un prompt (alias pour generateText)
   * @param prompt Le prompt à envoyer au modèle
   * @param modelId ID du modèle à utiliser (optionnel)
   * @returns Le texte généré
   */
  public async generateNarrative(prompt: string, modelId?: string): Promise<string> {
    // Validation du prompt
    if (!prompt || typeof prompt !== 'string' || prompt.trim() === '') {
      throw new Error('Prompt is required');
    }

    // Déléguer à generateText
    return this.generateText(prompt.trim(), modelId);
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