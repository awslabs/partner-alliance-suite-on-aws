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

const mockCustomerReferencesRepository = {
  get: vi.fn(),
  put: vi.fn(),
  delete: vi.fn(),
  scan: vi.fn(),
  queryByIndex: vi.fn()
};

const mockPackagedOfferingsRepository = {
  get: vi.fn(),
  put: vi.fn(),
  delete: vi.fn(),
  scan: vi.fn(),
  queryByIndex: vi.fn()
};

vi.mock('../../../src/shared/infrastructure/dynamodb-client', () => {
  const mockCreateRepository = vi.fn((tableName) => {
    if (tableName && tableName.includes('customer-references')) {
      return mockCustomerReferencesRepository;
    }
    if (tableName && tableName.includes('packaged-offerings')) {
      return mockPackagedOfferingsRepository;
    }
    return mockRepository;
  });
  
  return {
    createRepository: mockCreateRepository,
    dynamoDbClient: {
      send: vi.fn()
    }
  };
});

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
      const statusCode = error.message.includes('not found') ? 404 : 
                        error.message.includes('Invalid') || error.message.includes('Maximum') || 
                        error.message.includes('must be') || error.message.includes('Missing required') ||
                        error.message.includes('cannot exceed') || error.message.includes('Expected format') ? 400 : 500;
      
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
  cells: [
    [
      {
        verticalIndex: 0,
        horizontalIndex: 0,
        content: {
          linkedReferences: [],
          linkedOfferings: [],
          lastUpdated: '2024-01-01T00:00:00Z',
          updatedBy: 'test-user-id'
        }
      },
      {
        verticalIndex: 0,
        horizontalIndex: 1,
        content: {
          linkedReferences: [],
          linkedOfferings: [],
          lastUpdated: '2024-01-01T00:00:00Z',
          updatedBy: 'test-user-id'
        }
      }
    ],
    [
      {
        verticalIndex: 1,
        horizontalIndex: 0,
        content: {
          linkedReferences: [],
          linkedOfferings: [],
          lastUpdated: '2024-01-01T00:00:00Z',
          updatedBy: 'test-user-id'
        }
      },
      {
        verticalIndex: 1,
        horizontalIndex: 1,
        content: {
          linkedReferences: [],
          linkedOfferings: [],
          lastUpdated: '2024-01-01T00:00:00Z',
          updatedBy: 'test-user-id'
        }
      }
    ]
  ],
  createdAt: '2024-01-01T00:00:00Z',
  updatedAt: '2024-01-01T00:00:00Z',
  createdBy: 'test-user-id',
  updatedBy: 'test-user-id'
};

