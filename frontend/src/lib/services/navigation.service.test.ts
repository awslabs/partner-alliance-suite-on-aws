import { describe, it, expect, beforeEach, vi, afterEach } from 'vitest';

// Mock des dépendances potentiellement circulaires AVANT tout
vi.mock('$lib/stores/auth', () => ({
  authActions: {
    signOut: vi.fn(),
    refreshTokens: vi.fn(),
    getAccessToken: vi.fn().mockResolvedValue('mock-token'),
    handleAuthError: vi.fn()
  }
}));

vi.mock('$lib/services/api.service', () => ({
  apiService: {
    get: vi.fn(),
    post: vi.fn(),
    put: vi.fn(),
    delete: vi.fn()
  }
}));

// Mock SvelteKit modules
vi.mock('$app/environment', () => ({
  browser: true
}));

vi.mock('$app/navigation', () => ({
  goto: vi.fn()
}));

// Mock du logger
vi.mock('$lib/utils/logger', () => ({
  logger: {
    error: vi.fn(),
    info: vi.fn(),
    warn: vi.fn(),
    debug: vi.fn()
  }
}));

// Now import the service
import { NavigationService } from './navigation.service';
import type { NavigationContext } from './navigation.service';
// // Mock goto function
const goto = vi.fn(); // TODO: Add proper SvelteKit setup
import { logger } from '$lib/utils/logger';
import { get } from 'svelte/store';
import { t } from '$lib/i18n';

// Mock browser environment
Object.defineProperty(global, 'localStorage', {
  value: {
    getItem: vi.fn(),
    setItem: vi.fn(),
    removeItem: vi.fn(),
    clear: vi.fn(),
  },
  writable: true,
});

