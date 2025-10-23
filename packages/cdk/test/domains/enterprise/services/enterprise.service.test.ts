// ============================================================================
// ENTERPRISE SERVICE - TESTS UNITAIRES
// ============================================================================

import { describe, it, expect, beforeEach, vi } from 'vitest';
import { EnterpriseService } from '../../../../src/domains/enterprise/services/enterprise.service';
import { EnterpriseRepository } from '../../../../src/domains/enterprise/infrastructure/enterprise.repository';
import {
    EnterpriseNotFoundError,
    EnterpriseValidationError,
    EnterpriseAlreadyExistsError
} from '../../../../src/domains/enterprise/types/enterprise.types';
import type {
    Enterprise,
    CreateEnterpriseRequest,
    UpdateEnterpriseRequest
} from '../../../../src/shared/types/index';

// ============================================================================
// MOCK REPOSITORY
// ============================================================================

vi.mock('../../../../src/domains/enterprise/infrastructure/enterprise.repository');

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
    revenue: 5000000,
    revenueCurrency: 'EUR',
    employeeCount: 150,
    headquarters: 'Paris, France',
    website: 'https://test-enterprise.com',
    description: 'A test enterprise for unit testing',
    strategy: 'Innovation and growth',
    isAIGenerated: false,
    createdAt: '2024-01-01T00:00:00.000Z',
    updatedAt: '2024-01-01T00:00:00.000Z',
    createdBy: mockUserId
};

const mockCreateRequest: CreateEnterpriseRequest = {
    name: 'New Enterprise',
    sector: 'Finance',
    size: '5000+',
    revenue: 10000000,
    revenueCurrency: 'EUR',
    employeeCount: 500,
    headquarters: 'London, UK',
    website: 'https://new-enterprise.com',
    description: 'A new enterprise',
    strategy: 'Market expansion'
};

const mockUpdateRequest: UpdateEnterpriseRequest = {
    name: 'Updated Enterprise',
    sector: 'Healthcare',
    revenue: 7500000
};

// ============================================================================
// TESTS
// ============================================================================

