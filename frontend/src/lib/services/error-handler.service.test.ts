import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { ErrorHandlerService, type ErrorContext } from './error-handler.service';

// Mock du logger
vi.mock('$lib/utils/logger', () => ({
  logger: {
    error: vi.fn(),
    info: vi.fn(),
    warn: vi.fn(),
    debug: vi.fn()
  }
}));

import { logger } from '$lib/utils/logger';
  import { t } from '$lib/utils/temp-i18n';

describe('ErrorHandlerService', () => {
  let errorHandler: ErrorHandlerService;
  let mockRetryFunction: ReturnType<typeof vi.fn<[], Promise<void>>>;

  beforeEach(() => {
    errorHandler = new ErrorHandlerService();
    mockRetryFunction = vi.fn<[], Promise<void>>();
    vi.clearAllMocks();
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  describe('analyzeError', () => {
    it('should identify NETWORK_ERROR from statusCode 0', () => {
      const error = { statusCode: 0 };
      const result = errorHandler.analyzeError(error);
      expect(result).toBe('NETWORK_ERROR');
    });

    it('should identify NOT_FOUND from statusCode 404', () => {
      const error = { statusCode: 404 };
      const result = errorHandler.analyzeError(error);
      expect(result).toBe('NOT_FOUND');
    });

    it('should identify UNAUTHORIZED from statusCode 401', () => {
      const error = { statusCode: 401 };
      const result = errorHandler.analyzeError(error);
      expect(result).toBe('UNAUTHORIZED');
    });

    it('should identify UNAUTHORIZED from statusCode 403', () => {
      const error = { statusCode: 403 };
      const result = errorHandler.analyzeError(error);
      expect(result).toBe('UNAUTHORIZED');
    });

    it('should identify VALIDATION_ERROR from statusCode 400', () => {
      const error = { statusCode: 400 };
      const result = errorHandler.analyzeError(error);
      expect(result).toBe('VALIDATION_ERROR');
    });

    it('should identify SERVER_ERROR from statusCode 500', () => {
      const error = { statusCode: 500 };
      const result = errorHandler.analyzeError(error);
      expect(result).toBe('SERVER_ERROR');
    });

    it('should identify NETWORK_ERROR from error code', () => {
      const error = { code: 'NETWORK_ERROR' };
      const result = errorHandler.analyzeError(error);
      expect(result).toBe('NETWORK_ERROR');
    });

    it('should identify NETWORK_ERROR from error message', () => {
      const error = { message: 'network error occurred' };
      const result = errorHandler.analyzeError(error);
      expect(result).toBe('NETWORK_ERROR');
    });

    it('should identify NETWORK_ERROR from NetworkError name', () => {
      const error = { name: 'NetworkError' };
      const result = errorHandler.analyzeError(error);
      expect(result).toBe('NETWORK_ERROR');
    });

    it('should return UNKNOWN_ERROR for unrecognized errors', () => {
      const error = { someProperty: 'unknown' };
      const result = errorHandler.analyzeError(error);
      expect(result).toBe('UNKNOWN_ERROR');
    });

    it('should return UNKNOWN_ERROR for null/undefined errors', () => {
      expect(errorHandler.analyzeError(null)).toBe('UNKNOWN_ERROR');
      expect(errorHandler.analyzeError(undefined)).toBe('UNKNOWN_ERROR');
    });
  });

  describe('enrichError', () => {
    it('should enrich error with context and strategy info', () => {
      const originalError = { statusCode: 404, message: 'Not found' };
      const context = { businessPlanId: 'bp-123', tabType: 'matrix' as const };

      const enriched = errorHandler.enrichError(originalError, context);

      expect(enriched.type).toBe('NOT_FOUND');
      expect(enriched.message).toBe('Not found');
      expect(enriched.originalError).toBe(originalError);
      expect(enriched.context).toEqual(context);
      expect(enriched.canRetry).toBe(false);
      expect(enriched.userMessage).toContain('matrice');
      expect(enriched.actionLabel).toBe('Créer');
    });

    it('should mark error as retryable for network errors', () => {
      const originalError = { statusCode: 0, message: 'Network error' };
      const context = { retryCount: 0 };

      const enriched = errorHandler.enrichError(originalError, context);

      expect(enriched.type).toBe('NETWORK_ERROR');
      expect(enriched.canRetry).toBe(true);
      expect(enriched.actionLabel).toBe('Réessayer');
    });

    it('should not mark error as retryable when max retries reached', () => {
      const originalError = { statusCode: 0, message: 'Network error' };
      const context = { retryCount: 3 };

      const enriched = errorHandler.enrichError(originalError, context);

      expect(enriched.canRetry).toBe(false);
    });
  });

  describe('handleError', () => {
    it('should retry network errors with backoff', async () => {
      const networkError = { statusCode: 0, message: 'Network error' };
      const context: ErrorContext = {
        retryCount: 0,
        maxRetries: 2,
        retryFunction: mockRetryFunction,
        businessPlanId: 'bp-123'
      };

      // Premier appel échoue, deuxième réussit
      mockRetryFunction.mockRejectedValueOnce(networkError).mockResolvedValueOnce(undefined);

      const result = await errorHandler.handleError(networkError, context);

      expect(result).toBe(true);
      expect(mockRetryFunction).toHaveBeenCalledTimes(2);
    });

    it('should not retry non-retryable errors', async () => {
      const notFoundError = { statusCode: 404, message: 'Not found' };
      const context: ErrorContext = {
        retryCount: 0,
        maxRetries: 2,
        retryFunction: mockRetryFunction,
        businessPlanId: 'bp-123'
      };

      const result = await errorHandler.handleError(notFoundError, context);

      expect(result).toBe(false);
      expect(mockRetryFunction).not.toHaveBeenCalled();
    });

    it('should stop retrying after max retries reached', async () => {
      const networkError = { statusCode: 0, message: 'Network error' };
      const context: ErrorContext = {
        retryCount: 0,
        maxRetries: 2,
        retryFunction: mockRetryFunction,
        businessPlanId: 'bp-123'
      };

      // Tous les appels échouent
      mockRetryFunction.mockRejectedValue(networkError);

      const result = await errorHandler.handleError(networkError, context);

      expect(result).toBe(false);
      // Le service fait un appel initial + maxRetries appels de retry
      expect(mockRetryFunction).toHaveBeenCalledTimes(3);
    }, 10000);

    it('should apply exponential backoff', async () => {
      const networkError = { statusCode: 0, message: 'Network error' };
      const context: ErrorContext = {
        retryCount: 0,
        maxRetries: 1,
        retryFunction: mockRetryFunction,
        businessPlanId: 'bp-123'
      };

      mockRetryFunction.mockRejectedValue(networkError);

      const startTime = Date.now();
      await errorHandler.handleError(networkError, context);
      const endTime = Date.now();

      // Vérifier qu'un délai a été appliqué (au moins 1000ms pour le premier retry)
      expect(endTime - startTime).toBeGreaterThanOrEqual(1000);
    }, 10000);
  });

  describe('strategy management', () => {
    it('should return strategy for known error type', () => {
      const strategy = errorHandler.getStrategy('NETWORK_ERROR');
      
      expect(strategy).toBeDefined();
      expect(strategy?.canRetry).toBe(true);
      expect(strategy?.maxRetries).toBe(3);
      expect(strategy?.retryDelay).toBe(1000);
    });

    it('should return undefined for unknown error type', () => {
      const strategy = errorHandler.getStrategy('UNKNOWN_TYPE' as any);
      expect(strategy).toBeUndefined();
    });

    it('should update strategy for existing error type', () => {
      const originalStrategy = errorHandler.getStrategy('NETWORK_ERROR');
      expect(originalStrategy?.maxRetries).toBe(3);

      errorHandler.updateStrategy('NETWORK_ERROR', { maxRetries: 5 });

      const updatedStrategy = errorHandler.getStrategy('NETWORK_ERROR');
      expect(updatedStrategy?.maxRetries).toBe(5);
      expect(updatedStrategy?.canRetry).toBe(true); // Other properties preserved
    });
  });

  describe('user message building', () => {
    it('should customize message for matrix tab NOT_FOUND error', () => {
      const error = { statusCode: 404, message: 'Not found' };
      const context = { businessPlanId: 'bp-123', tabType: 'matrix' as const };

      const enriched = errorHandler.enrichError(error, context);

      expect(enriched.userMessage).toContain('matrice');
    });

    it('should customize message for roadmap tab NOT_FOUND error', () => {
      const error = { statusCode: 404, message: 'Not found' };
      const context = { businessPlanId: 'bp-123', tabType: 'roadmap' as const };

      const enriched = errorHandler.enrichError(error, context);

      expect(enriched.userMessage).toContain('roadmap');
    });

    it('should customize message for swot tab NOT_FOUND error', () => {
      const error = { statusCode: 404, message: 'Not found' };
      const context = { businessPlanId: 'bp-123', tabType: 'swot' as const };

      const enriched = errorHandler.enrichError(error, context);

      expect(enriched.userMessage).toContain('analyse SWOT');
    });

    it('should include operation in message when provided', () => {
      const error = { statusCode: 500, message: 'Server error' };
      const context = { operation: 'save' };

      const enriched = errorHandler.enrichError(error, context);

      expect(enriched.userMessage).toContain('(Opération: save)');
    });
  });

  describe('error logging', () => {
    it('should log errors with structured information', async () => {
      const loggerSpy = vi.mocked(logger.error);
      
      const error = { statusCode: 500, message: 'Server error', stack: 'stack trace' };
      const context: ErrorContext = {
        retryCount: 0,
        maxRetries: 1,
        retryFunction: mockRetryFunction,
        businessPlanId: 'bp-123',
        tabType: 'matrix',
        operation: 'load'
      };

      mockRetryFunction.mockRejectedValue(error);

      await errorHandler.handleError(error, context);

      expect(loggerSpy).toHaveBeenCalledWith(
        'ErrorHandler [SERVER_ERROR]',
        error,
        expect.objectContaining({
          errorDetails: expect.objectContaining({
            message: 'Server error',
            statusCode: 500,
            stack: 'stack trace'
          }),
          context: expect.objectContaining({
            businessPlanId: 'bp-123',
            tabType: 'matrix',
            operation: 'load',
            retryCount: 0,
            maxRetries: 1
          }),
          timestamp: expect.any(String)
        })
      );
    }, 10000);
  });
});