/**
 * Service IA pour l'auto-complétion des données d'entreprise
 * 
 * Ce service utilise l'IA pour suggérer et pré-remplir automatiquement
 * les champs du formulaire d'entreprise basé sur le nom de l'entreprise.
 */

import { apiService } from './api.service';
import { logger } from '$lib/utils/logger';
import { _, translate, t } from '$lib/i18n';;
import { get } from 'svelte/store';

// Types pour les requêtes et réponses IA
export interface AIPopulateRequest {
  companyName: string;
  fields?: string[];
  context?: Record<string, any>;
}

export interface AIPopulateResponse {
  success: boolean;
  data?: {
    name?: string;
    description?: string;
    industry?: string;
    size?: string;
    location?: string;
    website?: string;
    [key: string]: any;
  };
  error?: string;
  confidence?: number;
}

export interface EnterpriseAIServiceOptions {
  timeout?: number;
  retries?: number;
  forceRefresh?: boolean;
}

// Constantes pour la configuration
const ENTERPRISE_FORM_CONSTANTS = {
  AI_POPULATE_TIMEOUT: 15000, // 15 secondes pour l'IA
  MAX_RETRIES: 2,
  CACHE_DURATION: 24 * 60 * 60 * 1000 // 24 heures
};

const ENTERPRISE_STORAGE_KEYS = {
  AI_FIELDS: 'enterprise_ai_fields',
  AI_CACHE: 'enterprise_ai_cache'
};

/**
 * Service principal pour l'IA d'entreprise
 */
export class EnterpriseAIService {
  private endpoint = '/api/enterprise/ai-populate';
  private currentRequest: AbortController | null = null;

  /**
   * Peuple automatiquement les données d'entreprise via IA
   */
  async populateEnterpriseData(
    companyName: string,
    options: EnterpriseAIServiceOptions = {}
  ): Promise<AIPopulateResponse> {
    try {
      // Validation du nom d'entreprise
      this.validateCompanyName(companyName);

      // Annuler la requête précédente si elle existe
      this.cancelCurrentRequest();

      // Créer un nouveau contrôleur d'abort
      this.currentRequest = new AbortController();

      // Préparer la requête
      const request: AIPopulateRequest = {
        companyName: this.sanitizeCompanyName(companyName),
        fields: ['name', 'description', 'industry', 'size', 'location', 'website']
      };

      // Exécuter la requête avec retry
      const response = await this.executeAIRequest(request, options);

      // Sauvegarder les champs générés par IA
      if (response.success && response.data) {
        const generatedFields = Object.keys(response.data);
        this.saveAIGeneratedFields(generatedFields);
      }

      return response;

    } catch (error: any) {
      logger.error(translate('states.erreurServiceIA'), error);
      
      return {
        success: false,
        error: this.formatErrorMessage(error)
      };
    } finally {
      this.currentRequest = null;
    }
  }

  /**
   * Annule la requête IA en cours
   */
  cancelCurrentRequest(): void {
    if (this.currentRequest) {
      this.currentRequest.abort();
      this.currentRequest = null;
      logger.debug('Requête IA annulée');
    }
  }

  /**
   * Exécute la requête IA avec retry et timeout
   */
  private async executeAIRequest(
    request: AIPopulateRequest,
    options: EnterpriseAIServiceOptions
  ): Promise<AIPopulateResponse> {
    const maxRetries = options?.retries ?? ENTERPRISE_FORM_CONSTANTS.MAX_RETRIES;
    const timeout = options?.timeout ?? ENTERPRISE_FORM_CONSTANTS.AI_POPULATE_TIMEOUT;
    let lastError: any;

    for (let attempt: number = 0; attempt <= maxRetries; attempt++) {
      try {
        // Créer une promesse avec timeout
        const requestPromise = apiService.post<AIPopulateResponse>(
          this.endpoint,
          request,
          {
            signal: this?.currentRequest?.signal,
            timeout: timeout
          }
        );

        // Ajouter un timeout personnalisé
        const timeoutPromise = new Promise<never>((_, reject) => {
          setTimeout(() => {
            reject(new Error(`Timeout après ${timeout}ms`));
          }, timeout);
        });

        // Course entre la requête et le timeout
        const response = await Promise.race([requestPromise, timeoutPromise]);
        
        logger.debug('Réponse IA reçue:', { 
          success: response.success, 
          hasData: !!response.data,
          attempt: attempt + 1 
        });

        return response;

      } catch (error: any) {
        lastError = error;

        // Si c'est une annulation, ne pas retry
        if (error.name === 'AbortError' || error?.message.includes('aborted')) {
          throw new Error(translate('common.requeteAnnulee'));
        }

        logger.warn(`Tentative IA ${attempt + 1}/${maxRetries + 1} échouée:`, error);

        // Dernier essai
        if (attempt === maxRetries) {
          break;
        }

        // Attendre avant le retry (délai plus long pour l'IA)
        const delay = Math.pow(2, attempt) * 2000; // 2s, 4s, 8s
        await new Promise(resolve => setTimeout(resolve, delay));

        logger.debug(`Retry IA ${attempt + 1}/${maxRetries} après ${delay}ms`);
      }
    }

    throw lastError;
  }

