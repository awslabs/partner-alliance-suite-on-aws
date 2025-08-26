import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { render, screen, fireEvent, waitFor } from '@testing-library/svelte';
import '@testing-library/jest-dom';
import { goto } from '$app/navigation';
import { page } from '$app/stores';
import { get } from 'svelte/store';
import CVPPage from './+page.svelte';
import { selectedCVP, cvpActions, cvpStore } from '$lib/stores/cvp';
import { workingBackwardsActions, workingBackwardsStore } from '$lib/stores/working-backwards';
import { packagedOfferingsService } from '$lib/services/packaged-offerings.service';
import { checkWorkingBackwardsCompleteness, validateCVPNarrativePrerequisites } from '$lib/utils/cvp-helpers';
import type { CVP, WorkingBackwardsAnalysis, PackagedOffering } from '$lib/types/domains.types';

// Mock des dépendances
vi.mock('$app/navigation');
vi.mock('$app/stores');
vi.mock('$lib/stores/cvp');
vi.mock('$lib/stores/working-backwards');
vi.mock('$lib/services/packaged-offerings.service');
vi.mock('$lib/utils/cvp-helpers');
vi.mock('$lib/components/domains/cvp/CVPCard.svelte', () => ({
  default: vi.fn(() => ({ $: {} }))
}));
vi.mock('$lib/components/domains/working-backwards/WorkingBackwards.svelte', () => ({
  default: vi.fn(() => ({ $: {} }))
}));
vi.mock('$lib/components/narrative/NarrativeBlock.svelte', () => ({
  default: vi.fn(() => ({ $: {} }))
}));

