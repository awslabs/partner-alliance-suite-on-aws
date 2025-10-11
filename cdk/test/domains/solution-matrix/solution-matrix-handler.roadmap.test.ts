/// <reference types="jest" />

import { APIGatewayProxyEvent, Context } from 'aws-lambda';

// Mock des modules AWS
import { beforeEach, describe, expect, it, test, vi } from 'vitest';

vi.mock('@aws-sdk/client-dynamodb');
vi.mock('@aws-sdk/lib-dynamodb');

// Mock du repository
const mockRepository = {
  get: vi.fn(),
  put: vi.fn(),
  delete: vi.fn(),
  scan: vi.fn(),
  queryByIndex: vi.fn()
};

vi.mock('../../../src/shared/infrastructure/dynamodb-client', () => ({
  createRepository: vi.fn(() => mockRepository),
  dynamoDbClient: {
    send: vi.fn()
  }
}));

// Mock des handlers d'export
vi.mock('../../../src/domains/solution-matrix/handlers/export-handler', () => ({
  exportHandler: vi.fn(),
  exportOptionsHandler: vi.fn()
}));

// Mock de withErrorHandling pour gérer les erreurs correctement
vi.mock('../../../src/shared/utils/error.utils', () => ({
  ...jest.requireActual('../../../src/shared/utils/error.utils'),
  withErrorHandling: (fn: any) => async (event: any, context: any) => {
    try {
      return await fn(event, context);
    } catch (error: any) {
      const statusCode = error.message.includes('not found') || error.message.includes('No roadmap found') ? 404 : 
                        error.message.includes('Invalid') || error.message.includes('Maximum') || 
                        error.message.includes('must be') || error.message.includes('Missing required') ||
                        error.message.includes('cannot exceed') || error.message.includes('Expected format') ||
                        error.message.includes('already exists') || error.message.includes('End quarter must be') ||
                        error.message.includes('End date must be') ? 400 : 500;
      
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
          error: {
            message: error.message,
            type: error.constructor.name
          },
          timestamp: new Date().toISOString(),
          requestId: context.awsRequestId
        })
      };
    }
  }
}));

// Import du handler après les mocks
import { handler } from '../../../src/domains/solution-matrix/handler';

// Helper pour créer un événement API Gateway de test
function createAPIGatewayEvent(
  httpMethod: string,
  path: string,
  body?: string,
  pathParameters?: { [key: string]: string }
): APIGatewayProxyEvent {
  return {
    httpMethod,
    path,
    body: body || null,
    pathParameters: pathParameters || null,
    queryStringParameters: null,
    multiValueQueryStringParameters: null,
    headers: {
      'Content-Type': 'application/json',
      'Authorization': 'Bearer test-token',
    },
    multiValueHeaders: {},
    isBase64Encoded: false,
    stageVariables: null,
    resource: path,
    requestContext: {
      requestId: 'test-request-id',
      httpMethod,
      path,
      resourcePath: path,
      stage: 'test',
      accountId: '123456789012',
      apiId: 'test-api-id',
      protocol: 'HTTP/1.1',
      requestTime: '01/Jan/2024:00:00:00 +0000',
      requestTimeEpoch: 1704067200,
      resourceId: 'test-resource-id',
      identity: {
        sourceIp: '127.0.0.1',
        userAgent: 'test-agent',
      } as any,
      authorizer: {
        claims: {
          sub: 'test-user-id',
          email: 'test@example.com',
          'cognito:username': 'testuser',
        },
      } as any,
    },
  } as APIGatewayProxyEvent;
}

// Context de test
const mockContext: Context = {
  callbackWaitsForEmptyEventLoop: false,
  functionName: 'test-function',
  functionVersion: '1',
  invokedFunctionArn: 'arn:aws:lambda:us-east-1:123456789012:function:test-function',
  memoryLimitInMB: '256',
  awsRequestId: 'test-request-id',
  logGroupName: '/aws/lambda/test-function',
  logStreamName: '2024/01/01/[$LATEST]test-stream',
  getRemainingTimeInMillis: () => 30000,
  done: vi.fn(),
  fail: vi.fn(),
  succeed: vi.fn(),
};

// Données de test
const mockSolutionMatrix = {
  id: 'test-matrix-1',
  version: 1,
  name: 'Test Matrix',
  description: 'Test description',
  status: 'draft',
  verticals: ['Vertical 1', 'Vertical 2'],
  horizontals: ['Horizontal 1', 'Horizontal 2'],
  cells: [],
  createdAt: '2024-01-01T00:00:00Z',
  updatedAt: '2024-01-01T00:00:00Z',
  createdBy: 'test-user-id',
  updatedBy: 'test-user-id'
};

