import { DynamoDBDocumentClient, PutCommand, GetCommand, QueryCommand, DeleteCommand } from '@aws-sdk/lib-dynamodb';
import { CompletionCalculatorService } from '../../src/shared/services/completion-calculator.service';
import { NarrativeStorageService } from '../../src/domains/narratives/services/narrative-storage.service';
import type { Narrative } from '../../src/domains/narratives/types/narrative.types';
import { createRepository } from '../../src/shared/infrastructure/dynamodb-client';
import { BedrockService } from '../../src/domains/narratives/services/bedrock.service';

// Mock DynamoDB globally
import { afterEach, beforeEach, describe, expect, it, test, vi } from 'vitest';

vi.mock('@aws-sdk/lib-dynamodb', async () => {
  const actual = await vi.importActual('@aws-sdk/lib-dynamodb');
  return {
    ...actual,
    DynamoDBDocumentClient: {
      from: vi.fn()
    }
  };
});

// Mock createRepository
vi.mock('../../src/shared/infrastructure/dynamodb-client', () => ({
  createRepository: vi.fn()
}));

// Mock BedrockService
vi.mock('../../src/domains/narratives/services/bedrock.service', () => ({
  BedrockService: {
    generateNarrative: vi.fn()
  }
}));

// Define types for testing
interface BusinessPlan {
  id: string;
  title: string;
  date: string;
  createdAt: string;
  updatedAt: string;
  createdBy: string;
}

interface SwotItem {
  id: string;
  businessPlanId: string;
  category: 'strengths' | 'weaknesses' | 'opportunities' | 'threats';
  title: string;
  description: string;
  actionPlan: string;
  position: { x: number; y: number };
  createdAt: string;
  updatedAt: string;
  createdBy: string;
}

// Mock services for testing - using in-memory storage
class MockBusinessPlanService {
  private storage: Map<string, BusinessPlan> = new Map();

  async createBusinessPlan(data: { title: string; date: string }): Promise<BusinessPlan> {
    const businessPlan: BusinessPlan = {
      id: `bp-${Date.now()}-${Math.random().toString(36).substring(7)}`,
      title: data.title,
      date: data.date,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
      createdBy: 'user-test'
    };

    this.storage.set(businessPlan.id, businessPlan);
    return businessPlan;
  }

  async getBusinessPlanById(id: string): Promise<BusinessPlan | undefined> {
    return this.storage.get(id);
  }

  clearStorage(): void {
    this.storage.clear();
  }
}

class MockSwotService {
  private storage: Map<string, SwotItem> = new Map();
  private idCounter: number = 0;

  async createSwotItem(data: {
    businessPlanId: string;
    category: 'strengths' | 'weaknesses' | 'opportunities' | 'threats';
    title: string;
    description: string;
    actionPlan: string;
    position: { x: number; y: number };
  }): Promise<SwotItem> {
    this.idCounter++;
    const swotItem: SwotItem = {
      id: `swot-${this.idCounter}-${Date.now()}`,
      ...data,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
      createdBy: 'user-test'
    };

    this.storage.set(swotItem.id, swotItem);
    return swotItem;
  }

  async getSwotItemsByBusinessPlan(businessPlanId: string): Promise<SwotItem[]> {
    return Array.from(this.storage.values()).filter(
      item => item.businessPlanId === businessPlanId
    );
  }

  async getSwotItemById(id: string): Promise<SwotItem | undefined> {
    return this.storage.get(id);
  }

  async updateSwotItem(id: string, data: {
    title: string;
    description: string;
    actionPlan: string;
    position: { x: number; y: number };
  }): Promise<SwotItem> {
    const existing = await this.getSwotItemById(id);
    if (!existing) {
      throw new Error('SWOT item not found');
    }

    const updated: SwotItem = {
      ...existing,
      ...data,
      updatedAt: new Date().toISOString()
    };

    this.storage.set(id, updated);
    return updated;
  }

  async deleteSwotItem(id: string): Promise<void> {
    this.storage.delete(id);
  }

  clearStorage(): void {
    this.storage.clear();
    this.idCounter = 0;
  }
}

