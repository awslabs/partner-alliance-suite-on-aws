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

  describe('SWOT Integration', () => {
    const mockBusinessPlanData = {
      id: 'bp-123',
      name: 'Business Plan Test',
      description: 'Description du business plan',
      data: {
        title: 'Partenariat AWS 2024',
        date: '2024-01-15',
        createdAt: '2024-01-01T00:00:00Z',
        updatedAt: '2024-01-01T00:00:00Z',
        createdBy: 'user-123'
      },
      roadmap: {
        workstreams: [
          {
            id: 'ws-1',
            name: 'Migration Cloud',
            description: 'Migration vers AWS',
            activities: [
              {
                id: 'act-1',
                name: 'Évaluation',
                description: 'Évaluation de l\'infrastructure',
                startDate: '2024-02-01',
                endDate: '2024-02-15'
              }
            ]
          }
        ],
        milestones: [
          {
            id: 'ms-1',
            name: 'Go-Live',
            description: 'Mise en production',
            targetDate: '2024-06-01',
            workstreamId: 'ws-1'
          }
        ]
      },
      swotAnalysis: {
        strengths: [
          {
            id: 'str-1',
            category: 'strengths' as const,
            title: 'Expertise technique',
            description: 'Équipe expérimentée en cloud',
            actionPlan: 'Développer des centres d\'excellence',
            position: { x: 100, y: 100 }
          }
        ],
        weaknesses: [
          {
            id: 'weak-1',
            category: 'weaknesses' as const,
            title: 'Budget limité',
            description: 'Contraintes budgétaires',
            actionPlan: 'Optimiser les coûts et chercher des financements',
            position: { x: 100, y: 200 }
          }
        ],
        opportunities: [
          {
            id: 'opp-1',
            category: 'opportunities' as const,
            title: 'Marché en croissance',
            description: 'Demande croissante pour le cloud',
            actionPlan: 'Accélérer la commercialisation',
            position: { x: 200, y: 100 }
          }
        ],
        threats: [
          {
            id: 'thr-1',
            category: 'threats' as const,
            title: 'Concurrence',
            description: 'Concurrents agressifs',
            actionPlan: 'Différenciation par la valeur ajoutée',
            position: { x: 200, y: 200 }
          }
        ]
      }
    };

    describe('generateNarrative avec Business Plan et SWOT', () => {
      it('devrait générer un narrative avec intégration SWOT complète', async () => {
        // Arrange
        mockSourceDataService.getSourceData.mockResolvedValue(mockBusinessPlanData);

        // Act
        const result = await service.generateNarrative('business-plan', 'bp-123', 'user-123');

        // Assert
        expect(result).toBeDefined();
        expect(result.businessPlanId).toBe('bp-123');
        expect(result.content).toBe('Generated narrative content');
        expect(result.isGenerated).toBe(true);
        
        // Vérifier que le prompt contient les données SWOT
        const lastPrompt = service.getLastPrompt();
        expect(lastPrompt).toContain('ANALYSE SWOT INTÉGRÉE');
        expect(lastPrompt).toContain('FORCES (facteurs internes positifs)');
        expect(lastPrompt).toContain('Expertise technique');
        expect(lastPrompt).toContain('Plan d\'amplification: Développer des centres d\'excellence');
        expect(lastPrompt).toContain('FAIBLESSES (facteurs internes négatifs)');
        expect(lastPrompt).toContain('Budget limité');
        expect(lastPrompt).toContain('Plan de mitigation: Optimiser les coûts');
        expect(lastPrompt).toContain('OPPORTUNITÉS (facteurs externes positifs)');
        expect(lastPrompt).toContain('Marché en croissance');
        expect(lastPrompt).toContain('Plan d\'accélération: Accélérer la commercialisation');
        expect(lastPrompt).toContain('RISQUES (facteurs externes négatifs)');
        expect(lastPrompt).toContain('Concurrence');
        expect(lastPrompt).toContain('Plan d\'adressage: Différenciation par la valeur ajoutée');
      });

      it('devrait générer un narrative sans SWOT si analyse manquante', async () => {
        // Arrange
        const businessPlanWithoutSwot = {
          ...mockBusinessPlanData,
          swotAnalysis: undefined
        };
        mockSourceDataService.getSourceData.mockResolvedValue(businessPlanWithoutSwot);

        // Act
        const result = await service.generateNarrative('business-plan', 'bp-123', 'user-123');

        // Assert
        expect(result).toBeDefined();
        expect(result.businessPlanId).toBe('bp-123');
        
        // Vérifier que le prompt ne contient pas de données SWOT
        const lastPrompt = service.getLastPrompt();
        expect(lastPrompt).not.toContain('ANALYSE SWOT INTÉGRÉE');
        expect(lastPrompt).not.toContain('INSTRUCTIONS SPÉCIALES SWOT');
      });

      it('devrait générer un narrative avec SWOT partielle', async () => {
        // Arrange
        const businessPlanWithPartialSwot = {
          ...mockBusinessPlanData,
          swotAnalysis: {
            strengths: mockBusinessPlanData.swotAnalysis.strengths,
            weaknesses: [],
            opportunities: mockBusinessPlanData.swotAnalysis.opportunities,
            threats: []
          }
        };
        mockSourceDataService.getSourceData.mockResolvedValue(businessPlanWithPartialSwot);

        // Act
        const result = await service.generateNarrative('business-plan', 'bp-123', 'user-123');

        // Assert
        expect(result).toBeDefined();
        
        // Vérifier que le prompt contient les données SWOT disponibles
        const lastPrompt = service.getLastPrompt();
        expect(lastPrompt).toContain('ANALYSE SWOT INTÉGRÉE');
        expect(lastPrompt).toContain('FORCES (facteurs internes positifs)');
        expect(lastPrompt).toContain('OPPORTUNITÉS (facteurs externes positifs)');
        expect(lastPrompt).not.toContain('FAIBLESSES (facteurs internes négatifs)');
        expect(lastPrompt).not.toContain('RISQUES (facteurs externes négatifs)');
      });
    });

    describe('generateNarrativeWithMissingElementsDetection', () => {
      it('devrait détecter les éléments SWOT manquants', async () => {
        // Arrange
        const businessPlanWithIncompleteSwot = {
          id: 'bp-123',
          name: 'Business Plan Test',
          description: 'Description',
          data: { title: 'Test', date: '2024-01-01' },
          swotAnalysis: {
            strengths: [
              {
                id: 'str-1',
                category: 'strengths' as const,
                title: 'Force 1',
                description: 'Description',
                actionPlan: '', // Plan d'action manquant
                position: { x: 100, y: 100 }
              }
            ],
            weaknesses: [], // Catégorie manquante
            opportunities: [
              {
                id: 'opp-1',
                category: 'opportunities' as const,
                title: 'Opportunité 1',
                description: 'Description',
                actionPlan: 'Plan complet',
                position: { x: 200, y: 100 }
              }
            ],
            threats: [] // Catégorie manquante
          }
        };

        mockSourceDataService.getSourceData.mockResolvedValue(businessPlanWithIncompleteSwot);

        // Act
        const result = await service.generateNarrativeWithMissingElementsDetection('business-plan', 'bp-123', 'user-123');

        // Assert
        expect(result.narrative).toBeDefined();
        expect(result.missingElements).toContain('Faiblesses (Weaknesses)');
        expect(result.missingElements).toContain('Risques (Threats)');
        expect(result.missingElements).toContain('1 éléments sans plan d\'action');
      });

      it('devrait retourner une liste vide si SWOT complet', async () => {
        // Arrange
        mockSourceDataService.getSourceData.mockResolvedValue(mockBusinessPlanData);

        // Act
        const result = await service.generateNarrativeWithMissingElementsDetection('business-plan', 'bp-123', 'user-123');

        // Assert
        expect(result.narrative).toBeDefined();
        expect(result.missingElements).toHaveLength(0);
      });
    });

    describe('Gestion des erreurs avec business plans', () => {
      it('devrait gérer les erreurs de validation pour business-plan', async () => {
        // Arrange
        mockValidationService.validateSourceData.mockResolvedValue({
          isValid: false,
          errorMessage: 'Business Plan non trouvé'
        });

        // Act & Assert
        await expect(
          service.generateNarrative('business-plan', 'bp-invalid', 'user-123')
        ).rejects.toThrow('Validation échouée: Business Plan non trouvé');
      });

      it('devrait gérer les types de source invalides', async () => {
        // Arrange
        mockValidationService.validateSourceData.mockResolvedValue({
          isValid: false,
          errorMessage: 'Type de source invalide: invalid-type'
        });

        // Act & Assert
        await expect(
          service.generateNarrative('invalid-type', 'id-123', 'user-123')
        ).rejects.toThrow('Validation échouée: Type de source invalide: invalid-type');
      });
    });
  });
});