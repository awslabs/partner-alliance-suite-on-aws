import { APIGatewayProxyEvent, APIGatewayProxyResult } from 'aws-lambda';
import { handler } from '../../../src/domains/narratives/handler';

// Mock des services
jest.mock('../../../src/domains/narratives/services/narrative-storage.service', () => ({
  narrativeStorageService: {
    getNarrativesBySolutionMatrix: jest.fn(),
    getNarrativesByCvp: jest.fn(),
    getNarrativeById: jest.fn(),
    saveNarrative: jest.fn(),
    deleteNarrative: jest.fn()
  }
}));

jest.mock('../../../src/domains/narratives/services/narrative-generation.service', () => ({
  narrativeGenerationService: {
    generateNarrative: jest.fn()
  }
}));

jest.mock('../../../src/domains/narratives/services/source-data.service', () => ({
  sourceDataService: {
    getSourceData: jest.fn()
  }
}));

jest.mock('../../../src/domains/narratives/services/validation.service', () => ({
  validationService: {
    validateSourceData: jest.fn()
  }
}));

jest.mock('../../../src/domains/narratives/services/bedrock.service', () => ({
  bedrockService: {
    generateText: jest.fn()
  }
}));

describe('Narratives Handler - Simple Tests', () => {
  // Helper pour créer un événement API Gateway
  const createEvent = (
    httpMethod: string,
    path: string,
    pathParameters: Record<string, string> = {},
    body: string | null = null
  ): APIGatewayProxyEvent => ({
    httpMethod,
    path,
    pathParameters,
    body,
    headers: {},
    multiValueHeaders: {},
    queryStringParameters: null,
    multiValueQueryStringParameters: null,
    requestContext: {} as any,
    stageVariables: null,
    isBase64Encoded: false,
    resource: ''
  });

  // Helper pour parser la réponse
  const parseResponse = (response: APIGatewayProxyResult) => {
    return JSON.parse(response.body);
  };

  beforeEach(() => {
    jest.clearAllMocks();
  });

  describe('CORS handling', () => {
    it('should handle OPTIONS requests for CORS preflight', async () => {
      const event = createEvent('OPTIONS', '/narratives/solution-matrix/test-id');
      const response = await handler(event);

      expect(response.statusCode).toBe(204);
      expect(response.body).toBe('');
      expect(response.headers!['Access-Control-Allow-Origin']).toBe('*');
      expect(response.headers!['Access-Control-Allow-Methods']).toBe('GET, POST, PUT, DELETE, OPTIONS');
      expect(response.headers!['Access-Control-Allow-Headers']).toBe('Content-Type, Authorization');
    });

    it('should include CORS headers in all responses', async () => {
      const event = createEvent('GET', '/narratives/solution-matrix/test-id', { solutionMatrixId: 'test-id' });
      const response = await handler(event);

      expect(response.headers!['Access-Control-Allow-Origin']).toBe('*');
      expect(response.headers!['Access-Control-Allow-Methods']).toBe('GET, POST, PUT, DELETE, OPTIONS');
      expect(response.headers!['Access-Control-Allow-Headers']).toBe('Content-Type, Authorization');
      expect(response.headers!['Content-Type']).toBe('application/json');
    });
  });

  describe('Path normalization', () => {
    it('should handle paths with /api prefix', async () => {
      const event = createEvent('GET', '/api/narratives/solution-matrix/test-id', { solutionMatrixId: 'test-id' });
      const response = await handler(event);

      // Should process the request (not return 404 for unmatched route)
      expect(response.statusCode).not.toBe(404);
    });

    it('should handle paths without /api prefix', async () => {
      const event = createEvent('GET', '/narratives/solution-matrix/test-id', { solutionMatrixId: 'test-id' });
      const response = await handler(event);

      // Should process the request (not return 404 for unmatched route)
      expect(response.statusCode).not.toBe(404);
    });
  });

  describe('GET /narratives/solution-matrix/{solutionMatrixId}', () => {
    it('should return narratives for solution matrix successfully', async () => {
      const mockNarratives = [
        {
          id: 'narrative-1',
          version: 1,
          createdAt: '2024-01-01T00:00:00Z',
          createdBy: 'user-1',
          isGenerated: true
        },
        {
          id: 'narrative-2',
          version: 2,
          createdAt: '2024-01-02T00:00:00Z',
          createdBy: 'user-2',
          isGenerated: false
        }
      ];

      const { narrativeStorageService } = require('../../../src/domains/narratives/services/narrative-storage.service');
      narrativeStorageService.getNarrativesBySolutionMatrix.mockResolvedValue(mockNarratives);

      const event = createEvent('GET', '/narratives/solution-matrix/test-id', { solutionMatrixId: 'test-id' });
      const response = await handler(event);

      expect(response.statusCode).toBe(200);
      const body = parseResponse(response);
      expect(body.success).toBe(true);
      expect(body.data.narratives).toHaveLength(2);
      expect(body.data.sourceType).toBe('solution-matrix');
      expect(body.data.sourceName).toBe('Solution Matrix test-id');
      expect(body.timestamp).toBeDefined();

      expect(narrativeStorageService.getNarrativesBySolutionMatrix).toHaveBeenCalledWith('test-id');
    });

    it('should return empty list when table does not exist', async () => {
      const { narrativeStorageService } = require('../../../src/domains/narratives/services/narrative-storage.service');
      const tableError = new Error('ResourceNotFoundException: Table does not exist');
      narrativeStorageService.getNarrativesBySolutionMatrix.mockRejectedValue(tableError);

      const event = createEvent('GET', '/narratives/solution-matrix/test-id', { solutionMatrixId: 'test-id' });
      const response = await handler(event);

      expect(response.statusCode).toBe(200);
      const body = parseResponse(response);
      expect(body.success).toBe(true);
      expect(body.data.narratives).toEqual([]);
      expect(body.data.sourceType).toBe('solution-matrix');
    });

    it('should handle other storage errors gracefully', async () => {
      const { narrativeStorageService } = require('../../../src/domains/narratives/services/narrative-storage.service');
      const genericError = new Error('Database connection failed');
      narrativeStorageService.getNarrativesBySolutionMatrix.mockRejectedValue(genericError);

      const event = createEvent('GET', '/narratives/solution-matrix/test-id', { solutionMatrixId: 'test-id' });
      const response = await handler(event);

      expect(response.statusCode).toBe(500);
      const body = parseResponse(response);
      expect(body.success).toBe(false);
      expect(body.error).toBe('Erreur lors de la récupération des narratives');
      expect(body.message).toBe('Database connection failed');
    });

    it('should use default solutionMatrixId when pathParameters is missing', async () => {
      const { narrativeStorageService } = require('../../../src/domains/narratives/services/narrative-storage.service');
      narrativeStorageService.getNarrativesBySolutionMatrix.mockResolvedValue([]);

      const event = createEvent('GET', '/narratives/solution-matrix/test-id');
      // Explicitly set pathParameters to null
      event.pathParameters = null;
      
      const response = await handler(event);

      expect(response.statusCode).toBe(200);
      expect(narrativeStorageService.getNarrativesBySolutionMatrix).toHaveBeenCalledWith('unknown');
    });
  });

  describe('GET /narratives/cvp/{cvpId}', () => {
    it('should return narratives for CVP successfully', async () => {
      const mockNarratives = [
        {
          id: 'narrative-cvp-1',
          version: 1,
          createdAt: '2024-01-01T00:00:00Z',
          createdBy: 'user-1',
          isGenerated: true
        }
      ];

      const { narrativeStorageService } = require('../../../src/domains/narratives/services/narrative-storage.service');
      narrativeStorageService.getNarrativesByCvp.mockResolvedValue(mockNarratives);

      const event = createEvent('GET', '/narratives/cvp/cvp-123', { cvpId: 'cvp-123' });
      const response = await handler(event);

      expect(response.statusCode).toBe(200);
      const body = parseResponse(response);
      expect(body.success).toBe(true);
      expect(body.data.narratives).toHaveLength(1);
      expect(body.data.sourceType).toBe('cvp');
      expect(body.data.sourceName).toBe('CVP cvp-123');

      expect(narrativeStorageService.getNarrativesByCvp).toHaveBeenCalledWith('cvp-123');
    });

    it('should handle CVP storage errors', async () => {
      const { narrativeStorageService } = require('../../../src/domains/narratives/services/narrative-storage.service');
      const error = new Error('CVP not found');
      narrativeStorageService.getNarrativesByCvp.mockRejectedValue(error);

      const event = createEvent('GET', '/narratives/cvp/cvp-123', { cvpId: 'cvp-123' });
      const response = await handler(event);

      expect(response.statusCode).toBe(500);
      const body = parseResponse(response);
      expect(body.success).toBe(false);
      expect(body.error).toBe('Erreur lors de la récupération des narratives');
    });

    it('should use default cvpId when pathParameters is missing', async () => {
      const { narrativeStorageService } = require('../../../src/domains/narratives/services/narrative-storage.service');
      narrativeStorageService.getNarrativesByCvp.mockResolvedValue([]);

      const event = createEvent('GET', '/narratives/cvp/cvp-123');
      event.pathParameters = null;
      
      const response = await handler(event);

      expect(response.statusCode).toBe(200);
      expect(narrativeStorageService.getNarrativesByCvp).toHaveBeenCalledWith('unknown');
    });
  });

  describe('Unmatched routes', () => {
    it('should return 404 for unmatched routes', async () => {
      const event = createEvent('GET', '/narratives/invalid/route/structure');
      const response = await handler(event);

      expect(response.statusCode).toBe(404);
      const body = parseResponse(response);
      expect(body.success).toBe(false);
      expect(body.error).toBe('Route non trouvée');
    });

    it('should return 404 for unsupported HTTP methods on valid paths', async () => {
      const event = createEvent('PATCH', '/narratives/solution-matrix/test-id');
      const response = await handler(event);

      expect(response.statusCode).toBe(404);
      const body = parseResponse(response);
      expect(body.success).toBe(false);
      expect(body.error).toBe('Route non trouvée');
    });
  });

  describe('Response structure', () => {
    it('should have consistent success response structure', async () => {
      const { narrativeStorageService } = require('../../../src/domains/narratives/services/narrative-storage.service');
      narrativeStorageService.getNarrativesBySolutionMatrix.mockResolvedValue([]);

      const event = createEvent('GET', '/narratives/solution-matrix/test-id', { solutionMatrixId: 'test-id' });
      const response = await handler(event);

      const body = parseResponse(response);
      expect(body).toHaveProperty('success');
      expect(body).toHaveProperty('data');
      expect(body).toHaveProperty('timestamp');
      expect(typeof body.timestamp).toBe('string');
    });

    it('should have consistent error response structure', async () => {
      const { narrativeStorageService } = require('../../../src/domains/narratives/services/narrative-storage.service');
      narrativeStorageService.getNarrativesBySolutionMatrix.mockRejectedValue(new Error('Test error'));

      const event = createEvent('GET', '/narratives/solution-matrix/test-id', { solutionMatrixId: 'test-id' });
      const response = await handler(event);

      const body = parseResponse(response);
      expect(body).toHaveProperty('success', false);
      expect(body).toHaveProperty('error');
      expect(body).toHaveProperty('message');
      expect(body).toHaveProperty('timestamp');
    });
  });

  describe('Route matching', () => {
    it('should match solution-matrix route with valid ID format', async () => {
      const { narrativeStorageService } = require('../../../src/domains/narratives/services/narrative-storage.service');
      narrativeStorageService.getNarrativesBySolutionMatrix.mockResolvedValue([]);

      const validIds = ['test-id', 'solution123', 'matrix-456'];
      
      for (const id of validIds) {
        const event = createEvent('GET', `/narratives/solution-matrix/${id}`, { solutionMatrixId: id });
        const response = await handler(event);
        
        expect(response.statusCode).toBe(200);
        expect(narrativeStorageService.getNarrativesBySolutionMatrix).toHaveBeenCalledWith(id);
      }
    });

    it('should match CVP route with valid ID format', async () => {
      const { narrativeStorageService } = require('../../../src/domains/narratives/services/narrative-storage.service');
      narrativeStorageService.getNarrativesByCvp.mockResolvedValue([]);

      const validIds = ['cvp-123', 'cvp456', 'test-cvp'];
      
      for (const id of validIds) {
        const event = createEvent('GET', `/narratives/cvp/${id}`, { cvpId: id });
        const response = await handler(event);
        
        expect(response.statusCode).toBe(200);
        expect(narrativeStorageService.getNarrativesByCvp).toHaveBeenCalledWith(id);
      }
    });
  });

  describe('Error handling', () => {
    it('should handle unexpected errors gracefully', async () => {
      const { narrativeStorageService } = require('../../../src/domains/narratives/services/narrative-storage.service');
      // Simulate an unexpected error that's not an Error instance
      narrativeStorageService.getNarrativesBySolutionMatrix.mockRejectedValue('Unexpected error');

      const event = createEvent('GET', '/narratives/solution-matrix/test-id', { solutionMatrixId: 'test-id' });
      const response = await handler(event);

      expect(response.statusCode).toBe(500);
      const body = parseResponse(response);
      expect(body.success).toBe(false);
      expect(body.error).toBe('Erreur lors de la récupération des narratives');
      expect(body.message).toBe('Erreur technique inconnue');
    });

    it('should handle table-related errors specifically', async () => {
      const { narrativeStorageService } = require('../../../src/domains/narratives/services/narrative-storage.service');
      const tableError = new Error('Table narratives does not exist');
      narrativeStorageService.getNarrativesBySolutionMatrix.mockRejectedValue(tableError);

      const event = createEvent('GET', '/narratives/solution-matrix/test-id', { solutionMatrixId: 'test-id' });
      const response = await handler(event);

      expect(response.statusCode).toBe(200);
      const body = parseResponse(response);
      expect(body.success).toBe(true);
      expect(body.data.narratives).toEqual([]);
    });
  });
});