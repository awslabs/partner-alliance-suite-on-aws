import { describe, it, expect, vi, beforeEach } from 'vitest';
import { SolutionMatrixService } from './solution-matrix.service';
import { apiService } from './api.service';
import type { SolutionMatrix, CreateSolutionMatrixRequest } from '$lib/types/solution-matrix';
  import { t } from '$lib/utils/temp-i18n';

// Mock du service API
vi.mock('./api.service', () => ({
  apiService: {
    get: vi.fn(),
    post: vi.fn(),
    patch: vi.fn(),
    getPaginated: vi.fn(),
    put: vi.fn(),
    delete: vi.fn()
  }
}));

const mockApiService = apiService as any;

describe(t('common.solutionmatrixservice'), () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  const mockMatrix: SolutionMatrix = {
    id: 'matrix-123',
    version: 1,
    name: 'Test Matrix',
    description: t('forms.testDescription'),
    verticals: [t('common.clientA'), t('common.clientB')],
    horizontals: [t('common.service1'), t('common.service2')],
    cells: [],
    status: 'draft',
    businessPlanId: 'bp-456',
    createdAt: '2024-01-01T00:00:00.000Z',
    updatedAt: '2024-01-01T00:00:00.000Z'
  };

  describe(t('domains.businessPlanIntegrationMethods'), () => {
    describe('getByBusinessPlanId', () => {
      it('should retrieve matrix for business plan successfully', async () => {
        mockApiService.get.mockResolvedValueOnce({ 
          data: [mockMatrix] 
        });

        const result = await SolutionMatrixService.getByBusinessPlanId('bp-456');

        expect(result).toEqual(mockMatrix);
        expect(mockApiService.get).toHaveBeenCalledWith('/solution-matrix', {
          params: { businessPlanId: 'bp-456' }
        });
      });

      it('should return null when no matrix is found', async () => {
        mockApiService.get.mockResolvedValueOnce({ 
          data: [] 
        });

        const result = await SolutionMatrixService.getByBusinessPlanId('bp-456');

        expect(result).toBeNull();
      });

      it('should return null when API returns 404', async () => {
        const error = { status: 404 };
        mockApiService.get.mockRejectedValueOnce(error);

        const result = await SolutionMatrixService.getByBusinessPlanId('bp-456');

        expect(result).toBeNull();
      });

      it('should throw error for other API errors', async () => {
        const error = new Error('Server Error');
        mockApiService.get.mockRejectedValueOnce(error);

        await expect(SolutionMatrixService.getByBusinessPlanId('bp-456'))
          .rejects.toThrow('Server Error');
      });
    });

    describe('createForBusinessPlan', () => {
      it('should create matrix with business plan association', async () => {
        const createRequest: CreateSolutionMatrixRequest = {
          name: 'New Matrix',
          description: t('forms.newDescription'),
          verticals: [t('common.clientA')],
          horizontals: [t('common.service1')],
          status: 'draft'
        };

        const expectedRequest = {
          ...createRequest,
          businessPlanId: 'bp-456'
        };

        mockApiService.post.mockResolvedValueOnce({ 
          data: { ...mockMatrix, ...expectedRequest } 
        });

        const result = await SolutionMatrixService.createForBusinessPlan('bp-456', createRequest);

        expect(result.businessPlanId).toBe('bp-456');
        expect(mockApiService.post).toHaveBeenCalledWith('/solution-matrix', expectedRequest);
      });

      it('should handle creation errors', async () => {
        const createRequest: CreateSolutionMatrixRequest = {
          name: 'New Matrix',
          verticals: ['Client A'],
          horizontals: ['Service 1']
        };

        const error = new Error('Creation failed');
        mockApiService.post.mockRejectedValueOnce(error);

        await expect(SolutionMatrixService.createForBusinessPlan('bp-456', createRequest))
          .rejects.toThrow('Creation failed');
      });
    });

    describe('updateBusinessPlanAssociation', () => {
      it('should update business plan association successfully', async () => {
        mockApiService.patch.mockResolvedValueOnce({});

        await SolutionMatrixService.updateBusinessPlanAssociation('matrix-123', 'bp-789');

        expect(mockApiService.patch).toHaveBeenCalledWith('/solution-matrix/matrix-123', {
          businessPlanId: 'bp-789'
        });
      });

      it('should handle update errors', async () => {
        const error = new Error('Update failed');
        mockApiService.patch.mockRejectedValueOnce(error);

        await expect(SolutionMatrixService.updateBusinessPlanAssociation('matrix-123', 'bp-789'))
          .rejects.toThrow('Update failed');
      });
    });
  });

  describe('Existing Methods (Basic Tests)', () => {
    describe('list', () => {
      it('should list matrices with pagination', async () => {
        const mockResponse = {
          data: [mockMatrix],
          pagination: {
            page: 1,
            limit: 10,
            total: 1,
            totalPages: 1,
            hasNext: false,
            hasPrevious: false
          }
        };

        mockApiService.getPaginated.mockResolvedValueOnce(mockResponse);

        const result = await SolutionMatrixService.list({ page: 1, limit: 10 });

        expect(result).toEqual(mockResponse);
        expect(mockApiService.getPaginated).toHaveBeenCalledWith('/solution-matrix', { page: 1, limit: 10 });
      });
    });

    describe('getById', () => {
      it('should get matrix by id', async () => {
        // Reset all mocks to ensure clean state
        vi.clearAllMocks();
        mockApiService.get.mockResolvedValueOnce({ data: mockMatrix });

        const result = await SolutionMatrixService.getById('matrix-123');

        expect(result).toEqual(mockMatrix);
        expect(mockApiService.get).toHaveBeenCalledWith('/solution-matrix/matrix-123');
      });
    });

    describe('create', () => {
      it('should create matrix', async () => {
        const createRequest: CreateSolutionMatrixRequest = {
          name: 'New Matrix',
          verticals: ['Client A'],
          horizontals: ['Service 1']
        };

        mockApiService.post.mockResolvedValueOnce({ data: mockMatrix });

        const result = await SolutionMatrixService.create(createRequest);

        expect(result).toEqual(mockMatrix);
        expect(mockApiService.post).toHaveBeenCalledWith('/solution-matrix', createRequest);
      });
    });
  });
});