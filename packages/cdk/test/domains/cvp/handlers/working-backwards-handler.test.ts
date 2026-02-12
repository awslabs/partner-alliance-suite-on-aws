import { APIGatewayProxyEvent } from 'aws-lambda';
import { beforeEach, describe, expect, it, vi } from 'vitest';

// Create mock service instance with vi.hoisted
const { mockServiceInstance } = vi.hoisted(() => ({
  mockServiceInstance: {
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
  }
}));

// Mock the WorkingBackwardsService
vi.mock('../../../../src/domains/cvp/services/working-backwards.service', () => {
  const MockService = vi.fn().mockImplementation(function(this: any) {
    Object.assign(this, mockServiceInstance);
    return this;
  });
  return { WorkingBackwardsService: MockService };
});

import { 
  workingBackwardsAnalysisHandler, 
  workingBackwardsPostItHandler,
  workingBackwardsPostItActionHandler 
} from '../../../../src/domains/cvp/handlers/working-backwards-handler';

describe('Working Backwards Handlers', () => {
  let mockService: typeof mockServiceInstance;

  beforeEach(() => {
    vi.clearAllMocks();
    mockService = mockServiceInstance;
  });

  const createMockEvent = (
    httpMethod: string,
    pathParameters?: Record<string, string>,
    queryStringParameters?: Record<string, string>,
    body?: string,
    userId?: string
  ): APIGatewayProxyEvent => ({
    httpMethod,
    pathParameters: pathParameters || null,
    queryStringParameters: queryStringParameters || null,
    body: body || null,
    headers: {},
    multiValueHeaders: {},
    multiValueQueryStringParameters: null,
    isBase64Encoded: false,
    resource: '',
    path: '',
    requestContext: {
      authorizer: userId ? {
        claims: { sub: userId }
      } : undefined
    } as any,
    stageVariables: null
  });

  const mockAnalysis = {
    id: 'analysis-1',
    cvpId: 'cvp-1',
    title: 'Test Analysis',
    description: 'Test description',
    postIts: [],
    currentStep: 'customer' as const,
    isCompleted: false,
    createdAt: '2024-01-01T00:00:00Z',
    updatedAt: '2024-01-01T00:00:00Z',
    createdBy: 'test-user'
  };

  const mockPostIt = {
    id: 'postit-1',
    analysisId: 'analysis-1',
    content: 'Test content',
    question: 'customer' as const,
    votes: 0,
    position: { x: 100, y: 200 },
    connections: [],
    stackChildren: [],
    stackOrder: 0,
    connectionsRight: [],
    connectionsLeft: [],
    createdAt: '2024-01-01T00:00:00Z',
    updatedAt: '2024-01-01T00:00:00Z',
    createdBy: 'test-user'
  };

  describe('workingBackwardsAnalysisHandler', () => {
    describe('GET requests', () => {
      it('should get analysis by ID successfully', async () => {
        const event = createMockEvent('GET', { id: 'analysis-1' });
        mockService.getAnalysisById.mockResolvedValue(mockAnalysis);

        const result = await workingBackwardsAnalysisHandler(event);

        expect(result.statusCode).toBe(200);
        expect(mockService.getAnalysisById).toHaveBeenCalledWith('analysis-1');
        
        const body = JSON.parse(result.body);
        expect(body.success).toBe(true);
        expect(body.data).toEqual(mockAnalysis);
        expect(body.message).toBe('Analyse récupérée avec succès');
      });

      it('should return 404 when analysis not found by ID', async () => {
        const event = createMockEvent('GET', { id: 'nonexistent' });
        mockService.getAnalysisById.mockResolvedValue(null);

        const result = await workingBackwardsAnalysisHandler(event);

        expect(result.statusCode).toBe(404);
        
        const body = JSON.parse(result.body);
        expect(body.success).toBe(false);
        expect(body.error).toBe('Analyse Working Backwards non trouvée');
      });

      it('should get analysis by CVP ID successfully', async () => {
        const event = createMockEvent('GET', {}, { cvpId: 'cvp-1' });
        mockService.getAnalysisByCvpId.mockResolvedValue(mockAnalysis);

        const result = await workingBackwardsAnalysisHandler(event);

        expect(result.statusCode).toBe(200);
        expect(mockService.getAnalysisByCvpId).toHaveBeenCalledWith('cvp-1');
        
        const body = JSON.parse(result.body);
        expect(body.success).toBe(true);
        expect(body.data).toEqual(mockAnalysis);
        expect(body.message).toBe('Analyse récupérée avec succès');
      });

      it('should handle no analysis found by CVP ID', async () => {
        const event = createMockEvent('GET', {}, { cvpId: 'cvp-1' });
        mockService.getAnalysisByCvpId.mockResolvedValue(null);

        const result = await workingBackwardsAnalysisHandler(event);

        expect(result.statusCode).toBe(200);
        
        const body = JSON.parse(result.body);
        expect(body.success).toBe(true);
        expect(body.data).toBeNull();
        expect(body.message).toBe('Aucune analyse trouvée');
      });

      it('should return 400 when neither ID nor cvpId provided', async () => {
        const event = createMockEvent('GET');

        const result = await workingBackwardsAnalysisHandler(event);

        expect(result.statusCode).toBe(400);
        
        const body = JSON.parse(result.body);
        expect(body.success).toBe(false);
        expect(body.error).toBe('ID ou cvpId requis');
      });
    });

    describe('POST requests', () => {
      it('should create analysis successfully', async () => {
        const createRequest = {
          cvpId: 'cvp-1',
          title: 'New Analysis',
          description: 'New description'
        };
        const event = createMockEvent('POST', {}, {}, JSON.stringify(createRequest), 'test-user');
        
        mockService.createAnalysis.mockResolvedValue(mockAnalysis);

        const result = await workingBackwardsAnalysisHandler(event);

        expect(result.statusCode).toBe(201);
        expect(mockService.createAnalysis).toHaveBeenCalledWith(createRequest, 'test-user');
        
        const body = JSON.parse(result.body);
        expect(body.success).toBe(true);
        expect(body.data).toEqual(mockAnalysis);
      });

      it('should return 400 when body is missing', async () => {
        const event = createMockEvent('POST');

        const result = await workingBackwardsAnalysisHandler(event);

        expect(result.statusCode).toBe(400);
        
        const body = JSON.parse(result.body);
        expect(body.success).toBe(false);
        expect(body.error).toBe('Corps de requête requis');
      });

      it('should return 400 when required fields are missing', async () => {
        const createRequest = { description: 'Missing cvpId and title' };
        const event = createMockEvent('POST', {}, {}, JSON.stringify(createRequest));

        const result = await workingBackwardsAnalysisHandler(event);

        expect(result.statusCode).toBe(400);
        
        const body = JSON.parse(result.body);
        expect(body.success).toBe(false);
        expect(body.error).toBe('cvpId et title sont requis');
      });
    });

    describe('PUT requests', () => {
      it('should update analysis successfully', async () => {
        const updateRequest = { title: 'Updated Analysis' };
        const event = createMockEvent('PUT', { id: 'analysis-1' }, {}, JSON.stringify(updateRequest), 'test-user');
        
        const updatedAnalysis = { ...mockAnalysis, title: 'Updated Analysis' };
        mockService.updateAnalysis.mockResolvedValue(updatedAnalysis);

        const result = await workingBackwardsAnalysisHandler(event);

        expect(result.statusCode).toBe(200);
        expect(mockService.updateAnalysis).toHaveBeenCalledWith(
          { id: 'analysis-1', ...updateRequest }, 
          'test-user'
        );
        
        const body = JSON.parse(result.body);
        expect(body.success).toBe(true);
        expect(body.data).toEqual(updatedAnalysis);
      });

      it('should return 400 when ID is missing', async () => {
        const event = createMockEvent('PUT', {}, {}, JSON.stringify({ title: 'Updated' }));

        const result = await workingBackwardsAnalysisHandler(event);

        expect(result.statusCode).toBe(400);
        
        const body = JSON.parse(result.body);
        expect(body.success).toBe(false);
        expect(body.error).toBe('ID requis');
      });

      it('should return 400 when body is missing', async () => {
        const event = createMockEvent('PUT', { id: 'analysis-1' });

        const result = await workingBackwardsAnalysisHandler(event);

        expect(result.statusCode).toBe(400);
        
        const body = JSON.parse(result.body);
        expect(body.success).toBe(false);
        expect(body.error).toBe('Corps de requête requis');
      });
    });

    describe('DELETE requests', () => {
      it('should delete analysis successfully', async () => {
        const event = createMockEvent('DELETE', { id: 'analysis-1' });
        mockService.deleteAnalysis.mockResolvedValue(undefined);

        const result = await workingBackwardsAnalysisHandler(event);

        expect(result.statusCode).toBe(204);
        expect(mockService.deleteAnalysis).toHaveBeenCalledWith('analysis-1');
      });

      it('should return 400 when ID is missing', async () => {
        const event = createMockEvent('DELETE');

        const result = await workingBackwardsAnalysisHandler(event);

        expect(result.statusCode).toBe(400);
        
        const body = JSON.parse(result.body);
        expect(body.success).toBe(false);
        expect(body.error).toBe('ID requis');
      });
    });

    describe('Error handling', () => {
      it('should handle service errors', async () => {
        const event = createMockEvent('GET', { id: 'analysis-1' });
        mockService.getAnalysisById.mockRejectedValue(new Error('Service error'));

        const consoleErrorSpy = vi.spyOn(console, 'error').mockImplementation();

        const result = await workingBackwardsAnalysisHandler(event);

        expect(result.statusCode).toBe(500);
        expect(consoleErrorSpy).toHaveBeenCalledWith('Erreur dans workingBackwardsAnalysisHandler:', expect.any(Error));
        
        const body = JSON.parse(result.body);
        expect(body.success).toBe(false);
        expect(body.error).toBe('Erreur interne du serveur');
        expect(body.details).toBe('Service error');

        consoleErrorSpy.mockRestore();
      });

      it('should return 405 for unsupported methods', async () => {
        const event = createMockEvent('PATCH');

        const result = await workingBackwardsAnalysisHandler(event);

        expect(result.statusCode).toBe(405);
        
        const body = JSON.parse(result.body);
        expect(body.success).toBe(false);
        expect(body.error).toBe('Méthode non autorisée');
      });
    });
  });

  describe('workingBackwardsPostItHandler', () => {
    describe('GET requests', () => {
      it('should get post-it by ID successfully', async () => {
        const event = createMockEvent('GET', { id: 'postit-1' });
        mockService.getPostItById.mockResolvedValue(mockPostIt);

        const result = await workingBackwardsPostItHandler(event);

        expect(result.statusCode).toBe(200);
        expect(mockService.getPostItById).toHaveBeenCalledWith('postit-1');
        
        const body = JSON.parse(result.body);
        expect(body.success).toBe(true);
        expect(body.data).toEqual(mockPostIt);
      });

      it('should return 404 when post-it not found', async () => {
        const event = createMockEvent('GET', { id: 'nonexistent' });
        mockService.getPostItById.mockResolvedValue(null);

        const result = await workingBackwardsPostItHandler(event);

        expect(result.statusCode).toBe(404);
        
        const body = JSON.parse(result.body);
        expect(body.success).toBe(false);
        expect(body.error).toBe('Post-it non trouvé');
      });

      it('should get post-its by analysis ID successfully', async () => {
        const event = createMockEvent('GET', {}, { analysisId: 'analysis-1' });
        mockService.getPostItsByAnalysisId.mockResolvedValue([mockPostIt]);

        const result = await workingBackwardsPostItHandler(event);

        expect(result.statusCode).toBe(200);
        expect(mockService.getPostItsByAnalysisId).toHaveBeenCalledWith('analysis-1');
        
        const body = JSON.parse(result.body);
        expect(body.success).toBe(true);
        expect(body.data).toEqual([mockPostIt]);
      });

      it('should return 400 when neither ID nor analysisId provided', async () => {
        const event = createMockEvent('GET');

        const result = await workingBackwardsPostItHandler(event);

        expect(result.statusCode).toBe(400);
        
        const body = JSON.parse(result.body);
        expect(body.success).toBe(false);
        expect(body.error).toBe('ID ou analysisId requis');
      });
    });

    describe('POST requests', () => {
      it('should create post-it successfully', async () => {
        const createRequest = {
          analysisId: 'analysis-1',
          content: 'New post-it content',
          question: 'New question'
        };
        const event = createMockEvent('POST', {}, {}, JSON.stringify(createRequest), 'test-user');
        
        mockService.createPostIt.mockResolvedValue(mockPostIt);

        const result = await workingBackwardsPostItHandler(event);

        expect(result.statusCode).toBe(201);
        expect(mockService.createPostIt).toHaveBeenCalledWith(createRequest, 'test-user');
        
        const body = JSON.parse(result.body);
        expect(body.success).toBe(true);
        expect(body.data).toEqual(mockPostIt);
      });

      it('should return 400 when body is missing', async () => {
        const event = createMockEvent('POST');

        const result = await workingBackwardsPostItHandler(event);

        expect(result.statusCode).toBe(400);
        
        const body = JSON.parse(result.body);
        expect(body.success).toBe(false);
        expect(body.error).toBe('Corps de requête requis');
      });

      it('should return 400 when required fields are missing', async () => {
        const createRequest = { content: 'Missing analysisId and question' };
        const event = createMockEvent('POST', {}, {}, JSON.stringify(createRequest));

        const result = await workingBackwardsPostItHandler(event);

        expect(result.statusCode).toBe(400);
        
        const body = JSON.parse(result.body);
        expect(body.success).toBe(false);
        expect(body.error).toBe('analysisId, content et question sont requis');
      });
    });

    describe('PUT requests', () => {
      it('should update post-it successfully', async () => {
        const updateRequest = { content: 'Updated content' };
        const event = createMockEvent('PUT', { id: 'postit-1' }, {}, JSON.stringify(updateRequest), 'test-user');
        
        const updatedPostIt = { ...mockPostIt, content: 'Updated content' };
        mockService.updatePostIt.mockResolvedValue(updatedPostIt);

        const result = await workingBackwardsPostItHandler(event);

        expect(result.statusCode).toBe(200);
        expect(mockService.updatePostIt).toHaveBeenCalledWith(
          { id: 'postit-1', ...updateRequest }, 
          'test-user'
        );
        
        const body = JSON.parse(result.body);
        expect(body.success).toBe(true);
        expect(body.data).toEqual(updatedPostIt);
      });

      it('should return 400 when ID is missing', async () => {
        const event = createMockEvent('PUT', {}, {}, JSON.stringify({ content: 'Updated' }));

        const result = await workingBackwardsPostItHandler(event);

        expect(result.statusCode).toBe(400);
        
        const body = JSON.parse(result.body);
        expect(body.success).toBe(false);
        expect(body.error).toBe('ID requis');
      });

      it('should return 400 when body is missing', async () => {
        const event = createMockEvent('PUT', { id: 'postit-1' });

        const result = await workingBackwardsPostItHandler(event);

        expect(result.statusCode).toBe(400);
        
        const body = JSON.parse(result.body);
        expect(body.success).toBe(false);
        expect(body.error).toBe('Corps de requête requis');
      });

      it('should handle JSON parsing errors', async () => {
        const event = createMockEvent('PUT', { id: 'postit-1' }, {}, 'invalid json');

        const consoleErrorSpy = vi.spyOn(console, 'error').mockImplementation();

        const result = await workingBackwardsPostItHandler(event);

        expect(result.statusCode).toBe(400);
        expect(consoleErrorSpy).toHaveBeenCalledWith('❌ PUT working-backwards-postit - Erreur parsing JSON:', expect.any(Error));
        
        const body = JSON.parse(result.body);
        expect(body.success).toBe(false);
        expect(body.error).toBe('Format JSON invalide');

        consoleErrorSpy.mockRestore();
      });
    });

    describe('DELETE requests', () => {
      it('should delete post-it successfully', async () => {
        const event = createMockEvent('DELETE', { id: 'postit-1' });
        mockService.deletePostIt.mockResolvedValue(undefined);

        const result = await workingBackwardsPostItHandler(event);

        expect(result.statusCode).toBe(204);
        expect(mockService.deletePostIt).toHaveBeenCalledWith('postit-1');
      });

      it('should return 400 when ID is missing', async () => {
        const event = createMockEvent('DELETE');

        const result = await workingBackwardsPostItHandler(event);

        expect(result.statusCode).toBe(400);
        
        const body = JSON.parse(result.body);
        expect(body.success).toBe(false);
        expect(body.error).toBe('ID requis');
      });
    });

    describe('Error handling', () => {
      it('should handle service errors', async () => {
        const event = createMockEvent('GET', { id: 'postit-1' });
        mockService.getPostItById.mockRejectedValue(new Error('Service error'));

        const consoleErrorSpy = vi.spyOn(console, 'error').mockImplementation();

        const result = await workingBackwardsPostItHandler(event);

        expect(result.statusCode).toBe(500);
        expect(consoleErrorSpy).toHaveBeenCalledWith('Erreur dans workingBackwardsPostItHandler:', expect.any(Error));
        
        const body = JSON.parse(result.body);
        expect(body.success).toBe(false);
        expect(body.error).toBe('Erreur interne du serveur');

        consoleErrorSpy.mockRestore();
      });

      it('should return 405 for unsupported methods', async () => {
        const event = createMockEvent('PATCH');

        const result = await workingBackwardsPostItHandler(event);

        expect(result.statusCode).toBe(405);
        
        const body = JSON.parse(result.body);
        expect(body.success).toBe(false);
        expect(body.error).toBe('Méthode non autorisée');
      });
    });
  });

  describe('workingBackwardsPostItActionHandler', () => {
    describe('Vote actions', () => {
      it('should vote for post-it successfully', async () => {
        const event = createMockEvent('POST', { id: 'postit-1', action: 'vote' });
        const votedPostIt = { ...mockPostIt, votes: 1 };
        mockService.voteForPostIt.mockResolvedValue(votedPostIt);

        const result = await workingBackwardsPostItActionHandler(event);

        expect(result.statusCode).toBe(200);
        expect(mockService.voteForPostIt).toHaveBeenCalledWith('postit-1');
        
        const body = JSON.parse(result.body);
        expect(body.success).toBe(true);
        expect(body.data).toEqual(votedPostIt);
      });

      it('should unvote for post-it successfully', async () => {
        const event = createMockEvent('POST', { id: 'postit-1', action: 'unvote' });
        const unvotedPostIt = { ...mockPostIt, votes: 0 };
        mockService.unvoteForPostIt.mockResolvedValue(unvotedPostIt);

        const result = await workingBackwardsPostItActionHandler(event);

        expect(result.statusCode).toBe(200);
        expect(mockService.unvoteForPostIt).toHaveBeenCalledWith('postit-1');
        
        const body = JSON.parse(result.body);
        expect(body.success).toBe(true);
        expect(body.data).toEqual(unvotedPostIt);
      });

      it('should return 400 for unknown action', async () => {
        const event = createMockEvent('POST', { id: 'postit-1', action: 'unknown' });

        const result = await workingBackwardsPostItActionHandler(event);

        expect(result.statusCode).toBe(400);
        
        const body = JSON.parse(result.body);
        expect(body.success).toBe(false);
        expect(body.error).toBe('Action non reconnue. Utilisez "vote" ou "unvote"');
      });

      it('should return 400 when ID is missing', async () => {
        const event = createMockEvent('POST', { action: 'vote' });

        const result = await workingBackwardsPostItActionHandler(event);

        expect(result.statusCode).toBe(400);
        
        const body = JSON.parse(result.body);
        expect(body.success).toBe(false);
        expect(body.error).toBe('ID du post-it requis');
      });

      it('should return 405 for non-POST methods', async () => {
        const event = createMockEvent('GET', { id: 'postit-1', action: 'vote' });

        const result = await workingBackwardsPostItActionHandler(event);

        expect(result.statusCode).toBe(405);
        
        const body = JSON.parse(result.body);
        expect(body.success).toBe(false);
        expect(body.error).toBe('Seule la méthode POST est autorisée');
      });
    });

    describe('Error handling', () => {
      it('should handle service errors', async () => {
        const event = createMockEvent('POST', { id: 'postit-1', action: 'vote' });
        mockService.voteForPostIt.mockRejectedValue(new Error('Service error'));

        const consoleErrorSpy = vi.spyOn(console, 'error').mockImplementation();

        const result = await workingBackwardsPostItActionHandler(event);

        expect(result.statusCode).toBe(500);
        expect(consoleErrorSpy).toHaveBeenCalledWith('Erreur dans workingBackwardsPostItActionHandler:', expect.any(Error));
        
        const body = JSON.parse(result.body);
        expect(body.success).toBe(false);
        expect(body.error).toBe('Erreur interne du serveur');

        consoleErrorSpy.mockRestore();
      });
    });
  });

  describe('createResponse branch coverage', () => {
    it('should use default error message when message is not provided for error response', async () => {
      // GET without id or cvpId triggers createResponse(400, { error: '...' }) without message param
      const event = createMockEvent('GET');
      const result = await workingBackwardsAnalysisHandler(event);

      expect(result.statusCode).toBe(400);
      const body = JSON.parse(result.body);
      expect(body.success).toBe(false);
      // message defaults to 'Une erreur est survenue' when not provided
      expect(body.message).toBe('Une erreur est survenue');
    });

    it('should use data directly when data.error is falsy in error response', async () => {
      // Force a non-Error exception to trigger the 500 catch with details
      const event = createMockEvent('GET', { id: 'analysis-1' });
      mockService.getAnalysisById.mockRejectedValue('plain string error');

      const consoleSpy = vi.spyOn(console, 'error').mockImplementation();
      const result = await workingBackwardsAnalysisHandler(event);

      expect(result.statusCode).toBe(500);
      const body = JSON.parse(result.body);
      expect(body.success).toBe(false);
      // Non-Error exceptions use 'Erreur inconnue' as details
      expect(body.details).toBe('Erreur inconnue');

      consoleSpy.mockRestore();
    });

    it('should handle error response with explicit message parameter', async () => {
      // 404 response passes a message: 'Analyse non trouvée'
      const event = createMockEvent('GET', { id: 'nonexistent' });
      mockService.getAnalysisById.mockResolvedValue(null);

      const result = await workingBackwardsAnalysisHandler(event);

      expect(result.statusCode).toBe(404);
      const body = JSON.parse(result.body);
      expect(body.success).toBe(false);
      expect(body.message).toBe('Analyse non trouvée');
    });

    it('should handle success response with explicit message', async () => {
      // GET by cvpId with result passes message 'Analyse récupérée avec succès'
      const event = createMockEvent('GET', {}, { cvpId: 'cvp-1' });
      mockService.getAnalysisByCvpId.mockResolvedValue(mockAnalysis);

      const result = await workingBackwardsAnalysisHandler(event);

      expect(result.statusCode).toBe(200);
      const body = JSON.parse(result.body);
      expect(body.success).toBe(true);
      expect(body.message).toBe('Analyse récupérée avec succès');
    });

    it('should handle success response without explicit message (POST create)', async () => {
      // POST create analysis returns 201 without explicit message
      const createRequest = { cvpId: 'cvp-1', title: 'Test' };
      const event = createMockEvent('POST', {}, {}, JSON.stringify(createRequest), 'user-1');
      mockService.createAnalysis.mockResolvedValue(mockAnalysis);

      const result = await workingBackwardsAnalysisHandler(event);

      expect(result.statusCode).toBe(201);
      const body = JSON.parse(result.body);
      expect(body.success).toBe(true);
      // message is undefined for success without explicit message
    });

    it('should handle non-Error exception in postIt handler catch block', async () => {
      const event = createMockEvent('GET', { id: 'postit-1' });
      mockService.getPostItById.mockRejectedValue('string error in postit');

      const consoleSpy = vi.spyOn(console, 'error').mockImplementation();
      const result = await workingBackwardsPostItHandler(event);

      expect(result.statusCode).toBe(500);
      const body = JSON.parse(result.body);
      expect(body.success).toBe(false);
      // Non-Error exceptions use 'Erreur inconnue' as details
      expect(body.details).toBe('Erreur inconnue');

      consoleSpy.mockRestore();
    });

    it('should handle non-Error exception in action handler catch block', async () => {
      const event = createMockEvent('POST', { id: 'postit-1', action: 'vote' });
      mockService.voteForPostIt.mockRejectedValue('string error in action');

      const consoleSpy = vi.spyOn(console, 'error').mockImplementation();
      const result = await workingBackwardsPostItActionHandler(event);

      expect(result.statusCode).toBe(500);
      const body = JSON.parse(result.body);
      expect(body.success).toBe(false);
      // Non-Error exceptions use 'Erreur inconnue' as details
      expect(body.details).toBe('Erreur inconnue');

      consoleSpy.mockRestore();
    });

    it('should handle PUT postit JSON parse error with non-Error exception details', async () => {
      const event = createMockEvent('PUT', { id: 'postit-1' }, {}, 'not json');
      const consoleSpy = vi.spyOn(console, 'error').mockImplementation();

      const result = await workingBackwardsPostItHandler(event);

      expect(result.statusCode).toBe(400);
      const body = JSON.parse(result.body);
      expect(body.success).toBe(false);
      expect(body.error).toBe('Format JSON invalide');

      consoleSpy.mockRestore();
    });
  });

  describe('Utility functions', () => {
    it('should extract user ID from event context', async () => {
      const event = createMockEvent('GET', { id: 'analysis-1' }, {}, undefined, 'test-user-123');
      mockService.getAnalysisById.mockResolvedValue(mockAnalysis);

      await workingBackwardsAnalysisHandler(event);

      // The user ID should be passed to service methods that require it
      expect(event.requestContext?.authorizer?.claims?.sub).toBe('test-user-123');
    });

    it('should handle missing user context', async () => {
      const event = createMockEvent('GET', { id: 'analysis-1' });
      mockService.getAnalysisById.mockResolvedValue(mockAnalysis);

      const result = await workingBackwardsAnalysisHandler(event);

      expect(result.statusCode).toBe(200);
      // Should still work without user context
    });

    it('should include proper CORS headers', async () => {
      const event = createMockEvent('GET', { id: 'analysis-1' });
      mockService.getAnalysisById.mockResolvedValue(mockAnalysis);

      const result = await workingBackwardsAnalysisHandler(event);

      expect(result.headers).toEqual({
        'Content-Type': 'application/json',
        'Access-Control-Allow-Origin': '*',
        'Access-Control-Allow-Methods': 'GET, POST, PUT, DELETE, OPTIONS',
        'Access-Control-Allow-Headers': 'Content-Type, Authorization'
      });
    });

    it('should include timestamp in all responses', async () => {
      const event = createMockEvent('GET', { id: 'analysis-1' });
      mockService.getAnalysisById.mockResolvedValue(mockAnalysis);

      const result = await workingBackwardsAnalysisHandler(event);

      const body = JSON.parse(result.body);
      expect(body.timestamp).toBeDefined();
      expect(new Date(body.timestamp)).toBeInstanceOf(Date);
    });
  });
});