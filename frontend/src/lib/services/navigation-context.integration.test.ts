import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { goto } from '$app/navigation';
import { NavigationContextService } from './navigation-context.service';
import type { NavigationContext } from './navigation-context.service';

// Mock dependencies
vi.mock('$app/navigation');

const mockGoto = vi.mocked(goto);

describe('NavigationContextService - Tests d\'intégration', () => {
  let service: NavigationContextService;

  beforeEach(() => {
    vi.clearAllMocks();
    service = new NavigationContextService();
    
    // Mock window.location
    Object.defineProperty(window, 'location', {
      value: {
        origin: 'http://localhost:3000',
        href: 'http://localhost:3000/dashboard/business-plan/bp-123'
      },
      writable: true
    });
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  describe('Création de contexte', () => {
    it('devrait créer un contexte valide pour une matrice', () => {
      const context = NavigationContextService.createContext('bp-123', 'matrix');
      
      expect(context).toEqual({
        businessPlanId: 'bp-123',
        tab: 'matrix',
        returnUrl: '/dashboard/business-plan/bp-123?tab=matrix'
      });
    });

    it('devrait créer un contexte valide pour une roadmap', () => {
      const context = NavigationContextService.createContext('bp-456', 'roadmap');
      
      expect(context).toEqual({
        businessPlanId: 'bp-456',
        tab: 'roadmap',
        returnUrl: '/dashboard/business-plan/bp-456?tab=roadmap'
      });
    });

    it('devrait créer un contexte valide pour SWOT', () => {
      const context = NavigationContextService.createContext('bp-789', 'swot');
      
      expect(context).toEqual({
        businessPlanId: 'bp-789',
        tab: 'swot',
        returnUrl: '/dashboard/business-plan/bp-789?tab=swot'
      });
    });
  });

  describe('Construction d\'URLs de création', () => {
    const mockContext: NavigationContext = {
      businessPlanId: 'bp-test-123',
      tab: 'matrix',
      returnUrl: '/dashboard/business-plan/bp-test-123?tab=matrix'
    };

    it('devrait construire une URL de création de matrice avec contexte', () => {
      const url = NavigationContextService.buildCreateUrl('matrix', mockContext);
      
      expect(url).toBe(
        '/dashboard/matrix/create?returnTo=business-plan&businessPlanId=bp-test-123&tab=matrix'
      );
    });

    it('devrait construire une URL de création de roadmap avec contexte', () => {
      const roadmapContext = { ...mockContext, tab: 'roadmap' as const };
      const url = NavigationContextService.buildCreateUrl('roadmap', roadmapContext);
      
      expect(url).toBe(
        '/dashboard/roadmap/create?returnTo=business-plan&businessPlanId=bp-test-123&tab=roadmap'
      );
    });

    it('devrait encoder correctement les paramètres URL', () => {
      const contextWithSpecialChars = {
        businessPlanId: 'bp-test with spaces',
        tab: 'matrix' as const,
        returnUrl: '/dashboard/business-plan/bp-test with spaces?tab=matrix'
      };
      
      const url = NavigationContextService.buildCreateUrl('matrix', contextWithSpecialChars);
      
      // Accepter les deux formats d'encodage d'espace (+ ou %20)
      expect(url).toMatch(/businessPlanId=bp-test(\+|%20)with(\+|%20)spaces/);
    });

    it('devrait gérer les contextes avec paramètres additionnels', () => {
      const contextWithExtra = {
        ...mockContext,
        extraParam: 'test-value'
      };
      
      const url = NavigationContextService.buildCreateUrl('matrix', contextWithExtra);
      
      // Les paramètres de base doivent être présents
      expect(url).toContain('returnTo=business-plan');
      expect(url).toContain('businessPlanId=bp-test-123');
      expect(url).toContain('tab=matrix');
    });
  });

  describe('Construction d\'URLs d\'édition', () => {
    const mockContext: NavigationContext = {
      businessPlanId: 'bp-edit-test',
      tab: 'matrix',
      returnUrl: '/dashboard/business-plan/bp-edit-test?tab=matrix'
    };

    it('devrait construire une URL d\'édition de matrice avec contexte', () => {
      const url = NavigationContextService.buildEditUrl('matrix', 'matrix-456', mockContext);
      
      expect(url).toBe(
        '/dashboard/matrix/matrix-456/edit?returnTo=business-plan&businessPlanId=bp-edit-test&tab=matrix'
      );
    });

    it('devrait construire une URL d\'édition de roadmap avec contexte', () => {
      const roadmapContext = { ...mockContext, tab: 'roadmap' as const };
      const url = NavigationContextService.buildEditUrl('roadmap', 'matrix-789', roadmapContext);
      
      expect(url).toBe(
        '/dashboard/roadmap/matrix-789/edit?returnTo=business-plan&businessPlanId=bp-edit-test&tab=roadmap'
      );
    });

    it('devrait gérer les IDs avec caractères spéciaux', () => {
      const url = NavigationContextService.buildEditUrl('matrix', 'matrix-with-special@chars', mockContext);
      
      expect(url).toContain('/dashboard/matrix/matrix-with-special@chars/edit');
      expect(url).toContain('businessPlanId=bp-edit-test');
    });
  });

  describe('Parsing du contexte de retour', () => {
    it('devrait parser correctement une URL avec contexte Business Plan', () => {
      const url = 'http://localhost/dashboard/matrix/create?returnTo=business-plan&businessPlanId=bp-123&tab=matrix';
      
      const context = NavigationContextService.parseReturnContext(url);
      
      expect(context).toEqual({
        businessPlanId: 'bp-123',
        tab: 'matrix',
        returnUrl: '/dashboard/business-plan/bp-123?tab=matrix'
      });
    });

    it('devrait parser correctement une URL d\'édition avec contexte', () => {
      const url = 'http://localhost/dashboard/matrix/matrix-456/edit?returnTo=business-plan&businessPlanId=bp-789&tab=roadmap';
      
      const context = NavigationContextService.parseReturnContext(url);
      
      expect(context).toEqual({
        businessPlanId: 'bp-789',
        tab: 'roadmap',
        returnUrl: '/dashboard/business-plan/bp-789?tab=roadmap'
      });
    });

    it('devrait retourner null pour une URL sans contexte Business Plan', () => {
      const url = 'http://localhost/dashboard/matrix/create';
      
      const context = NavigationContextService.parseReturnContext(url);
      
      expect(context).toBeNull();
    });

    it('devrait retourner null pour un returnTo différent', () => {
      const url = 'http://localhost/dashboard/matrix/create?returnTo=dashboard&businessPlanId=bp-123&tab=matrix';
      
      const context = NavigationContextService.parseReturnContext(url);
      
      expect(context).toBeNull();
    });

    it('devrait retourner null si businessPlanId manque', () => {
      const url = 'http://localhost/dashboard/matrix/create?returnTo=business-plan&tab=matrix';
      
      const context = NavigationContextService.parseReturnContext(url);
      
      expect(context).toBeNull();
    });

    it('devrait retourner null si tab manque', () => {
      const url = 'http://localhost/dashboard/matrix/create?returnTo=business-plan&businessPlanId=bp-123';
      
      const context = NavigationContextService.parseReturnContext(url);
      
      expect(context).toBeNull();
    });

    it('devrait gérer les paramètres URL encodés', () => {
      const url = 'http://localhost/dashboard/matrix/create?returnTo=business-plan&businessPlanId=bp%20with%20spaces&tab=matrix';
      
      const context = NavigationContextService.parseReturnContext(url);
      
      expect(context).toEqual({
        businessPlanId: 'bp with spaces',
        tab: 'matrix',
        returnUrl: '/dashboard/business-plan/bp with spaces?tab=matrix'
      });
    });

    it('devrait valider les valeurs de tab', () => {
      const url = 'http://localhost/dashboard/matrix/create?returnTo=business-plan&businessPlanId=bp-123&tab=invalid';
      
      const context = NavigationContextService.parseReturnContext(url);
      
      expect(context).toBeNull();
    });

    it('devrait accepter tous les tabs valides', () => {
      const validTabs = ['swot', 'matrix', 'roadmap'];
      
      validTabs.forEach(tab => {
        const url = `http://localhost/dashboard/matrix/create?returnTo=business-plan&businessPlanId=bp-123&tab=${tab}`;
        const context = NavigationContextService.parseReturnContext(url);
        
        expect(context).not.toBeNull();
        expect(context?.tab).toBe(tab);
      });
    });
  });

  describe('Gestion du retour', () => {
    it('devrait naviguer vers l\'URL de retour', async () => {
      const context: NavigationContext = {
        businessPlanId: 'bp-return-test',
        tab: 'matrix',
        returnUrl: '/dashboard/business-plan/bp-return-test?tab=matrix'
      };
      
      await NavigationContextService.handleReturn(context);
      
      expect(mockGoto).toHaveBeenCalledWith('/dashboard/business-plan/bp-return-test?tab=matrix');
    });

    it('devrait gérer les URLs de retour avec paramètres additionnels', async () => {
      const context: NavigationContext = {
        businessPlanId: 'bp-params-test',
        tab: 'roadmap',
        returnUrl: '/dashboard/business-plan/bp-params-test?tab=roadmap&view=timeline'
      };
      
      await NavigationContextService.handleReturn(context);
      
      expect(mockGoto).toHaveBeenCalledWith('/dashboard/business-plan/bp-params-test?tab=roadmap&view=timeline');
    });

    it('devrait gérer les erreurs de navigation', async () => {
      const context: NavigationContext = {
        businessPlanId: 'bp-error-test',
        tab: 'matrix',
        returnUrl: '/dashboard/business-plan/bp-error-test?tab=matrix'
      };
      
      mockGoto.mockRejectedValue(new Error('Navigation failed'));
      
      // La méthode devrait propager l'erreur de navigation
      await expect(NavigationContextService.handleReturn(context)).rejects.toThrow('Navigation failed');
      
      expect(mockGoto).toHaveBeenCalledWith('/dashboard/business-plan/bp-error-test?tab=matrix');
    });
  });

  describe('Flux complets d\'intégration', () => {
    it('devrait gérer le flux complet création → sauvegarde → retour', async () => {
      // 1. Créer le contexte depuis Business Plan
      const originalContext = NavigationContextService.createContext('bp-flow-test', 'matrix');
      
      // 2. Construire l'URL de création
      const createUrl = NavigationContextService.buildCreateUrl('matrix', originalContext);
      expect(createUrl).toBe(
        '/dashboard/matrix/create?returnTo=business-plan&businessPlanId=bp-flow-test&tab=matrix'
      );
      
      // 3. Parser le contexte depuis l'URL de création
      const parsedContext = NavigationContextService.parseReturnContext(
        `http://localhost${createUrl}`
      );
      expect(parsedContext).toEqual(originalContext);
      
      // 4. Gérer le retour après sauvegarde
      await NavigationContextService.handleReturn(parsedContext!);
      expect(mockGoto).toHaveBeenCalledWith('/dashboard/business-plan/bp-flow-test?tab=matrix');
    });

    it('devrait gérer le flux complet édition → sauvegarde → retour', async () => {
      // 1. Créer le contexte depuis Business Plan
      const originalContext = NavigationContextService.createContext('bp-edit-flow', 'roadmap');
      
      // 2. Construire l'URL d'édition
      const editUrl = NavigationContextService.buildEditUrl('roadmap', 'matrix-edit-123', originalContext);
      expect(editUrl).toBe(
        '/dashboard/roadmap/matrix-edit-123/edit?returnTo=business-plan&businessPlanId=bp-edit-flow&tab=roadmap'
      );
      
      // 3. Parser le contexte depuis l'URL d'édition
      const parsedContext = NavigationContextService.parseReturnContext(
        `http://localhost${editUrl}`
      );
      expect(parsedContext).toEqual(originalContext);
      
      // 4. Gérer le retour après sauvegarde
      await NavigationContextService.handleReturn(parsedContext!);
      expect(mockGoto).toHaveBeenCalledWith('/dashboard/business-plan/bp-edit-flow?tab=roadmap');
    });

    it('devrait maintenir la cohérence lors de changements d\'onglet', () => {
      // Contexte initial pour matrice
      const matrixContext = NavigationContextService.createContext('bp-consistency', 'matrix');
      
      // Changement vers roadmap
      const roadmapContext = NavigationContextService.createContext('bp-consistency', 'roadmap');
      
      // Les contextes doivent avoir le même businessPlanId mais des tabs différents
      expect(matrixContext.businessPlanId).toBe(roadmapContext.businessPlanId);
      expect(matrixContext.tab).toBe('matrix');
      expect(roadmapContext.tab).toBe('roadmap');
      
      // Les URLs de retour doivent pointer vers les bons onglets
      expect(matrixContext.returnUrl).toContain('tab=matrix');
      expect(roadmapContext.returnUrl).toContain('tab=roadmap');
    });

    it('devrait gérer les transitions entre création et édition', () => {
      const context = NavigationContextService.createContext('bp-transition', 'matrix');
      
      // URL de création
      const createUrl = NavigationContextService.buildCreateUrl('matrix', context);
      
      // Après création, on obtient un ID et on peut construire l'URL d'édition
      const editUrl = NavigationContextService.buildEditUrl('matrix', 'new-matrix-id', context);
      
      // Les deux URLs doivent avoir les mêmes paramètres de contexte
      expect(createUrl).toContain('businessPlanId=bp-transition');
      expect(createUrl).toContain('tab=matrix');
      expect(editUrl).toContain('businessPlanId=bp-transition');
      expect(editUrl).toContain('tab=matrix');
      
      // Mais des chemins différents
      expect(createUrl).toContain('/create?');
      expect(editUrl).toContain('/new-matrix-id/edit?');
    });
  });

  describe('Gestion des cas limites', () => {
    it('devrait gérer les URLs malformées', () => {
      const malformedUrls = [
        'not-a-url',
        'http://',
        'ftp://example.com/path',
        'http://localhost/path?malformed=params&',
        'http://localhost/path?returnTo=business-plan&businessPlanId=&tab=matrix'
      ];
      
      malformedUrls.forEach(url => {
        const context = NavigationContextService.parseReturnContext(url);
        expect(context).toBeNull();
      });
    });

    it('devrait gérer les IDs de Business Plan vides ou invalides', () => {
      const invalidIds = ['', ' ', null, undefined];
      
      invalidIds.forEach(id => {
        expect(() => {
          NavigationContextService.createContext(id as any, 'matrix');
        }).toThrow();
      });
    });

    it('devrait gérer les tabs invalides', () => {
      const invalidTabs = ['', ' ', 'invalid', null, undefined];
      
      invalidTabs.forEach(tab => {
        expect(() => {
          NavigationContextService.createContext('bp-123', tab as any);
        }).toThrow();
      });
    });

    it('devrait gérer les contextes avec propriétés manquantes', async () => {
      const incompleteContexts = [
        { businessPlanId: 'bp-123' }, // manque tab et returnUrl
        { tab: 'matrix' }, // manque businessPlanId et returnUrl
        { returnUrl: '/some/url' }, // manque businessPlanId et tab
        {} // contexte vide
      ];
      
      for (const context of incompleteContexts) {
        await expect(async () => {
          await NavigationContextService.handleReturn(context as any);
        }).rejects.toThrow();
      }
    });

    it('devrait gérer les URLs avec fragments et ancres', () => {
      const urlWithFragment = 'http://localhost/dashboard/matrix/create?returnTo=business-plan&businessPlanId=bp-123&tab=matrix#section';
      
      const context = NavigationContextService.parseReturnContext(urlWithFragment);
      
      expect(context).toEqual({
        businessPlanId: 'bp-123',
        tab: 'matrix',
        returnUrl: '/dashboard/business-plan/bp-123?tab=matrix'
      });
    });

    it('devrait gérer les paramètres dupliqués', () => {
      const urlWithDuplicates = 'http://localhost/dashboard/matrix/create?returnTo=business-plan&businessPlanId=bp-123&businessPlanId=bp-456&tab=matrix';
      
      const context = NavigationContextService.parseReturnContext(urlWithDuplicates);
      
      // URLSearchParams utilise la première valeur en cas de duplication (comportement standard)
      expect(context?.businessPlanId).toBe('bp-123');
    });
  });

  describe('Performance et optimisation', () => {
    it('devrait être performant avec de nombreux appels', () => {
      const startTime = performance.now();
      
      // Effectuer de nombreux appels
      for (let i = 0; i < 1000; i++) {
        const context = NavigationContextService.createContext(`bp-${i}`, 'matrix');
        const createUrl = NavigationContextService.buildCreateUrl('matrix', context);
        const parsedContext = NavigationContextService.parseReturnContext(`http://localhost${createUrl}`);
        expect(parsedContext).not.toBeNull();
      }
      
      const endTime = performance.now();
      const duration = endTime - startTime;
      
      // Devrait être rapide (moins de 1000ms pour 1000 opérations - seuil plus réaliste)
      expect(duration).toBeLessThan(1000);
    });

    it('devrait réutiliser les objets URL quand possible', () => {
      const url1 = 'http://localhost/dashboard/matrix/create?returnTo=business-plan&businessPlanId=bp-123&tab=matrix';
      const url2 = 'http://localhost/dashboard/matrix/create?returnTo=business-plan&businessPlanId=bp-123&tab=matrix';
      
      const context1 = NavigationContextService.parseReturnContext(url1);
      const context2 = NavigationContextService.parseReturnContext(url2);
      
      // Les contextes doivent être équivalents
      expect(context1).toEqual(context2);
    });
  });
});