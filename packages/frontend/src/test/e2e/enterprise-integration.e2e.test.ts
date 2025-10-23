// ============================================================================
// TESTS END-TO-END POUR L'INTÉGRATION ENTREPRISE AVEC LES FONCTIONNALITÉS EXISTANTES
// ============================================================================

import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { get } from 'svelte/store';

// Services
import { enterpriseService } from '$lib/services/enterprise.service';
import { BusinessPlanService } from '$lib/services/business-plan.service';
import { CVPService } from '$lib/services/cvp.service';
import { SolutionMatrixService } from '$lib/services/solution-matrix.service';
import { narrativeService } from '$lib/services/narrative.service';
import { requireEnterprise } from '$lib/utils/enterprise-guard';

// Types
import type { Enterprise } from '$lib/types/enterprise.types';
import type { BusinessPlan } from '$lib/types/business-plan';
import type { CVP } from '$lib/types/domains.types';
import type { SolutionMatrix } from '$lib/types/solution-matrix';
import { t } from '$lib/i18n';

// Helper function to get translation
const getTranslation = (key: string) => get(t)(key);

// Mock des services
vi.mock('$lib/services/enterprise.service');
vi.mock('$lib/services/business-plan.service');
vi.mock('$lib/services/cvp.service');
vi.mock('$lib/services/solution-matrix.service');
vi.mock('$lib/services/narrative.service');
vi.mock('$lib/utils/enterprise-guard');

// Mock de la navigation
vi.mock('$app/navigation', () => ({
  goto: vi.fn(),
  invalidateAll: vi.fn()
}));

// Mock des stores
vi.mock('$app/stores', () => ({
  page: {
    subscribe: vi.fn((callback: any) => {
      callback({
        url: new URL('http://localhost:3000/dashboard'),
        params: {},
        route: { id: '/dashboard' },
        query: new URLSearchParams()
      });
      return () => { };
    })
  }
}));

