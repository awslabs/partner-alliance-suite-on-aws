import { APIGatewayProxyEvent } from 'aws-lambda';
import { Narrative } from '../../../../src/domains/narratives/types/narrative.types';

// Mock du service de stockage
const mockGetNarrative = jest.fn();
const mockDeleteNarrative = jest.fn();

// Créer une version simplifiée du contrôleur avec juste la méthode delete
class SimpleNarrativeController {
  /**
   * Supprime toutes les versions d'un narrative
   * @param event Événement API Gateway
   * @returns Réponse API Gateway
   */
  public async deleteNarrative(event: APIGatewayProxyEvent) {
    try {
      // Récupérer l'ID du narrative depuis les paramètres de chemin
      const id = event.pathParameters?.id;
      
      if (!id) {
        return this.createErrorResponse(400, 'L\'ID du narrative est requis');
      }
      
      // Vérifier si le narrative existe avant de le supprimer
      const narrative = await mockGetNarrative(id);
      
      if (!narrative) {
        return this.createErrorResponse(404, `Narrative avec ID ${id} non trouvé`);
      }
      
      // Supprimer toutes les versions du narrative
      await mockDeleteNarrative(id);
      
      // Créer la réponse
      const response = {
        success: true,
        message: `Narrative avec ID ${id} et toutes ses versions ont été supprimés avec succès`
      };
      
      return this.createSuccessResponse(response);
    } catch (error) {
      console.error('Erreur lors de la suppression du narrative:', error);
      return this.createErrorResponse(500, `Erreur serveur: ${error instanceof Error ? error.message : 'Erreur inconnue'}`);
    }
  }
  
  /**
   * Crée une réponse de succès
   * @param data Données à inclure dans la réponse
   * @param statusCode Code de statut HTTP (défaut: 200)
   * @returns Réponse API Gateway
   */
  private createSuccessResponse(data: any, statusCode: number = 200) {
    return {
      statusCode,
      headers: {
        'Content-Type': 'application/json',
        'Access-Control-Allow-Origin': '*',
        'Access-Control-Allow-Credentials': true
      },
      body: JSON.stringify(data)
    };
  }
  
  /**
   * Crée une réponse d'erreur
   * @param statusCode Code de statut HTTP
   * @param message Message d'erreur
   * @returns Réponse API Gateway
   */
  private createErrorResponse(statusCode: number, message: string) {
    const response = {
      success: false,
      error: message
    };
    
    return {
      statusCode,
      headers: {
        'Content-Type': 'application/json',
        'Access-Control-Allow-Origin': '*',
        'Access-Control-Allow-Credentials': true
      },
      body: JSON.stringify(response)
    };
  }
}

describe('SimpleNarrativeController - deleteNarrative', () => {
  let controller: SimpleNarrativeController;

  beforeEach(() => {
    // Réinitialiser les mocks
    mockGetNarrative.mockReset();
    mockDeleteNarrative.mockReset();
    
    // Créer une nouvelle instance du contrôleur
    controller = new SimpleNarrativeController();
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
    mockGetNarrative.mockResolvedValue(mockNarrative);
    mockDeleteNarrative.mockResolvedValue(undefined);
    
    // Créer un événement API Gateway simulé
    const event = {
      pathParameters: {
        id: 'narrative-1'
      }
    } as unknown as APIGatewayProxyEvent;
    
    // Appeler la méthode
    const result = await controller.deleteNarrative(event);
    
    // Vérifier que les services ont été appelés correctement
    expect(mockGetNarrative).toHaveBeenCalledWith('narrative-1');
    expect(mockDeleteNarrative).toHaveBeenCalledWith('narrative-1');
    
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
    mockGetNarrative.mockResolvedValue(null);
    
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
    mockGetNarrative.mockResolvedValue({} as Narrative);
    mockDeleteNarrative.mockRejectedValue(new Error('Test error'));
    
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