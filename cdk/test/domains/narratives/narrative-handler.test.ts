import { APIGatewayProxyEvent, APIGatewayProxyResult } from 'aws-lambda';
import { handler } from '../../../src/domains/narratives/handler';

// Mock des services
import { beforeEach, describe, expect, it, test, vi } from 'vitest';

vi.mock('../../../src/domains/narratives/services/narrative-storage.service', () => ({
  narrativeStorageService: {
    getNarrativesByBusinessPlan: vi.fn(),
    getNarrative: vi.fn(),
    getNarrativeVersions: vi.fn(),
    storeNarrative: vi.fn(),
    updateNarrative: vi.fn(),
    deleteNarrative: vi.fn()
  }
}));

vi.mock('../../../src/domains/narratives/services/bedrock.service', () => ({
  bedrockService: {
    generateText: vi.fn(),
    getAvailableModels: vi.fn(),
    getLastPrompt: vi.fn()
  }
}));

vi.mock('../../../src/domains/narratives/services/narrative-generation.service', () => ({
  narrativeGenerationService: {
    generateNarrative: vi.fn(),
    getLastPrompt: vi.fn()
  }
}));

vi.mock('../../../src/domains/narratives/services/narrative-title.service', () => ({
  NarrativeTitleService: {
    generateDisplayTitle: vi.fn(),
    generateDisplayTitleFromNarrative: vi.fn()
  }
}));

vi.mock('../../../src/domains/narratives/services/source-data.service', () => ({
  sourceDataService: {
    getSourceData: vi.fn()
  }
}));

vi.mock('../../../src/domains/narratives/services/validation.service', () => ({
  validationService: {
    validateSourceData: vi.fn()
  }
}));

