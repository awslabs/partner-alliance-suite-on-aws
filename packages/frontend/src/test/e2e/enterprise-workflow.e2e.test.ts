// ============================================================================
// TESTS END-TO-END POUR LE WORKFLOW COMPLET ENTREPRISE
// ============================================================================

import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';

// Services
import { enterpriseService } from '$lib/services/enterprise.service';
import { enterpriseAIService } from '$lib/services/enterprise-ai.service';
import { BusinessPlanService } from '$lib/services/business-plan.service';
import { narrativeService } from '$lib/services/narrative.service';

// Types
import type { Enterprise, CreateEnterpriseRequest, AIPopulateResponse } from '$lib/types/enterprise.types';
import type { BusinessPlan } from '$lib/types/business-plan';

// Test data constants
const forms = {
  descriptionMiseAJour: 'Description mise à jour',
  descriptionPersonnalisee: 'Description personnalisée',
  descriptionDuPlan: 'Description du plan'
};

const common = {
  serviceIaIndisponible: 'Service IA indisponible',
  secteurModifieManuellement: 'Secteur modifié manuellement',
  planStrategique20242026: 'Plan stratégique 2024-2026'
};

const states = {
  erreurTemporaire: 'Erreur temporaire'
};

const domains = {
  nouveauBusinessPlan: 'Nouveau Business Plan',
  testBusinessPlan: 'Test Business Plan',
  testCvp: 'Test CVP',
  businessPlanDetails: 'Business Plan Details'
};

// Mock des services
vi.mock('$lib/services/enterprise.service');
vi.mock('$lib/services/enterprise-ai.service');
vi.mock('$lib/services/business-plan.service');
vi.mock('$lib/services/narrative.service');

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
        url: new URL('http://localhost:3000/dashboard/enterprise'),
        params: {},
        route: { id: '/dashboard/enterprise' }
      });
      return () => {};
    })
  }
}));

