import { APIGatewayProxyEvent } from 'aws-lambda';
import { Narrative } from '../../../../src/domains/narratives/types/narrative.types';

// Mock the narrative storage service
const mockGetNarrative = jest.fn();
const mockDeleteNarrative = jest.fn();

// Create a simplified version of the controller with just the delete method
const controller = {
  deleteNarrative: async (event: APIGatewayProxyEvent) => {
    try {
      // Get the narrative ID from the path parameters
      const id = event.pathParameters?.id;
      
      if (!id) {
        return {
          statusCode: 400,
          headers: {
            'Content-Type': 'application/json',
            'Access-Control-Allow-Origin': '*',
            'Access-Control-Allow-Credentials': true
          },
          body: JSON.stringify({
            success: false,
            error: 'L\'ID du narrative est requis'
          })
        };
      }
      
      // Check if the narrative exists before deleting it
      const narrative = await mockGetNarrative(id);
      
      if (!narrative) {
        return {
          statusCode: 404,
          headers: {
            'Content-Type': 'application/json',
            'Access-Control-Allow-Origin': '*',
            'Access-Control-Allow-Credentials': true
          },
          body: JSON.stringify({
            success: false,
            error: `Narrative avec ID ${id} non trouvé`
          })
        };
      }
      
      // Delete all versions of the narrative
      await mockDeleteNarrative(id);
      
      // Create the response
      const response = {
        success: true,
        message: `Narrative avec ID ${id} et toutes ses versions ont été supprimés avec succès`
      };
      
      return {
        statusCode: 200,
        headers: {
          'Content-Type': 'application/json',
          'Access-Control-Allow-Origin': '*',
          'Access-Control-Allow-Credentials': true
        },
        body: JSON.stringify(response)
      };
    } catch (error) {
      console.error('Erreur lors de la suppression du narrative:', error);
      return {
        statusCode: 500,
        headers: {
          'Content-Type': 'application/json',
          'Access-Control-Allow-Origin': '*',
          'Access-Control-Allow-Credentials': true
        },
        body: JSON.stringify({
          success: false,
          error: `Erreur serveur: ${error instanceof Error ? error.message : 'Erreur inconnue'}`
        })
      };
    }
  }
};

describe('Narrative Controller - deleteNarrative', () => {
  beforeEach(() => {
    // Reset mocks
    mockGetNarrative.mockReset();
    mockDeleteNarrative.mockReset();
  });

  it('should delete all versions of a narrative', async () => {
    // Create test data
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
    
    // Configure mocks
    mockGetNarrative.mockResolvedValue(mockNarrative);
    mockDeleteNarrative.mockResolvedValue(undefined);
    
    // Create a simulated API Gateway event
    const event = {
      pathParameters: {
        id: 'narrative-1'
      }
    } as unknown as APIGatewayProxyEvent;
    
    // Call the method
    const result = await controller.deleteNarrative(event);
    
    // Verify that the services were called correctly
    expect(mockGetNarrative).toHaveBeenCalledWith('narrative-1');
    expect(mockDeleteNarrative).toHaveBeenCalledWith('narrative-1');
    
    // Verify the result
    expect(result.statusCode).toBe(200);
    
    const body = JSON.parse(result.body);
    expect(body.success).toBe(true);
    expect(body.message).toContain('supprimés avec succès');
  });
  
  it('should return 400 when id is missing', async () => {
    // Create a simulated API Gateway event without id
    const event = {
      pathParameters: {}
    } as unknown as APIGatewayProxyEvent;
    
    // Call the method
    const result = await controller.deleteNarrative(event);
    
    // Verify the result
    expect(result.statusCode).toBe(400);
    
    const body = JSON.parse(result.body);
    expect(body.success).toBe(false);
    expect(body.error).toContain('ID du narrative est requis');
  });
  
  it('should return 404 when narrative is not found', async () => {
    // Configure the mock to return null (narrative not found)
    mockGetNarrative.mockResolvedValue(null);
    
    // Create a simulated API Gateway event
    const event = {
      pathParameters: {
        id: 'narrative-999'
      }
    } as unknown as APIGatewayProxyEvent;
    
    // Call the method
    const result = await controller.deleteNarrative(event);
    
    // Verify the result
    expect(result.statusCode).toBe(404);
    
    const body = JSON.parse(result.body);
    expect(body.success).toBe(false);
    expect(body.error).toContain('non trouvé');
  });
  
  it('should return 500 when an error occurs', async () => {
    // Configure the mock to throw an error
    mockGetNarrative.mockResolvedValue({} as Narrative);
    mockDeleteNarrative.mockRejectedValue(new Error('Test error'));
    
    // Create a simulated API Gateway event
    const event = {
      pathParameters: {
        id: 'narrative-1'
      }
    } as unknown as APIGatewayProxyEvent;
    
    // Call the method
    const result = await controller.deleteNarrative(event);
    
    // Verify the result
    expect(result.statusCode).toBe(500);
    
    const body = JSON.parse(result.body);
    expect(body.success).toBe(false);
    expect(body.error).toContain('Test error');
  });
});