import { NarrativeGenerationService } from '../../../../src/domains/narratives/services/narrative-generation.service';
import { bedrockService } from '../../../../src/domains/narratives/services/bedrock.service';
import { sourceDataService } from '../../../../src/domains/narratives/services/source-data.service';
import { validationService } from '../../../../src/domains/narratives/services/validation.service';
import { SourceType } from '../../../../src/domains/narratives/types/narrative.types';

// Mock des services
jest.mock('../../../../src/domains/narratives/services/bedrock.service', () => ({
  bedrockService: {
    generateText: jest.fn().mockResolvedValue('Generated narrative content'),
    isConfigured: jest.fn().mockReturnValue(true)
  }
}));

jest.mock('../../../../src/domains/narratives/services/source-data.service', () => ({
  sourceDataService: {
    getSourceData: jest.fn().mockResolvedValue({
      id: 'test-matrix-1',
      name: 'Test Solution Matrix',
      description: 'Test description',
      data: {
        verticalHeaders: ['Service 1', 'Service 2'],
        horizontalHeaders: ['Critère 1', 'Critère 2'],
        cells: {
          '0-0': 'Contenu cellule 1',
          '0-1': 'Contenu cellule 2'
        }
      },
      roadmap: {
        workstreams: [
          {
            id: 'ws1',
            name: 'Workstream 1',
            description: 'Description du workstream',
            activities: []
          }
        ],
        milestones: [
          {
            id: 'ms1',
            name: 'Milestone 1',
            description: 'Description du milestone',
            targetDate: '2024-12-31',
            workstreamId: 'ws1'
          }
        ]
      }
    })
  }
}));

jest.mock('../../../../src/domains/narratives/services/validation.service', () => ({
  validationService: {
    validateSourceData: jest.fn().mockResolvedValue({
      isValid: true,
      errorMessage: null
    })
  }
}));

describe('NarrativeGenerationService - Version simplifiée', () => {
  let service: NarrativeGenerationService;
  const mockBedrockService = bedrockService as jest.Mocked<typeof bedrockService>;
  const mockSourceDataService = sourceDataService as jest.Mocked<typeof sourceDataService>;
  const mockValidationService = validationService as jest.Mocked<typeof validationService>;

  beforeEach(() => {
    service = new NarrativeGenerationService();
    jest.clearAllMocks();
  });

  describe('generateNarrative', () => {
    it('devrait générer un narrative avec succès pour une matrice de solutions', async () => {
      // Arrange
      const sourceType = 'solution-matrix';
      const sourceId = 'test-matrix-1';
      const userId = 'test-user';

      // Act
      const result = await service.generateNarrative(sourceType, sourceId, userId);

      // Assert
      expect(result).toBeDefined();
      expect(result.id).toBeDefined();
      expect(result.version).toBe(1);
      expect(result.content).toBe('Generated narrative content');
      expect(result.solutionMatrixId).toBe(sourceId);
      expect(result.createdBy).toBe(userId);
      expect(result.isGenerated).toBe(true);

      // Vérifier que les services ont été appelés
      expect(mockValidationService.validateSourceData).toHaveBeenCalledWith(sourceType, sourceId);
      expect(mockSourceDataService.getSourceData).toHaveBeenCalledWith(SourceType.SOLUTION_MATRIX, sourceId);
      expect(mockBedrockService.isConfigured).toHaveBeenCalled();
      expect(mockBedrockService.generateText).toHaveBeenCalled();
    });

    it('devrait générer un narrative avec succès pour un CVP', async () => {
      // Arrange
      const sourceType = 'cvp';
      const sourceId = 'test-cvp-1';
      const userId = 'test-user';

      mockSourceDataService.getSourceData.mockResolvedValueOnce({
        id: sourceId,
        name: 'Test CVP',
        description: 'Test CVP description',
        data: {
          problem: 'Test problem',
          solution: 'Test solution',
          benefits: 'Test benefits'
        },
        roadmap: {
          workstreams: [],
          milestones: []
        }
      });

      // Act
      const result = await service.generateNarrative(sourceType, sourceId, userId);

      // Assert
      expect(result).toBeDefined();
      expect(result.cvpId).toBe(sourceId);
      expect(mockSourceDataService.getSourceData).toHaveBeenCalledWith(SourceType.CVP, sourceId);
    });

    it('devrait échouer si la validation des données échoue', async () => {
      // Arrange
      const sourceType = 'solution-matrix';
      const sourceId = 'invalid-matrix';
      const userId = 'test-user';

      mockValidationService.validateSourceData.mockResolvedValueOnce({
        isValid: false,
        errorMessage: 'Données invalides'
      });

      // Act & Assert
      await expect(service.generateNarrative(sourceType, sourceId, userId))
        .rejects.toThrow('Validation échouée: Données invalides');
    });

    it('devrait échouer si Bedrock n\'est pas configuré', async () => {
      // Arrange
      const sourceType = 'solution-matrix';
      const sourceId = 'test-matrix-1';
      const userId = 'test-user';

      mockBedrockService.isConfigured.mockReturnValueOnce(false);

      // Act & Assert
      await expect(service.generateNarrative(sourceType, sourceId, userId))
        .rejects.toThrow('Le service Amazon Bedrock n\'est pas correctement configuré');
    });

    it('devrait construire un prompt simplifié avec les bonnes données', async () => {
      // Arrange
      const sourceType = 'solution-matrix';
      const sourceId = 'test-matrix-1';
      const userId = 'test-user';

      // Act
      await service.generateNarrative(sourceType, sourceId, userId);

      // Assert
      const promptUsed = mockBedrockService.generateText.mock.calls[0][0];
      expect(promptUsed).toContain('TÂCHE: Rédiger un business plan AWS Partnership');
      expect(promptUsed).toContain('CONTEXTE:');
      expect(promptUsed).toContain('- Rôle: Alliance Lead AWS');
      expect(promptUsed).toContain('DONNÉES:');
      expect(promptUsed).toContain('Secteurs clients (défis business): Service 1, Service 2');
      expect(promptUsed).toContain('Gammes de services (solutions AWS): Critère 1, Critère 2');
      expect(promptUsed).toContain('FORMAT: 7 paragraphes fluides');
      expect(promptUsed).toContain('STYLE:');
      expect(promptUsed).toContain('- Français professionnel');
      expect(promptUsed).toContain('- Phrases courtes (15-20 mots)');
    });
  });

  describe('getLastPrompt', () => {
    it('devrait retourner le dernier prompt utilisé', async () => {
      // Arrange
      const sourceType = 'solution-matrix';
      const sourceId = 'test-matrix-1';
      const userId = 'test-user';

      // Act
      await service.generateNarrative(sourceType, sourceId, userId);
      const lastPrompt = service.getLastPrompt();

      // Assert
      expect(lastPrompt).toBeDefined();
      expect(lastPrompt).toContain('TÂCHE: Rédiger un business plan AWS Partnership');
    });

    it('devrait retourner le prompt précédent (variable statique partagée)', () => {
      // Note: La variable lastPrompt est statique et partagée entre les instances
      // Ce test vérifie que le prompt du test précédent est toujours disponible
      
      // Act
      const lastPrompt = service.getLastPrompt();

      // Assert
      expect(lastPrompt).toBeDefined();
      expect(typeof lastPrompt).toBe('string');
    });
  });
});