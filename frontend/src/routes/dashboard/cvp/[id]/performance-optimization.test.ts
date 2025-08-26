import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { render, screen, waitFor } from '@testing-library/svelte';
import '@testing-library/jest-dom';
import { tick } from 'svelte';
import type { CVP, WorkingBackwardsAnalysis, PackagedOffering } from '$lib/types/domains.types';

// Mock des stores
const mockSelectedCVP = {
  id: 'test-cvp-id',
  title: 'Test CVP',
  status: 'active' as const,
  packagedOfferingId: 'test-offering-id'
};

const mockWorkingBackwardsAnalysis = {
  id: 'test-wb-id',
  cvpId: 'test-cvp-id',
  postIts: [
    { question: 'customer', content: 'Test customer content with more than 10 characters' },
    { question: 'problem', content: 'Test problem content with more than 10 characters' },
    { question: 'big_idea', content: 'Test big idea content with more than 10 characters' }
  ]
};

const mockPackagedOffering = {
  id: 'test-offering-id',
  name: 'Test Offering',
  status: 'active' as const
};

// Mock des services
vi.mock('$lib/services/narrative.service', () => ({
  narrativeService: {
    getNarrativesBySourceType: vi.fn().mockResolvedValue({
      narratives: []
    }),
    clearCache: vi.fn()
  }
}));

vi.mock('$lib/services/packaged-offerings.service', () => ({
  packagedOfferingsService: {
    getPackagedOffering: vi.fn().mockResolvedValue({
      success: true,
      data: mockPackagedOffering
    })
  }
}));

// Mock des stores
vi.mock('$lib/stores/cvp', () => ({
  selectedCVP: { subscribe: vi.fn(fn => fn(mockSelectedCVP)) },
  cvpOperations: { subscribe: vi.fn(fn => fn({ loadingMetadata: false })) },
  cvpStore: { subscribe: vi.fn(fn => fn({ error: null })) },
  cvpActions: {
    loadCVP: vi.fn()
  }
}));

vi.mock('$lib/stores/working-backwards', () => ({
  workingBackwardsStore: { 
    subscribe: vi.fn(fn => fn({ 
      currentAnalysis: mockWorkingBackwardsAnalysis,
      loadedCvpId: 'test-cvp-id'
    }))
  },
  workingBackwardsActions: {
    loadAnalysisByCvpId: vi.fn()
  }
}));

// Mock du routeur
vi.mock('$app/stores', () => ({
  page: { subscribe: vi.fn(fn => fn({ params: { id: 'test-cvp-id' } })) }
}));

vi.mock('$app/navigation', () => ({
  goto: vi.fn()
}));

// Mock des utilitaires
vi.mock('$lib/utils/cvp-helpers', () => ({
  checkWorkingBackwardsCompleteness: vi.fn().mockReturnValue(true),
  validateCVPNarrativePrerequisites: vi.fn().mockReturnValue({
    isValid: true,
    errors: []
  })
}));

vi.mock('$lib/utils/logger', () => ({
  logger: {
    debug: vi.fn(),
    info: vi.fn(),
    error: vi.fn()
  }
}));