describe('CVP Page - Narrative Integration Tests', () => {
  const mockCVP: CVP = {
    id: 'cvp-123',
    title: 'Test CVP',
    status: 'active',
    packagedOfferingId: 'offering-123',
    createdAt: '2024-01-01T00:00:00Z',
    updatedAt: '2024-01-01T00:00:00Z',
    createdBy: 'user-123'
  };

  const mockWorkingBackwardsComplete: WorkingBackwardsAnalysis = {
    id: 'wb-123',
    cvpId: 'cvp-123',
    title: 'Test Working Backwards',
    postIts: [
      { 
        id: '1', 
        analysisId: 'wb-complete',
        question: 'customer' as any, 
        content: 'Enterprise customers with cloud migration needs', 
        votes: 0,
        position: { x: 0, y: 0 },
        connections: [],
        connectionsRight: [],
        connectionsLeft: [],
        stackChildren: [],
        stackOrder: 0,
        createdAt: '2024-01-01T00:00:00Z',
        updatedAt: '2024-01-01T00:00:00Z',
        createdBy: 'test-user'
      },
      { 
        id: '2', 
        analysisId: 'wb-complete',
        question: 'problem' as any, 
        content: 'Complex migration processes taking too long', 
        votes: 0,
        position: { x: 0, y: 0 },
        connections: [],
        connectionsRight: [],
        connectionsLeft: [],
        stackChildren: [],
        stackOrder: 0,
        createdAt: '2024-01-01T00:00:00Z',
        updatedAt: '2024-01-01T00:00:00Z',
        createdBy: 'test-user'
      },
      { 
        id: '3', 
        analysisId: 'wb-complete',
        question: 'big_idea' as any, 
        content: 'Automated migration platform with AI assistance', 
        votes: 0,
        position: { x: 0, y: 0 },
        connections: [],
        connectionsRight: [],
        connectionsLeft: [],
        stackChildren: [],
        stackOrder: 0,
        createdAt: '2024-01-01T00:00:00Z',
        updatedAt: '2024-01-01T00:00:00Z',
        createdBy: 'test-user'
      },
      { 
        id: '4', 
        analysisId: 'wb-complete',
        question: 'validation' as any, 
        content: 'AWS Migration Hub with custom automation', 
        votes: 0,
        position: { x: 0, y: 0 },
        connections: [],
        connectionsRight: [],
        connectionsLeft: [],
        stackChildren: [],
        stackOrder: 0,
        createdAt: '2024-01-01T00:00:00Z',
        updatedAt: '2024-01-01T00:00:00Z',
        createdBy: 'test-user'
      },
      { 
        id: '5', 
        analysisId: 'wb-complete',
        question: 'experience' as any, 
        content: 'Reduce migration time by 70%', 
        votes: 0,
        position: { x: 0, y: 0 },
        connections: [],
        connectionsRight: [],
        connectionsLeft: [],
        stackChildren: [],
        stackOrder: 0,
        createdAt: '2024-01-01T00:00:00Z',
        updatedAt: '2024-01-01T00:00:00Z',
        createdBy: 'test-user'
      }
    ],
    connections: [],
    currentStep: 'customer',
    isCompleted: true,
    createdAt: '2024-01-01T00:00:00Z',
    updatedAt: '2024-01-01T00:00:00Z',
    createdBy: 'user-123'
  };

  const mockWorkingBackwardsIncomplete: WorkingBackwardsAnalysis = {
    id: 'wb-124',
    cvpId: 'cvp-123',
    title: 'Incomplete Working Backwards',
    postIts: [
      { 
        id: '1', 
        analysisId: 'wb-incomplete',
        question: 'customer' as any, 
        content: 'Test', 
        votes: 0,
        position: { x: 0, y: 0 },
        connections: [],
        connectionsRight: [],
        connectionsLeft: [],
        stackChildren: [],
        stackOrder: 0,
        createdAt: '2024-01-01T00:00:00Z',
        updatedAt: '2024-01-01T00:00:00Z',
        createdBy: 'test-user'
      }
    ],
    connections: [],
    currentStep: 'customer',
    isCompleted: false,
    createdAt: '2024-01-01T00:00:00Z',
    updatedAt: '2024-01-01T00:00:00Z',
    createdBy: 'user-123'
  };

  const mockPackagedOffering: PackagedOffering = {
    id: 'offering-123',
    name: 'Cloud Migration Accelerator',
    description: 'Complete migration solution',
    status: 'active',
    services: ['AWS Migration Hub', 'Database Migration Service'],
    benefits: ['Faster migration', 'Reduced risk'],
    version: '1.0',
    category: 'Migration',
    features: ['AI-powered automation', 'Zero downtime'],
    prerequisites: ['AWS Account'],
    targetAudience: ['Enterprise customers'],
    tags: ['migration', 'ai'],
    customerReferenceIds: ['ref-1'],
    deliverables: ['Migration Plan'],
    duration: { min: 3, max: 6, unit: 'months' },
    pricing: { model: 'custom', description: 'Contact for pricing' },
    createdAt: '2024-01-01T00:00:00Z',
    updatedAt: '2024-01-01T00:00:00Z',
    createdBy: 'user-123'
  };

  beforeEach(() => {
    // Reset all mocks
    vi.clearAllMocks();
    
    // Mock page store
    vi.mocked(page).subscribe = vi.fn((callback) => {
      callback({ params: { id: 'cvp-123' } } as any);
      return () => {};
    });
    
    // Mock stores
    vi.mocked(selectedCVP).subscribe = vi.fn((callback) => {
      callback(mockCVP);
      return () => {};
    });
    
    vi.mocked(cvpStore).subscribe = vi.fn((callback) => {
      callback({ 
        items: [mockCVP], 
        pagination: { page: 1, limit: 10, total: 1, totalPages: 1 },
        filters: { search: '', status: '' },
        error: null, 
        loading: false 
      });
      return () => {};
    });
    
    vi.mocked(workingBackwardsStore).subscribe = vi.fn((callback) => {
      callback({ 
        currentAnalysis: mockWorkingBackwardsComplete,
        loadedCvpId: 'cvp-123',
        postIts: mockWorkingBackwardsComplete.postIts,
        editMode: false,
        currentStep: 'customer',
        selectedPostIt: null,
        loading: false,
        error: null
      });
      return () => {};
    });

    // Mock actions
    vi.mocked(cvpActions).loadCVP = vi.fn();
    vi.mocked(workingBackwardsActions).loadAnalysisByCvpId = vi.fn();
    
    // Mock services
    vi.mocked(packagedOfferingsService.getPackagedOffering).mockResolvedValue({
      success: true,
      data: mockPackagedOffering,
      timestamp: '2024-01-01T00:00:00Z'
    });
    
    // Mock helper functions
    vi.mocked(checkWorkingBackwardsCompleteness).mockReturnValue(true);
    vi.mocked(validateCVPNarrativePrerequisites).mockReturnValue({
      isValid: true,
      errors: []
    });
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  describe('Conditional Display Tests', () => {
    it('should show narrative section when Working Backwards data is complete', async () => {
      vi.mocked(checkWorkingBackwardsCompleteness).mockReturnValue(true);
      
      render(CVPPage);
      
      await waitFor(() => {
        expect(screen.getByText('Narrative CVP')).toBeInTheDocument();
        expect(screen.getByText('Document de synthèse basé sur l\'analyse Working Backwards')).toBeInTheDocument();
      });
      
      // Vérifier que le NarrativeBlock est présent
      expect(screen.queryByText('Narrative non disponible')).not.toBeInTheDocument();
    });

    it('should show placeholder when Working Backwards data is incomplete', async () => {
      vi.mocked(checkWorkingBackwardsCompleteness).mockReturnValue(false);
      vi.mocked(validateCVPNarrativePrerequisites).mockReturnValue({
        isValid: false,
        errors: ['L\'analyse Working Backwards doit contenir au moins 3 questions avec du contenu substantiel']
      });
      
      render(CVPPage);
      
      await waitFor(() => {
        expect(screen.getByText('Narrative non disponible')).toBeInTheDocument();
        expect(screen.getByText('Complétez d\'abord l\'analyse Working Backwards')).toBeInTheDocument();
      });
      
      // Vérifier que les erreurs sont affichées
      expect(screen.getByText('L\'analyse Working Backwards doit contenir au moins 3 questions avec du contenu substantiel')).toBeInTheDocument();
    });

    it('should show different states based on data availability', async () => {
      // Test avec CVP disponible mais pas de Working Backwards
      vi.mocked(workingBackwardsStore).subscribe = vi.fn((callback) => {
        callback({ 
          currentAnalysis: null,
          loadedCvpId: null,
          postIts: [],
          editMode: false,
          currentStep: 'customer',
          selectedPostIt: null,
          loading: false,
          error: null
        });
        return () => {};
      });
      
      vi.mocked(checkWorkingBackwardsCompleteness).mockReturnValue(false);
      
      render(CVPPage);
      
      await waitFor(() => {
        expect(screen.getByText('Analyse Working Backwards manquante')).toBeInTheDocument();
        expect(screen.getByText('CVP disponible')).toBeInTheDocument();
      });
    });

    it('should show packaged offering status correctly', async () => {
      render(CVPPage);
      
      await waitFor(() => {
        expect(screen.getByText('Offre packagée associée')).toBeInTheDocument();
      });
      
      // Test sans offre packagée
      vi.mocked(packagedOfferingsService.getPackagedOffering).mockResolvedValue({
        success: false,
        data: null as any,
        timestamp: '2024-01-01T00:00:00Z'
      });
      
      const { rerender } = render(CVPPage);
      rerender({});
      
      await waitFor(() => {
        expect(screen.getByText('Offre packagée optionnelle')).toBeInTheDocument();
      });
    });
  });

  describe('NarrativeBlock Props Tests', () => {
    it('should pass correct props to NarrativeBlock', async () => {
      const NarrativeBlockMock = vi.fn(() => ({ $: {} }));
      vi.doMock('$lib/components/narrative/NarrativeBlock.svelte', () => ({
        default: NarrativeBlockMock
      }));
      
      render(CVPPage);
      
      await waitFor(() => {
        expect(NarrativeBlockMock).toHaveBeenCalledWith(
          expect.objectContaining({
            sourceType: 'cvp',
            sourceId: 'cvp-123',
            sourceName: 'Test CVP'
          }),
          expect.any(Object)
        );
      });
    });

    it('should handle narrative generation callback', async () => {
      const mockNarrative = {
        id: 'narrative-123',
        version: 1,
        content: 'Generated narrative content',
        isGenerated: true,
        createdAt: '2024-01-01T00:00:00Z',
        updatedAt: '2024-01-01T00:00:00Z',
        createdBy: 'user-123'
      };
      
      render(CVPPage);
      
      // Simuler la génération d'un narrative
      const narrativeBlock = screen.getByTestId('narrative-block');
      if (narrativeBlock) {
        fireEvent(narrativeBlock, new CustomEvent('narrativeGenerated', { 
          detail: mockNarrative 
        }));
      }
      
      // Vérifier que le callback est appelé (via les logs)
      expect(vi.mocked(console.log)).toHaveBeenCalledWith(
        expect.stringContaining('Narrative CVP généré avec succès')
      );
    });

    it('should handle narrative deletion callback', async () => {
      render(CVPPage);
      
      // Simuler la suppression d'un narrative
      const narrativeBlock = screen.getByTestId('narrative-block');
      if (narrativeBlock) {
        fireEvent(narrativeBlock, new CustomEvent('narrativeDeleted'));
      }
      
      // Vérifier que le callback est appelé (via les logs)
      expect(vi.mocked(console.log)).toHaveBeenCalledWith(
        expect.stringContaining('Narrative CVP supprimé avec succès')
      );
    });
  });

  describe('Visual Consistency Tests', () => {
    it('should have consistent styling with other sections', async () => {
      render(CVPPage);
      
      await waitFor(() => {
        const narrativeSection = screen.getByText('Narrative CVP').closest('.bg-white');
        const workingBackwardsSection = screen.getByText('Analyse Working Backwards').closest('.bg-white');
        
        // Vérifier que les sections ont les mêmes classes de base
        expect(narrativeSection).toHaveClass('rounded-lg', 'shadow-sm', 'border', 'border-gray-200', 'p-6');
        expect(workingBackwardsSection).toHaveClass('rounded-lg', 'shadow-sm', 'border', 'border-gray-200', 'p-6');
      });
    });

    it('should position narrative section after Working Backwards section', async () => {
      render(CVPPage);
      
      await waitFor(() => {
        const workingBackwardsSection = screen.getByText('Analyse Working Backwards').closest('.bg-white');
        const narrativeSection = screen.getByText('Narrative CVP').closest('.bg-white');
        
        // Vérifier l'ordre dans le DOM
        const sections = screen.getAllByText(/Analyse Working Backwards|Narrative CVP/);
        expect(sections[0]).toHaveTextContent('Analyse Working Backwards');
        expect(sections[1]).toHaveTextContent('Narrative CVP');
      });
    });

    it('should have proper header structure', async () => {
      render(CVPPage);
      
      await waitFor(() => {
        const narrativeTitle = screen.getByText('Narrative CVP');
        const narrativeDescription = screen.getByText('Document de synthèse basé sur l\'analyse Working Backwards');
        
        expect(narrativeTitle).toHaveClass('text-xl', 'font-semibold', 'text-gray-900');
        expect(narrativeDescription).toHaveClass('text-gray-600', 'text-sm');
      });
    });
  });

  describe('ActionBar Integration Tests', () => {
    it('should use ActionBar for Working Backwards actions', async () => {
      render(CVPPage);
      
      await waitFor(() => {
        // Vérifier que les actions Working Backwards sont présentes
        expect(screen.getByTitle('Supprimer l\'analyse Working Backwards')).toBeInTheDocument();
        expect(screen.getByTitle('Exporter l\'analyse en PPTX')).toBeInTheDocument();
        expect(screen.getByTitle('Éditer l\'analyse Working Backwards')).toBeInTheDocument();
      });
    });

    it('should handle Working Backwards action clicks', async () => {
      render(CVPPage);
      
      await waitFor(() => {
        const editButton = screen.getByTitle('Éditer l\'analyse Working Backwards');
        fireEvent.click(editButton);
        
        expect(vi.mocked(goto)).toHaveBeenCalledWith('/dashboard/cvp/cvp-123/working-backwards');
      });
    });

    it('should show loading states for actions', async () => {
      render(CVPPage);
      
      await waitFor(() => {
        const exportButton = screen.getByTitle('Exporter l\'analyse en PPTX');
        fireEvent.click(exportButton);
        
        // Vérifier que l'état de chargement est affiché
        expect(screen.getByRole('status')).toBeInTheDocument();
      });
    });
  });

  describe('Data Flow Tests', () => {
    it('should load CVP data on mount', async () => {
      render(CVPPage);
      
      expect(vi.mocked(cvpActions.loadCVP)).toHaveBeenCalledWith('cvp-123');
    });

    it('should load Working Backwards data when CVP is loaded', async () => {
      render(CVPPage);
      
      await waitFor(() => {
        expect(vi.mocked(workingBackwardsActions.loadAnalysisByCvpId)).toHaveBeenCalledWith('cvp-123');
      });
    });

    it('should load packaged offering when CVP has packagedOfferingId', async () => {
      render(CVPPage);
      
      await waitFor(() => {
        expect(vi.mocked(packagedOfferingsService.getPackagedOffering)).toHaveBeenCalledWith('offering-123');
      });
    });

    it('should validate prerequisites when data changes', async () => {
      render(CVPPage);
      
      await waitFor(() => {
        expect(vi.mocked(validateCVPNarrativePrerequisites)).toHaveBeenCalledWith(
          mockCVP,
          mockWorkingBackwardsComplete,
          mockPackagedOffering
        );
      });
    });
  });

  describe('User Interaction Tests', () => {
    it('should navigate to Working Backwards edit page', async () => {
      vi.mocked(checkWorkingBackwardsCompleteness).mockReturnValue(false);
      
      render(CVPPage);
      
      await waitFor(() => {
        const completeAnalysisButton = screen.getByText('Compléter l\'analyse');
        fireEvent.click(completeAnalysisButton);
        
        expect(completeAnalysisButton.getAttribute('href')).toBe('/dashboard/cvp/cvp-123/working-backwards');
      });
    });

    it('should scroll to Working Backwards section', async () => {
      vi.mocked(checkWorkingBackwardsCompleteness).mockReturnValue(false);
      
      // Mock scrollIntoView
      const mockScrollIntoView = vi.fn();
      Element.prototype.scrollIntoView = mockScrollIntoView;
      
      render(CVPPage);
      
      await waitFor(() => {
        const scrollButton = screen.getByText('Voir l\'analyse ci-dessus');
        fireEvent.click(scrollButton);
        
        expect(mockScrollIntoView).toHaveBeenCalledWith({
          behavior: 'smooth',
          block: 'start'
        });
      });
    });
  });

  describe('Error Handling Tests', () => {
    it('should display error when CVP loading fails', async () => {
      vi.mocked(cvpStore).subscribe = vi.fn((callback) => {
        callback({ 
          items: [], 
          pagination: { page: 1, limit: 10, total: 0, totalPages: 0 },
          filters: { search: '', status: '' },
          error: 'Failed to load CVP', 
          loading: false 
        });
        return () => {};
      });
      
      render(CVPPage);
      
      await waitFor(() => {
        expect(screen.getByText('Erreur de chargement')).toBeInTheDocument();
        expect(screen.getByText('Failed to load CVP')).toBeInTheDocument();
      });
    });

    it('should display error when packaged offering loading fails', async () => {
      vi.mocked(packagedOfferingsService.getPackagedOffering).mockRejectedValue(
        new Error('Failed to load packaged offering')
      );
      
      render(CVPPage);
      
      // L'erreur devrait être gérée silencieusement et l'offre packagée marquée comme null
      await waitFor(() => {
        expect(screen.getByText('Offre packagée optionnelle')).toBeInTheDocument();
      });
    });

    it('should handle missing CVP gracefully', async () => {
      vi.mocked(selectedCVP).subscribe = vi.fn((callback) => {
        callback(null);
        return () => {};
      });
      
      render(CVPPage);
      
      await waitFor(() => {
        expect(screen.getByText('CVP non trouvée')).toBeInTheDocument();
        expect(screen.getByText('La CVP demandée n\'existe pas ou a été supprimée.')).toBeInTheDocument();
      });
    });
  });

  describe('Performance Tests', () => {
    it('should not reload data unnecessarily', async () => {
      const { rerender } = render(CVPPage);
      
      // Premier rendu
      expect(vi.mocked(cvpActions.loadCVP)).toHaveBeenCalledTimes(1);
      
      // Re-rendu sans changement de CVP ID
      rerender({});
      
      // Ne devrait pas recharger
      expect(vi.mocked(cvpActions.loadCVP)).toHaveBeenCalledTimes(1);
    });

    it('should avoid duplicate packaged offering loads', async () => {
      render(CVPPage);
      
      await waitFor(() => {
        expect(vi.mocked(packagedOfferingsService.getPackagedOffering)).toHaveBeenCalledTimes(1);
      });
      
      // Simuler un re-rendu
      const { rerender } = render(CVPPage);
      rerender({});
      
      // Ne devrait pas recharger si déjà chargé
      expect(vi.mocked(packagedOfferingsService.getPackagedOffering)).toHaveBeenCalledTimes(1);
    });
  });
});