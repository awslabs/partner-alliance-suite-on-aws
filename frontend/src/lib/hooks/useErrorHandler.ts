import { writable, type Writable } from 'svelte/store';
import { errorHandlerService, type EnrichedError, type ErrorContext } from '$lib/services/error-handler.service';
import { logger } from '$lib/utils/logger';

/**
 * Options pour le hook useErrorHandler
 */
export interface UseErrorHandlerOptions {
  businessPlanId?: string;
  tabType?: 'matrix' | 'roadmap' | 'swot';
  operation?: string;
  maxRetries?: number;
  onRetrySuccess?: () => void;
  onRetryFailure?: (error: EnrichedError) => void;
  onFallback?: (error: EnrichedError) => void;
}

/**
 * État du gestionnaire d'erreurs
 */
export interface ErrorHandlerState {
  error: EnrichedError | null;
  isRetrying: boolean;
  retryCount: number;
}

/**
 * Hook composable pour la gestion d'erreurs
 */
export function useErrorHandler(initialOptions: UseErrorHandlerOptions = {}): any {
  // Options par défaut
  const options: UseErrorHandlerOptions = {
    maxRetries: 3,
    ...initialOptions
  };

  // État réactif
  const state: Writable<ErrorHandlerState> = writable({
    error: null,
    isRetrying: false,
    retryCount: 0
  });

  /**
   * Gère une erreur avec retry automatique
   */
  async function handleError(
    error: any, 
    retryFunction: () => Promise<void>,
    customOptions: Partial<UseErrorHandlerOptions> = {}
  ): Promise<boolean> {
    const mergedOptions = { ...options, ...customOptions };
    
    // Enrichir l'erreur
    const enrichedError = errorHandlerService.enrichError(error, {
      businessPlanId: mergedOptions.businessPlanId,
      tabType: mergedOptions.tabType,
      operation: mergedOptions.operation,
      retryCount: 0,
      maxRetries: mergedOptions.maxRetries || 3
    });

    // Mettre à jour l'état
    state.update(s => ({
      ...s,
      error: enrichedError,
      isRetrying: false,
      retryCount: 0
    }));

    // Construire le contexte pour le retry
    const context: ErrorContext = {
      retryCount: 0,
      maxRetries: mergedOptions.maxRetries || 3,
      retryFunction: async () => {
        state.update(s => ({ ...s, isRetrying: true }));
        try {
          await retryFunction();
          // Succès du retry
          state.update(s => ({ 
            ...s, 
            error: null, 
            isRetrying: false,
            retryCount: s.retryCount + 1
          }));
          mergedOptions?.onRetrySuccess?.();
        } catch (retryError) {
          state.update(s => ({ 
            ...s, 
            isRetrying: false,
            retryCount: s.retryCount + 1
          }));
          throw retryError;
        }
      },
      businessPlanId: mergedOptions.businessPlanId,
      tabType: mergedOptions.tabType,
      operation: mergedOptions.operation
    };

    try {
      const success = await errorHandlerService.handleError(error, context);
      
      if (!success) {
        // Échec définitif, déclencher le fallback
        mergedOptions?.onFallback?.(enrichedError);
      }
      
      return success;
    } catch (finalError) {
      // Échec final après tous les retries
      const finalEnrichedError = errorHandlerService.enrichError(finalError, {
        ...enrichedError.context,
        retryCount: context.retryCount
      });
      
      state.update(s => ({
        ...s,
        error: finalEnrichedError,
        isRetrying: false
      }));
      
      mergedOptions?.onRetryFailure?.(finalEnrichedError);
      return false;
    }
  }

  /**
   * Retry manuel déclenché par l'utilisateur
   */
  async function manualRetry(retryFunction: () => Promise<void>): Promise<void> {
    state.update(s => {
      if (!s.error) return s;
      
      return {
        ...s,
        isRetrying: true,
        retryCount: s.retryCount + 1
      };
    });

    try {
      await retryFunction();
      
      // Succès
      state.update(s => ({
        ...s,
        error: null,
        isRetrying: false
      }));
      
      options?.onRetrySuccess?.();
    } catch (error) {
      // Échec du retry manuel
      const enrichedError = errorHandlerService.enrichError(error, {
        businessPlanId: options.businessPlanId,
        tabType: options.tabType,
        operation: options.operation,
        retryCount: 0,
        maxRetries: 0
      });
      
      state.update(s => ({
        ...s,
        error: enrichedError,
        isRetrying: false
      }));
      
      options?.onRetryFailure?.(enrichedError);
      throw error;
    }
  }

  /**
   * Efface l'erreur courante
   */
  function clearError(): void {
    state.update(s => ({
      ...s,
      error: null,
      isRetrying: false
    }));
  }

  /**
   * Met à jour les options du gestionnaire
   */
  function updateOptions(newOptions: Partial<UseErrorHandlerOptions>): void {
    Object.assign(options, newOptions);
  }

  /**
   * Vérifie si une erreur peut être retryée
   */
  function canRetry(): boolean {
    const currentState = getCurrentState();
    return currentState?.error?.canRetry ?? false;
  }

  /**
   * Obtient l'état actuel de manière synchrone
   */
  function getCurrentState(): ErrorHandlerState {
    let currentState: ErrorHandlerState = {
      error: null,
      isRetrying: false,
      retryCount: 0
    };
    
    state.subscribe(s => {
      currentState = s;
    })();
    
    return currentState;
  }

  /**
   * Crée une fonction wrapper qui gère automatiquement les erreurs
   */
  function withErrorHandling<T extends any[], R>(
    fn: (...args: T) => Promise<R>,
    operation?: string
  ) {
    return async (...args: T): Promise<R | null> => {
      try {
        return await fn(...args);
      } catch (error) {
        const success = await handleError(
          error,
          async () => { await fn(...args); },
          { operation }
        );
        
        if (success) {
          return await fn(...args);
        }
        
        return null;
      }
    };
  }

  return {
    // État réactif
    state,
    
    // Actions
    handleError,
    manualRetry,
    clearError,
    updateOptions,
    
    // Utilitaires
    canRetry,
    getCurrentState,
    withErrorHandling
  };
}

/**
 * Hook spécialisé pour les erreurs de données d'onglets
 */
export function useTabErrorHandler(
  businessPlanId: string,
  tabType: 'matrix' | 'roadmap' | 'swot'
): any {
  return useErrorHandler({
    businessPlanId,
    tabType,
    maxRetries: 3,
    onRetrySuccess: () => {
      logger.info(`Retry successful for ${tabType} tab in business plan ${businessPlanId}`);
    },
    onRetryFailure: (error: any) => {
      logger.error(`Final retry failure for ${tabType} tab:`, error);
    }
  });
}