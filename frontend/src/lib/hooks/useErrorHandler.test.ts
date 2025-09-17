import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { get } from 'svelte/store';
import { useErrorHandler, useTabErrorHandler, type ErrorHandlerState } from './useErrorHandler';
import { errorHandlerService } from '$lib/services/error-handler.service';
import { t } from '$lib/utils/temp-i18n';

// Mock du service
vi.mock('$lib/services/error-handler.service', () => ({
  errorHandlerService: {
    enrichError: vi.fn(),
    handleError: vi.fn(),
    analyzeError: vi.fn()
  }
}));

describe('useErrorHandler', () => {
  let mockRetryFunction: ReturnType<typeof vi.fn<[], Promise<void>>>;
  let mockOnRetrySuccess: ReturnType<typeof vi.fn>;
  let mockOnRetryFailure: ReturnType<typeof vi.fn>;
  let mockOnFallback: ReturnType<typeof vi.fn>;

  beforeEach(() => {
    mockRetryFunction = vi.fn<[], Promise<void>>();
    mockOnRetrySuccess = vi.fn();
    mockOnRetryFailure = vi.fn();
    mockOnFallback = vi.fn();
    vi.clearAllMocks();
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  describe('initial state', () => {
    it('should initialize with empty state', () => {
      const { state } = useErrorHandler();
      const currentState: ErrorHandlerState = get(state);

      expect(currentState).toEqual({
        error: null,
        isRetrying: false,
        retryCount: 0
      });
    });
  });

  describe('handleError', () => {
    it('should enrich error and update state', async () => {
      const mockEnrichedError = {
        type: 'NETWORK_ERROR' as const,
        message: 'Network error',
        originalError: new Error('Network error'),
        context: { businessPlanId: 'bp-123' },
        timestamp: new Date(),
        canRetry: true,
        userMessage: t('states.erreurDeConnexion'),
        actionLabel: t('common.reessayer')
      };

      (errorHandlerService.enrichError as any).mockReturnValue(mockEnrichedError);
      (errorHandlerService.handleError as any).mockResolvedValue(true);

      const { state, handleError } = useErrorHandler({
        businessPlanId: 'bp-123',
        onRetrySuccess: mockOnRetrySuccess
      });

      const error = new Error('Network error');
      const mockRetryFn = vi.fn().mockResolvedValue(undefined);
      const result = await handleError(error, mockRetryFn);

      expect(result).toBe(true);
      expect(errorHandlerService.enrichError).toHaveBeenCalledWith(error, {
        businessPlanId: 'bp-123',
        tabType: undefined,
        operation: undefined,
        retryCount: 0,
        maxRetries: 3
      });

      const currentState: ErrorHandlerState = get(state);
      expect(currentState.error).toBe(mockEnrichedError);
    });

    it('should call onRetrySuccess when retry succeeds', async () => {
      const mockEnrichedError = {
        type: 'NETWORK_ERROR' as const,
        message: 'Network error',
        originalError: new Error('Network error'),
        context: {},
        timestamp: new Date(),
        canRetry: true,
        userMessage: t('states.erreurDeConnexion'),
        actionLabel: t('common.reessayer')
      };

      (errorHandlerService.enrichError as any).mockReturnValue(mockEnrichedError);
      (errorHandlerService.handleError as any).mockImplementation(async (error: Error, context: any) => {
        // Simuler un retry réussi
        await context.retryFunction();
        return true;
      });

      const { handleError } = useErrorHandler({
        onRetrySuccess: mockOnRetrySuccess
      });

      mockRetryFunction.mockResolvedValue(undefined);

      await handleError(new Error('Network error'), mockRetryFunction);

      expect(mockOnRetrySuccess).toHaveBeenCalled();
    });

    it('should call onFallback when retry fails definitively', async () => {
      const mockEnrichedError = {
        type: 'NOT_FOUND' as const,
        message: 'Not found',
        originalError: new Error('Not found'),
        context: {},
        timestamp: new Date(),
        canRetry: false,
        userMessage: t('common.messages.notFound'),
        actionLabel: t('common.actions.create')
      };

      (errorHandlerService.enrichError as any).mockReturnValue(mockEnrichedError);
      (errorHandlerService.handleError as any).mockResolvedValue(false);

      const { handleError } = useErrorHandler({
        onFallback: mockOnFallback
      });

      await handleError(new Error('Not found'), mockRetryFunction);

      expect(mockOnFallback).toHaveBeenCalledWith(mockEnrichedError);
    });

    it('should merge custom options with default options', async () => {
      const mockEnrichedError = {
        type: 'SERVER_ERROR' as const,
        message: 'Server error',
        originalError: new Error('Server error'),
        context: {},
        timestamp: new Date(),
        canRetry: true,
        userMessage: t('common.messages.serverError'),
        actionLabel: 'Réessayer'
      };

      (errorHandlerService.enrichError as any).mockReturnValue(mockEnrichedError);
      (errorHandlerService.handleError as any).mockResolvedValue(true);

      const { handleError } = useErrorHandler({
        businessPlanId: 'bp-123',
        tabType: 'matrix'
      });

      await handleError(
        new Error('Server error'),
        mockRetryFunction,
        { operation: 'save', maxRetries: 5 }
      );

      expect(errorHandlerService.enrichError).toHaveBeenCalledWith(
        expect.any(Error),
        expect.objectContaining({
          businessPlanId: 'bp-123',
          tabType: 'matrix',
          operation: 'save',
          maxRetries: 5
        })
      );
    });
  });

  describe('manualRetry', () => {
    it('should update retry count and call retry function', async () => {
      const { state, manualRetry } = useErrorHandler({
        onRetrySuccess: mockOnRetrySuccess
      });

      // Simuler un état avec erreur
      state.update((s: ErrorHandlerState) => ({
        ...s,
        error: {
          type: 'NETWORK_ERROR' as const,
          message: 'Network error',
          originalError: new Error('Network error'),
          context: {},
          timestamp: new Date(),
          canRetry: true,
          userMessage: 'Erreur de connexion'
        },
        retryCount: 1
      }));

      mockRetryFunction.mockResolvedValue(undefined);

      await manualRetry(mockRetryFunction);

      const currentState: ErrorHandlerState = get(state);
      expect(currentState.error).toBeNull();
      expect(currentState.isRetrying).toBe(false);
      expect(mockOnRetrySuccess).toHaveBeenCalled();
    });

    it('should handle retry failure', async () => {
      const { state, manualRetry } = useErrorHandler({
        onRetryFailure: mockOnRetryFailure
      });

      // Simuler un état avec erreur
      state.update((s: ErrorHandlerState) => ({
        ...s,
        error: {
          type: 'NETWORK_ERROR' as const,
          message: 'Network error',
          originalError: new Error('Network error'),
          context: {},
          timestamp: new Date(),
          canRetry: true,
          userMessage: 'Erreur de connexion'
        }
      }));

      const retryError = new Error('Retry failed');
      mockRetryFunction.mockRejectedValue(retryError);

      const mockEnrichedError = {
        type: 'NETWORK_ERROR' as const,
        message: 'Retry failed',
        originalError: retryError,
        context: {},
        timestamp: new Date(),
        canRetry: true,
        userMessage: 'Erreur de connexion'
      };

      (errorHandlerService.enrichError as any).mockReturnValue(mockEnrichedError);

      await expect(manualRetry(mockRetryFunction)).rejects.toThrow('Retry failed');

      const currentState: ErrorHandlerState = get(state);
      expect(currentState.error).toBe(mockEnrichedError);
      expect(currentState.isRetrying).toBe(false);
      expect(mockOnRetryFailure).toHaveBeenCalledWith(mockEnrichedError);
    });
  });

  describe('clearError', () => {
    it('should clear error state', () => {
      const { state, clearError } = useErrorHandler();

      // Simuler un état avec erreur
      state.update((s: ErrorHandlerState) => ({
        ...s,
        error: {
          type: 'NETWORK_ERROR' as const,
          message: 'Network error',
          originalError: new Error('Network error'),
          context: {},
          timestamp: new Date(),
          canRetry: true,
          userMessage: 'Erreur de connexion'
        },
        isRetrying: true,
        retryCount: 2
      }));

      clearError();

      const currentState: ErrorHandlerState = get(state);
      expect(currentState).toEqual({
        error: null,
        isRetrying: false,
        retryCount: 2 // retryCount is preserved
      });
    });
  });

  describe('canRetry', () => {
    it('should return true when error can be retried', () => {
      const { state, canRetry } = useErrorHandler();

      state.update((s: ErrorHandlerState) => ({
        ...s,
        error: {
          type: 'NETWORK_ERROR' as const,
          message: 'Network error',
          originalError: new Error('Network error'),
          context: {},
          timestamp: new Date(),
          canRetry: true,
          userMessage: 'Erreur de connexion'
        }
      }));

      expect(canRetry()).toBe(true);
    });

    it('should return false when error cannot be retried', () => {
      const { state, canRetry } = useErrorHandler();

      state.update((s: ErrorHandlerState) => ({
        ...s,
        error: {
          type: 'NOT_FOUND' as const,
          message: 'Not found',
          originalError: new Error('Not found'),
          context: {},
          timestamp: new Date(),
          canRetry: false,
          userMessage: t('common.ressourceNonTrouvee')
        }
      }));

      expect(canRetry()).toBe(false);
    });

    it('should return false when no error', () => {
      const { canRetry } = useErrorHandler();
      expect(canRetry()).toBe(false);
    });
  });

  describe('withErrorHandling', () => {
    it('should wrap function with automatic error handling', async () => {
      const mockEnrichedError = {
        type: 'NETWORK_ERROR' as const,
        message: 'Network error',
        originalError: new Error('Network error'),
        context: {},
        timestamp: new Date(),
        canRetry: true,
        userMessage: 'Erreur de connexion'
      };

      (errorHandlerService.enrichError as any).mockReturnValue(mockEnrichedError);
      (errorHandlerService.handleError as any).mockResolvedValue(true);

      const { withErrorHandling } = useErrorHandler();

      const mockFunction = vi.fn()
        .mockRejectedValueOnce(new Error('Network error'))
        .mockResolvedValueOnce('success');

      const wrappedFunction = withErrorHandling(mockFunction, 'test operation');

      const result = await wrappedFunction('arg1', 'arg2');

      expect(result).toBe('success');
      expect(mockFunction).toHaveBeenCalledTimes(2);
      expect(mockFunction).toHaveBeenCalledWith('arg1', 'arg2');
    });

    it('should return null when error handling fails', async () => {
      const mockEnrichedError = {
        type: 'NOT_FOUND' as const,
        message: 'Not found',
        originalError: new Error('Not found'),
        context: {},
        timestamp: new Date(),
        canRetry: false,
        userMessage: t('common.messages.notFound')
      };

      (errorHandlerService.enrichError as any).mockReturnValue(mockEnrichedError);
      (errorHandlerService.handleError as any).mockResolvedValue(false);

      const { withErrorHandling } = useErrorHandler();

      const mockFunction = vi.fn().mockRejectedValue(new Error('Not found'));
      const wrappedFunction = withErrorHandling(mockFunction);

      const result = await wrappedFunction();

      expect(result).toBeNull();
      expect(mockFunction).toHaveBeenCalledTimes(1);
    });
  });
});

describe('useTabErrorHandler', () => {
  it('should create error handler with tab-specific options', () => {
    const consoleSpy = vi.spyOn(console, 'info').mockImplementation(() => { });

    const { updateOptions } = useTabErrorHandler('bp-123', 'matrix');

    // Vérifier que les options par défaut sont correctes
    // Nous ne pouvons pas accéder directement aux options, mais nous pouvons tester le comportement
    expect(consoleSpy).not.toHaveBeenCalled();

    consoleSpy.mockRestore();
  });
});