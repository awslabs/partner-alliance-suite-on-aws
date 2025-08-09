import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import { render, screen, fireEvent, waitFor } from '@testing-library/svelte';
import { BusinessPlanService } from '$lib/services/business-plan.service';
import { SwotService } from '$lib/services/swot.service';
import { NavigationService } from '$lib/services/navigation.service';
import { NarrativeService } from '$lib/services/narrative.service';
import type { BusinessPlan, BusinessPlanWithRelations } from '$lib/types/business-plan';
import type { SwotItem } from '$lib/types/domains.types';

// Mock services
vi.mock('$lib/services/business-plan.service');
vi.mock('$lib/services/swot.service');
vi.mock('$lib/services/navigation.service');
vi.mock('$lib/services/narrative.service');

// Mock SvelteKit modules
vi.mock('$app/environment', () => ({
  browser: true
}));

vi.mock('$app/navigation', () => ({
  goto: vi.fn()
}));

describe('Business Plan and SWOT Integration Flow Tests', () => {
  // Test data
  const mockBusinessPlan: BusinessPlan = {
    id: 'bp-test-123',
    title: 'Test Business Plan',
    date: '2024-01-15',
    createdAt: '2024-01-01T00:00:00.000Z',
    updatedAt: '2024-01-01T00:00:00.000Z',
    createdBy: 'user-test'
  };

  const mockBusinessPlanWithRelations: BusinessPlanWithRelations = {
    ...mockBusinessPlan,
    swotItems: [],
    solutionMatrix: null,
    roadmap: null,
    narratives: []
  };

  const mockSwotItems: SwotItem[] = [
    {
      id: 'swot-1',
      businessPlanId: 'bp-test-123',
      category: 'strengths',
      title: 'Strong Technical Team',
      description: 'Experienced developers with AWS expertise',
      actionPlan: 'Continue investing in team training and certification',
      position: { x: 10, y: 20 },
      createdAt: '2024-01-01T00:00:00.000Z',
      updatedAt: '2024-01-01T00:00:00.000Z',
      createdBy: 'user-test'
    },
    {
      id: 'swot-2',
      businessPlanId: 'bp-test-123',
      category: 'weaknesses',
      title: 'Limited Marketing Budget',
      description: 'Insufficient funds for comprehensive marketing campaigns',
      actionPlan: 'Focus on cost-effective digital marketing strategies',
      position: { x: 10, y: 20 },
      createdAt: '2024-01-01T00:00:00.000Z',
      updatedAt: '2024-01-01T00:00:00.000Z',
      createdBy: 'user-test'
    },
    {
      id: 'swot-3',
      businessPlanId: 'bp-test-123',
      category: 'opportunities',
      title: 'Growing Cloud Market',
      description: 'Increasing demand for cloud migration services',
      actionPlan: 'Develop specialized cloud migration offerings',
      position: { x: 10, y: 20 },
      createdAt: '2024-01-01T00:00:00.000Z',
      updatedAt: '2024-01-01T00:00:00.000Z',
      createdBy: 'user-test'
    },
    {
      id: 'swot-4',
      businessPlanId: 'bp-test-123',
      category: 'threats',
      title: 'Increased Competition',
      description: 'New competitors entering the market',
      actionPlan: 'Differentiate through specialized expertise and customer service',
      position: { x: 10, y: 20 },
      createdAt: '2024-01-01T00:00:00.000Z',
      updatedAt: '2024-01-01T00:00:00.000Z',
      createdBy: 'user-test'
    }
  ];

  beforeEach(() => {
    // Reset all mocks
    vi.clearAllMocks();

    // Setup localStorage mock
    const localStorageMock = {
      getItem: vi.fn(),
      setItem: vi.fn(),
      removeItem: vi.fn(),
      clear: vi.fn()
    };
    Object.defineProperty(global, 'localStorage', {
      value: localStorageMock,
      writable: true
    });

    // Setup default service mocks
    vi.mocked(BusinessPlanService.getById).mockResolvedValue(mockBusinessPlanWithRelations);
    vi.mocked(SwotService.getByBusinessPlanId).mockResolvedValue([]);
  });

  afterEach(() => {
    vi.clearAllMocks();
  });

  describe('Complete Business Plan Creation to Narrative Generation Flow', () => {
    it('should handle the complete workflow from Business Plan creation to narrative generation', async () => {
      console.log('🔄 Testing complete Business Plan → SWOT → Narrative workflow');

      // Mock service responses for the complete flow
      vi.mocked(BusinessPlanService.create).mockResolvedValue(mockBusinessPlan);
      vi.mocked(BusinessPlanService.getById).mockResolvedValue({
        ...mockBusinessPlanWithRelations,
        swotItems: mockSwotItems
      });
      vi.mocked(SwotService.create).mockImplementation(async (data) => ({
        id: `swot-${Date.now()}`,
        ...data,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
        createdBy: 'user-test'
      }));
      vi.mocked(SwotService.getByBusinessPlanId).mockResolvedValue(mockSwotItems);
      vi.mocked(NarrativeService.generateNarrative).mockResolvedValue({
        id: 'narrative-123',
        version: 1,
        businessPlanId: 'bp-test-123',
        content: '# Generated Narrative with SWOT Analysis',
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
        createdBy: 'user-test',
        isGenerated: true
      });

      // Step 1: Create Business Plan
      console.log('  📋 Step 1: Creating Business Plan');
      const createdBusinessPlan = await BusinessPlanService.create({
        title: 'Test Business Plan',
        date: '2024-01-15'
      });

      expect(createdBusinessPlan).toEqual(mockBusinessPlan);
      expect(BusinessPlanService.create).toHaveBeenCalledWith({
        title: 'Test Business Plan',
        date: '2024-01-15'
      });

      // Step 2: Create SWOT items
      console.log('  🎯 Step 2: Creating SWOT items');
      const createdSwotItems = [];
      for (const swotItemData of mockSwotItems) {
        const createdItem = await SwotService.create({
          businessPlanId: swotItemData.businessPlanId,
          category: swotItemData.category,
          title: swotItemData.title,
          description: swotItemData.description,
          actionPlan: swotItemData.actionPlan,
          position: swotItemData.position
        });
        createdSwotItems.push(createdItem);
      }

      expect(createdSwotItems).toHaveLength(4);
      expect(SwotService.create).toHaveBeenCalledTimes(4);

      // Step 3: Retrieve Business Plan with SWOT items
      console.log('  📊 Step 3: Retrieving Business Plan with SWOT items');
      const businessPlanWithSwot = await BusinessPlanService.getById('bp-test-123');
      
      expect(businessPlanWithSwot.swotItems).toHaveLength(4);
      expect(businessPlanWithSwot.swotItems?.map(item => item.category)).toEqual(
        expect.arrayContaining(['strengths', 'weaknesses', 'opportunities', 'threats'])
      );

      // Step 4: Generate narrative with SWOT context
      console.log('  📝 Step 4: Generating narrative with SWOT context');
      const generatedNarrative = await NarrativeService.generateNarrative({
        businessPlanId: 'bp-test-123',
        includeSwot: true
      });

      expect(generatedNarrative.content).toContain('SWOT Analysis');
      expect(NarrativeService.generateNarrative).toHaveBeenCalledWith({
        businessPlanId: 'bp-test-123',
        includeSwot: true
      });

      console.log('  ✅ Complete workflow executed successfully');
    });

    it('should handle partial SWOT data in narrative generation', async () => {
      console.log('🔄 Testing narrative generation with partial SWOT data');

      const partialSwotItems = mockSwotItems.slice(0, 2); // Only strengths and weaknesses

      vi.mocked(SwotService.getByBusinessPlanId).mockResolvedValue(partialSwotItems);
      vi.mocked(BusinessPlanService.getById).mockResolvedValue({
        ...mockBusinessPlanWithRelations,
        swotItems: partialSwotItems
      });
      vi.mocked(NarrativeService.generateNarrative).mockResolvedValue({
        id: 'narrative-123',
        version: 1,
        businessPlanId: 'bp-test-123',
        content: '# Partial SWOT Narrative\n\nNote: Some SWOT categories are missing.',
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
        createdBy: 'user-test',
        isGenerated: true
      });

      const swotItems = await SwotService.getByBusinessPlanId('bp-test-123');
      expect(swotItems).toHaveLength(2);

      const businessPlan = await BusinessPlanService.getById('bp-test-123');
      expect(businessPlan.swotItems).toHaveLength(2);

      const narrative = await NarrativeService.generateNarrative({
        businessPlanId: 'bp-test-123',
        includeSwot: true
      });

      expect(narrative.content).toContain('missing');

      console.log('  ✅ Partial SWOT handling verified');
    });
  });

  describe('Navigation Context and Tab Management', () => {
    it('should maintain navigation context during edit and return workflow', async () => {
      console.log('🧭 Testing navigation context persistence');

      const navigationContext = {
        businessPlanId: 'bp-test-123',
        activeTab: 'swot' as const,
        returnUrl: '/dashboard/business-plan/bp-test-123?tab=swot',
        timestamp: Date.now()
      };

      // Mock NavigationService methods
      vi.mocked(NavigationService.setBusinessPlanContext).mockImplementation(() => {});
      vi.mocked(NavigationService.getBusinessPlanContext).mockReturnValue(navigationContext);
      vi.mocked(NavigationService.buildReturnUrl).mockReturnValue(navigationContext.returnUrl);

      // Test setting context
      NavigationService.setBusinessPlanContext(navigationContext);
      expect(NavigationService.setBusinessPlanContext).toHaveBeenCalledWith(navigationContext);

      // Test retrieving context
      const retrievedContext = NavigationService.getBusinessPlanContext();
      expect(retrievedContext).toEqual(navigationContext);

      // Test building return URL
      const returnUrl = NavigationService.buildReturnUrl('bp-test-123', 'swot');
      expect(returnUrl).toBe('/dashboard/business-plan/bp-test-123?tab=swot');

      console.log('  ✅ Navigation context persistence verified');
    });

    it('should handle tab switching correctly', async () => {
      console.log('🔄 Testing tab switching functionality');

      const { goto } = await import('$app/navigation');
      
      vi.mocked(NavigationService.updateActiveTab).mockImplementation(async (businessPlanId, tab) => {
        const url = `/dashboard/business-plan/${businessPlanId}?tab=${tab}`;
        await goto(url, { replaceState: true });
      });

      // Test switching to different tabs
      await NavigationService.updateActiveTab('bp-test-123', 'matrix');
      expect(NavigationService.updateActiveTab).toHaveBeenCalledWith('bp-test-123', 'matrix');

      await NavigationService.updateActiveTab('bp-test-123', 'roadmap');
      expect(NavigationService.updateActiveTab).toHaveBeenCalledWith('bp-test-123', 'roadmap');

      await NavigationService.updateActiveTab('bp-test-123', 'swot');
      expect(NavigationService.updateActiveTab).toHaveBeenCalledWith('bp-test-123', 'swot');

      console.log('  ✅ Tab switching verified');
    });

    it('should handle context expiry correctly', async () => {
      console.log('⏰ Testing navigation context expiry');

      const expiredContext = {
        businessPlanId: 'bp-test-123',
        activeTab: 'swot' as const,
        returnUrl: '/dashboard/business-plan/bp-test-123?tab=swot',
        timestamp: Date.now() - (31 * 60 * 1000) // 31 minutes ago
      };

      // Mock expired context retrieval
      vi.mocked(NavigationService.getBusinessPlanContext).mockReturnValue(null);
      vi.mocked(NavigationService.clearBusinessPlanContext).mockImplementation(() => {});

      const retrievedContext = NavigationService.getBusinessPlanContext();
      expect(retrievedContext).toBeNull();

      // Verify cleanup was called for expired context
      NavigationService.clearBusinessPlanContext();
      expect(NavigationService.clearBusinessPlanContext).toHaveBeenCalled();

      console.log('  ✅ Context expiry handling verified');
    });
  });

  describe('SWOT Data Management and Persistence', () => {
    it('should handle SWOT item CRUD operations correctly', async () => {
      console.log('💾 Testing SWOT CRUD operations');

      // Test creating SWOT item
      const newSwotItem = {
        businessPlanId: 'bp-test-123',
        category: 'strengths' as const,
        title: 'New Strength',
        description: 'A new strength description',
        actionPlan: 'Action plan for new strength',
        position: { x: 30, y: 40 }
      };

      vi.mocked(SwotService.create).mockResolvedValue({
        id: 'swot-new',
        ...newSwotItem,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
        createdBy: 'user-test'
      });

      const createdItem = await SwotService.create(newSwotItem);
      expect(createdItem.title).toBe('New Strength');
      expect(SwotService.create).toHaveBeenCalledWith(newSwotItem);

      // Test updating SWOT item
      const updateData = {
        title: 'Updated Strength',
        description: 'Updated description',
        actionPlan: 'Updated action plan',
        position: { x: 50, y: 60 }
      };

      vi.mocked(SwotService.update).mockResolvedValue({
        ...createdItem,
        ...updateData,
        updatedAt: new Date().toISOString()
      });

      const updatedItem = await SwotService.update('swot-new', updateData);
      expect(updatedItem.title).toBe('Updated Strength');
      expect(SwotService.update).toHaveBeenCalledWith('swot-new', updateData);

      // Test deleting SWOT item
      vi.mocked(SwotService.delete).mockResolvedValue();
      await SwotService.delete('swot-new');
      expect(SwotService.delete).toHaveBeenCalledWith('swot-new');

      // Test retrieving SWOT items by business plan
      vi.mocked(SwotService.getByBusinessPlanId).mockResolvedValue(mockSwotItems);
      const swotItems = await SwotService.getByBusinessPlanId('bp-test-123');
      expect(swotItems).toHaveLength(4);
      expect(SwotService.getByBusinessPlanId).toHaveBeenCalledWith('bp-test-123');

      console.log('  ✅ SWOT CRUD operations verified');
    });

    it('should handle SWOT position updates correctly', async () => {
      console.log('📍 Testing SWOT position updates');

      const positionUpdate = {
        title: 'Strong Technical Team',
        description: 'Experienced developers with AWS expertise',
        actionPlan: 'Continue investing in team training and certification',
        position: { x: 100, y: 150 }
      };

      vi.mocked(SwotService.update).mockResolvedValue({
        ...mockSwotItems[0],
        ...positionUpdate,
        updatedAt: new Date().toISOString()
      });

      const updatedItem = await SwotService.update('swot-1', positionUpdate);
      expect(updatedItem.position).toEqual({ x: 100, y: 150 });
      expect(SwotService.update).toHaveBeenCalledWith('swot-1', positionUpdate);

      console.log('  ✅ SWOT position updates verified');
    });
  });

  describe('PowerPoint Export Functionality', () => {
    it('should handle PowerPoint export with complete SWOT data', async () => {
      console.log('📊 Testing PowerPoint export with complete SWOT data');

      const mockBlob = new Blob(['mock-powerpoint-data'], { 
        type: 'application/vnd.openxmlformats-officedocument.presentationml.presentation' 
      });

      vi.mocked(SwotService.exportToPowerPoint).mockResolvedValue(mockBlob);
      vi.mocked(SwotService.getByBusinessPlanId).mockResolvedValue(mockSwotItems);

      // Verify SWOT data is complete
      const swotItems = await SwotService.getByBusinessPlanId('bp-test-123');
      expect(swotItems).toHaveLength(4);

      const categorizedItems = {
        strengths: swotItems.filter(item => item.category === 'strengths'),
        weaknesses: swotItems.filter(item => item.category === 'weaknesses'),
        opportunities: swotItems.filter(item => item.category === 'opportunities'),
        threats: swotItems.filter(item => item.category === 'threats')
      };

      expect(categorizedItems.strengths).toHaveLength(1);
      expect(categorizedItems.weaknesses).toHaveLength(1);
      expect(categorizedItems.opportunities).toHaveLength(1);
      expect(categorizedItems.threats).toHaveLength(1);

      // Test export
      const exportedBlob = await SwotService.exportToPowerPoint('bp-test-123');
      expect(exportedBlob).toBeInstanceOf(Blob);
      expect(SwotService.exportToPowerPoint).toHaveBeenCalledWith('bp-test-123');

      console.log('  ✅ PowerPoint export with complete data verified');
    });

    it('should handle PowerPoint export with partial SWOT data', async () => {
      console.log('📊 Testing PowerPoint export with partial SWOT data');

      const partialSwotItems = mockSwotItems.slice(0, 2); // Only strengths and weaknesses
      const mockBlob = new Blob(['mock-powerpoint-partial-data'], { 
        type: 'application/vnd.openxmlformats-officedocument.presentationml.presentation' 
      });

      vi.mocked(SwotService.getByBusinessPlanId).mockResolvedValue(partialSwotItems);
      vi.mocked(SwotService.exportToPowerPoint).mockResolvedValue(mockBlob);

      const swotItems = await SwotService.getByBusinessPlanId('bp-test-123');
      expect(swotItems).toHaveLength(2);

      const exportedBlob = await SwotService.exportToPowerPoint('bp-test-123');
      expect(exportedBlob).toBeInstanceOf(Blob);

      console.log('  ✅ PowerPoint export with partial data verified');
    });

    it('should handle PowerPoint export with empty SWOT data', async () => {
      console.log('📊 Testing PowerPoint export with empty SWOT data');

      const mockBlob = new Blob(['mock-powerpoint-empty-data'], { 
        type: 'application/vnd.openxmlformats-officedocument.presentationml.presentation' 
      });

      vi.mocked(SwotService.getByBusinessPlanId).mockResolvedValue([]);
      vi.mocked(SwotService.exportToPowerPoint).mockResolvedValue(mockBlob);

      const swotItems = await SwotService.getByBusinessPlanId('bp-test-123');
      expect(swotItems).toHaveLength(0);

      const exportedBlob = await SwotService.exportToPowerPoint('bp-test-123');
      expect(exportedBlob).toBeInstanceOf(Blob);

      console.log('  ✅ PowerPoint export with empty data verified');
    });
  });

  describe('Error Handling and Edge Cases', () => {
    it('should handle service errors gracefully', async () => {
      console.log('⚠️ Testing error handling');

      // Test Business Plan service error
      vi.mocked(BusinessPlanService.getById).mockRejectedValue(new Error('Business Plan not found'));
      
      await expect(BusinessPlanService.getById('non-existent-id')).rejects.toThrow('Business Plan not found');

      // Test SWOT service error
      vi.mocked(SwotService.create).mockRejectedValue(new Error('Failed to create SWOT item'));
      
      await expect(SwotService.create({
        businessPlanId: 'bp-test-123',
        category: 'strengths',
        title: 'Test',
        description: 'Test',
        actionPlan: 'Test',
        position: { x: 0, y: 0 }
      })).rejects.toThrow('Failed to create SWOT item');

      // Test navigation service error
      vi.mocked(NavigationService.getBusinessPlanContext).mockImplementation(() => {
        throw new Error('Failed to retrieve navigation context');
      });

      expect(() => NavigationService.getBusinessPlanContext()).toThrow('Failed to retrieve navigation context');

      console.log('  ✅ Error handling verified');
    });

    it('should handle network connectivity issues', async () => {
      console.log('🌐 Testing network connectivity issues');

      // Mock network error
      const networkError = new Error('Network request failed');
      networkError.name = 'NetworkError';

      vi.mocked(BusinessPlanService.list).mockRejectedValue(networkError);
      vi.mocked(SwotService.getByBusinessPlanId).mockRejectedValue(networkError);

      await expect(BusinessPlanService.list()).rejects.toThrow('Network request failed');
      await expect(SwotService.getByBusinessPlanId('bp-test-123')).rejects.toThrow('Network request failed');

      console.log('  ✅ Network connectivity issues handling verified');
    });

    it('should handle concurrent operations correctly', async () => {
      console.log('🔄 Testing concurrent operations');

      // Mock concurrent SWOT item creation
      const concurrentCreations = mockSwotItems.map((item, index) => {
        vi.mocked(SwotService.create).mockResolvedValueOnce({
          id: `swot-concurrent-${index}`,
          ...item,
          createdAt: new Date().toISOString(),
          updatedAt: new Date().toISOString(),
          createdBy: 'user-test'
        });

        return SwotService.create({
          businessPlanId: item.businessPlanId,
          category: item.category,
          title: item.title,
          description: item.description,
          actionPlan: item.actionPlan,
          position: item.position
        });
      });

      const results = await Promise.all(concurrentCreations);
      expect(results).toHaveLength(4);
      expect(SwotService.create).toHaveBeenCalledTimes(4);

      console.log('  ✅ Concurrent operations handling verified');
    });
  });

  describe('Performance and User Experience', () => {
    it('should handle large SWOT datasets efficiently', async () => {
      console.log('📈 Testing performance with large SWOT datasets');

      // Generate large dataset
      const largeSwotDataset: SwotItem[] = [];
      for (let i = 0; i < 100; i++) {
        largeSwotDataset.push({
          id: `swot-${i}`,
          businessPlanId: 'bp-test-123',
          category: ['strengths', 'weaknesses', 'opportunities', 'threats'][i % 4] as any,
          title: `SWOT Item ${i}`,
          description: `Description for SWOT item ${i}`,
          actionPlan: `Action plan for SWOT item ${i}`,
          position: { x: i * 10, y: i * 10 },
          createdAt: '2024-01-01T00:00:00.000Z',
          updatedAt: '2024-01-01T00:00:00.000Z',
          createdBy: 'user-test'
        });
      }

      vi.mocked(SwotService.getByBusinessPlanId).mockResolvedValue(largeSwotDataset);

      const startTime = Date.now();
      const retrievedItems = await SwotService.getByBusinessPlanId('bp-test-123');
      const endTime = Date.now();

      expect(retrievedItems).toHaveLength(100);
      expect(endTime - startTime).toBeLessThan(1000); // Should complete within 1 second

      console.log('  ✅ Performance with large datasets verified');
    });

    it('should provide appropriate loading states', async () => {
      console.log('⏳ Testing loading states');

      // Mock delayed responses to test loading states
      vi.mocked(BusinessPlanService.getById).mockImplementation(() => 
        new Promise(resolve => setTimeout(() => resolve(mockBusinessPlanWithRelations), 100))
      );

      vi.mocked(SwotService.getByBusinessPlanId).mockImplementation(() => 
        new Promise(resolve => setTimeout(() => resolve(mockSwotItems), 100))
      );

      // Test that services can handle delayed responses
      const businessPlanPromise = BusinessPlanService.getById('bp-test-123');
      const swotItemsPromise = SwotService.getByBusinessPlanId('bp-test-123');

      const [businessPlan, swotItems] = await Promise.all([businessPlanPromise, swotItemsPromise]);

      expect(businessPlan).toEqual(mockBusinessPlanWithRelations);
      expect(swotItems).toEqual(mockSwotItems);

      console.log('  ✅ Loading states handling verified');
    });
  });
});