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

// Mock i18n function for tests
const mockT = vi.fn((key: string) => {
  const translations: Record<string, string> = {
    'domains.businessPlanCreation': 'Business Plan Creation',
    'domains.cvpCreation': 'CVP Creation',
    'actions.configurezVotreEntreprisePourCreerUnBusinessPlan': 'Configurez votre entreprise pour créer un Business Plan',
    'actions.configurezVotreEntreprisePourCreerUneCvp': 'Configurez votre entreprise pour créer une CVP',
    'actions.configurezVotreEntreprisePourCreerUneSolutionMatrix': 'Configurez votre entreprise pour créer une Solution Matrix',
    'common.messageAvecDesCaracteresSpeciauxEAC': 'Message avec des caractères spéciaux éàç'
  };
  return translations[key] || key;
});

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

  describe(mockT('domains.businessPlanCreation'), () => {
    it('should allow access when enterprise is configured', async () => {
      // Arrange
      mockCheckEnterpriseExists.mockResolvedValue(true);

      // Act
      const hasEnterprise = await requireEnterprise(
        '/dashboard/business-plan/create',
        mockT('actions.configurezVotreEntreprisePourCreerUnBusinessPlan')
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
        mockT('actions.configurezVotreEntreprisePourCreerUnBusinessPlan')
      );

      // Assert
      expect(hasEnterprise).toBe(false);
      // Vérifier que l'URL contient les éléments essentiels (accepter les deux formats d'encodage)
      expect(mockGoto).toHaveBeenCalledWith(
        expect.stringMatching(/\/dashboard\/enterprise\/setup\?returnUrl=%2Fdashboard%2Fbusiness-plan%2Fcreate&message=Configurez(\+|%20)votre(\+|%20)entreprise/)
      );
    });
  });

  describe(mockT('domains.cvpCreation'), () => {
    it('should allow access when enterprise is configured', async () => {
      // Arrange
      mockCheckEnterpriseExists.mockResolvedValue(true);

      // Act
      const hasEnterprise = await requireEnterprise(
        '/dashboard/cvp/create',
        mockT('actions.configurezVotreEntreprisePourCreerUneCvp')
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
        mockT('actions.configurezVotreEntreprisePourCreerUneCvp')
      );

      // Assert
      expect(hasEnterprise).toBe(false);
      expect(mockGoto).toHaveBeenCalledWith(
        expect.stringMatching(/\/dashboard\/enterprise\/setup\?returnUrl=%2Fdashboard%2Fcvp%2Fcreate&message=Configurez(\+|%20)votre(\+|%20)entreprise/)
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
        mockT('actions.configurezVotreEntreprisePourCreerUneSolutionMatrix')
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
        mockT('actions.configurezVotreEntreprisePourCreerUneSolutionMatrix')
      );

      // Assert
      expect(hasEnterprise).toBe(false);
      expect(mockGoto).toHaveBeenCalledWith(
        expect.stringMatching(/\/dashboard\/enterprise\/setup\?returnUrl=%2Fdashboard%2Fmatrix%2Fcreate&message=Configurez(\+|%20)votre(\+|%20)entreprise/)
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
      const message = mockT('common.messageAvecDesCaracteresSpeciauxEAC');

      // Act
      await requireEnterprise(returnUrl, message);

      // Assert
      expect(mockGoto).toHaveBeenCalledWith(
        expect.stringMatching(/\/dashboard\/enterprise\/setup\?returnUrl=%2Fdashboard%2Fbusiness-plan%2Fcreate.*&message=Message(\+|%20)avec(\+|%20)des(\+|%20)caract/)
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