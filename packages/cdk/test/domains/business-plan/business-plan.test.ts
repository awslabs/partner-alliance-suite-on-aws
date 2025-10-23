import { APIGatewayProxyEvent, Context } from 'aws-lambda';
import { BusinessPlan, CreateBusinessPlanRequest, UpdateBusinessPlanRequest, CompletionStatus } from '../../../src/shared/types';
import { beforeEach, describe, expect, it, test, vi } from 'vitest';

// Utiliser vi.hoisted pour éviter les problèmes de hoisting
const { mockRepository, mockCompletionCalculatorService } = vi.hoisted(() => {
  return {
    mockRepository: {
      get: vi.fn(),
      put: vi.fn(),
      delete: vi.fn(),
      scan: vi.fn(),
      query: vi.fn(),
      queryByIndex: vi.fn(),
    },
    mockCompletionCalculatorService: {
      calculateCompletionStatus: vi.fn(),
      calculateBulkCompletionStatus: vi.fn(),
    },
  };
});

// Mocks doivent être définis avant les imports
vi.mock('../../../src/shared/infrastructure/dynamodb-client', () => ({
  createRepository: vi.fn(() => mockRepository),
}));

vi.mock('../../../src/shared/services/completion-calculator.service', () => ({
  completionCalculatorService: mockCompletionCalculatorService,
}));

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

