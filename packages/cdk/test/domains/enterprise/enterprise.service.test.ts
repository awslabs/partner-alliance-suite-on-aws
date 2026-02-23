// ============================================================================
// ENTERPRISE SERVICE - TESTS UNITAIRES
// ============================================================================

import { beforeEach, describe, expect, it, test, vi } from 'vitest';
import {
  EnterpriseService, 
  createEnterpriseService 
} from '../../../src/domains/enterprise/services/enterprise.service';
import { EnterpriseRepository } from '../../../src/domains/enterprise/infrastructure/enterprise.repository';
import { 
  Enterprise, 
  CreateEnterpriseRequest, 
  UpdateEnterpriseRequest 
} from '../../../src/shared/types/index';
import { 
  EnterpriseNotFoundError,
  EnterpriseAlreadyExistsError,
  EnterpriseValidationError
} from '../../../src/domains/enterprise/types/enterprise.types';

// ============================================================================
// MOCKS
// ============================================================================

// Mock du repository
const mockRepository = {
  getEnterprise: vi.fn(),
  createEnterprise: vi.fn(),
  updateEnterprise: vi.fn(),
  resetEnterprise: vi.fn(),
  checkEnterpriseExists: vi.fn(),
  getAllEnterprises: vi.fn(),
  getTableStats: vi.fn()
} as unknown as jest.Mocked<EnterpriseRepository>;

// ============================================================================
// TEST DATA
// ============================================================================

const mockUserId = 'user-123';
const mockEnterpriseId = 'enterprise-456';

const mockEnterprise: Enterprise = {
  id: mockEnterpriseId,
  name: 'Test Enterprise',
  sector: 'Technology',
  size: '11-250',
  revenue: 1000000,
  revenueCurrency: 'EUR',
  employeeCount: 50,
  headquarters: '123 Test Street, Paris, France',
  website: 'https://test-enterprise.com',
  description: 'A test enterprise for unit testing',
  isAIGenerated: false,
  aiGeneratedFields: [],
  createdAt: '2024-01-01T00:00:00.000Z',
  updatedAt: '2024-01-01T00:00:00.000Z',
  createdBy: mockUserId
};

const mockCreateRequest: CreateEnterpriseRequest = {
  name: 'New Enterprise',
  sector: 'Finance',
  size: '251-5000',
  revenue: 5000000,
  revenueCurrency: 'EUR',
  employeeCount: 200,
  headquarters: '456 New Street, Lyon, France',
  website: 'https://new-enterprise.com',
  description: 'A new enterprise for testing'
};

const mockUpdateRequest: UpdateEnterpriseRequest = {
  name: 'Updated Enterprise',
  sector: 'Healthcare',
  revenue: 2000000,
  employeeCount: 75
};

// ============================================================================
// TESTS
// ============================================================================

