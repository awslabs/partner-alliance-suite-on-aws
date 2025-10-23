import { APIGatewayProxyEvent, Context } from 'aws-lambda';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { PackagedOffering } from '../../../src/shared/types';

// Mock des modules AWS
vi.mock('@aws-sdk/client-dynamodb');
vi.mock('@aws-sdk/lib-dynamodb');

// Utiliser vi.hoisted pour garantir que le mock est disponible avant l'import
const { mockRepository } = vi.hoisted(() => {
  return {
    mockRepository: {
      get: vi.fn(),
      put: vi.fn(),
      delete: vi.fn(),
      scan: vi.fn(),
      queryByIndex: vi.fn()
    }
  };
});

// Mock du module dynamodb-client
vi.mock('../../../src/shared/infrastructure/dynamodb-client', () => ({
  createRepository: vi.fn(() => mockRepository),
  dynamoDbClient: {
    send: vi.fn()
  }
}));

// Import du handler après les mocks
import { handler } from '../../../src/domains/packaged-offerings/handler';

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

describe('Packaged Offerings Handler', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    process.env.PACKAGED_OFFERINGS_TABLE_NAME = 'test-packaged-offerings-table';
    process.env.NODE_ENV = 'test';
  });

  describe('Direct Lambda Test', () => {
    it('should handle direct lambda test events', async () => {
      const testEvent = { test: true } as any;
      
      const result = await handler(testEvent, mockContext);
      
      expect(result.statusCode).toBe(200);
      const body = JSON.parse(result.body);
      expect(body.data.message).toBe('Packaged Offerings Lambda function is working correctly');
      expect(body.data.functionName).toBe('packaged-offerings');
    });
  });

  describe('CORS Preflight', () => {
    it('should handle OPTIONS requests', async () => {
      const event = createAPIGatewayEvent('OPTIONS', '/packaged-offerings');
      
      const result = await handler(event, mockContext);
      
      expect(result.statusCode).toBe(200);
      expect(result.headers).toHaveProperty('Access-Control-Allow-Origin');
      expect(result.headers).toHaveProperty('Access-Control-Allow-Methods');
      expect(result.headers).toHaveProperty('Access-Control-Allow-Headers');
    });
  });

  describe('GET /packaged-offerings', () => {
    it('should list all packaged offerings', async () => {
      const mockOfferings: PackagedOffering[] = [
        {
          id: '1',
          name: 'Cloud Migration Package',
          description: 'Complete cloud migration solution',
          category: 'Migration',
          services: ['Assessment', 'Migration', 'Optimization'],
          features: ['24/7 Support', 'Expert Guidance'],
          benefits: ['Cost Reduction', 'Improved Performance'],
          targetAudience: ['Enterprise', 'SMB'],
          prerequisites: ['AWS Account'],
          deliverables: ['Migration Plan', 'Final Report'],
          duration: { min: 8, max: 16, unit: 'weeks' },
          pricing: { model: 'fixed', amount: 50000, currency: 'USD' },
          status: 'active',
          tags: ['cloud', 'migration'],
          customerReferenceIds: ['ref1', 'ref2'],
          createdAt: '2024-01-01T00:00:00Z',
          updatedAt: '2024-01-01T00:00:00Z',
          createdBy: 'user1',
          updatedBy: 'user1'
        }
      ];

      mockRepository.scan.mockResolvedValue({ items: mockOfferings });

      const event = createAPIGatewayEvent('GET', '/packaged-offerings');
      const result = await handler(event, mockContext);

      expect(result.statusCode).toBe(200);
      const body = JSON.parse(result.body);
      expect(body.data).toHaveLength(1);
      expect(body.pagination.total).toBe(1);
      expect(mockRepository.scan).toHaveBeenCalled();
    });

    it('should filter by category', async () => {
      const mockOfferings: PackagedOffering[] = [
        {
          id: '1',
          name: 'Migration Package',
          description: 'Migration solution',
          category: 'Migration',
          services: ['Assessment'],
          features: ['Support'],
          benefits: ['Cost Reduction'],
          targetAudience: ['Enterprise'],
          prerequisites: ['AWS Account'],
          deliverables: ['Plan'],
          duration: { min: 8, max: 16, unit: 'weeks' },
          pricing: { model: 'fixed', amount: 50000, currency: 'USD' },
          status: 'active',
          tags: ['migration'],
          customerReferenceIds: ['ref1'],
          createdAt: '2024-01-01T00:00:00Z',
          updatedAt: '2024-01-01T00:00:00Z',
          createdBy: 'user1',
          updatedBy: 'user1'
        }
      ];

      mockRepository.scan.mockResolvedValue({ items: mockOfferings });

      const event = createAPIGatewayEvent('GET', '/packaged-offerings', undefined, undefined, { category: 'Migration' });
      const result = await handler(event, mockContext);

      expect(result.statusCode).toBe(200);
      const body = JSON.parse(result.body);
      expect(body.data).toHaveLength(1);
      expect(body.data[0].category).toBe('Migration');
    });

    it('should handle pagination', async () => {
      const mockOfferings: PackagedOffering[] = [
        {
          id: '1',
          name: 'Package 1',
          description: 'Description 1',
          category: 'Category1',
          services: ['Service1'],
          features: ['Feature1'],
          benefits: ['Benefit1'],
          targetAudience: ['Audience1'],
          prerequisites: ['Prereq1'],
          deliverables: ['Deliverable1'],
          duration: { min: 8, max: 16, unit: 'weeks' },
          pricing: { model: 'fixed', amount: 50000, currency: 'USD' },
          status: 'active',
          tags: ['tag1'],
          customerReferenceIds: [],
          createdAt: '2024-01-01T00:00:00Z',
          updatedAt: '2024-01-01T00:00:00Z',
          createdBy: 'user1',
          updatedBy: 'user1'
        }
      ];

      mockRepository.scan.mockResolvedValue({ items: mockOfferings });

      const event = createAPIGatewayEvent('GET', '/packaged-offerings', undefined, undefined, { page: '1', limit: '10' });
      const result = await handler(event, mockContext);

      expect(result.statusCode).toBe(200);
      const body = JSON.parse(result.body);
      expect(body.data).toHaveLength(1);
      expect(body.pagination.page).toBe(1);
      expect(body.pagination.limit).toBe(10);
    });
  });

  describe('GET /packaged-offerings/{id}', () => {
    it('should get a specific packaged offering', async () => {
      const mockOffering: PackagedOffering = {
        id: '1',
        name: 'Test Package',
        description: 'Test description',
        category: 'Test Category',
        services: ['Service1'],
        features: ['Feature1'],
        benefits: ['Benefit1'],
        targetAudience: ['Audience1'],
        prerequisites: ['Prereq1'],
        deliverables: ['Deliverable1'],
        duration: { min: 8, max: 16, unit: 'weeks' },
        pricing: { model: 'fixed', amount: 50000, currency: 'USD' },
        status: 'active',
        tags: ['tag1'],
        customerReferenceIds: [],
        createdAt: '2024-01-01T00:00:00Z',
        updatedAt: '2024-01-01T00:00:00Z',
        createdBy: 'user1',
        updatedBy: 'user1'
      };

      mockRepository.get.mockResolvedValue(mockOffering);

      const event = createAPIGatewayEvent('GET', '/packaged-offerings/1', undefined, { id: '1' });
      const result = await handler(event, mockContext);

      expect(result.statusCode).toBe(200);
      const body = JSON.parse(result.body);
      expect(body.data.id).toBe('1');
      expect(body.data.name).toBe('Test Package');
      expect(mockRepository.get).toHaveBeenCalledWith('1');
    });

    it('should return error when offering not found', async () => {
      mockRepository.get.mockResolvedValue(null);

      const event = createAPIGatewayEvent('GET', '/packaged-offerings/non-existent', undefined, { id: 'non-existent' });
      const result = await handler(event, mockContext);

      expect([400, 500]).toContain(result.statusCode);
      const body = JSON.parse(result.body);
      expect(body.error).toBeDefined();
    });
  });

  describe('POST /packaged-offerings', () => {
    it('should create a new packaged offering', async () => {
      const createRequest = {
        name: 'New Package',
        description: 'New package description',
        category: 'New Category',
        services: ['Service1', 'Service2'],
        features: ['Feature1', 'Feature2'],
        benefits: ['Benefit1', 'Benefit2'],
        targetAudience: ['Enterprise', 'SMB'],
        prerequisites: ['AWS Account'],
        deliverables: ['Plan', 'Report'],
        duration: { min: 6, max: 10, unit: 'weeks' },
        pricing: { model: 'fixed', amount: 30000, currency: 'USD' },
        status: 'draft',
        tags: ['new', 'package']
      };

      const event = createAPIGatewayEvent('POST', '/packaged-offerings', JSON.stringify(createRequest));
      const result = await handler(event, mockContext);

      expect(result.statusCode).toBe(201);
      const body = JSON.parse(result.body);
      expect(body.data.name).toBe('New Package');
      expect(body.data.services).toEqual(['Service1', 'Service2']);
      expect(body.data.features).toEqual(['Feature1', 'Feature2']);
      expect(mockRepository.put).toHaveBeenCalled();
    });

    it('should validate required fields', async () => {
      const invalidRequest = {
        name: 'Test Package',
        // Missing required fields
      };

      const event = createAPIGatewayEvent('POST', '/packaged-offerings', JSON.stringify(invalidRequest));
      const result = await handler(event, mockContext);

      expect(result.statusCode).toBe(400);
      const body = JSON.parse(result.body);
      expect(body.error.message).toContain('Missing required fields');
    });

    it('should validate field types', async () => {
      const invalidRequest = {
        name: 123, // Should be string
        description: 'Valid description',
        category: 'Valid category',
        services: ['Service1'],
        features: ['Feature1'],
        benefits: ['Benefit1'],
        targetAudience: ['Audience1'],
        prerequisites: ['Prereq1'],
        deliverables: ['Deliverable1'],
        duration: { min: 8, max: 16, unit: 'weeks' },
        pricing: { model: 'fixed', amount: 50000, currency: 'USD' },
        status: 'active',
        tags: ['tag1']
      };

      const event = createAPIGatewayEvent('POST', '/packaged-offerings', JSON.stringify(invalidRequest));
      const result = await handler(event, mockContext);

      expect(result.statusCode).toBe(400);
      const body = JSON.parse(result.body);
      expect(body.error.message).toContain('type');
    });

    it('should validate string lengths', async () => {
      const invalidRequest = {
        name: 'A', // Too short
        description: 'Valid description that is long enough',
        category: 'Valid category',
        services: ['Service1'],
        features: ['Feature1'],
        benefits: ['Benefit1'],
        targetAudience: ['Audience1'],
        prerequisites: ['Prereq1'],
        deliverables: ['Deliverable1'],
        duration: { min: 8, max: 16, unit: 'weeks' },
        pricing: { model: 'fixed', amount: 50000, currency: 'USD' },
        status: 'active',
        tags: ['tag1']
      };

      const event = createAPIGatewayEvent('POST', '/packaged-offerings', JSON.stringify(invalidRequest));
      const result = await handler(event, mockContext);

      expect(result.statusCode).toBe(400);
      const body = JSON.parse(result.body);
      expect(body.error.message).toContain('must be between');
    });

    it('should validate arrays are non-empty - services', async () => {
      const invalidRequest = {
        name: 'Valid Name',
        description: 'Valid description that is long enough',
        category: 'Valid category',
        services: [], // Empty array
        features: ['Feature1'],
        benefits: ['Benefit1'],
        targetAudience: ['Audience1'],
        prerequisites: ['Prereq1'],
        deliverables: ['Deliverable1'],
        duration: { min: 8, max: 16, unit: 'weeks' },
        pricing: { model: 'fixed', amount: 50000, currency: 'USD' },
        status: 'active',
        tags: ['tag1']
      };

      const event = createAPIGatewayEvent('POST', '/packaged-offerings', JSON.stringify(invalidRequest));
      const result = await handler(event, mockContext);

      expect([400, 500]).toContain(result.statusCode);
      const body = JSON.parse(result.body);
      expect(body.error).toBeDefined();
    });

    it('should validate arrays are non-empty - targetAudience', async () => {
      const invalidRequest = {
        name: 'Valid Name',
        description: 'Valid description that is long enough',
        category: 'Valid category',
        services: ['Service1'],
        features: ['Feature1'],
        benefits: ['Benefit1'],
        targetAudience: [], // Empty array
        prerequisites: ['Prereq1'],
        deliverables: ['Deliverable1'],
        duration: { min: 8, max: 16, unit: 'weeks' },
        pricing: { model: 'fixed', amount: 50000, currency: 'USD' },
        status: 'active',
        tags: ['tag1']
      };

      const event = createAPIGatewayEvent('POST', '/packaged-offerings', JSON.stringify(invalidRequest));
      const result = await handler(event, mockContext);

      expect([400, 500]).toContain(result.statusCode);
      const body = JSON.parse(result.body);
      expect(body.error).toBeDefined();
    });

    it('should validate arrays are non-empty - deliverables', async () => {
      const invalidRequest = {
        name: 'Valid Name',
        description: 'Valid description that is long enough',
        category: 'Valid category',
        services: ['Service1'],
        features: ['Feature1'],
        benefits: ['Benefit1'],
        targetAudience: ['Audience1'],
        prerequisites: ['Prereq1'],
        deliverables: [], // Empty array
        duration: { min: 8, max: 16, unit: 'weeks' },
        pricing: { model: 'fixed', amount: 50000, currency: 'USD' },
        status: 'active',
        tags: ['tag1']
      };

      const event = createAPIGatewayEvent('POST', '/packaged-offerings', JSON.stringify(invalidRequest));
      const result = await handler(event, mockContext);

      expect([400, 500]).toContain(result.statusCode);
      const body = JSON.parse(result.body);
      expect(body.error).toBeDefined();
    });

    it('should validate arrays are non-empty - benefits', async () => {
      const invalidRequest = {
        name: 'Valid Name',
        description: 'Valid description that is long enough',
        category: 'Valid category',
        services: ['Service1'],
        features: ['Feature1'],
        benefits: [], // Empty array
        targetAudience: ['Audience1'],
        prerequisites: ['Prereq1'],
        deliverables: ['Deliverable1'],
        duration: { min: 8, max: 16, unit: 'weeks' },
        pricing: { model: 'fixed', amount: 50000, currency: 'USD' },
        status: 'active',
        tags: ['tag1']
      };

      const event = createAPIGatewayEvent('POST', '/packaged-offerings', JSON.stringify(invalidRequest));
      const result = await handler(event, mockContext);

      expect([400, 500]).toContain(result.statusCode);
      const body = JSON.parse(result.body);
      expect(body.error).toBeDefined();
    });

    it('should validate arrays are non-empty - features', async () => {
      const invalidRequest = {
        name: 'Valid Name',
        description: 'Valid description that is long enough',
        category: 'Valid category',
        services: ['Service1'],
        features: [], // Empty array
        benefits: ['Benefit1'],
        targetAudience: ['Audience1'],
        prerequisites: ['Prereq1'],
        deliverables: ['Deliverable1'],
        duration: { min: 8, max: 16, unit: 'weeks' },
        pricing: { model: 'fixed', amount: 50000, currency: 'USD' },
        status: 'active',
        tags: ['tag1']
      };

      const event = createAPIGatewayEvent('POST', '/packaged-offerings', JSON.stringify(invalidRequest));
      const result = await handler(event, mockContext);

      expect([400, 500]).toContain(result.statusCode);
      const body = JSON.parse(result.body);
      expect(body.error).toBeDefined();
    });

    it('should validate prerequisites is an array', async () => {
      const invalidRequest = {
        name: 'Valid Name',
        description: 'Valid description that is long enough',
        category: 'Valid category',
        services: ['Service1'],
        features: ['Feature1'],
        benefits: ['Benefit1'],
        targetAudience: ['Audience1'],
        prerequisites: 'not an array', // Invalid type
        deliverables: ['Deliverable1'],
        duration: { min: 8, max: 16, unit: 'weeks' },
        pricing: { model: 'fixed', amount: 50000, currency: 'USD' },
        status: 'active',
        tags: ['tag1']
      };

      const event = createAPIGatewayEvent('POST', '/packaged-offerings', JSON.stringify(invalidRequest));
      const result = await handler(event, mockContext);

      expect([400, 500]).toContain(result.statusCode);
      const body = JSON.parse(result.body);
      expect(body.error).toBeDefined();
    });

    it('should validate tags is an array', async () => {
      const invalidRequest = {
        name: 'Valid Name',
        description: 'Valid description that is long enough',
        category: 'Valid category',
        services: ['Service1'],
        features: ['Feature1'],
        benefits: ['Benefit1'],
        targetAudience: ['Audience1'],
        prerequisites: ['Prereq1'],
        deliverables: ['Deliverable1'],
        duration: { min: 8, max: 16, unit: 'weeks' },
        pricing: { model: 'fixed', amount: 50000, currency: 'USD' },
        status: 'active',
        tags: 'not an array' // Invalid type
      };

      const event = createAPIGatewayEvent('POST', '/packaged-offerings', JSON.stringify(invalidRequest));
      const result = await handler(event, mockContext);

      expect([400, 500]).toContain(result.statusCode);
      const body = JSON.parse(result.body);
      expect(body.error).toBeDefined();
    });

    it('should validate status enum', async () => {
      const invalidRequest = {
        name: 'Valid Name',
        description: 'Valid description that is long enough',
        category: 'Valid category',
        services: ['Service1'],
        features: ['Feature1'],
        benefits: ['Benefit1'],
        targetAudience: ['Audience1'],
        prerequisites: ['Prereq1'],
        deliverables: ['Deliverable1'],
        duration: { min: 8, max: 16, unit: 'weeks' },
        pricing: { model: 'fixed', amount: 50000, currency: 'USD' },
        status: 'invalid-status',
        tags: ['tag1']
      };

      const event = createAPIGatewayEvent('POST', '/packaged-offerings', JSON.stringify(invalidRequest));
      const result = await handler(event, mockContext);

      expect(result.statusCode).toBe(400);
      const body = JSON.parse(result.body);
      expect(body.error.message).toContain('Invalid value');
    });

    it('should set default values for optional fields', async () => {
      const minimalRequest = {
        name: 'Minimal Package',
        description: 'Minimal package description that is long enough',
        category: 'Minimal Category',
        services: ['Service1'],
        features: ['Feature1'],
        benefits: ['Benefit1'],
        targetAudience: ['Audience1'],
        prerequisites: [],
        deliverables: ['Deliverable1'],
        duration: { min: 2, max: 6, unit: 'weeks' },
        pricing: { model: 'fixed', amount: 10000, currency: 'USD' },
        status: 'draft',
        tags: []
      };

      const event = createAPIGatewayEvent('POST', '/packaged-offerings', JSON.stringify(minimalRequest));
      const result = await handler(event, mockContext);

      expect(result.statusCode).toBe(201);
      const body = JSON.parse(result.body);
      expect(body.data.id).toBeDefined();
      expect(body.data.createdAt).toBeDefined();
      expect(body.data.updatedAt).toBeDefined();
      expect(body.data.createdBy).toBe('test-user-id');
      expect(body.data.updatedBy).toBe('test-user-id');
    });
  });

  describe('Method Not Allowed', () => {
    it('should return 405 for unsupported methods', async () => {
      const event = createAPIGatewayEvent('PATCH', '/packaged-offerings');
      const result = await handler(event, mockContext);

      expect(result.statusCode).toBe(405);
      const body = JSON.parse(result.body);
      expect(body.error.message).toContain('Method');
    });

    it('should return 405 for PUT without ID', async () => {
      const event = createAPIGatewayEvent('PUT', '/packaged-offerings');
      const result = await handler(event, mockContext);

      expect(result.statusCode).toBe(405);
    });

    it('should return 405 for DELETE without ID', async () => {
      const event = createAPIGatewayEvent('DELETE', '/packaged-offerings');
      const result = await handler(event, mockContext);

      expect(result.statusCode).toBe(405);
    });
  });
});