describe(get(t)('common.navigationservice'), () => {
  const mockBusinessPlanId = 'bp-123';
  const mockContext: any = {
    businessPlanId: mockBusinessPlanId,
    activeTab: 'swot',
    returnUrl: `/dashboard/business-plan/${mockBusinessPlanId}?tab=swot`,
    timestamp: Date.now()
  };

  beforeEach(() => {
    vi.clearAllMocks();
    // Reset localStorage mock
    (localStorage.getItem as any).mockReturnValue(null);
    (localStorage.setItem as any).mockClear();
    (localStorage.removeItem as any).mockClear();
    // Reset goto mock
    vi.mocked(goto).mockClear();
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  describe('setBusinessPlanContext', () => {
    it('should store context in localStorage', () => {
      NavigationService.setBusinessPlanContext(mockContext);

      expect(localStorage.setItem).toHaveBeenCalledWith(
        'businessPlan_navigationContext',
        expect.stringContaining(mockContext.businessPlanId)
      );
    });

    it('should handle localStorage errors gracefully', () => {
      (localStorage.setItem as any).mockImplementation(() => {
        throw new Error('Storage error');
      });

      const loggerSpy = vi.mocked(logger.error);

      expect(() => {
        NavigationService.setBusinessPlanContext(mockContext);
      }).not.toThrow();

      expect(loggerSpy).toHaveBeenCalledWith(
        get(t)('actions.impossibleDeSauvegarderLeContexteDeNavigation'),
        expect.any(Error)
      );
    });
  });

  describe('getBusinessPlanContext', () => {
    it('should return stored context when valid', () => {
      (localStorage.getItem as any).mockReturnValue(JSON.stringify(mockContext));

      const result = NavigationService.getBusinessPlanContext();

      expect(result).toEqual(mockContext);
      expect(localStorage.getItem).toHaveBeenCalledWith('businessPlan_navigationContext');
    });

    it('should return null when no context stored', () => {
      (localStorage.getItem as any).mockReturnValue(null);

      const result = NavigationService.getBusinessPlanContext();

      expect(result).toBeNull();
    });

    it('should return null and clear context when expired', () => {
      const expiredContext = {
        ...mockContext,
        timestamp: Date.now() - (25 * 60 * 60 * 1000) // 25 hours ago
      };
      (localStorage.getItem as any).mockReturnValue(JSON.stringify(expiredContext));

      const result = NavigationService.getBusinessPlanContext();

      expect(result).toBeNull();
      expect(localStorage.removeItem).toHaveBeenCalledWith('businessPlan_navigationContext');
    });

    it('should handle JSON parse errors gracefully', () => {
      (localStorage.getItem as any).mockReturnValue('invalid json');

      const loggerSpy = vi.mocked(logger.error);

      const result = NavigationService.getBusinessPlanContext();

      expect(result).toBeNull();
      expect(localStorage.removeItem).toHaveBeenCalledWith('businessPlan_navigationContext');
      expect(loggerSpy).toHaveBeenCalledWith(
        get(t)('common.impossibleDeRecupererLeContexteDeNavigation'),
        expect.any(Error)
      );
    });
  });

  describe('clearBusinessPlanContext', () => {
    it('should remove context from localStorage', () => {
      NavigationService.clearBusinessPlanContext();

      expect(localStorage.removeItem).toHaveBeenCalledWith('businessPlan_navigationContext');
    });

    it('should handle localStorage errors gracefully', () => {
      (localStorage.removeItem as any).mockImplementation(() => {
        throw new Error('Storage error');
      });

      const loggerSpy = vi.mocked(logger.error);

      expect(() => {
        NavigationService.clearBusinessPlanContext();
      }).not.toThrow();

      expect(loggerSpy).toHaveBeenCalledWith(
        'Impossible d\'effacer le contexte de navigation:',
        expect.any(Error)
      );
    });
  });

  describe('buildReturnUrl', () => {
    it('should build correct return URL', () => {
      const result = NavigationService.buildReturnUrl(mockBusinessPlanId, 'swot');

      expect(result).toBe(`/dashboard/business-plan/${mockBusinessPlanId}?tab=swot`);
    });

    it('should handle different tabs', () => {
      expect(NavigationService.buildReturnUrl(mockBusinessPlanId, 'matrix'))
        .toBe(`/dashboard/business-plan/${mockBusinessPlanId}?tab=matrix`);

      expect(NavigationService.buildReturnUrl(mockBusinessPlanId, 'roadmap'))
        .toBe(`/dashboard/business-plan/${mockBusinessPlanId}?tab=roadmap`);
    });
  });

  describe('buildEditUrl', () => {
    it('should build correct SWOT edit URL', () => {
      const result = NavigationService.buildEditUrl(mockBusinessPlanId, 'swot', 'swot');
      const expectedReturnUrl = encodeURIComponent(`/dashboard/business-plan/${mockBusinessPlanId}?tab=swot`);

      expect(result).toBe(
        `/dashboard/business-plan/${mockBusinessPlanId}/swot/edit?businessPlanId=${mockBusinessPlanId}&return=swot&returnUrl=${expectedReturnUrl}`
      );
    });

    it('should build correct matrix edit URL', () => {
      const result = NavigationService.buildEditUrl(mockBusinessPlanId, 'matrix', 'matrix');
      const expectedReturnUrl = encodeURIComponent(`/dashboard/business-plan/${mockBusinessPlanId}?tab=matrix`);

      expect(result).toBe(
        `/dashboard/business-plan/${mockBusinessPlanId}/matrix/edit?businessPlanId=${mockBusinessPlanId}&return=matrix&returnUrl=${expectedReturnUrl}`
      );
    });

    it('should build correct roadmap edit URL', () => {
      const result = NavigationService.buildEditUrl(mockBusinessPlanId, 'roadmap', 'roadmap');
      const expectedReturnUrl = encodeURIComponent(`/dashboard/business-plan/${mockBusinessPlanId}?tab=roadmap`);

      expect(result).toBe(
        `/dashboard/business-plan/${mockBusinessPlanId}/roadmap/edit?businessPlanId=${mockBusinessPlanId}&return=roadmap&returnUrl=${expectedReturnUrl}`
      );
    });
  });

  describe('handleReturnNavigation', () => {
    it('should navigate to return URL and clear context', async () => {
      (localStorage.getItem as any).mockReturnValue(JSON.stringify(mockContext));

      await NavigationService.handleReturnNavigation();

      expect(goto).toHaveBeenCalledWith(mockContext.returnUrl, { replaceState: true });
      expect(localStorage.removeItem).toHaveBeenCalledWith('businessPlan_navigationContext');
    });

    it('should do nothing when no context exists', async () => {
      (localStorage.getItem as any).mockReturnValue(null);

      await NavigationService.handleReturnNavigation();

      expect(goto).not.toHaveBeenCalled();
      expect(localStorage.removeItem).not.toHaveBeenCalled();
    });
  });

  describe('navigateToBusinessPlan', () => {
    it('should navigate to business plan with default tab', async () => {
      await NavigationService.navigateToBusinessPlan(mockBusinessPlanId);

      expect(goto).toHaveBeenCalledWith(`/dashboard/business-plan/${mockBusinessPlanId}?tab=swot`);
    });

    it('should navigate to business plan with specified tab', async () => {
      await NavigationService.navigateToBusinessPlan(mockBusinessPlanId, 'matrix');

      expect(goto).toHaveBeenCalledWith(`/dashboard/business-plan/${mockBusinessPlanId}?tab=matrix`);
    });
  });

  describe('navigateToEdit', () => {
    it('should set context and navigate to edit page', async () => {
      await NavigationService.navigateToEdit(mockBusinessPlanId, 'swot', 'swot');

      expect(localStorage.setItem).toHaveBeenCalledWith(
        'businessPlan_navigationContext',
        expect.stringContaining(mockBusinessPlanId)
      );
      expect(goto).toHaveBeenCalledWith(
        expect.stringContaining(`/dashboard/swot/edit`)
      );
    });
  });

  describe('updateActiveTab', () => {
    it('should navigate with replaceState', async () => {
      await NavigationService.updateActiveTab(mockBusinessPlanId, 'matrix');

      expect(goto).toHaveBeenCalledWith(
        `/dashboard/business-plan/${mockBusinessPlanId}?tab=matrix`,
        { replaceState: true }
      );
    });
  });

  describe('extractContextFromUrl', () => {
    it('should extract context parameters from URL', () => {
      // Mock URL object
      const mockUrl = {
        searchParams: {
          get: vi.fn((key: string) => {
            const params: Record<string, string> = {
              businessPlanId: 'bp-123',
              return: 'swot',
              returnUrl: '/dashboard/business-plan/bp-123?tab=swot'
            };
            return params[key] || null;
          }),
          forEach: vi.fn((callback: (value: string, key: string) => void) => {
            const params: Record<string, string> = {
              businessPlanId: 'bp-123',
              return: 'swot',
              returnUrl: '/dashboard/business-plan/bp-123?tab=swot'
            };
            Object.entries(params).forEach(([key, value]) => callback(value, key));
          })
        }
      } as any;

      const result = NavigationService.extractContextFromUrl(mockUrl);

      expect(result).toEqual({
        businessPlanId: 'bp-123',
        return: 'swot',
        returnUrl: '/dashboard/business-plan/bp-123?tab=swot'
      });
    });

    it('should return undefined for missing parameters', () => {
      // Mock URL object with no params
      const mockUrl = {
        searchParams: {
          get: vi.fn(() => null),
          forEach: vi.fn()
        }
      } as any;

      const result = NavigationService.extractContextFromUrl(mockUrl);

      expect(result).toEqual({});
    });
  });

  describe('generateBreadcrumb', () => {
    it('should generate basic breadcrumb without active tab', () => {
      const result = NavigationService.generateBreadcrumb(get(t)('domains.monBusinessPlan'));

      expect(result).toEqual([
        { label: 'Dashboard', href: '/dashboard' },
        { label: get(t)('navigation.plan.businessPlans'), href: '/dashboard/business-plan' },
        { label: get(t)('domains.monBusinessPlan') }
      ]);
    });

    it('should generate breadcrumb with active tab', () => {
      const result = NavigationService.generateBreadcrumb('Mon Business Plan', 'swot');

      expect(result).toEqual([
        { label: 'Dashboard', href: '/dashboard' },
        { label: get(t)('domains.dashboard.metrics.businessPlans.title'), href: '/dashboard/business-plan' },
        { label: 'Mon Business Plan' },
        { label: get(t)('navigation.plan.swot') }
      ]);
    });

    it('should handle different tab types', () => {
      expect(NavigationService.generateBreadcrumb('Test', 'matrix')).toEqual([
        { label: 'Dashboard', href: '/dashboard' },
        { label: get(t)('domains.businessPlans'), href: '/dashboard/business-plan' },
        { label: 'Test' },
        { label: get(t)('navigation.plan.matrix') }
      ]);

      expect(NavigationService.generateBreadcrumb('Test', 'roadmap')).toEqual([
        { label: 'Dashboard', href: '/dashboard' },
        { label: get(t)('dashboard.metrics.businessPlans.title'), href: '/dashboard/business-plan' },
        { label: 'Test' },
        { label: get(t)('domains.roadmap') }
      ]);
    });
  });

  describe('isBusinessPlanEditPage', () => {
    it('should identify SWOT edit pages', () => {
      expect(NavigationService.isBusinessPlanEditPage('/dashboard/business-plan/123/swot/edit')).toBe(true);
    });

    it('should identify matrix edit pages', () => {
      expect(NavigationService.isBusinessPlanEditPage('/dashboard/matrix/create')).toBe(true);
      expect(NavigationService.isBusinessPlanEditPage('/dashboard/matrix/edit')).toBe(true);
      expect(NavigationService.isBusinessPlanEditPage('/dashboard/matrix/123')).toBe(true);
    });

    it('should identify roadmap edit pages', () => {
      expect(NavigationService.isBusinessPlanEditPage('/dashboard/roadmap/create')).toBe(true);
      expect(NavigationService.isBusinessPlanEditPage('/dashboard/roadmap/edit')).toBe(true);
      expect(NavigationService.isBusinessPlanEditPage('/dashboard/roadmap/123')).toBe(true);
    });

    it('should not identify non-edit pages', () => {
      expect(NavigationService.isBusinessPlanEditPage('/dashboard/business-plan')).toBe(false);
      expect(NavigationService.isBusinessPlanEditPage('/dashboard/business-plan/123')).toBe(false);
      expect(NavigationService.isBusinessPlanEditPage('/dashboard')).toBe(false);
    });
  });

  describe(get(t)('forms.getedittypefromurl'), () => {
    it('should identify SWOT edit type', () => {
      expect(NavigationService.getEditTypeFromUrl('/dashboard/business-plan/123/swot/edit')).toBe('swot');
    });

    it('should identify matrix edit type', () => {
      expect(NavigationService.getEditTypeFromUrl('/dashboard/matrix/create')).toBe('matrix');
      expect(NavigationService.getEditTypeFromUrl('/dashboard/matrix/edit')).toBe('matrix');
    });

    it('should identify roadmap edit type', () => {
      expect(NavigationService.getEditTypeFromUrl('/dashboard/roadmap/create')).toBe('roadmap');
      expect(NavigationService.getEditTypeFromUrl('/dashboard/roadmap/edit')).toBe('roadmap');
    });

    it('should return null for non-edit URLs', () => {
      expect(NavigationService.getEditTypeFromUrl('/dashboard/business-plan')).toBeNull();
      expect(NavigationService.getEditTypeFromUrl('/dashboard')).toBeNull();
    });
  });
});