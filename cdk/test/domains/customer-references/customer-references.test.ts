import { APIGatewayProxyEvent, Context } from 'aws-lambda';
import { beforeEach, describe, expect, it, vi } from 'vitest';

// Utiliser vi.hoisted pour définir les mocks avant tout
const { mockRepository } = vi.hoisted(() => {
  return {
    mockRepository: {
      get: vi.fn(),
      put: vi.fn(),
      scan: vi.fn(),
      delete: vi.fn(),
    }
  };
});

// Mock des modules AWS
vi.mock('@aws-sdk/client-dynamodb');
vi.mock('@aws-sdk/lib-dynamodb');

// Mock du repository
vi.mock('../../../src/shared/infrastructure/dynamodb-client', () => ({
  createRepository: vi.fn(() => mockRepository),
  dynamoDbClient: {}
}));

// Import du handler après les mocks
import { handler } from '../../../src/domains/customer-references/handler';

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

const mockReference = {
  id: '1',
  clientName: 'Test Client',
  projectName: 'Test Project',
  description: 'Test Description for the project',
  industry: 'Technology',
  region: 'US',
  services: ['EC2', 'S3'],
  outcomes: ['Cost reduction'],
  status: 'active',
  isPublic: true,
  tags: ['test'],
  createdAt: '2024-01-01T00:00:00.000Z',
  updatedAt: '2024-01-01T00:00:00.000Z',
  createdBy: 'test-user-id',
  updatedBy: 'test-user-id'
};

