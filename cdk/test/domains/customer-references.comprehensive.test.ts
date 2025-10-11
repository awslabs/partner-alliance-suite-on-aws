import { APIGatewayProxyEvent, Context } from 'aws-lambda';

// Mock des modules AWS
import { afterEach, beforeEach, describe, expect, it, test, vi } from 'vitest';

vi.mock('@aws-sdk/client-dynamodb');
vi.mock('@aws-sdk/lib-dynamodb');

// Mock du repository
const mockRepository = {
  get: vi.fn(),
  put: vi.fn(),
  scan: vi.fn(),
  delete: vi.fn(),
};

vi.mock('../../src/shared/infrastructure/dynamodb-client', () => ({
  createRepository: vi.fn(() => mockRepository),
  dynamoDbClient: {}
}));

// Import du handler après les mocks
import { handler, unwrappedHandler, getCustomerReference } from '../../src/domains/customer-references/handler';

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

describe('Customer References Handler - Comprehensive Tests', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    process.env.CUSTOMER_REFERENCES_TABLE_NAME = 'test-customer-references-table';
    process.env.NODE_ENV = 'test';
  });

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

  describe('GET /customer-references/stats', () => {
    it('should return customer references statistics', async () => {
      const mockReferences = [
        { ...mockReference, status: 'active', industry: 'Technology', createdAt: '2024-01-15T00:00:00.000Z' },
        { ...mockReference, id: '2', status: 'inactive', industry: 'Healthcare', createdAt: '2024-01-10T00:00:00.000Z' },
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
      expect(body.data.recentlyAdded).toBe(0); // Mock dates are old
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

    it('should validate IDs array is not empty', async () => {
      const event = createAPIGatewayEvent(
        'POST',
        '/customer-references/batch',
        JSON.stringify({ ids: [] })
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

    it('should handle non-existent IDs gracefully', async () => {
      mockRepository.scan.mockResolvedValue({ items: [mockReference] });

      const event = createAPIGatewayEvent(
        'POST',
        '/customer-references/batch',
        JSON.stringify({ ids: ['1', 'non-existent'] })
      );
      const result = await handler(event, mockContext);

      expect(result.statusCode).toBe(200);
      const body = JSON.parse(result.body);
      expect(body.data).toHaveLength(1);
      expect(body.data[0].id).toBe('1');
    });
  });

  describe('GET /customer-references with filters', () => {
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

    it('should search in project name and description', async () => {
      const mockReferences = [
        { ...mockReference, projectName: 'Cloud Migration Project', description: 'Migration to AWS' },
        { ...mockReference, id: '2', projectName: 'Data Analytics', description: 'Big data processing' }
      ];

      mockRepository.scan.mockResolvedValue({ items: mockReferences });

      const event = createAPIGatewayEvent(
        'GET',
        '/customer-references',
        undefined,
        undefined,
        { search: 'migration' }
      );
      const result = await handler(event, mockContext);

      expect(result.statusCode).toBe(200);
      const body = JSON.parse(result.body);
      expect(body.data).toHaveLength(1);
      expect(body.data[0].projectName).toBe('Cloud Migration Project');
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

  describe('POST /customer-references validation', () => {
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
        caseStudyUrl: 'also-invalid'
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

    it('should validate date format', async () => {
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
        publishedDate: 'invalid-date'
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

    it('should validate string lengths', async () => {
      const invalidReference = {
        clientName: 'A', // Too short
        projectName: 'Test Project',
        description: 'Short', // Too short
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

    it('should validate arrays are not empty', async () => {
      const invalidReference = {
        clientName: 'Test Client',
        projectName: 'Test Project',
        description: 'Test Description for validation',
        industry: 'Technology',
        region: 'US',
        services: [], // Empty array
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

      expect(result.statusCode).toBe(500);
      const body = JSON.parse(result.body);
      expect(body.success).toBe(false);
    });
  });

  describe('PUT /customer-references/{id} validation', () => {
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

    it('should validate status on update', async () => {
      mockRepository.get.mockResolvedValue(mockReference);

      const updateData = {
        status: 'invalid-status'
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

  describe('Direct Lambda test events', () => {
    it('should handle direct test events without httpMethod', async () => {
      const testEvent = { test: true } as any;
      const result = await unwrappedHandler(testEvent, mockContext);

      expect(result.statusCode).toBe(200);
      const body = JSON.parse(result.body);
      expect(body.success).toBe(true);
      expect(body.data.message).toContain('Customer References Lambda function is working correctly');
      expect(body.data.functionName).toBe('customer-references');
    });
  });

  describe('Production mode behavior', () => {
    beforeEach(() => {
      process.env.NODE_ENV = 'production';
    });

    afterEach(() => {
      process.env.NODE_ENV = 'test';
    });

    it('should use scan for getting single reference in production', async () => {
      mockRepository.scan.mockResolvedValue({ items: [mockReference] });

      const event = createAPIGatewayEvent(
        'GET',
        '/customer-references/1',
        undefined,
        { id: '1' }
      );
      const result = await getCustomerReference(event, mockContext);

      expect(result.statusCode).toBe(200);
      expect(mockRepository.scan).toHaveBeenCalled();
      expect(mockRepository.get).not.toHaveBeenCalled();
    });

    it('should use createdAt for deletion in production', async () => {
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
      expect(mockRepository.delete).toHaveBeenCalledWith('1', mockReference.createdAt);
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

  describe('Route matching edge cases', () => {
    it('should handle PUT without ID parameter', async () => {
      const event = createAPIGatewayEvent('PUT', '/customer-references');
      const result = await handler(event, mockContext);

      expect(result.statusCode).toBe(405);
      const body = JSON.parse(result.body);
      expect(body.success).toBe(false);
    });

    it('should handle DELETE without ID parameter', async () => {
      const event = createAPIGatewayEvent('DELETE', '/customer-references');
      const result = await handler(event, mockContext);

      expect(result.statusCode).toBe(405);
      const body = JSON.parse(result.body);
      expect(body.success).toBe(false);
    });
  });
});