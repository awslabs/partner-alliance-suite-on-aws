import { NarrativeGenerationService } from '../../../../src/domains/narratives/services/narrative-generation.service';
import { bedrockService } from '../../../../src/domains/narratives/services/bedrock.service';
import { sourceDataService } from '../../../../src/domains/narratives/services/source-data.service';
import { validationService } from '../../../../src/domains/narratives/services/validation.service';
import { SourceType } from '../../../../src/domains/narratives/types/narrative.types';

// Mock des services
import { beforeEach, describe, expect, it, test, vi } from 'vitest';

vi.mock('../../../../src/domains/narratives/services/bedrock.service', () => ({
  bedrockService: {
    generateText: vi.fn().mockResolvedValue('Generated narrative content'),
    isConfigured: vi.fn().mockReturnValue(true)
  }
}));

vi.mock('../../../../src/domains/narratives/services/source-data.service', () => ({
  sourceDataService: {
    getSourceData: vi.fn().mockResolvedValue({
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

vi.mock('../../../../src/domains/narratives/services/validation.service', () => ({
  validationService: {
    validateSourceData: vi.fn().mockResolvedValue({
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
    vi.clearAllMocks();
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
      expect(mockSourceDataService.getSourceData).toHaveBeenCalledWith(SourceType.SOLUTION_MATRIX, sourceId, 'test-user');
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
      expect(mockSourceDataService.getSourceData).toHaveBeenCalledWith(SourceType.CVP, sourceId, 'test-user');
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
        .rejects.toThrow('Impossible de generer le narrative: Validation echouee: Données invalides');
    });

    it('devrait échouer si Bedrock n\'est pas configuré', async () => {
      // Arrange
      const sourceType = 'solution-matrix';
      const sourceId = 'test-matrix-1';
      const userId = 'test-user';

      mockBedrockService.isConfigured.mockReturnValueOnce(false);

      // Act & Assert
      await expect(service.generateNarrative(sourceType, sourceId, userId))
        .rejects.toThrow('Impossible de generer le narrative: Le service Amazon Bedrock n\'est pas correctement configure');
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
      expect(promptUsed).toContain('TACHE: Rediger un business plan AWS Partnership');
      expect(promptUsed).toContain('CONTEXTE:');
      expect(promptUsed).toContain('- Role: Alliance Lead AWS');
      expect(promptUsed).toContain('DONNEES:');
      expect(promptUsed).toContain('Secteurs clients (defis business): Service 1, Service 2');
      expect(promptUsed).toContain('Gammes de services (solutions AWS): Critère 1, Critère 2');
      expect(promptUsed).toContain('FORMAT: 7 paragraphes fluides');
      expect(promptUsed).toContain('STYLE:');
      expect(promptUsed).toContain('- Francais professionnel');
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
      expect(lastPrompt).toContain('TACHE: Rediger un business plan AWS Partnership');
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
        expect(lastPrompt).toContain('ANALYSE SWOT INTEGREE');
        expect(lastPrompt).toContain('FORCES (facteurs internes positifs)');
        expect(lastPrompt).toContain('Expertise technique');
        expect(lastPrompt).toContain('Plan d\'amplification: Développer des centres d\'excellence');
        expect(lastPrompt).toContain('FAIBLESSES (facteurs internes negatifs)');
        expect(lastPrompt).toContain('Budget limité');
        expect(lastPrompt).toContain('Plan de mitigation: Optimiser les coûts');
        expect(lastPrompt).toContain('OPPORTUNITES (facteurs externes positifs)');
        expect(lastPrompt).toContain('Marché en croissance');
        expect(lastPrompt).toContain('Plan d\'acceleration: Accélérer la commercialisation');
        expect(lastPrompt).toContain('RISQUES (facteurs externes negatifs)');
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
        expect(lastPrompt).toContain('ANALYSE SWOT INTEGREE');
        expect(lastPrompt).toContain('FORCES (facteurs internes positifs)');
        expect(lastPrompt).toContain('OPPORTUNITES (facteurs externes positifs)');
        expect(lastPrompt).not.toContain('FAIBLESSES (facteurs internes negatifs)');
        expect(lastPrompt).not.toContain('RISQUES (facteurs externes negatifs)');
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
        expect(result.missingElements).toContain('1 elements sans plan d\'action');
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
        ).rejects.toThrow('Impossible de generer le narrative: Validation echouee: Business Plan non trouvé');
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
        ).rejects.toThrow('Impossible de generer le narrative: Validation echouee: Type de source invalide: invalid-type');
      });
    });

    // ✅ NOUVEAUX TESTS: Validation du prompt CVP spécialisé
    describe('CVP Narratives - Prompt Spécialisé', () => {
      const mockCVPData = {
        id: 'cvp-test',
        name: 'Test CVP Digital Transformation',
        description: 'CVP pour transformation digitale',
        data: {
          workingBackwards: {
            questions: [
              {
                question: 'Qui est le client cible ?',
                postIts: [
                  { content: 'Entreprises moyennes en transformation digitale' },
                  { content: 'DSI cherchant à moderniser leur infrastructure' }
                ]
              },
              {
                question: 'Quel est le problème principal ?',
                postIts: [
                  { content: 'Manque de visibilité sur les coûts cloud' },
                  { content: 'Difficultés de migration des applications legacy' }
                ]
              }
            ]
          }
        },
        packagedOffering: {
          name: 'Digital Transformation Accelerator',
          description: 'Offre complète de transformation digitale',
          targetMarket: 'Entreprises moyennes',
          valueProposition: 'Accélération de la transformation digitale avec AWS'
        },
        roadmap: {
          workstreams: [
            {
              id: 'ws1',
              name: 'Assessment & Planning',
              description: 'Évaluation et planification de la transformation',
              activities: [
                {
                  id: 'act1',
                  name: 'Cloud Readiness Assessment',
                  description: 'Évaluation de la maturité cloud',
                  startDate: '2024-01-01',
                  endDate: '2024-02-01'
                }
              ]
            }
          ],
          milestones: [
            {
              id: 'ms1',
              name: 'Go-Live Production',
              description: 'Mise en production des premières applications',
              targetDate: '2024-06-01',
              workstreamId: 'ws1'
            }
          ]
        }
      };

      beforeEach(() => {
        mockSourceDataService.getSourceData.mockResolvedValue(mockCVPData);
        mockValidationService.validateSourceData.mockResolvedValue({
          isValid: true,
          errorMessage: undefined
        });
      });

      it('should generate CVP narrative with specialized GTM prompt format', async () => {
        // Act
        const narrative = await service.generateNarrative('cvp', 'cvp-test', 'user-123');
        
        // Assert
        expect(narrative).toBeDefined();
        expect(narrative.cvpId).toBe('cvp-test');
        
        const promptUsed = mockBedrockService.generateText.mock.calls[0][0];
        expect(promptUsed).toContain('TACHE: Rediger un narrative CVP pour convaincre la direction partenaire');
        expect(promptUsed).toContain('Go-To-Market');
        expect(promptUsed).toContain('Direction entreprise partenaire d\'AWS + Leadership AWS');
        expect(promptUsed).toContain('Working Backwards Analysis → GTM Investment Decision');
        expect(promptUsed).toContain('investissement');
        expect(promptUsed).toContain('support AWS requis');
        expect(promptUsed).toContain('INTERDICTION ABSOLUE: Ne JAMAIS ecrire de titre ou en-tete dans le document');
        expect(promptUsed).toContain('Digital Transformation Accelerator');
        expect(promptUsed).not.toContain('business plan AWS Partnership');
        expect(promptUsed).not.toContain('Cloud Migration (maturite 3/5)');
      });

      it('should extract CVP Working Backwards data correctly', async () => {
        // Act
        await service.generateNarrative('cvp', 'cvp-test', 'user-123');
        
        // Assert
        const promptUsed = mockBedrockService.generateText.mock.calls[0][0];
        expect(promptUsed).toContain('ANALYSE WORKING BACKWARDS:');
        expect(promptUsed).toContain('Question 1: Qui est le client cible ?');
        expect(promptUsed).toContain('- Entreprises moyennes en transformation digitale');
        expect(promptUsed).toContain('- DSI cherchant à moderniser leur infrastructure');
        expect(promptUsed).toContain('Question 2: Quel est le problème principal ?');
        expect(promptUsed).toContain('- Manque de visibilité sur les coûts cloud');
        expect(promptUsed).toContain('- Difficultés de migration des applications legacy');
      });

      it('should include packaged offering data in CVP prompt', async () => {
        // Act
        await service.generateNarrative('cvp', 'cvp-test', 'user-123');
        
        // Assert
        const promptUsed = mockBedrockService.generateText.mock.calls[0][0];
        expect(promptUsed).toContain('OFFRE PACKAGEE ASSOCIEE:');
        expect(promptUsed).toContain('Nom: Digital Transformation Accelerator');
        expect(promptUsed).toContain('Description: Offre complète de transformation digitale');
        expect(promptUsed).toContain('Marche Cible: Entreprises moyennes');
        expect(promptUsed).toContain('Proposition de Valeur: Accélération de la transformation digitale avec AWS');
      });

      it('should include GTM execution plan in CVP prompt', async () => {
        // Act
        await service.generateNarrative('cvp', 'cvp-test', 'user-123');
        
        // Assert
        const promptUsed = mockBedrockService.generateText.mock.calls[0][0];
        expect(promptUsed).toContain('PLAN D\'EXECUTION GTM:');
        expect(promptUsed).toContain('Workstream: Assessment & Planning');
        expect(promptUsed).toContain('Objectif: Évaluation et planification de la transformation');
        expect(promptUsed).toContain('- Cloud Readiness Assessment (2024-01-01 - 2024-02-01)');
        expect(promptUsed).toContain('JALONS CRITIQUES GTM:');
        expect(promptUsed).toContain('- Go-Live Production (2024-06-01)');
        expect(promptUsed).toContain('Impact: Mise en production des premières applications');
      });
    });

    // ✅ TESTS DE NON-RÉGRESSION: Business Plan et Solution Matrix inchangés
    describe('Business Plan Narratives - Non-Regression Tests', () => {
      const mockBusinessPlanData = {
        id: 'bp-test',
        name: 'Test Business Plan',
        description: 'Test business plan description',
        data: { 
          title: 'Test BP', 
          date: '2024-01-01' 
        },
        roadmap: {
          workstreams: [],
          milestones: []
        }
      };

      beforeEach(() => {
        mockSourceDataService.getSourceData.mockResolvedValue(mockBusinessPlanData);
        mockValidationService.validateSourceData.mockResolvedValue({
          isValid: true,
          errorMessage: undefined
        });
      });

      it('should generate business plan narrative with existing prompt format (unchanged)', async () => {
        // Act
        const narrative = await service.generateNarrative('business-plan', 'bp-test', 'user-123');
        
        // Assert
        expect(narrative).toBeDefined();
        expect(narrative.businessPlanId).toBe('bp-test');
        
        const promptUsed = mockBedrockService.generateText.mock.calls[0][0];
        expect(promptUsed).toContain('TACHE: Rediger un business plan AWS Partnership');
        expect(promptUsed).toContain('Alliance Lead AWS');
        expect(promptUsed).toContain('Executifs partenaire + Leadership AWS');
        expect(promptUsed).toContain('Cloud Migration (maturite 3/5)');
        expect(promptUsed).toContain('Vision strategique du partenariat');
        expect(promptUsed).not.toContain('Go-To-Market');
        expect(promptUsed).not.toContain('convaincre la direction partenaire');
        expect(promptUsed).not.toContain('Working Backwards Analysis');
        expect(promptUsed).not.toContain('investissement');
      });
    });

    describe('Solution Matrix Narratives - Non-Regression Tests', () => {
      const mockMatrixData = {
        id: 'matrix-test',
        name: 'Test Solution Matrix',
        description: 'Test matrix description',
        data: {
          verticalHeaders: ['Secteur 1', 'Secteur 2'],
          horizontalHeaders: ['Service A', 'Service B'],
          cells: {
            '0-0': 'Contenu cellule importante',
            '0-1': 'Autre contenu pertinent'
          }
        },
        roadmap: {
          workstreams: [],
          milestones: []
        }
      };

      beforeEach(() => {
        mockSourceDataService.getSourceData.mockResolvedValue(mockMatrixData);
        mockValidationService.validateSourceData.mockResolvedValue({
          isValid: true,
          errorMessage: undefined
        });
      });

      it('should generate solution matrix narrative with existing prompt format (unchanged)', async () => {
        // Act
        const narrative = await service.generateNarrative('solution-matrix', 'matrix-test', 'user-123');
        
        // Assert
        expect(narrative).toBeDefined();
        expect(narrative.solutionMatrixId).toBe('matrix-test');
        
        const promptUsed = mockBedrockService.generateText.mock.calls[0][0];
        expect(promptUsed).toContain('TACHE: Rediger un business plan AWS Partnership');
        expect(promptUsed).toContain('Executifs partenaire + Leadership AWS');
        expect(promptUsed).toContain('Cloud Migration (maturite 3/5)');
        expect(promptUsed).toContain('Secteurs clients (defis business): Secteur 1, Secteur 2');
        expect(promptUsed).toContain('Gammes de services (solutions AWS): Service A, Service B');
        expect(promptUsed).not.toContain('Go-To-Market');
        expect(promptUsed).not.toContain('Working Backwards Analysis');
        expect(promptUsed).not.toContain('investissement');
      });
    });
  });
});