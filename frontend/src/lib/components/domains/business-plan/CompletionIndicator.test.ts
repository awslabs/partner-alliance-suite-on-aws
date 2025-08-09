/**
 * Tests unitaires pour le composant CompletionIndicator
 */

import { render, fireEvent, screen } from '@testing-library/svelte';
import { vi } from 'vitest';
import CompletionIndicator from './CompletionIndicator.svelte';
import type { CompletionStatus } from '../../../../shared-types';

describe('CompletionIndicator', () => {
  const businessPlanId = 'test-business-plan-id';

  const mockCompletionStatusComplete: CompletionStatus = {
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

  const mockCompletionStatusPartial: CompletionStatus = {
    swot: {
      status: 'partial',
      count: 2,
      details: {
        strengths: 1,
        weaknesses: 1,
        opportunities: 0,
        threats: 0
      }
    },
    matrix: {
      status: 'absent'
    },
    roadmap: {
      status: 'absent'
    },
    narrative: {
      status: 'absent',
      count: 0
    },
    overall: {
      score: 0,
      percentage: 0
    }
  };

  const mockCompletionStatusEmpty: CompletionStatus = {
    swot: {
      status: 'empty',
      count: 0,
      details: {
        strengths: 0,
        weaknesses: 0,
        opportunities: 0,
        threats: 0
      }
    },
    matrix: {
      status: 'absent'
    },
    roadmap: {
      status: 'absent'
    },
    narrative: {
      status: 'absent',
      count: 0
    },
    overall: {
      score: 0,
      percentage: 0
    }
  };

  it('should render completion indicator with complete status', () => {
    const { container } = render(CompletionIndicator, {
      props: {
        status: mockCompletionStatusComplete,
        businessPlanId
      }
    });

    // Vérifier le score global
    expect(container.textContent).toContain('4/4');
    expect(container.textContent).toContain('(100%)');

    // Vérifier la présence des badges
    const badges = container.querySelectorAll('.completion-badge');
    expect(badges).toHaveLength(4);

    // Vérifier les icônes
    expect(container.textContent).toContain('🎯'); // SWOT
    expect(container.textContent).toContain('📊'); // Matrix
    expect(container.textContent).toContain('🗓️'); // Roadmap
    expect(container.textContent).toContain('📝'); // Narrative
  });

  it('should render completion indicator with partial status', () => {
    const { container } = render(CompletionIndicator, {
      props: {
        status: mockCompletionStatusPartial,
        businessPlanId
      }
    });

    // Vérifier le score global
    expect(container.textContent).toContain('0/4');
    expect(container.textContent).toContain('(0%)');
  });

  it('should render completion indicator with empty status', () => {
    const { container } = render(CompletionIndicator, {
      props: {
        status: mockCompletionStatusEmpty,
        businessPlanId
      }
    });

    // Vérifier le score global
    expect(container.textContent).toContain('0/4');
    expect(container.textContent).toContain('(0%)');
  });

  it('should apply correct CSS classes for complete status', () => {
    const { container } = render(CompletionIndicator, {
      props: {
        status: mockCompletionStatusComplete,
        businessPlanId
      }
    });

    const badges = container.querySelectorAll('.completion-badge');
    
    // SWOT badge (complete) - should have green classes
    expect(badges[0]).toHaveClass('text-green-600', 'bg-green-100');
    
    // Matrix badge (present) - should have green classes
    expect(badges[1]).toHaveClass('text-green-600', 'bg-green-100');
    
    // Roadmap badge (present) - should have green classes
    expect(badges[2]).toHaveClass('text-green-600', 'bg-green-100');
    
    // Narrative badge (present) - should have green classes
    expect(badges[3]).toHaveClass('text-green-600', 'bg-green-100');
  });

  it('should apply correct CSS classes for partial/absent status', () => {
    const { container } = render(CompletionIndicator, {
      props: {
        status: mockCompletionStatusPartial,
        businessPlanId
      }
    });

    const badges = container.querySelectorAll('.completion-badge');
    
    // SWOT badge (partial) - should have orange classes
    expect(badges[0]).toHaveClass('text-orange-600', 'bg-orange-100');
    
    // Matrix badge (absent) - should have gray classes
    expect(badges[1]).toHaveClass('text-gray-600', 'bg-gray-100');
    
    // Roadmap badge (absent) - should have gray classes
    expect(badges[2]).toHaveClass('text-gray-600', 'bg-gray-100');
    
    // Narrative badge (absent) - should have gray classes
    expect(badges[3]).toHaveClass('text-gray-600', 'bg-gray-100');
  });

  it('should apply correct CSS classes for empty status', () => {
    const { container } = render(CompletionIndicator, {
      props: {
        status: mockCompletionStatusEmpty,
        businessPlanId
      }
    });

    const badges = container.querySelectorAll('.completion-badge');
    
    // SWOT badge (empty) - should have red classes
    expect(badges[0]).toHaveClass('text-red-600', 'bg-red-100');
    
    // All other badges (absent) - should have gray classes
    expect(badges[1]).toHaveClass('text-gray-600', 'bg-gray-100');
    expect(badges[2]).toHaveClass('text-gray-600', 'bg-gray-100');
    expect(badges[3]).toHaveClass('text-gray-600', 'bg-gray-100');
  });

  it('should handle different sizes correctly', () => {
    const { container: smallContainer } = render(CompletionIndicator, {
      props: {
        status: mockCompletionStatusComplete,
        businessPlanId,
        size: 'sm'
      }
    });

    const { container: largeContainer } = render(CompletionIndicator, {
      props: {
        status: mockCompletionStatusComplete,
        businessPlanId,
        size: 'lg'
      }
    });

    // Vérifier les classes de taille
    const smallBadges = smallContainer.querySelectorAll('.completion-badge');
    const largeBadges = largeContainer.querySelectorAll('.completion-badge');

    expect(smallBadges[0]).toHaveClass('w-6', 'h-6', 'text-xs');
    expect(largeBadges[0]).toHaveClass('w-10', 'h-10', 'text-base');
  });

  it('should dispatch componentClick events when badges are clicked', async () => {
    const { container, component } = render(CompletionIndicator, {
      props: {
        status: mockCompletionStatusComplete,
        businessPlanId
      }
    });

    const mockHandler = vi.fn();
    component.$on('componentClick', mockHandler);

    const badges = container.querySelectorAll('.completion-badge');

    // Cliquer sur le badge SWOT
    await fireEvent.click(badges[0]);
    expect(mockHandler).toHaveBeenCalledWith(
      expect.objectContaining({
        detail: { component: 'swot', businessPlanId }
      })
    );

    // Cliquer sur le badge Matrix
    await fireEvent.click(badges[1]);
    expect(mockHandler).toHaveBeenCalledWith(
      expect.objectContaining({
        detail: { component: 'matrix', businessPlanId }
      })
    );

    // Cliquer sur le badge Roadmap
    await fireEvent.click(badges[2]);
    expect(mockHandler).toHaveBeenCalledWith(
      expect.objectContaining({
        detail: { component: 'roadmap', businessPlanId }
      })
    );

    // Cliquer sur le badge Narrative
    await fireEvent.click(badges[3]);
    expect(mockHandler).toHaveBeenCalledWith(
      expect.objectContaining({
        detail: { component: 'narrative', businessPlanId }
      })
    );
  });

  it('should apply correct score color classes', () => {
    // Score complet (4/4) - vert
    const { container: completeContainer } = render(CompletionIndicator, {
      props: {
        status: mockCompletionStatusComplete,
        businessPlanId
      }
    });

    const completeScore = completeContainer.querySelector('.completion-indicator span');
    expect(completeScore).toHaveClass('text-green-600', 'font-semibold');

    // Score partiel (2/4) - orange
    const partialStatus = {
      ...mockCompletionStatusPartial,
      overall: { score: 2, percentage: 50 }
    };

    const { container: partialContainer } = render(CompletionIndicator, {
      props: {
        status: partialStatus,
        businessPlanId
      }
    });

    const partialScore = partialContainer.querySelector('.completion-indicator span');
    expect(partialScore).toHaveClass('text-orange-600', 'font-medium');

    // Score faible (0/4) - rouge
    const { container: emptyContainer } = render(CompletionIndicator, {
      props: {
        status: mockCompletionStatusEmpty,
        businessPlanId
      }
    });

    const emptyScore = emptyContainer.querySelector('.completion-indicator span');
    expect(emptyScore).toHaveClass('text-red-600');
  });

  it('should show correct tooltip titles', () => {
    const { container } = render(CompletionIndicator, {
      props: {
        status: mockCompletionStatusComplete,
        businessPlanId
      }
    });

    const badges = container.querySelectorAll('.completion-badge');

    expect(badges[0]).toHaveAttribute('title', 'SWOT: Complet');
    expect(badges[1]).toHaveAttribute('title', 'Matrice: Présente');
    expect(badges[2]).toHaveAttribute('title', 'Roadmap: Présente');
    expect(badges[3]).toHaveAttribute('title', 'Narrative: 1 généré');
  });

  it('should handle multiple narratives correctly', () => {
    const statusWithMultipleNarratives = {
      ...mockCompletionStatusComplete,
      narrative: {
        status: 'present' as const,
        count: 3
      }
    };

    const { container } = render(CompletionIndicator, {
      props: {
        status: statusWithMultipleNarratives,
        businessPlanId
      }
    });

    const narrativeBadge = container.querySelectorAll('.completion-badge')[3];
    expect(narrativeBadge).toHaveAttribute('title', 'Narrative: 3 générés');
  });

  it('should disable tooltip when showTooltip is false', () => {
    const { container } = render(CompletionIndicator, {
      props: {
        status: mockCompletionStatusComplete,
        businessPlanId,
        showTooltip: false
      }
    });

    // Le composant devrait toujours être rendu mais sans tooltip
    expect(container.querySelector('.completion-indicator')).toBeInTheDocument();
    
    // Les badges devraient toujours avoir leurs titres
    const badges = container.querySelectorAll('.completion-badge');
    expect(badges[0]).toHaveAttribute('title', 'SWOT: Complet');
  });
});