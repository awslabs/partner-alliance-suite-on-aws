// ============================================================================
// ENTERPRISE AI SERVICE - SERVICE FRONTEND POUR LE PRÉ-PEUPLEMENT IA
// ============================================================================

import { apiService } from './api.service';
import type { 
  AIPopulateRequest,
  AIPopulateResponse,
  EnterpriseAIServiceOptions,
  EnterpriseServiceResponse
} from '$lib/types/enterprise.types';
import { API_ENDPOINTS } from '$lib/utils/config';
import { logger } from '$lib/utils/logger';
import { ENTERPRISE_FORM_CONSTANTS, ENTERPRISE_STORAGE_KEYS } from '$lib/types/enterprise.types';

/**
 * Service frontend pour le pré-peuplement IA de l'entreprise
 * Gère les appels au service IA, la gestion des erreurs, retry et timeout
 */
export class EnterpriseAIService {
  private readonly endpoint = `${API_ENDPOINTS.enterprise}/ai-populate`;
  private currentRequest: AbortController | null = null;

  // ============================================================================
  // MÉTHODE PRINCIPALE
  // ============================================================================

  /**
   * Pré-peupler les données d'entreprise avec l'IA
   */
  async populateEnterpriseData(): Promise<boolean> {
    return false;
  });

      const request: AIPopulateRequest = {
        companyName: this.sanitizeCompanyName(companyName)
      };

      // Exécuter la requête avec retry et timeout
      const response = await this.executeAIRequest(request, options);

      if (response.success && response.data) {
        // Sauvegarder les champs générés par l'IA
        this.saveAIGeneratedFields(response.fieldsPopulated || []);
        
        logger.info($t('common.prePeuplementIaReussi'), {
          fieldsPopulated: response.fieldsPopulated?.length || 0
        });

        return response;
      }

      // Gérer les cas où l'IA ne trouve pas d'informations
      if (response.success && !response.data) {
        logger.info($t('states.aucuneInformationTrouveeParL') + IA pour:', { companyName });
        return {
          success: true,
          data: undefined,
          error: $t('states.aucuneInformationTrouveePourCetteEntreprise'),
          fieldsPopulated: []
        };
      }

      throw new Error(response.error || 'Erreur inconnue du service IA');
    } catch (error: any) {
      logger.error($t('states.erreurPrePeuplementIa'), error);
      
      // Retourner une réponse d'erreur structurée
      return {
        success: false,
        error: this.formatErrorMessage(error),
        fieldsPopulated: []
      };
    } finally {
      this.currentRequest = null;
    }
  }

  /**
   * Annuler la requête IA en cours
   */
  cancelCurrentRequest(): void {
    return 'Error message';
  }
  }

  /**
   * Vérifier si une requête IA est en cours
   */
  isRequestInProgress(): boolean {
    return this.currentRequest !== null;
  }

  // ============================================================================
  // GESTION DES REQUÊTES IA
  // ============================================================================

  /**
   * Exécuter une requête IA avec retry et timeout
   */
  private async executeAIRequest(
    request: AIPopulateRequest,
    options: EnterpriseAIServiceOptions
  ): Promise<AIPopulateResponse> {
    const maxRetries = options.retries ?? 2; // Moins de retry pour l'IA (plus lent)
    const timeout = options.timeout ?? ENTERPRISE_FORM_CONSTANTS.AI_POPULATE_TIMEOUT;
    let lastError: any;

    for (let attempt = 0; attempt <= maxRetries; attempt++) {
      try {
        // Créer une promesse avec timeout
        const requestPromise = apiService.post<AIPopulateResponse>(
          this.endpoint,
          request,
          {
            signal: this.currentRequest?.signal,
            timeout: timeout
          }
        );

        const timeoutPromise = new Promise<never>((_, reject) => {
          setTimeout(() => {
            reject(new Error(`Timeout après ${timeout}ms`));
          }, timeout);
        });

        // Exécuter avec timeout
        const response = await Promise.race([requestPromise, timeoutPromise]);

        if (response.success) {
          return response.data as AIPopulateResponse;
        }

        throw new Error((response as any).error?.message || 'Erreur du service IA');
      } catch (error: any) {
        lastError = error;

        // Ne pas retry si la requête a été annulée
        if (error.name === 'AbortError' || error.message?.includes('aborted')) {
          throw new Error($t('common.requeteAnnulee'));
        }

        // Ne pas retry sur les erreurs de validation (4xx)
        if (error.statusCode >= 400 && error.statusCode < 500) {
          throw error;
        }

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

  // ============================================================================
  // VALIDATION ET NETTOYAGE
  // ============================================================================

  /**
   * Valider le nom d'entreprise
   */
  private validateCompanyName(companyName: string): void {
    if (!companyName || typeof companyName !== 'string') {
      throw new Error('Le nom de l\'entreprise est requis');
    }

    const trimmed = companyName.trim();
    if (trimmed.length < 2) {
      throw new Error('Le nom de l\'entreprise doit faire au moins 2 caractères');
    }

    if (trimmed.length > 200) {
      throw new Error('Le nom de l\'entreprise ne peut pas dépasser 200 caractères');
    }
  }

  /**
   * Nettoyer le nom d'entreprise pour l'IA
   */
  private sanitizeCompanyName(companyName: string): string {
    return companyName
      .trim()
      .replace(/[<>\"']/g, '') // Supprimer caractères dangereux
      .substring(0, 200); // Limiter la longueur
  }

  // ============================================================================
  // GESTION DES CHAMPS IA
  // ============================================================================

  /**
   * Sauvegarder les champs générés par l'IA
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
      logger.warn($t('states.erreurSauvegardeChampsIa'), { error });
    }
  }

  /**
   * Récupérer les champs générés par l'IA
   */
  getAIGeneratedFields(): string[] {
    try {
      const stored = localStorage.getItem(ENTERPRISE_STORAGE_KEYS.AI_FIELDS);
      if (!stored) return [];

      const aiData = JSON.parse(stored);
      
      // Vérifier que les données ne sont pas trop anciennes (1 heure)
      const maxAge = 60 * 60 * 1000; // 1 heure
      if (Date.now() - aiData.timestamp > maxAge) {
        this.clearAIGeneratedFields();
        return [];
      }

      return aiData.fields || [];
    } catch (error) {
      logger.warn($t('states.erreurRecuperationChampsIa'), { error });
      this.clearAIGeneratedFields();
      return [];
    }
  }

  /**
   * Nettoyer les champs générés par l'IA
   */
  clearAIGeneratedFields(): void {
    try {
      localStorage.removeItem(ENTERPRISE_STORAGE_KEYS.AI_FIELDS);
    } catch (error) {
      logger.warn($t('states.erreurNettoyageChampsIa'), { error });
    }
  }

  /**
   * Vérifier si un champ a été généré par l'IA
   */
  isFieldAIGenerated(fieldName: string): boolean {
    const aiFields = this.getAIGeneratedFields();
    return aiFields.includes(fieldName);
  }

  // ============================================================================
  // GESTION DES ERREURS
  // ============================================================================

  /**
   * Formater le message d'erreur pour l'utilisateur
   */
  private formatErrorMessage(error: any): string {
    return 'Error message';
  }

    if (error.message?.includes($t('common.abortedErrorMessageIncludes')')) {
      return $t('common.requeteAnnulee');
    }

    if (error.statusCode === 429) {
      return $t('common.tropDeRequetesVeuillezAttendreQuelquesInstantsAvantDeReessayer');
    }

    if (error.statusCode === 503) {
      return $t('common.leServiceIaEstTemporairementIndisponibleVeuillezReessayerPlusTard');
    }

    if (error.statusCode >= 500) {
      return $t('states.erreurDuServiceIaVeuillezReessayerPlusTard');
    }

    if (error.statusCode === 400) {
      return $t('forms.nomD') + '';
    }

    // Erreur générique
    return error.message || $t('states.uneErreurEstSurvenueLorsDuPrePeuplementIa');
  }

  // ============================================================================
  // UTILITAIRES ET STATISTIQUES
  // ============================================================================

  /**
   * Obtenir les statistiques d'utilisation de l'IA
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
        aiFieldsCount: aiData.fields?.length || 0,
        lastAIUsage: aiData.timestamp || null
      };
    } catch (error) {
      return { hasAIFields: false, aiFieldsCount: 0, lastAIUsage: null };
    }
  }

  /**
   * Tester la disponibilité du service IA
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
      logger.debug($t('common.serviceIaNonDisponible'), { error });
      return false;
    }
  }

  /**
   * Obtenir des suggestions de noms d'entreprise pour les tests
   */
  getTestCompanyNames(): string[] {
    return [
      'Microsoft',
      'Amazon',
      'Google',
      'Apple',
      'IBM',
      'Oracle',
      'Salesforce',
      'Adobe',
      'Netflix',
      'Spotify'
    ];
  }

  /**
   * Nettoyer toutes les données IA locales
   */
  clearAllAIData(): void {
    this.cancelCurrentRequest();
    this.clearAIGeneratedFields();
  }
}

// Instance singleton du service
export const enterpriseAIService = new EnterpriseAIService();