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
  pathParameters?: { [key: string]: string },
  queryStringParameters?: { [key: string]: string }
): APIGatewayProxyEvent {
  return {
    httpMethod,
    path,
    body: body || null,
    pathParameters: pathParameters || null,
    queryStringParameters: queryStringParameters || null,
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

describe('Solution Matrix Handler - Business Plan Integration', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    process.env.SOLUTION_MATRIX_TABLE_NAME = 'test-solution-matrix-table';
    process.env.CUSTOMER_REFERENCES_TABLE_NAME = 'test-customer-references-table';
    process.env.PACKAGED_OFFERINGS_TABLE_NAME = 'test-packaged-offerings-table';
    process.env.NODE_ENV = 'test';
  });

  describe('GET /solution-matrix with businessPlanId parameter', () => {
    it('should filter matrices by businessPlanId using BusinessPlanIndex', async () => {
      const businessPlanId = 'bp-123';
      const mockMatrices = [
        {
          id: 'matrix-1',
          version: 1,
          name: 'Business Plan Matrix',
          status: 'draft',
          businessPlanId: businessPlanId,
          verticals: ['Finance', 'Healthcare'],
          horizontals: ['Data Analytics', 'Cloud Migration'],
          cells: [],
          createdAt: '2024-01-01T00:00:00Z',
          updatedAt: '2024-01-01T00:00:00Z',
          createdBy: 'user1',
          updatedBy: 'user1'
        }
      ];

      mockRepository.queryByIndex.mockResolvedValue(mockMatrices);

      const event = createAPIGatewayEvent(
        'GET',
        '/solution-matrix',
        undefined,
        undefined,
        { businessPlanId }
      );

      const result = await handler(event, mockContext);

      expect(result.statusCode).toBe(200);
      expect(mockRepository.queryByIndex).toHaveBeenCalledWith(
        'BusinessPlanIndex',
        'businessPlanId = :businessPlanId',
        { ':businessPlanId': businessPlanId }
      );

      const body = JSON.parse(result.body);
      expect(body.data).toHaveLength(1);
      expect(body.data[0].businessPlanId).toBe(businessPlanId);
    });

    it('should return empty array when no matrices found for businessPlanId', async () => {
      const businessPlanId = 'bp-nonexistent';
      mockRepository.queryByIndex.mockResolvedValue([]);

      const event = createAPIGatewayEvent(
        'GET',
        '/solution-matrix',
        undefined,
        undefined,
        { businessPlanId }
      );

      const result = await handler(event, mockContext);

      expect(result.statusCode).toBe(200);
      expect(mockRepository.queryByIndex).toHaveBeenCalledWith(
        'BusinessPlanIndex',
        'businessPlanId = :businessPlanId',
        { ':businessPlanId': businessPlanId }
      );

      const body = JSON.parse(result.body);
      expect(body.data).toHaveLength(0);
    });

    it('should use scan when businessPlanId is not provided', async () => {
      const mockMatrices = [
        {
          id: 'matrix-1',
          version: 1,
          name: 'Matrix 1',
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
      expect(mockRepository.scan).toHaveBeenCalled();
      expect(mockRepository.queryByIndex).not.toHaveBeenCalled();
    });
  });

  describe('POST /solution-matrix with businessPlanId', () => {
    it('should create matrix with businessPlanId', async () => {
      const businessPlanId = 'bp-123';
      const matrixData = {
        name: 'Test Matrix',
        description: 'Test Description',
        verticals: ['Finance', 'Healthcare'],
        horizontals: ['Data Analytics', 'Cloud Migration'],
        status: 'draft',
        businessPlanId: businessPlanId
      };

      mockRepository.put.mockResolvedValue(undefined);

      const event = createAPIGatewayEvent(
        'POST',
        '/solution-matrix',
        JSON.stringify(matrixData)
      );

      const result = await handler(event, mockContext);

      expect(result.statusCode).toBe(201);
      expect(mockRepository.put).toHaveBeenCalled();

      const putCall = mockRepository.put.mock.calls[0][0];
      expect(putCall.businessPlanId).toBe(businessPlanId);
      expect(putCall.name).toBe(matrixData.name);
      expect(putCall.verticals).toEqual(matrixData.verticals);
      expect(putCall.horizontals).toEqual(matrixData.horizontals);
    });

    it('should create matrix without businessPlanId', async () => {
      const matrixData = {
        name: 'Test Matrix',
        description: 'Test Description',
        verticals: ['Finance', 'Healthcare'],
        horizontals: ['Data Analytics', 'Cloud Migration'],
        status: 'draft'
      };

      mockRepository.put.mockResolvedValue(undefined);

      const event = createAPIGatewayEvent(
        'POST',
        '/solution-matrix',
        JSON.stringify(matrixData)
      );

      const result = await handler(event, mockContext);

      expect(result.statusCode).toBe(201);
      expect(mockRepository.put).toHaveBeenCalled();

      const putCall = mockRepository.put.mock.calls[0][0];
      expect(putCall.businessPlanId).toBeUndefined();
      expect(putCall.name).toBe(matrixData.name);
    });

    it('should validate businessPlanId field', async () => {
      const invalidData = {
        name: 'Test Matrix',
        verticals: ['Finance'],
        horizontals: ['Data Analytics'],
        businessPlanId: '' // Empty string should be invalid
      };

      const event = createAPIGatewayEvent(
        'POST',
        '/solution-matrix',
        JSON.stringify(invalidData)
      );

      const result = await handler(event, mockContext);

      expect(result.statusCode).toBe(400);
      const body = JSON.parse(result.body);
      expect(body.error.message).toContain('businessPlanId cannot be empty string');
    });

    it('should validate businessPlanId type', async () => {
      const invalidData = {
        name: 'Test Matrix',
        verticals: ['Finance'],
        horizontals: ['Data Analytics'],
        businessPlanId: 123 // Should be string
      };

      const event = createAPIGatewayEvent(
        'POST',
        '/solution-matrix',
        JSON.stringify(invalidData)
      );

      const result = await handler(event, mockContext);

      expect(result.statusCode).toBe(400);
      const body = JSON.parse(result.body);
      expect(body.error.message).toContain('businessPlanId must be a string or null');
    });
  });

  describe('PATCH /solution-matrix/{id}', () => {
    it('should update businessPlanId association', async () => {
      const matrixId = 'matrix-123';
      const businessPlanId = 'bp-456';
      const existingMatrix = {
        id: matrixId,
        version: 1,
        name: 'Existing Matrix',
        status: 'draft',
        verticals: ['Finance'],
        horizontals: ['Data Analytics'],
        cells: [],
        createdAt: '2024-01-01T00:00:00Z',
        updatedAt: '2024-01-01T00:00:00Z',
        createdBy: 'user1',
        updatedBy: 'user1'
      };

      mockRepository.get.mockResolvedValue(existingMatrix);
      mockRepository.put.mockResolvedValue(undefined);

      const event = createAPIGatewayEvent(
        'PATCH',
        '/solution-matrix/{id}',
        JSON.stringify({ businessPlanId }),
        { id: matrixId }
      );

      const result = await handler(event, mockContext);

      expect(result.statusCode).toBe(200);
      expect(mockRepository.get).toHaveBeenCalledWith(matrixId);
      expect(mockRepository.put).toHaveBeenCalled();

      const putCall = mockRepository.put.mock.calls[0][0];
      expect(putCall.businessPlanId).toBe(businessPlanId);
      expect(putCall.id).toBe(matrixId);
      expect(putCall.name).toBe(existingMatrix.name); // Other fields preserved
    });

    it('should remove businessPlanId association when set to null', async () => {
      const matrixId = 'matrix-123';
      const existingMatrix = {
        id: matrixId,
        version: 1,
        name: 'Existing Matrix',
        status: 'draft',
        businessPlanId: 'bp-old',
        verticals: ['Finance'],
        horizontals: ['Data Analytics'],
        cells: [],
        createdAt: '2024-01-01T00:00:00Z',
        updatedAt: '2024-01-01T00:00:00Z',
        createdBy: 'user1',
        updatedBy: 'user1'
      };

      mockRepository.get.mockResolvedValue(existingMatrix);
      mockRepository.put.mockResolvedValue(undefined);

      const event = createAPIGatewayEvent(
        'PATCH',
        '/solution-matrix/{id}',
        JSON.stringify({ businessPlanId: null }),
        { id: matrixId }
      );

      const result = await handler(event, mockContext);

      expect(result.statusCode).toBe(200);
      const putCall = mockRepository.put.mock.calls[0][0];
      expect(putCall.businessPlanId).toBeNull();
    });

    it('should return 404 when matrix not found', async () => {
      const matrixId = 'nonexistent-matrix';
      mockRepository.get.mockResolvedValue(null);

      const event = createAPIGatewayEvent(
        'PATCH',
        '/solution-matrix/{id}',
        JSON.stringify({ businessPlanId: 'bp-123' }),
        { id: matrixId }
      );

      const result = await handler(event, mockContext);

      expect(result.statusCode).toBe(400);
      const body = JSON.parse(result.body);
      expect(body.error.message).toContain('not found');
    });

    it('should validate businessPlanId in PATCH request', async () => {
      const matrixId = 'matrix-123';
      const existingMatrix = {
        id: matrixId,
        version: 1,
        name: 'Existing Matrix',
        status: 'draft',
        verticals: ['Finance'],
        horizontals: ['Data Analytics'],
        cells: [],
        createdAt: '2024-01-01T00:00:00Z',
        updatedAt: '2024-01-01T00:00:00Z',
        createdBy: 'user1',
        updatedBy: 'user1'
      };

      mockRepository.get.mockResolvedValue(existingMatrix);

      const event = createAPIGatewayEvent(
        'PATCH',
        '/solution-matrix/{id}',
        JSON.stringify({ businessPlanId: '' }), // Empty string should be invalid
        { id: matrixId }
      );

      const result = await handler(event, mockContext);

      expect(result.statusCode).toBe(400);
      const body = JSON.parse(result.body);
      expect(body.error.message).toContain('businessPlanId cannot be empty string');
    });
  });

  describe('Validation Rules', () => {
    it('should validate businessPlanId length', async () => {
      const longBusinessPlanId = 'a'.repeat(101); // Exceeds 100 character limit
      const matrixData = {
        name: 'Test Matrix',
        verticals: ['Finance'],
        horizontals: ['Data Analytics'],
        businessPlanId: longBusinessPlanId
      };

      const event = createAPIGatewayEvent(
        'POST',
        '/solution-matrix',
        JSON.stringify(matrixData)
      );

      const result = await handler(event, mockContext);

      expect(result.statusCode).toBe(400);
      const body = JSON.parse(result.body);
      expect(body.error.message).toContain('businessPlanId cannot exceed 100 characters');
    });

    it('should accept null businessPlanId', async () => {
      const matrixData = {
        name: 'Test Matrix',
        verticals: ['Finance'],
        horizontals: ['Data Analytics'],
        businessPlanId: null
      };

      mockRepository.put.mockResolvedValue(undefined);

      const event = createAPIGatewayEvent(
        'POST',
        '/solution-matrix',
        JSON.stringify(matrixData)
      );

      const result = await handler(event, mockContext);

      expect(result.statusCode).toBe(201);
      const putCall = mockRepository.put.mock.calls[0][0];
      expect(putCall.businessPlanId).toBeNull();
    });
  });
});