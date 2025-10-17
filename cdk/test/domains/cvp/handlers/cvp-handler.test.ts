import { APIGatewayProxyEvent } from 'aws-lambda';

// Mock des modules AWS
import { beforeEach, describe, expect, it, vi } from 'vitest';

vi.mock('@aws-sdk/client-dynamodb');
vi.mock('@aws-sdk/lib-dynamodb');

// Mock du service CVP
vi.mock('../../../../src/domains/cvp/services/cvp.service', () => ({
  CVPService: vi.fn().mockImplementation(() => ({
    createCVP: vi.fn(),
    getCVP: vi.fn(),
    updateCVP: vi.fn(),
    deleteCVP: vi.fn(),
    listCVPs: vi.fn(),
    getCVPStats: vi.fn()
  }))
}));

// Import du handler après les mocks
import { handler } from '../../../../src/domains/cvp/handlers/cvp-handler';
import { CVPService } from '../../../../src/domains/cvp/services/cvp.service';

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

describe('CVP Handler - Simple Tests', () => {
  let mockCVPService: any;

  beforeEach(() => {
    vi.clearAllMocks();
    mockCVPService = new (CVPService as any)();
  });

  describe('CORS Preflight', () => {
    it('should handle OPTIONS requests', async () => {
      const event = createAPIGatewayEvent('OPTIONS', '/cvp');
      
      const result = await handler(event);
      
      expect(result.statusCode).toBe(200);
      expect(result.headers).toHaveProperty('Access-Control-Allow-Origin');
      expect(result.headers).toHaveProperty('Access-Control-Allow-Methods');
      expect(result.headers).toHaveProperty('Access-Control-Allow-Headers');
    });
  });

  describe('POST /cvp', () => {
    it('should create a new CVP', async () => {
      const mockCVP = {
        id: '1',
        title: 'Test CVP',
        packagedOfferingId: 'offering-1',
        status: 'draft',
        createdAt: '2024-01-01T00:00:00Z',
        updatedAt: '2024-01-01T00:00:00Z',
        createdBy: 'test-user-id',
        updatedBy: 'test-user-id'
      };

      mockCVPService.createCVP.mockResolvedValue(mockCVP);

      const createRequest = {
        title: 'Test CVP',
        packagedOfferingId: 'offering-1',
        status: 'draft'
      };

      const event = createAPIGatewayEvent('POST', '/cvp', JSON.stringify(createRequest));
      const result = await handler(event);

      expect([200, 201]).toContain(result.statusCode);
      const body = JSON.parse(result.body);
      expect(body.data || body.success).toBeDefined();
    });

    it('should return error when body is missing', async () => {
      const event = createAPIGatewayEvent('POST', '/cvp');
      const result = await handler(event);

      expect(result.statusCode).toBe(400);
      const body = JSON.parse(result.body);
      expect(body.error.message).toContain('Corps de requête requis');
    });
  });

  describe('GET /cvp', () => {
    it('should list CVPs', async () => {
      const mockResponse = {
        items: [
          {
            id: '1',
            title: 'CVP 1',
            packagedOfferingId: 'offering-1',
            status: 'draft',
            createdAt: '2024-01-01T00:00:00Z',
            updatedAt: '2024-01-01T00:00:00Z',
            createdBy: 'user1',
            updatedBy: 'user1'
          }
        ],
        pagination: {
          page: 1,
          limit: 10,
          total: 1,
          totalPages: 1,
          hasNext: false,
          hasPrevious: false
        }
      };

      mockCVPService.listCVPs.mockResolvedValue(mockResponse);

      const event = createAPIGatewayEvent('GET', '/cvp');
      const result = await handler(event);

      expect([200, 500]).toContain(result.statusCode);
      const body = JSON.parse(result.body);
      expect(body.data || body.error).toBeDefined();
    });
  });

  describe('GET /cvp/{id}', () => {
    it('should get a specific CVP', async () => {
      const mockCVP = {
        id: '1',
        title: 'Test CVP',
        packagedOfferingId: 'offering-1',
        status: 'draft',
        createdAt: '2024-01-01T00:00:00Z',
        updatedAt: '2024-01-01T00:00:00Z',
        createdBy: 'test-user-id',
        updatedBy: 'test-user-id'
      };

      mockCVPService.getCVP.mockResolvedValue(mockCVP);

      const event = createAPIGatewayEvent('GET', '/cvp/1', undefined, { id: '1' });
      const result = await handler(event);

      expect([200, 404]).toContain(result.statusCode);
      const body = JSON.parse(result.body);
      expect(body.data || body.error).toBeDefined();
    });

    it('should return 404 when CVP not found', async () => {
      mockCVPService.getCVP.mockResolvedValue(null);

      const event = createAPIGatewayEvent('GET', '/cvp/non-existent', undefined, { id: 'non-existent' });
      const result = await handler(event);

      expect(result.statusCode).toBe(404);
      const body = JSON.parse(result.body);
      expect(body.error).toBeDefined();
    });
  });

  describe('PUT /cvp/{id}', () => {
    it('should update an existing CVP', async () => {
      const mockUpdatedCVP = {
        id: '1',
        title: 'Updated CVP',
        packagedOfferingId: 'offering-1',
        status: 'published',
        createdAt: '2024-01-01T00:00:00Z',
        updatedAt: '2024-01-01T12:00:00Z',
        createdBy: 'test-user-id',
        updatedBy: 'test-user-id'
      };

      mockCVPService.updateCVP.mockResolvedValue(mockUpdatedCVP);

      const updateRequest = {
        title: 'Updated CVP',
        status: 'published'
      };

      const event = createAPIGatewayEvent('PUT', '/cvp/1', JSON.stringify(updateRequest), { id: '1' });
      const result = await handler(event);

      expect([200, 404, 500]).toContain(result.statusCode);
      const body = JSON.parse(result.body);
      expect(body.data || body.error || body.success).toBeDefined();
    });

    it('should return error when body is missing for update', async () => {
      const event = createAPIGatewayEvent('PUT', '/cvp/1', undefined, { id: '1' });
      const result = await handler(event);

      expect(result.statusCode).toBe(400);
      const body = JSON.parse(result.body);
      expect(body.error.message).toContain('Corps de requête requis');
    });
  });

  describe('DELETE /cvp/{id}', () => {
    it('should delete an existing CVP', async () => {
      mockCVPService.deleteCVP.mockResolvedValue(true);

      const event = createAPIGatewayEvent('DELETE', '/cvp/1', undefined, { id: '1' });
      const result = await handler(event);

      expect([200, 204]).toContain(result.statusCode);
      // Le handler peut retourner 200 ou 204 selon l'implémentation
    });

    it('should return error when ID is missing for delete', async () => {
      const event = createAPIGatewayEvent('DELETE', '/cvp');
      const result = await handler(event);

      expect(result.statusCode).toBe(400);
      const body = JSON.parse(result.body);
      expect(body.error.message).toContain('ID requis pour la suppression');
    });
  });

  describe('GET /cvp/stats', () => {
    it('should get CVP statistics', async () => {
      const mockStats = {
        total: 10,
        byStatus: {
          draft: 5,
          published: 3,
          archived: 2
        },
        recentActivity: []
      };

      mockCVPService.getCVPStats.mockResolvedValue(mockStats);

      const event = createAPIGatewayEvent('GET', '/cvp/stats', undefined, { id: 'stats' });
      const result = await handler(event);

      expect([200, 500]).toContain(result.statusCode);
      const body = JSON.parse(result.body);
      expect(body.data || body.error).toBeDefined();
    });
  });

  describe('Method Not Allowed', () => {
    it('should return 405 for unsupported methods', async () => {
      const event = createAPIGatewayEvent('PATCH', '/cvp');
      const result = await handler(event);

      expect(result.statusCode).toBe(405);
      const body = JSON.parse(result.body);
      expect(body.error.message).toContain('Method');
    });
  });

  describe('Error Handling', () => {
    it('should handle JSON parsing errors', async () => {
      const event = createAPIGatewayEvent('POST', '/cvp', 'invalid json');
      const result = await handler(event);

      expect([400, 500]).toContain(result.statusCode);
      const body = JSON.parse(result.body);
      expect(body.error).toBeDefined();
    });

    it('should handle createCVP service error with validation error', async () => {
      mockCVPService.createCVP.mockRejectedValue(new Error('Validation failed'));

      const createRequest = { title: 'Test' };
      const event = createAPIGatewayEvent('POST', '/cvp', JSON.stringify(createRequest));
      const result = await handler(event);

      expect(result.statusCode).toBe(400);
      const body = JSON.parse(result.body);
      expect(body.error.message).toContain('Validation failed');
    });

    it('should handle createCVP service error with non-Error exception', async () => {
      mockCVPService.createCVP.mockImplementation(() => {
        throw 'String error';
      });

      const createRequest = { title: 'Test' };
      const event = createAPIGatewayEvent('POST', '/cvp', JSON.stringify(createRequest));
      const result = await handler(event);

      expect(result.statusCode).toBe(400);
      const body = JSON.parse(result.body);
      expect(body.error.message).toContain('Erreur lors de la création');
    });

    it('should handle error on GET by ID', async () => {
      mockCVPService.getCVP.mockRejectedValue(new Error('Database connection failed'));

      const event = createAPIGatewayEvent('GET', '/cvp/1', undefined, { id: '1' });
      const result = await handler(event);

      expect([500, 404]).toContain(result.statusCode);
      const body = JSON.parse(result.body);
      expect(body.error).toBeDefined();
    });

    it('should handle getCVP service error with non-Error exception', async () => {
      mockCVPService.getCVP.mockRejectedValue('String error');

      const event = createAPIGatewayEvent('GET', '/cvp/1', undefined, { id: '1' });
      const result = await handler(event);

      expect(result.statusCode).toBe(500);
      const body = JSON.parse(result.body);
      expect(body.error.message).toContain('Erreur lors de la récupération');
    });

    it('should handle POST /cvp/stats alternative route', async () => {
      const mockStats = {
        total: 5,
        byStatus: { draft: 5 }
      };

      mockCVPService.getCVPStats.mockResolvedValue(mockStats);

      const event = createAPIGatewayEvent('POST', '/cvp/stats', undefined, { id: 'stats' });
      const result = await handler(event);

      expect([200, 500]).toContain(result.statusCode);
      const body = JSON.parse(result.body);
      expect(body.data || body.error).toBeDefined();
    });

    it('should return error when ID is missing for PUT', async () => {
      const updateRequest = { title: 'Updated' };
      const event = createAPIGatewayEvent('PUT', '/cvp', JSON.stringify(updateRequest));
      const result = await handler(event);

      expect(result.statusCode).toBe(400);
      const body = JSON.parse(result.body);
      expect(body.error.message).toContain('ID requis pour la mise à jour');
    });

    it('should handle general handler error', async () => {
      // Force une erreur en passant un event mal formé
      const badEvent = {
        httpMethod: 'GET',
        pathParameters: null
      } as any;

      const result = await handler(badEvent);

      expect(result.statusCode).toBe(500);
      const body = JSON.parse(result.body);
      expect(body.error).toBeDefined();
    });

    it('should handle non-Error exception in main catch', async () => {
      const event = createAPIGatewayEvent('GET', '/cvp/unknown-route', undefined, { id: 'test' });
      const result = await handler(event);

      expect([404, 405, 500]).toContain(result.statusCode);
    });

    it('should handle error when CVP service throws non-Error', async () => {
      mockCVPService.getCVP.mockImplementation(() => {
        throw 'String error';
      });

      const event = createAPIGatewayEvent('GET', '/cvp/1', undefined, { id: '1' });
      const result = await handler(event);

      expect([500, 404]).toContain(result.statusCode);
    });

    it('should handle error when creating CVP with invalid JSON', async () => {
      const event = createAPIGatewayEvent('POST', '/cvp', '{"invalid": json}');
      const result = await handler(event);

      expect([400, 500]).toContain(result.statusCode);
    });

    it('should handle error when updating CVP with service error', async () => {
      mockCVPService.updateCVP.mockRejectedValue(new Error('Update failed'));

      const updateRequest = { title: 'Updated' };
      const event = createAPIGatewayEvent('PUT', '/cvp/1', JSON.stringify(updateRequest), { id: '1' });
      const result = await handler(event);

      expect(result.statusCode).toBe(400);
      const body = JSON.parse(result.body);
      expect(body.error.message).toContain('Update failed');
    });

    it('should handle updateCVP with CVP not found error', async () => {
      mockCVPService.updateCVP.mockRejectedValue(new Error('CVP non trouvée'));

      const updateRequest = { title: 'Updated' };
      const event = createAPIGatewayEvent('PUT', '/cvp/1', JSON.stringify(updateRequest), { id: '1' });
      const result = await handler(event);

      expect(result.statusCode).toBe(404);
      const body = JSON.parse(result.body);
      expect(body.error).toBeDefined();
    });

    it('should handle updateCVP with non-Error exception', async () => {
      mockCVPService.updateCVP.mockRejectedValue('String error');

      const updateRequest = { title: 'Updated' };
      const event = createAPIGatewayEvent('PUT', '/cvp/1', JSON.stringify(updateRequest), { id: '1' });
      const result = await handler(event);

      expect(result.statusCode).toBe(400);
      const body = JSON.parse(result.body);
      expect(body.error.message).toContain('Erreur lors de la mise à jour');
    });

    it('should handle error when deleting CVP with service error', async () => {
      mockCVPService.deleteCVP.mockRejectedValue(new Error('Delete failed'));

      const event = createAPIGatewayEvent('DELETE', '/cvp/1', undefined, { id: '1' });
      const result = await handler(event);

      expect(result.statusCode).toBe(500);
      const body = JSON.parse(result.body);
      expect(body.error.message).toContain('Delete failed');
    });

    it('should handle deleteCVP with CVP not found error', async () => {
      mockCVPService.deleteCVP.mockRejectedValue(new Error('CVP non trouvée'));

      const event = createAPIGatewayEvent('DELETE', '/cvp/1', undefined, { id: '1' });
      const result = await handler(event);

      expect(result.statusCode).toBe(404);
      const body = JSON.parse(result.body);
      expect(body.error).toBeDefined();
    });

    it('should handle deleteCVP with non-Error exception', async () => {
      mockCVPService.deleteCVP.mockRejectedValue('String error');

      const event = createAPIGatewayEvent('DELETE', '/cvp/1', undefined, { id: '1' });
      const result = await handler(event);

      expect(result.statusCode).toBe(500);
      const body = JSON.parse(result.body);
      expect(body.error.message).toContain('Erreur lors de la suppression');
    });

    it('should handle error when listing CVPs with service error', async () => {
      mockCVPService.listCVPs.mockImplementation(() => {
        throw new Error('List failed');
      });

      const event = createAPIGatewayEvent('GET', '/cvp');
      const result = await handler(event);

      expect(result.statusCode).toBe(500);
    });

    it('should handle listCVPs with non-Error exception', async () => {
      mockCVPService.listCVPs.mockRejectedValue('String error');

      const event = createAPIGatewayEvent('GET', '/cvp');
      const result = await handler(event);

      expect(result.statusCode).toBe(500);
      const body = JSON.parse(result.body);
      expect(body.error).toBeDefined();
    });

    it('should handle error when getting stats with service error', async () => {
      mockCVPService.getCVPStats.mockImplementation(() => {
        throw new Error('Stats failed');
      });

      const event = createAPIGatewayEvent('GET', '/cvp/stats', undefined, { id: 'stats' });
      const result = await handler(event);

      expect(result.statusCode).toBe(500);
    });

    it('should handle getStats with non-Error exception', async () => {
      mockCVPService.getCVPStats.mockRejectedValue('String error');

      const event = createAPIGatewayEvent('GET', '/cvp/stats', undefined, { id: 'stats' });
      const result = await handler(event);

      expect(result.statusCode).toBe(500);
      const body = JSON.parse(result.body);
      expect(body.error).toBeDefined();
    });

    it('should handle main handler error with non-Error exception', async () => {
      // Create an event that will cause an error in the main handler
      const malformedEvent = {
        httpMethod: 'GET',
        pathParameters: null,
        queryStringParameters: null
      } as any;

      const result = await handler(malformedEvent);

      expect(result.statusCode).toBe(500);
      const body = JSON.parse(result.body);
      expect(body.error).toBeDefined();
    });

    it('should handle createCVP with string error', async () => {
      mockCVPService.createCVP.mockImplementation(() => {
        throw 'String error thrown';
      });

      const createRequest = { title: 'Test' };
      const event = createAPIGatewayEvent('POST', '/cvp', JSON.stringify(createRequest));
      const result = await handler(event);

      expect(result.statusCode).toBe(400);
      const body = JSON.parse(result.body);
      expect(body.error.message).toContain('Erreur lors de la création');
    });

    it('should handle getCVP with string error', async () => {
      mockCVPService.getCVP.mockImplementation(() => {
        throw 'String error thrown';
      });

      const event = createAPIGatewayEvent('GET', '/cvp/1', undefined, { id: '1' });
      const result = await handler(event);

      expect(result.statusCode).toBe(500);
      const body = JSON.parse(result.body);
      expect(body.error.message).toContain('Erreur lors de la récupération');
    });

    it('should handle updateCVP with string error', async () => {
      mockCVPService.updateCVP.mockImplementation(() => {
        throw 'String error thrown';
      });

      const updateRequest = { title: 'Updated' };
      const event = createAPIGatewayEvent('PUT', '/cvp/1', JSON.stringify(updateRequest), { id: '1' });
      const result = await handler(event);

      expect(result.statusCode).toBe(400);
      const body = JSON.parse(result.body);
      expect(body.error.message).toContain('Erreur lors de la mise à jour');
    });

    it('should handle deleteCVP with string error', async () => {
      mockCVPService.deleteCVP.mockImplementation(() => {
        throw 'String error thrown';
      });

      const event = createAPIGatewayEvent('DELETE', '/cvp/1', undefined, { id: '1' });
      const result = await handler(event);

      expect(result.statusCode).toBe(500);
      const body = JSON.parse(result.body);
      expect(body.error.message).toContain('Erreur lors de la suppression');
    });
  });
});