  /**
   * Valide le nom d'entreprise
   */
  private validateCompanyName(companyName: string): void {
    if (!companyName || typeof companyName !== 'string') {
      throw new Error('Le nom de l\'entreprise est requis');
    }

    const trimmed = companyName.trim();
    if (trimmed.length < 2) {
      throw new Error('Le nom de l\'entreprise doit contenir au moins 2 caractères');
    }

    if (trimmed.length > 200) {
      throw new Error('Le nom de l\'entreprise ne peut pas dépasser 200 caractères');
    }
  }

  /**
   * Nettoie et normalise le nom d'entreprise
   */
  private sanitizeCompanyName(companyName: string): string {
    return companyName
      .trim()
      .replace(/\s+/g, ' ') // Normaliser les espaces
      .replace(/[^\w\s\-&.,()]/g, ''); // Garder seulement les caractères sûrs
  }

  /**
   * Sauvegarde les champs générés par IA
   */
  private saveAIGeneratedFields(fields: string[]): void {
    try {
      const aiData = {
        fields,
        timestamp: Date.now()
      };

      localStorage.setItem(
        ENTERPRISE_STORAGE_KEYS.AI_FIELDS,
        JSON.stringify(aiData)
      );
    } catch (error) {
      logger.warn(translate('states.erreurSauvegardeChampsIa'), { error });
    }
  }

  /**
   * Récupère les champs générés par IA
   */
  getAIGeneratedFields(): string[] {
    try {
      const stored = localStorage.getItem(ENTERPRISE_STORAGE_KEYS.AI_FIELDS);
      if (!stored) return [];

      const aiData = JSON.parse(stored);
      
      // Vérifier l'âge des données (24h max)
      const maxAge = ENTERPRISE_FORM_CONSTANTS.CACHE_DURATION;
      if (Date.now() - aiData.timestamp > maxAge) {
        this.clearAIGeneratedFields();
        return [];
      }

      return aiData.fields || [];
    } catch (error) {
      logger.warn(translate('states.erreurRecuperationChampsIa'), { error });
      this.clearAIGeneratedFields();
      return [];
    }
  }

  /**
   * Efface les champs générés par IA
   */
  clearAIGeneratedFields(): void {
    try {
      localStorage.removeItem(ENTERPRISE_STORAGE_KEYS.AI_FIELDS);
    } catch (error) {
      logger.warn(translate('states.erreurNettoyageChampsIa'), { error });
    }
  }

  /**
   * Vérifie si un champ a été généré par IA
   */
  isFieldAIGenerated(fieldName: string): boolean {
    const aiFields = this.getAIGeneratedFields();
    return aiFields.includes(fieldName);
  }

  /**
   * Formate les messages d'erreur pour l'utilisateur
   */
  private formatErrorMessage(error: any): string {
    // Erreurs d'annulation
    if (error?.message?.includes(translate('common.abortedErrorMessageIncludes'))) {
      return translate('common.requeteAnnulee');
    }

    // Erreurs de rate limiting
    if (error.statusCode === 429) {
      return translate('common.tropDeRequetesVeuillezAttendreQuelquesInstantsAvantDeReessayer');
    }

    // Erreurs de service
    if (error.statusCode === 503) {
      return translate('common.leServiceIaEstTemporairementIndisponibleVeuillezReessayerPlusTard');
    }

    // Erreurs serveur
    if (error.statusCode >= 500) {
      return translate('states.erreurDuServiceIaVeuillezReessayerPlusTard');
    }

    // Erreurs de validation
    if (error.statusCode === 400) {
      return translate('forms.nomDEntrepriseInvalide');
    }

    // Erreur générique
    return error.message || translate('states.erreurInconnueServiceIA');
  }

  /**
   * Obtient les statistiques d'utilisation de l'IA
   */
  getAIUsageStats(): {
    hasAIFields: boolean;
    aiFieldsCount: number;
    lastAIUsage: number | null;
  } {
    try {
      const stored = localStorage.getItem(ENTERPRISE_STORAGE_KEYS.AI_FIELDS);
      if (!stored) {
        return { hasAIFields: false, aiFieldsCount: 0, lastAIUsage: null };
      }

      const aiData = JSON.parse(stored);
      return {
        hasAIFields: true,
        aiFieldsCount: aiData?.fields.length || 0,
        lastAIUsage: aiData.timestamp || null
      };
    } catch (error) {
      return { hasAIFields: false, aiFieldsCount: 0, lastAIUsage: null };
    }
  }

  /**
   * Teste la disponibilité du service IA
   */
  async testAIServiceAvailability(): Promise<boolean> {
    try {
      // Utiliser un nom d'entreprise de test
      const testResponse = await this.populateEnterpriseData('Test Company', {
        timeout: 5000,
        retries: 0
      });

      return testResponse.success;
    } catch (error) {
      logger.debug(translate('common.serviceIaNonDisponible'), { error });
      return false;
    }
  }

  /**
   * Obtient une liste de noms d'entreprises de test
   */
  getTestCompanyNames(): string[] {
    return [
      'Microsoft Corporation',
      'Amazon Web Services',
      'Google LLC',
      'Apple Inc.',
      'Meta Platforms',
      'Tesla Inc.',
      'Netflix Inc.',
      'Salesforce Inc.'
    ];
  }

  /**
   * Efface toutes les données IA
   */
  clearAllAIData(): void {
    this.cancelCurrentRequest();
    this.clearAIGeneratedFields();
    logger.debug("Translation: domains.common.general.toutesLesDonnEsIaEffacEs");
  }
}

// Instance singleton du service
export const enterpriseAIService = new EnterpriseAIService();