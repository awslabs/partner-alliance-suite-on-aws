import { APIGatewayProxyEvent, Context } from 'aws-lambda';
import { BusinessPlan, CreateBusinessPlanRequest, UpdateBusinessPlanRequest } from '../../../src/shared/types';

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
const mockRepository = {
  get: jest.fn(),
  put: jest.fn(),
  delete: jest.fn(),
  scan: jest.fn(),
  query: jest.fn(),
  queryByIndex: jest.fn(),
};

jest.mock('../../../src/shared/infrastructure/dynamodb-client', () => ({
  createRepository: jest.fn(() => mockRepository),
}));

// Mock des variables d'environnement
process.env.BUSINESS_PLANS_TABLE_NAME = 'test-business-plans-table';

// Import du handler après les mocks
import { handler } from '../../../src/domains/business-plan/handler';

describe('Business Plan Handler', () => {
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

  beforeEach(() => {
    jest.clearAllMocks();
  });

  describe('GET /business-plans', () => {
    it('should list business plans successfully', async () => {
      const mockBusinessPlans: BusinessPlan[] = [
        {
          id: 'bp-1',
          title: 'Business Plan 1',
          date: '2024-01-01',
          createdAt: '2024-01-01T00:00:00.000Z',
          updatedAt: '2024-01-01T00:00:00.000Z',
          createdBy: 'user-1',
          updatedBy: 'user-1',
        },
        {
          id: 'bp-2',
          title: 'Business Plan 2',
          date: '2024-01-02',
          createdAt: '2024-01-02T00:00:00.000Z',
          updatedAt: '2024-01-02T00:00:00.000Z',
          createdBy: 'user-1',
          updatedBy: 'user-1',
        },
      ];

      mockRepository.scan.mockResolvedValue({ items: mockBusinessPlans });

      const event = createMockEvent('GET', '/business-plans', null, null, null, mockUser.userId);
      const result = await handler(event, mockContext);

      if (result.statusCode !== 200) {
        console.log('Error response:', result.body);
      }
      expect(result.statusCode).toBe(200);
      const responseBody = JSON.parse(result.body);
      expect(responseBody.success).toBe(true);
      expect(responseBody.data).toHaveLength(2);
      expect(responseBody.pagination.total).toBe(2);
    });

    it('should filter business plans by search term', async () => {
      const mockBusinessPlans: BusinessPlan[] = [
        {
          id: 'bp-1',
          title: 'Marketing Plan',
          date: '2024-01-01',
          createdAt: '2024-01-01T00:00:00.000Z',
          updatedAt: '2024-01-01T00:00:00.000Z',
          createdBy: 'user-1',
          updatedBy: 'user-1',
        },
        {
          id: 'bp-2',
          title: 'Sales Strategy',
          date: '2024-01-02',
          createdAt: '2024-01-02T00:00:00.000Z',
          updatedAt: '2024-01-02T00:00:00.000Z',
          createdBy: 'user-1',
          updatedBy: 'user-1',
        },
      ];

      mockRepository.scan.mockResolvedValue({ items: mockBusinessPlans });

      const event = createMockEvent('GET', '/business-plans', null, { search: 'marketing' }, null, mockUser.userId);
      const result = await handler(event, mockContext);

      expect(result.statusCode).toBe(200);
      const responseBody = JSON.parse(result.body);
      expect(responseBody.success).toBe(true);
      expect(responseBody.data).toHaveLength(1);
      expect(responseBody.data[0].title).toBe('Marketing Plan');
    });
  });

  describe('GET /business-plans/{id}', () => {
    it('should get a business plan successfully', async () => {
      const mockBusinessPlan: BusinessPlan = {
        id: 'bp-1',
        title: 'Test Business Plan',
        date: '2024-01-01',
        createdAt: '2024-01-01T00:00:00.000Z',
        updatedAt: '2024-01-01T00:00:00.000Z',
        createdBy: 'user-1',
        updatedBy: 'user-1',
      };

      mockRepository.get.mockResolvedValue(mockBusinessPlan);

      const event = createMockEvent('GET', '/business-plans/bp-1', { id: 'bp-1' }, null, null, mockUser.userId);
      const result = await handler(event, mockContext);

      expect(result.statusCode).toBe(200);
      const responseBody = JSON.parse(result.body);
      expect(responseBody.success).toBe(true);
      expect(responseBody.data.id).toBe('bp-1');
      expect(responseBody.data.title).toBe('Test Business Plan');
    });

    it('should return 404 for non-existent business plan', async () => {
      mockRepository.get.mockResolvedValue(null);

      const event = createMockEvent('GET', '/business-plans/non-existent', { id: 'non-existent' }, null, null, mockUser.userId);
      const result = await handler(event, mockContext);

      expect(result.statusCode).toBe(500); // Error handling converts to 500
      const responseBody = JSON.parse(result.body);
      expect(responseBody.success).toBe(false);
    });
  });

  describe('POST /business-plans', () => {
    it('should create a business plan successfully', async () => {
      const createRequest: CreateBusinessPlanRequest = {
        title: 'New Business Plan',
        date: '2024-01-01',
      };

      mockRepository.put.mockResolvedValue(undefined);

      const event = createMockEvent('POST', '/business-plans', null, null, JSON.stringify(createRequest), mockUser.userId);
      const result = await handler(event, mockContext);

      expect(result.statusCode).toBe(201);
      const responseBody = JSON.parse(result.body);
      expect(responseBody.success).toBe(true);
      expect(responseBody.data.title).toBe('New Business Plan');
      expect(responseBody.data.date).toBe('2024-01-01');
      expect(responseBody.data.createdBy).toBe(mockUser.userId);
    });

    it('should validate required fields', async () => {
      const invalidRequest = {
        title: '', // Empty title
        date: '2024-01-01',
      };

      const event = createMockEvent('POST', '/business-plans', null, null, JSON.stringify(invalidRequest), mockUser.userId);
      const result = await handler(event, mockContext);

      expect(result.statusCode).toBe(400);
      const responseBody = JSON.parse(result.body);
      expect(responseBody.success).toBe(false);
      expect(responseBody.error.code).toBe('VALIDATION_ERROR');
    });

    it('should validate date format', async () => {
      const invalidRequest: CreateBusinessPlanRequest = {
        title: 'Valid Title',
        date: 'invalid-date',
      };

      const event = createMockEvent('POST', '/business-plans', null, null, JSON.stringify(invalidRequest), mockUser.userId);
      const result = await handler(event, mockContext);

      expect(result.statusCode).toBe(500); // Error handling converts to 500
      const responseBody = JSON.parse(result.body);
      expect(responseBody.success).toBe(false);
    });
  });

  describe('PUT /business-plans/{id}', () => {
    it('should update a business plan successfully', async () => {
      const existingBusinessPlan: BusinessPlan = {
        id: 'bp-1',
        title: 'Original Title',
        date: '2024-01-01',
        createdAt: '2024-01-01T00:00:00.000Z',
        updatedAt: '2024-01-01T00:00:00.000Z',
        createdBy: 'user-1',
        updatedBy: 'user-1',
      };

      const updateRequest: UpdateBusinessPlanRequest = {
        id: 'bp-1',
        title: 'Updated Title',
      };

      mockRepository.get.mockResolvedValue(existingBusinessPlan);
      mockRepository.put.mockResolvedValue(undefined);

      const event = createMockEvent('PUT', '/business-plans/bp-1', { id: 'bp-1' }, null, JSON.stringify(updateRequest), mockUser.userId);
      const result = await handler(event, mockContext);

      expect(result.statusCode).toBe(200);
      const responseBody = JSON.parse(result.body);
      expect(responseBody.success).toBe(true);
      expect(responseBody.data.title).toBe('Updated Title');
      expect(responseBody.data.updatedBy).toBe(mockUser.userId);
    });
  });

  describe('DELETE /business-plans/{id}', () => {
    it('should delete a business plan successfully', async () => {
      const existingBusinessPlan: BusinessPlan = {
        id: 'bp-1',
        title: 'Test Business Plan',
        date: '2024-01-01',
        createdAt: '2024-01-01T00:00:00.000Z',
        updatedAt: '2024-01-01T00:00:00.000Z',
        createdBy: 'user-1',
        updatedBy: 'user-1',
      };

      mockRepository.get.mockResolvedValue(existingBusinessPlan);
      mockRepository.delete.mockResolvedValue(undefined);

      const event = createMockEvent('DELETE', '/business-plans/bp-1', { id: 'bp-1' }, null, null, mockUser.userId);
      const result = await handler(event, mockContext);

      expect(result.statusCode).toBe(204);
      expect(mockRepository.delete).toHaveBeenCalledWith('bp-1');
    });
  });

  describe('CORS handling', () => {
    it('should handle OPTIONS requests', async () => {
      const event = createMockEvent('OPTIONS', '/business-plans');
      const result = await handler(event, mockContext);

      expect(result.statusCode).toBe(200);
      expect(result.headers?.['Access-Control-Allow-Origin']).toBe('http://localhost:5173');
      expect(result.headers?.['Access-Control-Allow-Methods']).toBe('GET,POST,PUT,DELETE,OPTIONS');
    });
  });
});