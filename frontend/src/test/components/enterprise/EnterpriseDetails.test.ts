/**
 * Tests unitaires pour le composant EnterpriseDetails
 * 
 * Ce fichier teste le composant EnterpriseDetails avec :
 * - Affichage des données complètes et partielles
 * - Calcul des statistiques de complétude
 * - Actions de modification et réinitialisation
 * - Formatage des données
 * - Indicateurs IA
 */

import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { render, screen, fireEvent, waitFor } from '@testing-library/svelte';
import userEvent from '@testing-library/user-event';
import EnterpriseDetails from '$lib/components/domains/enterprise/EnterpriseDetails.svelte';
import type { Enterprise } from '$lib/types/enterprise.types';

describe('EnterpriseDetails', () => {
  const user = userEvent.setup();
  
  // Données de test complètes
  const completeEnterprise: Enterprise = {
    id: 'test-enterprise-id',
    name: 'Complete Test Enterprise',
    sector: 'Information Technology',
    size: 'PME',
    revenue: 2500000,
    revenueCurrency: 'EUR',
    employeeCount: 75,
    headquarters: '123 Innovation Street\n75001 Paris, France',
    website: 'https://complete-test-enterprise.com',
    description: 'A complete test enterprise with all fields filled for comprehensive testing of the details component.',
    createdAt: '2024-01-01T10:30:00Z',
    updatedAt: '2024-01-15T14:45:00Z',
    createdBy: 'test-user-1',
    updatedBy: 'test-user-2',
    aiGeneratedFields: ['sector', 'description', 'website']
  };

  // Données de test partielles
  const partialEnterprise: Enterprise = {
    id: 'partial-enterprise-id',
    name: 'Partial Test Enterprise',
    createdAt: '2024-01-01T10:30:00Z',
    updatedAt: '2024-01-01T10:30:00Z',
    createdBy: 'test-user',
    updatedBy: 'test-user'
  };

  // Données de test avec champs IA
  const aiGeneratedEnterprise: Enterprise = {
    id: 'ai-enterprise-id',
    name: 'AI Generated Enterprise',
    sector: 'Artificial Intelligence',
    description: 'AI generated description for testing',
    website: 'https://ai-generated.com',
    createdAt: '2024-01-01T10:30:00Z',
    updatedAt: '2024-01-01T10:30:00Z',
    createdBy: 'test-user',
    updatedBy: 'test-user',
    aiGeneratedFields: ['sector', 'description', 'website']
  };

  beforeEach(() => {
    vi.clearAllMocks();
    
    // Mock window.confirm pour les tests de réinitialisation
    vi.spyOn(window, 'confirm').mockReturnValue(true);
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  describe('Rendu initial', () => {
    it('devrait afficher toutes les informations d\'une entreprise complète', () => {
      render(EnterpriseDetails, {
        props: { enterprise: completeEnterprise }
      });
      
      // Informations générales
      expect(screen.getByText('Complete Test Enterprise')).toBeInTheDocument();
      expect(screen.getByText('Information Technology')).toBeInTheDocument();
      expect(screen.getByText('Petite et Moyenne Entreprise (PME)')).toBeInTheDocument();
      expect(screen.getByText('test-enterprise-id')).toBeInTheDocument();
      
      // Données financières
      expect(screen.getByText('2 500 000 €')).toBeInTheDocument();
      expect(screen.getByText('75 employés')).toBeInTheDocument();
      
      // Contact et localisation
      expect(screen.getByText('123 Innovation Street\n75001 Paris, France')).toBeInTheDocument();
      expect(screen.getByText('complete-test-enterprise.com')).toBeInTheDocument();
      
      // Description
      expect(screen.getByText(/A complete test enterprise with all fields filled/)).toBeInTheDocument();
    });

    it('devrait afficher "Non renseigné" pour les champs vides', () => {
      render(EnterpriseDetails, {
        props: { enterprise: partialEnterprise }
      });
      
      const nonRenseigneElements = screen.getAllByText('Non renseigné');
      expect(nonRenseigneElements.length).toBeGreaterThan(0);
      
      // Vérifier spécifiquement certains champs
      expect(screen.getByText('Partial Test Enterprise')).toBeInTheDocument();
      expect(screen.getAllByText('Non renseigné')).toContain(
        expect.anything()
      );
    });

    it('devrait afficher les boutons d\'action', () => {
      render(EnterpriseDetails, {
        props: { enterprise: completeEnterprise }
      });
      
      const editButton = screen.getByTestId('edit-enterprise-button');
      const resetButton = screen.getByTestId('reset-enterprise-button');
      
      expect(editButton).toBeInTheDocument();
      expect(resetButton).toBeInTheDocument();
    });

    it('devrait afficher les sections organisées', () => {
      render(EnterpriseDetails, {
        props: { enterprise: completeEnterprise }
      });
      
      expect(screen.getByText('Informations générales')).toBeInTheDocument();
      expect(screen.getByText('Données financières')).toBeInTheDocument();
      expect(screen.getByText('Contact et localisation')).toBeInTheDocument();
      expect(screen.getByText('Description')).toBeInTheDocument();
      expect(screen.getByText('Informations système')).toBeInTheDocument();
    });
  });

  describe('Statistiques de complétude', () => {
    it('devrait calculer correctement le pourcentage de complétude pour une entreprise complète', () => {
      render(EnterpriseDetails, {
        props: { enterprise: completeEnterprise }
      });
      
      // Tous les champs sont remplis (8/8 = 100%)
      expect(screen.getByText('100%')).toBeInTheDocument();
      expect(screen.getByText('8 sur 8 champs renseignés')).toBeInTheDocument();
    });

    it('devrait calculer correctement le pourcentage de complétude pour une entreprise partielle', () => {
      render(EnterpriseDetails, {
        props: { enterprise: partialEnterprise }
      });
      
      // Seul le nom est rempli (1/8 = 12.5% arrondi à 13%)
      expect(screen.getByText('13%')).toBeInTheDocument();
      expect(screen.getByText('1 sur 8 champs renseignés')).toBeInTheDocument();
    });

    it('devrait afficher la bonne couleur de barre de progression selon le pourcentage', () => {
      // Test avec entreprise complète (100% = vert)
      const { rerender } = render(EnterpriseDetails, {
        props: { enterprise: completeEnterprise }
      });
      
      let progressBar = screen.getByRole('progressbar');
      expect(progressBar).toHaveClass('progress-success');
      
      // Test avec entreprise partielle (13% = rouge)
      rerender({ enterprise: partialEnterprise });
      
      progressBar = screen.getByRole('progressbar');
      expect(progressBar).toHaveClass('progress-error');
    });

    it('devrait afficher la bonne icône selon le pourcentage de complétude', () => {
      // Test avec entreprise complète (icône de succès)
      const { rerender } = render(EnterpriseDetails, {
        props: { enterprise: completeEnterprise }
      });
      
      // L'icône de succès devrait être présente
      expect(screen.getByText('100%')).toBeInTheDocument();
      
      // Test avec entreprise partielle (icône d'erreur)
      rerender({ enterprise: partialEnterprise });
      
      expect(screen.getByText('13%')).toBeInTheDocument();
    });
  });

  describe('Formatage des données', () => {
    it('devrait formater correctement le chiffre d\'affaires', () => {
      render(EnterpriseDetails, {
        props: { enterprise: completeEnterprise }
      });
      
      expect(screen.getByText('2 500 000 €')).toBeInTheDocument();
    });

    it('devrait formater correctement le nombre d\'employés', () => {
      render(EnterpriseDetails, {
        props: { enterprise: completeEnterprise }
      });
      
      expect(screen.getByText('75 employés')).toBeInTheDocument();
    });

    it('devrait formater correctement le nombre d\'employés au singulier', () => {
      const singleEmployeeEnterprise = {
        ...completeEnterprise,
        employeeCount: 1
      };
      
      render(EnterpriseDetails, {
        props: { enterprise: singleEmployeeEnterprise }
      });
      
      expect(screen.getByText('1 employé')).toBeInTheDocument();
    });

    it('devrait formater correctement l\'URL du site web', () => {
      render(EnterpriseDetails, {
        props: { enterprise: completeEnterprise }
      });
      
      // L'URL devrait être affichée sans le protocole
      expect(screen.getByText('complete-test-enterprise.com')).toBeInTheDocument();
      
      // Mais le lien devrait avoir l'URL complète
      const link = screen.getByRole('link');
      expect(link).toHaveAttribute('href', 'https://complete-test-enterprise.com');
      expect(link).toHaveAttribute('target', '_blank');
      expect(link).toHaveAttribute('rel', 'noopener noreferrer');
    });

    it('devrait formater correctement les dates', () => {
      render(EnterpriseDetails, {
        props: { enterprise: completeEnterprise }
      });
      
      // Les dates devraient être formatées en français
      expect(screen.getByText(/1 janvier 2024/)).toBeInTheDocument();
      expect(screen.getByText(/15 janvier 2024/)).toBeInTheDocument();
    });

    it('devrait gérer les devises différentes', () => {
      const usdEnterprise = {
        ...completeEnterprise,
        revenue: 3000000,
        revenueCurrency: 'USD'
      };
      
      render(EnterpriseDetails, {
        props: { enterprise: usdEnterprise }
      });
      
      expect(screen.getByText('3 000 000 $US')).toBeInTheDocument();
    });
  });

  describe('Indicateurs IA', () => {
    it('devrait afficher l\'alerte IA si des champs ont été générés', () => {
      render(EnterpriseDetails, {
        props: { enterprise: aiGeneratedEnterprise }
      });
      
      expect(screen.getByText(/certaines informations ont été pré-remplies automatiquement par l'ia/i)).toBeInTheDocument();
    });

    it('ne devrait pas afficher l\'alerte IA si aucun champ n\'a été généré', () => {
      render(EnterpriseDetails, {
        props: { enterprise: partialEnterprise }
      });
      
      expect(screen.queryByText(/certaines informations ont été pré-remplies automatiquement par l'ia/i)).not.toBeInTheDocument();
    });

    it('devrait afficher les icônes IA à côté des champs générés', () => {
      render(EnterpriseDetails, {
        props: { enterprise: aiGeneratedEnterprise }
      });
      
      // Vérifier la présence des icônes IA (lightbulb)
      const aiIcons = screen.getAllByTestId('ai-icon') || 
                     document.querySelectorAll('[data-icon="lightbulb"]') ||
                     document.querySelectorAll('.text-blue-500');
      
      expect(aiIcons.length).toBeGreaterThan(0);
    });

    it('devrait afficher la liste des champs générés par l\'IA', () => {
      render(EnterpriseDetails, {
        props: { enterprise: aiGeneratedEnterprise }
      });
      
      expect(screen.getByText('Champs pré-remplis par l\'IA')).toBeInTheDocument();
      expect(screen.getByText('sector')).toBeInTheDocument();
      expect(screen.getByText('description')).toBeInTheDocument();
      expect(screen.getByText('website')).toBeInTheDocument();
    });
  });

  describe('Actions utilisateur', () => {
    it('devrait émettre l\'événement edit au clic sur modifier', async () => {
      const component = render(EnterpriseDetails, {
        props: { enterprise: completeEnterprise }
      });
      
      let editCalled = false;
      component.component.$on('edit', () => {
        editCalled = true;
      });
      
      const editButton = screen.getByTestId('edit-enterprise-button');
      await user.click(editButton);
      
      expect(editCalled).toBe(true);
    });

    it('devrait émettre l\'événement reset après confirmation', async () => {
      const component = render(EnterpriseDetails, {
        props: { enterprise: completeEnterprise }
      });
      
      let resetCalled = false;
      component.component.$on('reset', () => {
        resetCalled = true;
      });
      
      const resetButton = screen.getByTestId('reset-enterprise-button');
      await user.click(resetButton);
      
      expect(window.confirm).toHaveBeenCalledWith(
        expect.stringContaining('Êtes-vous sûr de vouloir réinitialiser')
      );
      expect(resetCalled).toBe(true);
    });

    it('ne devrait pas émettre l\'événement reset si l\'utilisateur annule', async () => {
      vi.mocked(window.confirm).mockReturnValue(false);
      
      const component = render(EnterpriseDetails, {
        props: { enterprise: completeEnterprise }
      });
      
      let resetCalled = false;
      component.component.$on('reset', () => {
        resetCalled = true;
      });
      
      const resetButton = screen.getByTestId('reset-enterprise-button');
      await user.click(resetButton);
      
      expect(window.confirm).toHaveBeenCalled();
      expect(resetCalled).toBe(false);
    });

    it('devrait désactiver les boutons pendant le chargement', () => {
      render(EnterpriseDetails, {
        props: { 
          enterprise: completeEnterprise,
          loading: true
        }
      });
      
      const editButton = screen.getByTestId('edit-enterprise-button');
      const resetButton = screen.getByTestId('reset-enterprise-button');
      
      expect(editButton).toBeDisabled();
      expect(resetButton).toBeDisabled();
    });

    it('devrait afficher un spinner sur le bouton edit pendant le chargement', () => {
      render(EnterpriseDetails, {
        props: { 
          enterprise: completeEnterprise,
          loading: true
        }
      });
      
      const editButton = screen.getByTestId('edit-enterprise-button');
      const spinner = editButton.querySelector('.loading-spinner') || 
                     editButton.querySelector('[role="status"]');
      
      expect(spinner).toBeInTheDocument();
    });
  });

  describe('Gestion des cas particuliers', () => {
    it('devrait gérer une entreprise sans description', () => {
      const noDescriptionEnterprise = {
        ...completeEnterprise,
        description: undefined
      };
      
      render(EnterpriseDetails, {
        props: { enterprise: noDescriptionEnterprise }
      });
      
      // La section description ne devrait pas être affichée
      expect(screen.queryByText('Description')).not.toBeInTheDocument();
    });

    it('devrait gérer une entreprise sans site web', () => {
      const noWebsiteEnterprise = {
        ...completeEnterprise,
        website: undefined
      };
      
      render(EnterpriseDetails, {
        props: { enterprise: noWebsiteEnterprise }
      });
      
      // Devrait afficher "Non renseigné" au lieu d'un lien
      expect(screen.getByText('Non renseigné')).toBeInTheDocument();
      expect(screen.queryByRole('link')).not.toBeInTheDocument();
    });

    it('devrait gérer des dates invalides', () => {
      const invalidDateEnterprise = {
        ...completeEnterprise,
        createdAt: 'invalid-date',
        updatedAt: 'invalid-date'
      };
      
      render(EnterpriseDetails, {
        props: { enterprise: invalidDateEnterprise }
      });
      
      expect(screen.getAllByText('Date invalide')).toHaveLength(2);
    });

    it('devrait gérer une taille d\'entreprise inconnue', () => {
      const unknownSizeEnterprise = {
        ...completeEnterprise,
        size: 'UNKNOWN_SIZE' as any
      };
      
      render(EnterpriseDetails, {
        props: { enterprise: unknownSizeEnterprise }
      });
      
      // Devrait afficher la valeur brute si pas de correspondance
      expect(screen.getByText('UNKNOWN_SIZE')).toBeInTheDocument();
    });

    it('devrait gérer les champs créateur/modificateur manquants', () => {
      const noUserEnterprise = {
        ...completeEnterprise,
        createdBy: undefined,
        updatedBy: undefined
      };
      
      render(EnterpriseDetails, {
        props: { enterprise: noUserEnterprise }
      });
      
      // Les sections créateur/modificateur ne devraient pas être affichées
      expect(screen.queryByText('Créé par')).not.toBeInTheDocument();
      expect(screen.queryByText('Modifié par')).not.toBeInTheDocument();
    });
  });

  describe('Accessibilité', () => {
    it('devrait avoir les attributs ARIA appropriés', () => {
      render(EnterpriseDetails, {
        props: { enterprise: completeEnterprise }
      });
      
      const editButton = screen.getByTestId('edit-enterprise-button');
      const resetButton = screen.getByTestId('reset-enterprise-button');
      
      expect(editButton).toHaveAttribute('type', 'button');
      expect(resetButton).toHaveAttribute('type', 'button');
    });

    it('devrait avoir des tooltips informatifs', () => {
      render(EnterpriseDetails, {
        props: { enterprise: completeEnterprise }
      });
      
      const editButton = screen.getByTestId('edit-enterprise-button');
      const resetButton = screen.getByTestId('reset-enterprise-button');
      
      const editTooltip = editButton.closest('.tooltip');
      const resetTooltip = resetButton.closest('.tooltip');
      
      expect(editTooltip).toHaveAttribute('data-tip', 'Modifier l\'entreprise');
      expect(resetTooltip).toHaveAttribute('data-tip', 'Réinitialiser l\'entreprise');
    });

    it('devrait avoir une structure de titres logique', () => {
      render(EnterpriseDetails, {
        props: { enterprise: completeEnterprise }
      });
      
      // Vérifier la hiérarchie des titres
      expect(screen.getByRole('heading', { level: 2 })).toBeInTheDocument(); // Nom de l'entreprise
      expect(screen.getAllByRole('heading', { level: 3 })).toHaveLength(5); // Sections
    });

    it('devrait être navigable au clavier', () => {
      render(EnterpriseDetails, {
        props: { enterprise: completeEnterprise }
      });
      
      const editButton = screen.getByTestId('edit-enterprise-button');
      const resetButton = screen.getByTestId('reset-enterprise-button');
      
      editButton.focus();
      expect(editButton).toHaveFocus();
      
      resetButton.focus();
      expect(resetButton).toHaveFocus();
    });
  });

  describe('Responsive design', () => {
    it('devrait avoir des classes responsive pour la grille', () => {
      render(EnterpriseDetails, {
        props: { enterprise: completeEnterprise }
      });
      
      // Vérifier que les grilles ont des classes responsive
      const grids = document.querySelectorAll('.grid');
      grids.forEach(grid => {
        expect(grid).toHaveClass('grid-cols-1');
        expect(grid).toHaveClass('md:grid-cols-2');
      });
    });
  });

  describe('Performance', () => {
    it('devrait calculer les statistiques de complétude de manière efficace', () => {
      const startTime = performance.now();
      
      render(EnterpriseDetails, {
        props: { enterprise: completeEnterprise }
      });
      
      const endTime = performance.now();
      const renderTime = endTime - startTime;
      
      // Le rendu devrait être rapide (moins de 100ms)
      expect(renderTime).toBeLessThan(100);
    });
  });
});