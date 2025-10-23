import { describe, it, expect, vi, beforeEach } from 'vitest';
import { APIGatewayProxyEvent } from 'aws-lambda';
import { handler } from '../../../src/domains/narratives/handler-refactored';

// Mock des controllers
vi.mock('../../../src/domains/narratives/controllers/narrative-list.controller', () => ({
  NarrativeListController: {
    listByCvp: vi.fn(),
    listByBusinessPlan: vi.fn(),
    listBySolutionMatrix: vi.fn()
  }
}));

vi.mock('../../../src/domains/narratives/controllers/narrative-crud.controller', () => ({
  NarrativeCrudController: {
    getLatest: vi.fn(),
    getVersion: vi.fn(),
    update: vi.fn(),
    delete: vi.fn()
  }
}));

vi.mock('../../../src/domains/narratives/controllers/generate-narrative.controller', () => ({
  GenerateNarrativeController: {
    generate: vi.fn()
  }
}));

vi.mock('../../../src/domains/narratives/controllers/narrative-metadata.controller', () => ({
  NarrativeMetadataController: {
    getPrompt: vi.fn(),
    getModels: vi.fn(),
    getTest: vi.fn()
  }
}));

describe('Handler Refactored', () => {
  const mockEvent = (path: string, method: string, pathParameters?: Record<string, string>): APIGatewayProxyEvent => ({
    path,
    httpMethod: method,
    pathParameters: pathParameters || null,
    headers: {},
    body: null,
    isBase64Encoded: false,
    queryStringParameters: null,
    multiValueQueryStringParameters: null,
    multiValueHeaders: {},
    stageVariables: null,
    requestContext: {} as any,
    resource: ''
  });

  const mockSuccessResponse = {
    statusCode: 200,
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ success: true })
  };

  beforeEach(() => {
    vi.clearAllMocks();
  });

  describe('OPTIONS requests', () => {
    it('should handle OPTIONS requests with CORS headers', async () => {
      const event = mockEvent('/narratives/test', 'OPTIONS');
      const result = await handler(event);

      expect(result.statusCode).toBe(204);
      expect(result.headers).toHaveProperty('Access-Control-Allow-Origin', '*');
      expect(result.headers).toHaveProperty('Access-Control-Allow-Methods');
      expect(result.body).toBe('');
    });

    it('should handle OPTIONS with /api prefix', async () => {
      const event = mockEvent('/api/narratives/test', 'OPTIONS');
      const result = await handler(event);

      expect(result.statusCode).toBe(204);
    });
  });

  describe('Path normalization', () => {
    it('should normalize paths with /api prefix', async () => {
      const { NarrativeMetadataController } = await import('../../../src/domains/narratives/controllers/narrative-metadata.controller');
      vi.mocked(NarrativeMetadataController.getTest).mockResolvedValue(mockSuccessResponse);

      const event = mockEvent('/api/narratives/test', 'GET');
      await handler(event);

      expect(NarrativeMetadataController.getTest).toHaveBeenCalled();
    });

    it('should handle paths without /api prefix', async () => {
      const { NarrativeMetadataController } = await import('../../../src/domains/narratives/controllers/narrative-metadata.controller');
      vi.mocked(NarrativeMetadataController.getTest).mockResolvedValue(mockSuccessResponse);

      const event = mockEvent('/narratives/test', 'GET');
      await handler(event);

      expect(NarrativeMetadataController.getTest).toHaveBeenCalled();
    });
  });

  describe('List routes', () => {
    it('should route GET /narratives/cvp/{cvpId} to NarrativeListController.listByCvp', async () => {
      const { NarrativeListController } = await import('../../../src/domains/narratives/controllers/narrative-list.controller');
      vi.mocked(NarrativeListController.listByCvp).mockResolvedValue(mockSuccessResponse);

      const event = mockEvent('/narratives/cvp/cvp-123', 'GET', { cvpId: 'cvp-123' });
      await handler(event);

      expect(NarrativeListController.listByCvp).toHaveBeenCalledWith(event);
    });

    it('should route GET /narratives/business-plan/{businessPlanId} to NarrativeListController.listByBusinessPlan', async () => {
      const { NarrativeListController } = await import('../../../src/domains/narratives/controllers/narrative-list.controller');
      vi.mocked(NarrativeListController.listByBusinessPlan).mockResolvedValue(mockSuccessResponse);

      const event = mockEvent('/narratives/business-plan/bp-123', 'GET', { businessPlanId: 'bp-123' });
      await handler(event);

      expect(NarrativeListController.listByBusinessPlan).toHaveBeenCalledWith(event);
    });

    it('should route GET /narratives/solution-matrix/{solutionMatrixId} to NarrativeListController.listBySolutionMatrix', async () => {
      const { NarrativeListController } = await import('../../../src/domains/narratives/controllers/narrative-list.controller');
      vi.mocked(NarrativeListController.listBySolutionMatrix).mockResolvedValue(mockSuccessResponse);

      const event = mockEvent('/narratives/solution-matrix/sm-123', 'GET', { solutionMatrixId: 'sm-123' });
      await handler(event);

      expect(NarrativeListController.listBySolutionMatrix).toHaveBeenCalledWith(event);
    });
  });

  describe('CRUD routes', () => {
    it('should route GET /narratives/{id}/latest to NarrativeCrudController.getLatest', async () => {
      const { NarrativeCrudController } = await import('../../../src/domains/narratives/controllers/narrative-crud.controller');
      vi.mocked(NarrativeCrudController.getLatest).mockResolvedValue(mockSuccessResponse);

      const event = mockEvent('/narratives/narrative-123/latest', 'GET', { id: 'narrative-123' });
      await handler(event);

      expect(NarrativeCrudController.getLatest).toHaveBeenCalledWith(event);
    });

    it('should route GET /narratives/{id}/{version} to NarrativeCrudController.getVersion', async () => {
      const { NarrativeCrudController } = await import('../../../src/domains/narratives/controllers/narrative-crud.controller');
      vi.mocked(NarrativeCrudController.getVersion).mockResolvedValue(mockSuccessResponse);

      const event = mockEvent('/narratives/narrative-123/1', 'GET', { id: 'narrative-123', version: '1' });
      await handler(event);

      expect(NarrativeCrudController.getVersion).toHaveBeenCalledWith(event);
    });

    it('should route PUT /narratives/{id} to NarrativeCrudController.update', async () => {
      const { NarrativeCrudController } = await import('../../../src/domains/narratives/controllers/narrative-crud.controller');
      vi.mocked(NarrativeCrudController.update).mockResolvedValue(mockSuccessResponse);

      const event = mockEvent('/narratives/narrative-123', 'PUT', { id: 'narrative-123' });
      await handler(event);

      expect(NarrativeCrudController.update).toHaveBeenCalledWith(event);
    });

    it('should route DELETE /narratives/{id} to NarrativeCrudController.delete', async () => {
      const { NarrativeCrudController } = await import('../../../src/domains/narratives/controllers/narrative-crud.controller');
      vi.mocked(NarrativeCrudController.delete).mockResolvedValue(mockSuccessResponse);

      const event = mockEvent('/narratives/narrative-123', 'DELETE', { id: 'narrative-123' });
      await handler(event);

      expect(NarrativeCrudController.delete).toHaveBeenCalledWith(event);
    });
  });

  describe('Generate route', () => {
    it('should route POST /narratives/generate to GenerateNarrativeController.generate', async () => {
      const { GenerateNarrativeController } = await import('../../../src/domains/narratives/controllers/generate-narrative.controller');
      vi.mocked(GenerateNarrativeController.generate).mockResolvedValue(mockSuccessResponse);

      const event = mockEvent('/narratives/generate', 'POST');
      await handler(event);

      expect(GenerateNarrativeController.generate).toHaveBeenCalledWith(event);
    });
  });

  describe('Metadata routes', () => {
    it('should route GET /narratives/prompt to NarrativeMetadataController.getPrompt', async () => {
      const { NarrativeMetadataController } = await import('../../../src/domains/narratives/controllers/narrative-metadata.controller');
      vi.mocked(NarrativeMetadataController.getPrompt).mockResolvedValue(mockSuccessResponse);

      const event = mockEvent('/narratives/prompt', 'GET');
      await handler(event);

      expect(NarrativeMetadataController.getPrompt).toHaveBeenCalledWith(event);
    });

    it('should route GET /narratives/models to NarrativeMetadataController.getModels', async () => {
      const { NarrativeMetadataController } = await import('../../../src/domains/narratives/controllers/narrative-metadata.controller');
      vi.mocked(NarrativeMetadataController.getModels).mockResolvedValue(mockSuccessResponse);

      const event = mockEvent('/narratives/models', 'GET');
      await handler(event);

      expect(NarrativeMetadataController.getModels).toHaveBeenCalledWith(event);
    });

    it('should route GET /narratives/test to NarrativeMetadataController.getTest', async () => {
      const { NarrativeMetadataController } = await import('../../../src/domains/narratives/controllers/narrative-metadata.controller');
      vi.mocked(NarrativeMetadataController.getTest).mockResolvedValue(mockSuccessResponse);

      const event = mockEvent('/narratives/test', 'GET');
      await handler(event);

      expect(NarrativeMetadataController.getTest).toHaveBeenCalledWith(event);
    });
  });

  describe('404 handling', () => {
    it('should return 404 for unknown routes', async () => {
      const event = mockEvent('/narratives/unknown-route', 'GET');
      const result = await handler(event);

      expect(result.statusCode).toBe(404);
      const body = JSON.parse(result.body);
      expect(body.success).toBe(false);
      expect(body.error).toBe('Route non trouvée');
      expect(body.path).toBe('/narratives/unknown-route');
    });

    it('should return 404 for unsupported HTTP methods', async () => {
      const event = mockEvent('/narratives/test', 'PATCH');
      const result = await handler(event);

      expect(result.statusCode).toBe(404);
      const body = JSON.parse(result.body);
      expect(body.method).toBe('PATCH');
    });
  });

  describe('Error handling', () => {
    it('should handle controller errors gracefully', async () => {
      const { NarrativeMetadataController } = await import('../../../src/domains/narratives/controllers/narrative-metadata.controller');
      vi.mocked(NarrativeMetadataController.getTest).mockRejectedValue(new Error('Controller error'));

      const event = mockEvent('/narratives/test', 'GET');
      const result = await handler(event);

      expect(result.statusCode).toBe(500);
      const body = JSON.parse(result.body);
      expect(body.success).toBe(false);
      expect(body.error).toBe('Erreur interne du serveur');
      expect(body.message).toBe('Controller error');
    });

    it('should handle non-Error exceptions', async () => {
      const { NarrativeMetadataController } = await import('../../../src/domains/narratives/controllers/narrative-metadata.controller');
      vi.mocked(NarrativeMetadataController.getTest).mockRejectedValue('String error');

      const event = mockEvent('/narratives/test', 'GET');
      const result = await handler(event);

      expect(result.statusCode).toBe(500);
      const body = JSON.parse(result.body);
      expect(body.message).toBe('Erreur inconnue');
    });
  });

  describe('CORS headers', () => {
    it('should include CORS headers in all responses', async () => {
      const event = mockEvent('/narratives/unknown', 'GET');
      const result = await handler(event);

      expect(result.headers).toHaveProperty('Access-Control-Allow-Origin', '*');
      expect(result.headers).toHaveProperty('Access-Control-Allow-Methods');
      expect(result.headers).toHaveProperty('Access-Control-Allow-Headers');
    });
  });
});
