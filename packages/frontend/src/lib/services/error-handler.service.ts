import type { ApiError } from '$lib/types/api.types';
import { logger } from '$lib/utils/logger';
  import { _, t } from '$lib/i18n';;
import { get } from 'svelte/store';

/**
 * Types d'erreurs pour la gestion centralisée
 */
export type ErrorType = 'NETWORK_ERROR' | 'NOT_FOUND' | 'UNAUTHORIZED' | 'VALIDATION_ERROR' | 'SERVER_ERROR' | 'UNKNOWN_ERROR';

/**
 * Contexte d'erreur pour les stratégies de récupération
 */
export interface ErrorContext {
  retryCount: number;
  maxRetries: number;
  retryFunction: () => Promise<void>;
  businessPlanId?: string;
  tabType?: 'matrix' | 'roadmap' | 'swot';
  operation?: string;
}

/**
 * Stratégie de récupération d'erreur
 */
export interface ErrorRecoveryStrategy {
  canRetry: boolean;
  retryDelay: number;
  maxRetries: number;
  backoffMultiplier: number;
  fallbackAction?: (context: ErrorContext) => void;
  userMessage: string;
  actionLabel?: string;
}

/**
 * Erreur enrichie avec contexte
 */
export interface EnrichedError {
  type: ErrorType;
  message: string;
  originalError: any;
  context: Partial<ErrorContext>;
  timestamp: Date;
  canRetry: boolean;
  userMessage: string;
  actionLabel?: string;
}

/**
 * Service de gestion centralisée des erreurs
 */
export class ErrorHandlerService {
  private retryStrategies: Map<ErrorType, ErrorRecoveryStrategy> = new Map();

  constructor() {
    this.retryStrategies.set('NETWORK_ERROR', {
      canRetry: true,
      retryDelay: 1000,
      maxRetries: 3,
      backoffMultiplier: 2,
      userMessage: "Translation: domains.common.general.erreurDeConnexionVRifiezV",
      actionLabel: 'Réessayer'
    });

    this.retryStrategies.set('SERVER_ERROR', {
      canRetry: true,
      retryDelay: 2000,
      maxRetries: 2,
      backoffMultiplier: 1.5,
      userMessage: "Translation: domains.common.general.erreurDuServeurVeuillezRE",
      actionLabel: 'Réessayer'
    });

    this.retryStrategies.set('NOT_FOUND', {
      canRetry: false,
      retryDelay: 0,
      maxRetries: 0,
      backoffMultiplier: 1,
      userMessage: "Translation: domains.common.general.ressourceNonTrouvE",
      actionLabel: 'Créer',
      fallbackAction: (context: ErrorContext) => this.handleNotFoundFallback(context)
    });

    this.retryStrategies.set('UNAUTHORIZED', {
      canRetry: false,
      retryDelay: 0,
      maxRetries: 0,
      backoffMultiplier: 1,
      userMessage: 'Vous n\'êtes pas autorisé à effectuer cette action',
      fallbackAction: (context: ErrorContext) => this.handleUnauthorizedFallback(context)
    });

    this.retryStrategies.set('VALIDATION_ERROR', {
      canRetry: false,
      retryDelay: 0,
      maxRetries: 0,
      backoffMultiplier: 1,
      userMessage: 'Les données fournies ne sont pas valides'
    });

    this.retryStrategies.set('UNKNOWN_ERROR', {
      canRetry: true,
      retryDelay: 1500,
      maxRetries: 1,
      backoffMultiplier: 1,
      userMessage: 'Une erreur inattendue s\'est produite.',
      actionLabel: 'Réessayer'
    });
  }

