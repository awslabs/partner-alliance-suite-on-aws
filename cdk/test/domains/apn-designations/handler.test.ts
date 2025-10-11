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

// Import du handler après les mocks
import { handler } from '../../../src/domains/apn-designations/handler';
import type { APIGatewayProxyEvent, Context } from 'aws-lambda';

// Mock functions and data at top level
const createMockEvent = (
  httpMethod: string,
  path: string,
  pathParameters?: Record<string, string>,
  body?: string,
  queryStringParameters?: Record<string, string>
): APIGatewayProxyEvent => ({
    httpMethod,
    path,
    pathParameters: pathParameters || null,
    body: body || null,
    queryStringParameters: queryStringParameters || null,
    headers: {
      'Content-Type': 'application/json',
      'Authorization': 'Bearer test-token'
    },
    multiValueHeaders: {},
    multiValueQueryStringParameters: null,
    isBase64Encoded: false,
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
        cognitoIdentityId: 'test-user-id'
      } as any,
      authorizer: {
        claims: {
          sub: 'test-user-id',
          email: 'test@example.com',
          'cognito:username': 'testuser'
        }
      } as any
    } as any,
    stageVariables: null
  });

const createMockContext = (): Context => ({
  callbackWaitsForEmptyEventLoop: false,
  functionName: 'test-function',
  functionVersion: '1',
  invokedFunctionArn: 'arn:aws:lambda:us-east-1:123456789012:function:test-function',
  memoryLimitInMB: '128',
  awsRequestId: 'test-request-id',
  logGroupName: '/aws/lambda/test-function',
  logStreamName: '2024/01/01/[$LATEST]test-stream',
  getRemainingTimeInMillis: () => 30000,
  done: vi.fn(),
  fail: vi.fn(),
  succeed: vi.fn()
});

const mockAPNDesignation = {
  id: 'apn-1',
  nom: 'Test APN Designation',
  type: 'Competency',
  designation: 'AWS Well-Architected Partner',
  statut: 'passée',
  dateObtention: '2024-01-01T00:00:00Z',
  dateRenouvellement: '2025-01-01T00:00:00Z',
  customerReferenceIds: ['ref-1', 'ref-2'],
  packagedOfferingId: 'offering-1',
  createdAt: '2024-01-01T00:00:00Z',
  updatedAt: '2024-01-01T00:00:00Z',
  createdBy: 'test-user'
};

const validCreateRequest = {
  nom: 'New APN Designation',
  type: 'Competency',
  designation: 'AWS Well-Architected Partner',
  statut: 'en cours',
  dateObtention: '2024-01-01T00:00:00Z',
  dateRenouvellement: '2025-01-01T00:00:00Z',
  customerReferenceIds: ['ref-1'],
  packagedOfferingId: 'offering-1'
};

