import { handler } from '../../../../src/domains/narratives/handlers/narrative.handler';
import { narrativeController } from '../../../../src/domains/narratives/controllers/narrative.controller';
import { APIGatewayProxyEvent } from 'aws-lambda';

// Mock du contrôleur
jest.mock('../../../../src/domains/narratives/controllers/narrative.controller', () => ({
  narrativeController: {
    getNarrativesBySolutionMatrix: jest.fn(),
    getNarrativesByCvp: jest.fn(),
    getNarrativeByIdAndVersion: jest.fn(),
    generateNarrative: jest.fn(),
    updateNarrative: jest.fn(),
    deleteNarrative: jest.fn()
  }
}));

// Mock du service Bedrock pour éviter les erreurs d'importation
jest.mock('../../../../src/domains/narratives/services/bedrock.service', () => ({
  bedrockService: {
    generateText: jest.fn()
  }
}));

describe('Narrative Handler', () => {
  const mockNarrativeController = narrativeController as jest.Mocked<typeof narrativeController>;

  beforeEach(() => {
    // Réinitialiser les mocks
    jest.clearAllMocks();
  });

  it('should route GET /api/narratives/solution-matrix/{solutionMatrixId} to the controller', async () => {
    // Configurer le mock pour retourner une réponse
    mockNarrativeController.getNarrativesBySolutionMatrix.mockResolvedValue({
      statusCode: 200,
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ success: true, data: [] })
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
    
    // Vérifier que le contrôleur a été appelé correctement
    expect(mockNarrativeController.getNarrativesBySolutionMatrix).toHaveBeenCalledWith(event);
    
    // Vérifier le résultat
    expect(result.statusCode).toBe(200);
  });
  
  it('should route GET /api/narratives/cvp/{cvpId} to the controller', async () => {
    // Configurer le mock pour retourner une réponse
    mockNarrativeController.getNarrativesByCvp.mockResolvedValue({
      statusCode: 200,
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ success: true, data: [] })
    });
    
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
    expect(mockNarrativeController.getNarrativesByCvp).toHaveBeenCalledWith(event);
    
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

  it('should route GET /api/narratives/{id}/{version} to the controller', async () => {
    // Configurer le mock pour retourner une réponse
    mockNarrativeController.getNarrativeByIdAndVersion.mockResolvedValue({
      statusCode: 200,
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ success: true, data: {} })
    });
    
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
    expect(mockNarrativeController.getNarrativeByIdAndVersion).toHaveBeenCalledWith(event);
    
    // Vérifier le résultat
    expect(result.statusCode).toBe(200);
  });
  
  it('should route POST /api/narratives/generate to the controller', async () => {
    // Configurer le mock pour retourner une réponse
    mockNarrativeController.generateNarrative.mockResolvedValue({
      statusCode: 201,
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ success: true, data: {} })
    });
    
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
    expect(mockNarrativeController.generateNarrative).toHaveBeenCalledWith(event);
    
    // Vérifier le résultat
    expect(result.statusCode).toBe(201);
  });
  
  it('should route PUT /api/narratives/{id} to the controller', async () => {
    // Configurer le mock pour retourner une réponse
    mockNarrativeController.updateNarrative.mockResolvedValue({
      statusCode: 200,
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ success: true, data: {} })
    });
    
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
    expect(mockNarrativeController.updateNarrative).toHaveBeenCalledWith(event);
    
    // Vérifier le résultat
    expect(result.statusCode).toBe(200);
  });
  
  it('should route DELETE /api/narratives/{id} to the controller', async () => {
    // Configurer le mock pour retourner une réponse
    mockNarrativeController.deleteNarrative.mockResolvedValue({
      statusCode: 200,
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ success: true, message: 'Supprimé avec succès' })
    });
    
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
    expect(mockNarrativeController.deleteNarrative).toHaveBeenCalledWith(event);
    
    // Vérifier le résultat
    expect(result.statusCode).toBe(200);
  });

  it('should return 500 for unhandled errors', async () => {
    // Configurer le mock pour lancer une erreur
    mockNarrativeController.getNarrativesBySolutionMatrix.mockImplementation(() => {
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