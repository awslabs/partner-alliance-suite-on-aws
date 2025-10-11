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

describe('Solution Matrix Handler - Simple Tests', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    process.env.SOLUTION_MATRIX_TABLE_NAME = 'test-solution-matrix-table';
    process.env.CUSTOMER_REFERENCES_TABLE_NAME = 'test-customer-references-table';
    process.env.PACKAGED_OFFERINGS_TABLE_NAME = 'test-packaged-offerings-table';
    process.env.NODE_ENV = 'test';
  });

  describe('Direct Lambda Test', () => {
    it('should handle direct lambda test events', async () => {
      const testEvent = { test: true } as any;
      
      const result = await handler(testEvent, mockContext);
      
      expect(result.statusCode).toBe(200);
      const body = JSON.parse(result.body);
      expect(body.data.message).toBe('Solution Matrix Lambda function is working correctly');
      expect(body.data.functionName).toBe('solution-matrix');
    });
  });

  describe('CORS Preflight', () => {
    it('should handle OPTIONS requests', async () => {
      const event = createAPIGatewayEvent('OPTIONS', '/solution-matrix');
      
      const result = await handler(event, mockContext);
      
      expect(result.statusCode).toBe(200);
      expect(result.headers).toHaveProperty('Access-Control-Allow-Origin');
      expect(result.headers).toHaveProperty('Access-Control-Allow-Methods');
      expect(result.headers).toHaveProperty('Access-Control-Allow-Headers');
    });
  });

  describe('GET /solution-matrix', () => {
    it('should list solution matrices', async () => {
      const mockMatrices = [
        {
          id: '1',
          version: 1,
          name: 'Test Matrix',
          status: 'draft',
          verticals: ['V1'],
          horizontals: ['H1'],
          cells: [],
          createdAt: '2024-01-01T00:00:00Z',
          updatedAt: '2024-01-01T00:00:00Z',
          createdBy: 'user1',
          updatedBy: 'user1'
        }
      ];

      mockRepository.scan.mockResolvedValue({ items: mockMatrices });

      const event = createAPIGatewayEvent('GET', '/solution-matrix');
      const result = await handler(event, mockContext);

      expect(result.statusCode).toBe(200);
      const body = JSON.parse(result.body);
      expect(body.data).toHaveLength(1);
      expect(mockRepository.scan).toHaveBeenCalled();
    });
  });

  describe('POST /solution-matrix', () => {
    it('should create a new solution matrix', async () => {
      const createRequest = {
        name: 'New Matrix',
        verticals: ['V1'],
        horizontals: ['H1']
      };

      const event = createAPIGatewayEvent('POST', '/solution-matrix', JSON.stringify(createRequest));
      const result = await handler(event, mockContext);

      expect(result.statusCode).toBe(201);
      const body = JSON.parse(result.body);
      expect(body.data.name).toBe('New Matrix');
      expect(mockRepository.put).toHaveBeenCalled();
    });

    it('should validate required fields', async () => {
      const invalidRequest = {
        name: 'Test Matrix'
        // Missing required fields
      };

      const event = createAPIGatewayEvent('POST', '/solution-matrix', JSON.stringify(invalidRequest));
      const result = await handler(event, mockContext);

      expect(result.statusCode).toBe(400);
      const body = JSON.parse(result.body);
      expect(body.error.message).toContain('Missing required fields');
    });
  });

  describe('Method Not Allowed', () => {
    it('should return 405 for unsupported methods', async () => {
      const event = createAPIGatewayEvent('PATCH', '/solution-matrix');
      const result = await handler(event, mockContext);

      expect(result.statusCode).toBe(405);
      const body = JSON.parse(result.body);
      expect(body.error.message).toContain('Method');
    });
  });
});