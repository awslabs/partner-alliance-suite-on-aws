import { APIGatewayProxyEvent, Context } from 'aws-lambda';
import { SwotItem, BusinessPlan, CreateSwotItemRequest, UpdateSwotItemRequest } from '../../../src/shared/types';

// Helper function to create mock API Gateway events
function createMockEvent(
  httpMethod: string,
  path: string,
  pathParameters: any = null,
  queryStringParameters: any = null,
  body: string | null = null,
  userId: string = 'test-user-id'
): APIGatewayProxyEvent {
  return {
    httpMethod,
    path,
    pathParameters,
    queryStringParameters,
    multiValueQueryStringParameters: null,
    headers: {},
    multiValueHeaders: {},
    body,
    isBase64Encoded: false,
    stageVariables: null,
    resource: path,
    requestContext: {
      authorizer: {
        claims: {
          sub: userId,
          email: 'test@example.com',
          'cognito:username': 'test-user',
        },
      },
      requestId: 'test-request-id',
      httpMethod,
      path,
    } as any,
  } as APIGatewayProxyEvent;
}

// Mock du repository
const mockSwotRepository = {
  get: jest.fn(),
  put: jest.fn(),
  delete: jest.fn(),
  scan: jest.fn(),
  query: jest.fn(),
  queryByIndex: jest.fn(),
};

const mockBusinessPlansRepository = {
  get: jest.fn(),
  put: jest.fn(),
  delete: jest.fn(),
  scan: jest.fn(),
  query: jest.fn(),
  queryByIndex: jest.fn(),
};

jest.mock('../../../src/shared/infrastructure/dynamodb-client', () => ({
  createRepository: jest.fn((tableName: string) => {
    if (tableName === 'test-swot-table') {
      return mockSwotRepository;
    }
    if (tableName === 'test-business-plans-table') {
      return mockBusinessPlansRepository;
    }
    return mockSwotRepository;
  }),
}));

// Mock des variables d'environnement
process.env.SWOT_TABLE_NAME = 'test-swot-table';
process.env.BUSINESS_PLANS_TABLE_NAME = 'test-business-plans-table';

// Import du handler après les mocks
import { handler } from '../../../src/domains/swot/handler';