describe('Solution Matrix Handler - Extended Tests', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    process.env.SOLUTION_MATRIX_TABLE_NAME = 'test-solution-matrix-table';
    process.env.CUSTOMER_REFERENCES_TABLE_NAME = 'test-customer-references-table';
    process.env.PACKAGED_OFFERINGS_TABLE_NAME = 'test-packaged-offerings-table';
    process.env.NODE_ENV = 'test';
  });

  describe('GET /solution-matrix/{id}', () => {
    it('should get a solution matrix by ID successfully', async () => {
      mockRepository.get.mockResolvedValue(mockSolutionMatrix);

      const event = createAPIGatewayEvent('GET', '/solution-matrix/test-matrix-1', undefined, { id: 'test-matrix-1' });
      const result = await handler(event, mockContext);

      expect(result.statusCode).toBe(200);
      const body = JSON.parse(result.body);
      expect(body.success).toBe(true);
      expect(body.data.id).toBe('test-matrix-1');
      expect(body.data.name).toBe('Test Matrix');
      expect(mockRepository.get).toHaveBeenCalledWith('test-matrix-1');
    });

    it('should return 404 when solution matrix not found', async () => {
      mockRepository.get.mockResolvedValue(null);

      const event = createAPIGatewayEvent('GET', '/solution-matrix/non-existent', undefined, { id: 'non-existent' });
      const result = await handler(event, mockContext);

      expect(result.statusCode).toBe(404);
      const body = JSON.parse(result.body);
      expect(body.success).toBe(false);
      expect(body.error.message).toContain('Solution matrix with id non-existent not found');
    });
  });

  describe('PUT /solution-matrix/{id}', () => {
    it('should update a solution matrix successfully', async () => {
      mockRepository.get.mockResolvedValue(mockSolutionMatrix);
      mockRepository.put.mockResolvedValue(undefined);

      const updateData = {
        name: 'Updated Matrix',
        description: 'Updated description',
        status: 'published'
      };

      const event = createAPIGatewayEvent('PUT', '/solution-matrix/test-matrix-1', JSON.stringify(updateData), { id: 'test-matrix-1' });
      const result = await handler(event, mockContext);

      expect(result.statusCode).toBe(200);
      const body = JSON.parse(result.body);
      expect(body.success).toBe(true);
      expect(body.data.name).toBe('Updated Matrix');
      expect(body.data.description).toBe('Updated description');
      expect(body.data.status).toBe('published');
      expect(mockRepository.put).toHaveBeenCalled();
    });

    it('should return 404 when trying to update non-existent matrix', async () => {
      mockRepository.get.mockResolvedValue(null);

      const updateData = { name: 'Updated Matrix' };
      const event = createAPIGatewayEvent('PUT', '/solution-matrix/non-existent', JSON.stringify(updateData), { id: 'non-existent' });
      const result = await handler(event, mockContext);

      expect(result.statusCode).toBe(404);
      const body = JSON.parse(result.body);
      expect(body.success).toBe(false);
      expect(body.error.message).toContain('Solution matrix with id non-existent not found');
    });
  });

  describe('DELETE /solution-matrix/{id}', () => {
    it('should delete a solution matrix successfully', async () => {
      mockRepository.get.mockResolvedValue(mockSolutionMatrix);
      mockRepository.delete.mockResolvedValue(undefined);

      const event = createAPIGatewayEvent('DELETE', '/solution-matrix/test-matrix-1', undefined, { id: 'test-matrix-1' });
      const result = await handler(event, mockContext);

      expect(result.statusCode).toBe(204);
      expect(result.body).toBe('');
      expect(mockRepository.delete).toHaveBeenCalledWith('test-matrix-1');
    });

    it('should return 404 when trying to delete non-existent matrix', async () => {
      mockRepository.get.mockResolvedValue(null);

      const event = createAPIGatewayEvent('DELETE', '/solution-matrix/non-existent', undefined, { id: 'non-existent' });
      const result = await handler(event, mockContext);

      expect(result.statusCode).toBe(404);
      const body = JSON.parse(result.body);
      expect(body.success).toBe(false);
      expect(body.error.message).toContain('Solution matrix with id non-existent not found');
    });
  });

  describe('PUT /solution-matrix/{id}/cell/{vertical}/{horizontal}', () => {
    it('should update a matrix cell successfully', async () => {
      mockRepository.get.mockResolvedValue(mockSolutionMatrix);
      mockRepository.put.mockResolvedValue(undefined);

      const cellUpdate = {
        customText: 'Updated cell content',
        customNote: 'Updated note',
        linkedReferences: [{ id: 'ref-1', type: 'customer-reference' }],
        linkedOfferings: [{ id: 'offer-1', type: 'packaged-offering' }]
      };

      const event = createAPIGatewayEvent(
        'PUT',
        '/solution-matrix/test-matrix-1/cell/0/1',
        JSON.stringify(cellUpdate),
        { id: 'test-matrix-1', vertical: '0', horizontal: '1' }
      );
      const result = await handler(event, mockContext);

      expect(result.statusCode).toBe(200);
      const body = JSON.parse(result.body);
      expect(body.success).toBe(true);
      expect(body.data.content.customText).toBe('Updated cell content');
      expect(body.data.content.customNote).toBe('Updated note');
      expect(mockRepository.put).toHaveBeenCalled();
    });

    it('should validate vertical index bounds', async () => {
      mockRepository.get.mockResolvedValue(mockSolutionMatrix);

      const cellUpdate = { customText: 'Test' };
      const event = createAPIGatewayEvent(
        'PUT',
        '/solution-matrix/test-matrix-1/cell/5/0',
        JSON.stringify(cellUpdate),
        { id: 'test-matrix-1', vertical: '5', horizontal: '0' }
      );
      const result = await handler(event, mockContext);

      expect(result.statusCode).toBe(400);
      const body = JSON.parse(result.body);
      expect(body.success).toBe(false);
      expect(body.error.message).toContain('Invalid vertical index: 5');
    });

    it('should validate custom text length', async () => {
      mockRepository.get.mockResolvedValue(mockSolutionMatrix);

      const cellUpdate = { customText: 'A'.repeat(2001) }; // Too long
      const event = createAPIGatewayEvent(
        'PUT',
        '/solution-matrix/test-matrix-1/cell/0/0',
        JSON.stringify(cellUpdate),
        { id: 'test-matrix-1', vertical: '0', horizontal: '0' }
      );
      const result = await handler(event, mockContext);

      expect(result.statusCode).toBe(400);
      const body = JSON.parse(result.body);
      expect(body.success).toBe(false);
      expect(body.error.message).toContain('Custom text cannot exceed 2000 characters');
    });
  });

  describe('GET /solution-matrix/{id}/linked-data', () => {
    it('should return 404 when matrix not found for linked data', async () => {
      mockRepository.get.mockResolvedValue(null);

      const event = createAPIGatewayEvent('GET', '/solution-matrix/non-existent/linked-data', undefined, { id: 'non-existent' });
      const result = await handler(event, mockContext);

      expect(result.statusCode).toBe(404);
      const body = JSON.parse(result.body);
      expect(body.success).toBe(false);
      expect(body.error.message).toContain('Solution matrix with id non-existent not found');
    });

    it('should return 404 when matrix not found for linked data', async () => {
      mockRepository.get.mockResolvedValue(null);

      const event = createAPIGatewayEvent('GET', '/solution-matrix/non-existent/linked-data', undefined, { id: 'non-existent' });
      const result = await handler(event, mockContext);

      expect(result.statusCode).toBe(404);
      const body = JSON.parse(result.body);
      expect(body.success).toBe(false);
      expect(body.error.message).toContain('Solution matrix with id non-existent not found');
    });
  });

  describe('POST /solution-matrix/{id}/validate-links', () => {
    it('should validate empty links successfully', async () => {
      const validateRequest = {
        links: []
      };

      const event = createAPIGatewayEvent(
        'POST',
        '/solution-matrix/test-matrix-1/validate-links',
        JSON.stringify(validateRequest),
        { id: 'test-matrix-1' }
      );
      const result = await handler(event, mockContext);

      expect(result.statusCode).toBe(200);
      const body = JSON.parse(result.body);
      expect(body.success).toBe(true);
      expect(body.data.validLinks).toHaveLength(0);
      expect(body.data.invalidLinks).toHaveLength(0);
    });

    it('should handle invalid link types', async () => {
      const validateRequest = {
        links: [
          { id: 'test-id', type: 'invalid-type' }
        ]
      };

      const event = createAPIGatewayEvent(
        'POST',
        '/solution-matrix/test-matrix-1/validate-links',
        JSON.stringify(validateRequest),
        { id: 'test-matrix-1' }
      );
      const result = await handler(event, mockContext);

      expect(result.statusCode).toBe(200);
      const body = JSON.parse(result.body);
      expect(body.success).toBe(true);
      expect(body.data.validLinks).toHaveLength(0);
      expect(body.data.invalidLinks).toHaveLength(1);
      expect(body.data.invalidLinks[0]).toContain('Invalid link type: invalid-type');
    });
  });

  describe('Validation tests', () => {
    it('should validate maximum verticals limit', async () => {
      const createRequest = {
        name: 'Test Matrix',
        verticals: Array(21).fill('Vertical'), // Too many
        horizontals: ['H1']
      };

      const event = createAPIGatewayEvent('POST', '/solution-matrix', JSON.stringify(createRequest));
      const result = await handler(event, mockContext);

      expect(result.statusCode).toBe(400);
      const body = JSON.parse(result.body);
      expect(body.success).toBe(false);
      expect(body.error.message).toContain('Maximum 20 verticals allowed');
    });

    it('should validate description length', async () => {
      const createRequest = {
        name: 'Test Matrix',
        description: 'A'.repeat(501), // Too long
        verticals: ['V1'],
        horizontals: ['H1']
      };

      const event = createAPIGatewayEvent('POST', '/solution-matrix', JSON.stringify(createRequest));
      const result = await handler(event, mockContext);

      expect(result.statusCode).toBe(400);
      const body = JSON.parse(result.body);
      expect(body.success).toBe(false);
      expect(body.error.message).toContain('description must be between 0 and 500 characters');
    });

    it('should validate invalid status values', async () => {
      const createRequest = {
        name: 'Test Matrix',
        verticals: ['V1'],
        horizontals: ['H1'],
        status: 'invalid-status'
      };

      const event = createAPIGatewayEvent('POST', '/solution-matrix', JSON.stringify(createRequest));
      const result = await handler(event, mockContext);

      expect(result.statusCode).toBe(400);
      const body = JSON.parse(result.body);
      expect(body.success).toBe(false);
      expect(body.error.message).toContain('Invalid status. Must be one of: draft, published, archived');
    });
  });
});