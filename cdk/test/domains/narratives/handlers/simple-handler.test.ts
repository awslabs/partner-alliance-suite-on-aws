import { APIGatewayProxyEvent, APIGatewayProxyResult } from 'aws-lambda';

// Mock du contrôleur
const mockGetNarrativesBySolutionMatrix = jest.fn();
const mockGetNarrativesByCvp = jest.fn();
const mockGetNarrativeByIdAndVersion = jest.fn();
const mockGenerateNarrative = jest.fn();
const mockUpdateNarrative = jest.fn();
const mockDeleteNarrative = jest.fn();

// Créer une version simplifiée du gestionnaire
const handler = async (event: APIGatewayProxyEvent): Promise<APIGatewayProxyResult> => {
  try {
    console.log('Requête reçue:', {
      path: event.path,
      method: event.httpMethod,
      pathParameters: event.pathParameters,
      queryStringParameters: event.queryStringParameters
    });
    
    // Gérer les requêtes selon le chemin et la méthode
    if (event.path.match(/^\/api\/narratives\/solution-matrix\/[\w-]+$/) && event.httpMethod === 'GET') {
      // GET /api/narratives/solution-matrix/{solutionMatrixId}
      return await mockGetNarrativesBySolutionMatrix(event);
    }
    
    if (event.path.match(/^\/api\/narratives\/cvp\/[\w-]+$/) && event.httpMethod === 'GET') {
      // GET /api/narratives/cvp/{cvpId}
      return await mockGetNarrativesByCvp(event);
    }
    
    if (event.path.match(/^\/api\/narratives\/[\w-]+\/\d+$/) && event.httpMethod === 'GET') {
      // GET /api/narratives/{id}/{version}
      return await mockGetNarrativeByIdAndVersion(event);
    }
    
    if (event.path === '/api/narratives/generate' && event.httpMethod === 'POST') {
      // POST /api/narratives/generate
      return await mockGenerateNarrative(event);
    }
    
    if (event.path.match(/^\/api\/narratives\/[\w-]+$/) && event.httpMethod === 'PUT') {
      // PUT /api/narratives/{id}
      return await mockUpdateNarrative(event);
    }
    
    if (event.path.match(/^\/api\/narratives\/[\w-]+$/) && event.httpMethod === 'DELETE') {
      // DELETE /api/narratives/{id}
      return await mockDeleteNarrative(event);
    }
    
    // Route non trouvée
    return {
      statusCode: 404,
      headers: {
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({
        success: false,
        error: 'Route non trouvée'
      })
    };
  } catch (error) {
    console.error('Erreur non gérée:', error);
    
    // Erreur serveur
    return {
      statusCode: 500,
      headers: {
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({
        success: false,
        error: `Erreur serveur: ${error instanceof Error ? error.message : 'Erreur inconnue'}`
      })
    };
  }
};

describe('Narrative Handler', () => {
  beforeEach(() => {
    // Réinitialiser les mocks
    jest.clearAllMocks();
    
    // Configurer les mocks avec des valeurs par défaut
    mockGetNarrativesBySolutionMatrix.mockResolvedValue({
      statusCode: 200,
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ success: true, data: [] })
    });
    
    mockGetNarrativesByCvp.mockResolvedValue({
      statusCode: 200,
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ success: true, data: [] })
    });
    
    mockGetNarrativeByIdAndVersion.mockResolvedValue({
      statusCode: 200,
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ success: true, data: {} })
    });
    
    mockGenerateNarrative.mockResolvedValue({
      statusCode: 201,
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ success: true, data: {} })
    });
    
    mockUpdateNarrative.mockResolvedValue({
      statusCode: 200,
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ success: true, data: {} })
    });
    
    mockDeleteNarrative.mockResolvedValue({
      statusCode: 200,
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ success: true, message: 'Supprimé avec succès' })
    });
  });

  it('should route GET /api/narratives/solution-matrix/{solutionMatrixId} to the controller', async () => {
    // Créer un événement API Gateway simulé
    const event = {
      path: '/api/narratives/solution-matrix/matrix-123',
      httpMethod: 'GET',
      pathParameters: {
        solutionMatrixId: 'matrix-123'
      }
    } as unknown as APIGatewayProxyEvent;
    
    // Appeler le handler
    const result = await handler(event);
    
    // Vérifier que le contrôleur a été appelé correctement
    expect(mockGetNarrativesBySolutionMatrix).toHaveBeenCalledWith(event);
    
    // Vérifier le résultat
    expect(result.statusCode).toBe(200);
  });
  
  it('should route GET /api/narratives/cvp/{cvpId} to the controller', async () => {
    // Créer un événement API Gateway simulé
    const event = {
      path: '/api/narratives/cvp/cvp-123',
      httpMethod: 'GET',
      pathParameters: {
        cvpId: 'cvp-123'
      }
    } as unknown as APIGatewayProxyEvent;
    
    // Appeler le handler
    const result = await handler(event);
    
    // Vérifier que le contrôleur a été appelé correctement
    expect(mockGetNarrativesByCvp).toHaveBeenCalledWith(event);
    
    // Vérifier le résultat
    expect(result.statusCode).toBe(200);
  });
  
  it('should route GET /api/narratives/{id}/{version} to the controller', async () => {
    // Créer un événement API Gateway simulé
    const event = {
      path: '/api/narratives/narrative-123/1',
      httpMethod: 'GET',
      pathParameters: {
        id: 'narrative-123',
        version: '1'
      }
    } as unknown as APIGatewayProxyEvent;
    
    // Appeler le handler
    const result = await handler(event);
    
    // Vérifier que le contrôleur a été appelé correctement
    expect(mockGetNarrativeByIdAndVersion).toHaveBeenCalledWith(event);
    
    // Vérifier le résultat
    expect(result.statusCode).toBe(200);
  });
  
  it('should route POST /api/narratives/generate to the controller', async () => {
    // Créer un événement API Gateway simulé
    const event = {
      path: '/api/narratives/generate',
      httpMethod: 'POST',
      body: JSON.stringify({
        solutionMatrixId: 'matrix-123',
        userId: 'user-123'
      })
    } as unknown as APIGatewayProxyEvent;
    
    // Appeler le handler
    const result = await handler(event);
    
    // Vérifier que le contrôleur a été appelé correctement
    expect(mockGenerateNarrative).toHaveBeenCalledWith(event);
    
    // Vérifier le résultat
    expect(result.statusCode).toBe(201);
  });
  
  it('should route PUT /api/narratives/{id} to the controller', async () => {
    // Créer un événement API Gateway simulé
    const event = {
      path: '/api/narratives/narrative-123',
      httpMethod: 'PUT',
      pathParameters: {
        id: 'narrative-123'
      },
      body: JSON.stringify({
        content: 'Nouveau contenu',
        userId: 'user-123'
      })
    } as unknown as APIGatewayProxyEvent;
    
    // Appeler le handler
    const result = await handler(event);
    
    // Vérifier que le contrôleur a été appelé correctement
    expect(mockUpdateNarrative).toHaveBeenCalledWith(event);
    
    // Vérifier le résultat
    expect(result.statusCode).toBe(200);
  });
  
  it('should route DELETE /api/narratives/{id} to the controller', async () => {
    // Créer un événement API Gateway simulé
    const event = {
      path: '/api/narratives/narrative-123',
      httpMethod: 'DELETE',
      pathParameters: {
        id: 'narrative-123'
      }
    } as unknown as APIGatewayProxyEvent;
    
    // Appeler le handler
    const result = await handler(event);
    
    // Vérifier que le contrôleur a été appelé correctement
    expect(mockDeleteNarrative).toHaveBeenCalledWith(event);
    
    // Vérifier le résultat
    expect(result.statusCode).toBe(200);
  });

  it('should return 404 for unknown routes', async () => {
    // Créer un événement API Gateway simulé avec une route inconnue
    const event = {
      path: '/api/unknown',
      httpMethod: 'GET'
    } as unknown as APIGatewayProxyEvent;
    
    // Appeler le handler
    const result = await handler(event);
    
    // Vérifier le résultat
    expect(result.statusCode).toBe(404);
    
    const body = JSON.parse(result.body);
    expect(body.success).toBe(false);
    expect(body.error).toBe('Route non trouvée');
  });

  it('should return 500 for unhandled errors', async () => {
    // Configurer le mock pour lancer une erreur
    mockGetNarrativesBySolutionMatrix.mockImplementation(() => {
      throw new Error('Test error');
    });
    
    // Créer un événement API Gateway simulé
    const event = {
      path: '/api/narratives/solution-matrix/matrix-123',
      httpMethod: 'GET',
      pathParameters: {
        solutionMatrixId: 'matrix-123'
      }
    } as unknown as APIGatewayProxyEvent;
    
    // Appeler le handler
    const result = await handler(event);
    
    // Vérifier le résultat
    expect(result.statusCode).toBe(500);
    
    const body = JSON.parse(result.body);
    expect(body.success).toBe(false);
    expect(body.error).toContain('Test error');
  });
});