describe('Narratives Handler - Unified Tests', () => {
  // Helper pour créer un événement API Gateway
  const createEvent = (
    method: string,
    path: string,
    pathParameters?: any,
    body?: any,
    queryStringParameters?: any
  ): APIGatewayProxyEvent => ({
    httpMethod: method,
    path: path,
    pathParameters: pathParameters || null,
    body: body ? JSON.stringify(body) : null,
    queryStringParameters: queryStringParameters || null,
    headers: {},
    multiValueHeaders: {},
    multiValueQueryStringParameters: null,
    isBase64Encoded: false,
    requestContext: {} as any,
    resource: '',
    stageVariables: null
  });

  // Helper pour parser les réponses
  const parseResponse = (response: APIGatewayProxyResult) => {
    return JSON.parse(response.body);
  };

  beforeEach(() => {
    vi.clearAllMocks();
    // Reset environment
    delete process.env.NODE_ENV;
  });

  describe('CORS & Path Normalization', () => {
    it('should handle OPTIONS requests for CORS preflight', async () => {
      const event = createEvent('OPTIONS', '/narratives/business-plan/test-id');
      const response = await handler(event);

      expect(response.statusCode).toBe(204);
      expect(response.headers).toHaveProperty('Access-Control-Allow-Origin', '*');
      expect(response.headers).toHaveProperty('Access-Control-Allow-Methods');
      expect(response.body).toBe('');
    });

    it('should include CORS headers in all responses', async () => {
      const event = createEvent('GET', '/narratives/business-plan/test-id', { businessPlanId: 'test-id' });
      const response = await handler(event);

      expect(response.headers).toHaveProperty('Access-Control-Allow-Origin', '*');
      expect(response.headers).toHaveProperty('Access-Control-Allow-Methods');
      expect(response.headers).toHaveProperty('Content-Type', 'application/json');
    });

    it('should handle paths with /api prefix', async () => {
      const event = createEvent('GET', '/api/narratives/business-plan/test-id', { businessPlanId: 'test-id' });
      const response = await handler(event);

      // Should process the request (not return 404 for unmatched route)
      expect(response.statusCode).not.toBe(404);
    });

    it('should handle paths without /api prefix', async () => {
      const event = createEvent('GET', '/narratives/business-plan/test-id', { businessPlanId: 'test-id' });
      const response = await handler(event);

      // Should process the request (not return 404 for unmatched route)
      expect(response.statusCode).not.toBe(404);
    });
  });

  describe('GET /narratives/business-plan/{businessPlanId}', () => {
    it('should return narratives for business plan successfully', async () => {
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
      const { NarrativeTitleService } = require('../../../src/domains/narratives/services/narrative-title.service');
      
      narrativeStorageService.getNarrativesByBusinessPlan.mockResolvedValue(mockNarratives);
      NarrativeTitleService.generateDisplayTitle.mockResolvedValue('Business Plan test-id');

      const event = createEvent('GET', '/narratives/business-plan/test-id', { businessPlanId: 'test-id' });
      const response = await handler(event);

      expect(response.statusCode).toBe(200);
      const body = parseResponse(response);
      expect(body.success).toBe(true);
      expect(body.data.narratives).toHaveLength(2);
      expect(body.data.sourceType).toBe('business-plan');
      expect(body.data.sourceName).toBe('Business Plan test-id');
      expect(body.timestamp).toBeDefined();

      expect(narrativeStorageService.getNarrativesByBusinessPlan).toHaveBeenCalledWith('test-id');
    });

    it('should return empty list when no narratives found', async () => {
      const { narrativeStorageService } = require('../../../src/domains/narratives/services/narrative-storage.service');
      narrativeStorageService.getNarrativesByBusinessPlan.mockResolvedValue([]);

      const event = createEvent('GET', '/narratives/business-plan/test-id', { businessPlanId: 'test-id' });
      const response = await handler(event);

      expect(response.statusCode).toBe(200);
      const body = parseResponse(response);
      expect(body.success).toBe(true);
      expect(body.data.narratives).toEqual([]);
      expect(body.data.sourceType).toBe('business-plan');
    });

    it('should handle table not found errors gracefully', async () => {
      const { narrativeStorageService } = require('../../../src/domains/narratives/services/narrative-storage.service');
      const tableError = new Error('ResourceNotFoundException: Table does not exist');
      narrativeStorageService.getNarrativesByBusinessPlan.mockRejectedValue(tableError);

      const event = createEvent('GET', '/narratives/business-plan/test-id', { businessPlanId: 'test-id' });
      const response = await handler(event);

      expect(response.statusCode).toBe(200);
      const body = parseResponse(response);
      expect(body.success).toBe(true);
      expect(body.data.narratives).toEqual([]);
      expect(body.data.sourceType).toBe('business-plan');
    });

    it('should handle other storage errors', async () => {
      const { narrativeStorageService } = require('../../../src/domains/narratives/services/narrative-storage.service');
      const genericError = new Error('Database connection failed');
      narrativeStorageService.getNarrativesByBusinessPlan.mockRejectedValue(genericError);

      const event = createEvent('GET', '/narratives/business-plan/test-id', { businessPlanId: 'test-id' });
      const response = await handler(event);

      expect(response.statusCode).toBe(500);
      const body = parseResponse(response);
      expect(body.success).toBe(false);
      expect(body.error).toBe('Erreur lors de la récupération des narratives');
    });

    it('should use default businessPlanId when pathParameters is missing', async () => {
      const { narrativeStorageService } = require('../../../src/domains/narratives/services/narrative-storage.service');
      narrativeStorageService.getNarrativesByBusinessPlan.mockResolvedValue([]);

      const event = createEvent('GET', '/narratives/business-plan/test-id');
      event.pathParameters = null;
      
      const response = await handler(event);

      expect(response.statusCode).toBe(200);
      expect(narrativeStorageService.getNarrativesByBusinessPlan).toHaveBeenCalledWith('unknown');
    });
  });

  describe('GET /narratives/{id}/latest', () => {
    it('should return latest version of narrative successfully', async () => {
      const mockNarrative = {
        id: 'narrative-123',
        version: 3,
        content: '# Latest Narrative Content',
        createdAt: '2024-01-03T00:00:00Z',
        createdBy: 'user-3',
        isGenerated: true,
        businessPlanId: 'bp-123'
      };

      const mockVersions = [
        { id: 'narrative-123', version: 1, createdAt: '2024-01-01T00:00:00Z', createdBy: 'user-1', isGenerated: true },
        { id: 'narrative-123', version: 2, createdAt: '2024-01-02T00:00:00Z', createdBy: 'user-2', isGenerated: false },
        { id: 'narrative-123', version: 3, createdAt: '2024-01-03T00:00:00Z', createdBy: 'user-3', isGenerated: true }
      ];

      const { narrativeStorageService } = require('../../../src/domains/narratives/services/narrative-storage.service');
      narrativeStorageService.getNarrative.mockResolvedValue(mockNarrative);
      narrativeStorageService.getNarrativeVersions.mockResolvedValue(mockVersions);

      const event = createEvent('GET', '/narratives/narrative-123/latest', { id: 'narrative-123' });
      const response = await handler(event);

      expect(response.statusCode).toBe(200);
      const body = parseResponse(response);
      expect(body.success).toBe(true);
      expect(body.data.narrative).toEqual(mockNarrative);
      expect(body.data.versions).toHaveLength(3);
      expect(body.data.sourceType).toBe('business-plan');
    });

    it('should return 404 when narrative not found', async () => {
      const { narrativeStorageService } = require('../../../src/domains/narratives/services/narrative-storage.service');
      narrativeStorageService.getNarrative.mockResolvedValue(null);

      const event = createEvent('GET', '/narratives/nonexistent/latest', { id: 'nonexistent' });
      const response = await handler(event);

      expect(response.statusCode).toBe(404);
      const body = parseResponse(response);
      expect(body.success).toBe(false);
      expect(body.error).toBe('Narrative non trouvé');
    });
  });

  describe('GET /narratives/{id}/{version}', () => {
    it('should return specific version of narrative', async () => {
      const mockNarrative = {
        id: 'narrative-123',
        version: 2,
        content: '# Version 2 Content',
        createdAt: '2024-01-02T00:00:00Z',
        createdBy: 'user-2',
        isGenerated: false,
        businessPlanId: 'bp-123'
      };

      const { narrativeStorageService } = require('../../../src/domains/narratives/services/narrative-storage.service');
      narrativeStorageService.getNarrative.mockResolvedValue(mockNarrative);
      narrativeStorageService.getNarrativeVersions.mockResolvedValue([mockNarrative]);

      const event = createEvent('GET', '/narratives/narrative-123/2', { id: 'narrative-123', version: '2' });
      const response = await handler(event);

      expect(response.statusCode).toBe(200);
      const body = parseResponse(response);
      expect(body.success).toBe(true);
      expect(body.data.narrative.version).toBe(2);
    });

    it('should handle "latest" as version parameter', async () => {
      const mockNarrative = {
        id: 'narrative-123',
        version: 3,
        content: '# Latest Content',
        createdAt: '2024-01-03T00:00:00Z',
        createdBy: 'user-3',
        isGenerated: true,
        businessPlanId: 'bp-123'
      };

      const { narrativeStorageService } = require('../../../src/domains/narratives/services/narrative-storage.service');
      narrativeStorageService.getNarrative.mockResolvedValue(mockNarrative);
      narrativeStorageService.getNarrativeVersions.mockResolvedValue([mockNarrative]);

      const event = createEvent('GET', '/narratives/narrative-123/latest', { id: 'narrative-123', version: 'latest' });
      const response = await handler(event);

      expect(response.statusCode).toBe(200);
      const body = parseResponse(response);
      expect(body.success).toBe(true);
      expect(body.data.narrative.version).toBe(3);
    });
  });

  describe('Error Handling', () => {
    it('should return 404 for unmatched routes', async () => {
      const event = createEvent('GET', '/narratives/invalid/route/structure');
      const response = await handler(event);

      expect(response.statusCode).toBe(404);
      const body = parseResponse(response);
      expect(body.success).toBe(false);
      expect(body.error).toBe('Route non trouvée');
    });

    it('should return 404 for unsupported HTTP methods on valid paths', async () => {
      const event = createEvent('PATCH', '/narratives/business-plan/test-id');
      const response = await handler(event);

      expect(response.statusCode).toBe(404);
      const body = parseResponse(response);
      expect(body.success).toBe(false);
    });

    it('should have consistent response structure', async () => {
      const { narrativeStorageService } = require('../../../src/domains/narratives/services/narrative-storage.service');
      narrativeStorageService.getNarrativesByBusinessPlan.mockResolvedValue([]);

      const event = createEvent('GET', '/narratives/business-plan/test-id', { businessPlanId: 'test-id' });
      const response = await handler(event);

      const body = parseResponse(response);
      expect(body).toHaveProperty('success');
      expect(body).toHaveProperty('data');
      expect(body).toHaveProperty('timestamp');
      expect(typeof body.timestamp).toBe('string');
    });

    it('should include timestamp in all responses', async () => {
      const { narrativeStorageService } = require('../../../src/domains/narratives/services/narrative-storage.service');
      narrativeStorageService.getNarrativesByBusinessPlan.mockResolvedValue([]);

      const event = createEvent('GET', '/narratives/business-plan/test-id', { businessPlanId: 'test-id' });
      const response = await handler(event);

      const body = parseResponse(response);
      expect(body.timestamp).toBeDefined();
      expect(new Date(body.timestamp)).toBeInstanceOf(Date);
    });
  });
});