import { render, fireEvent, screen } from '@testing-library/svelte/svelte5';
import { describe, it, expect, vi } from 'vitest';
import SwotGrid from './SwotGrid.svelte';
import type { SwotItem } from '$lib/types/domains.types';

// Mock Icon component
vi.mock('$lib/components/ui/Icon.svelte', () => ({
  default: vi.fn(() => ({ $$: {} }))
}));

describe.skip('SwotGrid', () => {
  const mockBusinessPlanId = 'bp-123';
  const mockSwotItems: SwotItem[] = [
    {
      id: 'swot-1',
      businessPlanId: mockBusinessPlanId,
      category: 'strengths',
      title: 'Force 1',
      description: 'Description de la force 1',
      actionPlan: 'Plan d\'action pour amplifier',
      position: { x: 50, y: 50 },
      createdAt: '2024-01-01T00:00:00Z',
      updatedAt: '2024-01-01T00:00:00Z',
      createdBy: 'user-1'
    },
    {
      id: 'swot-2', 
      businessPlanId: mockBusinessPlanId,
      category: 'weaknesses',
      title: 'Faiblesse 1',
      description: 'Description de la faiblesse 1',
      actionPlan: 'Plan d\'action pour corriger',
      position: { x: 100, y: 100 },
      createdAt: '2024-01-01T00:00:00Z',
      updatedAt: '2024-01-01T00:00:00Z',
      createdBy: 'user-1'
    }
  ];

  it('renders SWOT grid with four quadrants', () => {
    render(SwotGrid, {
      props: {
        businessPlanId: mockBusinessPlanId,
        swotItems: [],
        isEditable: true
      }
    });

    // Check that all four quadrants are present
    expect(screen.getByText('Forces')).toBeInTheDocument();
    expect(screen.getByText('Faiblesses')).toBeInTheDocument();
    expect(screen.getByText('Opportunités')).toBeInTheDocument();
    expect(screen.getByText('Risques')).toBeInTheDocument();
  });

  it('displays correct item counts in quadrant badges', () => {
    render(SwotGrid, {
      props: {
        businessPlanId: mockBusinessPlanId,
        swotItems: mockSwotItems,
        isEditable: true
      }
    });

    // Check item counts - should show 1 for strengths and weaknesses, 0 for others
    const badges = screen.getAllByText('1');
    expect(badges).toHaveLength(2); // One for strengths, one for weaknesses
    
    const zeroBadges = screen.getAllByText('0');
    expect(zeroBadges).toHaveLength(2); // One for opportunities, one for threats
  });

  it('shows add item hint when quadrant is empty and editable', () => {
    render(SwotGrid, {
      props: {
        businessPlanId: mockBusinessPlanId,
        swotItems: [],
        isEditable: true
      }
    });

    // Should show "Cliquez pour ajouter" hints in empty quadrants
    const addHints = screen.getAllByText('Cliquez pour ajouter');
    expect(addHints).toHaveLength(4); // One for each empty quadrant
  });

  it('does not show add item hint when not editable', () => {
    render(SwotGrid, {
      props: {
        businessPlanId: mockBusinessPlanId,
        swotItems: [],
        isEditable: false
      }
    });

    // Should not show add hints when not editable
    expect(screen.queryByText('Cliquez pour ajouter')).not.toBeInTheDocument();
  });

  it('emits itemCreate event when clicking on quadrant', async () => {
    const component = render(SwotGrid, {
      props: {
        businessPlanId: mockBusinessPlanId,
        swotItems: [],
        isEditable: true
      }
    });

    let createEvent: any = null;
    component.component.$on('itemCreate', (event) => {
      createEvent = event.detail;
    });

    // Find and click on the strengths quadrant
    const strengthsQuadrant = screen.getByText('Forces').closest('.quadrant');
    expect(strengthsQuadrant).toBeInTheDocument();
    
    await fireEvent.click(strengthsQuadrant!);

    // Check that itemCreate event was emitted with correct category
    expect(createEvent).toBeTruthy();
    expect(createEvent.category).toBe('strengths');
    expect(createEvent.position).toHaveProperty('x');
    expect(createEvent.position).toHaveProperty('y');
  });

  it('does not emit itemCreate when not editable', async () => {
    const component = render(SwotGrid, {
      props: {
        businessPlanId: mockBusinessPlanId,
        swotItems: [],
        isEditable: false
      }
    });

    let createEvent: any = null;
    component.component.$on('itemCreate', (event) => {
      createEvent = event.detail;
    });

    // Find and click on the strengths quadrant
    const strengthsQuadrant = screen.getByText('Forces').closest('.quadrant');
    await fireEvent.click(strengthsQuadrant!);

    // Should not emit event when not editable
    expect(createEvent).toBeNull();
  });

  it('renders post-its in correct quadrants', () => {
    render(SwotGrid, {
      props: {
        businessPlanId: mockBusinessPlanId,
        swotItems: mockSwotItems,
        isEditable: true
      }
    });

    // Check that post-its are rendered with correct titles
    expect(screen.getByText('Force 1')).toBeInTheDocument();
    expect(screen.getByText('Faiblesse 1')).toBeInTheDocument();
  });

  it('forwards post-it events correctly', async () => {
    const component = render(SwotGrid, {
      props: {
        businessPlanId: mockBusinessPlanId,
        swotItems: mockSwotItems,
        isEditable: true
      }
    });

    let updateEvent: any = null;
    let deleteEvent: any = null;

    component.component.$on('itemUpdate', (event) => {
      updateEvent = event.detail;
    });

    component.component.$on('itemDelete', (event) => {
      deleteEvent = event.detail;
    });

    // Simulate post-it events by dispatching custom events
    const postItElement = screen.getByText('Force 1').closest('.post-it');
    
    // Test update event forwarding
    await fireEvent(postItElement!, new CustomEvent('update', {
      detail: { item: mockSwotItems[0] }
    }));

    expect(updateEvent).toEqual({ item: mockSwotItems[0] });

    // Test delete event forwarding  
    await fireEvent(postItElement!, new CustomEvent('delete', {
      detail: { itemId: 'swot-1' }
    }));

    expect(deleteEvent).toEqual({ itemId: 'swot-1' });
  });

  it('displays legend with correct information', () => {
    render(SwotGrid, {
      props: {
        businessPlanId: mockBusinessPlanId,
        swotItems: [],
        isEditable: true
      }
    });

    // Check legend content
    expect(screen.getByText('Légende')).toBeInTheDocument();
    expect(screen.getByText('Facteurs internes :')).toBeInTheDocument();
    expect(screen.getByText('Facteurs externes :')).toBeInTheDocument();
    expect(screen.getByText('À amplifier')).toBeInTheDocument();
    expect(screen.getByText('À corriger')).toBeInTheDocument();
    expect(screen.getByText('À saisir')).toBeInTheDocument();
    expect(screen.getByText('À mitiger')).toBeInTheDocument();
  });

  it('applies correct CSS classes for quadrant styling', () => {
    render(SwotGrid, {
      props: {
        businessPlanId: mockBusinessPlanId,
        swotItems: [],
        isEditable: true
      }
    });

    // Check that quadrants have correct color classes
    const strengthsQuadrant = screen.getByText('Forces').closest('.quadrant');
    const weaknessesQuadrant = screen.getByText('Faiblesses').closest('.quadrant');
    const opportunitiesQuadrant = screen.getByText('Opportunités').closest('.quadrant');
    const threatsQuadrant = screen.getByText('Risques').closest('.quadrant');

    expect(strengthsQuadrant).toHaveClass('bg-green-100', 'border-green-300');
    expect(weaknessesQuadrant).toHaveClass('bg-red-100', 'border-red-300');
    expect(opportunitiesQuadrant).toHaveClass('bg-blue-100', 'border-blue-300');
    expect(threatsQuadrant).toHaveClass('bg-orange-100', 'border-orange-300');
  });
});