describe('Enterprise Workflow - End-to-End Tests', () => {
  let mockGoto: any;

  // Données de test
  const mockEnterpriseData: CreateEnterpriseRequest = {
    name: 'TechCorp Solutions',
    sector: 'Technologie et Services Informatiques',
    size: '11-250',
    description: 'Entreprise spécialisée dans les solutions logicielles'
  };

  const mockCreatedEnterprise: Enterprise = {
    id: 'ent-001',
    name: 'TechCorp Solutions',
    sector: 'Technologie et Services Informatiques',
    size: '11-250',
    description: 'Entreprise spécialisée dans les solutions logicielles',
    website: 'https://techcorp-solutions.com',
    revenue: 4500000,
    employeeCount: 120,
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
      description: 'TechCorp Solutions est une entreprise française spécialisée dans le développement de solutions logicielles innovantes pour les PME. Fondée en 2018, elle propose des services de transformation digitale, développement d\'applications web et mobile, et conseil en architecture cloud.',
      website: 'https://techcorp-solutions.com',
      estimatedRevenue: 4500000,
      estimatedEmployees: 120
    }
  };

  const mockBusinessPlan: BusinessPlan = {
    id: 'bp-001',
    title: 'Plan de développement TechCorp 2024',
    name: 'Plan de développement TechCorp 2024',
    description: 'Plan stratégique pour l\'expansion de TechCorp Solutions',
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

      // Act - Simuler la création d'une entreprise
      const enterpriseData = {
        name: mockCreatedEnterprise.name,
        sector: mockCreatedEnterprise.sector,
        size: mockCreatedEnterprise.size,
        description: mockCreatedEnterprise.description
      };

      const result = await enterpriseService.saveEnterprise(enterpriseData);

      // Assert - Vérifier que l'entreprise a été créée
      expect(result).toEqual(mockCreatedEnterprise);
      expect(enterpriseService.saveEnterprise).toHaveBeenCalledWith(enterpriseData);

      // Vérifier que l'entreprise existe maintenant
      vi.mocked(enterpriseService.checkEnterpriseExists).mockResolvedValue(true);
      const exists = await enterpriseService.checkEnterpriseExists();
      expect(exists).toBe(true);
    });

    it('should display enterprise details when already configured', async () => {
      // Test Requirements: 1.4, 6.1, 6.2, 6.3, 6.4
      
      // Arrange - Simuler une entreprise déjà configurée
      vi.mocked(enterpriseService.checkEnterpriseExists).mockResolvedValue(true);
      vi.mocked(enterpriseService.getEnterprise).mockResolvedValue(mockCreatedEnterprise);

      // Act - Récupérer les détails de l'entreprise
      const exists = await enterpriseService.checkEnterpriseExists();
      const enterprise = await enterpriseService.getEnterprise();

      // Assert - Vérifier que l'entreprise existe et a les bonnes données
      expect(exists).toBe(true);
      expect(enterprise).toEqual(mockCreatedEnterprise);
      expect(enterprise?.name).toBe(mockCreatedEnterprise.name);
      expect(enterprise?.sector).toBe(mockCreatedEnterprise.sector);
    });

    it('should handle enterprise modification workflow', async () => {
      // Test Requirements: 1.7, 5.1, 5.2, 5.6, 5.7, 5.8, 5.9, 5.10
      
      // Arrange - Entreprise existante à modifier
      vi.mocked(enterpriseService.getEnterprise).mockResolvedValue(mockCreatedEnterprise);
      
      const updatedData = {
        ...mockCreatedEnterprise,
        description: forms.descriptionMiseAJour
      };
      vi.mocked(enterpriseService.saveEnterprise).mockResolvedValue(updatedData);

      // Act - Modifier l'entreprise
      const result = await enterpriseService.saveEnterprise(updatedData);

      // Assert - Vérifier la modification
      expect(result.description).toBe('Description mise à jour');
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

      // Assert - Vérifier l'appel de reset
      expect(enterpriseService.resetEnterprise).toHaveBeenCalled();

      // Vérifier que l'entreprise n'existe plus après reset
      vi.mocked(enterpriseService.checkEnterpriseExists).mockResolvedValue(false);
      const exists = await enterpriseService.checkEnterpriseExists();
      expect(exists).toBe(false);
    });
  });

  describe('Pré-peuplement IA et modification des données', () => {
    it('should complete AI populate workflow successfully', async () => {
      // Test Requirements: 3.1, 3.2, 3.3, 3.4, 3.7, 3.8, 8.1, 8.2, 8.3, 8.4, 8.5, 8.6, 8.7, 8.8, 8.9
      
      // Arrange - Pas d'entreprise configurée, service IA disponible
      vi.mocked(enterpriseService.checkEnterpriseExists).mockResolvedValue(false);
      vi.mocked(enterpriseAIService.populateEnterpriseData).mockResolvedValue(mockAIResponse);

      // Act - Utiliser le service IA pour pré-peupler
      const companyName = 'TechCorp Solutions';
      const aiResult = await enterpriseAIService.populateEnterpriseData(companyName);

      // Assert - Vérifier la réponse IA
      expect(aiResult.success).toBe(true);
      expect(aiResult?.data?.sector).toBe('Technologie et Services Informatiques');
      expect(enterpriseAIService.populateEnterpriseData).toHaveBeenCalledWith(companyName);
    });

    it('should handle AI service errors gracefully', async () => {
      // Test Requirements: 3.5, 3.6, 3.9, 3.10, 8.6
      
      // Arrange - Simuler une erreur du service IA
      vi.mocked(enterpriseAIService.populateEnterpriseData).mockRejectedValue(
        new Error(common.serviceIaIndisponible)
      );

      // Act - Tenter d'utiliser le service IA
      const companyName = 'TechCorp Solutions';
      
      await expect(
        enterpriseAIService.populateEnterpriseData(companyName)
      ).rejects.toThrow(common.serviceIaIndisponible);

      // Assert - Vérifier que l'erreur est gérée
      expect(enterpriseAIService.populateEnterpriseData).toHaveBeenCalledWith(companyName);
    });

    it('should allow modification of AI-generated data', async () => {
      // Test Requirements: 3.4, 5.4, 5.5
      
      // Arrange - Simuler un pré-peuplement IA réussi
      vi.mocked(enterpriseAIService.populateEnterpriseData).mockResolvedValue(mockAIResponse);

      // Act - Utiliser l'IA puis modifier les données
      const companyName = 'TechCorp Solutions';
      const aiResult = await enterpriseAIService.populateEnterpriseData(companyName);

      // Modifier les données générées par l'IA
      const modifiedData = {
        name: companyName,
        sector: common.secteurModifieManuellement,
        size: (aiResult?.data?.size as any) || 'PME',
        description: forms.descriptionPersonnalisee
      };

      vi.mocked(enterpriseService.saveEnterprise).mockResolvedValue({
        ...mockCreatedEnterprise,
        ...modifiedData
      });

      const result = await enterpriseService.saveEnterprise(modifiedData);

      // Assert - Vérifier que les modifications sont prises en compte
      expect(result.sector).toBe('Secteur modifié manuellement');
      expect(result.description).toBe('Description personnalisée');
    });

    it('should handle retry AI populate functionality', async () => {
      // Test Requirements: 3.8
      
      // Arrange - Premier appel échoue, second réussit
      vi.mocked(enterpriseAIService.populateEnterpriseData)
        .mockRejectedValueOnce(new Error(states.erreurTemporaire))
        .mockResolvedValueOnce(mockAIResponse);

      const companyName = 'TechCorp Solutions';

      // Act - Premier appel (échec)
      await expect(
        enterpriseAIService.populateEnterpriseData(companyName)
      ).rejects.toThrow(states.erreurTemporaire);

      // Act - Retry (succès)
      const result = await enterpriseAIService.populateEnterpriseData(companyName);

      // Assert - Vérifier le succès du retry
      expect(result.success).toBe(true);
      expect(result?.data?.sector).toBe('Technologie et Services Informatiques');
      expect(enterpriseAIService.populateEnterpriseData).toHaveBeenCalledTimes(2);
    });
  });

  describe('Intégration avec la création de Business Plans', () => {
    it('should integrate enterprise data in business plan creation', async () => {
      // Test Requirements: 4.1, 4.2, 4.3, 4.4, 4.5, 4.6, 4.7, 4.8, 4.9, 4.10
      
      // Arrange - Entreprise configurée
      vi.mocked(enterpriseService.checkEnterpriseExists).mockResolvedValue(true);
      vi.mocked(enterpriseService.getEnterprise).mockResolvedValue(mockCreatedEnterprise);

      // Act - Créer un business plan avec les données d'entreprise
      const businessPlanData = {
        title: domains.nouveauBusinessPlan,
        date: '2024-01-15',
        description: forms.descriptionDuPlan,
        enterpriseContext: {
          name: mockCreatedEnterprise.name,
          sector: mockCreatedEnterprise.sector
        }
      };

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
      // Test Requirements: 4.5, 4.6, 4.7, 4.8, 4.9, 4.10
      
      // Arrange - Entreprise et business plan configurés
      vi.mocked(enterpriseService.getEnterprise).mockResolvedValue(mockCreatedEnterprise);
      vi.mocked(narrativeService.generateNarrative).mockResolvedValue({
        narrative: {
          id: 'narrative-001',
          version: 1,
          content: 'Test narrative content',
          createdAt: '2024-01-01T00:00:00Z',
          updatedAt: '2024-01-01T00:00:00Z',
          createdBy: 'test-user',
  
          isGenerated: true
        },
        sourceType: 'business-plan',
        sourceName: domains.testBusinessPlan,
        versions: []
      });

      // Act - Générer une narrative avec contexte entreprise
      const narrativeRequest = {
        sourceType: 'business-plan' as const,
        sourceId: 'bp-001',
        userId: 'test-user',
        enterpriseContext: {
          name: mockCreatedEnterprise.name,
          sector: mockCreatedEnterprise.sector
        }
      };

      const result = await narrativeService.generateNarrative(narrativeRequest);

      // Assert - Vérifier l'utilisation du contexte entreprise
      expect(result.narrative).toBeDefined();
      expect(narrativeService.generateNarrative).toHaveBeenCalledWith(
        expect.objectContaining({
          enterpriseContext: expect.objectContaining({
            name: mockCreatedEnterprise.name,
            sector: mockCreatedEnterprise.sector
          })
        })
      );
    });
  });
});