const mockRoadmap = {
  startQuarter: 'Q1 2024',
  endQuarter: 'Q4 2024',
  workstreams: [],
  createdAt: '2024-01-01T00:00:00Z',
  updatedAt: '2024-01-01T00:00:00Z',
  createdBy: 'test-user-id',
  updatedBy: 'test-user-id'
};

const mockWorkstream = {
  id: 'workstream-1',
  name: 'Test Workstream',
  color: '#FF5733',
  activities: [],
  milestones: [],
  order: 0
};

describe('Solution Matrix Handler - Roadmap Tests', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    process.env.SOLUTION_MATRIX_TABLE_NAME = 'test-solution-matrix-table';
    process.env.CUSTOMER_REFERENCES_TABLE_NAME = 'test-customer-references-table';
    process.env.PACKAGED_OFFERINGS_TABLE_NAME = 'test-packaged-offerings-table';
    process.env.NODE_ENV = 'test';
  });

  describe('POST /solution-matrix/{id}/roadmap', () => {
    it('should create a roadmap successfully', async () => {
      mockRepository.get.mockResolvedValue(mockSolutionMatrix);
      mockRepository.put.mockResolvedValue(undefined);

      const roadmapRequest = {
        startQuarter: 'Q1 2024',
        endQuarter: 'Q4 2024'
      };

      const event = createAPIGatewayEvent(
        'POST',
        '/solution-matrix/test-matrix-1/roadmap',
        JSON.stringify(roadmapRequest),
        { id: 'test-matrix-1' }
      );
      const result = await handler(event, mockContext);

      expect(result.statusCode).toBe(201);
      const body = JSON.parse(result.body);
      expect(body.success).toBe(true);
      expect(body.data.startQuarter).toBe('Q1 2024');
      expect(body.data.endQuarter).toBe('Q4 2024');
      expect(body.data.workstreams).toEqual([]);
      expect(mockRepository.put).toHaveBeenCalled();
    });

    it('should return 404 when matrix not found', async () => {
      mockRepository.get.mockResolvedValue(null);

      const roadmapRequest = {
        startQuarter: 'Q1 2024',
        endQuarter: 'Q4 2024'
      };

      const event = createAPIGatewayEvent(
        'POST',
        '/solution-matrix/non-existent/roadmap',
        JSON.stringify(roadmapRequest),
        { id: 'non-existent' }
      );
      const result = await handler(event, mockContext);

      expect(result.statusCode).toBe(404);
      const body = JSON.parse(result.body);
      expect(body.success).toBe(false);
      expect(body.error.message).toContain('Solution matrix with id non-existent not found');
    });

    it('should return error when roadmap already exists', async () => {
      const matrixWithRoadmap = { ...mockSolutionMatrix, roadmap: mockRoadmap };
      mockRepository.get.mockResolvedValue(matrixWithRoadmap);

      const roadmapRequest = {
        startQuarter: 'Q1 2024',
        endQuarter: 'Q4 2024'
      };

      const event = createAPIGatewayEvent(
        'POST',
        '/solution-matrix/test-matrix-1/roadmap',
        JSON.stringify(roadmapRequest),
        { id: 'test-matrix-1' }
      );
      const result = await handler(event, mockContext);

      expect(result.statusCode).toBe(400);
      const body = JSON.parse(result.body);
      expect(body.success).toBe(false);
      expect(body.error.message).toContain('Roadmap already exists for this matrix');
    });

    it('should validate quarter format', async () => {
      mockRepository.get.mockResolvedValue(mockSolutionMatrix);

      const roadmapRequest = {
        startQuarter: 'Invalid Quarter',
        endQuarter: 'Q4 2024'
      };

      const event = createAPIGatewayEvent(
        'POST',
        '/solution-matrix/test-matrix-1/roadmap',
        JSON.stringify(roadmapRequest),
        { id: 'test-matrix-1' }
      );
      const result = await handler(event, mockContext);

      expect(result.statusCode).toBe(400);
      const body = JSON.parse(result.body);
      expect(body.success).toBe(false);
      expect(body.error.message).toContain('Invalid startQuarter format. Expected format: Q1 2026');
    });

    it('should validate end quarter is after start quarter', async () => {
      mockRepository.get.mockResolvedValue(mockSolutionMatrix);

      const roadmapRequest = {
        startQuarter: 'Q4 2024',
        endQuarter: 'Q1 2024' // Before start
      };

      const event = createAPIGatewayEvent(
        'POST',
        '/solution-matrix/test-matrix-1/roadmap',
        JSON.stringify(roadmapRequest),
        { id: 'test-matrix-1' }
      );
      const result = await handler(event, mockContext);

      expect(result.statusCode).toBe(400);
      const body = JSON.parse(result.body);
      expect(body.success).toBe(false);
      expect(body.error.message).toContain('End quarter must be after start quarter');
    });

    it('should validate required fields', async () => {
      mockRepository.get.mockResolvedValue(mockSolutionMatrix);

      const roadmapRequest = {
        startQuarter: 'Q1 2024'
        // Missing endQuarter
      };

      const event = createAPIGatewayEvent(
        'POST',
        '/solution-matrix/test-matrix-1/roadmap',
        JSON.stringify(roadmapRequest),
        { id: 'test-matrix-1' }
      );
      const result = await handler(event, mockContext);

      expect(result.statusCode).toBe(400);
      const body = JSON.parse(result.body);
      expect(body.success).toBe(false);
      expect(body.error.message).toContain('Missing required fields: endQuarter');
    });
  });

  describe('GET /solution-matrix/{id}/roadmap', () => {
    it('should get roadmap successfully', async () => {
      const matrixWithRoadmap = { ...mockSolutionMatrix, roadmap: mockRoadmap };
      mockRepository.get.mockResolvedValue(matrixWithRoadmap);

      const event = createAPIGatewayEvent('GET', '/solution-matrix/test-matrix-1/roadmap', undefined, { id: 'test-matrix-1' });
      const result = await handler(event, mockContext);

      expect(result.statusCode).toBe(200);
      const body = JSON.parse(result.body);
      expect(body.success).toBe(true);
      expect(body.data.startQuarter).toBe('Q1 2024');
      expect(body.data.endQuarter).toBe('Q4 2024');
    });

    it('should return 404 when matrix not found', async () => {
      mockRepository.get.mockResolvedValue(null);

      const event = createAPIGatewayEvent('GET', '/solution-matrix/non-existent/roadmap', undefined, { id: 'non-existent' });
      const result = await handler(event, mockContext);

      expect(result.statusCode).toBe(404);
      const body = JSON.parse(result.body);
      expect(body.success).toBe(false);
      expect(body.error.message).toContain('Solution matrix with id non-existent not found');
    });

    it('should return 404 when roadmap not found', async () => {
      mockRepository.get.mockResolvedValue(mockSolutionMatrix);

      const event = createAPIGatewayEvent('GET', '/solution-matrix/test-matrix-1/roadmap', undefined, { id: 'test-matrix-1' });
      const result = await handler(event, mockContext);

      expect(result.statusCode).toBe(404);
      const body = JSON.parse(result.body);
      expect(body.success).toBe(false);
      expect(body.error.message).toContain('No roadmap found for this matrix');
    });
  });

  describe('PUT /solution-matrix/{id}/roadmap', () => {
    it('should update roadmap successfully', async () => {
      const matrixWithRoadmap = { ...mockSolutionMatrix, roadmap: mockRoadmap };
      mockRepository.get.mockResolvedValue(matrixWithRoadmap);
      mockRepository.put.mockResolvedValue(undefined);

      const updateRequest = {
        startQuarter: 'Q2 2024',
        endQuarter: 'Q1 2025'
      };

      const event = createAPIGatewayEvent(
        'PUT',
        '/solution-matrix/test-matrix-1/roadmap',
        JSON.stringify(updateRequest),
        { id: 'test-matrix-1' }
      );
      const result = await handler(event, mockContext);

      expect(result.statusCode).toBe(200);
      const body = JSON.parse(result.body);
      expect(body.success).toBe(true);
      expect(body.data.startQuarter).toBe('Q2 2024');
      expect(body.data.endQuarter).toBe('Q1 2025');
      expect(mockRepository.put).toHaveBeenCalled();
    });

    it('should return 404 when matrix not found', async () => {
      mockRepository.get.mockResolvedValue(null);

      const updateRequest = { startQuarter: 'Q2 2024' };
      const event = createAPIGatewayEvent(
        'PUT',
        '/solution-matrix/non-existent/roadmap',
        JSON.stringify(updateRequest),
        { id: 'non-existent' }
      );
      const result = await handler(event, mockContext);

      expect(result.statusCode).toBe(404);
      const body = JSON.parse(result.body);
      expect(body.success).toBe(false);
      expect(body.error.message).toContain('Solution matrix with id non-existent not found');
    });

    it('should return 404 when roadmap not found', async () => {
      mockRepository.get.mockResolvedValue(mockSolutionMatrix);

      const updateRequest = { startQuarter: 'Q2 2024' };
      const event = createAPIGatewayEvent(
        'PUT',
        '/solution-matrix/test-matrix-1/roadmap',
        JSON.stringify(updateRequest),
        { id: 'test-matrix-1' }
      );
      const result = await handler(event, mockContext);

      expect(result.statusCode).toBe(404);
      const body = JSON.parse(result.body);
      expect(body.success).toBe(false);
      expect(body.error.message).toContain('No roadmap found for this matrix');
    });

    it('should validate quarter format on update', async () => {
      const matrixWithRoadmap = { ...mockSolutionMatrix, roadmap: mockRoadmap };
      mockRepository.get.mockResolvedValue(matrixWithRoadmap);

      const updateRequest = { startQuarter: 'Invalid Format' };
      const event = createAPIGatewayEvent(
        'PUT',
        '/solution-matrix/test-matrix-1/roadmap',
        JSON.stringify(updateRequest),
        { id: 'test-matrix-1' }
      );
      const result = await handler(event, mockContext);

      expect(result.statusCode).toBe(400);
      const body = JSON.parse(result.body);
      expect(body.success).toBe(false);
      expect(body.error.message).toContain('Invalid startQuarter format');
    });
  });

  describe('DELETE /solution-matrix/{id}/roadmap', () => {
    it('should delete roadmap successfully', async () => {
      const matrixWithRoadmap = { ...mockSolutionMatrix, roadmap: mockRoadmap };
      mockRepository.get.mockResolvedValue(matrixWithRoadmap);
      mockRepository.put.mockResolvedValue(undefined);

      const event = createAPIGatewayEvent('DELETE', '/solution-matrix/test-matrix-1/roadmap', undefined, { id: 'test-matrix-1' });
      const result = await handler(event, mockContext);

      expect(result.statusCode).toBe(204);
      expect(result.body).toBe('');
      expect(mockRepository.put).toHaveBeenCalled();
    });

    it('should return 404 when matrix not found', async () => {
      mockRepository.get.mockResolvedValue(null);

      const event = createAPIGatewayEvent('DELETE', '/solution-matrix/non-existent/roadmap', undefined, { id: 'non-existent' });
      const result = await handler(event, mockContext);

      expect(result.statusCode).toBe(404);
      const body = JSON.parse(result.body);
      expect(body.success).toBe(false);
      expect(body.error.message).toContain('Solution matrix with id non-existent not found');
    });

    it('should return 404 when roadmap not found', async () => {
      mockRepository.get.mockResolvedValue(mockSolutionMatrix);

      const event = createAPIGatewayEvent('DELETE', '/solution-matrix/test-matrix-1/roadmap', undefined, { id: 'test-matrix-1' });
      const result = await handler(event, mockContext);

      expect(result.statusCode).toBe(404);
      const body = JSON.parse(result.body);
      expect(body.success).toBe(false);
      expect(body.error.message).toContain('No roadmap found for this matrix');
    });
  });

  describe('POST /solution-matrix/{id}/roadmap/workstreams', () => {
    it('should create workstream successfully', async () => {
      const matrixWithRoadmap = { ...mockSolutionMatrix, roadmap: mockRoadmap };
      mockRepository.get.mockResolvedValue(matrixWithRoadmap);
      mockRepository.put.mockResolvedValue(undefined);

      const workstreamRequest = {
        name: 'New Workstream',
        color: '#FF5733'
      };

      const event = createAPIGatewayEvent(
        'POST',
        '/solution-matrix/test-matrix-1/roadmap/workstreams',
        JSON.stringify(workstreamRequest),
        { id: 'test-matrix-1' }
      );
      const result = await handler(event, mockContext);

      expect(result.statusCode).toBe(201);
      const body = JSON.parse(result.body);
      expect(body.success).toBe(true);
      expect(body.data.name).toBe('New Workstream');
      expect(body.data.color).toBe('#FF5733');
      expect(body.data.activities).toEqual([]);
      expect(body.data.milestones).toEqual([]);
      expect(body.data.order).toBe(0);
      expect(mockRepository.put).toHaveBeenCalled();
    });

    it('should return 404 when matrix or roadmap not found', async () => {
      mockRepository.get.mockResolvedValue(mockSolutionMatrix); // No roadmap

      const workstreamRequest = { name: 'New Workstream' };
      const event = createAPIGatewayEvent(
        'POST',
        '/solution-matrix/test-matrix-1/roadmap/workstreams',
        JSON.stringify(workstreamRequest),
        { id: 'test-matrix-1' }
      );
      const result = await handler(event, mockContext);

      expect(result.statusCode).toBe(404);
      const body = JSON.parse(result.body);
      expect(body.success).toBe(false);
      expect(body.error.message).toContain('Matrix or roadmap not found');
    });

    it('should validate workstream name', async () => {
      const matrixWithRoadmap = { ...mockSolutionMatrix, roadmap: mockRoadmap };
      mockRepository.get.mockResolvedValue(matrixWithRoadmap);

      const workstreamRequest = {
        name: '' // Empty name
      };

      const event = createAPIGatewayEvent(
        'POST',
        '/solution-matrix/test-matrix-1/roadmap/workstreams',
        JSON.stringify(workstreamRequest),
        { id: 'test-matrix-1' }
      );
      const result = await handler(event, mockContext);

      expect(result.statusCode).toBe(400);
      const body = JSON.parse(result.body);
      expect(body.success).toBe(false);
      expect(body.error.message).toContain('Missing required fields: name');
    });

    it('should validate workstream name length', async () => {
      const matrixWithRoadmap = { ...mockSolutionMatrix, roadmap: mockRoadmap };
      mockRepository.get.mockResolvedValue(matrixWithRoadmap);

      const workstreamRequest = {
        name: 'A'.repeat(101) // Too long
      };

      const event = createAPIGatewayEvent(
        'POST',
        '/solution-matrix/test-matrix-1/roadmap/workstreams',
        JSON.stringify(workstreamRequest),
        { id: 'test-matrix-1' }
      );
      const result = await handler(event, mockContext);

      expect(result.statusCode).toBe(400);
      const body = JSON.parse(result.body);
      expect(body.success).toBe(false);
      expect(body.error.message).toContain('name must be between 1 and 100 characters');
    });

    it('should validate color format', async () => {
      const matrixWithRoadmap = { ...mockSolutionMatrix, roadmap: mockRoadmap };
      mockRepository.get.mockResolvedValue(matrixWithRoadmap);

      const workstreamRequest = {
        name: 'Test Workstream',
        color: 'invalid-color'
      };

      const event = createAPIGatewayEvent(
        'POST',
        '/solution-matrix/test-matrix-1/roadmap/workstreams',
        JSON.stringify(workstreamRequest),
        { id: 'test-matrix-1' }
      );
      const result = await handler(event, mockContext);

      expect(result.statusCode).toBe(400);
      const body = JSON.parse(result.body);
      expect(body.success).toBe(false);
      expect(body.error.message).toContain('Invalid color format. Expected format: #RRGGBB');
    });

    it('should assign default color when not provided', async () => {
      const matrixWithRoadmap = { ...mockSolutionMatrix, roadmap: mockRoadmap };
      mockRepository.get.mockResolvedValue(matrixWithRoadmap);
      mockRepository.put.mockResolvedValue(undefined);

      const workstreamRequest = {
        name: 'Test Workstream'
        // No color provided
      };

      const event = createAPIGatewayEvent(
        'POST',
        '/solution-matrix/test-matrix-1/roadmap/workstreams',
        JSON.stringify(workstreamRequest),
        { id: 'test-matrix-1' }
      );
      const result = await handler(event, mockContext);

      expect(result.statusCode).toBe(201);
      const body = JSON.parse(result.body);
      expect(body.success).toBe(true);
      expect(body.data.color).toMatch(/^#[0-9A-F]{6}$/i); // Should be a valid hex color
    });
  });

  describe('POST /solution-matrix/{id}/roadmap/workstreams/{workstreamId}/activities', () => {
    it('should create activity successfully', async () => {
      const roadmapWithWorkstream = {
        ...mockRoadmap,
        workstreams: [mockWorkstream]
      };
      const matrixWithRoadmap = { ...mockSolutionMatrix, roadmap: roadmapWithWorkstream };
      mockRepository.get.mockResolvedValue(matrixWithRoadmap);
      mockRepository.put.mockResolvedValue(undefined);

      const activityRequest = {
        name: 'New Activity',
        startDate: '2024-01-01',
        endDate: '2024-01-31'
      };

      const event = createAPIGatewayEvent(
        'POST',
        '/solution-matrix/test-matrix-1/roadmap/workstreams/workstream-1/activities',
        JSON.stringify(activityRequest),
        { id: 'test-matrix-1', workstreamId: 'workstream-1' }
      );
      const result = await handler(event, mockContext);

      expect(result.statusCode).toBe(201);
      const body = JSON.parse(result.body);
      expect(body.success).toBe(true);
      expect(body.data.name).toBe('New Activity');
      expect(body.data.startDate).toBe('2024-01-01');
      expect(body.data.endDate).toBe('2024-01-31');
      expect(mockRepository.put).toHaveBeenCalled();
    });

    it('should return 404 when workstream not found', async () => {
      const matrixWithRoadmap = { ...mockSolutionMatrix, roadmap: mockRoadmap };
      mockRepository.get.mockResolvedValue(matrixWithRoadmap);

      const activityRequest = {
        name: 'New Activity',
        startDate: '2024-01-01',
        endDate: '2024-01-31'
      };

      const event = createAPIGatewayEvent(
        'POST',
        '/solution-matrix/test-matrix-1/roadmap/workstreams/non-existent/activities',
        JSON.stringify(activityRequest),
        { id: 'test-matrix-1', workstreamId: 'non-existent' }
      );
      const result = await handler(event, mockContext);

      expect(result.statusCode).toBe(404);
      const body = JSON.parse(result.body);
      expect(body.success).toBe(false);
      expect(body.error.message).toContain('Workstream not found');
    });

    it('should validate activity required fields', async () => {
      const roadmapWithWorkstream = {
        ...mockRoadmap,
        workstreams: [mockWorkstream]
      };
      const matrixWithRoadmap = { ...mockSolutionMatrix, roadmap: roadmapWithWorkstream };
      mockRepository.get.mockResolvedValue(matrixWithRoadmap);

      const activityRequest = {
        name: 'New Activity'
        // Missing dates
      };

      const event = createAPIGatewayEvent(
        'POST',
        '/solution-matrix/test-matrix-1/roadmap/workstreams/workstream-1/activities',
        JSON.stringify(activityRequest),
        { id: 'test-matrix-1', workstreamId: 'workstream-1' }
      );
      const result = await handler(event, mockContext);

      expect(result.statusCode).toBe(400);
      const body = JSON.parse(result.body);
      expect(body.success).toBe(false);
      expect(body.error.message).toContain('Missing required fields: startDate, endDate');
    });

    it('should validate date format', async () => {
      const roadmapWithWorkstream = {
        ...mockRoadmap,
        workstreams: [mockWorkstream]
      };
      const matrixWithRoadmap = { ...mockSolutionMatrix, roadmap: roadmapWithWorkstream };
      mockRepository.get.mockResolvedValue(matrixWithRoadmap);

      const activityRequest = {
        name: 'New Activity',
        startDate: 'invalid-date',
        endDate: '2024-01-31'
      };

      const event = createAPIGatewayEvent(
        'POST',
        '/solution-matrix/test-matrix-1/roadmap/workstreams/workstream-1/activities',
        JSON.stringify(activityRequest),
        { id: 'test-matrix-1', workstreamId: 'workstream-1' }
      );
      const result = await handler(event, mockContext);

      expect(result.statusCode).toBe(400);
      const body = JSON.parse(result.body);
      expect(body.success).toBe(false);
      expect(body.error.message).toContain('Invalid startDate format. Expected format: YYYY-MM-DD');
    });

    it('should validate end date is after start date', async () => {
      const roadmapWithWorkstream = {
        ...mockRoadmap,
        workstreams: [mockWorkstream]
      };
      const matrixWithRoadmap = { ...mockSolutionMatrix, roadmap: roadmapWithWorkstream };
      mockRepository.get.mockResolvedValue(matrixWithRoadmap);

      const activityRequest = {
        name: 'New Activity',
        startDate: '2024-01-31',
        endDate: '2024-01-01' // Before start
      };

      const event = createAPIGatewayEvent(
        'POST',
        '/solution-matrix/test-matrix-1/roadmap/workstreams/workstream-1/activities',
        JSON.stringify(activityRequest),
        { id: 'test-matrix-1', workstreamId: 'workstream-1' }
      );
      const result = await handler(event, mockContext);

      expect(result.statusCode).toBe(400);
      const body = JSON.parse(result.body);
      expect(body.success).toBe(false);
      expect(body.error.message).toContain('End date must be after start date');
    });
  });
});