describe('Customer References Handler', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    process.env.CUSTOMER_REFERENCES_TABLE_NAME = 'test-customer-references-table';
    process.env.NODE_ENV = 'test';
  });

  describe('GET /customer-references', () => {
    it('should list customer references successfully', async () => {
      mockRepository.scan.mockResolvedValue({
        items: [mockReference],
        lastEvaluatedKey: undefined,
      });

      const event = createAPIGatewayEvent('GET', '/customer-references');
      const result = await handler(event, mockContext);

      expect(result.statusCode).toBe(200);
      const body = JSON.parse(result.body);
      expect(body.success).toBe(true);
      expect(body.data).toHaveLength(1);
      expect(body.data[0].clientName).toBe('Test Client');
      expect(body.pagination).toBeDefined();
    });

    it('should handle pagination parameters', async () => {
      mockRepository.scan.mockResolvedValue({
        items: [],
        lastEvaluatedKey: undefined,
      });

      const event = createAPIGatewayEvent(
        'GET',
        '/customer-references',
        undefined,
        undefined,
        { page: '2', limit: '10' }
      );
      const result = await handler(event, mockContext);

      expect(result.statusCode).toBe(200);
      const body = JSON.parse(result.body);
      expect(body.pagination.page).toBe(2);
      expect(body.pagination.limit).toBe(10);
    });

    it('should filter by status', async () => {
      const mockReferences = [
        { ...mockReference, status: 'active' },
        { ...mockReference, id: '2', status: 'inactive' }
      ];

      mockRepository.scan.mockResolvedValue({ items: mockReferences });

      const event = createAPIGatewayEvent(
        'GET',
        '/customer-references',
        undefined,
        undefined,
        { status: 'active' }
      );
      const result = await handler(event, mockContext);

      expect(result.statusCode).toBe(200);
      const body = JSON.parse(result.body);
      expect(body.data).toHaveLength(1);
      expect(body.data[0].status).toBe('active');
    });

    it('should filter by industry', async () => {
      const mockReferences = [
        { ...mockReference, industry: 'Technology' },
        { ...mockReference, id: '2', industry: 'Healthcare' }
      ];

      mockRepository.scan.mockResolvedValue({ items: mockReferences });

      const event = createAPIGatewayEvent(
        'GET',
        '/customer-references',
        undefined,
        undefined,
        { industry: 'Healthcare' }
      );
      const result = await handler(event, mockContext);

      expect(result.statusCode).toBe(200);
      const body = JSON.parse(result.body);
      expect(body.data).toHaveLength(1);
      expect(body.data[0].industry).toBe('Healthcare');
    });

    it('should search by text', async () => {
      const mockReferences = [
        { ...mockReference, clientName: 'Amazon Web Services', projectName: 'Cloud Migration' },
        { ...mockReference, id: '2', clientName: 'Microsoft', projectName: 'Azure Setup' }
      ];

      mockRepository.scan.mockResolvedValue({ items: mockReferences });

      const event = createAPIGatewayEvent(
        'GET',
        '/customer-references',
        undefined,
        undefined,
        { search: 'amazon' }
      );
      const result = await handler(event, mockContext);

      expect(result.statusCode).toBe(200);
      const body = JSON.parse(result.body);
      expect(body.data).toHaveLength(1);
      expect(body.data[0].clientName).toBe('Amazon Web Services');
    });

    it('should sort by creation date (newest first)', async () => {
      const mockReferences = [
        { ...mockReference, id: '1', createdAt: '2024-01-01T00:00:00.000Z' },
        { ...mockReference, id: '2', createdAt: '2024-01-02T00:00:00.000Z' },
        { ...mockReference, id: '3', createdAt: '2024-01-03T00:00:00.000Z' }
      ];

      mockRepository.scan.mockResolvedValue({ items: mockReferences });

      const event = createAPIGatewayEvent('GET', '/customer-references');
      const result = await handler(event, mockContext);

      expect(result.statusCode).toBe(200);
      const body = JSON.parse(result.body);
      expect(body.data[0].id).toBe('3'); // Newest first
      expect(body.data[1].id).toBe('2');
      expect(body.data[2].id).toBe('1');
    });
  });

  describe('GET /customer-references/stats', () => {
    it('should return customer references statistics', async () => {
      const mockReferences = [
        { ...mockReference, status: 'active', industry: 'Technology', createdAt: new Date().toISOString() },
        { ...mockReference, id: '2', status: 'inactive', industry: 'Healthcare', createdAt: new Date().toISOString() },
        { ...mockReference, id: '3', status: 'active', industry: 'Technology', createdAt: '2023-12-01T00:00:00.000Z' }
      ];

      mockRepository.scan.mockResolvedValue({ items: mockReferences });

      const event = createAPIGatewayEvent('GET', '/customer-references/stats');
      const result = await handler(event, mockContext);

      expect(result.statusCode).toBe(200);
      const body = JSON.parse(result.body);
      expect(body.success).toBe(true);
      expect(body.data.total).toBe(3);
      expect(body.data.active).toBe(2);
      expect(body.data.byIndustry.Technology).toBe(2);
      expect(body.data.byIndustry.Healthcare).toBe(1);
      expect(body.data.byStatus.active).toBe(2);
      expect(body.data.byStatus.inactive).toBe(1);
      expect(body.data.recentlyAdded).toBeGreaterThanOrEqual(2);
    });

    it('should handle empty database for stats', async () => {
      mockRepository.scan.mockResolvedValue({ items: [] });

      const event = createAPIGatewayEvent('GET', '/customer-references/stats');
      const result = await handler(event, mockContext);

      expect(result.statusCode).toBe(200);
      const body = JSON.parse(result.body);
      expect(body.data.total).toBe(0);
      expect(body.data.active).toBe(0);
      expect(body.data.recentlyAdded).toBe(0);
    });
  });

  describe('POST /customer-references/batch', () => {
    it('should return customer references by IDs', async () => {
      const mockReferences = [
        { ...mockReference, id: '1' },
        { ...mockReference, id: '2' },
        { ...mockReference, id: '3' }
      ];

      mockRepository.scan.mockResolvedValue({ items: mockReferences });

      const event = createAPIGatewayEvent(
        'POST',
        '/customer-references/batch',
        JSON.stringify({ ids: ['1', '3'] })
      );
      const result = await handler(event, mockContext);

      expect(result.statusCode).toBe(200);
      const body = JSON.parse(result.body);
      expect(body.success).toBe(true);
      expect(body.data).toHaveLength(2);
      expect(body.data[0].id).toBe('1');
      expect(body.data[1].id).toBe('3');
      expect(body.pagination.total).toBe(2);
    });

    it('should validate IDs array is required', async () => {
      const event = createAPIGatewayEvent(
        'POST',
        '/customer-references/batch',
        JSON.stringify({})
      );
      const result = await handler(event, mockContext);

      expect(result.statusCode).toBe(500);
      const body = JSON.parse(result.body);
      expect(body.success).toBe(false);
    });

    it('should validate maximum 100 IDs', async () => {
      const manyIds = Array.from({ length: 101 }, (_, i) => `id-${i}`);
      
      const event = createAPIGatewayEvent(
        'POST',
        '/customer-references/batch',
        JSON.stringify({ ids: manyIds })
      );
      const result = await handler(event, mockContext);

      expect(result.statusCode).toBe(500);
      const body = JSON.parse(result.body);
      expect(body.success).toBe(false);
    });
  });

  describe('GET /customer-references/{id}', () => {
    it('should get a specific customer reference', async () => {
      mockRepository.get.mockResolvedValue(mockReference);

      const event = createAPIGatewayEvent(
        'GET',
        '/customer-references/1',
        undefined,
        { id: '1' }
      );
      const result = await handler(event, mockContext);

      expect(result.statusCode).toBe(200);
      const body = JSON.parse(result.body);
      expect(body.success).toBe(true);
      expect(body.data).toEqual(mockReference);
    });

    it('should return 500 for non-existent reference', async () => {
      mockRepository.get.mockResolvedValue(null);

      const event = createAPIGatewayEvent(
        'GET',
        '/customer-references/999',
        undefined,
        { id: '999' }
      );
      const result = await handler(event, mockContext);

      expect(result.statusCode).toBe(500);
      const body = JSON.parse(result.body);
      expect(body.success).toBe(false);
    });
  });

  describe('POST /customer-references', () => {
    it('should create a new customer reference', async () => {
      const newReference = {
        clientName: 'New Client',
        projectName: 'New Project',
        description: 'A detailed description of the project',
        industry: 'Healthcare',
        region: 'Europe',
        services: ['Lambda', 'DynamoDB'],
        outcomes: ['Improved performance', 'Cost savings'],
        status: 'active',
        isPublic: true,
        tags: ['healthcare', 'serverless'],
      };

      mockRepository.put.mockResolvedValue(undefined);

      const event = createAPIGatewayEvent(
        'POST',
        '/customer-references',
        JSON.stringify(newReference)
      );
      const result = await handler(event, mockContext);

      expect(result.statusCode).toBe(201);
      const body = JSON.parse(result.body);
      expect(body.success).toBe(true);
      expect(body.data.clientName).toBe('New Client');
      expect(body.data.id).toBeDefined();
      expect(body.data.createdAt).toBeDefined();
      expect(mockRepository.put).toHaveBeenCalledWith(
        expect.objectContaining({
          clientName: 'New Client',
          projectName: 'New Project',
        })
      );
    });

    it('should validate required fields', async () => {
      const invalidReference = {
        clientName: 'Test Client',
      };

      const event = createAPIGatewayEvent(
        'POST',
        '/customer-references',
        JSON.stringify(invalidReference)
      );
      const result = await handler(event, mockContext);

      expect(result.statusCode).toBe(400);
      const body = JSON.parse(result.body);
      expect(body.success).toBe(false);
      expect(body.error.code).toBe('VALIDATION_ERROR');
    });

    it('should validate field types', async () => {
      const invalidReference = {
        clientName: 'Test Client',
        projectName: 'Test Project',
        description: 'Test Description',
        industry: 'Technology',
        region: 'US',
        services: ['EC2', 'S3'],
        outcomes: ['Cost reduction'],
        status: 'active',
        isPublic: 'not-a-boolean',
        tags: ['test'],
      };

      const event = createAPIGatewayEvent(
        'POST',
        '/customer-references',
        JSON.stringify(invalidReference)
      );
      const result = await handler(event, mockContext);

      expect(result.statusCode).toBe(400);
      const body = JSON.parse(result.body);
      expect(body.success).toBe(false);
    });

    it('should validate string lengths', async () => {
      const invalidReference = {
        clientName: 'A',
        projectName: 'Test Project',
        description: 'Short',
        industry: 'Technology',
        region: 'US',
        services: ['EC2', 'S3'],
        outcomes: ['Cost reduction'],
        status: 'active',
        isPublic: true,
        tags: ['test']
      };

      const event = createAPIGatewayEvent(
        'POST',
        '/customer-references',
        JSON.stringify(invalidReference)
      );
      const result = await handler(event, mockContext);

      expect(result.statusCode).toBe(400);
      const body = JSON.parse(result.body);
      expect(body.success).toBe(false);
    });

    it('should validate URL formats', async () => {
      const invalidReference = {
        clientName: 'Test Client',
        projectName: 'Test Project',
        description: 'Test Description for validation',
        industry: 'Technology',
        region: 'US',
        services: ['EC2', 'S3'],
        outcomes: ['Cost reduction'],
        status: 'active',
        isPublic: true,
        tags: ['test'],
        logoUrl: 'invalid-url',
      };

      const event = createAPIGatewayEvent(
        'POST',
        '/customer-references',
        JSON.stringify(invalidReference)
      );
      const result = await handler(event, mockContext);

      expect(result.statusCode).toBe(500);
      const body = JSON.parse(result.body);
      expect(body.success).toBe(false);
    });
  });

  describe('PUT /customer-references/{id}', () => {
    it('should update an existing customer reference', async () => {
      const updateData = {
        clientName: 'Updated Client',
        description: 'Updated Description for testing',
      };

      mockRepository.get.mockResolvedValue(mockReference);
      mockRepository.put.mockResolvedValue(undefined);

      const event = createAPIGatewayEvent(
        'PUT',
        '/customer-references/1',
        JSON.stringify(updateData),
        { id: '1' }
      );
      const result = await handler(event, mockContext);

      expect(result.statusCode).toBe(200);
      const body = JSON.parse(result.body);
      expect(body.success).toBe(true);
      expect(body.data.clientName).toBe('Updated Client');
      expect(body.data.description).toBe('Updated Description for testing');
    });

    it('should return 500 for non-existent reference', async () => {
      mockRepository.get.mockResolvedValue(null);

      const event = createAPIGatewayEvent(
        'PUT',
        '/customer-references/999',
        JSON.stringify({ clientName: 'Updated' }),
        { id: '999' }
      );
      const result = await handler(event, mockContext);

      expect(result.statusCode).toBe(500);
      const body = JSON.parse(result.body);
      expect(body.success).toBe(false);
    });

    it('should validate update fields', async () => {
      mockRepository.get.mockResolvedValue(mockReference);

      const updateData = {
        logoUrl: 'invalid-url'
      };

      const event = createAPIGatewayEvent(
        'PUT',
        '/customer-references/1',
        JSON.stringify(updateData),
        { id: '1' }
      );
      const result = await handler(event, mockContext);

      expect(result.statusCode).toBe(500);
      const body = JSON.parse(result.body);
      expect(body.success).toBe(false);
    });
  });

  describe('DELETE /customer-references/{id}', () => {
    it('should delete an existing customer reference', async () => {
      mockRepository.scan.mockResolvedValue({ items: [mockReference] });
      mockRepository.delete.mockResolvedValue(undefined);

      const event = createAPIGatewayEvent(
        'DELETE',
        '/customer-references/1',
        undefined,
        { id: '1' }
      );
      const result = await handler(event, mockContext);

      expect(result.statusCode).toBe(204);
      expect(mockRepository.delete).toHaveBeenCalledWith('1');
    });

    it('should return 500 for non-existent reference', async () => {
      mockRepository.scan.mockResolvedValue({ items: [] });

      const event = createAPIGatewayEvent(
        'DELETE',
        '/customer-references/999',
        undefined,
        { id: '999' }
      );
      const result = await handler(event, mockContext);

      expect(result.statusCode).toBe(500);
      const body = JSON.parse(result.body);
      expect(body.success).toBe(false);
    });
  });

  describe('OPTIONS /customer-references', () => {
    it('should handle CORS preflight requests', async () => {
      const event = createAPIGatewayEvent('OPTIONS', '/customer-references');
      const result = await handler(event, mockContext);

      expect(result.statusCode).toBe(200);
      expect(result.headers).toHaveProperty('Access-Control-Allow-Origin');
      expect(result.headers).toHaveProperty('Access-Control-Allow-Methods');
    });
  });

  describe('Unsupported methods', () => {
    it('should return method not allowed for unsupported methods', async () => {
      const event = createAPIGatewayEvent('PATCH', '/customer-references');
      const result = await handler(event, mockContext);

      expect(result.statusCode).toBe(405);
      const body = JSON.parse(result.body);
      expect(body.success).toBe(false);
      expect(body.error.code).toBe('METHOD_NOT_ALLOWED');
    });
  });

  describe('Error handling', () => {
    it('should handle malformed JSON', async () => {
      const event = createAPIGatewayEvent(
        'POST',
        '/customer-references',
        'invalid json'
      );
      const result = await handler(event, mockContext);

      expect(result.statusCode).toBe(400);
      const body = JSON.parse(result.body);
      expect(body.success).toBe(false);
    });

    it('should handle repository errors', async () => {
      mockRepository.scan.mockRejectedValue(new Error('Database error'));

      const event = createAPIGatewayEvent('GET', '/customer-references/stats');
      const result = await handler(event, mockContext);

      expect(result.statusCode).toBe(500);
      const body = JSON.parse(result.body);
      expect(body.success).toBe(false);
    });
  });
});
