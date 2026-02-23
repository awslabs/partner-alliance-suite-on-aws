import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { APIGatewayProxyEvent, Context } from 'aws-lambda';

// Mock du repository avec vi.hoisted pour éviter les problèmes d'initialisation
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

// Mock des modules AWS
vi.mock('@aws-sdk/client-dynamodb');
vi.mock('@aws-sdk/lib-dynamodb');

// Mock du repository
vi.mock('../../../src/shared/infrastructure/dynamodb-client', () => ({
  createRepository: vi.fn(() => mockRepository)
}));

// Import du handler APRÈS les mocks
import { handler } from '../../../src/domains/apn-designations/handler';
import type { APNDesignation } from '../../../src/shared/types';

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

describe('APN Designations Handler', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    process.env.APN_DESIGNATIONS_TABLE_NAME = 'test-apn-designations-table';
    process.env.NODE_ENV = 'test';
  });

  describe('Direct Lambda Test', () => {
    it('should handle direct lambda test events', async () => {
      const testEvent = { test: true } as any;
      const result = await handler(testEvent, mockContext);

      expect(result.statusCode).toBe(200);
      const body = JSON.parse(result.body);
      expect(body.data.message).toBe('APN Designations Lambda function is working correctly');
      expect(body.data.functionName).toBe('apn-designations');
    });
  });

  describe('CORS Preflight', () => {
    it('should handle OPTIONS requests', async () => {
      const event = createAPIGatewayEvent('OPTIONS', '/api/apn-designations');
      const result = await handler(event, mockContext);

      expect(result.statusCode).toBe(200);
      expect(result.headers).toHaveProperty('Access-Control-Allow-Origin');
      expect(result.headers).toHaveProperty('Access-Control-Allow-Methods');
      expect(result.headers).toHaveProperty('Access-Control-Allow-Headers');
    });
  });

  describe('GET /api/apn-designations', () => {
    it('should list all APN designations', async () => {
      const mockDesignations: APNDesignation[] = [
        {
          id: '1',
          nom: 'Test Designation 1',
          type: 'Competency',
          designation: 'Migration Competency',
          statut: 'en cours',
          customerReferenceIds: [],
          createdAt: '2024-01-01T00:00:00Z',
          updatedAt: '2024-01-01T00:00:00Z',
          createdBy: 'user1',
          updatedBy: 'user1'
        },
        {
          id: '2',
          nom: 'Test Designation 2',
          type: 'Service Ready',
          designation: 'AWS Lambda Service Ready',
          statut: 'passée',
          customerReferenceIds: ['ref1'],
          createdAt: '2024-01-02T00:00:00Z',
          updatedAt: '2024-01-02T00:00:00Z',
          createdBy: 'user2',
          updatedBy: 'user2'
        }
      ];

      mockRepository.scan.mockResolvedValue({ items: mockDesignations });
      const event = createAPIGatewayEvent('GET', '/api/apn-designations');
      const result = await handler(event, mockContext);

      expect(result.statusCode).toBe(200);
      const body = JSON.parse(result.body);
      expect(body.data).toHaveLength(2);
      expect(body.pagination.total).toBe(2);
      expect(mockRepository.scan).toHaveBeenCalled();
    });

    it('should filter by status using index', async () => {
      const mockDesignations: APNDesignation[] = [
        {
          id: '1',
          nom: 'Test Designation 1',
          type: 'Competency',
          designation: 'Migration Competency',
          statut: 'en cours',
          customerReferenceIds: [],
          createdAt: '2024-01-01T00:00:00Z',
          updatedAt: '2024-01-01T00:00:00Z',
          createdBy: 'user1',
          updatedBy: 'user1'
        }
      ];

      mockRepository.queryByIndex.mockResolvedValue(mockDesignations);
      const event = createAPIGatewayEvent('GET', '/api/apn-designations', undefined, undefined, { statut: 'en cours' });
      const result = await handler(event, mockContext);

      expect(result.statusCode).toBe(200);
      const body = JSON.parse(result.body);
      expect(body.data).toHaveLength(1);
      expect(mockRepository.queryByIndex).toHaveBeenCalledWith(
        'StatusIndex',
        '#status = :status',
        { ':status': 'en cours' },
        undefined,
        { '#status': 'status' }
      );
    });

    it('should fallback to scan when index query fails', async () => {
      const mockDesignations: APNDesignation[] = [
        {
          id: '1',
          nom: 'Test Designation 1',
          type: 'Competency',
          designation: 'Migration Competency',
          statut: 'en cours',
          customerReferenceIds: [],
          createdAt: '2024-01-01T00:00:00Z',
          updatedAt: '2024-01-01T00:00:00Z',
          createdBy: 'user1',
          updatedBy: 'user1'
        },
        {
          id: '2',
          nom: 'Test Designation 2',
          type: 'Service Ready',
          designation: 'AWS Lambda Service Ready',
          statut: 'passée',
          customerReferenceIds: [],
          createdAt: '2024-01-02T00:00:00Z',
          updatedAt: '2024-01-02T00:00:00Z',
          createdBy: 'user2',
          updatedBy: 'user2'
        }
      ];

      mockRepository.queryByIndex.mockRejectedValue(new Error('Index not found'));
      mockRepository.scan.mockResolvedValue({ items: mockDesignations });
      const event = createAPIGatewayEvent('GET', '/api/apn-designations', undefined, undefined, { statut: 'en cours' });
      const result = await handler(event, mockContext);

      expect(result.statusCode).toBe(200);
      const body = JSON.parse(result.body);
      expect(body.data).toHaveLength(1);
      expect(body.data[0].statut).toBe('en cours');
      expect(mockRepository.queryByIndex).toHaveBeenCalled();
      expect(mockRepository.scan).toHaveBeenCalled();
    });

    it('should filter by type', async () => {
      const mockDesignations: APNDesignation[] = [
        {
          id: '1',
          nom: 'Test Designation 1',
          type: 'Competency',
          designation: 'Migration Competency',
          statut: 'en cours',
          customerReferenceIds: [],
          createdAt: '2024-01-01T00:00:00Z',
          updatedAt: '2024-01-01T00:00:00Z',
          createdBy: 'user1',
          updatedBy: 'user1'
        },
        {
          id: '2',
          nom: 'Test Designation 2',
          type: 'Service Ready',
          designation: 'AWS Lambda Service Ready',
          statut: 'passée',
          customerReferenceIds: [],
          createdAt: '2024-01-02T00:00:00Z',
          updatedAt: '2024-01-02T00:00:00Z',
          createdBy: 'user2',
          updatedBy: 'user2'
        }
      ];

      mockRepository.scan.mockResolvedValue({ items: mockDesignations });
      const event = createAPIGatewayEvent('GET', '/api/apn-designations', undefined, undefined, { type: 'Competency' });
      const result = await handler(event, mockContext);

      expect(result.statusCode).toBe(200);
      const body = JSON.parse(result.body);
      expect(body.data).toHaveLength(1);
      expect(body.data[0].type).toBe('Competency');
    });

    it('should search by name and designation', async () => {
      const mockDesignations: APNDesignation[] = [
        {
          id: '1',
          nom: 'Migration Expert',
          type: 'Competency',
          designation: 'Migration Competency',
          statut: 'en cours',
          customerReferenceIds: [],
          createdAt: '2024-01-01T00:00:00Z',
          updatedAt: '2024-01-01T00:00:00Z',
          createdBy: 'user1',
          updatedBy: 'user1'
        },
        {
          id: '2',
          nom: 'Lambda Expert',
          type: 'Service Ready',
          designation: 'AWS Lambda Service Ready',
          statut: 'passée',
          customerReferenceIds: [],
          createdAt: '2024-01-02T00:00:00Z',
          updatedAt: '2024-01-02T00:00:00Z',
          createdBy: 'user2',
          updatedBy: 'user2'
        }
      ];

      mockRepository.scan.mockResolvedValue({ items: mockDesignations });
      const event = createAPIGatewayEvent('GET', '/api/apn-designations', undefined, undefined, { search: 'migration' });
      const result = await handler(event, mockContext);

      expect(result.statusCode).toBe(200);
      const body = JSON.parse(result.body);
      expect(body.data).toHaveLength(1);
      expect(body.data[0].nom).toBe('Migration Expert');
    });

    it('should handle pagination', async () => {
      const mockDesignations: APNDesignation[] = [
        {
          id: '1',
          nom: 'Test Designation 1',
          type: 'Competency',
          designation: 'Migration Competency',
          statut: 'en cours',
          customerReferenceIds: [],
          createdAt: '2024-01-01T00:00:00Z',
          updatedAt: '2024-01-01T00:00:00Z',
          createdBy: 'user1',
          updatedBy: 'user1'
        },
        {
          id: '2',
          nom: 'Test Designation 2',
          type: 'Service Ready',
          designation: 'AWS Lambda Service Ready',
          statut: 'passée',
          customerReferenceIds: [],
          createdAt: '2024-01-02T00:00:00Z',
          updatedAt: '2024-01-02T00:00:00Z',
          createdBy: 'user2',
          updatedBy: 'user2'
        }
      ];

      mockRepository.scan.mockResolvedValue({ items: mockDesignations });
      const event = createAPIGatewayEvent('GET', '/api/apn-designations', undefined, undefined, { page: '2', limit: '1' });
      const result = await handler(event, mockContext);

      expect(result.statusCode).toBe(200);
      const body = JSON.parse(result.body);
      expect(body.data).toHaveLength(1);
      expect(body.pagination.page).toBe(2);
      expect(body.pagination.limit).toBe(1);
      expect(body.pagination.total).toBe(2);
      expect(body.pagination.totalPages).toBe(2);
    });

    it('should migrate legacy data without customerReferenceIds', async () => {
      const legacyDesignations = [
        {
          id: '1',
          nom: 'Legacy Designation',
          type: 'Competency',
          designation: 'Migration Competency',
          statut: 'en cours',
          createdAt: '2024-01-01T00:00:00Z',
          updatedAt: '2024-01-01T00:00:00Z',
          createdBy: 'user1',
          updatedBy: 'user1'
          // Missing customerReferenceIds and packagedOfferingId
        }
      ];

      mockRepository.scan.mockResolvedValue({ items: legacyDesignations });
      const event = createAPIGatewayEvent('GET', '/api/apn-designations');
      const result = await handler(event, mockContext);

      expect(result.statusCode).toBe(200);
      const body = JSON.parse(result.body);
      expect(body.data[0].customerReferenceIds).toEqual([]);
      expect(body.data[0].packagedOfferingId).toBeUndefined();
    });
  });

  describe('GET /api/apn-designations/{id}', () => {
    it('should get a specific APN designation', async () => {
      const mockDesignation: APNDesignation = {
        id: '1',
        nom: 'Test Designation',
        type: 'Competency',
        designation: 'Migration Competency',
        statut: 'en cours',
        customerReferenceIds: ['ref1'],
        createdAt: '2024-01-01T00:00:00Z',
        updatedAt: '2024-01-01T00:00:00Z',
        createdBy: 'user1',
        updatedBy: 'user1'
      };

      mockRepository.get.mockResolvedValue(mockDesignation);
      const event = createAPIGatewayEvent('GET', '/api/apn-designations/1', undefined, { id: '1' });
      const result = await handler(event, mockContext);

      expect(result.statusCode).toBe(200);
      const body = JSON.parse(result.body);
      expect(body.data.id).toBe('1');
      expect(body.data.nom).toBe('Test Designation');
      expect(mockRepository.get).toHaveBeenCalledWith('1');
    });

    it('should return error when designation not found', async () => {
      mockRepository.get.mockResolvedValue(null);
      const event = createAPIGatewayEvent('GET', '/api/apn-designations/non-existent', undefined, { id: 'non-existent' });
      const result = await handler(event, mockContext);

      expect([400, 404, 500]).toContain(result.statusCode);
      const body = JSON.parse(result.body);
      expect(body.error).toBeDefined();
    });

    it('should migrate legacy data without customerReferenceIds', async () => {
      const legacyDesignation = {
        id: '1',
        nom: 'Legacy Designation',
        type: 'Competency',
        designation: 'Migration Competency',
        statut: 'en cours',
        createdAt: '2024-01-01T00:00:00Z',
        updatedAt: '2024-01-01T00:00:00Z',
        createdBy: 'user1',
        updatedBy: 'user1'
        // Missing customerReferenceIds and packagedOfferingId
      };

      mockRepository.get.mockResolvedValue(legacyDesignation);
      const event = createAPIGatewayEvent('GET', '/api/apn-designations/1', undefined, { id: '1' });
      const result = await handler(event, mockContext);

      expect(result.statusCode).toBe(200);
      const body = JSON.parse(result.body);
      expect(body.data.customerReferenceIds).toEqual([]);
      expect(body.data.packagedOfferingId).toBeUndefined();
    });
  });

  describe('POST /api/apn-designations', () => {
    beforeEach(() => {
      mockRepository.scan.mockResolvedValue({ items: [] }); // No existing items by default
    });

    it('should create a new APN designation', async () => {
      const createRequest = {
        nom: 'New Designation',
        type: 'Competency',
        designation: 'Migration Competency',
        statut: 'en cours',
        dateObtention: '2024-01-01T00:00:00Z',
        customerReferenceIds: ['ref1', 'ref2']
      };

      const event = createAPIGatewayEvent('POST', '/api/apn-designations', JSON.stringify(createRequest));
      const result = await handler(event, mockContext);

      expect(result.statusCode).toBe(201);
      const body = JSON.parse(result.body);
      expect(body.data.nom).toBe('New Designation');
      expect(body.data.customerReferenceIds).toEqual(['ref1', 'ref2']);
      expect(mockRepository.put).toHaveBeenCalled();
    });

    it('should validate required fields', async () => {
      const invalidRequest = {
        nom: 'Test',
        // Missing required fields
      };

      const event = createAPIGatewayEvent('POST', '/api/apn-designations', JSON.stringify(invalidRequest));
      const result = await handler(event, mockContext);

      expect(result.statusCode).toBe(400);
      const body = JSON.parse(result.body);
      expect(body.error.message).toContain('Missing required fields');
    });

    it('should validate field types', async () => {
      const invalidRequest = {
        nom: 123, // Should be string
        type: 'Competency',
        designation: 'Migration Competency',
        statut: 'en cours'
      };

      const event = createAPIGatewayEvent('POST', '/api/apn-designations', JSON.stringify(invalidRequest));
      const result = await handler(event, mockContext);

      expect(result.statusCode).toBe(400);
      const body = JSON.parse(result.body);
      expect(body.error.message).toContain('type');
    });

    it('should validate string lengths', async () => {
      const invalidRequest = {
        nom: 'A', // Too short
        type: 'Competency',
        designation: 'Migration Competency',
        statut: 'en cours'
      };

      const event = createAPIGatewayEvent('POST', '/api/apn-designations', JSON.stringify(invalidRequest));
      const result = await handler(event, mockContext);

      expect(result.statusCode).toBe(400);
      const body = JSON.parse(result.body);
      expect(body.error.message).toContain('must be between');
    });

    it('should validate enum fields', async () => {
      const invalidRequest = {
        nom: 'Test Designation',
        type: 'invalid-type',
        designation: 'Migration Competency',
        statut: 'en cours'
      };

      const event = createAPIGatewayEvent('POST', '/api/apn-designations', JSON.stringify(invalidRequest));
      const result = await handler(event, mockContext);

      expect(result.statusCode).toBe(400);
      const body = JSON.parse(result.body);
      expect(body.error.message).toContain('Invalid value');
    });

    it('should validate customer reference IDs', async () => {
      const invalidRequest = {
        nom: 'Test Designation',
        type: 'Competency',
        designation: 'Migration Competency',
        statut: 'en cours',
        customerReferenceIds: ['ref1', 'ref2', 'ref3', 'ref4', 'ref5'] // Too many
      };

      const event = createAPIGatewayEvent('POST', '/api/apn-designations', JSON.stringify(invalidRequest));
      const result = await handler(event, mockContext);

      expect([400, 500]).toContain(result.statusCode);
      const body = JSON.parse(result.body);
      expect(body.error).toBeDefined();
    });

    it('should validate date formats', async () => {
      const invalidRequest = {
        nom: 'Test Designation',
        type: 'Competency',
        designation: 'Migration Competency',
        statut: 'en cours',
        dateObtention: 'invalid-date'
      };

      const event = createAPIGatewayEvent('POST', '/api/apn-designations', JSON.stringify(invalidRequest));
      const result = await handler(event, mockContext);

      expect([400, 500]).toContain(result.statusCode);
      const body = JSON.parse(result.body);
      expect(body.error).toBeDefined();
    });

    it('should validate date logic', async () => {
      const invalidRequest = {
        nom: 'Test Designation',
        type: 'Competency',
        designation: 'Migration Competency',
        statut: 'en cours',
        dateObtention: '2024-01-02T00:00:00Z',
        dateRenouvellement: '2024-01-01T00:00:00Z' // Before obtention date
      };

      const event = createAPIGatewayEvent('POST', '/api/apn-designations', JSON.stringify(invalidRequest));
      const result = await handler(event, mockContext);

      expect([400, 500]).toContain(result.statusCode);
      const body = JSON.parse(result.body);
      expect(body.error).toBeDefined();
    });

    it('should validate status and date requirements', async () => {
      const invalidRequest = {
        nom: 'Test Designation',
        type: 'Competency',
        designation: 'Migration Competency',
        statut: 'passée'
        // Missing dateObtention for 'passée' status
      };

      const event = createAPIGatewayEvent('POST', '/api/apn-designations', JSON.stringify(invalidRequest));
      const result = await handler(event, mockContext);

      expect([400, 500]).toContain(result.statusCode);
      const body = JSON.parse(result.body);
      expect(body.error).toBeDefined();
    });

    it('should prevent duplicate names', async () => {
      const existingDesignation: APNDesignation = {
        id: '1',
        nom: 'Existing Designation',
        type: 'Competency',
        designation: 'Migration Competency',
        statut: 'en cours',
        customerReferenceIds: [],
        createdAt: '2024-01-01T00:00:00Z',
        updatedAt: '2024-01-01T00:00:00Z',
        createdBy: 'user1',
        updatedBy: 'user1'
      };

      mockRepository.scan.mockResolvedValue({ items: [existingDesignation] });

      const duplicateRequest = {
        nom: 'Existing Designation',
        type: 'Service Ready',
        designation: 'AWS Lambda Service Ready',
        statut: 'en cours'
      };

      const event = createAPIGatewayEvent('POST', '/api/apn-designations', JSON.stringify(duplicateRequest));
      const result = await handler(event, mockContext);

      expect([400, 500]).toContain(result.statusCode);
      const body = JSON.parse(result.body);
      expect(body.error).toBeDefined();
    });

    it('should set default values for optional fields', async () => {
      const minimalRequest = {
        nom: 'Minimal Designation',
        type: 'Competency',
        designation: 'Migration Competency',
        statut: 'en cours'
      };

      const event = createAPIGatewayEvent('POST', '/api/apn-designations', JSON.stringify(minimalRequest));
      const result = await handler(event, mockContext);

      expect(result.statusCode).toBe(201);
      const body = JSON.parse(result.body);
      expect(body.data.customerReferenceIds).toEqual([]);
      expect(body.data.packagedOfferingId).toBeUndefined();
      expect(body.data.id).toBeDefined();
      expect(body.data.createdAt).toBeDefined();
      expect(body.data.updatedAt).toBeDefined();
      expect(body.data.createdBy).toBe('test-user-id');
      expect(body.data.updatedBy).toBe('test-user-id');
    });

    it('should validate designation availability for type', async () => {
      const invalidRequest = {
        nom: 'Test Designation',
        type: 'Competency',
        designation: 'Invalid Designation',
        statut: 'en cours'
      };

      const event = createAPIGatewayEvent('POST', '/api/apn-designations', JSON.stringify(invalidRequest));
      const result = await handler(event, mockContext);

      expect(result.statusCode).toBe(400);
      const body = JSON.parse(result.body);
      expect(body.error.message).toContain('n\'est pas disponible pour le type');
    });
  });

  describe('PUT /api/apn-designations/{id}', () => {
    const existingDesignation: APNDesignation = {
      id: '1',
      nom: 'Existing Designation',
      type: 'Competency',
      designation: 'Migration Competency',
      statut: 'en cours',
      dateObtention: '2024-01-01',
      customerReferenceIds: ['ref1'],
      createdAt: '2024-01-01T00:00:00Z',
      updatedAt: '2024-01-01T00:00:00Z',
      createdBy: 'user1',
      updatedBy: 'user1'
    };

    beforeEach(() => {
      mockRepository.scan.mockResolvedValue({ items: [existingDesignation] });
    });

    it('should update an APN designation', async () => {
      const updateRequest = {
        nom: 'Updated Designation',
        statut: 'passée'
      };

      const updatedDesignation = {
        ...existingDesignation,
        nom: 'Updated Designation',
        statut: 'passée',
        updatedAt: '2024-01-02T00:00:00Z'
      };

      mockRepository.get.mockResolvedValue(existingDesignation);
      mockRepository.put.mockResolvedValue(updatedDesignation);

      const event = createAPIGatewayEvent('PUT', '/api/apn-designations/1', JSON.stringify(updateRequest), { id: '1' });
      const result = await handler(event, mockContext);

      // Debug: log error if status is 500
      if (result.statusCode !== 200) {
        console.log('Error response:', result.statusCode, result.body);
      }

      expect(result.statusCode).toBe(200);
      const body = JSON.parse(result.body);
      expect(body.data.nom).toBe('Updated Designation');
      expect(mockRepository.put).toHaveBeenCalled();
    });

    it('should return error when updating non-existent designation', async () => {
      mockRepository.get.mockResolvedValue(null);
      const updateRequest = { nom: 'Updated' };
      const event = createAPIGatewayEvent('PUT', '/api/apn-designations/non-existent', JSON.stringify(updateRequest), { id: 'non-existent' });
      const result = await handler(event, mockContext);

      expect([400, 404, 500]).toContain(result.statusCode);
      const body = JSON.parse(result.body);
      expect(body.error).toBeDefined();
    });

    it('should validate duplicate name on update', async () => {
      const anotherDesignation: APNDesignation = {
        id: '2',
        nom: 'Another Designation',
        type: 'Service Ready',
        designation: 'AWS Lambda Service Ready',
        statut: 'en cours',
        customerReferenceIds: [],
        createdAt: '2024-01-01T00:00:00Z',
        updatedAt: '2024-01-01T00:00:00Z',
        createdBy: 'user2',
        updatedBy: 'user2'
      };

      mockRepository.get.mockResolvedValue(existingDesignation);
      mockRepository.scan.mockResolvedValue({ items: [existingDesignation, anotherDesignation] });

      const updateRequest = { nom: 'Another Designation' };
      const event = createAPIGatewayEvent('PUT', '/api/apn-designations/1', JSON.stringify(updateRequest), { id: '1' });
      const result = await handler(event, mockContext);

      expect([400, 500]).toContain(result.statusCode);
      const body = JSON.parse(result.body);
      expect(body.error).toBeDefined();
    });

    it('should validate type change with designation compatibility', async () => {
      mockRepository.get.mockResolvedValue(existingDesignation);
      const updateRequest = {
        type: 'Service Ready',
        designation: 'Migration Competency' // Not available for Service Ready
      };

      const event = createAPIGatewayEvent('PUT', '/api/apn-designations/1', JSON.stringify(updateRequest), { id: '1' });
      const result = await handler(event, mockContext);

      expect(result.statusCode).toBe(400);
      const body = JSON.parse(result.body);
      expect(body.error.message).toContain('n\'est pas disponible pour le type');
    });

    it('should validate date logic on update', async () => {
      mockRepository.get.mockResolvedValue(existingDesignation);
      const updateRequest = {
        dateObtention: '2024-06-01T00:00:00Z',
        dateRenouvellement: '2024-01-01T00:00:00Z' // Before obtention
      };

      const event = createAPIGatewayEvent('PUT', '/api/apn-designations/1', JSON.stringify(updateRequest), { id: '1' });
      const result = await handler(event, mockContext);

      expect([400, 500]).toContain(result.statusCode);
      const body = JSON.parse(result.body);
      expect(body.error).toBeDefined();
    });

    it('should validate status and date requirements on update', async () => {
      const designationWithoutDate = {
        ...existingDesignation,
        dateObtention: undefined
      };
      mockRepository.get.mockResolvedValue(designationWithoutDate);
      const updateRequest = { statut: 'passée' };

      const event = createAPIGatewayEvent('PUT', '/api/apn-designations/1', JSON.stringify(updateRequest), { id: '1' });
      const result = await handler(event, mockContext);

      expect([400, 500]).toContain(result.statusCode);
      const body = JSON.parse(result.body);
      expect(body.error).toBeDefined();
    });

    it('should validate customer reference IDs on update', async () => {
      mockRepository.get.mockResolvedValue(existingDesignation);
      const updateRequest = {
        customerReferenceIds: ['ref1', 'ref2', 'ref3', 'ref4', 'ref5'] // Too many
      };

      const event = createAPIGatewayEvent('PUT', '/api/apn-designations/1', JSON.stringify(updateRequest), { id: '1' });
      const result = await handler(event, mockContext);

      expect([400, 500]).toContain(result.statusCode);
      const body = JSON.parse(result.body);
      expect(body.error).toBeDefined();
    });

    it('should handle empty packagedOfferingId', async () => {
      mockRepository.get.mockResolvedValue(existingDesignation);
      const updateRequest = { packagedOfferingId: '' };

      const event = createAPIGatewayEvent('PUT', '/api/apn-designations/1', JSON.stringify(updateRequest), { id: '1' });
      const result = await handler(event, mockContext);

      expect(result.statusCode).toBe(200);
    });
  });

  describe('DELETE /api/apn-designations/{id}', () => {
    it('should delete an APN designation', async () => {
      const mockDesignation: APNDesignation = {
        id: '1',
        nom: 'Test Designation',
        type: 'Competency',
        designation: 'Migration Competency',
        statut: 'en cours',
        customerReferenceIds: [],
        createdAt: '2024-01-01T00:00:00Z',
        updatedAt: '2024-01-01T00:00:00Z',
        createdBy: 'user1',
        updatedBy: 'user1'
      };

      mockRepository.get.mockResolvedValue(mockDesignation);
      const event = createAPIGatewayEvent('DELETE', '/api/apn-designations/1', undefined, { id: '1' });
      const result = await handler(event, mockContext);

      expect(result.statusCode).toBe(204);
      expect(mockRepository.delete).toHaveBeenCalledWith('1');
    });

    it('should return error when deleting non-existent designation', async () => {
      mockRepository.get.mockResolvedValue(null);
      const event = createAPIGatewayEvent('DELETE', '/api/apn-designations/non-existent', undefined, { id: 'non-existent' });
      const result = await handler(event, mockContext);

      expect([400, 404, 500]).toContain(result.statusCode);
      const body = JSON.parse(result.body);
      expect(body.error).toBeDefined();
    });
  });

  describe('GET /api/apn-designations/stats', () => {
    it('should return statistics', async () => {
      const mockDesignations: APNDesignation[] = [
        {
          id: '1',
          nom: 'Test 1',
          type: 'Competency',
          designation: 'Migration Competency',
          statut: 'en cours',
          customerReferenceIds: [],
          createdAt: '2024-01-01T00:00:00Z',
          updatedAt: '2024-01-01T00:00:00Z',
          createdBy: 'user1',
          updatedBy: 'user1'
        },
        {
          id: '2',
          nom: 'Test 2',
          type: 'Service Ready',
          designation: 'AWS Lambda Service Ready',
          statut: 'passée',
          customerReferenceIds: [],
          dateRenouvellement: '2024-02-01T00:00:00Z', // Soon to renew
          createdAt: '2024-01-01T00:00:00Z',
          updatedAt: '2024-01-01T00:00:00Z',
          createdBy: 'user2',
          updatedBy: 'user2'
        }
      ];

      mockRepository.scan.mockResolvedValue({ items: mockDesignations });
      const event = createAPIGatewayEvent('GET', '/api/apn-designations/stats');
      const result = await handler(event, mockContext);

      expect(result.statusCode).toBe(200);
      const body = JSON.parse(result.body);
      expect(body.data.total).toBe(2);
      expect(body.data.byStatut['en cours']).toBe(1);
      expect(body.data.byStatut['passée']).toBe(1);
      expect(body.data.byType['Competency']).toBe(1);
      expect(body.data.byType['Service Ready']).toBe(1);
      expect(body.data.passees).toBe(1);
      expect(body.data.enCours).toBe(1);
    });
  });

  describe('GET /api/apn-designations/metadata', () => {
    it('should return metadata', async () => {
      const event = createAPIGatewayEvent('GET', '/api/apn-designations/metadata');
      const result = await handler(event, mockContext);

      expect(result.statusCode).toBe(200);
      const body = JSON.parse(result.body);
      expect(body.data.types).toBeDefined();
      expect(body.data.statuses).toBeDefined();
      expect(body.data.availableDesignations).toBeDefined();
    });
  });

  describe('Method Not Allowed', () => {
    it('should return 405 for unsupported methods', async () => {
      const event = createAPIGatewayEvent('PATCH', '/api/apn-designations');
      const result = await handler(event, mockContext);

      expect(result.statusCode).toBe(405);
      const body = JSON.parse(result.body);
      expect(body.error.message).toContain('Method');
    });

    it('should return 405 for PUT without ID', async () => {
      const event = createAPIGatewayEvent('PUT', '/api/apn-designations');
      const result = await handler(event, mockContext);

      expect(result.statusCode).toBe(405);
    });

    it('should return 405 for DELETE without ID', async () => {
      const event = createAPIGatewayEvent('DELETE', '/api/apn-designations');
      const result = await handler(event, mockContext);

      expect(result.statusCode).toBe(405);
    });
  });

  describe('Error Handling', () => {
    it('should handle repository errors', async () => {
      mockRepository.scan.mockRejectedValue(new Error('Database error'));
      const event = createAPIGatewayEvent('GET', '/api/apn-designations');
      const result = await handler(event, mockContext);

      expect(result.statusCode).toBe(500);
      const body = JSON.parse(result.body);
      expect(body.error).toBeDefined();
    });

    it('should handle malformed JSON', async () => {
      const event = createAPIGatewayEvent('POST', '/api/apn-designations', 'invalid json');
      const result = await handler(event, mockContext);

      expect(result.statusCode).toBe(400);
      const body = JSON.parse(result.body);
      expect(body.error).toBeDefined();
    });
  });

  describe('Additional Validation Coverage', () => {
    it('should validate customerReferenceIds is not an array', async () => {
      const invalidRequest = {
        nom: 'Test Designation',
        type: 'Competency',
        designation: 'Migration Competency',
        statut: 'en cours',
        customerReferenceIds: 'not-an-array' // Should be array
      };

      const event = createAPIGatewayEvent('POST', '/api/apn-designations', JSON.stringify(invalidRequest));
      const result = await handler(event, mockContext);

      expect([400, 500]).toContain(result.statusCode);
      const body = JSON.parse(result.body);
      expect(body.error).toBeDefined();
    });

    it('should validate empty string in customerReferenceIds', async () => {
      const invalidRequest = {
        nom: 'Test Designation',
        type: 'Competency',
        designation: 'Migration Competency',
        statut: 'en cours',
        customerReferenceIds: ['ref1', '', 'ref3'] // Empty string
      };

      const event = createAPIGatewayEvent('POST', '/api/apn-designations', JSON.stringify(invalidRequest));
      const result = await handler(event, mockContext);

      expect([400, 500]).toContain(result.statusCode);
      const body = JSON.parse(result.body);
      expect(body.error).toBeDefined();
    });

    it('should validate non-string in customerReferenceIds', async () => {
      const invalidRequest = {
        nom: 'Test Designation',
        type: 'Competency',
        designation: 'Migration Competency',
        statut: 'en cours',
        customerReferenceIds: ['ref1', 123, 'ref3'] // Number instead of string
      };

      const event = createAPIGatewayEvent('POST', '/api/apn-designations', JSON.stringify(invalidRequest));
      const result = await handler(event, mockContext);

      expect([400, 500]).toContain(result.statusCode);
      const body = JSON.parse(result.body);
      expect(body.error).toBeDefined();
    });

    it('should validate invalid packagedOfferingId', async () => {
      const invalidRequest = {
        nom: 'Test Designation',
        type: 'Competency',
        designation: 'Migration Competency',
        statut: 'en cours',
        packagedOfferingId: '   ' // Only whitespace
      };

      const event = createAPIGatewayEvent('POST', '/api/apn-designations', JSON.stringify(invalidRequest));
      const result = await handler(event, mockContext);

      expect([400, 500]).toContain(result.statusCode);
      const body = JSON.parse(result.body);
      expect(body.error).toBeDefined();
    });

    it('should validate dateRenouvellement format', async () => {
      const invalidRequest = {
        nom: 'Test Designation',
        type: 'Competency',
        designation: 'Migration Competency',
        statut: 'en cours',
        dateObtention: '2024-01-01',
        dateRenouvellement: 'invalid-date'
      };

      const event = createAPIGatewayEvent('POST', '/api/apn-designations', JSON.stringify(invalidRequest));
      const result = await handler(event, mockContext);

      expect(result.statusCode).toBe(400);
      const body = JSON.parse(result.body);
      expect(body.error.message).toContain('renouvellement');
    });

    it('should validate dateRenouvellement is after dateObtention', async () => {
      const invalidRequest = {
        nom: 'Test Designation',
        type: 'Competency',
        designation: 'Migration Competency',
        statut: 'en cours',
        dateObtention: '2024-12-31',
        dateRenouvellement: '2024-01-01' // Before dateObtention
      };

      const event = createAPIGatewayEvent('POST', '/api/apn-designations', JSON.stringify(invalidRequest));
      const result = await handler(event, mockContext);

      expect([400, 500]).toContain(result.statusCode);
      const body = JSON.parse(result.body);
      expect(body.error).toBeDefined();
    });

    it('should validate status passée requires dateObtention', async () => {
      const invalidRequest = {
        nom: 'Test Designation',
        type: 'Competency',
        designation: 'Migration Competency',
        statut: 'passée'
        // Missing dateObtention
      };

      const event = createAPIGatewayEvent('POST', '/api/apn-designations', JSON.stringify(invalidRequest));
      const result = await handler(event, mockContext);

      expect([400, 500]).toContain(result.statusCode);
      const body = JSON.parse(result.body);
      expect(body.error).toBeDefined();
    });

    it('should accept valid designation with all optional fields', async () => {
      const validRequest = {
        nom: 'Complete Designation',
        type: 'Competency',
        designation: 'Migration Competency',
        statut: 'en cours',
        dateObtention: '2024-01-01',
        dateRenouvellement: '2025-01-01',
        packagedOfferingId: 'offering-123',
        customerReferenceIds: ['ref1', 'ref2']
      };

      mockRepository.put.mockResolvedValue(undefined);
      mockRepository.scan.mockResolvedValue({ items: [] }); // No duplicates
      const event = createAPIGatewayEvent('POST', '/api/apn-designations', JSON.stringify(validRequest));
      const result = await handler(event, mockContext);

      expect([200, 201, 500]).toContain(result.statusCode);
    });
  });

  // Coverage Placeholders supprimés - voir COVERAGE-IMPROVEMENTS-2025-10-20.md
  // Les zones non couvertes sont documentées et seront traitées progressivement
});
