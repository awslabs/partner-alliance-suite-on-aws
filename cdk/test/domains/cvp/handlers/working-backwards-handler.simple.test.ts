import { APIGatewayProxyEvent, APIGatewayProxyResult } from 'aws-lambda';
import { describe, expect, it, test, vi } from 'vitest';
import {
  workingBackwardsAnalysisHandler,
  workingBackwardsPostItHandler,
  workingBackwardsPostItActionHandler
} from '../../../../src/domains/cvp/handlers/working-backwards-handler';

// Mock du service avec une approche plus simple
vi.mock('../../../../src/domains/cvp/services/working-backwards.service', () => {
  return {
    WorkingBackwardsService: vi.fn().mockImplementation(() => ({
      getAnalysisById: vi.fn(),
      getAnalysisByCvpId: vi.fn(),
      createAnalysis: vi.fn(),
      updateAnalysis: vi.fn(),
      deleteAnalysis: vi.fn(),
      getPostItById: vi.fn(),
      getPostItsByAnalysisId: vi.fn(),
      createPostIt: vi.fn(),
      updatePostIt: vi.fn(),
      deletePostIt: vi.fn(),
      voteForPostIt: vi.fn(),
      unvoteForPostIt: vi.fn()
    }))
  };
});

describe('Working Backwards Handlers - Simple Tests', () => {
  // Helper pour créer un événement API Gateway
  const createEvent = (
    httpMethod: string,
    pathParameters: Record<string, string> = {},
    queryStringParameters: Record<string, string> = {},
    body: string | null = null,
    userId: string | undefined = undefined
  ): APIGatewayProxyEvent => ({
    httpMethod,
    pathParameters,
    queryStringParameters,
    body,
    requestContext: {
      authorizer: userId ? { claims: { sub: userId } } : undefined
    } as any,
    headers: {},
    multiValueHeaders: {},
    isBase64Encoded: false,
    path: '',
    resource: '',
    stageVariables: null,
    multiValueQueryStringParameters: null
  });

  // Helper pour parser la réponse
  const parseResponse = (response: APIGatewayProxyResult) => {
    return JSON.parse(response.body);
  };

  describe('workingBackwardsAnalysisHandler', () => {
    it('should return 400 when neither ID nor cvpId provided for GET', async () => {
      const event = createEvent('GET');
      const response = await workingBackwardsAnalysisHandler(event);

      expect(response.statusCode).toBe(400);
      const body = parseResponse(response);
      expect(body.success).toBe(false);
      expect(body.error).toBe('ID ou cvpId requis');
    });

    it('should return 400 when body is missing for POST', async () => {
      const event = createEvent('POST');
      const response = await workingBackwardsAnalysisHandler(event);

      expect(response.statusCode).toBe(400);
      const body = parseResponse(response);
      expect(body.success).toBe(false);
      expect(body.error).toBe('Corps de requête requis');
    });

    it('should return 400 when cvpId is missing for POST', async () => {
      const createRequest = { title: 'New Analysis' };
      const event = createEvent('POST', {}, {}, JSON.stringify(createRequest));
      const response = await workingBackwardsAnalysisHandler(event);

      expect(response.statusCode).toBe(400);
      const body = parseResponse(response);
      expect(body.success).toBe(false);
      expect(body.error).toBe('cvpId et title sont requis');
    });

    it('should return 400 when title is missing for POST', async () => {
      const createRequest = { cvpId: 'cvp-1' };
      const event = createEvent('POST', {}, {}, JSON.stringify(createRequest));
      const response = await workingBackwardsAnalysisHandler(event);

      expect(response.statusCode).toBe(400);
      const body = parseResponse(response);
      expect(body.success).toBe(false);
      expect(body.error).toBe('cvpId et title sont requis');
    });

    it('should return 400 when ID is missing for PUT', async () => {
      const event = createEvent('PUT', {}, {}, JSON.stringify({ title: 'Updated' }));
      const response = await workingBackwardsAnalysisHandler(event);

      expect(response.statusCode).toBe(400);
      const body = parseResponse(response);
      expect(body.success).toBe(false);
      expect(body.error).toBe('ID requis');
    });

    it('should return 400 when body is missing for PUT', async () => {
      const event = createEvent('PUT', { id: 'analysis-1' });
      const response = await workingBackwardsAnalysisHandler(event);

      expect(response.statusCode).toBe(400);
      const body = parseResponse(response);
      expect(body.success).toBe(false);
      expect(body.error).toBe('Corps de requête requis');
    });

    it('should return 400 when ID is missing for DELETE', async () => {
      const event = createEvent('DELETE');
      const response = await workingBackwardsAnalysisHandler(event);

      expect(response.statusCode).toBe(400);
      const body = parseResponse(response);
      expect(body.success).toBe(false);
      expect(body.error).toBe('ID requis');
    });

    it('should return 405 for unsupported methods', async () => {
      const event = createEvent('PATCH');
      const response = await workingBackwardsAnalysisHandler(event);

      expect(response.statusCode).toBe(405);
      const body = parseResponse(response);
      expect(body.success).toBe(false);
      expect(body.error).toBe('Méthode non autorisée');
    });
  });

  describe('workingBackwardsPostItHandler', () => {
    it('should return 400 when neither ID nor analysisId provided for GET', async () => {
      const event = createEvent('GET');
      const response = await workingBackwardsPostItHandler(event);

      expect(response.statusCode).toBe(400);
      const body = parseResponse(response);
      expect(body.success).toBe(false);
      expect(body.error).toBe('ID ou analysisId requis');
    });

    it('should return 400 when body is missing for POST', async () => {
      const event = createEvent('POST');
      const response = await workingBackwardsPostItHandler(event);

      expect(response.statusCode).toBe(400);
      const body = parseResponse(response);
      expect(body.success).toBe(false);
      expect(body.error).toBe('Corps de requête requis');
    });

    it('should return 400 when analysisId is missing for POST', async () => {
      const createRequest = { content: 'Content', question: 'customer' };
      const event = createEvent('POST', {}, {}, JSON.stringify(createRequest));
      const response = await workingBackwardsPostItHandler(event);

      expect(response.statusCode).toBe(400);
      const body = parseResponse(response);
      expect(body.success).toBe(false);
      expect(body.error).toBe('analysisId, content et question sont requis');
    });

    it('should return 400 when content is missing for POST', async () => {
      const createRequest = { analysisId: 'analysis-1', question: 'customer' };
      const event = createEvent('POST', {}, {}, JSON.stringify(createRequest));
      const response = await workingBackwardsPostItHandler(event);

      expect(response.statusCode).toBe(400);
      const body = parseResponse(response);
      expect(body.success).toBe(false);
      expect(body.error).toBe('analysisId, content et question sont requis');
    });

    it('should return 400 when question is missing for POST', async () => {
      const createRequest = { analysisId: 'analysis-1', content: 'Content' };
      const event = createEvent('POST', {}, {}, JSON.stringify(createRequest));
      const response = await workingBackwardsPostItHandler(event);

      expect(response.statusCode).toBe(400);
      const body = parseResponse(response);
      expect(body.success).toBe(false);
      expect(body.error).toBe('analysisId, content et question sont requis');
    });

    it('should return 400 when ID is missing for PUT', async () => {
      const event = createEvent('PUT', {}, {}, JSON.stringify({ content: 'Updated' }));
      const response = await workingBackwardsPostItHandler(event);

      expect(response.statusCode).toBe(400);
      const body = parseResponse(response);
      expect(body.success).toBe(false);
      expect(body.error).toBe('ID requis');
    });

    it('should return 400 when body is missing for PUT', async () => {
      const event = createEvent('PUT', { id: 'postit-1' });
      const response = await workingBackwardsPostItHandler(event);

      expect(response.statusCode).toBe(400);
      const body = parseResponse(response);
      expect(body.success).toBe(false);
      expect(body.error).toBe('Corps de requête requis');
    });

    it('should handle JSON parsing errors for PUT', async () => {
      const event = createEvent('PUT', { id: 'postit-1' }, {}, 'invalid json');
      const response = await workingBackwardsPostItHandler(event);

      expect(response.statusCode).toBe(400);
      const body = parseResponse(response);
      expect(body.success).toBe(false);
      expect(body.error).toBe('Format JSON invalide');
    });

    it('should return 400 when ID is missing for DELETE', async () => {
      const event = createEvent('DELETE');
      const response = await workingBackwardsPostItHandler(event);

      expect(response.statusCode).toBe(400);
      const body = parseResponse(response);
      expect(body.success).toBe(false);
      expect(body.error).toBe('ID requis');
    });

    it('should return 405 for unsupported methods', async () => {
      const event = createEvent('PATCH');
      const response = await workingBackwardsPostItHandler(event);

      expect(response.statusCode).toBe(405);
      const body = parseResponse(response);
      expect(body.success).toBe(false);
      expect(body.error).toBe('Méthode non autorisée');
    });
  });

  describe('workingBackwardsPostItActionHandler', () => {
    it('should return 400 for invalid action', async () => {
      const event = createEvent('POST', { id: 'postit-1', action: 'invalid' });
      const response = await workingBackwardsPostItActionHandler(event);

      expect(response.statusCode).toBe(400);
      const body = parseResponse(response);
      expect(body.success).toBe(false);
      expect(body.error).toBe('Action non reconnue. Utilisez "vote" ou "unvote"');
    });

    it('should return 400 when post-it ID is missing', async () => {
      const event = createEvent('POST', { action: 'vote' });
      const response = await workingBackwardsPostItActionHandler(event);

      expect(response.statusCode).toBe(400);
      const body = parseResponse(response);
      expect(body.success).toBe(false);
      expect(body.error).toBe('ID du post-it requis');
    });

    it('should return 405 for non-POST methods', async () => {
      const event = createEvent('GET', { id: 'postit-1', action: 'vote' });
      const response = await workingBackwardsPostItActionHandler(event);

      expect(response.statusCode).toBe(405);
      const body = parseResponse(response);
      expect(body.success).toBe(false);
      expect(body.error).toBe('Seule la méthode POST est autorisée');
    });
  });

  describe('Response structure', () => {
    it('should include proper CORS headers', async () => {
      const event = createEvent('GET');
      const response = await workingBackwardsAnalysisHandler(event);

      expect(response.headers).toBeDefined();
      expect(response.headers!['Content-Type']).toBe('application/json');
      expect(response.headers!['Access-Control-Allow-Origin']).toBe('*');
      expect(response.headers!['Access-Control-Allow-Methods']).toBe('GET, POST, PUT, DELETE, OPTIONS');
      expect(response.headers!['Access-Control-Allow-Headers']).toBe('Content-Type, Authorization');
    });

    it('should include timestamp in response', async () => {
      const event = createEvent('GET');
      const response = await workingBackwardsAnalysisHandler(event);
      const body = parseResponse(response);

      expect(body.timestamp).toBeDefined();
      expect(typeof body.timestamp).toBe('string');
    });

    it('should have consistent error response structure', async () => {
      const event = createEvent('GET');
      const response = await workingBackwardsAnalysisHandler(event);
      const body = parseResponse(response);

      expect(body.success).toBe(false);
      expect(body.error).toBeDefined();
      expect(body.message).toBeDefined();
      expect(body.timestamp).toBeDefined();
    });
  });
});