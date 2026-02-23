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

      expect(result.statusCode).toBe(400); // Validation errors return 400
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

      expect(result.statusCode).toBe(400); // Validation errors return 400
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

  describe('Branch Coverage - Additional Tests', () => {
    describe('sanitizeForDynamoDB edge cases', () => {
      it('should handle empty arrays in services', async () => {
        const referenceWithEmptyItems = {
          clientName: 'Test Client',
          projectName: 'Test Project',
          description: 'Test Description for validation',
          industry: 'Technology',
          region: 'US',
          services: ['EC2', '', 'S3'], // Empty string in array
          outcomes: ['Cost reduction'],
          status: 'active',
          isPublic: true,
          tags: ['test', '', 'valid'], // Empty strings
        };

        mockRepository.put.mockResolvedValue(undefined);

        const event = createAPIGatewayEvent(
          'POST',
          '/customer-references',
          JSON.stringify(referenceWithEmptyItems)
        );
        const result = await handler(event, mockContext);

        expect(result.statusCode).toBe(201);
        const body = JSON.parse(result.body);
        expect(body.success).toBe(true);
      });

      it('should handle nested objects with empty strings', async () => {
        const referenceWithContact = {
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
          contactPerson: {
            name: 'John Doe',
            title: 'Manager',
            email: 'john@example.com'
            // phone field omitted (empty strings are not allowed)
          }
        };

        // Mock scan pour la vérification des doublons - retourner un tableau vide
        mockRepository.scan.mockResolvedValue({ items: [] });
        mockRepository.put.mockResolvedValue(undefined);

        const event = createAPIGatewayEvent(
          'POST',
          '/customer-references',
          JSON.stringify(referenceWithContact)
        );
        const result = await handler(event, mockContext);

        // Debug: log error if status is 400
        if (result.statusCode === 400) {
          console.log('Validation error:', result.body);
        }

        expect(result.statusCode).toBe(201);
        const body = JSON.parse(result.body);
        expect(body.success).toBe(true);
      });
    });

    describe('GET /customer-references - search branches', () => {
      it('should search in projectName field', async () => {
        const mockReferences = [
          { ...mockReference, clientName: 'Company A', projectName: 'Migration Project' },
          { ...mockReference, id: '2', clientName: 'Company B', projectName: 'Setup Project' }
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
        expect(body.data[0].projectName).toBe('Migration Project');
      });

      it('should search in description field', async () => {
        const mockReferences = [
          { ...mockReference, description: 'Cloud migration with AWS services' },
          { ...mockReference, id: '2', description: 'On-premise setup' }
        ];

        mockRepository.scan.mockResolvedValue({ items: mockReferences });

        const event = createAPIGatewayEvent(
          'GET',
          '/customer-references',
          undefined,
          undefined,
          { search: 'cloud' }
        );
        const result = await handler(event, mockContext);

        expect(result.statusCode).toBe(200);
        const body = JSON.parse(result.body);
        expect(body.data).toHaveLength(1);
        expect(body.data[0].description).toContain('Cloud');
      });
    });

    describe('GET /customer-references/stats - industry grouping', () => {
      it('should handle references without industry field', async () => {
        const mockReferences = [
          { ...mockReference, industry: 'Technology' },
          { ...mockReference, id: '2', industry: undefined } // Missing industry
        ];

        mockRepository.scan.mockResolvedValue({ items: mockReferences });

        const event = createAPIGatewayEvent('GET', '/customer-references/stats');
        const result = await handler(event, mockContext);

        expect(result.statusCode).toBe(200);
        const body = JSON.parse(result.body);
        expect(body.data.byIndustry.Unknown).toBe(1);
        expect(body.data.byIndustry.Technology).toBe(1);
      });

      it('should handle references without status field', async () => {
        const mockReferences = [
          { ...mockReference, status: 'active' },
          { ...mockReference, id: '2', status: undefined } // Missing status
        ];

        mockRepository.scan.mockResolvedValue({ items: mockReferences });

        const event = createAPIGatewayEvent('GET', '/customer-references/stats');
        const result = await handler(event, mockContext);

        expect(result.statusCode).toBe(200);
        const body = JSON.parse(result.body);
        expect(body.data.byStatus.unknown).toBe(1);
        expect(body.data.byStatus.active).toBe(1);
      });
    });

    describe('POST /customer-references - validation branches', () => {
      it('should validate services array is not empty', async () => {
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

        expect(result.statusCode).toBe(400);
        const body = JSON.parse(result.body);
        expect(body.success).toBe(false);
        expect(body.error.message).toContain('Services must be a non-empty array');
      });

      it('should validate outcomes array is not empty', async () => {
        const invalidReference = {
          clientName: 'Test Client',
          projectName: 'Test Project',
          description: 'Test Description for validation',
          industry: 'Technology',
          region: 'US',
          services: ['EC2', 'S3'],
          outcomes: [], // Empty array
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
        expect(body.error.message).toContain('Outcomes must be a non-empty array');
      });

      it('should validate tags is an array', async () => {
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
          tags: 'not-an-array' // Invalid type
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

      it('should validate publishedDate format', async () => {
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

        expect(result.statusCode).toBe(400);
        const body = JSON.parse(result.body);
        expect(body.success).toBe(false);
        expect(body.error.message).toContain('Invalid published date format');
      });

      it('should accept valid publishedDate', async () => {
        const validReference = {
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
          publishedDate: '2024-01-01'
        };

        mockRepository.put.mockResolvedValue(undefined);

        const event = createAPIGatewayEvent(
          'POST',
          '/customer-references',
          JSON.stringify(validReference)
        );
        const result = await handler(event, mockContext);

        expect(result.statusCode).toBe(201);
        const body = JSON.parse(result.body);
        expect(body.success).toBe(true);
        expect(body.data.publishedDate).toBe('2024-01-01');
      });

      it('should validate caseStudyUrl format', async () => {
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
          caseStudyUrl: 'not-a-url'
        };

        const event = createAPIGatewayEvent(
          'POST',
          '/customer-references',
          JSON.stringify(invalidReference)
        );
        const result = await handler(event, mockContext);

        expect(result.statusCode).toBe(400); // Validation errors return 400
        const body = JSON.parse(result.body);
        expect(body.success).toBe(false);
      });
    });

    describe('PUT /customer-references/{id} - validation branches', () => {
      it('should validate clientName length on update', async () => {
        mockRepository.get.mockResolvedValue(mockReference);

        const updateData = {
          clientName: 'A' // Too short
        };

        const event = createAPIGatewayEvent(
          'PUT',
          '/customer-references/1',
          JSON.stringify(updateData),
          { id: '1' }
        );
        const result = await handler(event, mockContext);

        expect(result.statusCode).toBe(400);
        const body = JSON.parse(result.body);
        expect(body.success).toBe(false);
      });

      it('should validate projectName length on update', async () => {
        mockRepository.get.mockResolvedValue(mockReference);

        const updateData = {
          projectName: 'A' // Too short
        };

        const event = createAPIGatewayEvent(
          'PUT',
          '/customer-references/1',
          JSON.stringify(updateData),
          { id: '1' }
        );
        const result = await handler(event, mockContext);

        expect(result.statusCode).toBe(400);
        const body = JSON.parse(result.body);
        expect(body.success).toBe(false);
      });

      it('should validate description length on update', async () => {
        mockRepository.get.mockResolvedValue(mockReference);

        const updateData = {
          description: 'Short' // Too short
        };

        const event = createAPIGatewayEvent(
          'PUT',
          '/customer-references/1',
          JSON.stringify(updateData),
          { id: '1' }
        );
        const result = await handler(event, mockContext);

        expect(result.statusCode).toBe(400);
        const body = JSON.parse(result.body);
        expect(body.success).toBe(false);
      });

      it('should validate caseStudyUrl on update', async () => {
        mockRepository.get.mockResolvedValue(mockReference);

        const updateData = {
          caseStudyUrl: 'invalid-url'
        };

        const event = createAPIGatewayEvent(
          'PUT',
          '/customer-references/1',
          JSON.stringify(updateData),
          { id: '1' }
        );
        const result = await handler(event, mockContext);

        expect(result.statusCode).toBe(400);
        const body = JSON.parse(result.body);
        expect(body.success).toBe(false);
      });

      it('should validate contactPerson on update', async () => {
        mockRepository.get.mockResolvedValue(mockReference);

        const updateData = {
          contactPerson: {
            name: 'John Doe',
            email: 'invalid-email', // Invalid email
            role: 'Manager'
          }
        };

        const event = createAPIGatewayEvent(
          'PUT',
          '/customer-references/1',
          JSON.stringify(updateData),
          { id: '1' }
        );
        const result = await handler(event, mockContext);

        expect(result.statusCode).toBe(400);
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

        expect(result.statusCode).toBe(400); // Validation errors return 400
        const body = JSON.parse(result.body);
        expect(body.success).toBe(false);
      });

      it('should validate publishedDate on update', async () => {
        mockRepository.get.mockResolvedValue(mockReference);

        const updateData = {
          publishedDate: 'invalid-date'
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

      it('should accept valid updates with all optional fields', async () => {
        mockRepository.get.mockResolvedValue(mockReference);
        // Mock scan pour la vérification des doublons - retourner seulement la référence actuelle
        mockRepository.scan.mockResolvedValue({ items: [mockReference] });
        mockRepository.put.mockResolvedValue(undefined);

        const updateData = {
          clientName: 'Updated Client Name',
          projectName: 'Updated Project Name',
          description: 'Updated description with enough length',
          status: 'inactive',
          publishedDate: '2024-06-01',
          logoUrl: 'https://example.com/logo.png',
          caseStudyUrl: 'https://example.com/case-study',
          contactPerson: {
            name: 'Jane Doe',
            title: 'Director',
            email: 'jane@example.com'
          }
        };

        const event = createAPIGatewayEvent(
          'PUT',
          '/customer-references/1',
          JSON.stringify(updateData),
          { id: '1' }
        );
        const result = await handler(event, mockContext);

        // Debug: log error if status is 400
        if (result.statusCode === 400) {
          console.log('Validation error:', result.body);
        }

        expect(result.statusCode).toBe(200);
        const body = JSON.parse(result.body);
        expect(body.success).toBe(true);
        expect(body.data.clientName).toBe('Updated Client Name');
        expect(body.data.status).toBe('inactive');
      });
    });

    describe('Direct Lambda invocation (non-API Gateway)', () => {
      it('should handle direct Lambda test event without httpMethod', async () => {
        const directEvent = {
          test: 'direct-invocation'
        } as any;

        const result = await handler(directEvent, mockContext);

        expect(result.statusCode).toBe(200);
        const body = JSON.parse(result.body);
        expect(body.success).toBe(true);
        expect(body.data.message).toContain('Customer References Lambda function is working correctly');
        expect(body.data.functionName).toBe('customer-references');
      });
    });

    describe('GET /customer-references/{id} - production mode', () => {
      it('should use scan in production mode', async () => {
        // Temporarily set to production mode
        const originalEnv = process.env.NODE_ENV;
        process.env.NODE_ENV = 'production';

        mockRepository.scan.mockResolvedValue({
          items: [mockReference]
        });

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
        expect(body.data.id).toBe('1');
        expect(mockRepository.scan).toHaveBeenCalled();

        // Restore original env
        process.env.NODE_ENV = originalEnv;
      });

      it('should return error when not found in production mode', async () => {
        const originalEnv = process.env.NODE_ENV;
        process.env.NODE_ENV = 'production';

        mockRepository.scan.mockResolvedValue({
          items: [] // No items found
        });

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

        process.env.NODE_ENV = originalEnv;
      });
    });

    describe('PUT /customer-references/{id} - production mode', () => {
      it('should use scan in production mode for update', async () => {
        const originalEnv = process.env.NODE_ENV;
        process.env.NODE_ENV = 'production';

        mockRepository.scan.mockResolvedValue({
          items: [mockReference]
        });
        mockRepository.put.mockResolvedValue(undefined);

        const updateData = {
          clientName: 'Updated Client'
        };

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
        expect(mockRepository.scan).toHaveBeenCalled();

        process.env.NODE_ENV = originalEnv;
      });
    });

    describe('DELETE /customer-references/{id} - production mode', () => {
      it('should use createdAt in production mode for delete', async () => {
        const originalEnv = process.env.NODE_ENV;
        process.env.NODE_ENV = 'production';

        mockRepository.scan.mockResolvedValue({
          items: [mockReference]
        });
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

        process.env.NODE_ENV = originalEnv;
      });
    });

    describe('Routing edge cases', () => {
      it('should return method not allowed for PUT without id', async () => {
        const event = createAPIGatewayEvent(
          'PUT',
          '/customer-references',
          JSON.stringify({ clientName: 'Test' })
        );
        const result = await handler(event, mockContext);

        expect(result.statusCode).toBe(405);
        const body = JSON.parse(result.body);
        expect(body.success).toBe(false);
        expect(body.error.code).toBe('METHOD_NOT_ALLOWED');
      });

      it('should return method not allowed for DELETE without id', async () => {
        const event = createAPIGatewayEvent(
          'DELETE',
          '/customer-references'
        );
        const result = await handler(event, mockContext);

        expect(result.statusCode).toBe(405);
        const body = JSON.parse(result.body);
        expect(body.success).toBe(false);
        expect(body.error.code).toBe('METHOD_NOT_ALLOWED');
      });
    });
  });
});
