/**
 * Tests pour les routes Enterprise
 */
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { enterpriseService } from '$lib/services/enterprise.service';
import { requireEnterprise } from '$lib/utils/enterprise-guard';
import type { Enterprise } from '$lib/types/enterprise.types';

// Mock des modules SvelteKit
vi.mock('$app/navigation', () => ({
  goto: vi.fn()
}));

// Mock du service Enterprise
vi.mock('$lib/services/enterprise.service', () => ({
  enterpriseService: {
    getEnterprise: vi.fn(),
    saveEnterprise: vi.fn(),
    resetEnterprise: vi.fn(),
    checkEnterpriseExists: vi.fn()
  }
}));

// Mock du service IA
vi.mock('$lib/services/enterprise-ai.service', () => ({
  enterpriseAIService: {
    populateEnterpriseData: () => Promise.resolve({ success: true, data: {} })
  }
}));

// Mock du logger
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
    'common.enterpriseServiceIntegration': 'Enterprise Service Integration'
  };
  return translations[key] || key;
});

describe('Enterprise Routes Integration', () => {
  const mockEnterprise: Enterprise = {
    id: 'test-enterprise-001',
    name: 'Test Enterprise',
    sector: 'Technology',
    size: '11-250',
    revenue: 1000000,
    revenueCurrency: 'EUR',
    employeeCount: 50,
    headquarters: 'Paris, France',
    website: 'https://test-enterprise.com',
    description: 'A test enterprise for testing purposes',
    createdAt: '2024-01-15T10:00:00Z',
    updatedAt: '2024-01-15T10:00:00Z',
    createdBy: 'test-user@example.com',
    updatedBy: 'test-user@example.com',
    isAIGenerated: false,
    aiGeneratedFields: []
  };

  let mockGoto: any;
  const mockGetEnterprise = vi.mocked(enterpriseService.getEnterprise);
  const mockSaveEnterprise = vi.mocked(enterpriseService.saveEnterprise);
  const mockResetEnterprise = vi.mocked(enterpriseService.resetEnterprise);
  const mockCheckEnterpriseExists = vi.mocked(enterpriseService.checkEnterpriseExists);

  beforeEach(async () => {
    vi.clearAllMocks();
    mockGoto = vi.mocked((await import('$app/navigation')).goto);
  });

  describe(mockT('common.enterpriseServiceIntegration'), () => {
    it('should load enterprise successfully', async () => {
      // Arrange
      mockGetEnterprise.mockResolvedValue(mockEnterprise);

      // Act
      const result = await enterpriseService.getEnterprise();

      // Assert
      expect(result).toEqual(mockEnterprise);
      expect(mockGetEnterprise).toHaveBeenCalledTimes(1);
    });

    it('should return null when no enterprise exists', async () => {
      // Arrange
      mockGetEnterprise.mockResolvedValue(null);

      // Act
      const result = await enterpriseService.getEnterprise();

      // Assert
      expect(result).toBeNull();
    });

    it('should save enterprise successfully', async () => {
      // Arrange
      const enterpriseData = {
        name: 'New Enterprise',
        sector: 'Technology'
      };
      mockSaveEnterprise.mockResolvedValue(mockEnterprise);

      // Act
      const result = await enterpriseService.saveEnterprise(enterpriseData);

      // Assert
      expect(result).toEqual(mockEnterprise);
      expect(mockSaveEnterprise).toHaveBeenCalledWith(enterpriseData);
    });

    it('should reset enterprise successfully', async () => {
      // Arrange
      mockResetEnterprise.mockResolvedValue();

      // Act
      await enterpriseService.resetEnterprise();

      // Assert
      expect(mockResetEnterprise).toHaveBeenCalledTimes(1);
    });

    it('should check enterprise existence', async () => {
      // Arrange
      mockCheckEnterpriseExists.mockResolvedValue(true);

      // Act
      const exists = await enterpriseService.checkEnterpriseExists();

      // Assert
      expect(exists).toBe(true);
      expect(mockCheckEnterpriseExists).toHaveBeenCalledTimes(1);
    });
  });

  describe('Enterprise Guard Integration', () => {
    it('should allow access when enterprise exists', async () => {
      // Arrange
      mockCheckEnterpriseExists.mockResolvedValue(true);

      // Act
      const hasEnterprise = await requireEnterprise('/dashboard/test');

      // Assert
      expect(hasEnterprise).toBe(true);
      expect(mockGoto).not.toHaveBeenCalled();
    });

    it('should redirect when enterprise does not exist', async () => {
      // Arrange
      mockCheckEnterpriseExists.mockResolvedValue(false);

      // Act
      const hasEnterprise = await requireEnterprise('/dashboard/test', 'Test message');

      // Assert
      expect(hasEnterprise).toBe(false);
      expect(mockGoto).toHaveBeenCalledWith(
        expect.stringMatching(/\/dashboard\/enterprise\/setup\?returnUrl=%2Fdashboard%2Ftest&message=Test(\+|%20)message/)
      );
    });
  });

  describe('Error Handling', () => {
    it('should handle service errors gracefully', async () => {
      // Arrange
      mockGetEnterprise.mockRejectedValue(new Error('Service error'));

      // Act & Assert
      await expect(enterpriseService.getEnterprise()).rejects.toThrow('Service error');
    });

    it('should handle guard errors gracefully', async () => {
      // Arrange
      mockCheckEnterpriseExists.mockRejectedValue(new Error('Service error'));

      // Act
      const hasEnterprise = await requireEnterprise('/dashboard/test');

      // Assert
      expect(hasEnterprise).toBe(false);
      expect(mockGoto).not.toHaveBeenCalled();
    });
  });
});