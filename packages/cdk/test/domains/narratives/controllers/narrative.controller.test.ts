import { NarrativeController } from '../../../../src/domains/narratives/controllers/narrative.controller';
import { narrativeStorageService } from '../../../../src/domains/narratives/services/narrative-storage.service';
import { narrativeGenerationService } from '../../../../src/domains/narratives/services/narrative-generation.service';
import { APIGatewayProxyEvent } from 'aws-lambda';
import { Narrative } from '../../../../src/domains/narratives/types/narrative.types';

// Mock du service de stockage
import { beforeEach, describe, expect, it, test, vi } from 'vitest';

vi.mock('../../../../src/domains/narratives/services/narrative-storage.service', () => ({
  narrativeStorageService: {
    getNarrativesBySolutionMatrix: vi.fn(),
    getNarrativesByCvp: vi.fn(),
    getNarrativesByBusinessPlan: vi.fn(),
    getNarrative: vi.fn(),
    storeNarrative: vi.fn(),
    updateNarrative: vi.fn(),
    deleteNarrative: vi.fn()
  }
}));

// Mock du service de génération
vi.mock('../../../../src/domains/narratives/services/narrative-generation.service', () => ({
  narrativeGenerationService: {
    generateNarrative: vi.fn(),
    getLastPrompt: vi.fn()
  }
}));

