// ============================================================================
// TESTS D'INTÉGRATION POUR LA VÉRIFICATION D'ENTREPRISE
// ============================================================================

import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { requireEnterprise } from '$lib/utils/enterprise-guard';
import { enterpriseService } from '$lib/services/enterprise.service';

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

describe('Enterprise Integration', () => {
  let mockGoto: any;
  const mockCheckEnterpriseExists = vi.mocked(enterpriseService.checkEnterpriseExists);

  beforeEach(async () => {
    vi.clearAllMocks();
    mockGoto = vi.mocked((await import('$app/navigation')).goto);
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  describe('Business Plan Creation', () => {
    it('should allow access when enterprise is configured', async () => {
      // Arrange
      mockCheckEnterpriseExists.mockResolvedValue(true);

      // Act
      const hasEnterprise = await requireEnterprise(
        '/dashboard/business-plan/create',
        'Configurez votre entreprise pour créer un Business Plan'
      );

      // Assert
      expect(hasEnterprise).toBe(true);
      expect(mockGoto).not.toHaveBeenCalled();
    });

    it('should redirect when enterprise is not configured', async () => {
      // Arrange
      mockCheckEnterpriseExists.mockResolvedValue(false);

      // Act
      const hasEnterprise = await requireEnterprise(
        '/dashboard/business-plan/create',
        'Configurez votre entreprise pour créer un Business Plan'
      );

      // Assert
      expect(hasEnterprise).toBe(false);
      expect(mockGoto).toHaveBeenCalledWith(
        '/dashboard/enterprise/setup?returnUrl=%2Fdashboard%2Fbusiness-plan%2Fcreate&message=Configurez%20votre%20entreprise%20pour%20cr%C3%A9er%20un%20Business%20Plan'
      );
    });
  });

  describe('CVP Creation', () => {
    it('should allow access when enterprise is configured', async () => {
      // Arrange
      mockCheckEnterpriseExists.mockResolvedValue(true);

      // Act
      const hasEnterprise = await requireEnterprise(
        '/dashboard/cvp/create',
        'Configurez votre entreprise pour créer une CVP'
      );

      // Assert
      expect(hasEnterprise).toBe(true);
      expect(mockGoto).not.toHaveBeenCalled();
    });

    it('should redirect when enterprise is not configured', async () => {
      // Arrange
      mockCheckEnterpriseExists.mockResolvedValue(false);

      // Act
      const hasEnterprise = await requireEnterprise(
        '/dashboard/cvp/create',
        'Configurez votre entreprise pour créer une CVP'
      );

      // Assert
      expect(hasEnterprise).toBe(false);
      expect(mockGoto).toHaveBeenCalledWith(
        '/dashboard/enterprise/setup?returnUrl=%2Fdashboard%2Fcvp%2Fcreate&message=Configurez%20votre%20entreprise%20pour%20cr%C3%A9er%20une%20CVP'
      );
    });
  });

  describe('Solution Matrix Creation', () => {
    it('should allow access when enterprise is configured', async () => {
      // Arrange
      mockCheckEnterpriseExists.mockResolvedValue(true);

      // Act
      const hasEnterprise = await requireEnterprise(
        '/dashboard/matrix/create',
        'Configurez votre entreprise pour créer une Solution Matrix'
      );

      // Assert
      expect(hasEnterprise).toBe(true);
      expect(mockGoto).not.toHaveBeenCalled();
    });

    it('should redirect when enterprise is not configured', async () => {
      // Arrange
      mockCheckEnterpriseExists.mockResolvedValue(false);

      // Act
      const hasEnterprise = await requireEnterprise(
        '/dashboard/matrix/create',
        'Configurez votre entreprise pour créer une Solution Matrix'
      );

      // Assert
      expect(hasEnterprise).toBe(false);
      expect(mockGoto).toHaveBeenCalledWith(
        '/dashboard/enterprise/setup?returnUrl=%2Fdashboard%2Fmatrix%2Fcreate&message=Configurez%20votre%20entreprise%20pour%20cr%C3%A9er%20une%20Solution%20Matrix'
      );
    });
  });

  describe('Error Handling', () => {
    it('should handle service errors gracefully', async () => {
      // Arrange
      mockCheckEnterpriseExists.mockRejectedValue(new Error('Service unavailable'));

      // Act
      const hasEnterprise = await requireEnterprise(
        '/dashboard/business-plan/create',
        'Configurez votre entreprise pour créer un Business Plan'
      );

      // Assert
      expect(hasEnterprise).toBe(false);
      expect(mockGoto).not.toHaveBeenCalled();
    });

    it('should work without return URL', async () => {
      // Arrange
      mockCheckEnterpriseExists.mockResolvedValue(false);

      // Act
      const hasEnterprise = await requireEnterprise();

      // Assert
      expect(hasEnterprise).toBe(false);
      expect(mockGoto).toHaveBeenCalledWith('/dashboard/enterprise/setup');
    });

    it('should work without custom message', async () => {
      // Arrange
      mockCheckEnterpriseExists.mockResolvedValue(false);

      // Act
      const hasEnterprise = await requireEnterprise('/dashboard/business-plan/create');

      // Assert
      expect(hasEnterprise).toBe(false);
      expect(mockGoto).toHaveBeenCalledWith(
        '/dashboard/enterprise/setup?returnUrl=%2Fdashboard%2Fbusiness-plan%2Fcreate'
      );
    });
  });

  describe('Cache Behavior', () => {
    it('should use cache by default', async () => {
      // Arrange
      mockCheckEnterpriseExists.mockResolvedValue(true);

      // Act
      await requireEnterprise('/dashboard/business-plan/create');

      // Assert
      expect(mockCheckEnterpriseExists).toHaveBeenCalledWith({
        cache: true,
        timeout: 5000
      });
    });
  });

  describe('URL Encoding', () => {
    it('should properly encode special characters in URLs', async () => {
      // Arrange
      mockCheckEnterpriseExists.mockResolvedValue(false);
      const returnUrl = '/dashboard/business-plan/create?param=value&other=test';
      const message = 'Message avec des caractères spéciaux: é, à, ç';

      // Act
      await requireEnterprise(returnUrl, message);

      // Assert
      expect(mockGoto).toHaveBeenCalledWith(
        '/dashboard/enterprise/setup?returnUrl=%2Fdashboard%2Fbusiness-plan%2Fcreate%3Fparam%3Dvalue%26other%3Dtest&message=Message%20avec%20des%20caract%C3%A8res%20sp%C3%A9ciaux%3A%20%C3%A9%2C%20%C3%A0%2C%20%C3%A7'
      );
    });

    it('should handle empty parameters', async () => {
      // Arrange
      mockCheckEnterpriseExists.mockResolvedValue(false);

      // Act
      await requireEnterprise('', '');

      // Assert
      expect(mockGoto).toHaveBeenCalledWith('/dashboard/enterprise/setup');
    });
  });
});