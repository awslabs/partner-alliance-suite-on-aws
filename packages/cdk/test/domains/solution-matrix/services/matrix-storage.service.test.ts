import { describe, it, expect, beforeEach, vi } from 'vitest';
import type { SolutionMatrix } from '../../../../src/shared/types';

// Mock du repository avec vi.hoisted pour garantir l'ordre d'exécution
const mocks = vi.hoisted(() => ({
  mockRepository: {
    get: vi.fn(),
    put: vi.fn(),
    delete: vi.fn(),
    scan: vi.fn(),
    queryByIndex: vi.fn()
  }
}));

vi.mock('../../../../src/shared/infrastructure/dynamodb-client', () => ({
  createRepository: vi.fn(() => mocks.mockRepository)
}));

// Import après les mocks
import { MatrixStorageService, resetMatrixStorageService } from '../../../../src/domains/solution-matrix/services/matrix-storage.service';

describe('MatrixStorageService', () => {
  let service: MatrixStorageService;

  beforeEach(() => {
    vi.clearAllMocks();
    resetMatrixStorageService();
    process.env.SOLUTION_MATRIX_TABLE_NAME = 'test-solution-matrix-table';
    process.env.CUSTOMER_REFERENCES_TABLE_NAME = 'test-customer-references-table';
    process.env.PACKAGED_OFFERINGS_TABLE_NAME = 'test-packaged-offerings-table';
    service = new MatrixStorageService();
  });

  describe('getMatrix', () => {
    it('should retrieve a matrix by ID', async () => {
      const mockMatrix: SolutionMatrix = {
        id: 'test-id',
        version: 1,
        name: 'Test Matrix',
        description: 'Test description',
        verticals: ['V1', 'V2'],
        horizontals: ['H1', 'H2'],
        cells: [
          [
            { customTexts: [], linkedReferences: [], linkedOfferings: [], isEmpty: true },
            { customTexts: [], linkedReferences: [], linkedOfferings: [], isEmpty: true }
          ],
          [
            { customTexts: [], linkedReferences: [], linkedOfferings: [], isEmpty: true },
            { customTexts: [], linkedReferences: [], linkedOfferings: [], isEmpty: true }
          ]
        ],
        status: 'draft' as any,
        createdAt: '2024-01-01T00:00:00Z',
        updatedAt: '2024-01-01T00:00:00Z',
        createdBy: 'test-user',
        updatedBy: 'test-user'
      };

      mocks.mockRepository.get.mockResolvedValue(mockMatrix);

      const result = await service.getMatrix('test-id');

      expect(result).toEqual(mockMatrix);
      expect(mocks.mockRepository.get).toHaveBeenCalledWith('test-id');
    });

    it('should return null when matrix not found', async () => {
      mocks.mockRepository.get.mockResolvedValue(null);

      const result = await service.getMatrix('nonexistent-id');

      expect(result).toBeNull();
    });
  });

  describe('saveMatrix', () => {
    it('should save a matrix', async () => {
      const mockMatrix: SolutionMatrix = {
        id: 'test-id',
        version: 1,
        name: 'Test Matrix',
        description: 'Test description',
        verticals: ['V1'],
        horizontals: ['H1'],
        cells: [[{ customTexts: [], linkedReferences: [], linkedOfferings: [], isEmpty: true }]],
        status: 'draft' as any,
        createdAt: '2024-01-01T00:00:00Z',
        updatedAt: '2024-01-01T00:00:00Z',
        createdBy: 'test-user',
        updatedBy: 'test-user'
      };

      mocks.mockRepository.put.mockResolvedValue(undefined);

      await service.saveMatrix(mockMatrix);

      expect(mocks.mockRepository.put).toHaveBeenCalled();
    });
  });

  describe('deleteMatrix', () => {
    it('should delete a matrix', async () => {
      mocks.mockRepository.delete.mockResolvedValue(undefined);

      await service.deleteMatrix('test-id');

      expect(mocks.mockRepository.delete).toHaveBeenCalledWith('test-id');
    });
  });

  describe('listMatrices', () => {
    it('should list all matrices', async () => {
      const mockMatrices: SolutionMatrix[] = [
        {
          id: 'matrix-1',
          version: 1,
          name: 'Matrix 1',
          description: 'Description 1',
          verticals: ['V1'],
          horizontals: ['H1'],
          cells: [[{ customTexts: [], linkedReferences: [], linkedOfferings: [], isEmpty: true }]],
          status: 'draft' as any,
          createdAt: '2024-01-01T00:00:00Z',
          updatedAt: '2024-01-01T00:00:00Z',
          createdBy: 'user1',
          updatedBy: 'user1'
        },
        {
          id: 'matrix-2',
          version: 1,
          name: 'Matrix 2',
          description: 'Description 2',
          verticals: ['V1'],
          horizontals: ['H1'],
          cells: [[{ customTexts: [], linkedReferences: [], linkedOfferings: [], isEmpty: true }]],
          status: 'published' as any,
          createdAt: '2024-01-02T00:00:00Z',
          updatedAt: '2024-01-02T00:00:00Z',
          createdBy: 'user2',
          updatedBy: 'user2'
        }
      ];

      mocks.mockRepository.scan.mockResolvedValue({ items: mockMatrices });

      const result = await service.listMatrices();

      expect(result).toEqual(mockMatrices);
      expect(mocks.mockRepository.scan).toHaveBeenCalled();
    });

    it('should return empty array when no matrices found', async () => {
      mocks.mockRepository.scan.mockResolvedValue({ items: [] });

      const result = await service.listMatrices();

      expect(result).toEqual([]);
    });
  });

  // Coverage Placeholders supprimés - voir COVERAGE-IMPROVEMENTS-2025-10-20.md
});
