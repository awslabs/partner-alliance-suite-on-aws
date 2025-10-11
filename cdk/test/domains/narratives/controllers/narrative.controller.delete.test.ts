import { NarrativeController } from '../../../../src/domains/narratives/controllers/narrative.controller';
import { narrativeStorageService } from '../../../../src/domains/narratives/services/narrative-storage.service';
import { APIGatewayProxyEvent } from 'aws-lambda';
import { Narrative } from '../../../../src/domains/narratives/types/narrative.types';

// Mock des services
import { beforeEach, describe, expect, it, test, vi } from 'vitest';

vi.mock('../../../../src/domains/narratives/services/narrative-storage.service', () => ({
  narrativeStorageService: {
    getNarrative: vi.fn(),
    deleteNarrative: vi.fn()
  }
}));

// Mock des services supplémentaires pour éviter les erreurs d'importation
vi.mock('../../../../src/domains/narratives/services/bedrock.service', () => ({
  bedrockService: {
    generateText: vi.fn(),
    isConfigured: vi.fn()
  }
}));

vi.mock('../../../../src/domains/narratives/services/narrative-generation.service', () => ({
  narrativeGenerationService: {
    generateNarrative: vi.fn()
  }
}));

describe('NarrativeController - deleteNarrative', () => {
  let controller: NarrativeController;
  const mockNarrativeStorageService = narrativeStorageService as jest.Mocked<typeof narrativeStorageService>;

  beforeEach(() => {
    // Réinitialiser les mocks
    vi.clearAllMocks();
    
    // Créer une nouvelle instance du contrôleur
    controller = new NarrativeController();
  });

  it('should delete all versions of a narrative', async () => {
    // Créer des données de test
    const mockNarrative: Narrative = {
      id: 'narrative-1',
      version: 1,
      solutionMatrixId: 'matrix-123',
      content: 'Contenu du narrative',
      createdAt: '2023-01-01T00:00:00.000Z',
      updatedAt: '2023-01-01T00:00:00.000Z',
      createdBy: 'user-123',
      isGenerated: true
    };
    
    // Configurer les mocks
    mockNarrativeStorageService.getNarrative.mockResolvedValue(mockNarrative);
    mockNarrativeStorageService.deleteNarrative.mockResolvedValue();
    
    // Créer un événement API Gateway simulé
    const event = {
      pathParameters: {
        id: 'narrative-1'
      }
    } as unknown as APIGatewayProxyEvent;
    
    // Appeler la méthode
    const result = await controller.deleteNarrative(event);
    
    // Vérifier que les services ont été appelés correctement
    expect(mockNarrativeStorageService.getNarrative).toHaveBeenCalledWith('narrative-1');
    expect(mockNarrativeStorageService.deleteNarrative).toHaveBeenCalledWith('narrative-1');
    
    // Vérifier le résultat
    expect(result.statusCode).toBe(200);
    
    const body = JSON.parse(result.body);
    expect(body.success).toBe(true);
    expect(body.message).toContain('supprimés avec succès');
  });
  
  it('should return 400 when id is missing', async () => {
    // Créer un événement API Gateway simulé sans id
    const event = {
      pathParameters: {}
    } as unknown as APIGatewayProxyEvent;
    
    // Appeler la méthode
    const result = await controller.deleteNarrative(event);
    
    // Vérifier le résultat
    expect(result.statusCode).toBe(400);
    
    const body = JSON.parse(result.body);
    expect(body.success).toBe(false);
    expect(body.error).toContain('ID du narrative est requis');
  });
  
  it('should return 404 when narrative is not found', async () => {
    // Configurer le mock pour retourner null (narrative non trouvé)
    mockNarrativeStorageService.getNarrative.mockResolvedValue(null);
    
    // Créer un événement API Gateway simulé
    const event = {
      pathParameters: {
        id: 'narrative-999'
      }
    } as unknown as APIGatewayProxyEvent;
    
    // Appeler la méthode
    const result = await controller.deleteNarrative(event);
    
    // Vérifier le résultat
    expect(result.statusCode).toBe(404);
    
    const body = JSON.parse(result.body);
    expect(body.success).toBe(false);
    expect(body.error).toContain('non trouvé');
  });
  
  it('should return 500 when an error occurs', async () => {
    // Configurer le mock pour lancer une erreur
    mockNarrativeStorageService.getNarrative.mockResolvedValue({} as Narrative);
    mockNarrativeStorageService.deleteNarrative.mockRejectedValue(new Error('Test error'));
    
    // Créer un événement API Gateway simulé
    const event = {
      pathParameters: {
        id: 'narrative-1'
      }
    } as unknown as APIGatewayProxyEvent;
    
    // Appeler la méthode
    const result = await controller.deleteNarrative(event);
    
    // Vérifier le résultat
    expect(result.statusCode).toBe(500);
    
    const body = JSON.parse(result.body);
    expect(body.success).toBe(false);
    expect(body.error).toContain('Test error');
  });
});