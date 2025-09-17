import { describe, it, expect, beforeEach, vi, afterEach } from 'vitest';

// Mock the API service first
vi.mock('./api.service', () => ({
  apiService: {
    get: vi.fn(),
    post: vi.fn(),
    put: vi.fn(),
    delete: vi.fn()
  }
}));

import { SwotService } from './swot.service';
import { apiService } from './api.service';
import type { SwotItem, CreateSwotItemRequest, UpdateSwotItemRequest } from '$lib/types/domains.types';

describe($t('domains.swotservice'), () => {
  const mockBusinessPlanId = 'bp-123';
  const mockSwotItem: SwotItem = {
    id: 'swot-1',
    businessPlanId: mockBusinessPlanId,
    category: 'strengths',
    title: 'Force principale',
    description: $t('forms.descriptionDeLaForce'),
    actionPlan: 'Plan d\'amplification',
    position: { x: 100, y: 150 },
    createdAt: '2024-01-01T00:00:00Z',
    updatedAt: '2024-01-01T00:00:00Z'
  };

  beforeEach(() => {
    vi.clearAllMocks();
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  describe('getByBusinessPlanId', () => {
    it('should fetch SWOT items for a business plan', async () => {
      const mockItems = [mockSwotItem];
      vi.mocked(apiService.get).mockResolvedValue({ 
        data: mockItems, 
        success: true, 
        timestamp: '2024-01-01T00:00:00Z' 
      });

      const result = await SwotService.getByBusinessPlanId(mockBusinessPlanId);

      expect(apiService.get).toHaveBeenCalledWith(`/swot/business-plan/${mockBusinessPlanId}`);
      expect(result).toEqual(mockItems);
    });

    it('should handle API errors', async () => {
      const error = new Error('API Error');
      vi.mocked(apiService.get).mockRejectedValue(error);

      await expect(SwotService.getByBusinessPlanId(mockBusinessPlanId)).rejects.toThrow('API Error');
    });
  });

  describe('getById', () => {
    it('should fetch a SWOT item by ID', async () => {
      vi.mocked(apiService.get).mockResolvedValue({ 
        data: mockSwotItem, 
        success: true, 
        timestamp: '2024-01-01T00:00:00Z' 
      });

      const result = await SwotService.getById('swot-1');

      expect(apiService.get).toHaveBeenCalledWith('/swot/swot-1');
      expect(result).toEqual(mockSwotItem);
    });
  });

  describe('create', () => {
    it('should create a new SWOT item', async () => {
      const createRequest: CreateSwotItemRequest = {
        businessPlanId: mockBusinessPlanId,
        category: 'strengths',
        title: 'Nouvelle force',
        description: $t('common.forms.description'),
        actionPlan: 'Plan d\'action',
        position: { x: 50, y: 75 }
      };

      vi.mocked(apiService.post).mockResolvedValue({ 
        data: mockSwotItem, 
        success: true, 
        timestamp: '2024-01-01T00:00:00Z' 
      });

      const result = await SwotService.create(createRequest);

      expect(apiService.post).toHaveBeenCalledWith('/swot/bp-123/items', createRequest);
      expect(result).toEqual(mockSwotItem);
    });
  });

  describe('update', () => {
    it('should update a SWOT item', async () => {
      const updateRequest: UpdateSwotItemRequest = {
        id: 'swot-1',
        title: $t('forms.titreModifie'),
        description: $t('forms.descriptionModifiee')
      };

      const updatedItem = { ...mockSwotItem, ...updateRequest };
      vi.mocked(apiService.put).mockResolvedValue({ 
        data: updatedItem, 
        success: true, 
        timestamp: '2024-01-01T00:00:00Z' 
      });

      const result = await SwotService.update('swot-1', updateRequest);

      expect(apiService.put).toHaveBeenCalledWith('/swot/items/swot-1', updateRequest);
      expect(result).toEqual(updatedItem);
    });
  });

  describe('delete', () => {
    it('should delete a SWOT item', async () => {
      vi.mocked(apiService.delete).mockResolvedValue({ 
        data: null, 
        success: true, 
        timestamp: '2024-01-01T00:00:00Z' 
      });

      await SwotService.delete('swot-1');

      expect(apiService.delete).toHaveBeenCalledWith('/swot/items/swot-1');
    });
  });

  describe('exportToPowerPoint', () => {
    it('should export SWOT to PowerPoint', async () => {
      const mockBlob = new Blob(['mock pptx content'], { type: 'application/vnd.openxmlformats-officedocument.presentationml.presentation' });
      vi.mocked(apiService.get).mockResolvedValue({ 
        data: mockBlob, 
        success: true, 
        timestamp: '2024-01-01T00:00:00Z' 
      });

      const result = await SwotService.exportToPowerPoint(mockBusinessPlanId);

      expect(apiService.get).toHaveBeenCalledWith(
        `/swot/business-plan/${mockBusinessPlanId}/export/powerpoint`,
        { responseType: 'blob' }
      );
      expect(result).toEqual(mockBlob);
    });
  });

  describe('getStatistics', () => {
    it('should fetch SWOT statistics', async () => {
      const mockStats = {
        strengths: 3,
        weaknesses: 2,
        opportunities: 4,
        threats: 1,
        total: 10
      };

      vi.mocked(apiService.get).mockResolvedValue({ 
        data: mockStats, 
        success: true, 
        timestamp: '2024-01-01T00:00:00Z' 
      });

      const result = await SwotService.getStatistics(mockBusinessPlanId);

      expect(apiService.get).toHaveBeenCalledWith(`/swot/business-plan/${mockBusinessPlanId}/statistics`);
      expect(result).toEqual(mockStats);
    });
  });
});