// Mock de withErrorHandling pour gérer les erreurs correctement
vi.mock('../../../src/shared/utils/error.utils', async (importOriginal) => {
  const actual = await importOriginal() as any;
  return {
    ...actual,
    withErrorHandling: (fn: any) => async (event: any, context: any) => {
      try {
        return await fn(event, context);
      } catch (error: any) {
        const statusCode = error.message.includes('not found') ? 404 :
          error.message.includes('Invalid') || error.message.includes('Maximum') ||
            error.message.includes('must be') || error.message.includes('Missing required') ||
            error.message.includes('cannot exceed') || error.message.includes('Expected format') ? 400 :
            error.message.includes('Method') && error.message.includes('not allowed') ? 405 : 500;

        return {
          statusCode,
          headers: {
            'Content-Type': 'application/json',
            'Access-Control-Allow-Origin': '*',
            'Access-Control-Allow-Methods': 'GET, POST, PUT, DELETE, OPTIONS',
            'Access-Control-Allow-Headers': 'Content-Type, Authorization'
          },
          body: JSON.stringify({
            success: false,
            error: error.message,
            requestId: context.awsRequestId
          })
        };
      }
    }
  };
});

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
    done: vi.fn(),
    fail: vi.fn(),
    succeed: vi.fn(),
  };

  const mockUser = {
    userId: 'test-user-id',
    email: 'test@example.com',
    username: 'test-user',
  };

  beforeEach(() => {
    vi.clearAllMocks();

    // Mock par défaut pour le service de completion
    const mockCompletionStatus: CompletionStatus = {
      swot: {
        status: 'empty',
        count: 0,
        details: { strengths: 0, weaknesses: 0, opportunities: 0, threats: 0 }
      },
      matrix: { status: 'absent' },
      roadmap: { status: 'absent' },
      narrative: { status: 'absent', count: 0 },
      overall: { score: 0, percentage: 0 }
    };

    mockCompletionCalculatorService.calculateCompletionStatus.mockResolvedValue(mockCompletionStatus);
    mockCompletionCalculatorService.calculateBulkCompletionStatus.mockResolvedValue(new Map([
      ['bp-1', mockCompletionStatus],
      ['bp-2', mockCompletionStatus]
    ]));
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
        // Error response logged for debugging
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

      expect(result.statusCode).toBe(404); // Not found error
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
      expect(responseBody.error).toContain('Missing required');
    });

    it('should validate date format', async () => {
      const invalidRequest: CreateBusinessPlanRequest = {
        title: 'Valid Title',
        date: 'invalid-date',
      };

      const event = createMockEvent('POST', '/business-plans', null, null, JSON.stringify(invalidRequest), mockUser.userId);
      const result = await handler(event, mockContext);

      expect(result.statusCode).toBe(400); // Validation error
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

  describe('GET /business-plans with includeCompletion=true', () => {
    it('should list business plans with completion status', async () => {
      const mockBusinessPlans: BusinessPlan[] = [
        {
          id: 'bp-1',
          title: 'Business Plan 1',
          date: '2024-01-01',
          createdAt: '2024-01-01T00:00:00.000Z',
          updatedAt: '2024-01-01T00:00:00.000Z',
          createdBy: mockUser.userId,
          updatedBy: mockUser.userId,
        },
        {
          id: 'bp-2',
          title: 'Business Plan 2',
          date: '2024-01-02',
          createdAt: '2024-01-02T00:00:00.000Z',
          updatedAt: '2024-01-02T00:00:00.000Z',
          createdBy: mockUser.userId,
          updatedBy: mockUser.userId,
        }
      ];

      mockRepository.scan.mockResolvedValue({ items: mockBusinessPlans });

      const event = createMockEvent('GET', '/business-plans', null, { includeCompletion: 'true' }, null, mockUser.userId);
      const result = await handler(event, mockContext);

      expect(result.statusCode).toBe(200);
      const body = JSON.parse(result.body);
      expect(body.data).toHaveLength(2);
      expect(body.data[0]).toHaveProperty('completionStatus');
      expect(body.data[0].completionStatus).toHaveProperty('swot');
      expect(body.data[0].completionStatus).toHaveProperty('matrix');
      expect(body.data[0].completionStatus).toHaveProperty('roadmap');
      expect(body.data[0].completionStatus).toHaveProperty('narrative');
      expect(body.data[0].completionStatus).toHaveProperty('overall');
    });

    it('should list business plans without completion status when includeCompletion is false', async () => {
      const mockBusinessPlans: BusinessPlan[] = [
        {
          id: 'bp-1',
          title: 'Business Plan 1',
          date: '2024-01-01',
          createdAt: '2024-01-01T00:00:00.000Z',
          updatedAt: '2024-01-01T00:00:00.000Z',
          createdBy: mockUser.userId,
          updatedBy: mockUser.userId,
        }
      ];

      mockRepository.scan.mockResolvedValue({ items: mockBusinessPlans });

      const event = createMockEvent('GET', '/business-plans', null, { includeCompletion: 'false' }, null, mockUser.userId);
      const result = await handler(event, mockContext);

      expect(result.statusCode).toBe(200);
      const body = JSON.parse(result.body);
      expect(body.data).toHaveLength(1);
      expect(body.data[0]).not.toHaveProperty('completionStatus');
    });
  });

  describe('GET /business-plans/{id}/completion', () => {
    it('should get completion status for a business plan', async () => {
      const mockBusinessPlan: BusinessPlan = {
        id: 'bp-1',
        title: 'Business Plan 1',
        date: '2024-01-01',
        createdAt: '2024-01-01T00:00:00.000Z',
        updatedAt: '2024-01-01T00:00:00.000Z',
        createdBy: mockUser.userId,
        updatedBy: mockUser.userId,
      };

      mockRepository.get.mockResolvedValue(mockBusinessPlan);

      const event = createMockEvent('GET', '/business-plans/bp-1/completion', { id: 'bp-1' }, null, null, mockUser.userId);
      const result = await handler(event, mockContext);

      expect(result.statusCode).toBe(200);
      const body = JSON.parse(result.body);
      expect(body.data).toHaveProperty('swot');
      expect(body.data).toHaveProperty('matrix');
      expect(body.data).toHaveProperty('roadmap');
      expect(body.data).toHaveProperty('narrative');
      expect(body.data).toHaveProperty('overall');
      expect(body.data.overall).toHaveProperty('score');
      expect(body.data.overall).toHaveProperty('percentage');
    });

    it('should return 404 when business plan does not exist', async () => {
      mockRepository.get.mockResolvedValue(null);

      const event = createMockEvent('GET', '/business-plans/non-existent/completion', { id: 'non-existent' }, null, null, mockUser.userId);
      const result = await handler(event, mockContext);

      expect(result.statusCode).toBe(404);
      const body = JSON.parse(result.body);
      expect(body.error).toContain('Business plan with id non-existent not found');
    });

    it('should handle method not allowed for completion endpoint', async () => {
      const event = createMockEvent('POST', '/business-plans/bp-1/completion', { id: 'bp-1' }, null, null, mockUser.userId);
      const result = await handler(event, mockContext);

      expect(result.statusCode).toBe(405);
      const body = JSON.parse(result.body);
      expect(body.error.message).toContain('POST not allowed');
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

  describe('Business Plan Relations', () => {
    it('should calculate relations correctly when getting a business plan', async () => {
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
      mockRepository.queryByIndex.mockResolvedValueOnce([{ id: 'swot-1' }]); // SWOT items
      mockRepository.queryByIndex.mockResolvedValueOnce([{ id: 'matrix-1', roadmap: { startQuarter: 'Q1 2024' } }]); // Matrices with roadmap
      mockRepository.queryByIndex.mockResolvedValueOnce([{ id: 'narrative-1' }]); // Narratives

      const event = createMockEvent('GET', '/business-plans/bp-1', { id: 'bp-1' }, null, null, mockUser.userId);
      const result = await handler(event, mockContext);

      expect(result.statusCode).toBe(200);
      const responseBody = JSON.parse(result.body);
      expect(responseBody.data.hasSwot).toBe(true);
      expect(responseBody.data.hasMatrix).toBe(true);
      expect(responseBody.data.hasRoadmap).toBe(true);
      expect(responseBody.data.hasNarrative).toBe(true);
    });

    it('should handle relations calculation errors gracefully', async () => {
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
      mockRepository.queryByIndex.mockRejectedValue(new Error('Database error'));

      const event = createMockEvent('GET', '/business-plans/bp-1', { id: 'bp-1' }, null, null, mockUser.userId);
      const result = await handler(event, mockContext);

      expect(result.statusCode).toBe(200);
      const responseBody = JSON.parse(result.body);
      // Should return false for all relations on error
      expect(responseBody.data.hasSwot).toBe(false);
      expect(responseBody.data.hasMatrix).toBe(false);
      expect(responseBody.data.hasRoadmap).toBe(false);
      expect(responseBody.data.hasNarrative).toBe(false);
    });
  });

  describe('Pagination', () => {
    it('should handle pagination with default values', async () => {
      const mockBusinessPlans: BusinessPlan[] = Array.from({ length: 15 }, (_, i) => ({
        id: `bp-${i + 1}`,
        title: `Business Plan ${i + 1}`,
        date: '2024-01-01',
        createdAt: `2024-01-${String(i + 1).padStart(2, '0')}T00:00:00.000Z`,
        updatedAt: `2024-01-${String(i + 1).padStart(2, '0')}T00:00:00.000Z`,
        createdBy: 'user-1',
        updatedBy: 'user-1',
      }));

      mockRepository.scan.mockResolvedValue({ items: mockBusinessPlans });

      const event = createMockEvent('GET', '/business-plans', null, { page: '1', limit: '10' }, null, mockUser.userId);
      const result = await handler(event, mockContext);

      expect(result.statusCode).toBe(200);
      const responseBody = JSON.parse(result.body);
      expect(responseBody.data.length).toBeLessThanOrEqual(10); // Should be paginated
      expect(responseBody.pagination.page).toBe(1);
      expect(responseBody.pagination.limit).toBe(10);
      expect(responseBody.pagination.total).toBe(15);
      expect(responseBody.pagination.hasNext).toBe(true);
      expect(responseBody.pagination.hasPrevious).toBe(false);
    });

    it('should handle pagination with custom page and limit', async () => {
      const mockBusinessPlans: BusinessPlan[] = Array.from({ length: 25 }, (_, i) => ({
        id: `bp-${i + 1}`,
        title: `Business Plan ${i + 1}`,
        date: '2024-01-01',
        createdAt: '2024-01-01T00:00:00.000Z',
        updatedAt: '2024-01-01T00:00:00.000Z',
        createdBy: 'user-1',
        updatedBy: 'user-1',
      }));

      mockRepository.scan.mockResolvedValue({ items: mockBusinessPlans });

      const event = createMockEvent('GET', '/business-plans', null, { page: '2', limit: '5' }, null, mockUser.userId);
      const result = await handler(event, mockContext);

      expect(result.statusCode).toBe(200);
      const responseBody = JSON.parse(result.body);
      expect(responseBody.data).toHaveLength(5);
      expect(responseBody.pagination.page).toBe(2);
      expect(responseBody.pagination.limit).toBe(5);
      expect(responseBody.pagination.total).toBe(25);
      expect(responseBody.pagination.hasNext).toBe(true);
      expect(responseBody.pagination.hasPrevious).toBe(true);
    });
  });

  describe('Validation', () => {
    it('should validate title length on create', async () => {
      const invalidRequest: CreateBusinessPlanRequest = {
        title: 'A', // Too short
        date: '2024-01-01',
      };

      const event = createMockEvent('POST', '/business-plans', null, null, JSON.stringify(invalidRequest), mockUser.userId);
      const result = await handler(event, mockContext);

      expect(result.statusCode).toBe(400);
      const responseBody = JSON.parse(result.body);
      expect(responseBody.success).toBe(false);
    });

    it('should validate title length on update', async () => {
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
        title: 'A', // Too short
      };

      mockRepository.get.mockResolvedValue(existingBusinessPlan);

      const event = createMockEvent('PUT', '/business-plans/bp-1', { id: 'bp-1' }, null, JSON.stringify(updateRequest), mockUser.userId);
      const result = await handler(event, mockContext);

      expect(result.statusCode).toBe(400);
      const responseBody = JSON.parse(result.body);
      expect(responseBody.success).toBe(false);
    });

    it('should validate date format on update', async () => {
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
        date: 'invalid-date',
      };

      mockRepository.get.mockResolvedValue(existingBusinessPlan);

      const event = createMockEvent('PUT', '/business-plans/bp-1', { id: 'bp-1' }, null, JSON.stringify(updateRequest), mockUser.userId);
      const result = await handler(event, mockContext);

      expect(result.statusCode).toBe(400);
      const responseBody = JSON.parse(result.body);
      expect(responseBody.success).toBe(false);
    });
  });

  describe('Route Matching', () => {
    it('should return 405 for unsupported methods on /business-plans', async () => {
      const event = createMockEvent('PATCH', '/business-plans', null, null, null, mockUser.userId);
      const result = await handler(event, mockContext);

      expect(result.statusCode).toBe(405);
      const responseBody = JSON.parse(result.body);
      expect(responseBody.error.message).toContain('PATCH not allowed');
    });

    it('should return 405 for unsupported methods on /business-plans/{id}', async () => {
      const event = createMockEvent('PATCH', '/business-plans/bp-1', { id: 'bp-1' }, null, null, mockUser.userId);
      const result = await handler(event, mockContext);

      expect(result.statusCode).toBe(405);
      const responseBody = JSON.parse(result.body);
      expect(responseBody.error.message).toContain('PATCH not allowed');
    });

    it('should handle roadmap export route', async () => {
      const event = createMockEvent('OPTIONS', '/business-plans/bp-1/roadmap/export/pptx', { id: 'bp-1' }, null, null, mockUser.userId);
      const result = await handler(event, mockContext);

      expect(result.statusCode).toBe(200);
      expect(result.headers?.['Access-Control-Allow-Origin']).toBe('http://localhost:5173');
    });
  });

  describe('Error Handling', () => {
    it('should handle repository errors on list', async () => {
      mockRepository.scan.mockRejectedValue(new Error('Database connection failed'));

      const event = createMockEvent('GET', '/business-plans', null, null, null, mockUser.userId);
      const result = await handler(event, mockContext);

      expect(result.statusCode).toBe(500);
      const responseBody = JSON.parse(result.body);
      expect(responseBody.success).toBe(false);
    });

    it('should handle repository errors on create', async () => {
      const createRequest: CreateBusinessPlanRequest = {
        title: 'New Business Plan',
        date: '2024-01-01',
      };

      mockRepository.put.mockRejectedValue(new Error('Database write failed'));

      const event = createMockEvent('POST', '/business-plans', null, null, JSON.stringify(createRequest), mockUser.userId);
      const result = await handler(event, mockContext);

      expect(result.statusCode).toBe(500);
      const responseBody = JSON.parse(result.body);
      expect(responseBody.success).toBe(false);
    });

    it('should handle repository errors on update', async () => {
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
      mockRepository.put.mockRejectedValue(new Error('Database write failed'));

      const event = createMockEvent('PUT', '/business-plans/bp-1', { id: 'bp-1' }, null, JSON.stringify(updateRequest), mockUser.userId);
      const result = await handler(event, mockContext);

      expect(result.statusCode).toBe(500);
      const responseBody = JSON.parse(result.body);
      expect(responseBody.success).toBe(false);
    });

    it('should handle repository errors on delete', async () => {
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
      mockRepository.delete.mockRejectedValue(new Error('Database delete failed'));

      const event = createMockEvent('DELETE', '/business-plans/bp-1', { id: 'bp-1' }, null, null, mockUser.userId);
      const result = await handler(event, mockContext);

      expect(result.statusCode).toBe(500);
      const responseBody = JSON.parse(result.body);
      expect(responseBody.success).toBe(false);
    });
  });
});