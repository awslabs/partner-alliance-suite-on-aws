// ============================================================================
// TESTS POUR ENTERPRISE GUARD
// ============================================================================

import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { EnterpriseGuard } from '$lib/utils/enterprise-guard';
import { enterpriseService } from '$lib/services/enterprise.service';
  import { t } from '$lib/utils/temp-i18n';

// Mock des dépendances
vi.mock('$app/navigation', () => ({
  goto: vi.fn()
}));

vi.mock('$lib/services/enterprise.service', () => ({
  enterpriseService: {
    checkEnterpriseExists: vi.fn()
  }
}));

vi.mock('$lib/utils/logger', () => ({
  logger: {
    debug: vi.fn(),
    info: vi.fn(),
    warn: vi.fn(),
    error: vi.fn()
  }
}));

describe('EnterpriseGuard', () => {
  let mockGoto: any;
  const mockCheckEnterpriseExists = vi.mocked(enterpriseService.checkEnterpriseExists);

  beforeEach(async () => {
    vi.clearAllMocks();
    mockGoto = vi.mocked((await import('$app/navigation')).goto);
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  describe('checkEnterprise', () => {
    it('should return hasEnterprise=true when enterprise exists', async () => {
      // Arrange
      mockCheckEnterpriseExists.mockResolvedValue(true);

      // Act
      const result = await EnterpriseGuard.checkEnterprise();

      // Assert
      expect(result).toEqual({
        hasEnterprise: true,
        redirected: false
      });
      expect(mockGoto).not.toHaveBeenCalled();
    });

    it('should redirect when enterprise does not exist', async () => {
      // Arrange
      mockCheckEnterpriseExists.mockResolvedValue(false);

      // Act
      const result = await EnterpriseGuard.checkEnterprise();

      // Assert
      expect(result).toEqual({
        hasEnterprise: false,
        redirected: true
      });
      expect(mockGoto).toHaveBeenCalledWith('/dashboard/enterprise/setup');
    });

    it('should include return URL in redirect', async () => {
      // Arrange
      mockCheckEnterpriseExists.mockResolvedValue(false);
      const returnUrl = '/dashboard/business-plan/create';

      // Act
      const result = await EnterpriseGuard.checkEnterprise({ returnUrl });

      // Assert
      expect(result).toEqual({
        hasEnterprise: false,
        redirected: true
      });
      expect(mockGoto).toHaveBeenCalledWith('/dashboard/enterprise/setup?returnUrl=%2Fdashboard%2Fbusiness-plan%2Fcreate');
    });

    it('should include custom message in redirect', async () => {
      // Arrange
      mockCheckEnterpriseExists.mockResolvedValue(false);
      const message = t('actions.configurezVotreEntreprisePourCreerUnBusinessPlan');

      // Act
      const result = await EnterpriseGuard.checkEnterprise({ message });

      // Assert
      expect(result).toEqual({
        hasEnterprise: false,
        redirected: true
      });
      expect(mockGoto).toHaveBeenCalledWith(
        expect.stringMatching(/\/dashboard\/enterprise\/setup\?message=Configurez(\+|%20)votre(\+|%20)entreprise/)
      );
    });

    it('should handle service errors gracefully', async () => {
      // Arrange
      const error = new Error(t('common.serviceUnavailable'));
      mockCheckEnterpriseExists.mockRejectedValue(error);

      // Act
      const result = await EnterpriseGuard.checkEnterprise();

      // Assert
      expect(result).toEqual({
        hasEnterprise: false,
        redirected: false,
        error: t('common.serviceUnavailable')
      });
      expect(mockGoto).not.toHaveBeenCalled();
    });

    it('should use custom timeout', async () => {
      // Arrange
      mockCheckEnterpriseExists.mockResolvedValue(true);
      const timeout = 10000;

      // Act
      await EnterpriseGuard.checkEnterprise({ timeout });

      // Assert
      expect(mockCheckEnterpriseExists).toHaveBeenCalledWith({
        cache: true,
        timeout: 10000
      });
    });

    it('should force check when requested', async () => {
      // Arrange
      mockCheckEnterpriseExists.mockResolvedValue(true);

      // Act
      await EnterpriseGuard.checkEnterprise({ forceCheck: true });

      // Assert
      expect(mockCheckEnterpriseExists).toHaveBeenCalledWith({
        cache: false,
        timeout: 5000
      });
    });
  });

  describe('checkEnterpriseOnly', () => {
    it('should return true when enterprise exists', async () => {
      // Arrange
      mockCheckEnterpriseExists.mockResolvedValue(true);

      // Act
      const result = await EnterpriseGuard.checkEnterpriseOnly();

      // Assert
      expect(result).toBe(true);
    });

    it('should return false when enterprise does not exist', async () => {
      // Arrange
      mockCheckEnterpriseExists.mockResolvedValue(false);

      // Act
      const result = await EnterpriseGuard.checkEnterpriseOnly();

      // Assert
      expect(result).toBe(false);
    });

    it('should return false on service error', async () => {
      // Arrange
      mockCheckEnterpriseExists.mockRejectedValue(new Error('Service error'));

      // Act
      const result = await EnterpriseGuard.checkEnterpriseOnly();

      // Assert
      expect(result).toBe(false);
    });
  });

  describe('getReturnUrl', () => {
    it('should extract return URL from search params', () => {
      // Arrange
      const searchParams = new URLSearchParams('returnUrl=%2Fdashboard%2Fbusiness-plan%2Fcreate');

      // Act
      const result = EnterpriseGuard.getReturnUrl(searchParams);

      // Assert
      expect(result).toBe('/dashboard/business-plan/create');
    });

    it('should return null when no return URL', () => {
      // Arrange
      const searchParams = new URLSearchParams();

      // Act
      const result = EnterpriseGuard.getReturnUrl(searchParams);

      // Assert
      expect(result).toBeNull();
    });
  });

  describe('getMessage', () => {
    it('should extract message from search params', () => {
      // Arrange
      const message = 'Configurez votre entreprise';
      const searchParams = new URLSearchParams(`message=${encodeURIComponent(message)}`);

      // Act
      const result = EnterpriseGuard.getMessage(searchParams);

      // Assert
      expect(result).toBe(message);
    });

    it('should return null when no message', () => {
      // Arrange
      const searchParams = new URLSearchParams();

      // Act
      const result = EnterpriseGuard.getMessage(searchParams);

      // Assert
      expect(result).toBeNull();
    });
  });

  describe('handleReturnRedirect', () => {
    it('should redirect to valid return URL', async () => {
      // Arrange
      const returnUrl = '/dashboard/business-plan/create';
      // Mock window.location.search pour simuler le returnUrl
      Object.defineProperty(window, 'location', {
        value: { search: `?returnUrl=${encodeURIComponent(returnUrl)}` },
        writable: true
      });

      // Act
      await EnterpriseGuard.handleReturnRedirect();

      // Assert
      expect(mockGoto).toHaveBeenCalledWith(returnUrl);
    });

    it('should redirect to dashboard for invalid URL', async () => {
      // Arrange
      const invalidUrl = 'https://malicious.com';
      Object.defineProperty(window, 'location', {
        value: { search: `?returnUrl=${encodeURIComponent(invalidUrl)}` },
        writable: true
      });

      // Act
      await EnterpriseGuard.handleReturnRedirect();

      // Assert
      expect(mockGoto).toHaveBeenCalledWith('/dashboard');
    });

    it('should redirect to dashboard for non-dashboard URL', async () => {
      // Arrange
      const invalidUrl = '/other-page';
      Object.defineProperty(window, 'location', {
        value: { search: `?returnUrl=${encodeURIComponent(invalidUrl)}` },
        writable: true
      });

      // Act
      await EnterpriseGuard.handleReturnRedirect();

      // Assert
      expect(mockGoto).toHaveBeenCalledWith('/dashboard');
    });

    it('should redirect to dashboard for enterprise URL (avoid loops)', async () => {
      // Arrange
      const enterpriseUrl = '/dashboard/enterprise';
      Object.defineProperty(window, 'location', {
        value: { search: `?returnUrl=${encodeURIComponent(enterpriseUrl)}` },
        writable: true
      });

      // Act
      await EnterpriseGuard.handleReturnRedirect();

      // Assert
      expect(mockGoto).toHaveBeenCalledWith('/dashboard');
    });

    it('should handle redirect errors gracefully', async () => {
      // Arrange
      const returnUrl = '/dashboard/business-plan/create';
      Object.defineProperty(window, 'location', {
        value: { search: `?returnUrl=${encodeURIComponent(returnUrl)}` },
        writable: true
      });
      mockGoto
        .mockRejectedValueOnce(new Error('Navigation error'))
        .mockResolvedValueOnce(undefined);

      // Act
      await EnterpriseGuard.handleReturnRedirect();

      // Assert
      expect(mockGoto).toHaveBeenCalledWith('/dashboard');
    });
  });

  describe('URL validation', () => {
    const testCases = [
      { url: '/dashboard/business-plan/create', valid: true, description: 'valid dashboard URL' },
      { url: '/dashboard/cvp/create', valid: true, description: t('domains.validCvpUrl') },
      { url: '/dashboard/matrix/create', valid: true, description: 'valid matrix URL' },
      { url: '/dashboard/enterprise', valid: false, description: 'enterprise URL (loop prevention)' },
      { url: '/dashboard/enterprise/edit', valid: false, description: 'enterprise edit URL (loop prevention)' },
      { url: '/other-page', valid: false, description: 'non-dashboard URL' },
      { url: 'https://external.com', valid: false, description: 'external URL' },
      { url: 'javascript:alert(1)', valid: false, description: 'javascript URL' },
      { url: '//malicious.com', valid: false, description: 'protocol-relative URL' }
    ];

    testCases.forEach(({ url, valid, description }) => {
      it(`should ${valid ? 'accept' : 'reject'} ${description}`, async () => {
        // Arrange
        Object.defineProperty(window, 'location', {
          value: { search: `?returnUrl=${encodeURIComponent(url)}` },
          writable: true
        });

        // Act
        await EnterpriseGuard.handleReturnRedirect();

        // Assert
        if (valid) {
          expect(mockGoto).toHaveBeenCalledWith(url);
        } else {
          expect(mockGoto).toHaveBeenCalledWith('/dashboard');
        }
      });
    });
  });
});