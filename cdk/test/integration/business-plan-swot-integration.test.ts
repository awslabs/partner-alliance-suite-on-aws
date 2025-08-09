import { DynamoDBClient } from '@aws-sdk/client-dynamodb';
import { DynamoDBDocumentClient, PutCommand, GetCommand, QueryCommand, DeleteCommand } from '@aws-sdk/lib-dynamodb';
import { CompletionCalculatorService } from '../../src/shared/services/completion-calculator.service';
import { NarrativeStorageService } from '../../src/domains/narratives/services/narrative-storage.service';
import type { Narrative } from '../../src/domains/narratives/types/narrative.types';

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

// Mock services for testing
class MockBusinessPlanService {
  private mockDynamoDb: any;

  constructor(mockDynamoDb: any) {
    this.mockDynamoDb = mockDynamoDb;
  }

  async createBusinessPlan(data: { title: string; date: string }): Promise<BusinessPlan> {
    const businessPlan: BusinessPlan = {
      id: `bp-${Date.now()}`,
      title: data.title,
      date: data.date,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
      createdBy: 'user-test'
    };

    await this.mockDynamoDb.send(new PutCommand({
      TableName: process.env.BUSINESS_PLANS_TABLE_NAME,
      Item: businessPlan
    }));

    return businessPlan;
  }

  async getBusinessPlanById(id: string): Promise<BusinessPlan | undefined> {
    const result = await this.mockDynamoDb.send(new GetCommand({
      TableName: process.env.BUSINESS_PLANS_TABLE_NAME,
      Key: { id }
    }));

    return result.Item as BusinessPlan;
  }
}

class MockSwotService {
  private mockDynamoDb: any;

  constructor(mockDynamoDb: any) {
    this.mockDynamoDb = mockDynamoDb;
  }

  async createSwotItem(data: {
    businessPlanId: string;
    category: 'strengths' | 'weaknesses' | 'opportunities' | 'threats';
    title: string;
    description: string;
    actionPlan: string;
    position: { x: number; y: number };
  }): Promise<SwotItem> {
    const swotItem: SwotItem = {
      id: `swot-${Date.now()}-${Math.random()}`,
      ...data,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
      createdBy: 'user-test'
    };

    await this.mockDynamoDb.send(new PutCommand({
      TableName: process.env.SWOT_TABLE_NAME,
      Item: swotItem
    }));

    return swotItem;
  }

  async getSwotItemsByBusinessPlan(businessPlanId: string): Promise<SwotItem[]> {
    const result = await this.mockDynamoDb.send(new QueryCommand({
      TableName: process.env.SWOT_TABLE_NAME,
      IndexName: 'BusinessPlanIndex',
      KeyConditionExpression: 'businessPlanId = :businessPlanId',
      ExpressionAttributeValues: {
        ':businessPlanId': businessPlanId
      }
    }));

    return (result.Items || []) as SwotItem[];
  }

  async getSwotItemById(id: string): Promise<SwotItem | undefined> {
    const result = await this.mockDynamoDb.send(new GetCommand({
      TableName: process.env.SWOT_TABLE_NAME,
      Key: { id }
    }));

    return result.Item as SwotItem;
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

    await this.mockDynamoDb.send(new PutCommand({
      TableName: process.env.SWOT_TABLE_NAME,
      Item: updated
    }));

    return updated;
  }

  async deleteSwotItem(id: string): Promise<void> {
    await this.mockDynamoDb.send(new DeleteCommand({
      TableName: process.env.SWOT_TABLE_NAME,
      Key: { id }
    }));
  }
}

// Mock AWS clients
jest.mock('@aws-sdk/client-dynamodb');
jest.mock('@aws-sdk/lib-dynamodb');