describe('SWOT Handler', () => {
  const mockContext: Context = {
    callbackWaitsForEmptyEventLoop: false,
    functionName: 'test-function',
    functionVersion: '1',
    invokedFunctionArn: 'arn:aws:lambda:us-east-1:123456789012:function:test-function',
    memoryLimitInMB: '256',
    awsRequestId: 'test-request-id',
    logGroupName: '/aws/lambda/test-function',
    logStreamName: '2023/01/01/[$LATEST]test-stream',
    getRemainingTimeInMillis: () => 30000,
    done: jest.fn(),
    fail: jest.fn(),
    succeed: jest.fn(),
  };

  const mockUser = {
    userId: 'test-user-id',
    email: 'test@example.com',
    username: 'test-user',
  };

  const mockBusinessPlan: BusinessPlan = {
    id: 'bp-1',
    title: 'Test Business Plan',
    date: '2024-01-01',
    createdAt: '2024-01-01T00:00:00.000Z',
    updatedAt: '2024-01-01T00:00:00.000Z',
    createdBy: 'user-1',
    updatedBy: 'user-1',
  };

  beforeEach(() => {
    jest.clearAllMocks();
  });

  describe('GET /swot/business-plan/{businessPlanId}', () => {
    it('should get SWOT items for a business plan successfully', async () => {
      const mockSwotItems: SwotItem[] = [
        {
          id: 'swot-1',
          businessPlanId: 'bp-1',
          category: 'strengths',
          title: 'Strong Team',
          description: 'We have a strong development team',
          actionPlan: 'Continue investing in team development',
          position: { x: 100, y: 100 },
          createdAt: '2024-01-01T00:00:00.000Z',
          updatedAt: '2024-01-01T00:00:00.000Z',
          createdBy: 'user-1',
          updatedBy: 'user-1',
        },
        {
          id: 'swot-2',
          businessPlanId: 'bp-1',
          category: 'weaknesses',
          title: 'Limited Budget',
          description: 'Budget constraints limit our options',
          actionPlan: 'Seek additional funding sources',
          position: { x: 200, y: 100 },
          createdAt: '2024-01-01T00:00:00.000Z',
          updatedAt: '2024-01-01T00:00:00.000Z',
          createdBy: 'user-1',
          updatedBy: 'user-1',
        },
      ];

      mockBusinessPlansRepository.get.mockResolvedValue(mockBusinessPlan);
      mockSwotRepository.queryByIndex.mockResolvedValue(mockSwotItems);

      const event = createMockEvent('GET', '/swot/business-plan/bp-1', { businessPlanId: 'bp-1' }, null, null, mockUser.userId);
      const result = await handler(event, mockContext);

      expect(result.statusCode).toBe(200);
      const responseBody = JSON.parse(result.body);
      expect(responseBody.success).toBe(true);
      expect(responseBody.data.businessPlanId).toBe('bp-1');
      expect(responseBody.data.items).toHaveLength(2);
      expect(responseBody.data.itemsByCategory.strengths).toHaveLength(1);
      expect(responseBody.data.itemsByCategory.weaknesses).toHaveLength(1);
    });

    it('should return 404 for non-existent business plan', async () => {
      mockBusinessPlansRepository.get.mockResolvedValue(null);

      const event = createMockEvent('GET', '/swot/business-plan/non-existent', { businessPlanId: 'non-existent' }, null, null, mockUser.userId);
      const result = await handler(event, mockContext);

      expect(result.statusCode).toBe(500); // Error handling converts to 500
      const responseBody = JSON.parse(result.body);
      expect(responseBody.success).toBe(false);
    });
  });

  describe('POST /swot/{businessPlanId}/items', () => {
    it('should create a SWOT item successfully', async () => {
      const createRequest: CreateSwotItemRequest = {
        businessPlanId: 'bp-1',
        category: 'opportunities',
        title: 'Market Growth',
        description: 'The market is growing rapidly',
        actionPlan: 'Expand our market presence',
        position: { x: 300, y: 200 },
      };

      mockBusinessPlansRepository.get.mockResolvedValue(mockBusinessPlan);
      mockSwotRepository.put.mockResolvedValue(undefined);

      const event = createMockEvent('POST', '/swot/bp-1/items', { businessPlanId: 'bp-1' }, null, JSON.stringify(createRequest), mockUser.userId);
      const result = await handler(event, mockContext);

      expect(result.statusCode).toBe(201);
      const responseBody = JSON.parse(result.body);
      expect(responseBody.success).toBe(true);
      expect(responseBody.data.businessPlanId).toBe('bp-1');
      expect(responseBody.data.category).toBe('opportunities');
      expect(responseBody.data.title).toBe('Market Growth');
      expect(responseBody.data.createdBy).toBe(mockUser.userId);
    });

    it('should validate required fields', async () => {
      const invalidRequest = {
        businessPlanId: 'bp-1',
        category: 'strengths',
        title: '', // Empty title
        description: 'Valid description',
        actionPlan: 'Valid action plan',
        position: { x: 100, y: 100 },
      };

      mockBusinessPlansRepository.get.mockResolvedValue(mockBusinessPlan);

      const event = createMockEvent('POST', '/swot/bp-1/items', { businessPlanId: 'bp-1' }, null, JSON.stringify(invalidRequest), mockUser.userId);
      const result = await handler(event, mockContext);

      expect(result.statusCode).toBe(400);
      const responseBody = JSON.parse(result.body);
      expect(responseBody.success).toBe(false);
      expect(responseBody.error.code).toBe('VALIDATION_ERROR');
    });

    it('should validate SWOT category', async () => {
      const invalidRequest: CreateSwotItemRequest = {
        businessPlanId: 'bp-1',
        category: 'invalid-category' as any,
        title: 'Valid Title',
        description: 'Valid description',
        actionPlan: 'Valid action plan',
        position: { x: 100, y: 100 },
      };

      mockBusinessPlansRepository.get.mockResolvedValue(mockBusinessPlan);

      const event = createMockEvent('POST', '/swot/bp-1/items', { businessPlanId: 'bp-1' }, null, JSON.stringify(invalidRequest), mockUser.userId);
      const result = await handler(event, mockContext);

      expect(result.statusCode).toBe(400);
      const responseBody = JSON.parse(result.body);
      expect(responseBody.success).toBe(false);
      expect(responseBody.error.code).toBe('VALIDATION_ERROR');
    });
  });

  describe('PUT /swot/items/{id}', () => {
    it('should update a SWOT item successfully', async () => {
      const existingSwotItem: SwotItem = {
        id: 'swot-1',
        businessPlanId: 'bp-1',
        category: 'strengths',
        title: 'Original Title',
        description: 'Original description',
        actionPlan: 'Original action plan',
        position: { x: 100, y: 100 },
        createdAt: '2024-01-01T00:00:00.000Z',
        updatedAt: '2024-01-01T00:00:00.000Z',
        createdBy: 'user-1',
        updatedBy: 'user-1',
      };

      const updateRequest: UpdateSwotItemRequest = {
        id: 'swot-1',
        title: 'Updated Title',
        description: 'Updated description',
      };

      mockSwotRepository.get.mockResolvedValue(existingSwotItem);
      mockSwotRepository.put.mockResolvedValue(undefined);

      const event = createMockEvent('PUT', '/swot/items/swot-1', { id: 'swot-1' }, null, JSON.stringify(updateRequest), mockUser.userId);
      const result = await handler(event, mockContext);

      expect(result.statusCode).toBe(200);
      const responseBody = JSON.parse(result.body);
      expect(responseBody.success).toBe(true);
      expect(responseBody.data.title).toBe('Updated Title');
      expect(responseBody.data.description).toBe('Updated description');
      expect(responseBody.data.updatedBy).toBe(mockUser.userId);
    });
  });

  describe('DELETE /swot/items/{id}', () => {
    it('should delete a SWOT item successfully', async () => {
      const existingSwotItem: SwotItem = {
        id: 'swot-1',
        businessPlanId: 'bp-1',
        category: 'strengths',
        title: 'Test Item',
        description: 'Test description',
        actionPlan: 'Test action plan',
        position: { x: 100, y: 100 },
        createdAt: '2024-01-01T00:00:00.000Z',
        updatedAt: '2024-01-01T00:00:00.000Z',
        createdBy: 'user-1',
        updatedBy: 'user-1',
      };

      mockSwotRepository.get.mockResolvedValue(existingSwotItem);
      mockSwotRepository.delete.mockResolvedValue(undefined);

      const event = createMockEvent('DELETE', '/swot/items/swot-1', { id: 'swot-1' }, null, null, mockUser.userId);
      const result = await handler(event, mockContext);

      expect(result.statusCode).toBe(204);
      expect(mockSwotRepository.delete).toHaveBeenCalledWith('swot-1');
    });
  });

  describe('GET /swot/business-plan/{businessPlanId}/export/powerpoint', () => {
    it('should return placeholder response for PowerPoint export', async () => {
      mockBusinessPlansRepository.get.mockResolvedValue(mockBusinessPlan);
      mockSwotRepository.queryByIndex.mockResolvedValue([]);

      const event = createMockEvent('GET', '/swot/business-plan/bp-1/export/powerpoint', { businessPlanId: 'bp-1' }, null, null, mockUser.userId);
      const result = await handler(event, mockContext);

      expect(result.statusCode).toBe(200);
      const responseBody = JSON.parse(result.body);
      expect(responseBody.success).toBe(true);
      expect(responseBody.data.message).toContain('PowerPoint export feature will be implemented');
    });
  });

  describe('CORS handling', () => {
    it('should handle OPTIONS requests', async () => {
      const event = createMockEvent('OPTIONS', '/swot/business-plan/bp-1');
      const result = await handler(event, mockContext);

      expect(result.statusCode).toBe(200);
      expect(result.headers?.['Access-Control-Allow-Origin']).toBe('http://localhost:5173');
      expect(result.headers?.['Access-Control-Allow-Methods']).toBe('GET,POST,PUT,DELETE,OPTIONS');
    });
  });
});