  /**
   * Analyse une erreur et détermine son type
   */
  public analyzeError(error: any): ErrorType {
    if (!error) return 'UNKNOWN_ERROR';

    // Erreur API structurée
    if (error.statusCode !== undefined) {
      switch (error.statusCode) {
        case 404:
          return 'NOT_FOUND';
        case 401:
        case 403:
          return 'UNAUTHORIZED';
        case 400:
        case 422:
          return 'VALIDATION_ERROR';
        case 500:
        case 502:
        case 503:
        case 504:
          return 'SERVER_ERROR';
        case 0:
          return 'NETWORK_ERROR';
        default:
          return error.statusCode >= 500 ? 'SERVER_ERROR' : 'VALIDATION_ERROR';
      }
    }

    // Erreur avec code spécifique
    if (error.code) {
      switch (error.code) {
        case 'NETWORK_ERROR':
          return 'NETWORK_ERROR';
        case 'NOT_FOUND':
          return 'NOT_FOUND';
        case 'UNAUTHORIZED':
          return 'UNAUTHORIZED';
        case 'VALIDATION_ERROR':
          return 'VALIDATION_ERROR';
        case 'SERVER_ERROR':
          return 'SERVER_ERROR';
      }
    }

    // Erreur réseau
    if (error.name === 'NetworkError' || 
        error?.message?.includes('network') || 
        error?.message?.includes('fetch')) {
      return 'NETWORK_ERROR';
    }

    // Erreur HTTP avec status
    if (error.status !== undefined) {
      return this.analyzeError({ statusCode: error.status });
    }

    return 'UNKNOWN_ERROR';
  }

  /**
   * Obtient la stratégie par défaut
   */
  private getDefaultStrategy(): ErrorRecoveryStrategy {
    return {
      canRetry: false,
      retryDelay: 1000,
      maxRetries: 0,
      backoffMultiplier: 1,
      userMessage: 'Une erreur est survenue',
      actionLabel: 'OK'
    };
  }

  /**
   * Enrichit une erreur avec le contexte et les stratégies
   */
  public enrichError(error: any, context: Partial<ErrorContext> = {}): EnrichedError {
    const errorType = this.analyzeError(error);
    const strategy = this.retryStrategies.get(errorType) || this.getDefaultStrategy();
    
    // Vérifier si on peut encore réessayer
    const canRetry = strategy.canRetry && 
                     (context.retryCount === undefined || context.retryCount < (context.maxRetries || strategy.maxRetries));
    
    // Construire le message utilisateur personnalisé selon le contexte
    let userMessage = strategy.userMessage;
    
    // Personnaliser selon le type d'erreur et le contexte
    if (errorType === 'NOT_FOUND' && context.tabType) {
      const tabNames: Record<string, string> = {
        'matrix': 'matrice',
        'roadmap': 'roadmap',
        'swot': 'analyse SWOT'
      };
      const tabName = tabNames[context.tabType] || 'ressource';
      userMessage = `La ${tabName} n'a pas été trouvée`;
    } else if (errorType === 'NETWORK_ERROR') {
      userMessage = 'Erreur de connexion. Vérifiez votre connexion internet.';
    } else if (errorType === 'SERVER_ERROR') {
      userMessage = 'Erreur du serveur. Veuillez réessayer plus tard.';
    } else if (errorType === 'UNAUTHORIZED') {
      userMessage = 'Vous n\'êtes pas autorisé à effectuer cette action';
    } else if (errorType === 'VALIDATION_ERROR') {
      userMessage = 'Les données fournies ne sont pas valides';
    }
    
    // Ajouter l'opération au message si fournie
    if (context.operation) {
      userMessage += ` (Opération: ${context.operation})`;
    }
    
    return {
      type: errorType,
      message: error.message || 'Erreur inconnue',
      originalError: error,
      context,
      timestamp: new Date(),
      canRetry,
      userMessage,
      actionLabel: strategy.actionLabel
    };
  }

