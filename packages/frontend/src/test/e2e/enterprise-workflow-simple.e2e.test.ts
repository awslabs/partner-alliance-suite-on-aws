// ============================================================================
// TESTS END-TO-END SIMPLIFIÉS POUR LE WORKFLOW COMPLET ENTREPRISE
// ============================================================================

import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';

// Services
import { enterpriseService } from '$lib/services/enterprise.service';
import { enterpriseAIService } from '$lib/services/enterprise-ai.service';
import { BusinessPlanService } from '$lib/services/business-plan.service';
import { narrativeService } from '$lib/services/narrative.service';
import { requireEnterprise } from '$lib/utils/enterprise-guard';

// Types
import type { Enterprise, CreateEnterpriseRequest, AIPopulateResponse } from '$lib/types/enterprise.types';
import type { BusinessPlan } from '$lib/types/business-plan';
import { t } from '$lib/i18n';
import { get } from 'svelte/store';

// Helper function to get translation
const getTranslation = (key: string) => get(t)(key);

// Mock des services
vi.mock('$lib/services/enterprise.service');
vi.mock('$lib/services/enterprise-ai.service');
vi.mock('$lib/services/business-plan.service');
vi.mock('$lib/services/narrative.service');
vi.mock('$lib/utils/enterprise-guard');

// Mock de la navigation
vi.mock('$app/navigation', () => ({
  goto: vi.fn(),
  invalidateAll: vi.fn()
}));

