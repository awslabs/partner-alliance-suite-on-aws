import { apiService } from './api.service';
import { logger } from '$lib/utils/logger';

/**
 * Interface pour un modèle Bedrock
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
 * Interface pour la réponse de l'API des modèles
 */
export interface ModelsResponse {
  success: boolean;
  data: {
    models: BedrockModel[];
  };
  timestamp: string;
}

/**
 * Service pour gérer les modèles Bedrock
 */
export class BedrockService {
  private static readonly BASE_URL = '/narratives';

  /**
   * Récupère la liste des modèles disponibles
   */
  async getAvailableModels(): Promise<BedrockModel[]> {
    console.log('🔍 DEBUG - Récupération des modèles depuis:', `${BedrockService.BASE_URL}/models`);
    const response = await apiService.get<ModelsResponse>(
      `${BedrockService.BASE_URL}/models`
    );
    console.log('🔍 DEBUG - Réponse modèles reçue:', response.data);
    console.log('🔍 DEBUG - Structure response.data:', Object.keys(response.data));
    
    // Correction : l'API retourne directement {models: [...]} pas {data: {models: [...]}}
    if (response.data && response.data.models) {
      console.log('🔍 DEBUG - Modèles trouvés:', response.data.models.length);
      return response.data.models;
    }
    
    // Pas de fallback - laisser l'erreur remonter
    throw new Error(`Format de réponse inattendu: ${JSON.stringify(response.data)}`);
  }

  /**
   * Retourne une liste de modèles par défaut en cas d'erreur
   */
  private getFallbackModels(): BedrockModel[] {
    return [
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
      }
    ];
  }

  /**
   * Retourne les informations d'un modèle spécifique
   */
  async getModelInfo(modelId: string): Promise<BedrockModel | undefined> {
    const models = await this.getAvailableModels();
    return models.find(model => model.id === modelId);
  }

  /**
   * Retourne le modèle par défaut
   */
  getDefaultModel(): BedrockModel {
    return {
      id: 'anthropic.claude-3-haiku-20240307-v1:0',
      name: 'Claude 3 Haiku',
      provider: 'Anthropic',
      description: 'Modèle rapide et efficace pour les tâches courantes',
      maxTokens: 4096,
      supportsStreaming: true
    };
  }
}

// Instance singleton du service
export const bedrockService = new BedrockService();