  /**
   * Gère une erreur selon sa stratégie
   */
  public async handleError(error: any, context: ErrorContext): Promise<boolean> {
    const errorType = this.analyzeError(error);
    const strategy = this.retryStrategies.get(errorType);
    
    if (!strategy) {
      logger.error("Error occurred");
      return false;
    }

    // Log de l'erreur pour le debugging
    this.logError(errorType, error, context);

    // Tentative de retry si possible
    if (strategy.canRetry && context.retryCount < strategy.maxRetries) {
      const delay = this.calculateRetryDelay(strategy, context.retryCount);
      await this.delay(delay);
      
      try {
        await context.retryFunction();
        return true;
      } catch (retryError) {
        // Incrémenter le compteur de retry et réessayer récursivement
        const newContext = { ...context, retryCount: context.retryCount + 1 };
        return this.handleError(retryError, newContext);
      }
    }

    // Exécuter l'action de fallback si disponible
    if (strategy.fallbackAction) {
      strategy.fallbackAction(context);
    }

    return false;
  }

  /**
   * Calcule le délai de retry avec backoff exponentiel
   */
  private calculateRetryDelay(strategy: ErrorRecoveryStrategy, retryCount: number): number {
    return strategy.retryDelay * Math.pow(strategy.backoffMultiplier, retryCount);
  }

  /**
   * Utilitaire pour attendre un délai
   */
  private delay(ms: number): Promise<void> {
    return new Promise(resolve => setTimeout(resolve, ms));
  }

  /**
   * Construit un message utilisateur contextualisé
   */
  private buildUserMessage(errorType: ErrorType, context: Partial<ErrorContext>): string {
    let message = 'Une erreur est survenue';
    
    const tabNames = {
      matrix: "Translation: domains.common.general.matriceDeSolutions",
      roadmap: 'roadmap',
      swot: 'analyse SWOT'
    };

    if (errorType === 'NOT_FOUND' && context.tabType) {
      message = `Aucune ${tabNames[context.tabType]} trouvée pour ce Business Plan.`;
    }

    if (context.operation) {
      message += ` (Opération: ${context.operation})`;
    }

    return message;
  }

  /**
   * Log structuré des erreurs
   */
  private logError(errorType: ErrorType, error: any, context: ErrorContext): void {
    logger.error(`ErrorHandler [${errorType}]`, error, {
      errorDetails: {
        message: error.message,
        code: error.code,
        statusCode: error.statusCode,
        stack: error.stack
      },
      context: {
        businessPlanId: context.businessPlanId,
        tabType: context.tabType,
        operation: context.operation,
        retryCount: context.retryCount,
        maxRetries: context.maxRetries
      },
      timestamp: new Date().toISOString()
    });
  }

  /**
   * Gestion du fallback pour les erreurs NOT_FOUND
   */
  private handleNotFoundFallback(context: ErrorContext): void {
    // Cette méthode sera étendue pour déclencher des actions spécifiques
    // comme la navigation vers la création d'une ressource
    // Log removed to reduce test output noise
    // logger.info("Fallback NOT_FOUND:", context);
  }

  /**
   * Gestion du fallback pour les erreurs UNAUTHORIZED
   */
  private handleUnauthorizedFallback(context: ErrorContext): void {
    // Cette méthode sera étendue pour déclencher la reconnexion
    logger.info("Fallback UNAUTHORIZED:", context);
  }

  /**
   * Obtient la stratégie pour un type d'erreur
   */
  public getStrategy(errorType: ErrorType): ErrorRecoveryStrategy | undefined {
    return this.retryStrategies.get(errorType);
  }

  /**
   * Met à jour une stratégie de récupération
   */
  public updateStrategy(errorType: ErrorType, strategy: Partial<ErrorRecoveryStrategy>): void {
    const currentStrategy = this.retryStrategies.get(errorType);
    if (currentStrategy) {
      this.retryStrategies.set(errorType, { ...currentStrategy, ...strategy });
    }
  }
}

// Instance singleton du service
export const errorHandlerService = new ErrorHandlerService();