describe('NarrativeController', () => {
  let controller: NarrativeController;
  const mockNarrativeStorageService = narrativeStorageService as jest.Mocked<typeof narrativeStorageService>;

  beforeEach(() => {
    // Réinitialiser les mocks
    vi.clearAllMocks();

    // Créer une nouvelle instance du contrôleur
    controller = new NarrativeController();
  });

  describe('getNarrativesBySolutionMatrix', () => {
    it('should return narratives for a solution matrix', async () => {
      // Créer des données de test
      const mockNarratives: Narrative[] = [
        {
          id: 'narrative-1',
          version: 1,
          solutionMatrixId: 'matrix-123',
          content: 'Contenu du narrative 1',
          createdAt: '2023-01-01T00:00:00.000Z',
          updatedAt: '2023-01-01T00:00:00.000Z',
          createdBy: 'user-123',
          isGenerated: true
        },
        {
          id: 'narrative-2',
          version: 2,
          solutionMatrixId: 'matrix-123',
          content: 'Contenu du narrative 2',
          createdAt: '2023-01-02T00:00:00.000Z',
          updatedAt: '2023-01-02T00:00:00.000Z',
          createdBy: 'user-123',
          isGenerated: false
        }
      ];

      // Configurer le mock pour retourner les narratives
      mockNarrativeStorageService.getNarrativesBySolutionMatrix.mockResolvedValue(mockNarratives);

      // Créer un événement API Gateway simulé
      const event = {
        pathParameters: {
          solutionMatrixId: 'matrix-123'
        }
      } as unknown as APIGatewayProxyEvent;

      // Appeler la méthode
      const result = await controller.getNarrativesBySolutionMatrix(event);

      // Vérifier que le service a été appelé correctement
      expect(mockNarrativeStorageService.getNarrativesBySolutionMatrix).toHaveBeenCalledWith('matrix-123');

      // Vérifier le résultat
      expect(result.statusCode).toBe(200);

      const body = JSON.parse(result.body);
      expect(body.success).toBe(true);
      expect(body.data).toHaveLength(2);
      expect(body.data[0].id).toBe('narrative-1');
      expect(body.data[1].id).toBe('narrative-2');
    });

    it('should return 400 when solutionMatrixId is missing', async () => {
      // Créer un événement API Gateway simulé sans solutionMatrixId
      const event = {
        pathParameters: {}
      } as unknown as APIGatewayProxyEvent;

      // Appeler la méthode
      const result = await controller.getNarrativesBySolutionMatrix(event);

      // Vérifier le résultat
      expect(result.statusCode).toBe(400);

      const body = JSON.parse(result.body);
      expect(body.success).toBe(false);
      expect(body.error).toContain('ID de la matrice de solutions est requis');
    });

    it('should return 500 when an error occurs', async () => {
      // Configurer le mock pour lancer une erreur
      mockNarrativeStorageService.getNarrativesBySolutionMatrix.mockRejectedValue(new Error('Test error'));

      // Créer un événement API Gateway simulé
      const event = {
        pathParameters: {
          solutionMatrixId: 'matrix-123'
        }
      } as unknown as APIGatewayProxyEvent;

      // Appeler la méthode
      const result = await controller.getNarrativesBySolutionMatrix(event);

      // Vérifier le résultat
      expect(result.statusCode).toBe(500);

      const body = JSON.parse(result.body);
      expect(body.success).toBe(false);
      expect(body.error).toContain('Test error');
    });
  });

  describe('getNarrativesByCvp', () => {
    it('should return narratives for a CVP', async () => {
      // Créer des données de test
      const mockNarratives: Narrative[] = [
        {
          id: 'narrative-1',
          version: 1,
          cvpId: 'cvp-123',
          content: 'Contenu du narrative 1',
          createdAt: '2023-01-01T00:00:00.000Z',
          updatedAt: '2023-01-01T00:00:00.000Z',
          createdBy: 'user-123',
          isGenerated: true
        },
        {
          id: 'narrative-2',
          version: 2,
          cvpId: 'cvp-123',
          content: 'Contenu du narrative 2',
          createdAt: '2023-01-02T00:00:00.000Z',
          updatedAt: '2023-01-02T00:00:00.000Z',
          createdBy: 'user-123',
          isGenerated: false
        }
      ];

      // Configurer le mock pour retourner les narratives
      mockNarrativeStorageService.getNarrativesByCvp.mockResolvedValue(mockNarratives);

      // Créer un événement API Gateway simulé
      const event = {
        pathParameters: {
          cvpId: 'cvp-123'
        }
      } as unknown as APIGatewayProxyEvent;

      // Appeler la méthode
      const result = await controller.getNarrativesByCvp(event);

      // Vérifier que le service a été appelé correctement
      expect(mockNarrativeStorageService.getNarrativesByCvp).toHaveBeenCalledWith('cvp-123');

      // Vérifier le résultat
      expect(result.statusCode).toBe(200);

      const body = JSON.parse(result.body);
      expect(body.success).toBe(true);
      expect(body.data).toHaveLength(2);
      expect(body.data[0].id).toBe('narrative-1');
      expect(body.data[1].id).toBe('narrative-2');
    });

    it('should return 400 when cvpId is missing', async () => {
      // Créer un événement API Gateway simulé sans cvpId
      const event = {
        pathParameters: {}
      } as unknown as APIGatewayProxyEvent;

      // Appeler la méthode
      const result = await controller.getNarrativesByCvp(event);

      // Vérifier le résultat
      expect(result.statusCode).toBe(400);

      const body = JSON.parse(result.body);
      expect(body.success).toBe(false);
      expect(body.error).toContain('ID du CVP est requis');
    });

    it('should return 500 when an error occurs', async () => {
      // Configurer le mock pour lancer une erreur
      mockNarrativeStorageService.getNarrativesByCvp.mockRejectedValue(new Error('Test error'));

      // Créer un événement API Gateway simulé
      const event = {
        pathParameters: {
          cvpId: 'cvp-123'
        }
      } as unknown as APIGatewayProxyEvent;

      // Appeler la méthode
      const result = await controller.getNarrativesByCvp(event);

      // Vérifier le résultat
      expect(result.statusCode).toBe(500);

      const body = JSON.parse(result.body);
      expect(body.success).toBe(false);
      expect(body.error).toContain('Test error');
    });
  });

  describe('getNarrativeByIdAndVersion', () => {
    it('should return a specific narrative version', async () => {
      // Créer des données de test
      const mockNarrative: Narrative = {
        id: 'narrative-1',
        version: 2,
        solutionMatrixId: 'matrix-123',
        content: 'Contenu du narrative version 2',
        createdAt: '2023-01-02T00:00:00.000Z',
        updatedAt: '2023-01-02T00:00:00.000Z',
        createdBy: 'user-123',
        isGenerated: false
      };

      // Configurer le mock pour retourner le narrative
      mockNarrativeStorageService.getNarrative.mockResolvedValue(mockNarrative);

      // Créer un événement API Gateway simulé
      const event = {
        pathParameters: {
          id: 'narrative-1',
          version: '2'
        }
      } as unknown as APIGatewayProxyEvent;

      // Appeler la méthode
      const result = await controller.getNarrativeByIdAndVersion(event);

      // Vérifier que le service a été appelé correctement
      expect(mockNarrativeStorageService.getNarrative).toHaveBeenCalledWith('narrative-1', 2);

      // Vérifier le résultat
      expect(result.statusCode).toBe(200);

      const body = JSON.parse(result.body);
      expect(body.success).toBe(true);
      expect(body.data.id).toBe('narrative-1');
      expect(body.data.version).toBe(2);
      expect(body.data.content).toBe('Contenu du narrative version 2');
    });

    it('should return 400 when id is missing', async () => {
      // Créer un événement API Gateway simulé sans id
      const event = {
        pathParameters: {
          version: '2'
        }
      } as unknown as APIGatewayProxyEvent;

      // Appeler la méthode
      const result = await controller.getNarrativeByIdAndVersion(event);

      // Vérifier le résultat
      expect(result.statusCode).toBe(400);

      const body = JSON.parse(result.body);
      expect(body.success).toBe(false);
      expect(body.error).toContain('ID du narrative est requis');
    });

    it('should return 400 when version is missing', async () => {
      // Créer un événement API Gateway simulé sans version
      const event = {
        pathParameters: {
          id: 'narrative-1'
        }
      } as unknown as APIGatewayProxyEvent;

      // Appeler la méthode
      const result = await controller.getNarrativeByIdAndVersion(event);

      // Vérifier le résultat
      expect(result.statusCode).toBe(400);

      const body = JSON.parse(result.body);
      expect(body.success).toBe(false);
      expect(body.error).toContain('version du narrative est requise');
    });

    it('should return 400 when version is not a number', async () => {
      // Créer un événement API Gateway simulé avec une version non numérique
      const event = {
        pathParameters: {
          id: 'narrative-1',
          version: 'abc'
        }
      } as unknown as APIGatewayProxyEvent;

      // Appeler la méthode
      const result = await controller.getNarrativeByIdAndVersion(event);

      // Vérifier le résultat
      expect(result.statusCode).toBe(400);

      const body = JSON.parse(result.body);
      expect(body.success).toBe(false);
      expect(body.error).toContain('version doit être un nombre');
    });

    it('should return 404 when narrative is not found', async () => {
      // Configurer le mock pour retourner null (narrative non trouvé)
      mockNarrativeStorageService.getNarrative.mockResolvedValue(null);

      // Créer un événement API Gateway simulé
      const event = {
        pathParameters: {
          id: 'narrative-999',
          version: '2'
        }
      } as unknown as APIGatewayProxyEvent;

      // Appeler la méthode
      const result = await controller.getNarrativeByIdAndVersion(event);

      // Vérifier le résultat
      expect(result.statusCode).toBe(404);

      const body = JSON.parse(result.body);
      expect(body.success).toBe(false);
      expect(body.error).toContain('non trouvé');
    });

    it('should return 500 when an error occurs', async () => {
      // Configurer le mock pour lancer une erreur
      mockNarrativeStorageService.getNarrative.mockRejectedValue(new Error('Test error'));

      // Créer un événement API Gateway simulé
      const event = {
        pathParameters: {
          id: 'narrative-1',
          version: '2'
        }
      } as unknown as APIGatewayProxyEvent;

      // Appeler la méthode
      const result = await controller.getNarrativeByIdAndVersion(event);

      // Vérifier le résultat
      expect(result.statusCode).toBe(500);

      const body = JSON.parse(result.body);
      expect(body.success).toBe(false);
      expect(body.error).toContain('Test error');
    });
  });

  describe('updateNarrative', () => {
    it('should update a narrative and create a new version', async () => {
      // Créer des données de test
      const mockUpdatedNarrative: Narrative = {
        id: 'narrative-1',
        version: 2,
        solutionMatrixId: 'matrix-123',
        content: 'Contenu du narrative mis à jour',
        createdAt: '2023-01-01T00:00:00.000Z',
        updatedAt: '2023-01-02T00:00:00.000Z',
        createdBy: 'user-123',
        isGenerated: false
      };

      // Configurer le mock pour retourner le narrative mis à jour
      mockNarrativeStorageService.updateNarrative.mockResolvedValue(mockUpdatedNarrative);

      // Créer un événement API Gateway simulé
      const event = {
        pathParameters: {
          id: 'narrative-1'
        },
        body: JSON.stringify({
          content: 'Contenu du narrative mis à jour',
          userId: 'user-123'
        })
      } as unknown as APIGatewayProxyEvent;

      // Appeler la méthode
      const result = await controller.updateNarrative(event);

      // Vérifier que le service a été appelé correctement
      expect(mockNarrativeStorageService.updateNarrative).toHaveBeenCalledWith(
        'narrative-1',
        'Contenu du narrative mis à jour',
        'user-123'
      );

      // Vérifier le résultat
      expect(result.statusCode).toBe(200);

      const body = JSON.parse(result.body);
      expect(body.success).toBe(true);
      expect(body.data).toEqual(mockUpdatedNarrative);
      expect(body.message).toContain('mis à jour avec succès');
      expect(body.message).toContain('version: 2');
    });

    it('should return 400 when id is missing', async () => {
      // Créer un événement API Gateway simulé sans id
      const event = {
        pathParameters: {},
        body: JSON.stringify({
          content: 'Contenu du narrative mis à jour',
          userId: 'user-123'
        })
      } as unknown as APIGatewayProxyEvent;

      // Appeler la méthode
      const result = await controller.updateNarrative(event);

      // Vérifier le résultat
      expect(result.statusCode).toBe(400);

      const body = JSON.parse(result.body);
      expect(body.success).toBe(false);
      expect(body.error).toContain('ID du narrative est requis');
    });

    it('should return 400 when request body is missing', async () => {
      // Créer un événement API Gateway simulé sans corps
      const event = {
        pathParameters: {
          id: 'narrative-1'
        }
      } as unknown as APIGatewayProxyEvent;

      // Appeler la méthode
      const result = await controller.updateNarrative(event);

      // Vérifier le résultat
      expect(result.statusCode).toBe(400);

      const body = JSON.parse(result.body);
      expect(body.success).toBe(false);
      expect(body.error).toContain('corps de la requête est requis');
    });

    it('should return 400 when content is missing', async () => {
      // Créer un événement API Gateway simulé sans contenu
      const event = {
        pathParameters: {
          id: 'narrative-1'
        },
        body: JSON.stringify({
          userId: 'user-123'
        })
      } as unknown as APIGatewayProxyEvent;

      // Appeler la méthode
      const result = await controller.updateNarrative(event);

      // Vérifier le résultat
      expect(result.statusCode).toBe(400);

      const body = JSON.parse(result.body);
      expect(body.success).toBe(false);
      expect(body.error).toContain('contenu du narrative est requis');
    });

    it('should return 400 when userId is missing', async () => {
      // Créer un événement API Gateway simulé sans userId
      const event = {
        pathParameters: {
          id: 'narrative-1'
        },
        body: JSON.stringify({
          content: 'Contenu du narrative mis à jour'
        })
      } as unknown as APIGatewayProxyEvent;

      // Appeler la méthode
      const result = await controller.updateNarrative(event);

      // Vérifier le résultat
      expect(result.statusCode).toBe(400);

      const body = JSON.parse(result.body);
      expect(body.success).toBe(false);
      expect(body.error).toContain('ID de l\'utilisateur est requis');
    });

    it('should return 404 when narrative is not found', async () => {
      // Configurer le mock pour lancer une erreur de narrative non trouvé
      mockNarrativeStorageService.updateNarrative.mockRejectedValue(new Error('Narrative avec ID narrative-999 non trouvé'));

      // Créer un événement API Gateway simulé
      const event = {
        pathParameters: {
          id: 'narrative-999'
        },
        body: JSON.stringify({
          content: 'Contenu du narrative mis à jour',
          userId: 'user-123'
        })
      } as unknown as APIGatewayProxyEvent;

      // Appeler la méthode
      const result = await controller.updateNarrative(event);

      // Vérifier le résultat
      expect(result.statusCode).toBe(404);

      const body = JSON.parse(result.body);
      expect(body.success).toBe(false);
      expect(body.error).toContain('non trouvé');
    });

    it('should return 400 when content is too long', async () => {
      // Configurer le mock pour lancer une erreur de contenu trop long
      mockNarrativeStorageService.updateNarrative.mockRejectedValue(new Error('Le contenu du narrative est trop long (6000 caractères). La limite est de 5000 caractères.'));

      // Créer un événement API Gateway simulé
      const event = {
        pathParameters: {
          id: 'narrative-1'
        },
        body: JSON.stringify({
          content: 'Contenu très long...',
          userId: 'user-123'
        })
      } as unknown as APIGatewayProxyEvent;

      // Appeler la méthode
      const result = await controller.updateNarrative(event);

      // Vérifier le résultat
      expect(result.statusCode).toBe(400);

      const body = JSON.parse(result.body);
      expect(body.success).toBe(false);
      expect(body.error).toContain('trop long');
    });

    it('should return 500 when an error occurs', async () => {
      // Configurer le mock pour lancer une erreur
      mockNarrativeStorageService.updateNarrative.mockRejectedValue(new Error('Test error'));

      // Créer un événement API Gateway simulé
      const event = {
        pathParameters: {
          id: 'narrative-1'
        },
        body: JSON.stringify({
          content: 'Contenu du narrative mis à jour',
          userId: 'user-123'
        })
      } as unknown as APIGatewayProxyEvent;

      // Appeler la méthode
      const result = await controller.updateNarrative(event);

      // Vérifier le résultat
      expect(result.statusCode).toBe(500);

      const body = JSON.parse(result.body);
      expect(body.success).toBe(false);
      expect(body.error).toContain('Test error');
    });
  });

  describe('deleteNarrative', () => {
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

  describe('generateNarrative', () => {
    const mockNarrativeGenerationService = narrativeGenerationService as jest.Mocked<typeof narrativeGenerationService>;

    it('should generate a narrative for a solution matrix', async () => {
      // Créer des données de test
      const mockGeneratedNarrative: Narrative = {
        id: 'narrative-1',
        version: 1,
        solutionMatrixId: 'matrix-123',
        content: 'Contenu du narrative généré',
        createdAt: '2023-01-01T00:00:00.000Z',
        updatedAt: '2023-01-01T00:00:00.000Z',
        createdBy: 'user-123',
        isGenerated: true
      };

      // Configurer les mocks
      mockNarrativeGenerationService.generateNarrative.mockResolvedValue(mockGeneratedNarrative);
      mockNarrativeStorageService.storeNarrative.mockResolvedValue(mockGeneratedNarrative);

      // Créer un événement API Gateway simulé
      const event = {
        body: JSON.stringify({
          solutionMatrixId: 'matrix-123',
          userId: 'user-123'
        })
      } as unknown as APIGatewayProxyEvent;

      // Appeler la méthode
      const result = await controller.generateNarrative(event);

      // Vérifier que les services ont été appelés correctement
      expect(mockNarrativeGenerationService.generateNarrative).toHaveBeenCalledWith('solution-matrix', 'matrix-123', 'user-123', 'fr', undefined);
      expect(mockNarrativeStorageService.storeNarrative).toHaveBeenCalledWith(mockGeneratedNarrative);

      // Vérifier le résultat
      expect(result.statusCode).toBe(201);

      const body = JSON.parse(result.body);
      expect(body.success).toBe(true);
      expect(body.data).toEqual(mockGeneratedNarrative);
      expect(body.message).toContain('généré avec succès');
    });

    it('should generate a narrative for a CVP', async () => {
      // Créer des données de test
      const mockGeneratedNarrative: Narrative = {
        id: 'narrative-1',
        version: 1,
        cvpId: 'cvp-123',
        content: 'Contenu du narrative généré',
        createdAt: '2023-01-01T00:00:00.000Z',
        updatedAt: '2023-01-01T00:00:00.000Z',
        createdBy: 'user-123',
        isGenerated: true
      };

      // Configurer les mocks
      mockNarrativeGenerationService.generateNarrative.mockResolvedValue(mockGeneratedNarrative);
      mockNarrativeStorageService.storeNarrative.mockResolvedValue(mockGeneratedNarrative);

      // Créer un événement API Gateway simulé
      const event = {
        body: JSON.stringify({
          cvpId: 'cvp-123',
          userId: 'user-123'
        })
      } as unknown as APIGatewayProxyEvent;

      // Appeler la méthode
      const result = await controller.generateNarrative(event);

      // Vérifier que les services ont été appelés correctement
      expect(mockNarrativeGenerationService.generateNarrative).toHaveBeenCalledWith('cvp', 'cvp-123', 'user-123', 'fr', undefined);
      expect(mockNarrativeStorageService.storeNarrative).toHaveBeenCalledWith(mockGeneratedNarrative);

      // Vérifier le résultat
      expect(result.statusCode).toBe(201);

      const body = JSON.parse(result.body);
      expect(body.success).toBe(true);
      expect(body.data).toEqual(mockGeneratedNarrative);
      expect(body.message).toContain('généré avec succès');
    });

    it('should return 400 when request body is missing', async () => {
      // Créer un événement API Gateway simulé sans corps
      const event = {} as unknown as APIGatewayProxyEvent;

      // Appeler la méthode
      const result = await controller.generateNarrative(event);

      // Vérifier le résultat
      expect(result.statusCode).toBe(400);

      const body = JSON.parse(result.body);
      expect(body.success).toBe(false);
      expect(body.error).toContain('corps de la requête est requis');
    });

    it('should return 400 when userId is missing', async () => {
      // Créer un événement API Gateway simulé sans userId
      const event = {
        body: JSON.stringify({
          solutionMatrixId: 'matrix-123'
        })
      } as unknown as APIGatewayProxyEvent;

      // Appeler la méthode
      const result = await controller.generateNarrative(event);

      // Vérifier le résultat
      expect(result.statusCode).toBe(400);

      const body = JSON.parse(result.body);
      expect(body.success).toBe(false);
      expect(body.error).toContain('ID de l\'utilisateur est requis');
    });

    it('should return 400 when both solutionMatrixId and cvpId are missing', async () => {
      // Créer un événement API Gateway simulé sans solutionMatrixId ni cvpId
      const event = {
        body: JSON.stringify({
          userId: 'user-123'
        })
      } as unknown as APIGatewayProxyEvent;

      // Appeler la méthode
      const result = await controller.generateNarrative(event);

      // Vérifier le résultat
      expect(result.statusCode).toBe(400);

      const body = JSON.parse(result.body);
      expect(body.success).toBe(false);
      expect(body.error).toContain('L\'ID de la matrice de solutions, du CVP ou du Business Plan est requis');
    });

    it('should return 400 when both solutionMatrixId and cvpId are provided', async () => {
      // Créer un événement API Gateway simulé avec solutionMatrixId et cvpId
      const event = {
        body: JSON.stringify({
          solutionMatrixId: 'matrix-123',
          cvpId: 'cvp-123',
          userId: 'user-123'
        })
      } as unknown as APIGatewayProxyEvent;

      // Appeler la méthode
      const result = await controller.generateNarrative(event);

      // Vérifier le résultat
      expect(result.statusCode).toBe(400);

      const body = JSON.parse(result.body);
      expect(body.success).toBe(false);
      expect(body.error).toContain('Vous ne pouvez spécifier qu\'un seul type de source');
    });

    it('should return 400 when validation fails', async () => {
      // Configurer le mock pour lancer une erreur de validation
      mockNarrativeGenerationService.generateNarrative.mockRejectedValue(new Error('Validation échouée: données incomplètes'));

      // Créer un événement API Gateway simulé
      const event = {
        body: JSON.stringify({
          solutionMatrixId: 'matrix-123',
          userId: 'user-123'
        })
      } as unknown as APIGatewayProxyEvent;

      // Appeler la méthode
      const result = await controller.generateNarrative(event);

      // Vérifier le résultat
      expect(result.statusCode).toBe(400);

      const body = JSON.parse(result.body);
      expect(body.success).toBe(false);
      expect(body.error).toContain('Validation échouée');
    });

    it('should return 500 when an error occurs', async () => {
      // Configurer le mock pour lancer une erreur
      mockNarrativeGenerationService.generateNarrative.mockRejectedValue(new Error('Test error'));

      // Créer un événement API Gateway simulé
      const event = {
        body: JSON.stringify({
          solutionMatrixId: 'matrix-123',
          userId: 'user-123'
        })
      } as unknown as APIGatewayProxyEvent;

      // Appeler la méthode
      const result = await controller.generateNarrative(event);

      // Vérifier le résultat
      expect(result.statusCode).toBe(500);

      const body = JSON.parse(result.body);
      expect(body.success).toBe(false);
      expect(body.error).toContain('Test error');
    });
  });

  describe('getNarrativesByBusinessPlan', () => {
    it('should return narratives for a business plan', async () => {
      // Créer des données de test
      const mockNarratives: Narrative[] = [
        {
          id: 'narrative-1',
          version: 1,
          businessPlanId: 'bp-123',
          content: 'Contenu du narrative 1',
          createdAt: '2023-01-01T00:00:00.000Z',
          updatedAt: '2023-01-01T00:00:00.000Z',
          createdBy: 'user-123',
          isGenerated: true
        },
        {
          id: 'narrative-2',
          version: 2,
          businessPlanId: 'bp-123',
          content: 'Contenu du narrative 2',
          createdAt: '2023-01-02T00:00:00.000Z',
          updatedAt: '2023-01-02T00:00:00.000Z',
          createdBy: 'user-123',
          isGenerated: false
        }
      ];

      // Configurer le mock pour retourner les narratives
      mockNarrativeStorageService.getNarrativesByBusinessPlan.mockResolvedValue(mockNarratives);

      // Créer un événement API Gateway simulé
      const event = {
        pathParameters: {
          businessPlanId: 'bp-123'
        }
      } as unknown as APIGatewayProxyEvent;

      // Appeler la méthode
      const result = await controller.getNarrativesByBusinessPlan(event);

      // Vérifier que le service a été appelé correctement
      expect(mockNarrativeStorageService.getNarrativesByBusinessPlan).toHaveBeenCalledWith('bp-123');

      // Vérifier le résultat
      expect(result.statusCode).toBe(200);

      const body = JSON.parse(result.body);
      expect(body.success).toBe(true);
      expect(body.data).toHaveLength(2);
      expect(body.data[0].id).toBe('narrative-1');
      expect(body.data[1].id).toBe('narrative-2');
      expect(body.message).toContain('2 narrative(s) trouvé(s)');
    });

    it('should return 400 when businessPlanId is missing', async () => {
      // Créer un événement API Gateway simulé sans businessPlanId
      const event = {
        pathParameters: {}
      } as unknown as APIGatewayProxyEvent;

      // Appeler la méthode
      const result = await controller.getNarrativesByBusinessPlan(event);

      // Vérifier le résultat
      expect(result.statusCode).toBe(400);

      const body = JSON.parse(result.body);
      expect(body.success).toBe(false);
      expect(body.error).toContain('ID du Business Plan est requis');
    });

    it('should return 500 when an error occurs', async () => {
      // Configurer le mock pour lancer une erreur
      mockNarrativeStorageService.getNarrativesByBusinessPlan.mockRejectedValue(new Error('Database error'));

      // Créer un événement API Gateway simulé
      const event = {
        pathParameters: {
          businessPlanId: 'bp-123'
        }
      } as unknown as APIGatewayProxyEvent;

      // Appeler la méthode
      const result = await controller.getNarrativesByBusinessPlan(event);

      // Vérifier le résultat
      expect(result.statusCode).toBe(500);

      const body = JSON.parse(result.body);
      expect(body.success).toBe(false);
      expect(body.error).toContain('Database error');
    });
  });

  describe('getPrompt', () => {
    const mockNarrativeGenerationService = narrativeGenerationService as jest.Mocked<typeof narrativeGenerationService>;

    it('should return the last prompt', async () => {
      // Configurer le mock pour retourner un prompt
      mockNarrativeGenerationService.getLastPrompt.mockReturnValue('Test prompt content');

      // Créer un événement API Gateway simulé
      const event = {
        pathParameters: {
          id: 'narrative-123'
        }
      } as unknown as APIGatewayProxyEvent;

      // Appeler la méthode
      const result = await controller.getPrompt(event);

      // Vérifier le résultat
      expect(result.statusCode).toBe(200);

      const body = JSON.parse(result.body);
      expect(body.success).toBe(true);
      expect(body.prompt).toBe('Test prompt content');
    });

    it('should return default message when no prompt is available', async () => {
      // Configurer le mock pour retourner une chaîne vide
      mockNarrativeGenerationService.getLastPrompt.mockReturnValue('');

      // Créer un événement API Gateway simulé
      const event = {
        pathParameters: {
          id: 'narrative-123'
        }
      } as unknown as APIGatewayProxyEvent;

      // Appeler la méthode
      const result = await controller.getPrompt(event);

      // Vérifier le résultat
      expect(result.statusCode).toBe(200);

      const body = JSON.parse(result.body);
      expect(body.success).toBe(true);
      expect(body.prompt).toBe('Aucun prompt disponible pour ce narrative');
    });

    it('should return 400 when id is missing', async () => {
      // Créer un événement API Gateway simulé sans id
      const event = {
        pathParameters: {}
      } as unknown as APIGatewayProxyEvent;

      // Appeler la méthode
      const result = await controller.getPrompt(event);

      // Vérifier le résultat
      expect(result.statusCode).toBe(400);

      const body = JSON.parse(result.body);
      expect(body.success).toBe(false);
      expect(body.error).toContain('ID du narrative est requis');
    });

    it('should return 500 when an error occurs', async () => {
      // Configurer le mock pour lancer une erreur
      mockNarrativeGenerationService.getLastPrompt.mockImplementation(() => {
        throw new Error('Service error');
      });

      // Créer un événement API Gateway simulé
      const event = {
        pathParameters: {
          id: 'narrative-123'
        }
      } as unknown as APIGatewayProxyEvent;

      // Appeler la méthode
      const result = await controller.getPrompt(event);

      // Vérifier le résultat
      expect(result.statusCode).toBe(500);

      const body = JSON.parse(result.body);
      expect(body.success).toBe(false);
      expect(body.error).toContain('Service error');
    });
  });

  // Coverage Placeholders supprimés - voir COVERAGE-IMPROVEMENTS-2025-10-20.md
});