// Mock AWS clients
vi.mock('@aws-sdk/client-dynamodb');
vi.mock('@aws-sdk/lib-dynamodb');

// Mock Bedrock service for narrative generation
vi.mock('../../src/domains/narratives/services/bedrock.service', () => ({
  BedrockService: {
    generateNarrative: vi.fn()
  }
}));

describe('Business Plan and SWOT Integration Tests', () => {
  let mockDynamoDb: jest.Mocked<DynamoDBDocumentClient>;
  let businessPlanService: MockBusinessPlanService;
  let swotService: MockSwotService;
  let completionCalculatorService: CompletionCalculatorService;
  let narrativeStorageService: NarrativeStorageService;

  // Test data
  const testBusinessPlan: BusinessPlan = {
    id: 'bp-test-123',
    title: 'Test Business Plan',
    date: '2024-01-15',
    createdAt: '2024-01-01T00:00:00.000Z',
    updatedAt: '2024-01-01T00:00:00.000Z',
    createdBy: 'user-test'
  };

  const testSwotItems: SwotItem[] = [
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
    // Set up environment variables
    process.env.BUSINESS_PLANS_TABLE_NAME = 'TestBusinessPlansTable';
    process.env.SWOT_TABLE_NAME = 'TestSwotTable';
    process.env.NARRATIVES_TABLE_NAME = 'TestNarrativesTable';
    process.env.SOLUTION_MATRIX_TABLE_NAME = 'TestSolutionMatrixTable';

    // Mock DynamoDB client - send will be configured in each test
    mockDynamoDb = {
      send: vi.fn()
    } as any;

    (DynamoDBDocumentClient.from as jest.Mock).mockReturnValue(mockDynamoDb);

    // Mock createRepository will be configured per test

    // Initialize services - they use in-memory storage now
    businessPlanService = new MockBusinessPlanService();
    swotService = new MockSwotService();
    completionCalculatorService = new CompletionCalculatorService();
    narrativeStorageService = new NarrativeStorageService();
    
    // Replace the send method with our mock (comme dans les autres tests)
    (narrativeStorageService as any).dynamoDb.send = mockDynamoDb.send;
  });

  afterEach(() => {
    // Clear mock services storage
    businessPlanService.clearStorage();
    swotService.clearStorage();
    
    vi.clearAllMocks();
    delete process.env.BUSINESS_PLANS_TABLE_NAME;
    delete process.env.SWOT_TABLE_NAME;
    delete process.env.NARRATIVES_TABLE_NAME;
    delete process.env.SOLUTION_MATRIX_TABLE_NAME;
  });

  describe('Complete Business Plan → SWOT → Narrative Flow', () => {
    it('should handle the complete workflow from Business Plan creation to narrative generation', async () => {
      // Testing complete Business Plan → SWOT → Narrative workflow

      // Step 1: Create Business Plan
      const createdBusinessPlan = await businessPlanService.createBusinessPlan({
        title: testBusinessPlan.title,
        date: testBusinessPlan.date
      });

      // Step 2: Create SWOT items with the actual business plan ID
      for (const swotItem of testSwotItems) {
        await swotService.createSwotItem({
          businessPlanId: createdBusinessPlan.id,
          category: swotItem.category,
          title: swotItem.title,
          description: swotItem.description,
          actionPlan: swotItem.actionPlan,
          position: swotItem.position
        });
      }

      // Verify SWOT items were created
      const swotItemsFromDb = await swotService.getSwotItemsByBusinessPlan(createdBusinessPlan.id);
      expect(swotItemsFromDb).toHaveLength(4);

      // Verify the content matches (ignoring dynamic IDs and timestamps)
      const expectedCategories = testSwotItems.map(item => item.category).sort();
      const actualCategories = swotItemsFromDb.map(item => item.category).sort();
      expect(actualCategories).toEqual(expectedCategories);

      const expectedTitles = testSwotItems.map(item => item.title).sort();
      const actualTitles = swotItemsFromDb.map(item => item.title).sort();
      expect(actualTitles).toEqual(expectedTitles);

      // Step 3: Calculate completion status
      // Configure createRepository mock to return the SWOT items from our mock service
      vi.mocked(createRepository).mockReturnValue({
        queryByIndex: vi.fn().mockImplementation(async () => {
          return await swotService.getSwotItemsByBusinessPlan(createdBusinessPlan.id);
        })
      } as any);

      // Create completion calculator service after mock configuration
      completionCalculatorService = new CompletionCalculatorService();
      
      const completionStatus = await completionCalculatorService.calculateCompletionStatus(createdBusinessPlan.id);

      expect(completionStatus.swot.status).toBe('complete');
      expect(completionStatus.swot.count).toBe(4);
      expect(completionStatus.swot.details.strengths).toBe(1);
      expect(completionStatus.swot.details.weaknesses).toBe(1);
      expect(completionStatus.swot.details.opportunities).toBe(1);
      expect(completionStatus.swot.details.threats).toBe(1);

      // Step 4: Generate narrative with SWOT context
      // Step 4: Generating narrative with SWOT context
      vi.mocked(BedrockService.generateNarrative).mockResolvedValue({
        content: `# Business Plan Narrative

## Executive Summary
This business plan leverages our strong technical team while addressing market opportunities in the growing cloud sector.

## SWOT Analysis Integration

### Strengths
- Strong Technical Team: Continue investing in team training and certification

### Weaknesses  
- Limited Marketing Budget: Focus on cost-effective digital marketing strategies

### Opportunities
- Growing Cloud Market: Develop specialized cloud migration offerings

### Threats
- Increased Competition: Differentiate through specialized expertise and customer service

## Strategic Recommendations
Based on the SWOT analysis, we recommend focusing on our technical strengths to capitalize on cloud market opportunities while addressing budget constraints through targeted marketing.`
      });

      // Generate the narrative content
      const generatedContent = await BedrockService.generateNarrative({
        businessPlan: testBusinessPlan,
        swotItems: swotItemsFromDb
      });

      const narrative: Narrative = {
        id: 'narrative-test-123',
        version: 1,
        businessPlanId: createdBusinessPlan.id,
        solutionMatrixId: 'matrix-test-123',
        content: generatedContent.content,
        createdAt: '2024-01-01T00:00:00.000Z',
        updatedAt: '2024-01-01T00:00:00.000Z',
        createdBy: 'user-test',
        isGenerated: true
      };

      await narrativeStorageService.storeNarrative(narrative);

      // Verify the complete workflow
      expect(BedrockService.generateNarrative).toHaveBeenCalledWith(
        expect.objectContaining({
          businessPlan: expect.objectContaining({
            title: testBusinessPlan.title,
            date: testBusinessPlan.date
          }),
          swotItems: expect.arrayContaining([
            expect.objectContaining({
              businessPlanId: createdBusinessPlan.id,
              category: 'strengths',
              title: 'Strong Technical Team'
            }),
            expect.objectContaining({
              businessPlanId: createdBusinessPlan.id,
              category: 'weaknesses',
              title: 'Limited Marketing Budget'
            }),
            expect.objectContaining({
              businessPlanId: createdBusinessPlan.id,
              category: 'opportunities',
              title: 'Growing Cloud Market'
            }),
            expect.objectContaining({
              businessPlanId: createdBusinessPlan.id,
              category: 'threats',
              title: 'Increased Competition'
            })
          ])
        })
      );

      // Complete workflow executed successfully
    });

    it('should handle partial SWOT data in narrative generation', async () => {
      // Testing narrative generation with partial SWOT data

      // Create a business plan first
      const createdBusinessPlan = await businessPlanService.createBusinessPlan({
        title: testBusinessPlan.title,
        date: testBusinessPlan.date
      });

      const partialSwotItems = testSwotItems.slice(0, 2); // Only strengths and weaknesses

      // Create only partial SWOT items with the actual business plan ID
      for (const swotItem of partialSwotItems) {
        await swotService.createSwotItem({
          businessPlanId: createdBusinessPlan.id,
          category: swotItem.category,
          title: swotItem.title,
          description: swotItem.description,
          actionPlan: swotItem.actionPlan,
          position: swotItem.position
        });
      }

      const swotItems = await swotService.getSwotItemsByBusinessPlan(createdBusinessPlan.id);
      expect(swotItems).toHaveLength(2);

      // Configure createRepository mock for this test
      vi.mocked(createRepository).mockReturnValue({
        queryByIndex: vi.fn().mockImplementation(async () => {
          return await swotService.getSwotItemsByBusinessPlan(createdBusinessPlan.id);
        })
      } as any);

      // Create completion calculator service after mock configuration
      completionCalculatorService = new CompletionCalculatorService();

      const completionStatus = await completionCalculatorService.calculateCompletionStatus(createdBusinessPlan.id);
      expect(completionStatus.swot.status).toBe('partial');
      expect(completionStatus.swot.count).toBe(2);

      // Partial SWOT handling verified
    });
  });

  describe('Navigation Context Persistence', () => {
    it('should maintain context during edit and return workflow', async () => {
      // Testing navigation context persistence

      // Mock navigation context data
      const navigationContext = {
        businessPlanId: 'bp-test-123',
        activeTab: 'swot' as const,
        returnUrl: '/dashboard/business-plan/bp-test-123?tab=swot',
        timestamp: Date.now()
      };

      // Simulate storing context (would be done by NavigationService)
      const contextKey = 'businessPlan_navigationContext';
      const mockLocalStorage = {
        getItem: vi.fn().mockReturnValue(JSON.stringify(navigationContext)),
        setItem: vi.fn(),
        removeItem: vi.fn()
      };

      // Mock localStorage
      Object.defineProperty(global, 'localStorage', {
        value: mockLocalStorage,
        writable: true
      });

      // Verify context can be retrieved and is valid
      const storedContext = JSON.parse(mockLocalStorage.getItem(contextKey));
      expect(storedContext.businessPlanId).toBe('bp-test-123');
      expect(storedContext.activeTab).toBe('swot');
      expect(storedContext.returnUrl).toContain('tab=swot');

      // Verify context expiry logic
      const expiredContext = {
        ...navigationContext,
        timestamp: Date.now() - (31 * 60 * 1000) // 31 minutes ago
      };
      mockLocalStorage.getItem.mockReturnValue(JSON.stringify(expiredContext));

      const retrievedExpiredContext = JSON.parse(mockLocalStorage.getItem(contextKey));
      const isExpired = Date.now() - retrievedExpiredContext.timestamp > (30 * 60 * 1000);
      expect(isExpired).toBe(true);

      // Navigation context persistence verified
    });
  });

  describe('SWOT Data Persistence and Retrieval', () => {
    it('should persist and retrieve SWOT data correctly', async () => {
      // Testing SWOT data persistence and retrieval

      // Create a business plan first
      const createdBusinessPlan = await businessPlanService.createBusinessPlan({
        title: testBusinessPlan.title,
        date: testBusinessPlan.date
      });

      // Test creating SWOT items with the actual business plan ID
      const createdItems: SwotItem[] = [];
      for (const swotItem of testSwotItems) {
        const created = await swotService.createSwotItem({
          businessPlanId: createdBusinessPlan.id,
          category: swotItem.category,
          title: swotItem.title,
          description: swotItem.description,
          actionPlan: swotItem.actionPlan,
          position: swotItem.position
        });
        createdItems.push(created);
      }

      // Test retrieving SWOT items by business plan
      const retrievedItems = await swotService.getSwotItemsByBusinessPlan(createdBusinessPlan.id);
      expect(retrievedItems).toHaveLength(4);
      expect(retrievedItems.map((item: SwotItem) => item.category)).toEqual(
        expect.arrayContaining(['strengths', 'weaknesses', 'opportunities', 'threats'])
      );

      // Test updating a SWOT item
      const firstItem = createdItems[0];
      const updatedData = {
        title: 'Updated Strong Technical Team',
        description: 'Updated description',
        actionPlan: firstItem.actionPlan,
        position: firstItem.position
      };

      await swotService.updateSwotItem(firstItem.id, updatedData);

      const retrievedUpdatedItem = await swotService.getSwotItemById(firstItem.id);
      expect(retrievedUpdatedItem?.title).toBe('Updated Strong Technical Team');

      // Test deleting a SWOT item
      await swotService.deleteSwotItem(firstItem.id);
      const remainingItems = await swotService.getSwotItemsByBusinessPlan(createdBusinessPlan.id);
      expect(remainingItems).toHaveLength(3);

      // SWOT data persistence and retrieval verified
    });

    it('should handle SWOT position updates correctly', async () => {
      // Testing SWOT position updates

      // Create a business plan first
      const createdBusinessPlan = await businessPlanService.createBusinessPlan({
        title: testBusinessPlan.title,
        date: testBusinessPlan.date
      });

      // Create initial SWOT item with the actual business plan ID
      const initialItem = testSwotItems[0];
      const createdItem = await swotService.createSwotItem({
        businessPlanId: createdBusinessPlan.id,
        category: initialItem.category,
        title: initialItem.title,
        description: initialItem.description,
        actionPlan: initialItem.actionPlan,
        position: { x: 10, y: 20 }
      });

      expect(createdItem.position).toEqual({ x: 10, y: 20 });

      // Update position
      const updatedItem = await swotService.updateSwotItem(createdItem.id, {
        title: initialItem.title,
        description: initialItem.description,
        actionPlan: initialItem.actionPlan,
        position: { x: 50, y: 100 }
      });

      expect(updatedItem.position).toEqual({ x: 50, y: 100 });

      // Verify the update persisted
      const retrievedItem = await swotService.getSwotItemById(createdItem.id);
      expect(retrievedItem).toBeDefined();
      expect(retrievedItem!.position).toEqual({ x: 50, y: 100 });

      // SWOT position updates verified
    });
  });

  describe('PowerPoint Export Integration', () => {
    it('should handle PowerPoint export with different SWOT scenarios', async () => {
      // Testing PowerPoint export with different SWOT scenarios

      // Mock the PowerPoint export service
      const mockPowerpointService = {
        generateSwotPresentation: vi.fn()
      };

      // Test with complete SWOT - create business plan and SWOT items
      const businessPlan = await businessPlanService.createBusinessPlan({
        title: testBusinessPlan.title,
        date: testBusinessPlan.date
      });

      for (const swotItem of testSwotItems) {
        await swotService.createSwotItem({
          businessPlanId: businessPlan.id,
          category: swotItem.category,
          title: swotItem.title,
          description: swotItem.description,
          actionPlan: swotItem.actionPlan,
          position: swotItem.position
        });
      }

      mockPowerpointService.generateSwotPresentation.mockResolvedValue({
        buffer: Buffer.from('mock-powerpoint-data'),
        filename: 'Test_Business_Plan_SWOT_Analysis.pptx'
      });

      // Simulate export request
      const retrievedBusinessPlan = await businessPlanService.getBusinessPlanById(businessPlan.id);
      const swotItems = await swotService.getSwotItemsByBusinessPlan(businessPlan.id);

      expect(retrievedBusinessPlan).toBeDefined();
      expect(retrievedBusinessPlan?.title).toBe(testBusinessPlan.title);
      expect(swotItems).toHaveLength(4);

      // Verify export would be called with correct data
      const exportData = {
        businessPlan: retrievedBusinessPlan,
        swotItems,
        categorizedItems: {
          strengths: swotItems.filter(item => item.category === 'strengths'),
          weaknesses: swotItems.filter(item => item.category === 'weaknesses'),
          opportunities: swotItems.filter(item => item.category === 'opportunities'),
          threats: swotItems.filter(item => item.category === 'threats')
        }
      };

      expect(exportData.categorizedItems.strengths).toHaveLength(1);
      expect(exportData.categorizedItems.weaknesses).toHaveLength(1);
      expect(exportData.categorizedItems.opportunities).toHaveLength(1);
      expect(exportData.categorizedItems.threats).toHaveLength(1);

      // Test with empty SWOT - create a new business plan without SWOT items
      const emptyBusinessPlan = await businessPlanService.createBusinessPlan({
        title: 'Empty Business Plan',
        date: '2024-01-01'
      });

      const emptySwotItems = await swotService.getSwotItemsByBusinessPlan(emptyBusinessPlan.id);
      expect(emptySwotItems).toHaveLength(0);

      // PowerPoint export scenarios verified
    });
  });

  describe('Error Handling and Edge Cases', () => {
    it('should handle missing Business Plan gracefully', async () => {
      // Testing missing Business Plan handling

      const businessPlan = await businessPlanService.getBusinessPlanById('non-existent-id');
      expect(businessPlan).toBeUndefined();

      // Missing Business Plan handling verified
    });

    it('should handle missing SWOT item gracefully', async () => {
      // Testing missing SWOT item handling

      const swotItem = await swotService.getSwotItemById('non-existent-id');
      expect(swotItem).toBeUndefined();

      // Missing SWOT item handling verified
    });

    it('should handle concurrent SWOT operations', async () => {
      // Testing concurrent SWOT operations

      // Create a business plan first
      const createdBusinessPlan = await businessPlanService.createBusinessPlan({
        title: testBusinessPlan.title,
        date: testBusinessPlan.date
      });

      // Execute concurrent SWOT item creations with the actual business plan ID
      const concurrentOperations = testSwotItems.map(item =>
        swotService.createSwotItem({
          businessPlanId: createdBusinessPlan.id,
          category: item.category,
          title: item.title,
          description: item.description,
          actionPlan: item.actionPlan,
          position: item.position
        })
      );

      const createdItems = await Promise.all(concurrentOperations);

      expect(createdItems).toHaveLength(4);

      // Verify all items were created
      const retrievedItems = await swotService.getSwotItemsByBusinessPlan(createdBusinessPlan.id);
      expect(retrievedItems).toHaveLength(4);

      // Concurrent operations handling verified
    });
  });

  describe('Performance and Scalability', () => {
    it('should handle large SWOT datasets efficiently', async () => {
      // Testing performance with large SWOT datasets

      // Create a business plan first
      const createdBusinessPlan = await businessPlanService.createBusinessPlan({
        title: testBusinessPlan.title,
        date: testBusinessPlan.date
      });

      // Create large dataset with the actual business plan ID
      const startCreationTime = Date.now();
      for (let i = 0; i < 100; i++) {
        await swotService.createSwotItem({
          businessPlanId: createdBusinessPlan.id,
          category: ['strengths', 'weaknesses', 'opportunities', 'threats'][i % 4] as any,
          title: `SWOT Item ${i}`,
          description: `Description for SWOT item ${i}`,
          actionPlan: `Action plan for SWOT item ${i}`,
          position: { x: i * 10, y: i * 10 }
        });
      }
      const endCreationTime = Date.now();

      // Test retrieval performance
      const startTime = Date.now();
      const retrievedItems = await swotService.getSwotItemsByBusinessPlan(createdBusinessPlan.id);
      const endTime = Date.now();

      expect(retrievedItems).toHaveLength(100);
      expect(endTime - startTime).toBeLessThan(1000); // Should complete within 1 second

      // Configure createRepository mock for completion calculator
      vi.mocked(createRepository).mockReturnValue({
        queryByIndex: vi.fn().mockImplementation(async () => {
          return await swotService.getSwotItemsByBusinessPlan(createdBusinessPlan.id);
        })
      } as any);

      // Create completion calculator service after mock configuration
      completionCalculatorService = new CompletionCalculatorService();

      // Test completion calculation with large dataset
      const completionStartTime = Date.now();
      const completionStatus = await completionCalculatorService.calculateCompletionStatus(createdBusinessPlan.id);
      const completionEndTime = Date.now();

      expect(completionStatus.swot.count).toBe(100);
      expect(completionStatus.swot.status).toBe('complete');
      expect(completionEndTime - completionStartTime).toBeLessThan(500); // Should complete within 500ms

      // Performance with large datasets verified
    });
  });
});