describe('APN Designations Handler', () => {
  
  beforeEach(() => {
    vi.clearAllMocks();
    process.env.APN_DESIGNATIONS_TABLE_NAME = 'test-apn-designations-table';
    process.env.NODE_ENV = 'test';
  });

  describe('Direct Lambda Test', () => {
    it('should handle direct lambda test events', async () => {
      const event = {} as APIGatewayProxyEvent; // No httpMethod for direct test
      const context = createMockContext();
      
      const result = await handler(event, context);
      
      expect(result.statusCode).toBe(200);
      const body = JSON.parse(result.body);
      expect(body.success).toBe(true);
      expect(body.data.message).toBe('APN Designations Lambda function is working correctly');
    });
  });

  describe('OPTIONS requests', () => {
    it('should handle OPTIONS requests with CORS headers', async () => {
      const event = createMockEvent('OPTIONS', '/api/apn-designations');
      const context = createMockContext();
      
      const result = await handler(event, context);
      
      expect(result.statusCode).toBe(204);
      expect(result.headers).toEqual({
        'Content-Type': 'application/json',
        'Access-Control-Allow-Origin': '*',
        'Access-Control-Allow-Methods': 'GET, POST, PUT, DELETE, OPTIONS',
        'Access-Control-Allow-Headers': 'Content-Type, Authorization'
      });
      expect(result.body).toBe('');
    });
  });

  describe('GET /api/apn-designations', () => {
    it('should list all APN designations successfully', async () => {
      const event = createMockEvent('GET', '/api/apn-designations');
      const context = createMockContext();
      
      mockRepository.scan.mockResolvedValue({
        items: [mockAPNDesignation]
      });
      
      const result = await handler(event, context);
      
      expect(result.statusCode).toBe(200);
      expect(mockRepository.scan).toHaveBeenCalled();
      
      const body = JSON.parse(result.body);
      expect(body.success).toBe(true);
      expect(body.data).toHaveLength(1);
      expect(body.pagination.total).toBe(1);
    });

    it('should filter by status using index', async () => {
      const event = createMockEvent('GET', '/api/apn-designations', {}, undefined, { statut: 'passée' });
      const context = createMockContext();
      
      mockRepository.queryByIndex.mockResolvedValue([mockAPNDesignation]);
      
      const result = await handler(event, context);
      
      expect(result.statusCode).toBe(200);
      expect(mockRepository.queryByIndex).toHaveBeenCalledWith(
        'StatusIndex',
        '#status = :status',
        { ':status': 'passée' },
        undefined,
        { '#status': 'status' }
      );
      
      const body = JSON.parse(result.body);
      expect(body.data).toHaveLength(1);
    });

    it('should fallback to scan when index query fails', async () => {
      const event = createMockEvent('GET', '/api/apn-designations', {}, undefined, { statut: 'passée' });
      const context = createMockContext();
      
      mockRepository.queryByIndex.mockRejectedValue(new Error('Index not found'));
      mockRepository.scan.mockResolvedValue({
        items: [mockAPNDesignation, { ...mockAPNDesignation, id: 'apn-2', statut: 'en cours' }]
      });
      
      const result = await handler(event, context);
      
      expect(result.statusCode).toBe(200);
      expect(mockRepository.scan).toHaveBeenCalled();
      
      const body = JSON.parse(result.body);
      expect(body.data).toHaveLength(1); // Only passée status
      expect(body.data[0].statut).toBe('passée');
    });

    it('should handle pagination', async () => {
      const event = createMockEvent('GET', '/api/apn-designations', {}, undefined, { page: '2', limit: '1' });
      const context = createMockContext();
      
      const items = [
        mockAPNDesignation,
        { ...mockAPNDesignation, id: 'apn-2', createdAt: '2024-01-02T00:00:00Z' }
      ];
      
      mockRepository.scan.mockResolvedValue({ items });
      
      const result = await handler(event, context);
      
      expect(result.statusCode).toBe(200);
      
      const body = JSON.parse(result.body);
      expect(body.data).toHaveLength(1);
      expect(body.pagination.page).toBe(2);
      expect(body.pagination.hasNext).toBe(false);
      expect(body.pagination.hasPrevious).toBe(true);
    });
  });

  describe('GET /api/apn-designations/{id}', () => {
    it('should get specific APN designation successfully', async () => {
      const event = createMockEvent('GET', '/api/apn-designations/apn-1', { id: 'apn-1' });
      const context = createMockContext();
      
      mockRepository.get.mockResolvedValue(mockAPNDesignation);
      
      const result = await handler(event, context);
      
      expect(result.statusCode).toBe(200);
      expect(mockRepository.get).toHaveBeenCalledWith('apn-1');
      
      const body = JSON.parse(result.body);
      expect(body.success).toBe(true);
      expect(body.data.id).toBe('apn-1');
    });

    it('should return 404 when APN designation not found', async () => {
      const event = createMockEvent('GET', '/api/apn-designations/nonexistent', { id: 'nonexistent' });
      const context = createMockContext();
      
      mockRepository.get.mockResolvedValue(null);
      
      const result = await handler(event, context);
      
      expect(result.statusCode).toBe(404);
      
      const body = JSON.parse(result.body);
      expect(body.success).toBe(false);
      expect(body.error).toBe('APN Designation non trouvée');
    });
  });

  describe('POST /api/apn-designations', () => {
    const validCreateRequest = {
      nom: 'New APN Designation',
      type: 'Competency',
      designation: 'AWS Well-Architected Partner',
      statut: 'passée',
      dateObtention: '2024-01-01T00:00:00Z',
      dateRenouvellement: '2025-01-01T00:00:00Z',
      customerReferenceIds: ['ref-1'],
      packagedOfferingId: 'offering-1'
    };

    it('should create APN designation successfully', async () => {
      const event = createMockEvent('POST', '/api/apn-designations', {}, JSON.stringify(validCreateRequest));
      const context = createMockContext();
      
      mockRepository.put.mockResolvedValue(undefined);
      
      const result = await handler(event, context);
      
      expect(result.statusCode).toBe(201);
      expect(mockRepository.put).toHaveBeenCalled();
      
      const body = JSON.parse(result.body);
      expect(body.success).toBe(true);
      expect(body.data.nom).toBe(validCreateRequest.nom);
      expect(body.data.id).toBeDefined();
      expect(body.data.createdAt).toBeDefined();
    });

    it('should validate required fields', async () => {
      const invalidRequest = {
        nom: 'Test',
        // Missing required fields
      };
      const event = createMockEvent('POST', '/api/apn-designations', {}, JSON.stringify(invalidRequest));
      const context = createMockContext();
      
      const result = await handler(event, context);
      
      expect(result.statusCode).toBe(400);
      
      const body = JSON.parse(result.body);
      expect(body.success).toBe(false);
      expect(body.error).toContain('Missing required fields');
    });

    it('should set default values for optional fields', async () => {
      const minimalRequest = {
        nom: 'Minimal APN',
        type: 'Competency',
        designation: 'AWS Well-Architected Partner',
        statut: 'en cours'
      };
      const event = createMockEvent('POST', '/api/apn-designations', {}, JSON.stringify(minimalRequest));
      const context = createMockContext();
      
      mockRepository.put.mockResolvedValue(undefined);
      
      const result = await handler(event, context);
      
      expect(result.statusCode).toBe(201);
      
      const body = JSON.parse(result.body);
      expect(body.data.customerReferenceIds).toEqual([]);
    });
  });

  describe('PUT /api/apn-designations/{id}', () => {
    const validUpdateRequest = {
      nom: 'Updated APN Designation',
      statut: 'archivée'
    };

    it('should update APN designation successfully', async () => {
      const event = createMockEvent('PUT', '/api/apn-designations/apn-1', { id: 'apn-1' }, JSON.stringify(validUpdateRequest));
      const context = createMockContext();
      
      mockRepository.get.mockResolvedValue(mockAPNDesignation);
      mockRepository.put.mockResolvedValue({
        ...mockAPNDesignation,
        ...validUpdateRequest,
        updatedAt: '2024-01-02T00:00:00Z'
      });
      
      const result = await handler(event, context);
      
      expect(result.statusCode).toBe(200);
      expect(mockRepository.put).toHaveBeenCalled();
      
      const body = JSON.parse(result.body);
      expect(body.success).toBe(true);
      expect(body.data.nom).toBe(validUpdateRequest.nom);
    });

    it('should return 404 when updating non-existent APN designation', async () => {
      const event = createMockEvent('PUT', '/api/apn-designations/nonexistent', { id: 'nonexistent' }, JSON.stringify(validUpdateRequest));
      const context = createMockContext();
      
      mockRepository.get.mockResolvedValue(null);
      
      const result = await handler(event, context);
      
      expect(result.statusCode).toBe(404);
      
      const body = JSON.parse(result.body);
      expect(body.success).toBe(false);
      expect(body.error).toBe('APN Designation non trouvée');
    });
  });

  describe('DELETE /api/apn-designations/{id}', () => {
    it('should delete APN designation successfully', async () => {
      const event = createMockEvent('DELETE', '/api/apn-designations/apn-1', { id: 'apn-1' });
      const context = createMockContext();
      
      mockRepository.get.mockResolvedValue(mockAPNDesignation);
      mockRepository.delete.mockResolvedValue(undefined);
      
      const result = await handler(event, context);
      
      expect(result.statusCode).toBe(204);
      expect(mockRepository.delete).toHaveBeenCalledWith('apn-1');
      expect(result.body).toBe('');
    });

    it('should return 404 when deleting non-existent APN designation', async () => {
      const event = createMockEvent('DELETE', '/api/apn-designations/nonexistent', { id: 'nonexistent' });
      const context = createMockContext();
      
      mockRepository.get.mockResolvedValue(null);
      
      const result = await handler(event, context);
      
      expect(result.statusCode).toBe(404);
      
      const body = JSON.parse(result.body);
      expect(body.success).toBe(false);
      expect(body.error).toBe('APN Designation non trouvée');
    });
  });

  describe('Method not allowed', () => {
    it('should return 405 for unsupported methods', async () => {
      const event = createMockEvent('PATCH', '/api/apn-designations');
      const context = createMockContext();
      
      const result = await handler(event, context);
      
      expect(result.statusCode).toBe(405);
      
      const body = JSON.parse(result.body);
      expect(body.success).toBe(false);
      expect(body.error.message).toBe('Method PATCH not allowed');
    });
  });

  describe('Error handling', () => {
    it('should handle repository errors', async () => {
      const event = createMockEvent('GET', '/api/apn-designations');
      const context = createMockContext();
      
      mockRepository.scan.mockRejectedValue(new Error('Database error'));
      
      const result = await handler(event, context);
      
      expect(result.statusCode).toBe(500);
      
      const body = JSON.parse(result.body);
      expect(body.success).toBe(false);
      expect(body.error.message).toBe('An unexpected error occurred');
    });
  });
}); 
 describe('GET /api/apn-designations/stats', () => {
    it('should return statistics successfully', async () => {
      const event = createMockEvent('GET', '/api/apn-designations/stats');
      const context = createMockContext();
      
      const mockItems = [
        { ...mockAPNDesignation, statut: 'passée', type: 'Competency' },
        { ...mockAPNDesignation, id: 'apn-2', statut: 'en cours', type: 'Service' },
        { ...mockAPNDesignation, id: 'apn-3', statut: 'archivée', type: 'Competency', dateRenouvellement: '2024-02-01T00:00:00Z' }
      ];
      
      mockRepository.scan.mockResolvedValue({ items: mockItems });
      
      const result = await handler(event, context);
      
      expect(result.statusCode).toBe(200);
      
      const body = JSON.parse(result.body);
      expect(body.success).toBe(true);
      expect(body.data.total).toBe(3);
      expect(body.data.passees).toBe(1);
      expect(body.data.enCours).toBe(1);
      expect(body.data.aRenouveler).toBe(1); // One item has renewal date within 3 months
      expect(body.data.byStatut).toHaveProperty('passée', 1);
      expect(body.data.byType).toHaveProperty('Competency', 2);
    });
  });

  describe('GET /api/apn-designations/metadata', () => {
    it('should return metadata successfully', async () => {
      const event = createMockEvent('GET', '/api/apn-designations/metadata');
      const context = createMockContext();
      
      const result = await handler(event, context);
      
      expect(result.statusCode).toBe(200);
      
      const body = JSON.parse(result.body);
      expect(body.success).toBe(true);
      expect(body.data).toHaveProperty('types');
      expect(body.data).toHaveProperty('statuses');
      expect(body.data).toHaveProperty('availableDesignations');
      expect(Array.isArray(body.data.types)).toBe(true);
      expect(Array.isArray(body.data.statuses)).toBe(true);
    });
  });

  describe('Advanced filtering and search', () => {
    it('should filter by type', async () => {
      const event = createMockEvent('GET', '/api/apn-designations', {}, undefined, { type: 'Competency' });
      const context = createMockContext();
      
      const mockItems = [
        { ...mockAPNDesignation, type: 'Competency' },
        { ...mockAPNDesignation, id: 'apn-2', type: 'Service' }
      ];
      
      mockRepository.scan.mockResolvedValue({ items: mockItems });
      
      const result = await handler(event, context);
      
      expect(result.statusCode).toBe(200);
      
      const body = JSON.parse(result.body);
      expect(body.data).toHaveLength(1);
      expect(body.data[0].type).toBe('Competency');
    });

    it('should search by name and designation', async () => {
      const event = createMockEvent('GET', '/api/apn-designations', {}, undefined, { search: 'well-architected' });
      const context = createMockContext();
      
      const mockItems = [
        { ...mockAPNDesignation, nom: 'Test APN', designation: 'AWS Well-Architected Partner' },
        { ...mockAPNDesignation, id: 'apn-2', nom: 'Another APN', designation: 'AWS Security Partner' }
      ];
      
      mockRepository.scan.mockResolvedValue({ items: mockItems });
      
      const result = await handler(event, context);
      
      expect(result.statusCode).toBe(200);
      
      const body = JSON.parse(result.body);
      expect(body.data).toHaveLength(1);
      expect(body.data[0].designation).toContain('Well-Architected');
    });
  });

  describe('Validation edge cases', () => {
    it('should validate customer reference IDs array', async () => {
      const invalidRequest = {
        ...validCreateRequest,
        customerReferenceIds: ['valid-id', '', 'another-valid-id'] // Empty string should fail
      };
      const event = createMockEvent('POST', '/api/apn-designations', {}, JSON.stringify(invalidRequest));
      const context = createMockContext();
      
      const result = await handler(event, context);
      
      expect(result.statusCode).toBe(400);
      
      const body = JSON.parse(result.body);
      expect(body.success).toBe(false);
      expect(body.error.message).toContain('ID de référence client invalide');
    });

    it('should validate maximum customer references', async () => {
      const invalidRequest = {
        ...validCreateRequest,
        customerReferenceIds: ['ref1', 'ref2', 'ref3', 'ref4', 'ref5'] // Too many references
      };
      const event = createMockEvent('POST', '/api/apn-designations', {}, JSON.stringify(invalidRequest));
      const context = createMockContext();
      
      const result = await handler(event, context);
      
      expect(result.statusCode).toBe(400);
      
      const body = JSON.parse(result.body);
      expect(body.success).toBe(false);
      expect(body.error.message).toContain('Maximum 4 références clients');
    });

    it('should validate designation availability for type', async () => {
      const invalidRequest = {
        ...validCreateRequest,
        type: 'Competency',
        designation: 'Invalid Designation for Competency'
      };
      const event = createMockEvent('POST', '/api/apn-designations', {}, JSON.stringify(invalidRequest));
      const context = createMockContext();
      
      const result = await handler(event, context);
      
      expect(result.statusCode).toBe(400);
      
      const body = JSON.parse(result.body);
      expect(body.success).toBe(false);
      expect(body.error.message).toContain('n\'est pas disponible pour le type');
    });

    it('should validate date logic', async () => {
      const invalidRequest = {
        ...validCreateRequest,
        dateObtention: '2024-06-01T00:00:00Z',
        dateRenouvellement: '2024-01-01T00:00:00Z' // Renewal before obtention
      };
      const event = createMockEvent('POST', '/api/apn-designations', {}, JSON.stringify(invalidRequest));
      const context = createMockContext();
      
      const result = await handler(event, context);
      
      expect(result.statusCode).toBe(400);
      
      const body = JSON.parse(result.body);
      expect(body.success).toBe(false);
      expect(body.error.message).toContain('doit être postérieure');
    });

    it('should require date for passed status', async () => {
      const invalidRequest = {
        ...validCreateRequest,
        statut: 'passée',
        dateObtention: undefined
      };
      const event = createMockEvent('POST', '/api/apn-designations', {}, JSON.stringify(invalidRequest));
      const context = createMockContext();
      
      const result = await handler(event, context);
      
      expect(result.statusCode).toBe(400);
      
      const body = JSON.parse(result.body);
      expect(body.success).toBe(false);
      expect(body.error.message).toContain('date d\'obtention est requise');
    });
  });

  describe('Update validation edge cases', () => {
    it('should validate type change with designation compatibility', async () => {
      const updateRequest = {
        type: 'Service',
        designation: 'AWS Well-Architected Partner' // This designation might not be available for Service type
      };
      const event = createMockEvent('PUT', '/api/apn-designations/apn-1', { id: 'apn-1' }, JSON.stringify(updateRequest));
      const context = createMockContext();
      
      mockRepository.get.mockResolvedValue(mockAPNDesignation);
      
      const result = await handler(event, context);
      
      // This should fail if the designation is not available for the new type
      expect(result.statusCode).toBe(400);
      
      const body = JSON.parse(result.body);
      expect(body.success).toBe(false);
      expect(body.error.message).toContain('n\'est pas disponible pour le type');
    });

    it('should handle empty packagedOfferingId in update', async () => {
      const updateRequest = {
        packagedOfferingId: '' // Empty string should be handled
      };
      const event = createMockEvent('PUT', '/api/apn-designations/apn-1', { id: 'apn-1' }, JSON.stringify(updateRequest));
      const context = createMockContext();
      
      mockRepository.get.mockResolvedValue(mockAPNDesignation);
      mockRepository.put.mockResolvedValue({
        ...mockAPNDesignation,
        packagedOfferingId: undefined,
        updatedAt: '2024-01-02T00:00:00Z'
      });
      
      const result = await handler(event, context);
      
      expect(result.statusCode).toBe(200);
      
      const body = JSON.parse(result.body);
      expect(body.success).toBe(true);
    });

    it('should validate duplicate name on update', async () => {
      const updateRequest = {
        nom: 'Existing APN Name'
      };
      const event = createMockEvent('PUT', '/api/apn-designations/apn-1', { id: 'apn-1' }, JSON.stringify(updateRequest));
      const context = createMockContext();
      
      mockRepository.get.mockResolvedValue(mockAPNDesignation);
      mockRepository.scan.mockResolvedValue({
        items: [
          mockAPNDesignation,
          { ...mockAPNDesignation, id: 'apn-2', nom: 'Existing APN Name' }
        ]
      });
      
      const result = await handler(event, context);
      
      expect(result.statusCode).toBe(400);
      
      const body = JSON.parse(result.body);
      expect(body.success).toBe(false);
      expect(body.error.message).toContain('Une autre désignation avec le nom');
    });
  });

  describe('Data migration compatibility', () => {
    it('should handle items without customerReferenceIds', async () => {
      const event = createMockEvent('GET', '/api/apn-designations/apn-1', { id: 'apn-1' });
      const context = createMockContext();
      
      const legacyItem = {
        ...mockAPNDesignation,
        customerReferenceIds: undefined, // Legacy item without this field
        packagedOfferingId: undefined
      };
      
      mockRepository.get.mockResolvedValue(legacyItem);
      
      const result = await handler(event, context);
      
      expect(result.statusCode).toBe(200);
      
      const body = JSON.parse(result.body);
      expect(body.success).toBe(true);
      expect(body.data.customerReferenceIds).toEqual([]);
      expect(body.data.packagedOfferingId).toBeUndefined();
    });

    it('should handle legacy items in list', async () => {
      const event = createMockEvent('GET', '/api/apn-designations');
      const context = createMockContext();
      
      const legacyItems = [
        {
          ...mockAPNDesignation,
          customerReferenceIds: undefined,
          packagedOfferingId: undefined
        }
      ];
      
      mockRepository.scan.mockResolvedValue({ items: legacyItems });
      
      const result = await handler(event, context);
      
      expect(result.statusCode).toBe(200);
      
      const body = JSON.parse(result.body);
      expect(body.success).toBe(true);
      expect(body.data[0].customerReferenceIds).toEqual([]);
    });
  });

  describe('Complex pagination scenarios', () => {
    it('should handle large page numbers', async () => {
      const event = createMockEvent('GET', '/api/apn-designations', {}, undefined, { page: '100', limit: '10' });
      const context = createMockContext();
      
      mockRepository.scan.mockResolvedValue({ items: [mockAPNDesignation] });
      
      const result = await handler(event, context);
      
      expect(result.statusCode).toBe(200);
      
      const body = JSON.parse(result.body);
      expect(body.data).toHaveLength(0); // No items on page 100
      expect(body.pagination.page).toBe(100);
      expect(body.pagination.hasNext).toBe(false);
      expect(body.pagination.hasPrevious).toBe(true);
    });
  });

  describe('Error handling edge cases', () => {
    it('should handle malformed JSON in request body', async () => {
      const event = createMockEvent('POST', '/api/apn-designations', {}, 'invalid json');
      const context = createMockContext();
      
      const result = await handler(event, context);
      
      expect(result.statusCode).toBe(400);
      
      const body = JSON.parse(result.body);
      expect(body.success).toBe(false);
      expect(body.error.message).toContain('Invalid JSON');
    });

    it('should handle repository scan errors gracefully', async () => {
      const event = createMockEvent('GET', '/api/apn-designations');
      const context = createMockContext();
      
      mockRepository.scan.mockRejectedValue(new Error('DynamoDB connection failed'));
      
      const result = await handler(event, context);
      
      expect(result.statusCode).toBe(500);
      
      const body = JSON.parse(result.body);
      expect(body.success).toBe(false);
      expect(body.error.message).toBe('An unexpected error occurred');
    });
  });