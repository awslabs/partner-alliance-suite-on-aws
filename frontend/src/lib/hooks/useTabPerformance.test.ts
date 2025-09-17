import { describe, it, expect, vi, beforeEach } from 'vitest';
import { get } from 'svelte/store';
import { useTabPerformance } from './useTabPerformance';
  import { t } from '$lib/utils/temp-i18n';

describe('useTabPerformance', () => {
  let mockOperation: ReturnType<typeof vi.fn<[], Promise<any>>>;

  beforeEach(() => {
    mockOperation = vi.fn<[], Promise<any>>();
    vi.clearAllMocks();
  });

  describe('initialization', () => {
    it('should initialize with default state', () => {
      const { state } = useTabPerformance({
        businessPlanId: 'bp-123'
      });

      const currentState = get(state) as any;
      expect(currentState.isLoading).toBe(false);
      expect(currentState.loadingProgress).toBe(0);
      expect(currentState.estimatedTime).toBe(0);
      expect(currentState.currentMetrics).toEqual({});
      expect(currentState.preloadStatus).toEqual({});
    });

    it('should accept custom options', () => {
      const { state } = useTabPerformance({
        businessPlanId: 'bp-123',
        debounceDelay: 500,
        enablePreloading: false
      });

      const currentState = get(state) as any;
      expect(currentState.isLoading).toBe(false);
    });
  });

  describe('measureOperation', () => {
    it('should execute operation and return result', async () => {
      mockOperation.mockResolvedValue('test-result');

      const { measureOperation } = useTabPerformance({
        businessPlanId: 'bp-123'
      });

      const result = await measureOperation('test-operation', mockOperation as () => Promise<unknown>);

      expect(result).toBe('test-result');
      expect(mockOperation).toHaveBeenCalledTimes(1);
    });

    it('should handle operation errors', async () => {
      const error = new Error('Operation failed');
      mockOperation.mockRejectedValue(error);

      const { measureOperation } = useTabPerformance({
        businessPlanId: 'bp-123'
      });

      await expect(measureOperation('test-operation', mockOperation as () => Promise<unknown>))
        .rejects.toThrow('Operation failed');
    });
  });
});