describe('EnterpriseService', () => {
  let service: EnterpriseService;

  beforeEach(() => {
    // Réinitialiser tous les mocks
    vi.clearAllMocks();
    
    // Créer une nouvelle instance du service avec le mock repository
    service = createEnterpriseService(mockRepository);
  });

  // ============================================================================
  // TESTS - getEnterprise
  // ============================================================================

  describe('getEnterprise', () => {
    it('should return enterprise when it exists', async () => {
      // Arrange
      mockRepository.getEnterprise.mockResolvedValue(mockEnterprise);

      // Act
      const result = await service.getEnterprise(mockUserId);

      // Assert
      expect(result).toEqual(mockEnterprise);
      expect(mockRepository.getEnterprise).toHaveBeenCalledWith(mockUserId);
      expect(mockRepository.getEnterprise).toHaveBeenCalledTimes(1);
    });

    it('should return null when no enterprise exists', async () => {
      // Arrange
      mockRepository.getEnterprise.mockResolvedValue(null);

      // Act
      const result = await service.getEnterprise(mockUserId);

      // Assert
      expect(result).toBeNull();
      expect(mockRepository.getEnterprise).toHaveBeenCalledWith(mockUserId);
    });

    it('should throw error for invalid userId', async () => {
      // Act & Assert
      await expect(service.getEnterprise('')).rejects.toThrow(EnterpriseValidationError);
      await expect(service.getEnterprise('   ')).rejects.toThrow(EnterpriseValidationError);
      await expect(service.getEnterprise(null as any)).rejects.toThrow(EnterpriseValidationError);
      await expect(service.getEnterprise(undefined as any)).rejects.toThrow(EnterpriseValidationError);
      
      expect(mockRepository.getEnterprise).not.toHaveBeenCalled();
    });

    it('should propagate repository errors', async () => {
      // Arrange
      const repositoryError = new Error('Database connection failed');
      mockRepository.getEnterprise.mockRejectedValue(repositoryError);

      // Act & Assert
      await expect(service.getEnterprise(mockUserId)).rejects.toThrow(repositoryError);
    });
  });

  // ============================================================================
  // TESTS - createOrUpdateEnterprise (Création)
  // ============================================================================

  describe('createOrUpdateEnterprise - Creation', () => {
    it('should create new enterprise when none exists', async () => {
      // Arrange
      mockRepository.getEnterprise.mockResolvedValue(null);
      mockRepository.createEnterprise.mockResolvedValue(mockEnterprise);

      // Act
      const result = await service.createOrUpdateEnterprise(mockCreateRequest, mockUserId);

      // Assert
      expect(result).toEqual(mockEnterprise);
      expect(mockRepository.getEnterprise).toHaveBeenCalledWith(mockUserId);
      expect(mockRepository.createEnterprise).toHaveBeenCalledWith(mockCreateRequest, mockUserId);
      expect(mockRepository.updateEnterprise).not.toHaveBeenCalled();
    });

    it('should throw validation error when name is missing for creation', async () => {
      // Arrange
      mockRepository.getEnterprise.mockResolvedValue(null);
      const requestWithoutName = { ...mockCreateRequest };
      delete (requestWithoutName as any).name;

      // Act & Assert
      await expect(
        service.createOrUpdateEnterprise(requestWithoutName, mockUserId)
      ).rejects.toThrow(EnterpriseValidationError);
      
      expect(mockRepository.createEnterprise).not.toHaveBeenCalled();
    });

    it('should validate all fields during creation', async () => {
      // Arrange
      mockRepository.getEnterprise.mockResolvedValue(null);
      
      const invalidRequests = [
        // Nom trop long
        { ...mockCreateRequest, name: 'x'.repeat(201) },
        // Secteur trop long
        { ...mockCreateRequest, sector: 'x'.repeat(101) },
        // Taille invalide
        { ...mockCreateRequest, size: 'INVALID' as any },
        // Chiffre d'affaires négatif
        { ...mockCreateRequest, revenue: -1000 },
        // Nombre d'employés invalide
        { ...mockCreateRequest, employeeCount: 0 },
        // URL invalide
        { ...mockCreateRequest, website: 'not-a-url' },
        // Description trop longue
        { ...mockCreateRequest, description: 'x'.repeat(1001) }
      ];

      // Act & Assert
      for (const invalidRequest of invalidRequests) {
        await expect(
          service.createOrUpdateEnterprise(invalidRequest, mockUserId)
        ).rejects.toThrow(EnterpriseValidationError);
      }
      
      expect(mockRepository.createEnterprise).not.toHaveBeenCalled();
    });
  });

  // ============================================================================
  // TESTS - createOrUpdateEnterprise (Mise à jour)
  // ============================================================================

  describe('createOrUpdateEnterprise - Update', () => {
    it('should update existing enterprise', async () => {
      // Arrange
      const updatedEnterprise = { ...mockEnterprise, ...mockUpdateRequest };
      mockRepository.getEnterprise.mockResolvedValue(mockEnterprise);
      mockRepository.updateEnterprise.mockResolvedValue(updatedEnterprise);

      // Act
      const result = await service.createOrUpdateEnterprise(mockUpdateRequest, mockUserId);

      // Assert
      expect(result).toEqual(updatedEnterprise);
      expect(mockRepository.getEnterprise).toHaveBeenCalledWith(mockUserId);
      expect(mockRepository.updateEnterprise).toHaveBeenCalledWith(mockUpdateRequest, mockUserId);
      expect(mockRepository.createEnterprise).not.toHaveBeenCalled();
    });

    it('should allow partial updates', async () => {
      // Arrange
      const partialUpdate = { name: 'Partially Updated Enterprise' };
      const updatedEnterprise = { ...mockEnterprise, ...partialUpdate };
      mockRepository.getEnterprise.mockResolvedValue(mockEnterprise);
      mockRepository.updateEnterprise.mockResolvedValue(updatedEnterprise);

      // Act
      const result = await service.createOrUpdateEnterprise(partialUpdate, mockUserId);

      // Assert
      expect(result).toEqual(updatedEnterprise);
      expect(mockRepository.updateEnterprise).toHaveBeenCalledWith(partialUpdate, mockUserId);
    });

    it('should validate fields during update', async () => {
      // Arrange
      mockRepository.getEnterprise.mockResolvedValue(mockEnterprise);
      
      const invalidUpdate = { name: 'x'.repeat(201) }; // Nom trop long

      // Act & Assert
      await expect(
        service.createOrUpdateEnterprise(invalidUpdate, mockUserId)
      ).rejects.toThrow(EnterpriseValidationError);
      
      expect(mockRepository.updateEnterprise).not.toHaveBeenCalled();
    });
  });

  // ============================================================================
  // TESTS - resetEnterprise
  // ============================================================================

  describe('resetEnterprise', () => {
    it('should reset enterprise successfully', async () => {
      // Arrange
      mockRepository.resetEnterprise.mockResolvedValue();

      // Act
      await service.resetEnterprise(mockUserId);

      // Assert
      expect(mockRepository.resetEnterprise).toHaveBeenCalledWith(mockUserId);
      expect(mockRepository.resetEnterprise).toHaveBeenCalledTimes(1);
    });

    it('should throw error for invalid userId', async () => {
      // Act & Assert
      await expect(service.resetEnterprise('')).rejects.toThrow(EnterpriseValidationError);
      await expect(service.resetEnterprise('   ')).rejects.toThrow(EnterpriseValidationError);
      await expect(service.resetEnterprise(null as any)).rejects.toThrow(EnterpriseValidationError);
      
      expect(mockRepository.resetEnterprise).not.toHaveBeenCalled();
    });

    it('should propagate EnterpriseNotFoundError from repository', async () => {
      // Arrange
      const notFoundError = new EnterpriseNotFoundError(mockUserId);
      mockRepository.resetEnterprise.mockRejectedValue(notFoundError);

      // Act & Assert
      await expect(service.resetEnterprise(mockUserId)).rejects.toThrow(EnterpriseNotFoundError);
    });
  });

  // ============================================================================
  // TESTS - checkEnterpriseExists
  // ============================================================================

  describe('checkEnterpriseExists', () => {
    it('should return true when enterprise exists', async () => {
      // Arrange
      mockRepository.checkEnterpriseExists.mockResolvedValue(true);

      // Act
      const result = await service.checkEnterpriseExists(mockUserId);

      // Assert
      expect(result).toBe(true);
      expect(mockRepository.checkEnterpriseExists).toHaveBeenCalledWith(mockUserId);
    });

    it('should return false when enterprise does not exist', async () => {
      // Arrange
      mockRepository.checkEnterpriseExists.mockResolvedValue(false);

      // Act
      const result = await service.checkEnterpriseExists(mockUserId);

      // Assert
      expect(result).toBe(false);
      expect(mockRepository.checkEnterpriseExists).toHaveBeenCalledWith(mockUserId);
    });

    it('should return false on repository error', async () => {
      // Arrange
      mockRepository.checkEnterpriseExists.mockRejectedValue(new Error('Database error'));

      // Act
      const result = await service.checkEnterpriseExists(mockUserId);

      // Assert
      expect(result).toBe(false);
    });

    it('should throw error for invalid userId', async () => {
      // Act & Assert
      await expect(service.checkEnterpriseExists('')).rejects.toThrow(EnterpriseValidationError);
      await expect(service.checkEnterpriseExists(null as any)).rejects.toThrow(EnterpriseValidationError);
      
      expect(mockRepository.checkEnterpriseExists).not.toHaveBeenCalled();
    });
  });

  // ============================================================================
  // TESTS - Validation détaillée
  // ============================================================================

  describe('Data Validation', () => {
    beforeEach(() => {
      mockRepository.getEnterprise.mockResolvedValue(null);
    });

    it('should validate name field', async () => {
      const testCases = [
        { name: '', shouldFail: true, description: 'empty name' },
        { name: '   ', shouldFail: true, description: 'whitespace only name' },
        { name: 'A', shouldFail: false, description: 'single character name' },
        { name: 'Valid Name', shouldFail: false, description: 'valid name' },
        { name: 'x'.repeat(200), shouldFail: false, description: 'max length name' },
        { name: 'x'.repeat(201), shouldFail: true, description: 'too long name' }
      ];

      for (const testCase of testCases) {
        const request = { ...mockCreateRequest, name: testCase.name };
        
        if (testCase.shouldFail) {
          await expect(
            service.createOrUpdateEnterprise(request, mockUserId)
          ).rejects.toThrow(EnterpriseValidationError);
        } else {
          mockRepository.createEnterprise.mockResolvedValue(mockEnterprise);
          await expect(
            service.createOrUpdateEnterprise(request, mockUserId)
          ).resolves.toBeDefined();
        }
      }
    });

    it('should validate website URL format', async () => {
      const testCases = [
        { website: 'https://valid.com', shouldFail: false },
        { website: 'http://valid.com', shouldFail: false },
        { website: 'https://sub.domain.com/path', shouldFail: false },
        { website: 'not-a-url', shouldFail: true },
        { website: 'ftp://invalid.com', shouldFail: false }, // URL constructor accepts this
        { website: 'invalid', shouldFail: true }
      ];

      for (const testCase of testCases) {
        const request = { ...mockCreateRequest, website: testCase.website };
        
        if (testCase.shouldFail) {
          await expect(
            service.createOrUpdateEnterprise(request, mockUserId)
          ).rejects.toThrow(EnterpriseValidationError);
        } else {
          mockRepository.createEnterprise.mockResolvedValue(mockEnterprise);
          await expect(
            service.createOrUpdateEnterprise(request, mockUserId)
          ).resolves.toBeDefined();
        }
      }
    });

    it('should validate enterprise size enum', async () => {
      const validSizes = ['1-10', '11-250', '251-5000', '5000+'];
      const invalidSizes = ['TPE', 'PME', 'ETI', 'Grande Entreprise', 'SMALL', 'MEDIUM', 'LARGE', 'INVALID'];

      // Test valid sizes
      for (const size of validSizes) {
        const request = { ...mockCreateRequest, size: size as any };
        mockRepository.createEnterprise.mockResolvedValue(mockEnterprise);
        
        await expect(
          service.createOrUpdateEnterprise(request, mockUserId)
        ).resolves.toBeDefined();
      }

      // Test invalid sizes
      for (const size of invalidSizes) {
        const request = { ...mockCreateRequest, size: size as any };
        
        await expect(
          service.createOrUpdateEnterprise(request, mockUserId)
        ).rejects.toThrow(EnterpriseValidationError);
      }
    });

    it('should validate numeric fields', async () => {
      const testCases = [
        // Revenue tests
        { field: 'revenue', value: 0, shouldFail: false },
        { field: 'revenue', value: 1000000, shouldFail: false },
        { field: 'revenue', value: -1, shouldFail: true },
        { field: 'revenue', value: 1000000000000, shouldFail: true }, // Too large
        
        // Employee count tests
        { field: 'employeeCount', value: 1, shouldFail: false },
        { field: 'employeeCount', value: 1000, shouldFail: false },
        { field: 'employeeCount', value: 0, shouldFail: true },
        { field: 'employeeCount', value: -1, shouldFail: true },
        { field: 'employeeCount', value: 20000000, shouldFail: true } // Too large
      ];

      for (const testCase of testCases) {
        const request = { ...mockCreateRequest, [testCase.field]: testCase.value };
        
        if (testCase.shouldFail) {
          await expect(
            service.createOrUpdateEnterprise(request, mockUserId)
          ).rejects.toThrow(EnterpriseValidationError);
        } else {
          mockRepository.createEnterprise.mockResolvedValue(mockEnterprise);
          await expect(
            service.createOrUpdateEnterprise(request, mockUserId)
          ).resolves.toBeDefined();
        }
      }
    });

    it('should validate string field lengths', async () => {
      const testCases = [
        { field: 'sector', maxLength: 100 },
        { field: 'description', maxLength: 1000 },
        { field: 'headquarters', maxLength: 500 }
      ];

      for (const testCase of testCases) {
        // Test valid length
        const validRequest = { 
          ...mockCreateRequest, 
          [testCase.field]: 'x'.repeat(testCase.maxLength) 
        };
        mockRepository.createEnterprise.mockResolvedValue(mockEnterprise);
        await expect(
          service.createOrUpdateEnterprise(validRequest, mockUserId)
        ).resolves.toBeDefined();

        // Test invalid length
        const invalidRequest = { 
          ...mockCreateRequest, 
          [testCase.field]: 'x'.repeat(testCase.maxLength + 1) 
        };
        await expect(
          service.createOrUpdateEnterprise(invalidRequest, mockUserId)
        ).rejects.toThrow(EnterpriseValidationError);
      }
    });

    it('should validate currency code format', async () => {
      const testCases = [
        { currency: 'EUR', shouldFail: false },
        { currency: 'USD', shouldFail: false },
        { currency: 'GBP', shouldFail: false },
        { currency: 'EU', shouldFail: true }, // Too short
        { currency: 'EURO', shouldFail: true }, // Too long
        { currency: '', shouldFail: true } // Empty
      ];

      for (const testCase of testCases) {
        const request = { ...mockCreateRequest, revenueCurrency: testCase.currency };
        
        if (testCase.shouldFail) {
          await expect(
            service.createOrUpdateEnterprise(request, mockUserId)
          ).rejects.toThrow(EnterpriseValidationError);
        } else {
          mockRepository.createEnterprise.mockResolvedValue(mockEnterprise);
          await expect(
            service.createOrUpdateEnterprise(request, mockUserId)
          ).resolves.toBeDefined();
        }
      }
    });
  });

  // ============================================================================
  // TESTS - getServiceStats
  // ============================================================================

  describe('getServiceStats', () => {
    it('should return stats from repository', async () => {
      // Arrange
      const mockStats = { totalEnterprises: 42 };
      mockRepository.getTableStats.mockResolvedValue(mockStats);

      // Act
      const result = await service.getServiceStats();

      // Assert
      expect(result).toEqual(mockStats);
      expect(mockRepository.getTableStats).toHaveBeenCalledTimes(1);
    });

    it('should return default stats on error', async () => {
      // Arrange
      mockRepository.getTableStats.mockRejectedValue(new Error('Database error'));

      // Act
      const result = await service.getServiceStats();

      // Assert
      expect(result).toEqual({ totalEnterprises: 0 });
    });
  });

  // ============================================================================
  // TESTS - Error Handling
  // ============================================================================

  describe('Error Handling', () => {
    it('should handle repository errors gracefully', async () => {
      // Arrange
      const repositoryError = new Error('Database connection failed');
      mockRepository.getEnterprise.mockRejectedValue(repositoryError);

      // Act & Assert
      await expect(service.getEnterprise(mockUserId)).rejects.toThrow(repositoryError);
    });

    it('should preserve domain errors from repository', async () => {
      // Arrange
      const domainError = new EnterpriseNotFoundError(mockUserId);
      mockRepository.resetEnterprise.mockRejectedValue(domainError);

      // Act & Assert
      await expect(service.resetEnterprise(mockUserId)).rejects.toThrow(EnterpriseNotFoundError);
      await expect(service.resetEnterprise(mockUserId)).rejects.toThrow(domainError);
    });

    it('should throw validation errors with descriptive messages', async () => {
      // Act & Assert
      await expect(service.getEnterprise('')).rejects.toThrow('L\'ID utilisateur est requis');
      
      const invalidData = { name: 'x'.repeat(201) };
      mockRepository.getEnterprise.mockResolvedValue(null);
      await expect(
        service.createOrUpdateEnterprise(invalidData, mockUserId)
      ).rejects.toThrow('Le nom ne peut pas dépasser 200 caractères');
    });
  });

  // ============================================================================
  // TESTS - Factory Function
  // ============================================================================

  describe('Factory Function', () => {
    it('should create service instance with provided repository', () => {
      // Act
      const service = createEnterpriseService(mockRepository);

      // Assert
      expect(service).toBeInstanceOf(EnterpriseService);
    });
  });
});