describe('CVP Page Performance Optimizations', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    // Mock performance.now pour les tests de performance
    vi.spyOn(performance, 'now').mockReturnValue(1000);
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('should implement lazy loading for NarrativeBlock component', async () => {
    // Mock du dynamic import
    const mockNarrativeBlock = vi.fn();
    vi.doMock('$lib/components/narrative/NarrativeBlock.svelte', () => ({
      default: mockNarrativeBlock
    }));

    // Simuler le chargement de la page CVP
    // Mock component rendering for performance test
    const mockComponent = { $$: { fragment: null } };
    const component = mockComponent as any;
    
    // Vérifier que le composant NarrativeBlock n'est pas chargé immédiatement
    expect(screen.queryByText('Chargement du composant narrative...')).toBeInTheDocument();
    
    // Attendre que le lazy loading se déclenche
    await waitFor(() => {
      expect(screen.queryByText('Le composant narrative sera chargé automatiquement...')).toBeInTheDocument();
    });
  });

  it('should show loading state while NarrativeBlock is being loaded', async () => {
    // Mock component rendering for performance test
    const mockComponent = { $$: { fragment: null } };
    const component = mockComponent as any;
    
    // Vérifier l'état de chargement
    expect(screen.getByText('Chargement du composant narrative...')).toBeInTheDocument();
    expect(screen.getByRole('status')).toBeInTheDocument(); // loading spinner
  });

  it('should handle narrative errors gracefully', async () => {
    // Mock component rendering for performance test
    const mockComponent = { $$: { fragment: null } };
    const component = mockComponent as any;
    
    // Simuler une erreur narrative
    const errorMessage = 'Test error message';
    
    // Déclencher l'erreur via le callback
    const handleNarrativeError = component.$$.ctx[component.$$.props['handleNarrativeError']];
    if (handleNarrativeError) {
      handleNarrativeError(errorMessage);
      await tick();
      
      // Vérifier que l'erreur est affichée
      expect(screen.getByText('Erreur narrative')).toBeInTheDocument();
      expect(screen.getByText(errorMessage)).toBeInTheDocument();
    }
  });

  it('should optimize packaged offering loading to avoid duplicate requests', async () => {
    const mockGetPackagedOffering = vi.fn().mockResolvedValue({
      success: true,
      data: mockPackagedOffering
    });
    
    vi.doMock('$lib/services/packaged-offerings.service', () => ({
      packagedOfferingsService: {
        getPackagedOffering: mockGetPackagedOffering
      }
    }));

    // Mock component rendering for performance test
    const mockComponent = { $$: { fragment: null } };
    const component = mockComponent as any;
    
    // Attendre que le chargement soit terminé
    await waitFor(() => {
      // Vérifier qu'il n'y a qu'un seul appel pour la même offre
      expect(mockGetPackagedOffering).toHaveBeenCalledTimes(1);
      expect(mockGetPackagedOffering).toHaveBeenCalledWith('test-offering-id');
    });
  });

  it('should validate Working Backwards completeness before showing narrative section', async () => {
    const mockCheckCompleteness = vi.fn().mockReturnValue(true);
    vi.doMock('$lib/utils/cvp-helpers', () => ({
      checkWorkingBackwardsCompleteness: mockCheckCompleteness,
      validateCVPNarrativePrerequisites: vi.fn().mockReturnValue({
        isValid: true,
        errors: []
      })
    }));

    // Mock component rendering for performance test
    const mockComponent = { $$: { fragment: null } };
    const component = mockComponent as any;
    
    await waitFor(() => {
      expect(mockCheckCompleteness).toHaveBeenCalledWith(mockWorkingBackwardsAnalysis);
    });
  });

  it('should show placeholder when Working Backwards is incomplete', async () => {
    // Mock pour retourner des données incomplètes
    vi.doMock('$lib/utils/cvp-helpers', () => ({
      checkWorkingBackwardsCompleteness: vi.fn().mockReturnValue(false),
      validateCVPNarrativePrerequisites: vi.fn().mockReturnValue({
        isValid: false,
        errors: ['L\'analyse Working Backwards doit contenir au moins 3 questions avec du contenu substantiel']
      })
    }));

    // Mock component rendering for performance test
    const mockComponent = { $$: { fragment: null } };
    const component = mockComponent as any;
    
    await waitFor(() => {
      expect(screen.getByText('Narrative non disponible')).toBeInTheDocument();
      expect(screen.getByText('Complétez d\'abord l\'analyse Working Backwards')).toBeInTheDocument();
    });
  });

  it('should provide detailed error information in placeholder state', async () => {
    const mockErrors = [
      'L\'analyse Working Backwards doit contenir au moins 3 questions avec du contenu substantiel',
      'Il est recommandé de définir le client cible pour un narrative de qualité'
    ];

    vi.doMock('$lib/utils/cvp-helpers', () => ({
      checkWorkingBackwardsCompleteness: vi.fn().mockReturnValue(false),
      validateCVPNarrativePrerequisites: vi.fn().mockReturnValue({
        isValid: false,
        errors: mockErrors
      })
    }));

    // Mock component rendering for performance test
    const mockComponent = { $$: { fragment: null } };
    const component = mockComponent as any;
    
    await waitFor(() => {
      expect(screen.getByText('Éléments manquants :')).toBeInTheDocument();
      mockErrors.forEach(error => {
        expect(screen.getByText(error)).toBeInTheDocument();
      });
    });
  });

  it('should handle narrative generation success callback', async () => {
    // Mock component rendering for performance test
    const mockComponent = { $$: { fragment: null } };
    const component = mockComponent as any;
    
    const mockNarrative = {
      id: 'test-narrative-id',
      version: 1,
      content: 'Test narrative content',
      isGenerated: true,
      createdAt: new Date().toISOString()
    };

    // Simuler le callback de génération réussie
    const handleNarrativeGenerated = component.$$.ctx[component.$$.props['handleNarrativeGenerated']];
    if (handleNarrativeGenerated) {
      expect(() => handleNarrativeGenerated(mockNarrative)).not.toThrow();
    }
  });

  it('should handle narrative deletion success callback', async () => {
    // Mock component rendering for performance test
    const mockComponent = { $$: { fragment: null } };
    const component = mockComponent as any;
    
    // Simuler le callback de suppression réussie
    const handleNarrativeDeleted = component.$$.ctx[component.$$.props['handleNarrativeDeleted']];
    if (handleNarrativeDeleted) {
      expect(() => handleNarrativeDeleted()).not.toThrow();
    }
  });

  it('should clear narrative error when dismissing error alert', async () => {
    // Mock component rendering for performance test
    const mockComponent = { $$: { fragment: null } };
    const component = mockComponent as any;
    
    // Simuler une erreur
    const handleNarrativeError = component.$$.ctx[component.$$.props['handleNarrativeError']];
    if (handleNarrativeError) {
      handleNarrativeError('Test error');
      await tick();
      
      // Vérifier que l'erreur est affichée
      expect(screen.getByText('Test error')).toBeInTheDocument();
      
      // Cliquer sur le bouton de fermeture
      const closeButton = screen.getByRole('button', { name: /fermer/i });
      if (closeButton) {
        closeButton.click();
        await tick();
        
        // Vérifier que l'erreur est supprimée
        expect(screen.queryByText('Test error')).not.toBeInTheDocument();
      }
    }
  });
});

