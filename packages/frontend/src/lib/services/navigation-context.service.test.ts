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
vi.mock('$app/navigation', () => ({
  goto: vi.fn()
}));

// Mock URL constructor for tests
Object.defineProperty(global, 'URL', {
  value: class URL {
    href: string;
    searchParams: URLSearchParams;
    
    constructor(url: string, base?: string) {
      if (base && !url.startsWith('http')) {
        this.href = base + (url.startsWith('/') ? url : '/' + url);
      } else {
        this.href = url;
      }
      
      const [, search] = this.href.split('?');
      this.searchParams = new URLSearchParams(search || '');
    }
  },
  writable: true,
  configurable: true
});

// Mock URLSearchParams for tests
Object.defineProperty(global, 'URLSearchParams', {
  value: class URLSearchParams {
    private params: Map<string, string> = new Map();
    
    constructor(search?: string | Record<string, string>) {
      if (typeof search === 'string' && search) {
        search.split('&').forEach(param => {
          const [key, value] = param.split('=');
          if (key) {
            this.params.set(decodeURIComponent(key), decodeURIComponent(value || ''));
          }
        });
      } else if (typeof search === 'object' && search) {
        Object.entries(search).forEach(([key, value]) => {
          this.params.set(key, value);
        });
      }
    }
    
    get(key: string): string | null {
      return this.params.get(key) || null;
    }
    
    set(key: string, value: string): void {
      this.params.set(key, value);
    }
    
    toString(): string {
      const pairs: string[] = [];
      this.params.forEach((value, key) => {
        pairs.push(`${encodeURIComponent(key)}=${encodeURIComponent(value)}`);
      });
      return pairs.join('&');
    }
    
    entries(): IterableIterator<[string, string]> {
      return this.params.entries();
    }
  },
  writable: true,
  configurable: true
});

import { NavigationContextService } from './navigation-context.service';
import type { NavigationContext } from './navigation-context.service';
// // Mock goto function
const goto = vi.fn(); // TODO: Add proper SvelteKit setup
import { get } from 'svelte/store';
import { t } from '$lib/i18n';

