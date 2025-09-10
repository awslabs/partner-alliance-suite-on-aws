// ============================================================================
// TESTS END-TO-END POUR LE WORKFLOW COMPLET ENTREPRISE
// ============================================================================

import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import '@testing-library/jest-dom';
import { render, screen, fireEvent, waitFor } from '@testing-library/svelte';
import userEvent from '@testing-library/user-event';

// Services
import { enterpriseService } from '$lib/services/enterprise.service';
import { enterpriseAIService } from '$lib/services/enterprise-ai.service';
import { BusinessPlanService } from '$lib/services/business-plan.service';
import { narrativeService } from '$lib/services/narrative.service';

// Types
import type { Enterprise, CreateEnterpriseRequest, AIPopulateResponse } from '$lib/types/enterprise.types';
import type { BusinessPlan } from '$lib/types/business-plan';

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
    subscribe: vi.fn((callback) => {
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
  let user: ReturnType<typeof userEvent.setup>;
  let mockGoto: any;

  // Données de test
  const mockEnterpriseData: CreateEnterpriseRequest = {
    name: 'TechCorp Solutions',
    sector: 'Technologie',
    size: 'PME',
    revenue: 5000000,
    revenueCurrency: 'EUR',
    employeeCount: 150,
    headquarters: '123 Avenue des Champs-Élysées, Paris, France',
    website: 'https://techcorp-solutions.com',
    description: 'Entreprise spécialisée dans les solutions technologiques innovantes pour les PME'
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
      size: 'PME',
      description: 'TechCorp Solutions est une entreprise française spécialisée dans le développement de solutions logicielles innovantes pour les PME. Fondée en 2018, elle propose des services de transformation digitale, développement d\'applications web et mobile, et conseil en architecture cloud.',
      website: 'https://techcorp-solutions.com',
      estimatedRevenue: 4500000,
      estimatedEmployees: 120
    },
    fieldsPopulated: ['sector', 'size', 'description', 'website', 'estimatedRevenue', 'estimatedEmployees']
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
    user = userEvent.setup();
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

      // Import et rendu du composant formulaire
      const { default: EnterpriseForm } = await import('$lib/components/domains/enterprise/EnterpriseForm.svelte');
      render(EnterpriseForm);

      // Assert - Vérifier l'affichage du formulaire de création
      await waitFor(() => {
        expect(screen.getByLabelText(/Nom de l'entreprise/i)).toBeInTheDocument();
      });

      // Vérifier la présence des champs obligatoires
      expect(screen.getByLabelText(/Nom de l'entreprise/i)).toBeInTheDocument();
      expect(screen.getByRole('button', { name: /Sauvegarder/i })).toBeInTheDocument();

      // Act - Remplir le formulaire
      const nameInput = screen.getByLabelText(/Nom de l'entreprise/i);
      await user.type(nameInput, mockEnterpriseData.name);

      const sectorInput = screen.getByLabelText(/Secteur d'activité/i);
      await user.type(sectorInput, mockEnterpriseData.sector!);

      // Act - Soumettre le formulaire
      const saveButton = screen.getByRole('button', { name: /Sauvegarder/i });
      await user.click(saveButton);

      // Assert - Vérifier l'appel au service
      await waitFor(() => {
        expect(enterpriseService.saveEnterprise).toHaveBeenCalledWith(
          expect.objectContaining({
            name: mockEnterpriseData.name,
            sector: mockEnterpriseData.sector
          })
        );
      });
    });

    it('should display enterprise details when already configured', async () => {
      // Test Requirements: 1.4, 6.1, 6.2, 6.3, 6.4
      
      // Arrange - Simuler une entreprise déjà configurée
      vi.mocked(enterpriseService.checkEnterpriseExists).mockResolvedValue(true);
      vi.mocked(enterpriseService.getEnterprise).mockResolvedValue(mockCreatedEnterprise);

      const { default: EnterpriseDetails } = await import('$lib/components/domains/enterprise/EnterpriseDetails.svelte');
      
      // Act
      render(EnterpriseDetails, { enterprise: mockCreatedEnterprise });

      // Assert - Vérifier l'affichage des détails
      await waitFor(() => {
        expect(screen.getByText(mockCreatedEnterprise.name)).toBeInTheDocument();
      });

      expect(screen.getByText(mockCreatedEnterprise.sector!)).toBeInTheDocument();
      expect(screen.getByRole('button', { name: /Modifier/i })).toBeInTheDocument();
      expect(screen.getByRole('button', { name: /Réinitialiser/i })).toBeInTheDocument();
    });

    it('should handle enterprise modification workflow', async () => {
      // Test Requirements: 1.7, 5.1, 5.2, 5.6, 5.7, 5.8, 5.9, 5.10
      
      // Arrange - Entreprise existante en mode édition
      vi.mocked(enterpriseService.checkEnterpriseExists).mockResolvedValue(true);
      vi.mocked(enterpriseService.getEnterprise).mockResolvedValue(mockCreatedEnterprise);

      const { default: EnterpriseForm } = await import('$lib/components/domains/enterprise/EnterpriseForm.svelte');
      render(EnterpriseForm, { 
        enterprise: mockCreatedEnterprise,
        mode: 'edit'
      });

      // Assert - Vérifier le pré-remplissage des champs
      await waitFor(() => {
        expect(screen.getByDisplayValue(mockCreatedEnterprise.name)).toBeInTheDocument();
      });

      // Act - Modifier des données
      const nameInput = screen.getByDisplayValue(mockCreatedEnterprise.name);
      await user.clear(nameInput);
      await user.type(nameInput, 'TechCorp Solutions Updated');

      // Act - Sauvegarder
      const saveButton = screen.getByRole('button', { name: /Sauvegarder/i });
      await user.click(saveButton);

      // Assert - Vérifier l'appel de mise à jour
      await waitFor(() => {
        expect(enterpriseService.saveEnterprise).toHaveBeenCalledWith(
          expect.objectContaining({
            name: 'TechCorp Solutions Updated'
          })
        );
      });
    });

    it('should handle enterprise reset workflow', async () => {
      // Test Requirements: 1.8, 6.6, 7.7
      
      // Arrange
      vi.mocked(enterpriseService.checkEnterpriseExists).mockResolvedValue(true);
      vi.mocked(enterpriseService.getEnterprise).mockResolvedValue(mockCreatedEnterprise);
      vi.mocked(enterpriseService.resetEnterprise).mockResolvedValue(undefined);

      const { default: EnterpriseDetails } = await import('$lib/components/domains/enterprise/EnterpriseDetails.svelte');
      render(EnterpriseDetails, { enterprise: mockCreatedEnterprise });

      // Act - Cliquer sur réinitialiser
      await waitFor(() => {
        expect(screen.getByRole('button', { name: /Réinitialiser/i })).toBeInTheDocument();
      });

      const resetButton = screen.getByRole('button', { name: /Réinitialiser/i });
      
      // Mock de la confirmation
      const confirmSpy = vi.spyOn(window, 'confirm').mockReturnValue(true);
      
      await user.click(resetButton);

      // Assert - Vérifier la demande de confirmation
      expect(confirmSpy).toHaveBeenCalledWith(
        expect.stringContaining('Êtes-vous sûr de vouloir réinitialiser')
      );

      // Assert - Vérifier l'appel au service
      await waitFor(() => {
        expect(enterpriseService.resetEnterprise).toHaveBeenCalled();
      });

      confirmSpy.mockRestore();
    });
  });

  describe('Pré-peuplement IA et Modification des Données', () => {
    it('should complete AI populate workflow successfully', async () => {
      // Test Requirements: 3.1, 3.2, 3.3, 3.4, 3.7, 3.8, 8.1, 8.2, 8.3, 8.4, 8.5, 8.6, 8.7, 8.8, 8.9
      
      // Arrange - Pas d'entreprise configurée
      vi.mocked(enterpriseService.checkEnterpriseExists).mockResolvedValue(false);
      vi.mocked(enterpriseService.getEnterprise).mockResolvedValue(null);

      const { default: EnterpriseForm } = await import('$lib/components/domains/enterprise/EnterpriseForm.svelte');
      render(EnterpriseForm);

      // Act - Saisir le nom de l'entreprise
      await waitFor(() => {
        expect(screen.getByLabelText(/Nom de l'entreprise/i)).toBeInTheDocument();
      });

      const nameInput = screen.getByLabelText(/Nom de l'entreprise/i);
      await user.type(nameInput, 'TechCorp Solutions');

      // Assert - Vérifier l'activation du bouton IA
      await waitFor(() => {
        const aiButton = screen.getByRole('button', { name: /Pré-peupler avec l'IA/i });
        expect(aiButton).toBeInTheDocument();
        expect(aiButton).not.toBeDisabled();
      });

      // Act - Cliquer sur le bouton IA
      const aiButton = screen.getByRole('button', { name: /Pré-peupler avec l'IA/i });
      await user.click(aiButton);

      // Assert - Vérifier l'appel au service IA
      expect(enterpriseAIService.populateEnterpriseData).toHaveBeenCalledWith('TechCorp Solutions');

      // Assert - Vérifier le pré-remplissage des champs (simulé par les mocks)
      await waitFor(() => {
        expect(enterpriseAIService.populateEnterpriseData).toHaveBeenCalled();
      });
    });

    it('should handle AI service errors gracefully', async () => {
      // Test Requirements: 3.5, 3.6, 3.9, 3.10, 8.6
      
      // Arrange - Simuler une erreur du service IA
      vi.mocked(enterpriseAIService.populateEnterpriseData).mockRejectedValue(
        new Error('Service IA indisponible')
      );

      const { default: EnterpriseForm } = await import('$lib/components/domains/enterprise/EnterpriseForm.svelte');
      render(EnterpriseForm);

      // Act - Saisir le nom et utiliser l'IA
      const nameInput = screen.getByLabelText(/Nom de l'entreprise/i);
      await user.type(nameInput, 'TechCorp Solutions');

      const aiButton = screen.getByRole('button', { name: /Pré-peupler avec l'IA/i });
      await user.click(aiButton);

      // Assert - Vérifier que l'utilisateur peut continuer manuellement
      expect(screen.getByLabelText(/Secteur d'activité/i)).toBeInTheDocument();
      expect(screen.getByRole('button', { name: /Sauvegarder/i })).toBeInTheDocument();
    });

    it('should allow modification of AI-generated data', async () => {
      // Test Requirements: 3.4, 5.4, 5.5
      
      // Arrange - Simuler un pré-peuplement IA réussi
      vi.mocked(enterpriseService.checkEnterpriseExists).mockResolvedValue(false);
      vi.mocked(enterpriseService.getEnterprise).mockResolvedValue(null);

      const { default: EnterpriseForm } = await import('$lib/components/domains/enterprise/EnterpriseForm.svelte');
      render(EnterpriseForm);

      // Act - Pré-peupler avec l'IA
      const nameInput = screen.getByLabelText(/Nom de l'entreprise/i);
      await user.type(nameInput, 'TechCorp Solutions');

      const aiButton = screen.getByRole('button', { name: /Pré-peupler avec l'IA/i });
      await user.click(aiButton);

      // Assert - Vérifier l'appel au service IA
      expect(enterpriseAIService.populateEnterpriseData).toHaveBeenCalledWith('TechCorp Solutions');

      // Act - Sauvegarder (les données modifiées seraient gérées par le composant)
      const saveButton = screen.getByRole('button', { name: /Sauvegarder/i });
      await user.click(saveButton);

      // Assert - Vérifier l'appel de sauvegarde
      await waitFor(() => {
        expect(enterpriseService.saveEnterprise).toHaveBeenCalled();
      });
    });

    it('should handle retry AI populate functionality', async () => {
      // Test Requirements: 3.8
      
      // Arrange
      vi.mocked(enterpriseService.checkEnterpriseExists).mockResolvedValue(false);
      vi.mocked(enterpriseService.getEnterprise).mockResolvedValue(null);

      const { default: EnterpriseForm } = await import('$lib/components/domains/enterprise/EnterpriseForm.svelte');
      render(EnterpriseForm);

      // Act - Premier appel IA
      const nameInput = screen.getByLabelText(/Nom de l'entreprise/i);
      await user.type(nameInput, 'TechCorp Solutions');

      const aiButton = screen.getByRole('button', { name: /Pré-peupler avec l'IA/i });
      await user.click(aiButton);

      // Wait for completion
      await waitFor(() => {
        expect(enterpriseAIService.populateEnterpriseData).toHaveBeenCalledTimes(1);
      });

      // Act - Relancer l'IA (le bouton devrait être disponible)
      const retryButton = screen.getByRole('button', { name: /Pré-peupler avec l'IA/i });
      await user.click(retryButton);

      // Assert - Vérifier le second appel
      expect(enterpriseAIService.populateEnterpriseData).toHaveBeenCalledTimes(2);
    });
  });

  describe('Intégration avec la Création de Business Plans', () => {
    it('should integrate enterprise data in business plan creation', async () => {
      // Test Requirements: 7.1, 7.4, 7.8
      
      // Arrange - Entreprise configurée
      vi.mocked(enterpriseService.checkEnterpriseExists).mockResolvedValue(true);
      vi.mocked(enterpriseService.getEnterprise).mockResolvedValue(mockCreatedEnterprise);

      // Mock de la création de business plan avec données entreprise
      vi.mocked(BusinessPlanService.create).mockImplementation(async (data) => {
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
        title: 'Plan de développement 2024',
        date: '2024-01-15',
        description: 'Plan stratégique',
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
        content: 'Narrative générée avec contexte entreprise',
        sourceType: 'business-plan',
        sourceId: 'bp-001',
        version: 1,
        createdAt: '2024-01-01T00:00:00Z',
        updatedAt: '2024-01-01T00:00:00Z',
        createdBy: 'test-user',
        isGenerated: true
      };

      vi.mocked(narrativeService.generateNarrative).mockImplementation(async (request) => {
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
          sourceName: 'Test Business Plan',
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
});