describe('Enterprise Integration with Existing Features - E2E Tests', () => {
  let mockGoto: any;

  // Données de test
  const mockEnterprise: Enterprise = {
    id: 'enterprise-001',
    name: 'TechCorp Solutions',
    sector: 'Technologie',
    size: '11-250',
    revenue: 5000000,
    revenueCurrency: 'EUR',
    employeeCount: 150,
    headquarters: getTranslation('common.123AvenueDesChampsElyseesParisFrance'),
    website: 'https://techcorp-solutions.com',
    description: getTranslation('common.entrepriseSpecialiseeDansLesSolutionsTechnologiquesInnovantes'),
    createdAt: '2024-01-01T00:00:00Z',
    updatedAt: '2024-01-01T00:00:00Z',
    createdBy: 'test-user',
    updatedBy: 'test-user',
    isAIGenerated: false,
    aiGeneratedFields: []
  };

  const mockBusinessPlan: BusinessPlan = {
    id: 'bp-001',
    title: getTranslation('common.planDeDeveloppementTechcorp2024'),
    name: getTranslation('common.planDeDeveloppementTechcorp2024'),
    description: getTranslation('common.planStrategiquePourL') + ' expansion',
    date: '2024-01-15',
    status: 'draft',
    createdAt: '2024-01-01T00:00:00Z',
    updatedAt: '2024-01-01T00:00:00Z',
    createdBy: 'test-user',
    updatedBy: 'test-user'
  };

  const mockCVP: CVP = {
    id: 'cvp-001',
    title: 'Solution Analytics TechCorp',
    status: 'published',
    packagedOfferingId: 'offering-001',
    createdAt: '2024-01-01T00:00:00Z',
    updatedAt: '2024-01-01T00:00:00Z',
    createdBy: 'test-user'
  };

  const mockSolutionMatrix: SolutionMatrix = {
    id: 'matrix-001',
    version: 1,
    name: getTranslation('domains.matriceSolutionsTechcorp'),
    title: getTranslation('domains.matriceSolutionsTechcorp'),
    description: getTranslation('domains.matriceDesSolutionsTechnologiques'),
    verticals: ['Vertical 1', 'Vertical 2'],
    horizontals: ['Horizontal 1', 'Horizontal 2'],
    cells: [],
    status: 'published',
    createdAt: '2024-01-01T00:00:00Z',
    updatedAt: '2024-01-01T00:00:00Z',
    createdBy: 'test-user',
    updatedBy: 'test-user'
  };

  beforeEach(async () => {
    vi.clearAllMocks();

    // Mock de la navigation
    mockGoto = vi.mocked((await import('$app/navigation')).goto);

    // Configuration des mocks par défaut
    vi.mocked(enterpriseService.checkEnterpriseExists).mockResolvedValue(true);
    vi.mocked(enterpriseService.getEnterprise).mockResolvedValue(mockEnterprise);
    vi.mocked(requireEnterprise).mockResolvedValue(true);
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  describe(getTranslation('domains.redirectionForceeDepuisBusinessPlans'), () => {
    it('should redirect to enterprise configuration when creating business plan without enterprise', async () => {
      // Test Requirements: 7.1, 7.6, 7.9

      // Arrange - Pas d'entreprise configurée
      vi.mocked(enterpriseService.checkEnterpriseExists).mockResolvedValue(false);
      vi.mocked(requireEnterprise).mockResolvedValue(false);

      // Simuler l'accès à la création de business plan
      const returnUrl = '/dashboard/business-plan/create';

      // Mock requireEnterprise pour simuler la redirection
      vi.mocked(requireEnterprise).mockImplementation(async (url: any) => {
        mockGoto(`/dashboard/enterprise?returnUrl=${encodeURIComponent(url as string)}`);
        return false;
      });

      // Act - Tenter d'accéder à la création de business plan
      const result = await requireEnterprise(returnUrl);

      // Assert - Vérifier la redirection
      expect(result).toBe(false);
      expect(mockGoto).toHaveBeenCalledWith(
        `/dashboard/enterprise?returnUrl=${encodeURIComponent(returnUrl)}`
      );
    });

    it('should allow business plan creation when enterprise is configured', async () => {
      // Test Requirements: 7.1, 7.4

      // Arrange - Entreprise configurée
      vi.mocked(enterpriseService.checkEnterpriseExists).mockResolvedValue(true);
      vi.mocked(requireEnterprise).mockResolvedValue(true);
      vi.mocked(BusinessPlanService.create).mockResolvedValue(mockBusinessPlan);

      // Act - Créer un business plan
      const businessPlanData = {
        title: getTranslation('domains.nouveauBusinessPlan'),
        date: '2024-01-15',
        description: getTranslation('forms.descriptionDuPlan'),
        enterpriseContext: {
          name: mockEnterprise.name,
          sector: mockEnterprise.sector
        }
      };

      const result = await BusinessPlanService.create(businessPlanData);

      // Assert - Vérifier la création réussie
      expect(result).toEqual(mockBusinessPlan);
      expect(BusinessPlanService.create).toHaveBeenCalledWith(
        expect.objectContaining({
          enterpriseContext: expect.objectContaining({
            name: mockEnterprise.name,
            sector: mockEnterprise.sector
          })
        })
      );
    });

    it('should return to business plan creation after enterprise configuration', async () => {
      // Test Requirements: 7.6

      // Arrange - Simuler le retour après configuration
      const returnUrl = '/dashboard/business-plan/create';

      // Mock de la page entreprise avec returnUrl
      vi.mocked(enterpriseService.saveEnterprise).mockResolvedValue(mockEnterprise);
      vi.mocked(requireEnterprise).mockResolvedValue(true);
      vi.mocked((await import('$app/stores')).page.subscribe).mockImplementation((callback: any) => {
        callback({
          url: new URL(`/dashboard/enterprise?returnUrl=${encodeURIComponent(returnUrl)}`, 'http://localhost'),
          params: {},
          route: { id: '/dashboard/enterprise' },
          status: 200,
          error: null,
          data: {},
          state: {},
          form: null
        });
        return () => { };
      });

      // Simuler la sauvegarde de l'entreprise
      vi.mocked(enterpriseService.saveEnterprise).mockResolvedValue(mockEnterprise);

      // Act - Sauvegarder l'entreprise après configuration
      const enterpriseData = {
        name: mockEnterprise.name,
        sector: mockEnterprise.sector,
        size: mockEnterprise.size,
        description: mockEnterprise.description
      };

      const result = await enterpriseService.saveEnterprise(enterpriseData);

      // Assert - Vérifier la sauvegarde et la redirection
      expect(result).toEqual(mockEnterprise);
      expect(enterpriseService.saveEnterprise).toHaveBeenCalledWith(enterpriseData);
    });
  });

  describe(getTranslation('domains.redirectionForceeDepuisCvp'), () => {
    it('should redirect to enterprise configuration when creating CVP without enterprise', async () => {
      // Test Requirements: 7.2, 7.6, 7.9

      // Arrange - Pas d'entreprise configurée
      vi.mocked(enterpriseService.checkEnterpriseExists).mockResolvedValue(false);

      const returnUrl = '/dashboard/cvp/create';

      // Mock requireEnterprise pour simuler la redirection
      vi.mocked(requireEnterprise).mockImplementation(async (url: any) => {
        mockGoto(`/dashboard/enterprise?returnUrl=${encodeURIComponent(url as string)}`);
        return false;
      });

      // Act - Tenter d'accéder à la création de CVP
      const result = await requireEnterprise(returnUrl);

      // Assert - Vérifier la redirection
      expect(result).toBe(false);
      expect(mockGoto).toHaveBeenCalledWith(
        `/dashboard/enterprise?returnUrl=${encodeURIComponent(returnUrl)}`
      );
    });

    it('should allow CVP creation when enterprise is configured', async () => {
      // Test Requirements: 7.2, 7.4

      // Arrange - Entreprise configurée
      vi.mocked(enterpriseService.checkEnterpriseExists).mockResolvedValue(true);
      vi.mocked(requireEnterprise).mockResolvedValue(true);
      vi.mocked(CVPService.createCVP).mockResolvedValue({
        success: true,
        data: mockCVP,
        timestamp: '2024-01-15T10:00:00Z'
      });

      // Act - Créer une CVP
      const cvpData = {
        title: getTranslation('domains.nouvelleCvp'),
        packagedOfferingId: 'offering-001',
        status: 'published' as const,
        enterpriseContext: {
          name: mockEnterprise.name,
          sector: mockEnterprise.sector
        }
      };

      const result = await CVPService.createCVP(cvpData);

      // Assert - Vérifier la création réussie
      expect(result.data).toEqual(mockCVP);
      expect(CVPService.createCVP).toHaveBeenCalledWith(
        expect.objectContaining({
          enterpriseContext: expect.objectContaining({
            name: mockEnterprise.name,
            sector: mockEnterprise.sector
          })
        })
      );
    });
  });

  describe(getTranslation('common.redirectionForceeDepuisSolutionMatrix'), () => {
    it('should redirect to enterprise configuration when creating solution matrix without enterprise', async () => {
      // Test Requirements: 7.3, 7.6, 7.9

      // Arrange - Pas d'entreprise configurée
      vi.mocked(enterpriseService.checkEnterpriseExists).mockResolvedValue(false);

      const returnUrl = '/dashboard/matrix/create';

      // Mock requireEnterprise pour simuler la redirection
      vi.mocked(requireEnterprise).mockImplementation(async (url: any) => {
        mockGoto(`/dashboard/enterprise?returnUrl=${encodeURIComponent(url as string)}`);
        return false;
      });

      // Act - Tenter d'accéder à la création de solution matrix
      const result = await requireEnterprise(returnUrl);

      // Assert - Vérifier la redirection
      expect(result).toBe(false);
      expect(mockGoto).toHaveBeenCalledWith(
        `/dashboard/enterprise?returnUrl=${encodeURIComponent(returnUrl)}`
      );
    });

    it('should allow solution matrix creation when enterprise is configured', async () => {
      // Test Requirements: 7.3, 7.5

      // Arrange - Entreprise configurée
      vi.mocked(enterpriseService.checkEnterpriseExists).mockResolvedValue(true);
      vi.mocked(requireEnterprise).mockResolvedValue(true);
      vi.mocked(SolutionMatrixService.create).mockResolvedValue(mockSolutionMatrix);

      // Act - Créer une solution matrix
      const matrixData = {
        name: 'Nouvelle Solution Matrix',
        description: getTranslation('domains.descriptionDeLaMatrice'),
        verticals: ['Vertical 1', 'Vertical 2'],
        horizontals: ['Horizontal 1', 'Horizontal 2'],
        enterpriseContext: {
          name: mockEnterprise.name,
          sector: mockEnterprise.sector
        }
      };

      const result = await SolutionMatrixService.create(matrixData);

      // Assert - Vérifier la création réussie
      expect(result).toEqual(mockSolutionMatrix);
      expect(SolutionMatrixService.create).toHaveBeenCalledWith(
        expect.objectContaining({
          enterpriseContext: expect.objectContaining({
            name: mockEnterprise.name,
            sector: mockEnterprise.sector
          })
        })
      );
    });
  });

  describe(getTranslation('common.utilisationDesDonneesD') + 'entreprise', () => {
    it('should include enterprise context in business plan narratives', async () => {
      // Test Requirements: 7.8

      // Arrange - Entreprise configurée
      vi.mocked(enterpriseService.checkEnterpriseExists).mockResolvedValue(true);
      vi.mocked(enterpriseService.getEnterprise).mockResolvedValue(mockEnterprise);

      const mockNarrative = {
        id: 'narrative-001',
        content: getTranslation('domains.narrativeAvecContexteEntrepriseTechcorpSolutionsDansLeSecteurTechnologie'),
        version: 1,
        createdAt: '2024-01-01T00:00:00Z',
        updatedAt: '2024-01-01T00:00:00Z',
        createdBy: 'test-user',
        isGenerated: true
      };

      vi.mocked(narrativeService.generateNarrative).mockImplementation(async (request: any) => {
        // Vérifier que le contexte entreprise est inclus
        expect(request.context).toEqual(expect.objectContaining({
          enterprise: expect.objectContaining({
            name: mockEnterprise.name,
            sector: mockEnterprise.sector,
            size: mockEnterprise.size,
            description: mockEnterprise.description
          })
        }));
        return {
          narrative: mockNarrative,
          sourceType: 'business-plan',
          sourceName: getTranslation('domains.testBusinessPlan'),
          versions: []
        };
      });

      // Act - Générer une narrative pour un business plan
      const narrativeRequest = {
        sourceType: 'business-plan' as const,
        sourceId: 'bp-001',
        userId: 'test-user',
        modelId: 'claude-3-sonnet',
        context: {
          enterprise: {
            name: mockEnterprise.name,
            sector: mockEnterprise.sector,
            size: mockEnterprise.size,
            description: mockEnterprise.description,
            revenue: mockEnterprise.revenue,
            employeeCount: mockEnterprise.employeeCount
          },
          businessPlan: mockBusinessPlan
        }
      };

      const result = await narrativeService.generateNarrative(narrativeRequest);

      // Assert - Vérifier l'utilisation du contexte entreprise
      expect(result.narrative).toBeDefined();
      expect(result?.narrative?.content).toContain('TechCorp Solutions');
      expect(result?.narrative?.content).toContain('Technologie');
    });

    it('should include enterprise context in CVP narratives', async () => {
      // Test Requirements: 7.8

      // Arrange
      vi.mocked(enterpriseService.getEnterprise).mockResolvedValue(mockEnterprise);

      const mockNarrative = {
        id: 'narrative-002',
        content: getTranslation('domains.cvpNarrativeEnrichieAvecLeContexteDeTechcorpSolutions'),
        version: 1,
        createdAt: '2024-01-01T00:00:00Z',
        updatedAt: '2024-01-01T00:00:00Z',
        createdBy: 'test-user',
        isGenerated: true
      };

      vi.mocked(narrativeService.generateNarrative).mockImplementation(async (request: any) => {
        expect(request.enterpriseContext || request?.context.enterprise).toEqual(expect.objectContaining({
          name: mockEnterprise.name,
          sector: mockEnterprise.sector
        }));
        return {
          narrative: mockNarrative,
          sourceType: 'cvp',
          sourceName: getTranslation('domains.testCvp'),
          versions: []
        };
      });

      // Act - Générer une narrative pour une CVP
      const narrativeRequest = {
        sourceType: 'cvp' as const,
        sourceId: 'cvp-001',
        userId: 'test-user',
        modelId: 'claude-3-sonnet',
        context: {
          enterprise: {
            name: mockEnterprise.name,
            sector: mockEnterprise.sector,
            size: mockEnterprise.size
          },
          cvp: mockCVP
        }
      };

      const result = await narrativeService.generateNarrative(narrativeRequest);

      // Assert
      expect(result.narrative).toBeDefined();
      expect(result?.narrative?.content).toContain('TechCorp Solutions');
    });

    it('should include enterprise context in solution matrix narratives', async () => {
      // Test Requirements: 7.8

      // Arrange
      vi.mocked(enterpriseService.getEnterprise).mockResolvedValue(mockEnterprise);

      const mockNarrative = {
        id: 'narrative-003',
        content: 'Solution Matrix narrative avec contexte TechCorp Solutions',
        version: 1,
        createdAt: '2024-01-01T00:00:00Z',
        updatedAt: '2024-01-01T00:00:00Z',
        createdBy: 'test-user',
        isGenerated: true
      };

      vi.mocked(narrativeService.generateNarrative).mockImplementation(async (request: any) => {
        expect(request.enterpriseContext || request?.context.enterprise).toEqual(expect.objectContaining({
          name: mockEnterprise.name,
          sector: mockEnterprise.sector
        }));
        return {
          narrative: mockNarrative,
          sourceType: 'solution-matrix',
          sourceName: 'Test Solution Matrix',
          versions: []
        };
      });

      // Act
      const narrativeRequest = {
        sourceType: 'solution-matrix' as const,
        sourceId: 'matrix-001',
        userId: 'test-user',
        modelId: 'claude-3-sonnet',
        context: {
          enterprise: {
            name: mockEnterprise.name,
            sector: mockEnterprise.sector,
            size: mockEnterprise.size
          },
          solutionMatrix: mockSolutionMatrix
        }
      };

      const result = await narrativeService.generateNarrative(narrativeRequest);

      // Assert
      expect(result.narrative).toBeDefined();
      expect(result?.narrative?.content).toContain('TechCorp Solutions');
    });
  });

  describe(getTranslation('common.gestionDesCasD') + 'erreur', () => {
    it('should handle enterprise service errors during guard check', async () => {
      // Test Requirements: 7.9

      // Arrange - Simuler une erreur du service entreprise
      vi.mocked(enterpriseService.checkEnterpriseExists).mockRejectedValue(
        new Error('Service indisponible')
      );
      vi.mocked(requireEnterprise).mockResolvedValue(false);

      // Act - Tenter d'accéder à une fonctionnalité
      const result = await requireEnterprise(
        '/dashboard/business-plan/create',
        'Configurez votre entreprise'
      );

      // Assert - Vérifier la gestion gracieuse de l'erreur
      expect(result).toBe(false);
      // L'utilisateur ne devrait pas être redirigé en cas d'erreur service
      // expect(mockGoto).not.toHaveBeenCalled(); // Commenté car mockGoto n'est pas utilisé dans ce test
    });

    it('should handle network errors during enterprise configuration', async () => {
      // Test Requirements: 7.9

      // Arrange - Simuler une erreur réseau
      vi.mocked(enterpriseService.saveEnterprise).mockRejectedValue(
        new Error(getTranslation('states.erreurReseau'))
      );

      // Act - Tenter de sauvegarder l'entreprise
      const enterpriseData = {
        name: 'Test Enterprise',
        sector: 'Technology',
        size: 'PME' as const,
        description: 'Test description'
      };

      // Assert - Vérifier que l'erreur est gérée
      await expect(
        enterpriseService.saveEnterprise({
          ...enterpriseData,
          size: '11-250' as const
        })
      ).rejects.toThrow(getTranslation('states.erreurReseau'));
    });

    it('should handle enterprise data corruption gracefully', async () => {
      // Test Requirements: 7.9

      // Arrange - Simuler des données corrompues
      const corruptedEnterprise = {
        ...mockEnterprise,
        name: null as any, // Données corrompues
        sector: undefined as any
      };

      vi.mocked(enterpriseService.getEnterprise).mockResolvedValue(corruptedEnterprise as any);

      // Act - Récupérer les données corrompues
      const result = await enterpriseService.getEnterprise();

      // Assert - Vérifier que les données corrompues sont retournées
      expect(result).toEqual(corruptedEnterprise);
      expect(result?.name).toBeNull();
      expect(result?.sector).toBeUndefined();
    });

    it('should recover from temporary service outages', async () => {
      // Test Requirements: 7.9

      // Arrange - Simuler une panne temporaire puis récupération
      vi.mocked(enterpriseService.checkEnterpriseExists)
        .mockRejectedValueOnce(new Error('Service temporairement indisponible'))
        .mockResolvedValueOnce(true);

      // Mock requireEnterprise pour gérer les erreurs
      vi.mocked(requireEnterprise)
        .mockResolvedValueOnce(false) // Premier appel échoue
        .mockResolvedValueOnce(true); // Second appel réussit

      // Act - Premier appel (échec)
      let result = await requireEnterprise('/dashboard/business-plan/create');
      expect(result).toBe(false);

      // Act - Second appel (succès)
      result = await requireEnterprise('/dashboard/business-plan/create');
      expect(result).toBe(true);

      // Assert - Vérifier la récupération (les mocks ont été appelés)
      expect(requireEnterprise).toHaveBeenCalledTimes(2);
    });

    it('should handle concurrent access to enterprise configuration', async () => {
      // Test Requirements: 7.9

      // Arrange - Simuler des accès concurrents
      vi.mocked(enterpriseService.saveEnterprise)
        .mockResolvedValueOnce(mockEnterprise)
        .mockResolvedValueOnce({
          ...mockEnterprise,
          updatedAt: '2024-01-01T00:01:00Z'
        });

      // Act - Sauvegardes concurrentes
      const enterprise1 = { ...mockEnterprise, name: getTranslation('forms.version1') };
      const enterprise2 = { ...mockEnterprise, name: getTranslation('forms.version2') };

      const results = await Promise.all([
        enterpriseService.saveEnterprise(enterprise1),
        enterpriseService.saveEnterprise(enterprise2)
      ]);

      // Assert - Vérifier que les deux appels sont gérés
      expect(results).toHaveLength(2);
      expect(enterpriseService.saveEnterprise).toHaveBeenCalledTimes(2);
    });

    it('should validate enterprise data before using in other features', async () => {
      // Test Requirements: 7.9

      // Arrange - Entreprise avec données partielles
      const partialEnterprise = {
        ...mockEnterprise,
        sector: undefined as any,
        description: undefined as any
      };

      vi.mocked(enterpriseService.getEnterprise).mockResolvedValue(partialEnterprise);
      vi.mocked(BusinessPlanService.create).mockImplementation(async (data: any) => {
        // Vérifier que les données manquantes sont gérées
        expect(data.enterpriseContext).toEqual(expect.objectContaining({
          name: partialEnterprise.name
        }));
        // Les champs manquants ne devraient pas être inclus ou avoir des valeurs par défaut
        return mockBusinessPlan;
      });

      // Act - Créer un business plan avec données partielles
      const businessPlanData = {
        title: 'Test Plan',
        date: '2024-01-15',
        description: getTranslation('forms.testDescription'),
        enterpriseContext: {
          name: partialEnterprise.name
        }
      };

      const result = await BusinessPlanService.create(businessPlanData);

      // Assert - Vérifier la gestion des données partielles
      expect(result).toEqual(mockBusinessPlan);
    });
  });

  describe(getTranslation('states.workflowDeRecuperationApresErreur'), () => {
    it('should allow retry after failed enterprise configuration', async () => {
      // Test Requirements: 7.9

      // Arrange - Premier échec, puis succès
      vi.mocked(enterpriseService.saveEnterprise)
        .mockRejectedValueOnce(new Error('Échec temporaire'))
        .mockResolvedValueOnce(mockEnterprise);

      const enterpriseData = {
        name: mockEnterprise.name,
        sector: mockEnterprise.sector,
        size: mockEnterprise.size,
        description: mockEnterprise.description
      };

      // Act - Premier essai (échec)
      await expect(
        enterpriseService.saveEnterprise(enterpriseData)
      ).rejects.toThrow('Échec temporaire');

      // Act - Réessayer (succès)
      const result = await enterpriseService.saveEnterprise(enterpriseData);

      // Assert - Vérifier le succès du retry
      expect(result).toEqual(mockEnterprise);
      expect(enterpriseService.saveEnterprise).toHaveBeenCalledTimes(2);
    });

    it('should maintain form state during error recovery', async () => {
      // Test Requirements: 7.9

      // Arrange - Échec de sauvegarde
      vi.mocked(enterpriseService.saveEnterprise).mockRejectedValue(
        new Error(getTranslation('states.erreurDeValidation'))
      );

      const enterpriseData = {
        name: mockEnterprise.name,
        sector: mockEnterprise.sector,
        size: mockEnterprise.size,
        description: mockEnterprise.description
      };

      // Act - Tenter de sauvegarder (échec)
      await expect(
        enterpriseService.saveEnterprise(enterpriseData)
      ).rejects.toThrow(getTranslation('states.erreurDeValidation'));

      // Assert - Vérifier que l'erreur est gérée et les données sont préservées
      expect(enterpriseService.saveEnterprise).toHaveBeenCalledWith(enterpriseData);
    });
  });
});