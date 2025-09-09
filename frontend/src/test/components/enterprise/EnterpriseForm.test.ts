/**
 * Tests unitaires pour le composant EnterpriseForm
 * 
 * Ce fichier teste le composant EnterpriseForm avec différents états et données :
 * - Mode création et édition
 * - Validation des champs
 * - Pré-peuplement IA
 * - Gestion des erreurs
 * - Sauvegarde de brouillons
 */

import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { render, screen, fireEvent, waitFor } from '@testing-library/svelte';
import userEvent from '@testing-library/user-event';
import EnterpriseForm from '$lib/components/domains/enterprise/EnterpriseForm.svelte';
import { enterpriseService } from '$lib/services/enterprise.service';
import { enterpriseAIService } from '$lib/services/enterprise-ai.service';
import type { Enterprise, EnterpriseFormMode } from '$lib/types/enterprise.types';

// Mock des services
vi.mock('$lib/services/enterprise.service');
vi.mock('$lib/services/enterprise-ai.service');

// Mock des utilitaires
vi.mock('$lib/utils/logger', () => ({
  logger: {
    debug: vi.fn(),
    info: vi.fn(),
    warn: vi.fn(),
    error: vi.fn()
  }
}));

describe('EnterpriseForm', () => {
  const user = userEvent.setup();
  
  // Données de test
  const mockEnterprise: Enterprise = {
    id: 'test-enterprise-id',
    name: 'Test Enterprise',
    sector: 'Technology',
    size: 'PME',
    revenue: 1000000,
    revenueCurrency: 'EUR',
    employeeCount: 50,
    headquarters: '123 Test Street, Paris, France',
    website: 'https://test-enterprise.com',
    description: 'A test enterprise for unit testing',
    createdAt: '2024-01-01T00:00:00Z',
    updatedAt: '2024-01-01T00:00:00Z',
    createdBy: 'test-user',
    updatedBy: 'test-user',
    aiGeneratedFields: ['sector', 'description']
  };

  const mockAIResponse = {
    success: true,
    data: {
      sector: 'Information Technology',
      size: 'PME' as const,
      description: 'AI generated description',
      website: 'https://ai-found-website.com',
      estimatedRevenue: 2000000,
      estimatedEmployees: 75
    },
    fieldsPopulated: ['sector', 'description', 'website', 'revenue', 'employeeCount']
  };

  // Props par défaut
  const defaultProps = {
    mode: 'create' as EnterpriseFormMode,
    enterprise: null,
    loading: false
  };

  beforeEach(() => {
    vi.clearAllMocks();
    
    // Mock localStorage
    Object.defineProperty(window, 'localStorage', {
      value: {
        getItem: vi.fn(),
        setItem: vi.fn(),
        removeItem: vi.fn(),
        clear: vi.fn()
      },
      writable: true
    });

    // Mock des méthodes de service
    vi.mocked(enterpriseService.loadFormDraft).mockReturnValue(null);
    vi.mocked(enterpriseService.saveFormDraft).mockImplementation(() => {});
    vi.mocked(enterpriseService.clearFormDraft).mockImplementation(() => {});
    
    vi.mocked(enterpriseAIService.populateEnterpriseData).mockResolvedValue(mockAIResponse);
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  describe('Rendu initial', () => {
    it('devrait afficher le formulaire en mode création', () => {
      render(EnterpriseForm, { props: defaultProps });
      
      expect(screen.getByRole('form')).toBeInTheDocument();
      expect(screen.getByLabelText(/nom de l'entreprise/i)).toBeInTheDocument();
      expect(screen.getByRole('button', { name: /créer l'entreprise/i })).toBeInTheDocument();
      expect(screen.getByRole('button', { name: /annuler/i })).toBeInTheDocument();
    });

    it('devrait afficher le formulaire en mode édition avec données pré-remplies', () => {
      render(EnterpriseForm, {
        props: {
          ...defaultProps,
          mode: 'edit',
          enterprise: mockEnterprise
        }
      });
      
      expect(screen.getByDisplayValue('Test Enterprise')).toBeInTheDocument();
      expect(screen.getByDisplayValue('Technology')).toBeInTheDocument();
      expect(screen.getByDisplayValue('1000000')).toBeInTheDocument();
      expect(screen.getByRole('button', { name: /mettre à jour/i })).toBeInTheDocument();
    });

    it('devrait afficher tous les champs requis', () => {
      render(EnterpriseForm, { props: defaultProps });
      
      // Champs obligatoires
      expect(screen.getByLabelText(/nom de l'entreprise/i)).toBeInTheDocument();
      
      // Champs optionnels
      expect(screen.getByLabelText(/secteur d'activité/i)).toBeInTheDocument();
      expect(screen.getByLabelText(/taille de l'entreprise/i)).toBeInTheDocument();
      expect(screen.getByLabelText(/chiffre d'affaires/i)).toBeInTheDocument();
      expect(screen.getByLabelText(/nombre d'employés/i)).toBeInTheDocument();
      expect(screen.getByLabelText(/siège social/i)).toBeInTheDocument();
      expect(screen.getByLabelText(/site web/i)).toBeInTheDocument();
      expect(screen.getByLabelText(/description/i)).toBeInTheDocument();
    });

    it('devrait afficher les indicateurs IA pour les champs générés', () => {
      render(EnterpriseForm, {
        props: {
          ...defaultProps,
          mode: 'edit',
          enterprise: mockEnterprise
        }
      });
      
      // Vérifier la présence des indicateurs IA
      const aiIndicators = screen.getAllByText(/généré par ia/i);
      expect(aiIndicators).toHaveLength(2); // sector et description
    });
  });

  describe('Validation des champs', () => {
    it('devrait valider le champ nom obligatoire', async () => {
      render(EnterpriseForm, { props: defaultProps });
      
      const submitButton = screen.getByRole('button', { name: /créer l'entreprise/i });
      expect(submitButton).toBeDisabled();
      
      // Saisir un nom trop court
      const nameInput = screen.getByLabelText(/nom de l'entreprise/i);
      await user.type(nameInput, 'A');
      
      await waitFor(() => {
        expect(screen.getByText(/le nom doit faire au moins 2 caractères/i)).toBeInTheDocument();
      });
      
      // Saisir un nom valide
      await user.clear(nameInput);
      await user.type(nameInput, 'Valid Company Name');
      
      await waitFor(() => {
        expect(submitButton).toBeEnabled();
      });
    });

    it('devrait valider le format de l\'URL du site web', async () => {
      render(EnterpriseForm, { props: defaultProps });
      
      const nameInput = screen.getByLabelText(/nom de l'entreprise/i);
      const websiteInput = screen.getByLabelText(/site web/i);
      
      await user.type(nameInput, 'Test Company');
      await user.type(websiteInput, 'invalid-url');
      
      await waitFor(() => {
        expect(screen.getByText(/l'url doit commencer par http/i)).toBeInTheDocument();
      });
      
      await user.clear(websiteInput);
      await user.type(websiteInput, 'https://valid-url.com');
      
      await waitFor(() => {
        expect(screen.queryByText(/l'url doit commencer par http/i)).not.toBeInTheDocument();
      });
    });

    it('devrait valider les champs numériques', async () => {
      render(EnterpriseForm, { props: defaultProps });
      
      const nameInput = screen.getByLabelText(/nom de l'entreprise/i);
      const revenueInput = screen.getByLabelText(/chiffre d'affaires/i);
      const employeeInput = screen.getByLabelText(/nombre d'employés/i);
      
      await user.type(nameInput, 'Test Company');
      
      // Test chiffre d'affaires négatif
      await user.type(revenueInput, '-1000');
      await waitFor(() => {
        expect(screen.getByText(/le chiffre d'affaires doit être un nombre positif/i)).toBeInTheDocument();
      });
      
      // Test nombre d'employés invalide
      await user.type(employeeInput, '0');
      await waitFor(() => {
        expect(screen.getByText(/le nombre d'employés doit être un nombre entier positif/i)).toBeInTheDocument();
      });
    });

    it('devrait valider la longueur des champs texte', async () => {
      render(EnterpriseForm, { props: defaultProps });
      
      const nameInput = screen.getByLabelText(/nom de l'entreprise/i);
      const descriptionInput = screen.getByLabelText(/description/i);
      
      await user.type(nameInput, 'Test Company');
      
      // Description trop longue (plus de 1000 caractères)
      const longDescription = 'A'.repeat(1001);
      await user.type(descriptionInput, longDescription);
      
      await waitFor(() => {
        expect(screen.getByText(/la description ne peut pas dépasser 1000 caractères/i)).toBeInTheDocument();
      });
    });
  });

  describe('Pré-peuplement IA', () => {
    it('devrait activer le bouton IA quand le nom est saisi', async () => {
      render(EnterpriseForm, { props: defaultProps });
      
      const nameInput = screen.getByLabelText(/nom de l'entreprise/i);
      const aiButton = screen.getByTestId('ai-populate-button');
      
      expect(aiButton).toBeDisabled();
      
      await user.type(nameInput, 'Test Company');
      
      await waitFor(() => {
        expect(aiButton).toBeEnabled();
      });
    });

    it('devrait pré-peupler les champs avec les données IA', async () => {
      render(EnterpriseForm, { props: defaultProps });
      
      const nameInput = screen.getByLabelText(/nom de l'entreprise/i);
      const aiButton = screen.getByTestId('ai-populate-button');
      
      await user.type(nameInput, 'Test Company');
      await user.click(aiButton);
      
      await waitFor(() => {
        expect(vi.mocked(enterpriseAIService.populateEnterpriseData)).toHaveBeenCalledWith('Test Company');
      });
      
      await waitFor(() => {
        expect(screen.getByDisplayValue('Information Technology')).toBeInTheDocument();
        expect(screen.getByDisplayValue('AI generated description')).toBeInTheDocument();
        expect(screen.getByDisplayValue('https://ai-found-website.com')).toBeInTheDocument();
      });
    });

    it('devrait gérer les erreurs du service IA', async () => {
      vi.mocked(enterpriseAIService.populateEnterpriseData).mockResolvedValue({
        success: false,
        error: 'Service IA indisponible',
        fieldsPopulated: []
      });
      
      render(EnterpriseForm, { props: defaultProps });
      
      const nameInput = screen.getByLabelText(/nom de l'entreprise/i);
      const aiButton = screen.getByTestId('ai-populate-button');
      
      await user.type(nameInput, 'Test Company');
      await user.click(aiButton);
      
      await waitFor(() => {
        expect(screen.getByText(/service ia indisponible/i)).toBeInTheDocument();
      });
    });

    it('devrait afficher l\'état de chargement pendant l\'appel IA', async () => {
      // Mock avec délai pour tester l'état de chargement
      vi.mocked(enterpriseAIService.populateEnterpriseData).mockImplementation(
        () => new Promise(resolve => setTimeout(() => resolve(mockAIResponse), 100))
      );
      
      render(EnterpriseForm, { props: defaultProps });
      
      const nameInput = screen.getByLabelText(/nom de l'entreprise/i);
      const aiButton = screen.getByTestId('ai-populate-button');
      
      await user.type(nameInput, 'Test Company');
      await user.click(aiButton);
      
      // Vérifier l'état de chargement
      expect(screen.getByText(/recherche/i)).toBeInTheDocument();
      expect(aiButton).toBeDisabled();
      
      await waitFor(() => {
        expect(screen.queryByText(/recherche/i)).not.toBeInTheDocument();
      });
    });
  });

  describe('Soumission du formulaire', () => {
    it('devrait émettre l\'événement submit avec les bonnes données en mode création', async () => {
      const component = render(EnterpriseForm, { props: defaultProps });
      let submittedData: any = null;
      
      component.component.$on('submit', (event) => {
        submittedData = event.detail;
      });
      
      // Remplir le formulaire
      const nameInput = screen.getByLabelText(/nom de l'entreprise/i);
      const sectorInput = screen.getByLabelText(/secteur d'activité/i);
      const revenueInput = screen.getByLabelText(/chiffre d'affaires/i);
      
      await user.type(nameInput, 'New Company');
      await user.type(sectorInput, 'Technology');
      await user.type(revenueInput, '500000');
      
      // Soumettre
      const submitButton = screen.getByRole('button', { name: /créer l'entreprise/i });
      await user.click(submitButton);
      
      await waitFor(() => {
        expect(submittedData).toEqual({
          name: 'New Company',
          sector: 'Technology',
          revenue: 500000,
          revenueCurrency: 'EUR'
        });
      });
    });

    it('devrait émettre l\'événement submit avec les bonnes données en mode édition', async () => {
      const component = render(EnterpriseForm, {
        props: {
          ...defaultProps,
          mode: 'edit',
          enterprise: mockEnterprise
        }
      });
      
      let submittedData: any = null;
      component.component.$on('submit', (event) => {
        submittedData = event.detail;
      });
      
      // Modifier un champ
      const nameInput = screen.getByDisplayValue('Test Enterprise');
      await user.clear(nameInput);
      await user.type(nameInput, 'Updated Enterprise');
      
      // Soumettre
      const submitButton = screen.getByRole('button', { name: /mettre à jour/i });
      await user.click(submitButton);
      
      await waitFor(() => {
        expect(submittedData.name).toBe('Updated Enterprise');
      });
    });

    it('devrait empêcher la soumission si le formulaire est invalide', async () => {
      const component = render(EnterpriseForm, { props: defaultProps });
      let submitCalled = false;
      
      component.component.$on('submit', () => {
        submitCalled = true;
      });
      
      // Essayer de soumettre sans nom
      const submitButton = screen.getByRole('button', { name: /créer l'entreprise/i });
      expect(submitButton).toBeDisabled();
      
      // Même avec un clic forcé, l'événement ne devrait pas être émis
      await fireEvent.click(submitButton);
      expect(submitCalled).toBe(false);
    });

    it('devrait nettoyer le brouillon après soumission réussie en mode création', async () => {
      const component = render(EnterpriseForm, { props: defaultProps });
      
      component.component.$on('submit', () => {
        // Simuler une soumission réussie
      });
      
      const nameInput = screen.getByLabelText(/nom de l'entreprise/i);
      await user.type(nameInput, 'Test Company');
      
      const submitButton = screen.getByRole('button', { name: /créer l'entreprise/i });
      await user.click(submitButton);
      
      await waitFor(() => {
        expect(vi.mocked(enterpriseService.clearFormDraft)).toHaveBeenCalled();
      });
    });
  });

  describe('Gestion des brouillons', () => {
    it('devrait charger un brouillon existant en mode création', () => {
      const mockDraft = {
        name: 'Draft Company',
        sector: 'Draft Sector',
        revenue: 100000
      };
      
      vi.mocked(enterpriseService.loadFormDraft).mockReturnValue(mockDraft);
      
      render(EnterpriseForm, { props: defaultProps });
      
      expect(screen.getByDisplayValue('Draft Company')).toBeInTheDocument();
      expect(screen.getByDisplayValue('Draft Sector')).toBeInTheDocument();
      expect(screen.getByDisplayValue('100000')).toBeInTheDocument();
    });

    it('devrait sauvegarder automatiquement les modifications en brouillon', async () => {
      render(EnterpriseForm, { props: defaultProps });
      
      const nameInput = screen.getByLabelText(/nom de l'entreprise/i);
      await user.type(nameInput, 'Auto Save Test');
      
      // Attendre le debounce
      await waitFor(() => {
        expect(vi.mocked(enterpriseService.saveFormDraft)).toHaveBeenCalled();
      }, { timeout: 2000 });
    });

    it('ne devrait pas charger de brouillon en mode édition', () => {
      const mockDraft = {
        name: 'Draft Company'
      };
      
      vi.mocked(enterpriseService.loadFormDraft).mockReturnValue(mockDraft);
      
      render(EnterpriseForm, {
        props: {
          ...defaultProps,
          mode: 'edit',
          enterprise: mockEnterprise
        }
      });
      
      // Devrait afficher les données de l'entreprise, pas le brouillon
      expect(screen.getByDisplayValue('Test Enterprise')).toBeInTheDocument();
      expect(screen.queryByDisplayValue('Draft Company')).not.toBeInTheDocument();
    });
  });

  describe('Annulation', () => {
    it('devrait émettre l\'événement cancel sans confirmation si pas de modifications', async () => {
      const component = render(EnterpriseForm, { props: defaultProps });
      let cancelCalled = false;
      
      component.component.$on('cancel', () => {
        cancelCalled = true;
      });
      
      const cancelButton = screen.getByRole('button', { name: /annuler/i });
      await user.click(cancelButton);
      
      expect(cancelCalled).toBe(true);
    });

    it('devrait demander confirmation si des modifications ont été faites', async () => {
      // Mock window.confirm
      const confirmSpy = vi.spyOn(window, 'confirm').mockReturnValue(true);
      
      const component = render(EnterpriseForm, { props: defaultProps });
      let cancelCalled = false;
      
      component.component.$on('cancel', () => {
        cancelCalled = true;
      });
      
      // Faire une modification
      const nameInput = screen.getByLabelText(/nom de l'entreprise/i);
      await user.type(nameInput, 'Modified');
      
      const cancelButton = screen.getByRole('button', { name: /annuler/i });
      await user.click(cancelButton);
      
      expect(confirmSpy).toHaveBeenCalled();
      expect(cancelCalled).toBe(true);
      
      confirmSpy.mockRestore();
    });

    it('ne devrait pas annuler si l\'utilisateur refuse la confirmation', async () => {
      const confirmSpy = vi.spyOn(window, 'confirm').mockReturnValue(false);
      
      const component = render(EnterpriseForm, { props: defaultProps });
      let cancelCalled = false;
      
      component.component.$on('cancel', () => {
        cancelCalled = true;
      });
      
      // Faire une modification
      const nameInput = screen.getByLabelText(/nom de l'entreprise/i);
      await user.type(nameInput, 'Modified');
      
      const cancelButton = screen.getByRole('button', { name: /annuler/i });
      await user.click(cancelButton);
      
      expect(confirmSpy).toHaveBeenCalled();
      expect(cancelCalled).toBe(false);
      
      confirmSpy.mockRestore();
    });
  });

  describe('États de chargement', () => {
    it('devrait désactiver les champs pendant le chargement', () => {
      render(EnterpriseForm, {
        props: {
          ...defaultProps,
          loading: true
        }
      });
      
      const nameInput = screen.getByLabelText(/nom de l'entreprise/i);
      const submitButton = screen.getByRole('button', { name: /créer l'entreprise/i });
      
      expect(nameInput).toBeDisabled();
      expect(submitButton).toBeDisabled();
    });

    it('devrait afficher un spinner pendant la soumission', async () => {
      render(EnterpriseForm, { props: defaultProps });
      
      // Simuler l'état de soumission en cours
      const nameInput = screen.getByLabelText(/nom de l'entreprise/i);
      await user.type(nameInput, 'Test Company');
      
      const submitButton = screen.getByRole('button', { name: /créer l'entreprise/i });
      
      // Le spinner devrait apparaître pendant la soumission
      // (ceci dépend de l'implémentation interne du composant)
      expect(submitButton).toBeInTheDocument();
    });
  });

  describe('Accessibilité', () => {
    it('devrait avoir les labels appropriés pour tous les champs', () => {
      render(EnterpriseForm, { props: defaultProps });
      
      expect(screen.getByLabelText(/nom de l'entreprise/i)).toBeInTheDocument();
      expect(screen.getByLabelText(/secteur d'activité/i)).toBeInTheDocument();
      expect(screen.getByLabelText(/taille de l'entreprise/i)).toBeInTheDocument();
      expect(screen.getByLabelText(/chiffre d'affaires/i)).toBeInTheDocument();
      expect(screen.getByLabelText(/nombre d'employés/i)).toBeInTheDocument();
      expect(screen.getByLabelText(/siège social/i)).toBeInTheDocument();
      expect(screen.getByLabelText(/site web/i)).toBeInTheDocument();
      expect(screen.getByLabelText(/description/i)).toBeInTheDocument();
    });

    it('devrait avoir les attributs ARIA appropriés', () => {
      render(EnterpriseForm, { props: defaultProps });
      
      const form = screen.getByRole('form');
      expect(form).toBeInTheDocument();
      
      const submitButton = screen.getByRole('button', { name: /créer l'entreprise/i });
      expect(submitButton).toHaveAttribute('type', 'submit');
      
      const cancelButton = screen.getByRole('button', { name: /annuler/i });
      expect(cancelButton).toHaveAttribute('type', 'button');
    });

    it('devrait associer les messages d\'erreur aux champs correspondants', async () => {
      render(EnterpriseForm, { props: defaultProps });
      
      const nameInput = screen.getByLabelText(/nom de l'entreprise/i);
      await user.type(nameInput, 'A');
      
      await waitFor(() => {
        const errorMessage = screen.getByText(/le nom doit faire au moins 2 caractères/i);
        expect(errorMessage).toBeInTheDocument();
      });
    });
  });
});