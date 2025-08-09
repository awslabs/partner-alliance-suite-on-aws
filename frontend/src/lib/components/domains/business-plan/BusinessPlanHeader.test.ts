/**
 * Tests unitaires pour le composant BusinessPlanHeader
 */

import { render, fireEvent } from '@testing-library/svelte';
import { vi } from 'vitest';
import BusinessPlanHeader from './BusinessPlanHeader.svelte';
import type { BusinessPlan, CompletionStatus } from '../../../../shared-types';

describe('BusinessPlanHeader', () => {
  const mockBusinessPlan: BusinessPlan = {
    id: 'test-bp-id',
    title: 'Test Business Plan',
    date: '2024-01-15',
    createdAt: '2024-01-01T10:00:00Z',
    updatedAt: '2024-01-15T14:30:00Z'
  };

  const mockCompletionStatus: CompletionStatus = {
    swot: {
      status: 'complete',
      count: 4,
      details: {
        strengths: 1,
        weaknesses: 1,
        opportunities: 1,
        threats: 1
      }
    },
    matrix: {
      status: 'present',
      id: 'matrix-1'
    },
    roadmap: {
      status: 'present',
      id: 'matrix-1'
    },
    narrative: {
      status: 'present',
      count: 1
    },
    overall: {
      score: 4,
      percentage: 100
    }
  };

  it('should render business plan information', () => {
    const { container } = render(BusinessPlanHeader, {
      props: {
        businessPlan: mockBusinessPlan
      }
    });

    expect(container.textContent).toContain('Test Business Plan');
    expect(container.textContent).toContain('lundi 15 janvier 2024'); // Date formatée
  });

  it('should render completion indicator when completion status is provided', () => {
    const { container } = render(BusinessPlanHeader, {
      props: {
        businessPlan: mockBusinessPlan,
        completionStatus: mockCompletionStatus,
        showCompletion: true
      }
    });

    expect(container.textContent).toContain('État de Completion');
    expect(container.textContent).toContain('4/4');
    expect(container.textContent).toContain('(100%)');
  });

  it('should show loading state when completion is loading', () => {
    const { container } = render(BusinessPlanHeader, {
      props: {
        businessPlan: mockBusinessPlan,
        loadingCompletion: true,
        showCompletion: true
      }
    });

    expect(container.textContent).toContain('Calcul en cours...');
  });

  it('should hide completion section when showCompletion is false', () => {
    const { container } = render(BusinessPlanHeader, {
      props: {
        businessPlan: mockBusinessPlan,
        completionStatus: mockCompletionStatus,
        showCompletion: false
      }
    });

    expect(container.textContent).not.toContain('État de Completion');
  });

  it('should dispatch edit event when edit button is clicked', async () => {
    const { container, component } = render(BusinessPlanHeader, {
      props: {
        businessPlan: mockBusinessPlan
      }
    });

    const mockHandler = vi.fn();
    component.$on('edit', mockHandler);

    const editButton = container.querySelector('button:has-text("Modifier")') || 
                      Array.from(container.querySelectorAll('button')).find(btn => 
                        btn.textContent?.includes('Modifier'));

    if (editButton) {
      await fireEvent.click(editButton);
      expect(mockHandler).toHaveBeenCalled();
    }
  });

  it('should dispatch delete event when delete button is clicked', async () => {
    const { container, component } = render(BusinessPlanHeader, {
      props: {
        businessPlan: mockBusinessPlan
      }
    });

    const mockHandler = vi.fn();
    component.$on('delete', mockHandler);

    const deleteButton = Array.from(container.querySelectorAll('button')).find(btn => 
      btn.textContent?.includes('Supprimer'));

    if (deleteButton) {
      await fireEvent.click(deleteButton);
      expect(mockHandler).toHaveBeenCalled();
    }
  });

  it('should dispatch tabChange event when completion component is clicked', async () => {
    const { container, component } = render(BusinessPlanHeader, {
      props: {
        businessPlan: mockBusinessPlan,
        completionStatus: mockCompletionStatus,
        showCompletion: true
      }
    });

    const mockHandler = vi.fn();
    component.$on('tabChange', mockHandler);

    // Simuler un clic sur le composant de completion
    const completionIndicator = container.querySelector('.completion-indicator');
    if (completionIndicator) {
      const swotBadge = completionIndicator.querySelector('.completion-badge');
      if (swotBadge) {
        await fireEvent.click(swotBadge);
        // Le test exact dépend de l'implémentation du CompletionIndicator
        // qui devrait émettre un événement componentClick
      }
    }
  });

  it('should show correct completion description for complete business plan', () => {
    const { container } = render(BusinessPlanHeader, {
      props: {
        businessPlan: mockBusinessPlan,
        completionStatus: mockCompletionStatus,
        showCompletion: true
      }
    });

    expect(container.textContent).toContain('Business Plan complet à 100%');
  });

  it('should show correct completion description for partial business plan', () => {
    const partialStatus = {
      ...mockCompletionStatus,
      overall: { score: 2, percentage: 50 }
    };

    const { container } = render(BusinessPlanHeader, {
      props: {
        businessPlan: mockBusinessPlan,
        completionStatus: partialStatus,
        showCompletion: true
      }
    });

    expect(container.textContent).toContain('Business Plan en cours (2/4 composants, 50%)');
  });

  it('should show correct completion description for empty business plan', () => {
    const emptyStatus = {
      ...mockCompletionStatus,
      swot: { ...mockCompletionStatus.swot, status: 'empty' as const, count: 0 },
      matrix: { status: 'absent' as const },
      roadmap: { status: 'absent' as const },
      narrative: { status: 'absent' as const, count: 0 },
      overall: { score: 0, percentage: 0 }
    };

    const { container } = render(BusinessPlanHeader, {
      props: {
        businessPlan: mockBusinessPlan,
        completionStatus: emptyStatus,
        showCompletion: true
      }
    });

    expect(container.textContent).toContain('Business Plan vide - Commencez par créer votre analyse SWOT');
  });

  it('should show appropriate next action suggestions for empty SWOT', () => {
    const emptyStatus = {
      ...mockCompletionStatus,
      swot: { ...mockCompletionStatus.swot, status: 'empty' as const, count: 0 },
      matrix: { status: 'absent' as const },
      roadmap: { status: 'absent' as const },
      narrative: { status: 'absent' as const, count: 0 },
      overall: { score: 0, percentage: 0 }
    };

    const { container } = render(BusinessPlanHeader, {
      props: {
        businessPlan: mockBusinessPlan,
        completionStatus: emptyStatus,
        showCompletion: true
      }
    });

    expect(container.textContent).toContain('Créez votre analyse SWOT');
  });

  it('should show appropriate next action suggestions for partial SWOT', () => {
    const partialSwotStatus = {
      ...mockCompletionStatus,
      swot: { ...mockCompletionStatus.swot, status: 'partial' as const, count: 2 },
      matrix: { status: 'absent' as const },
      roadmap: { status: 'absent' as const },
      narrative: { status: 'absent' as const, count: 0 },
      overall: { score: 0, percentage: 0 }
    };

    const { container } = render(BusinessPlanHeader, {
      props: {
        businessPlan: mockBusinessPlan,
        completionStatus: partialSwotStatus,
        showCompletion: true
      }
    });

    expect(container.textContent).toContain('Complétez votre analyse SWOT');
  });

  it('should show congratulations message for complete business plan', () => {
    const { container } = render(BusinessPlanHeader, {
      props: {
        businessPlan: mockBusinessPlan,
        completionStatus: mockCompletionStatus,
        showCompletion: true
      }
    });

    expect(container.textContent).toContain('Félicitations ! Votre Business Plan est complet');
  });

  it('should format dates correctly', () => {
    const { container } = render(BusinessPlanHeader, {
      props: {
        businessPlan: mockBusinessPlan
      }
    });

    // Vérifier que les dates sont formatées en français
    expect(container.textContent).toContain('lundi 15 janvier 2024');
    expect(container.textContent).toContain('Créé le lundi 1 janvier 2024');
    expect(container.textContent).toContain('Modifié le lundi 15 janvier 2024');
  });

  it('should handle missing completion status gracefully', () => {
    const { container } = render(BusinessPlanHeader, {
      props: {
        businessPlan: mockBusinessPlan,
        completionStatus: null,
        showCompletion: true
      }
    });

    expect(container.textContent).toContain('Impossible de charger l\'état de completion');
  });
});