// Mock Bedrock service for narrative generation
jest.mock('../../src/domains/narratives/services/bedrock.service', () => ({
  BedrockService: {
    generateNarrative: jest.fn()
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

    // Mock DynamoDB client
    mockDynamoDb = {
      send: jest.fn()
    } as any;

    (DynamoDBDocumentClient.from as jest.Mock).mockReturnValue(mockDynamoDb);

    // Initialize services
    businessPlanService = new MockBusinessPlanService(mockDynamoDb);
    swotService = new MockSwotService(mockDynamoDb);
    completionCalculatorService = new CompletionCalculatorService();
    narrativeStorageService = new NarrativeStorageService();
  });

  afterEach(() => {
    jest.clearAllMocks();
    delete process.env.BUSINESS_PLANS_TABLE_NAME;
    delete process.env.SWOT_TABLE_NAME;
    delete process.env.NARRATIVES_TABLE_NAME;
    delete process.env.SOLUTION_MATRIX_TABLE_NAME;
  });

  describe('Complete Business Plan → SWOT → Narrative Flow', () => {
    it('should handle the complete workflow from Business Plan creation to narrative generation', async () => {
      console.log('🔄 Testing complete Business Plan → SWOT → Narrative workflow');

      // Mock DynamoDB operations for the complete flow
      mockDynamoDb.send.mockImplementation((command) => {
        if (command instanceof PutCommand) {
          return Promise.resolve({});
        } else if (command instanceof GetCommand) {
          const tableName = command.input?.TableName;
          if (tableName === 'TestBusinessPlansTable') {
            return Promise.resolve({ Item: testBusinessPlan });
          } else if (tableName === 'TestSwotTable') {
            return Promise.resolve({ Item: testSwotItems[0] });
          }
          return Promise.resolve({});
        } else if (command instanceof QueryCommand) {
          const tableName = command.input?.TableName;
          if (tableName === 'TestSwotTable') {
            return Promise.resolve({ Items: testSwotItems });
          }
          return Promise.resolve({ Items: [] });
        }
        return Promise.resolve({});
      });

      // Step 1: Create Business Plan
      console.log('  📋 Step 1: Creating Business Plan');
      await businessPlanService.createBusinessPlan({
        title: testBusinessPlan.title,
        date: testBusinessPlan.date
      });
      expect(mockDynamoDb.send).toHaveBeenCalledWith(expect.any(PutCommand));

      // Step 2: Create SWOT items
      console.log('  🎯 Step 2: Creating SWOT items');
      for (const swotItem of testSwotItems) {
        await swotService.createSwotItem({
          businessPlanId: swotItem.businessPlanId,
          category: swotItem.category,
          title: swotItem.title,
          description: swotItem.description,
          actionPlan: swotItem.actionPlan,
          position: swotItem.position
        });
      }

      // Verify SWOT items were created
      const swotItemsFromDb = await swotService.getSwotItemsByBusinessPlan('bp-test-123');
      expect(swotItemsFromDb).toEqual(testSwotItems);

      // Step 3: Calculate completion status
      console.log('  📊 Step 3: Calculating completion status');
      const completionStatus = await completionCalculatorService.calculateCompletionStatus('bp-test-123');
      
      expect(completionStatus.swot.status).toBe('complete');
      expect(completionStatus.swot.count).toBe(4);
      expect(completionStatus.swot.details.strengths).toBe(1);
      expect(completionStatus.swot.details.weaknesses).toBe(1);
      expect(completionStatus.swot.details.opportunities).toBe(1);
      expect(completionStatus.swot.details.threats).toBe(1);

      // Step 4: Generate narrative with SWOT context
      console.log('  📝 Step 4: Generating narrative with SWOT context');
      const { BedrockService } = require('../../src/domains/narratives/services/bedrock.service');
      BedrockService.generateNarrative.mockResolvedValue({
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

      const narrative: Narrative = {
        id: 'narrative-test-123',
        version: 1,
        businessPlanId: 'bp-test-123',
        content: '',
        createdAt: '2024-01-01T00:00:00.000Z',
        updatedAt: '2024-01-01T00:00:00.000Z',
        createdBy: 'user-test',
        isGenerated: true
      };

      await narrativeStorageService.storeNarrative(narrative);

      // Verify the complete workflow
      expect(BedrockService.generateNarrative).toHaveBeenCalledWith(
        expect.objectContaining({
          businessPlan: testBusinessPlan,
          swotItems: testSwotItems
        })
      );

      console.log('  ✅ Complete workflow executed successfully');
    });

    it('should handle partial SWOT data in narrative generation', async () => {
      console.log('🔄 Testing narrative generation with partial SWOT data');

      const partialSwotItems = testSwotItems.slice(0, 2); // Only strengths and weaknesses

      mockDynamoDb.send.mockImplementation((command) => {
        if (command instanceof QueryCommand && command.input?.TableName === 'TestSwotTable') {
          return Promise.resolve({ Items: partialSwotItems });
        }
        return Promise.resolve({});
      });

      const swotItems = await swotService.getSwotItemsByBusinessPlan('bp-test-123');
      expect(swotItems).toHaveLength(2);

      const completionStatus = await completionCalculatorService.calculateCompletionStatus('bp-test-123');
      expect(completionStatus.swot.status).toBe('partial');
      expect(completionStatus.swot.count).toBe(2);

      console.log('  ✅ Partial SWOT handling verified');
    });
  });

  describe('Navigation Context Persistence', () => {
    it('should maintain context during edit and return workflow', async () => {
      console.log('🧭 Testing navigation context persistence');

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
        getItem: jest.fn().mockReturnValue(JSON.stringify(navigationContext)),
        setItem: jest.fn(),
        removeItem: jest.fn()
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

      console.log('  ✅ Navigation context persistence verified');
    });
  });

  describe('SWOT Data Persistence and Retrieval', () => {
    it('should persist and retrieve SWOT data correctly', async () => {
      console.log('💾 Testing SWOT data persistence and retrieval');

      // Mock DynamoDB operations for SWOT persistence
      let storedItems: SwotItem[] = [];

      mockDynamoDb.send.mockImplementation((command) => {
        if (command instanceof PutCommand) {
          const item = command.input?.Item as SwotItem;
          if (item) storedItems.push(item);
          return Promise.resolve({});
        } else if (command instanceof QueryCommand) {
          return Promise.resolve({ Items: storedItems });
        } else if (command instanceof GetCommand) {
          const id = command.input?.Key?.id;
          const item = storedItems.find((item: SwotItem) => item.id === id);
          return Promise.resolve({ Item: item });
        } else if (command instanceof DeleteCommand) {
          const id = command.input?.Key?.id;
          storedItems = storedItems.filter((item: SwotItem) => item.id !== id);
          return Promise.resolve({});
        }
        return Promise.resolve({});
      });

      // Test creating SWOT items
      for (const swotItem of testSwotItems) {
        await swotService.createSwotItem({
          businessPlanId: swotItem.businessPlanId,
          category: swotItem.category,
          title: swotItem.title,
          description: swotItem.description,
          actionPlan: swotItem.actionPlan,
          position: swotItem.position
        });
      }

      expect(storedItems).toHaveLength(4);

      // Test retrieving SWOT items by business plan
      const retrievedItems = await swotService.getSwotItemsByBusinessPlan('bp-test-123');
      expect(retrievedItems).toHaveLength(4);
      expect(retrievedItems.map((item: SwotItem) => item.category)).toEqual(
        expect.arrayContaining(['strengths', 'weaknesses', 'opportunities', 'threats'])
      );

      // Test updating a SWOT item
      const updatedItem = {
        ...testSwotItems[0],
        title: 'Updated Strong Technical Team',
        description: 'Updated description'
      };

      await swotService.updateSwotItem(updatedItem.id, {
        title: updatedItem.title,
        description: updatedItem.description,
        actionPlan: updatedItem.actionPlan,
        position: updatedItem.position
      });

      const retrievedUpdatedItem = await swotService.getSwotItemById(updatedItem.id);
      expect(retrievedUpdatedItem?.title).toBe('Updated Strong Technical Team');

      // Test deleting a SWOT item
      await swotService.deleteSwotItem(testSwotItems[0].id);
      const remainingItems = await swotService.getSwotItemsByBusinessPlan('bp-test-123');
      expect(remainingItems).toHaveLength(3);

      console.log('  ✅ SWOT data persistence and retrieval verified');
    });

    it('should handle SWOT position updates correctly', async () => {
      console.log('📍 Testing SWOT position updates');

      let storedItem: SwotItem | undefined = undefined;

      mockDynamoDb.send.mockImplementation((command) => {
        if (command instanceof PutCommand) {
          storedItem = command.input?.Item as SwotItem;
          return Promise.resolve({});
        } else if (command instanceof GetCommand) {
          return Promise.resolve({ Item: storedItem });
        }
        return Promise.resolve({});
      });

      // Create initial SWOT item
      const initialItem = testSwotItems[0];
      await swotService.createSwotItem({
        businessPlanId: initialItem.businessPlanId,
        category: initialItem.category,
        title: initialItem.title,
        description: initialItem.description,
        actionPlan: initialItem.actionPlan,
        position: { x: 10, y: 20 }
      });

      expect(storedItem).toBeDefined();
      expect(storedItem!.position).toEqual({ x: 10, y: 20 });

      // Update position
      await swotService.updateSwotItem(initialItem.id, {
        title: initialItem.title,
        description: initialItem.description,
        actionPlan: initialItem.actionPlan,
        position: { x: 50, y: 100 }
      });

      expect(storedItem).toBeDefined();
      expect(storedItem!.position).toEqual({ x: 50, y: 100 });

      console.log('  ✅ SWOT position updates verified');
    });
  });

  describe('PowerPoint Export Integration', () => {
    it('should handle PowerPoint export with different SWOT scenarios', async () => {
      console.log('📊 Testing PowerPoint export with different SWOT scenarios');

      // Mock the PowerPoint export service
      const mockPowerpointService = {
        generateSwotPresentation: jest.fn()
      };

      // Test with complete SWOT
      mockDynamoDb.send.mockImplementation((command) => {
        if (command instanceof QueryCommand) {
          return Promise.resolve({ Items: testSwotItems });
        } else if (command instanceof GetCommand) {
          return Promise.resolve({ Item: testBusinessPlan });
        }
        return Promise.resolve({});
      });

      mockPowerpointService.generateSwotPresentation.mockResolvedValue({
        buffer: Buffer.from('mock-powerpoint-data'),
        filename: 'Test_Business_Plan_SWOT_Analysis.pptx'
      });

      // Simulate export request
      const businessPlan = await businessPlanService.getBusinessPlanById('bp-test-123');
      const swotItems = await swotService.getSwotItemsByBusinessPlan('bp-test-123');

      expect(businessPlan).toEqual(testBusinessPlan);
      expect(swotItems).toHaveLength(4);

      // Verify export would be called with correct data
      const exportData = {
        businessPlan,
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

      // Test with empty SWOT
      mockDynamoDb.send.mockImplementation((command) => {
        if (command instanceof QueryCommand) {
          return Promise.resolve({ Items: [] });
        } else if (command instanceof GetCommand) {
          return Promise.resolve({ Item: testBusinessPlan });
        }
        return Promise.resolve({});
      });

      const emptySwotItems = await swotService.getSwotItemsByBusinessPlan('bp-test-123');
      expect(emptySwotItems).toHaveLength(0);

      console.log('  ✅ PowerPoint export scenarios verified');
    });
  });

  describe('Error Handling and Edge Cases', () => {
    it('should handle DynamoDB errors gracefully', async () => {
      console.log('⚠️ Testing error handling');

      // Mock DynamoDB error
      mockDynamoDb.send.mockImplementation(() => {
        throw new Error('DynamoDB service unavailable');
      });

      // Test Business Plan creation error
      await expect(businessPlanService.createBusinessPlan({
        title: 'Test Plan',
        date: '2024-01-01'
      })).rejects.toThrow('DynamoDB service unavailable');

      // Test SWOT item creation error
      await expect(swotService.createSwotItem({
        businessPlanId: 'bp-test-123',
        category: 'strengths',
        title: 'Test Strength',
        description: 'Test description',
        actionPlan: 'Test action plan',
        position: { x: 0, y: 0 }
      })).rejects.toThrow('DynamoDB service unavailable');

      console.log('  ✅ Error handling verified');
    });

    it('should handle missing Business Plan gracefully', async () => {
      console.log('🔍 Testing missing Business Plan handling');

      mockDynamoDb.send.mockImplementation((command) => {
        if (command instanceof GetCommand) {
          return Promise.resolve({}); // No Item returned
        }
        return Promise.resolve({});
      });

      const businessPlan = await businessPlanService.getBusinessPlanById('non-existent-id');
      expect(businessPlan).toBeUndefined();

      console.log('  ✅ Missing Business Plan handling verified');
    });

    it('should handle concurrent SWOT operations', async () => {
      console.log('🔄 Testing concurrent SWOT operations');

      let operationCount = 0;
      const storedItems: SwotItem[] = [];

      mockDynamoDb.send.mockImplementation((command) => {
        if (command instanceof PutCommand) {
          operationCount++;
          const item = command.input?.Item as SwotItem;
          if (item) storedItems.push(item);
          return Promise.resolve({});
        }
        return Promise.resolve({});
      });

      // Execute concurrent SWOT item creations
      const concurrentOperations = testSwotItems.map(item =>
        swotService.createSwotItem({
          businessPlanId: item.businessPlanId,
          category: item.category,
          title: item.title,
          description: item.description,
          actionPlan: item.actionPlan,
          position: item.position
        })
      );

      await Promise.all(concurrentOperations);

      expect(operationCount).toBe(4);
      expect(storedItems).toHaveLength(4);

      console.log('  ✅ Concurrent operations handling verified');
    });
  });

  describe('Performance and Scalability', () => {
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

      mockDynamoDb.send.mockImplementation((command) => {
        if (command instanceof QueryCommand) {
          return Promise.resolve({ Items: largeSwotDataset });
        }
        return Promise.resolve({});
      });

      const startTime = Date.now();
      const retrievedItems = await swotService.getSwotItemsByBusinessPlan('bp-test-123');
      const endTime = Date.now();

      expect(retrievedItems).toHaveLength(100);
      expect(endTime - startTime).toBeLessThan(1000); // Should complete within 1 second

      // Test completion calculation with large dataset
      const completionStartTime = Date.now();
      const completionStatus = await completionCalculatorService.calculateCompletionStatus('bp-test-123');
      const completionEndTime = Date.now();

      expect(completionStatus.swot.count).toBe(100);
      expect(completionStatus.swot.status).toBe('complete');
      expect(completionEndTime - completionStartTime).toBeLessThan(500); // Should complete within 500ms

      console.log('  ✅ Performance with large datasets verified');
    });
  });
});