describe('EnterpriseService', () => {
    let service: EnterpriseService;
    let mockRepository: EnterpriseRepository;

    beforeEach(() => {
        mockRepository = new EnterpriseRepository('test-table');
        service = new EnterpriseService(mockRepository);
        vi.clearAllMocks();
    });

    // ==========================================================================
    // GET ENTERPRISE
    // ==========================================================================

    describe('getEnterprise', () => {
        it('should retrieve enterprise successfully', async () => {
            vi.spyOn(mockRepository, 'getEnterprise').mockResolvedValue(mockEnterprise);

            const result = await service.getEnterprise(mockUserId);

            expect(result).toEqual(mockEnterprise);
            expect(mockRepository.getEnterprise).toHaveBeenCalledWith(mockUserId);
        });

        it('should return null when no enterprise exists', async () => {
            vi.spyOn(mockRepository, 'getEnterprise').mockResolvedValue(null);

            const result = await service.getEnterprise(mockUserId);

            expect(result).toBeNull();
            expect(mockRepository.getEnterprise).toHaveBeenCalledWith(mockUserId);
        });

        it('should throw error for invalid userId', async () => {
            await expect(service.getEnterprise('')).rejects.toThrow(EnterpriseValidationError);
            await expect(service.getEnterprise('   ')).rejects.toThrow(EnterpriseValidationError);
        });

        it('should propagate repository errors', async () => {
            const error = new Error('Database error');
            vi.spyOn(mockRepository, 'getEnterprise').mockRejectedValue(error);

            await expect(service.getEnterprise(mockUserId)).rejects.toThrow('Database error');
        });
    });

    // ==========================================================================
    // CREATE OR UPDATE ENTERPRISE
    // ==========================================================================

    describe('createOrUpdateEnterprise', () => {
        describe('creation', () => {
            it('should create new enterprise successfully', async () => {
                vi.spyOn(mockRepository, 'getEnterprise').mockResolvedValue(null);
                vi.spyOn(mockRepository, 'createEnterprise').mockResolvedValue(mockEnterprise);

                const result = await service.createOrUpdateEnterprise(mockCreateRequest, mockUserId);

                expect(result).toEqual(mockEnterprise);
                expect(mockRepository.getEnterprise).toHaveBeenCalledWith(mockUserId);
                expect(mockRepository.createEnterprise).toHaveBeenCalledWith(mockCreateRequest, mockUserId);
            });

            it('should throw error when name is missing for creation', async () => {
                vi.spyOn(mockRepository, 'getEnterprise').mockResolvedValue(null);

                const invalidRequest = { ...mockCreateRequest, name: undefined };

                await expect(
                    service.createOrUpdateEnterprise(invalidRequest as any, mockUserId)
                ).rejects.toThrow(EnterpriseValidationError);
            });

            it('should validate name length on creation', async () => {
                vi.spyOn(mockRepository, 'getEnterprise').mockResolvedValue(null);

                const longName = 'A'.repeat(201);
                const invalidRequest = { ...mockCreateRequest, name: longName };

                await expect(
                    service.createOrUpdateEnterprise(invalidRequest, mockUserId)
                ).rejects.toThrow(EnterpriseValidationError);
            });
        });

        describe('update', () => {
            it('should update existing enterprise successfully', async () => {
                const updatedEnterprise = { ...mockEnterprise, ...mockUpdateRequest };

                vi.spyOn(mockRepository, 'getEnterprise').mockResolvedValue(mockEnterprise);
                vi.spyOn(mockRepository, 'updateEnterprise').mockResolvedValue(updatedEnterprise);

                const result = await service.createOrUpdateEnterprise(mockUpdateRequest, mockUserId);

                expect(result).toEqual(updatedEnterprise);
                expect(mockRepository.getEnterprise).toHaveBeenCalledWith(mockUserId);
                expect(mockRepository.updateEnterprise).toHaveBeenCalledWith(mockUpdateRequest, mockUserId);
            });

            it('should allow partial updates', async () => {
                const partialUpdate = { name: 'Partially Updated' };
                const updatedEnterprise = { ...mockEnterprise, name: 'Partially Updated' };

                vi.spyOn(mockRepository, 'getEnterprise').mockResolvedValue(mockEnterprise);
                vi.spyOn(mockRepository, 'updateEnterprise').mockResolvedValue(updatedEnterprise);

                const result = await service.createOrUpdateEnterprise(partialUpdate, mockUserId);

                expect(result.name).toBe('Partially Updated');
                expect(mockRepository.updateEnterprise).toHaveBeenCalledWith(partialUpdate, mockUserId);
            });
        });

        describe('validation', () => {
            it('should throw error for invalid userId', async () => {
                await expect(
                    service.createOrUpdateEnterprise(mockCreateRequest, '')
                ).rejects.toThrow(EnterpriseValidationError);
            });

            it('should validate revenue is positive', async () => {
                vi.spyOn(mockRepository, 'getEnterprise').mockResolvedValue(null);

                const invalidRequest = { ...mockCreateRequest, revenue: -1000 };

                await expect(
                    service.createOrUpdateEnterprise(invalidRequest, mockUserId)
                ).rejects.toThrow(EnterpriseValidationError);
            });

            it('should validate employeeCount is positive', async () => {
                vi.spyOn(mockRepository, 'getEnterprise').mockResolvedValue(null);

                const invalidRequest = { ...mockCreateRequest, employeeCount: -50 };

                await expect(
                    service.createOrUpdateEnterprise(invalidRequest, mockUserId)
                ).rejects.toThrow(EnterpriseValidationError);
            });

            it('should validate website URL format', async () => {
                vi.spyOn(mockRepository, 'getEnterprise').mockResolvedValue(null);

                const invalidRequest = { ...mockCreateRequest, website: 'not-a-url' };

                await expect(
                    service.createOrUpdateEnterprise(invalidRequest, mockUserId)
                ).rejects.toThrow(EnterpriseValidationError);
            });

            it('should validate enterprise size enum', async () => {
                vi.spyOn(mockRepository, 'getEnterprise').mockResolvedValue(null);

                const invalidRequest = { ...mockCreateRequest, size: 'INVALID_SIZE' as any };

                await expect(
                    service.createOrUpdateEnterprise(invalidRequest, mockUserId)
                ).rejects.toThrow(EnterpriseValidationError);
            });

            it('should validate string field lengths', async () => {
                vi.spyOn(mockRepository, 'getEnterprise').mockResolvedValue(null);

                const longDescription = 'A'.repeat(1001);
                const invalidRequest = { ...mockCreateRequest, description: longDescription };

                await expect(
                    service.createOrUpdateEnterprise(invalidRequest, mockUserId)
                ).rejects.toThrow(EnterpriseValidationError);
            });

            it('should validate currency code format', async () => {
                vi.spyOn(mockRepository, 'getEnterprise').mockResolvedValue(null);

                const invalidRequest = { ...mockCreateRequest, revenueCurrency: 'EURO' };

                await expect(
                    service.createOrUpdateEnterprise(invalidRequest, mockUserId)
                ).rejects.toThrow(EnterpriseValidationError);
            });
        });
    });

    // ==========================================================================
    // RESET ENTERPRISE
    // ==========================================================================

    describe('resetEnterprise', () => {
        it('should reset enterprise successfully', async () => {
            vi.spyOn(mockRepository, 'resetEnterprise').mockResolvedValue(undefined);

            await service.resetEnterprise(mockUserId);

            expect(mockRepository.resetEnterprise).toHaveBeenCalledWith(mockUserId);
        });

        it('should throw error for invalid userId', async () => {
            await expect(service.resetEnterprise('')).rejects.toThrow(EnterpriseValidationError);
        });

        it('should propagate EnterpriseNotFoundError from repository', async () => {
            const error = new EnterpriseNotFoundError(mockUserId);
            vi.spyOn(mockRepository, 'resetEnterprise').mockRejectedValue(error);

            await expect(service.resetEnterprise(mockUserId)).rejects.toThrow(EnterpriseNotFoundError);
        });
    });

    // ==========================================================================
    // CHECK ENTERPRISE EXISTS
    // ==========================================================================

    describe('checkEnterpriseExists', () => {
        it('should return true when enterprise exists', async () => {
            vi.spyOn(mockRepository, 'checkEnterpriseExists').mockResolvedValue(true);

            const result = await service.checkEnterpriseExists(mockUserId);

            expect(result).toBe(true);
            expect(mockRepository.checkEnterpriseExists).toHaveBeenCalledWith(mockUserId);
        });

        it('should return false when enterprise does not exist', async () => {
            vi.spyOn(mockRepository, 'checkEnterpriseExists').mockResolvedValue(false);

            const result = await service.checkEnterpriseExists(mockUserId);

            expect(result).toBe(false);
        });

        it('should return false on repository error', async () => {
            vi.spyOn(mockRepository, 'checkEnterpriseExists').mockRejectedValue(new Error('DB error'));

            const result = await service.checkEnterpriseExists(mockUserId);

            expect(result).toBe(false);
        });

        it('should throw error for invalid userId', async () => {
            await expect(service.checkEnterpriseExists('')).rejects.toThrow(EnterpriseValidationError);
        });

        describe('validation', () => {
            it('should validate name field', async () => {
                vi.spyOn(mockRepository, 'getEnterprise').mockResolvedValue(null);

                const invalidRequest = { ...mockCreateRequest, name: '' };

                await expect(
                    service.createOrUpdateEnterprise(invalidRequest, mockUserId)
                ).rejects.toThrow(EnterpriseValidationError);
            });

            it('should validate website URL format', async () => {
                vi.spyOn(mockRepository, 'getEnterprise').mockResolvedValue(null);

                const invalidRequest = { ...mockCreateRequest, website: 'not-a-url' };

                await expect(
                    service.createOrUpdateEnterprise(invalidRequest, mockUserId)
                ).rejects.toThrow(EnterpriseValidationError);
            });

            it('should validate enterprise size enum', async () => {
                vi.spyOn(mockRepository, 'getEnterprise').mockResolvedValue(null);

                const invalidRequest = { ...mockCreateRequest, size: 'INVALID' as any };

                await expect(
                    service.createOrUpdateEnterprise(invalidRequest, mockUserId)
                ).rejects.toThrow(EnterpriseValidationError);
            });

            it('should validate numeric fields', async () => {
                vi.spyOn(mockRepository, 'getEnterprise').mockResolvedValue(null);

                const invalidRequest = { ...mockCreateRequest, revenue: -1000 };

                await expect(
                    service.createOrUpdateEnterprise(invalidRequest, mockUserId)
                ).rejects.toThrow(EnterpriseValidationError);
            });

            it('should validate string field lengths', async () => {
                vi.spyOn(mockRepository, 'getEnterprise').mockResolvedValue(null);

                const longName = 'A'.repeat(201);
                const invalidRequest = { ...mockCreateRequest, name: longName };

                await expect(
                    service.createOrUpdateEnterprise(invalidRequest, mockUserId)
                ).rejects.toThrow(EnterpriseValidationError);
            });

            it('should validate currency code format', async () => {
                vi.spyOn(mockRepository, 'getEnterprise').mockResolvedValue(null);

                const invalidRequest = { ...mockCreateRequest, revenueCurrency: 'EURO' };

                await expect(
                    service.createOrUpdateEnterprise(invalidRequest, mockUserId)
                ).rejects.toThrow(EnterpriseValidationError);
            });
        });
    });

    // ==========================================================================
    // DATA VALIDATION - TYPE CHECKS
    // ==========================================================================

    describe('Type validation coverage', () => {
        it('should validate name is a string', async () => {
            vi.spyOn(mockRepository, 'getEnterprise').mockResolvedValue(null);

            const invalidRequest = { ...mockCreateRequest, name: 123 as any };

            await expect(
                service.createOrUpdateEnterprise(invalidRequest, mockUserId)
            ).rejects.toThrow(EnterpriseValidationError);
        });

        it('should validate sector is a string', async () => {
            vi.spyOn(mockRepository, 'getEnterprise').mockResolvedValue(null);

            const invalidRequest = { ...mockCreateRequest, sector: 123 as any };

            await expect(
                service.createOrUpdateEnterprise(invalidRequest, mockUserId)
            ).rejects.toThrow(EnterpriseValidationError);
        });

        it('should validate website is a string', async () => {
            vi.spyOn(mockRepository, 'getEnterprise').mockResolvedValue(null);

            const invalidRequest = { ...mockCreateRequest, website: 123 as any };

            await expect(
                service.createOrUpdateEnterprise(invalidRequest, mockUserId)
            ).rejects.toThrow(EnterpriseValidationError);
        });

        it('should validate description is a string', async () => {
            vi.spyOn(mockRepository, 'getEnterprise').mockResolvedValue(null);

            const invalidRequest = { ...mockCreateRequest, description: 123 as any };

            await expect(
                service.createOrUpdateEnterprise(invalidRequest, mockUserId)
            ).rejects.toThrow(EnterpriseValidationError);
        });

        it('should validate headquarters is a string', async () => {
            vi.spyOn(mockRepository, 'getEnterprise').mockResolvedValue(null);

            const invalidRequest = { ...mockCreateRequest, headquarters: 123 as any };

            await expect(
                service.createOrUpdateEnterprise(invalidRequest, mockUserId)
            ).rejects.toThrow(EnterpriseValidationError);
        });

        it('should validate strategy is a string', async () => {
            vi.spyOn(mockRepository, 'getEnterprise').mockResolvedValue(null);

            const invalidRequest = { ...mockCreateRequest, strategy: 123 as any };

            await expect(
                service.createOrUpdateEnterprise(invalidRequest, mockUserId)
            ).rejects.toThrow(EnterpriseValidationError);
        });

        it('should validate revenueCurrency is a string', async () => {
            vi.spyOn(mockRepository, 'getEnterprise').mockResolvedValue(null);

            const invalidRequest = { ...mockCreateRequest, revenueCurrency: 123 as any };

            await expect(
                service.createOrUpdateEnterprise(invalidRequest, mockUserId)
            ).rejects.toThrow(EnterpriseValidationError);
        });

        it('should accept valid website with empty string', async () => {
            vi.spyOn(mockRepository, 'getEnterprise').mockResolvedValue(null);
            vi.spyOn(mockRepository, 'createEnterprise').mockResolvedValue(mockEnterprise);

            const validRequest = { ...mockCreateRequest, website: '   ' };

            const result = await service.createOrUpdateEnterprise(validRequest, mockUserId);

            expect(result).toBeDefined();
        });

        it('should validate revenue is a number', async () => {
            vi.spyOn(mockRepository, 'getEnterprise').mockResolvedValue(null);

            const invalidRequest = { ...mockCreateRequest, revenue: '1000' as any };

            await expect(
                service.createOrUpdateEnterprise(invalidRequest, mockUserId)
            ).rejects.toThrow(EnterpriseValidationError);
        });

        it('should validate employeeCount is a number', async () => {
            vi.spyOn(mockRepository, 'getEnterprise').mockResolvedValue(null);

            const invalidRequest = { ...mockCreateRequest, employeeCount: '100' as any };

            await expect(
                service.createOrUpdateEnterprise(invalidRequest, mockUserId)
            ).rejects.toThrow(EnterpriseValidationError);
        });
    });

  // Coverage Placeholders supprimés - voir COVERAGE-IMPROVEMENTS-2025-10-20.md
});