describe(get(t)('common.navigationcontextservice'), () => {
  const mockBusinessPlanId = 'bp-123';
  const mockContext: NavigationContext = {
    businessPlanId: mockBusinessPlanId,
    tab: 'matrix',
    returnUrl: `/dashboard/business-plan/${mockBusinessPlanId}?tab=matrix`
  };

  beforeEach(() => {
    vi.clearAllMocks();
    vi.mocked(goto).mockClear();
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  describe('buildEditUrl', () => {
    it('should build correct matrix edit URL with context', () => {
      const matrixId = 'matrix-456';
      const result = NavigationContextService.buildEditUrl('matrix', matrixId, mockContext);

      expect(result).toBe(
        `/dashboard/matrix/${matrixId}/edit?returnTo=business-plan&businessPlanId=${mockBusinessPlanId}&tab=matrix`
      );
    });

    it('should build correct roadmap edit URL with context', () => {
      const roadmapId = 'roadmap-789';
      const roadmapContext: NavigationContext = {
        businessPlanId: mockBusinessPlanId,
        tab: 'roadmap',
        returnUrl: `/dashboard/business-plan/${mockBusinessPlanId}?tab=roadmap`
      };

      const result = NavigationContextService.buildEditUrl('roadmap', roadmapId, roadmapContext);

      expect(result).toBe(
        `/dashboard/roadmap/${roadmapId}/edit?returnTo=business-plan&businessPlanId=${mockBusinessPlanId}&tab=roadmap`
      );
    });

    it('should handle different tab contexts', () => {
      const matrixId = 'matrix-456';
      const swotContext: NavigationContext = {
        businessPlanId: mockBusinessPlanId,
        tab: 'swot',
        returnUrl: `/dashboard/business-plan/${mockBusinessPlanId}?tab=swot`
      };

      const result = NavigationContextService.buildEditUrl('matrix', matrixId, swotContext);

      expect(result).toBe(
        `/dashboard/matrix/${matrixId}/edit?returnTo=business-plan&businessPlanId=${mockBusinessPlanId}&tab=swot`
      );
    });
  });

  describe('buildCreateUrl', () => {
    it('should build correct matrix create URL with context', () => {
      const result = NavigationContextService.buildCreateUrl('matrix', mockContext);

      expect(result).toBe(
        `/dashboard/matrix/create?returnTo=business-plan&businessPlanId=${mockBusinessPlanId}&tab=matrix`
      );
    });

    it('should build correct roadmap create URL with context', () => {
      const roadmapContext: NavigationContext = {
        businessPlanId: mockBusinessPlanId,
        tab: 'roadmap',
        returnUrl: `/dashboard/business-plan/${mockBusinessPlanId}?tab=roadmap`
      };

      const result = NavigationContextService.buildCreateUrl('roadmap', roadmapContext);

      expect(result).toBe(
        `/dashboard/roadmap/create?returnTo=business-plan&businessPlanId=${mockBusinessPlanId}&tab=roadmap`
      );
    });

    it('should handle different tab contexts for creation', () => {
      const swotContext: NavigationContext = {
        businessPlanId: mockBusinessPlanId,
        tab: 'swot',
        returnUrl: `/dashboard/business-plan/${mockBusinessPlanId}?tab=swot`
      };

      const result = NavigationContextService.buildCreateUrl('matrix', swotContext);

      expect(result).toBe(
        `/dashboard/matrix/create?returnTo=business-plan&businessPlanId=${mockBusinessPlanId}&tab=swot`
      );
    });
  });

  describe('parseReturnContext', () => {
    it('should parse valid Business Plan context from URL', () => {
      const url = `/dashboard/matrix/create?returnTo=business-plan&businessPlanId=${mockBusinessPlanId}&tab=matrix`;
      
      const result = NavigationContextService.parseReturnContext(url);

      expect(result).toEqual({
        businessPlanId: mockBusinessPlanId,
        tab: 'matrix',
        returnUrl: `/dashboard/business-plan/${mockBusinessPlanId}/matrix`
      });
    });

    it('should parse context with different tabs', () => {
      const url = `/dashboard/roadmap/edit?returnTo=business-plan&businessPlanId=${mockBusinessPlanId}&tab=roadmap`;
      
      const result = NavigationContextService.parseReturnContext(url);

      expect(result).toEqual({
        businessPlanId: mockBusinessPlanId,
        tab: 'roadmap',
        returnUrl: `/dashboard/business-plan/${mockBusinessPlanId}/roadmap`
      });
    });

    it('should return null when returnTo is not business-plan', () => {
      const url = `/dashboard/matrix/create?returnTo=dashboard&businessPlanId=${mockBusinessPlanId}&tab=matrix`;
      
      const result = NavigationContextService.parseReturnContext(url);

      expect(result).toBeNull();
    });

    it('should return null when businessPlanId is missing', () => {
      const url = `/dashboard/matrix/create?returnTo=business-plan&tab=matrix`;
      
      const result = NavigationContextService.parseReturnContext(url);

      expect(result).toBeNull();
    });

    it('should return null when tab is missing', () => {
      const url = `/dashboard/matrix/create?returnTo=business-plan&businessPlanId=${mockBusinessPlanId}`;
      
      const result = NavigationContextService.parseReturnContext(url);

      expect(result).toBeNull();
    });

    it('should return null when tab is invalid', () => {
      const url = `/dashboard/matrix/create?returnTo=business-plan&businessPlanId=${mockBusinessPlanId}&tab=invalid`;
      
      const result = NavigationContextService.parseReturnContext(url);

      expect(result).toBeNull();
    });

    it('should return null for invalid URL', () => {
      const url = 'not-a-valid-url';
      
      const result = NavigationContextService.parseReturnContext(url);

      expect(result).toBeNull();
    });

    it('should handle URLs with additional parameters', () => {
      const url = `/dashboard/matrix/create?returnTo=business-plan&businessPlanId=${mockBusinessPlanId}&tab=matrix&other=param`;
      
      const result = NavigationContextService.parseReturnContext(url);

      expect(result).toEqual({
        businessPlanId: mockBusinessPlanId,
        tab: 'matrix',
        returnUrl: `/dashboard/business-plan/${mockBusinessPlanId}/matrix`
      });
    });

    it('should handle absolute URLs', () => {
      const url = `https://example.com/dashboard/matrix/create?returnTo=business-plan&businessPlanId=${mockBusinessPlanId}&tab=matrix`;
      
      const result = NavigationContextService.parseReturnContext(url);

      expect(result).toEqual({
        businessPlanId: mockBusinessPlanId,
        tab: 'matrix',
        returnUrl: `/dashboard/business-plan/${mockBusinessPlanId}/matrix`
      });
    });
  });

  describe('handleReturn', () => {
    it('should navigate to return URL', async () => {
      // Mock window.location.href pour tester la navigation
      const originalLocation = window.location;
      delete (window as any).location;
      window.location = { ...originalLocation, href: '' } as any;

      await NavigationContextService.handleReturn(mockContext);

      expect(window.location.href).toBe(mockContext.returnUrl);

      // Restore
      window.location = originalLocation;
    });

    it('should handle different return URLs', async () => {
      const swotContext: NavigationContext = {
        businessPlanId: mockBusinessPlanId,
        tab: 'swot',
        returnUrl: `/dashboard/business-plan/${mockBusinessPlanId}/swot`
      };

      // Mock window.location.href pour tester la navigation
      const originalLocation = window.location;
      delete (window as any).location;
      window.location = { ...originalLocation, href: '' } as any;

      await NavigationContextService.handleReturn(swotContext);

      expect(window.location.href).toBe(swotContext.returnUrl);

      // Restore
      window.location = originalLocation;
    });
  });

  describe('createContext', () => {
    it('should create context for matrix tab', () => {
      const result = NavigationContextService.createContext(mockBusinessPlanId, 'matrix');

      expect(result).toEqual({
        businessPlanId: mockBusinessPlanId,
        tab: 'matrix',
        returnUrl: `/dashboard/business-plan/${mockBusinessPlanId}/matrix`
      });
    });

    it('should create context for different tabs', () => {
      const swotResult = NavigationContextService.createContext(mockBusinessPlanId, 'swot');
      expect(swotResult.tab).toBe('swot');
      expect(swotResult.returnUrl).toBe(`/dashboard/business-plan/${mockBusinessPlanId}/swot`);

      const roadmapResult = NavigationContextService.createContext(mockBusinessPlanId, 'roadmap');
      expect(roadmapResult.tab).toBe('roadmap');
      expect(roadmapResult.returnUrl).toBe(`/dashboard/business-plan/${mockBusinessPlanId}/roadmap`);
    });
  });

  describe('hasReturnContext', () => {
    it('should return true for URLs with valid Business Plan context', () => {
      const url = `/dashboard/matrix/create?returnTo=business-plan&businessPlanId=${mockBusinessPlanId}&tab=matrix`;
      
      const result = NavigationContextService.hasReturnContext(url);

      expect(result).toBe(true);
    });

    it('should return false for URLs without Business Plan context', () => {
      const url = `/dashboard/matrix/create`;
      
      const result = NavigationContextService.hasReturnContext(url);

      expect(result).toBe(false);
    });

    it('should return false for URLs with invalid context', () => {
      const url = `/dashboard/matrix/create?returnTo=dashboard&businessPlanId=${mockBusinessPlanId}&tab=matrix`;
      
      const result = NavigationContextService.hasReturnContext(url);

      expect(result).toBe(false);
    });
  });

  describe('extractBusinessPlanId', () => {
    it('should extract Business Plan ID from valid context URL', () => {
      const url = `/dashboard/matrix/create?returnTo=business-plan&businessPlanId=${mockBusinessPlanId}&tab=matrix`;
      
      const result = NavigationContextService.extractBusinessPlanId(url);

      expect(result).toBe(mockBusinessPlanId);
    });

    it('should return null for URLs without valid context', () => {
      const url = `/dashboard/matrix/create`;
      
      const result = NavigationContextService.extractBusinessPlanId(url);

      expect(result).toBeNull();
    });

    it('should return null for URLs with invalid context', () => {
      const url = `/dashboard/matrix/create?returnTo=dashboard&businessPlanId=${mockBusinessPlanId}&tab=matrix`;
      
      const result = NavigationContextService.extractBusinessPlanId(url);

      expect(result).toBeNull();
    });
  });

  describe('extractTargetTab', () => {
    it('should extract target tab from valid context URL', () => {
      const url = `/dashboard/matrix/create?returnTo=business-plan&businessPlanId=${mockBusinessPlanId}&tab=matrix`;
      
      const result = NavigationContextService.extractTargetTab(url);

      expect(result).toBe('matrix');
    });

    it('should extract different tab types', () => {
      const swotUrl = `/dashboard/matrix/create?returnTo=business-plan&businessPlanId=${mockBusinessPlanId}&tab=swot`;
      expect(NavigationContextService.extractTargetTab(swotUrl)).toBe('swot');

      const roadmapUrl = `/dashboard/roadmap/create?returnTo=business-plan&businessPlanId=${mockBusinessPlanId}&tab=roadmap`;
      expect(NavigationContextService.extractTargetTab(roadmapUrl)).toBe('roadmap');
    });

    it('should return null for URLs without valid context', () => {
      const url = `/dashboard/matrix/create`;
      
      const result = NavigationContextService.extractTargetTab(url);

      expect(result).toBeNull();
    });

    it('should return null for URLs with invalid context', () => {
      const url = `/dashboard/matrix/create?returnTo=dashboard&businessPlanId=${mockBusinessPlanId}&tab=matrix`;
      
      const result = NavigationContextService.extractTargetTab(url);

      expect(result).toBeNull();
    });
  });
});