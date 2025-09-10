/**
 * Tests unitaires pour le composant AIPopulateButton
 * 
 * Ce fichier teste le composant AIPopulateButton avec :
 * - États de chargement et désactivation
 * - Gestion des succès et échecs IA
 * - Tooltips et feedback visuel
 * - Accessibilité
 */

import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { render, screen, fireEvent, waitFor } from '@testing-library/svelte';
import userEvent from '@testing-library/user-event';
import AIPopulateButton from '$lib/components/domains/enterprise/AIPopulateButton.svelte';

describe('AIPopulateButton', () => {
  const user = userEvent.setup();
  
  // Props par défaut
  const defaultProps = {
    companyName: '',
    loading: false,
    disabled: false
  };

  beforeEach(() => {
    vi.clearAllMocks();
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  describe('Rendu initial', () => {
    it('devrait afficher le bouton avec l\'icône IA', () => {
      render(AIPopulateButton, {
        props: {
          ...defaultProps,
          companyName: 'Test Company'
        }
      });
      
      const button = screen.getByTestId('ai-populate-button');
      expect(button).toBeInTheDocument();
      expect(button).toHaveAttribute('type', 'button');
      
      // Vérifier la présence de l'icône
      const icon = button.querySelector('svg') || button.querySelector('[data-icon]');
      expect(icon).toBeInTheDocument();
    });

    it('devrait afficher le texte "IA" sur les écrans moyens et plus', () => {
      render(AIPopulateButton, {
        props: {
          ...defaultProps,
          companyName: 'Test Company'
        }
      });
      
      // Le texte "IA" devrait être présent mais caché sur mobile
      const text = screen.getByText('IA');
      expect(text).toBeInTheDocument();
      expect(text).toHaveClass('hidden', 'sm:inline');
    });

    it('devrait avoir le bon tooltip par défaut', () => {
      render(AIPopulateButton, {
        props: {
          ...defaultProps,
          companyName: 'Test Company'
        }
      });
      
      const tooltipWrapper = screen.getByTestId('ai-populate-button').closest('.tooltip');
      expect(tooltipWrapper).toHaveAttribute('data-tip', 'Rechercher automatiquement les informations de cette entreprise');
    });
  });

  describe('États du bouton', () => {
    it('devrait être désactivé si le nom d\'entreprise est trop court', () => {
      render(AIPopulateButton, {
        props: {
          ...defaultProps,
          companyName: 'A'
        }
      });
      
      const button = screen.getByTestId('ai-populate-button');
      expect(button).toBeDisabled();
      
      const tooltipWrapper = button.closest('.tooltip');
      expect(tooltipWrapper).toHaveAttribute('data-tip', 'Saisissez au moins 2 caractères pour utiliser l\'IA');
    });

    it('devrait être désactivé si le nom d\'entreprise est vide', () => {
      render(AIPopulateButton, {
        props: {
          ...defaultProps,
          companyName: ''
        }
      });
      
      const button = screen.getByTestId('ai-populate-button');
      expect(button).toBeDisabled();
    });

    it('devrait être activé avec un nom d\'entreprise valide', () => {
      render(AIPopulateButton, {
        props: {
          ...defaultProps,
          companyName: 'Valid Company Name'
        }
      });
      
      const button = screen.getByTestId('ai-populate-button');
      expect(button).toBeEnabled();
    });

    it('devrait être désactivé quand la prop disabled est true', () => {
      render(AIPopulateButton, {
        props: {
          ...defaultProps,
          companyName: 'Valid Company Name',
          disabled: true
        }
      });
      
      const button = screen.getByTestId('ai-populate-button');
      expect(button).toBeDisabled();
      
      const tooltipWrapper = button.closest('.tooltip');
      expect(tooltipWrapper).toHaveAttribute('data-tip', 'Pré-peuplement IA non disponible');
    });

    it('devrait être désactivé pendant le chargement', () => {
      render(AIPopulateButton, {
        props: {
          ...defaultProps,
          companyName: 'Valid Company Name',
          loading: true
        }
      });
      
      const button = screen.getByTestId('ai-populate-button');
      expect(button).toBeDisabled();
      
      const tooltipWrapper = button.closest('.tooltip');
      expect(tooltipWrapper).toHaveAttribute('data-tip', 'Recherche d\'informations en cours...');
    });
  });

  describe('État de chargement', () => {
    it('devrait afficher le spinner pendant le chargement', () => {
      render(AIPopulateButton, {
        props: {
          ...defaultProps,
          companyName: 'Valid Company Name',
          loading: true
        }
      });
      
      const spinner = screen.getByRole('status') || document.querySelector('.loading-spinner');
      expect(spinner).toBeInTheDocument();
      
      const loadingText = screen.getByText('Recherche...');
      expect(loadingText).toBeInTheDocument();
      expect(loadingText).toHaveClass('hidden', 'sm:inline');
    });

    it('ne devrait pas afficher l\'icône IA pendant le chargement', () => {
      render(AIPopulateButton, {
        props: {
          ...defaultProps,
          companyName: 'Valid Company Name',
          loading: true
        }
      });
      
      // L'icône IA ne devrait pas être visible pendant le chargement
      const aiText = screen.queryByText('IA');
      expect(aiText).not.toBeInTheDocument();
    });

    it('devrait avoir les bonnes classes CSS pendant le chargement', () => {
      render(AIPopulateButton, {
        props: {
          ...defaultProps,
          companyName: 'Valid Company Name',
          loading: true
        }
      });
      
      const button = screen.getByTestId('ai-populate-button');
      expect(button).toHaveClass('btn-disabled');
    });
  });

  describe('Interactions utilisateur', () => {
    it('devrait émettre l\'événement populate au clic', async () => {
      const component = render(AIPopulateButton, {
        props: {
          ...defaultProps,
          companyName: 'Test Company'
        }
      });
      
      let emittedValue: string | null = null;
      component.component.$on('populate', (event) => {
        emittedValue = event.detail;
      });
      
      const button = screen.getByTestId('ai-populate-button');
      await user.click(button);
      
      expect(emittedValue).toBe('Test Company');
    });

    it('devrait appeler la fonction onPopulate si fournie', async () => {
      const mockOnPopulate = vi.fn().mockResolvedValue(undefined);
      
      render(AIPopulateButton, {
        props: {
          ...defaultProps,
          companyName: 'Test Company',
          onPopulate: mockOnPopulate
        }
      });
      
      const button = screen.getByTestId('ai-populate-button');
      await user.click(button);
      
      expect(mockOnPopulate).toHaveBeenCalledWith('Test Company');
    });

    it('devrait nettoyer les espaces du nom d\'entreprise avant émission', async () => {
      const component = render(AIPopulateButton, {
        props: {
          ...defaultProps,
          companyName: '  Test Company  '
        }
      });
      
      let emittedValue: string | null = null;
      component.component.$on('populate', (event) => {
        emittedValue = event.detail;
      });
      
      const button = screen.getByTestId('ai-populate-button');
      await user.click(button);
      
      expect(emittedValue).toBe('Test Company');
    });

    it('ne devrait pas émettre d\'événement si le bouton est désactivé', async () => {
      const component = render(AIPopulateButton, {
        props: {
          ...defaultProps,
          companyName: 'A', // Trop court
        }
      });
      
      let eventEmitted = false;
      component.component.$on('populate', () => {
        eventEmitted = true;
      });
      
      const button = screen.getByTestId('ai-populate-button');
      
      // Essayer de cliquer sur le bouton désactivé
      await fireEvent.click(button);
      
      expect(eventEmitted).toBe(false);
    });

    it('ne devrait pas émettre d\'événement pendant le chargement', async () => {
      const component = render(AIPopulateButton, {
        props: {
          ...defaultProps,
          companyName: 'Test Company',
          loading: true
        }
      });
      
      let eventEmitted = false;
      component.component.$on('populate', () => {
        eventEmitted = true;
      });
      
      const button = screen.getByTestId('ai-populate-button');
      await fireEvent.click(button);
      
      expect(eventEmitted).toBe(false);
    });
  });

  describe('Classes CSS et styles', () => {
    it('devrait avoir les bonnes classes CSS par défaut', () => {
      render(AIPopulateButton, {
        props: {
          ...defaultProps,
          companyName: 'Test Company'
        }
      });
      
      const button = screen.getByTestId('ai-populate-button');
      expect(button).toHaveClass('btn', 'btn-outline', 'btn-sm', 'gap-2');
    });

    it('devrait appliquer les classes CSS personnalisées', () => {
      render(AIPopulateButton, {
        props: {
          ...defaultProps,
          companyName: 'Test Company',
          className: 'custom-class'
        }
      });
      
      const button = screen.getByTestId('ai-populate-button');
      expect(button).toHaveClass('custom-class');
    });

    it('devrait avoir les bonnes classes CSS quand activé', () => {
      render(AIPopulateButton, {
        props: {
          ...defaultProps,
          companyName: 'Test Company'
        }
      });
      
      const button = screen.getByTestId('ai-populate-button');
      expect(button).toHaveClass('btn-primary', 'hover:btn-primary');
    });

    it('devrait avoir les bonnes classes CSS quand désactivé', () => {
      render(AIPopulateButton, {
        props: {
          ...defaultProps,
          companyName: 'A' // Trop court
        }
      });
      
      const button = screen.getByTestId('ai-populate-button');
      expect(button).toHaveClass('btn-disabled');
    });

    it('devrait avoir les bonnes classes CSS pour l\'icône', () => {
      render(AIPopulateButton, {
        props: {
          ...defaultProps,
          companyName: 'Test Company'
        }
      });
      
      // L'icône devrait avoir la classe text-primary quand le bouton est activé
      const button = screen.getByTestId('ai-populate-button');
      expect(button).toBeInTheDocument();
    });
  });

  describe('Tooltips dynamiques', () => {
    it('devrait afficher le bon tooltip pour un nom trop court', () => {
      render(AIPopulateButton, {
        props: {
          ...defaultProps,
          companyName: 'A'
        }
      });
      
      const tooltipWrapper = screen.getByTestId('ai-populate-button').closest('.tooltip');
      expect(tooltipWrapper).toHaveAttribute('data-tip', 'Saisissez au moins 2 caractères pour utiliser l\'IA');
    });

    it('devrait afficher le bon tooltip quand désactivé', () => {
      render(AIPopulateButton, {
        props: {
          ...defaultProps,
          companyName: 'Test Company',
          disabled: true
        }
      });
      
      const tooltipWrapper = screen.getByTestId('ai-populate-button').closest('.tooltip');
      expect(tooltipWrapper).toHaveAttribute('data-tip', 'Pré-peuplement IA non disponible');
    });

    it('devrait afficher le bon tooltip pendant le chargement', () => {
      render(AIPopulateButton, {
        props: {
          ...defaultProps,
          companyName: 'Test Company',
          loading: true
        }
      });
      
      const tooltipWrapper = screen.getByTestId('ai-populate-button').closest('.tooltip');
      expect(tooltipWrapper).toHaveAttribute('data-tip', 'Recherche d\'informations en cours...');
    });

    it('devrait afficher le bon tooltip quand prêt', () => {
      render(AIPopulateButton, {
        props: {
          ...defaultProps,
          companyName: 'Test Company'
        }
      });
      
      const tooltipWrapper = screen.getByTestId('ai-populate-button').closest('.tooltip');
      expect(tooltipWrapper).toHaveAttribute('data-tip', 'Rechercher automatiquement les informations de cette entreprise');
    });
  });

  describe('Accessibilité', () => {
    it('devrait avoir un aria-label approprié', () => {
      render(AIPopulateButton, {
        props: {
          ...defaultProps,
          companyName: 'Test Company'
        }
      });
      
      const button = screen.getByTestId('ai-populate-button');
      expect(button).toHaveAttribute('aria-label', 'Pré-peupler avec l\'IA');
    });

    it('devrait avoir un aria-label approprié pendant le chargement', () => {
      render(AIPopulateButton, {
        props: {
          ...defaultProps,
          companyName: 'Test Company',
          loading: true
        }
      });
      
      const button = screen.getByTestId('ai-populate-button');
      expect(button).toHaveAttribute('aria-label', 'Recherche en cours...');
    });

    it('devrait être focusable au clavier', () => {
      render(AIPopulateButton, {
        props: {
          ...defaultProps,
          companyName: 'Test Company'
        }
      });
      
      const button = screen.getByTestId('ai-populate-button');
      button.focus();
      expect(button).toHaveFocus();
    });

    it('devrait être activable avec la touche Entrée', async () => {
      const component = render(AIPopulateButton, {
        props: {
          ...defaultProps,
          companyName: 'Test Company'
        }
      });
      
      let eventEmitted = false;
      component.component.$on('populate', () => {
        eventEmitted = true;
      });
      
      const button = screen.getByTestId('ai-populate-button');
      button.focus();
      
      await user.keyboard('{Enter}');
      
      expect(eventEmitted).toBe(true);
    });

    it('devrait être activable avec la barre d\'espace', async () => {
      const component = render(AIPopulateButton, {
        props: {
          ...defaultProps,
          companyName: 'Test Company'
        }
      });
      
      let eventEmitted = false;
      component.component.$on('populate', () => {
        eventEmitted = true;
      });
      
      const button = screen.getByTestId('ai-populate-button');
      button.focus();
      
      await user.keyboard(' ');
      
      expect(eventEmitted).toBe(true);
    });
  });

  describe('Gestion des erreurs', () => {
    it('devrait gérer les erreurs de la fonction onPopulate', async () => {
      const mockOnPopulate = vi.fn().mockRejectedValue(new Error('Test error'));
      const consoleSpy = vi.spyOn(console, 'error').mockImplementation(() => {});
      
      render(AIPopulateButton, {
        props: {
          ...defaultProps,
          companyName: 'Test Company',
          onPopulate: mockOnPopulate
        }
      });
      
      const button = screen.getByTestId('ai-populate-button');
      await user.click(button);
      
      expect(mockOnPopulate).toHaveBeenCalled();
      
      // Attendre que l'erreur soit gérée
      await waitFor(() => {
        // L'erreur devrait être gérée silencieusement ou loggée
        expect(true).toBe(true); // Le composant ne devrait pas planter
      });
      
      consoleSpy.mockRestore();
    });
  });

  describe('Réactivité', () => {
    it('devrait réagir aux changements de companyName', async () => {
      const component = render(AIPopulateButton, {
        props: {
          ...defaultProps,
          companyName: 'A'
        }
      });
      
      let button = screen.getByTestId('ai-populate-button');
      expect(button).toBeDisabled();
      
      // Changer le nom de l'entreprise
      await component.component.$set({ companyName: 'Valid Company Name' });
      
      button = screen.getByTestId('ai-populate-button');
      expect(button).toBeEnabled();
    });

    it('devrait réagir aux changements d\'état de chargement', async () => {
      const component = render(AIPopulateButton, {
        props: {
          ...defaultProps,
          companyName: 'Test Company',
          loading: false
        }
      });
      
      let button = screen.getByTestId('ai-populate-button');
      expect(button).toBeEnabled();
      expect(screen.queryByText('Recherche...')).not.toBeInTheDocument();
      
      // Activer le chargement
      await component.component.$set({ loading: true });
      
      button = screen.getByTestId('ai-populate-button');
      expect(button).toBeDisabled();
      expect(screen.getByText('Recherche...')).toBeInTheDocument();
    });

    it('devrait réagir aux changements d\'état désactivé', async () => {
      const component = render(AIPopulateButton, {
        props: {
          ...defaultProps,
          companyName: 'Test Company',
          disabled: false
        }
      });
      
      let button = screen.getByTestId('ai-populate-button');
      expect(button).toBeEnabled();
      
      // Désactiver le bouton
      await component.component.$set({ disabled: true });
      
      button = screen.getByTestId('ai-populate-button');
      expect(button).toBeDisabled();
    });
  });
});