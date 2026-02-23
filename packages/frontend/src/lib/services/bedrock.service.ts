import { apiService } from './api.service';
  import { _, t } from '$lib/i18n';;
import { get } from 'svelte/store';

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
  models: BedrockModel[];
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
    try {
      const response = await apiService.get<any>(
        `${BedrockService.BASE_URL}/models`
      );

      // L'API retourne: { success: true, data: { models: [...] }, timestamp: "..." }
      if (response && response.data && response.data.models) {
        return response.data.models;
      }

      // Vérifier si la réponse contient directement les modèles dans data
      if (response && response.data && Array.isArray(response.data)) {
        return response.data;
      }

      // Vérifier si la réponse est directement un tableau de modèles
      if (Array.isArray(response)) {
        return response;
      }

      // Vérifier le format legacy: { data: { models: [...] } }
      if (response && response.data && response.data.data && response.data.data.models) {
        return response.data.data.models;
      }

      // Pas de fallback - laisser l'erreur remonter avec plus d'informations
      throw new Error(`Format de réponse inattendu: ${JSON.stringify(response)}`);
    } catch (error) {
      // Améliorer la gestion d'erreur pour éviter les erreurs de propriétés undefined
      if (error && typeof error === 'object' && 'response' in error) {
        const axiosError = error as any;
        if (axiosError.response && axiosError.response.status) {
          throw new Error(`Erreur API ${axiosError.response.status}: ${axiosError.response.statusText || 'Erreur inconnue'}`);
        }
      }
      
      if (error instanceof Error) {
        throw error;
      }
      
      throw new Error(`Erreur lors du chargement des modèles: ${String(error)}`);
    }
  }



  /**
   * Retourne les informations d'un modèle spécifique
   */
  async getModelInfo(modelId: string): Promise<BedrockModel | undefined> {
    const models = await this.getAvailableModels();
    return models.find(model => model.id === modelId);
  }

  /**
   * Endpoint temporaire pour analyser la structure des modèles
   */
  async getModelsDebugInfo(): Promise<any> {
    const response = await apiService.get<any>(`${BedrockService.BASE_URL}/models/debug`);
    return response.data;
  }

  /**
   * Organise les modèles par provider et les trie par version
   */
  organizeModelsByProvider(models: BedrockModel[]): { [provider: string]: BedrockModel[] } {
    const organized: { [provider: string]: BedrockModel[] } = {};

    models.forEach(model => {
      if (!organized[model.provider]) {
        organized[model.provider] = [];
      }
      organized[model.provider].push(model);
    });

    // Trier chaque groupe par version (du plus récent au plus ancien)
    Object.keys(organized).forEach(provider => {
      organized[provider].sort((a, b) => {
        // Extraire les informations de version des IDs
        const versionA = this.extractVersionInfo(a.id);
        const versionB = this.extractVersionInfo(b.id);

        // Trier par version décroissante (plus récent en premier)
        if (versionA.major !== versionB.major) return versionB.major - versionA.major;
        if (versionA.minor !== versionB.minor) return versionB.minor - versionA.minor;
        if (versionA.patch !== versionB.patch) return versionB.patch - versionA.patch;

        // Si même version, trier par date (plus récent en premier)
        return versionB.date.localeCompare(versionA.date);
      });
    });

    return organized;
  }

  /**
   * Extrait les informations de version d'un ID de modèle
   */
  private extractVersionInfo(modelId: string): { major: number, minor: number, patch: number, date: string } {
    // Patterns pour différents formats de version
    const patterns = [
      // Claude: anthropic.claude-3-5-sonnet-20240620-v1:0
      /claude-(\d+)(?:-(\d+))?.*?-(\d{8})-v(\d+):(\d+)/,
      // Claude: anthropic.claude-3-opus-20240229-v1:0
      /claude-(\d+).*?-(\d{8})-v(\d+):(\d+)/,
      // Titan: amazon.titan-text-premier-v1:0
      /titan.*?-v(\d+):(\d+)/,
      // Nova: amazon.nova-pro-v1:0
      /nova.*?-v(\d+):(\d+)/,
      // Llama: meta.llama3-70b-instruct-v1:0
      /llama(\d+).*?-v(\d+):(\d+)/,
      // Mistral: mistral.mistral-7b-instruct-v0:2
      /mistral.*?-v(\d+):(\d+)/,
      // Cohere: cohere.command-r-plus-v1:0
      /command.*?-v(\d+):(\d+)/
    ];

    for (const pattern of patterns) {
      const match = modelId.match(pattern);
      if (match) {
        if (match[0].includes('claude')) {
          const major = parseInt(match[1]) || 0;
          const minor = parseInt(match[2]) || 0;
          const date = match[3] || '20240101';
          const patch = parseInt(match[4]) || 0;
          return { major, minor, patch, date };
        } else {
          const major = parseInt(match[1]) || 0;
          const minor = parseInt(match[2]) || 0;
          return { major, minor, patch: 0, date: '20240101' };
        }
      }
    }

    // Fallback pour les modèles non reconnus
    return { major: 0, minor: 0, patch: 0, date: '20240101' };
  }

  /**
   * Trouve le meilleur modèle par défaut (Claude 4.1 Opus si disponible)
   */
  findDefaultModel(models: BedrockModel[]): BedrockModel {
    // Ordre de préférence pour le modèle par défaut
    const preferredModels = [
      // Claude 4 Sonnet (priorité absolue - patterns spécifiques)
      /anthropic\.claude-4.*sonnet.*v1:0/i,
      /anthropic\.claude-sonnet-4.*v1:0/i,
      /anthropic\.claude-4-sonnet.*v1:0/i,
      // Claude 4 Sonnet (pattern général)
      /anthropic\.claude-4.*sonnet/i,
      // Claude 3.5 Sonnet (fallback si pas de Claude 4)
      /anthropic\.claude-3.*5.*sonnet/i,
      // Claude 3.5 Opus (si disponible)
      /anthropic\.claude-3.*5.*opus/i,
      // Claude 3 Opus
      /anthropic\.claude-3.*opus/i,
      // Claude 3 Sonnet
      /anthropic\.claude-3.*sonnet/i,
      // Claude 4 Opus (peut nécessiter inference profile)
      /anthropic\.claude-4.*opus/i,
      // Claude Opus 4.1 (nécessite inference profile - en dernier)
      /anthropic\.claude-opus-4-1.*v1:0/i,
      // Claude 4.1 Opus (variantes possibles)
      /anthropic\.claude-4.*1.*opus.*v1:0/i,
      // Claude 3 Haiku (fallback ultime)
      /anthropic\.claude-3.*haiku/i
    ];

    for (const pattern of preferredModels) {
      const found = models.find(model => pattern.test(model.id));
      if (found) {
        return found;
      }
    }

    // Si aucun Claude n'est trouvé, prendre le premier modèle disponible
    if (models.length > 0) {
      return models[0];
    }

    // Fallback ultime
    return {
      id: 'anthropic.claude-3-haiku-20240307-v1:0',
      name: 'Claude 3 Haiku',
      provider: 'Anthropic',
      description: "Translation: domains.common.general.modLeRapideEtEfficacePour",
      maxTokens: 4096,
      supportsStreaming: true
    };
  }
}

// Instance singleton du service
export const bedrockService = new BedrockService();