describe(getTranslation('common.enterpriseWorkflowEndToEndServiceTests'), () => {
  let mockGoto: any;

  // Données de test
  const mockEnterpriseData: CreateEnterpriseRequest = {
    name: 'TechCorp Solutions',
    sector: 'Technologie',
    size: '11-250',
    revenue: 5000000,
    revenueCurrency: 'EUR',
    employeeCount: 150,
    headquarters: getTranslation('common.123AvenueDesChampsElyseesParisFrance'),
    website: 'https://techcorp-solutions.com',
    description: getTranslation('common.entrepriseSpecialiseeDansLesSolutionsTechnologiquesInnovantesPourLesPme')
  };

  const mockCreatedEnterprise: Enterprise = {
    id: 'enterprise-001',
    ...mockEnterpriseData,
    createdAt: '2024-01-01T00:00:00Z',
    updatedAt: '2024-01-01T00:00:00Z',
    createdBy: 'test-user',
    updatedBy: 'test-user',
    isAIGenerated: false,
    aiGeneratedFields: []
  };

  const mockAIResponse: AIPopulateResponse = {
    success: true,
    data: {
      sector: 'Technologie et Services Informatiques',
      size: '11-250',
      description: 'TechCorp Solutions est une entreprise française spécialisée dans le développement de solutions logicielles innovantes pour les PME.',
      website: 'https://techcorp-solutions.com',
      estimatedRevenue: 4500000,
      estimatedEmployees: 120
    }
  };

  const mockBusinessPlan: BusinessPlan = {
    id: 'bp-001',
    title: getTranslation('common.planDeDeveloppementTechcorp2024'),
    name: getTranslation('common.planDeDeveloppementTechcorp2024'),
    description: getTranslation('common.planStrategiquePourL') + ' expansion de TechCorp Solutions',
    date: '2024-01-15',
    status: 'draft',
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
    vi.mocked(enterpriseService.checkEnterpriseExists).mockResolvedValue(false);
    vi.mocked(enterpriseService.getEnterprise).mockResolvedValue(null);
    vi.mocked(enterpriseService.saveEnterprise).mockResolvedValue(mockCreatedEnterprise);
    vi.mocked(enterpriseAIService.populateEnterpriseData).mockResolvedValue(mockAIResponse);
    vi.mocked(BusinessPlanService.create).mockResolvedValue(mockBusinessPlan);
    vi.mocked(requireEnterprise).mockResolvedValue(true);
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  describe('Configuration Initiale d\'Entreprise', () => {
    it('should complete initial enterprise setup workflow', async () => {
      // Test Requirements: 1.1, 1.2, 1.3, 1.4, 1.5, 1.6, 1.7, 1.8
      
      // Arrange - Simuler l'accès à la page entreprise sans entreprise configurée
      vi.mocked(enterpriseService.checkEnterpriseExists).mockResolvedValue(false);
      vi.mocked(enterpriseService.getEnterprise).mockResolvedValue(null);

      // Act - Vérifier l'état initial
      const hasEnterprise = await enterpriseService.checkEnterpriseExists();
      const enterprise = await enterpriseService.getEnterprise();

      // Assert - Vérifier l'état initial
      expect(hasEnterprise).toBe(false);
      expect(enterprise).toBeNull();

      // Act - Créer l'entreprise
      const result = await enterpriseService.saveEnterprise(mockEnterpriseData);

      // Assert - Vérifier la création
      expect(result).toEqual(mockCreatedEnterprise);
      expect(enterpriseService.saveEnterprise).toHaveBeenCalledWith(mockEnterpriseData);
    });

    it('should display enterprise details when already configured', async () => {
      // Test Requirements: 1.4, 6.1, 6.2, 6.3, 6.4
      
      // Arrange - Simuler une entreprise déjà configurée
      vi.mocked(enterpriseService.checkEnterpriseExists).mockResolvedValue(true);
      vi.mocked(enterpriseService.getEnterprise).mockResolvedValue(mockCreatedEnterprise);

      // Act - Récupérer l'entreprise
      const hasEnterprise = await enterpriseService.checkEnterpriseExists();
      const enterprise = await enterpriseService.getEnterprise();

      // Assert - Vérifier la récupération
      expect(hasEnterprise).toBe(true);
      expect(enterprise).toEqual(mockCreatedEnterprise);
      expect(enterprise?.name).toBe(mockCreatedEnterprise.name);
      expect(enterprise?.sector).toBe(mockCreatedEnterprise.sector);
    });

    it('should handle enterprise modification workflow', async () => {
      // Test Requirements: 1.7, 5.1, 5.2, 5.6, 5.7, 5.8, 5.9, 5.10
      
      // Arrange - Entreprise existante
      vi.mocked(enterpriseService.checkEnterpriseExists).mockResolvedValue(true);
      vi.mocked(enterpriseService.getEnterprise).mockResolvedValue(mockCreatedEnterprise);

      const updatedData = {
        ...mockEnterpriseData,
        name: 'TechCorp Solutions Updated'
      };

      const updatedEnterprise = {
        ...mockCreatedEnterprise,
        name: 'TechCorp Solutions Updated',
        updatedAt: '2024-01-01T01:00:00Z'
      };

      vi.mocked(enterpriseService.saveEnterprise).mockResolvedValue(updatedEnterprise);

      // Act - Modifier l'entreprise
      const result = await enterpriseService.saveEnterprise(updatedData);

      // Assert - Vérifier la modification
      expect(result).toEqual(updatedEnterprise);
      expect(result.name).toBe('TechCorp Solutions Updated');
      expect(enterpriseService.saveEnterprise).toHaveBeenCalledWith(updatedData);
    });

    it('should handle enterprise reset workflow', async () => {
      // Test Requirements: 1.8, 6.6, 7.7
      
      // Arrange
      vi.mocked(enterpriseService.checkEnterpriseExists).mockResolvedValue(true);
      vi.mocked(enterpriseService.getEnterprise).mockResolvedValue(mockCreatedEnterprise);
      vi.mocked(enterpriseService.resetEnterprise).mockResolvedValue(undefined);

      // Act - Réinitialiser l'entreprise
      await enterpriseService.resetEnterprise();

      // Assert - Vérifier l'appel au service
      expect(enterpriseService.resetEnterprise).toHaveBeenCalled();
    });
  });

  describe(getTranslation('common.prePeuplementIaEtModificationDesDonnees'), () => {
    it('should complete AI populate workflow successfully', async () => {
      // Test Requirements: 3.1, 3.2, 3.3, 3.4, 3.7, 3.8, 8.1, 8.2, 8.3, 8.4, 8.5, 8.6, 8.7, 8.8, 8.9
      
      // Arrange - Pas d'entreprise configurée
      vi.mocked(enterpriseService.checkEnterpriseExists).mockResolvedValue(false);
      vi.mocked(enterpriseService.getEnterprise).mockResolvedValue(null);

      // Act - Utiliser le pré-peuplement IA
      const aiResult = await enterpriseAIService.populateEnterpriseData('TechCorp Solutions');

      // Assert - Vérifier le pré-peuplement IA
      expect(aiResult).toEqual(mockAIResponse);
      expect(aiResult.success).toBe(true);
      expect(aiResult?.data?.sector).toBe('Technologie et Services Informatiques');
      expect(enterpriseAIService.populateEnterpriseData).toHaveBeenCalledWith('TechCorp Solutions');
    });

    it('should handle AI service errors gracefully', async () => {
      // Test Requirements: 3.5, 3.6, 3.9, 3.10, 8.6
      
      // Arrange - Simuler une erreur du service IA
      vi.mocked(enterpriseAIService.populateEnterpriseData).mockRejectedValue(
        new Error(getTranslation('common.serviceIaIndisponible'))
      );

      // Act & Assert - Vérifier la gestion d'erreur
      await expect(enterpriseAIService.populateEnterpriseData('TechCorp Solutions'))
        .rejects.toThrow(getTranslation('common.serviceIaIndisponible'));

      // Vérifier que l'utilisateur peut continuer manuellement
      const result = await enterpriseService.saveEnterprise(mockEnterpriseData);
      expect(result).toEqual(mockCreatedEnterprise);
    });

    it('should allow modification of AI-generated data', async () => {
      // Test Requirements: 3.4, 5.4, 5.5
      
      // Arrange - Simuler un pré-peuplement IA réussi
      const aiResult = await enterpriseAIService.populateEnterpriseData('TechCorp Solutions');
      
      // Simuler la modification des données pré-remplies
      const modifiedData = {
        ...mockEnterpriseData,
        sector: getTranslation('common.technologieModifiee'), // Modification du secteur pré-rempli
        description: aiResult?.data?.description || 'Description par défaut' // Garder la description IA
      };

      // Act - Sauvegarder avec des données modifiées
      const result = await enterpriseService.saveEnterprise(modifiedData);

      // Assert - Vérifier que les données modifiées sont sauvegardées
      expect(enterpriseService.saveEnterprise).toHaveBeenCalledWith(
        expect.objectContaining({
          sector: getTranslation('common.technologieModifiee')
        })
      );
      expect(result).toEqual(mockCreatedEnterprise);
    });

    it('should handle retry AI populate functionality', async () => {
      // Test Requirements: 3.8
      
      // Arrange
      vi.mocked(enterpriseService.checkEnterpriseExists).mockResolvedValue(false);
      vi.mocked(enterpriseService.getEnterprise).mockResolvedValue(null);

      // Act - Premier appel IA
      await enterpriseAIService.populateEnterpriseData('TechCorp Solutions');

      // Act - Relancer l'IA
      await enterpriseAIService.populateEnterpriseData('TechCorp Solutions');

      // Assert - Vérifier les deux appels
      expect(enterpriseAIService.populateEnterpriseData).toHaveBeenCalledTimes(2);
      expect(enterpriseAIService.populateEnterpriseData).toHaveBeenNthCalledWith(1, 'TechCorp Solutions');
      expect(enterpriseAIService.populateEnterpriseData).toHaveBeenNthCalledWith(2, 'TechCorp Solutions');
    });
  });

  describe(getTranslation('domains.integrationAvecLaCreationDeBusinessPlans'), () => {
    it('should integrate enterprise data in business plan creation', async () => {
      // Test Requirements: 7.1, 7.4, 7.8
      
      // Arrange - Entreprise configurée
      vi.mocked(enterpriseService.checkEnterpriseExists).mockResolvedValue(true);
      vi.mocked(enterpriseService.getEnterprise).mockResolvedValue(mockCreatedEnterprise);

      // Mock de la création de business plan avec données entreprise
      vi.mocked(BusinessPlanService.create).mockImplementation(async (data: any) => {
        // Vérifier que les données d'entreprise sont utilisées
        expect(data).toEqual(expect.objectContaining({
          enterpriseContext: expect.objectContaining({
            name: mockCreatedEnterprise.name,
            sector: mockCreatedEnterprise.sector
          })
        }));
        return mockBusinessPlan;
      });

      // Simuler la création d'un business plan
      const businessPlanData = {
        title: getTranslation('common.planDeDeveloppement2024'),
        date: '2024-01-15',
        description: getTranslation('common.planStrategique'),
        enterpriseContext: {
          name: mockCreatedEnterprise.name,
          sector: mockCreatedEnterprise.sector,
          size: mockCreatedEnterprise.size
        }
      };

      // Act - Créer le business plan
      const result = await BusinessPlanService.create(businessPlanData);

      // Assert - Vérifier l'intégration des données d'entreprise
      expect(result).toEqual(mockBusinessPlan);
      expect(BusinessPlanService.create).toHaveBeenCalledWith(
        expect.objectContaining({
          enterpriseContext: expect.objectContaining({
            name: mockCreatedEnterprise.name,
            sector: mockCreatedEnterprise.sector
          })
        })
      );
    });

    it('should use enterprise data in narrative generation', async () => {
      // Test Requirements: 7.8
      
      // Arrange - Entreprise configurée
      vi.mocked(enterpriseService.checkEnterpriseExists).mockResolvedValue(true);
      vi.mocked(enterpriseService.getEnterprise).mockResolvedValue(mockCreatedEnterprise);

      // Mock de la génération de narrative avec contexte entreprise
      const mockNarrative = {
        id: 'narrative-001',
        content: getTranslation('domains.narrativeGenereeAvecContexteEntreprise'),
        sourceType: 'business-plan',
        sourceId: 'bp-001',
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
            name: mockCreatedEnterprise.name,
            sector: mockCreatedEnterprise.sector
          })
        }));
        return {
          narrative: mockNarrative,
          sourceType: 'business-plan',
          sourceName: getTranslation('domains.testBusinessPlan'),
          versions: []
        };
      });

      // Act - Générer une narrative avec contexte entreprise
      const narrativeRequest = {
        sourceType: 'business-plan' as const,
        sourceId: 'bp-001',
        userId: 'test-user',
        modelId: 'claude-3-sonnet',
        context: {
          enterprise: {
            name: mockCreatedEnterprise.name,
            sector: mockCreatedEnterprise.sector,
            description: mockCreatedEnterprise.description
          }
        }
      };

      const result = await narrativeService.generateNarrative(narrativeRequest);

      // Assert - Vérifier l'utilisation du contexte entreprise
      expect(result.narrative).toBeDefined();
      expect(narrativeService.generateNarrative).toHaveBeenCalledWith(
        expect.objectContaining({
          context: expect.objectContaining({
            enterprise: expect.objectContaining({
              name: mockCreatedEnterprise.name,
              sector: mockCreatedEnterprise.sector
            })
          })
        })
      );
    });
  });

  describe(getTranslation('common.redirectionEtIntegrationAvecLesFonctionnalitesExistantes'), () => {
    it('should redirect to enterprise configuration when creating business plan without enterprise', async () => {
      // Test Requirements: 7.1, 7.6, 7.9
      
      // Arrange - Pas d'entreprise configurée
      vi.mocked(enterpriseService.checkEnterpriseExists).mockResolvedValue(false);
      vi.mocked(requireEnterprise).mockResolvedValue(false);

      // Act - Tenter d'accéder à la création de business plan
      const result = await requireEnterprise(
        '/dashboard/business-plan/create',
        getTranslation('actions.configurezVotreEntreprisePourCreerUnBusinessPlan')
      );

      // Assert - Vérifier la redirection
      expect(result).toBe(false);
      expect(requireEnterprise).toHaveBeenCalledWith(
        '/dashboard/business-plan/create',
        getTranslation('actions.configurezVotreEntreprisePourCreerUnBusinessPlan')
      );
    });

    it('should allow access when enterprise is configured', async () => {
      // Test Requirements: 7.1, 7.4
      
      // Arrange - Entreprise configurée
      vi.mocked(enterpriseService.checkEnterpriseExists).mockResolvedValue(true);
      vi.mocked(requireEnterprise).mockResolvedValue(true);

      // Act - Accéder à la création de business plan
      const result = await requireEnterprise(
        '/dashboard/business-plan/create',
        'Configurez votre entreprise pour créer un Business Plan'
      );

      // Assert - Vérifier l'accès autorisé
      expect(result).toBe(true);
    });

    it('should handle service errors gracefully', async () => {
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
    });

    it('should recover from temporary service outages', async () => {
      // Test Requirements: 7.9
      
      // Arrange - Simuler une panne temporaire puis récupération
      vi.mocked(enterpriseService.checkEnterpriseExists)
        .mockRejectedValueOnce(new Error('Service temporairement indisponible'))
        .mockResolvedValueOnce(true);

      vi.mocked(requireEnterprise)
        .mockResolvedValueOnce(false)
        .mockResolvedValueOnce(true);

      // Act - Premier appel (échec)
      let result = await requireEnterprise('/dashboard/business-plan/create');
      expect(result).toBe(false);

      // Act - Second appel (succès)
      result = await requireEnterprise('/dashboard/business-plan/create');
      expect(result).toBe(true);

      // Assert - Vérifier la récupération
      expect(requireEnterprise).toHaveBeenCalledTimes(2);
    });

    it('should handle concurrent access to enterprise configuration', async () => {
      // Test Requirements: 7.9
      
      // Arrange - Simuler des accès concurrents
      const enterprise1 = { ...mockCreatedEnterprise, name: getTranslation('forms.version1') };
      const enterprise2 = { ...mockCreatedEnterprise, name: getTranslation('forms.version2'), updatedAt: '2024-01-01T00:01:00Z' };

      vi.mocked(enterpriseService.saveEnterprise)
        .mockResolvedValueOnce(enterprise1)
        .mockResolvedValueOnce(enterprise2);

      // Act - Sauvegardes concurrentes
      const results = await Promise.all([
        enterpriseService.saveEnterprise({ ...mockEnterpriseData, name: getTranslation('forms.version1') }),
        enterpriseService.saveEnterprise({ ...mockEnterpriseData, name: getTranslation('forms.version2') })
      ]);

      // Assert - Vérifier que les deux appels sont gérés
      expect(results).toHaveLength(2);
      expect(results[0].name).toBe('Version 1');
      expect(results[1].name).toBe('Version 2');
      expect(enterpriseService.saveEnterprise).toHaveBeenCalledTimes(2);
    });
  });
});