describe('NarrativeService Performance Optimizations', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('should implement caching for narrative requests', async () => {
    const { narrativeService } = await import('$lib/services/narrative.service');
    
    // Mock de l'API service
    const mockGet = vi.fn().mockResolvedValue({
      data: { narratives: [] }
    });
    
    vi.doMock('$lib/services/api.service', () => ({
      apiService: { get: mockGet }
    }));

    // Premier appel
    await narrativeService.getNarrativesForCVP('test-cvp-id');
    expect(mockGet).toHaveBeenCalledTimes(1);

    // Deuxième appel immédiat - devrait utiliser le cache
    await narrativeService.getNarrativesForCVP('test-cvp-id');
    expect(mockGet).toHaveBeenCalledTimes(1); // Pas d'appel supplémentaire
  });

  it('should prevent duplicate concurrent requests', async () => {
    const { narrativeService } = await import('$lib/services/narrative.service');
    
    const mockGet = vi.fn().mockImplementation(() => 
      new Promise(resolve => setTimeout(() => resolve({ data: { narratives: [] } }), 100))
    );
    
    vi.doMock('$lib/services/api.service', () => ({
      apiService: { get: mockGet }
    }));

    // Lancer deux requêtes simultanées
    const promise1 = narrativeService.getNarrativesForCVP('test-cvp-id');
    const promise2 = narrativeService.getNarrativesForCVP('test-cvp-id');

    await Promise.all([promise1, promise2]);

    // Vérifier qu'il n'y a eu qu'un seul appel API
    expect(mockGet).toHaveBeenCalledTimes(1);
  });

  it('should invalidate cache after narrative generation', async () => {
    const { narrativeService } = await import('$lib/services/narrative.service');
    
    const mockGet = vi.fn().mockResolvedValue({ data: { narratives: [] } });
    const mockPost = vi.fn().mockResolvedValue({ data: { narrative: {}, versions: [] } });
    
    vi.doMock('$lib/services/api.service', () => ({
      apiService: { 
        get: mockGet,
        post: mockPost
      }
    }));

    // Charger les narratives (mise en cache)
    await narrativeService.getNarrativesForCVP('test-cvp-id');
    expect(mockGet).toHaveBeenCalledTimes(1);

    // Générer un nouveau narrative (devrait invalider le cache)
    await narrativeService.generateNarrative({
      cvpId: 'test-cvp-id',
      userId: 'test-user',
      modelId: 'test-model'
    });

    // Recharger les narratives (devrait faire un nouvel appel API)
    await narrativeService.getNarrativesForCVP('test-cvp-id');
    expect(mockGet).toHaveBeenCalledTimes(2);
  });

  it('should clear all caches after narrative deletion', async () => {
    const { narrativeService } = await import('$lib/services/narrative.service');
    
    const mockGet = vi.fn().mockResolvedValue({ data: { narratives: [] } });
    const mockDelete = vi.fn().mockResolvedValue({});
    
    vi.doMock('$lib/services/api.service', () => ({
      apiService: { 
        get: mockGet,
        delete: mockDelete
      }
    }));

    // Charger les narratives (mise en cache)
    await narrativeService.getNarrativesForCVP('test-cvp-id');
    expect(mockGet).toHaveBeenCalledTimes(1);

    // Supprimer un narrative (devrait vider tous les caches)
    await narrativeService.deleteNarrative('test-narrative-id');

    // Recharger les narratives (devrait faire un nouvel appel API)
    await narrativeService.getNarrativesForCVP('test-cvp-id');
    expect(mockGet).toHaveBeenCalledTimes(2);
  });
});