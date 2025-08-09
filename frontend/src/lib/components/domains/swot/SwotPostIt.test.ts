import { render, fireEvent, screen } from '@testing-library/svelte/svelte5';
import { describe, it, expect, vi } from 'vitest';
import SwotPostIt from './SwotPostIt.svelte';
import type { SwotItem } from '$lib/types/domains.types';

// Mock Icon component
vi.mock('$lib/components/ui/Icon.svelte', () => ({
  default: vi.fn(() => ({ $$: {} }))
}));

// Mock window.confirm
global.confirm = vi.fn();

describe.skip('SwotPostIt', () => {
  const mockItem: SwotItem = {
    id: 'swot-1',
    businessPlanId: 'bp-123',
    category: 'strengths',
    title: 'Force importante',
    description: 'Description détaillée de cette force qui peut être assez longue pour tester le comportement de troncature',
    actionPlan: 'Plan d\'action pour amplifier cette force',
    position: { x: 50, y: 50 },
    createdAt: '2024-01-01T00:00:00Z',
    updatedAt: '2024-01-01T00:00:00Z',
    createdBy: 'user-1'
  };

  it('renders post-it with correct content', () => {
    render(SwotPostIt, {
      props: {
        item: mockItem,
        category: 'strengths',
        isEditable: true
      }
    });

    expect(screen.getByText('Force importante')).toBeInTheDocument();
    expect(screen.getByText(/Description détaillée de cette force/)).toBeInTheDocument();
  });

  it('applies correct styling for strengths category', () => {
    const { container } = render(SwotPostIt, {
      props: {
        item: mockItem,
        category: 'strengths',
        isEditable: true
      }
    });

    const postIt = container.querySelector('.post-it');
    expect(postIt).toHaveClass('bg-green-200', 'border-green-400');
  });

  it('applies correct styling for weaknesses category', () => {
    const { container } = render(SwotPostIt, {
      props: {
        item: { ...mockItem, category: 'weaknesses' },
        category: 'weaknesses',
        isEditable: true
      }
    });

    const postIt = container.querySelector('.post-it');
    expect(postIt).toHaveClass('bg-red-200', 'border-red-400');
  });

  it('applies correct styling for opportunities category', () => {
    const { container } = render(SwotPostIt, {
      props: {
        item: { ...mockItem, category: 'opportunities' },
        category: 'opportunities',
        isEditable: true
      }
    });

    const postIt = container.querySelector('.post-it');
    expect(postIt).toHaveClass('bg-blue-200', 'border-blue-400');
  });

  it('applies correct styling for threats category', () => {
    const { container } = render(SwotPostIt, {
      props: {
        item: { ...mockItem, category: 'threats' },
        category: 'threats',
        isEditable: true
      }
    });

    const postIt = container.querySelector('.post-it');
    expect(postIt).toHaveClass('bg-orange-200', 'border-orange-400');
  });

  it('shows action plan indicator when action plan exists', () => {
    const { container } = render(SwotPostIt, {
      props: {
        item: mockItem,
        category: 'strengths',
        isEditable: true
      }
    });

    // Should show the action plan indicator (purple badge with cog icon)
    const indicator = container.querySelector('.bg-purple-500');
    expect(indicator).toBeInTheDocument();
  });

  it('does not show action plan indicator when action plan is empty', () => {
    const { container } = render(SwotPostIt, {
      props: {
        item: { ...mockItem, actionPlan: '' },
        category: 'strengths',
        isEditable: true
      }
    });

    // Should not show the action plan indicator
    const indicator = container.querySelector('.bg-purple-500');
    expect(indicator).not.toBeInTheDocument();
  });

  it('shows edit and delete buttons on hover when editable', () => {
    render(SwotPostIt, {
      props: {
        item: mockItem,
        category: 'strengths',
        isEditable: true
      }
    });

    // Buttons should be present but initially hidden (opacity-0)
    const editButton = screen.getByTitle('Modifier');
    const deleteButton = screen.getByTitle('Supprimer');
    
    expect(editButton).toBeInTheDocument();
    expect(deleteButton).toBeInTheDocument();
  });

  it('does not show action buttons when not editable', () => {
    render(SwotPostIt, {
      props: {
        item: mockItem,
        category: 'strengths',
        isEditable: false
      }
    });

    // Buttons should not be present when not editable
    expect(screen.queryByTitle('Modifier')).not.toBeInTheDocument();
    expect(screen.queryByTitle('Supprimer')).not.toBeInTheDocument();
  });

  it('emits update event when clicked and editable', async () => {
    const component = render(SwotPostIt, {
      props: {
        item: mockItem,
        category: 'strengths',
        isEditable: true
      }
    });

    let updateEvent: any = null;
    component.component.$on('update', (event) => {
      updateEvent = event.detail;
    });

    const postIt = screen.getByText('Force importante').closest('.post-it');
    await fireEvent.click(postIt!);

    expect(updateEvent).toEqual({ item: mockItem });
  });

  it('does not emit update event when clicked and not editable', async () => {
    const component = render(SwotPostIt, {
      props: {
        item: mockItem,
        category: 'strengths',
        isEditable: false
      }
    });

    let updateEvent: any = null;
    component.component.$on('update', (event) => {
      updateEvent = event.detail;
    });

    const postIt = screen.getByText('Force importante').closest('.post-it');
    await fireEvent.click(postIt!);

    expect(updateEvent).toBeNull();
  });

  it('emits update event when edit button is clicked', async () => {
    const component = render(SwotPostIt, {
      props: {
        item: mockItem,
        category: 'strengths',
        isEditable: true
      }
    });

    let updateEvent: any = null;
    component.component.$on('update', (event) => {
      updateEvent = event.detail;
    });

    const editButton = screen.getByTitle('Modifier');
    await fireEvent.click(editButton);

    expect(updateEvent).toEqual({ item: mockItem });
  });

  it('emits delete event when delete button is clicked and confirmed', async () => {
    (global.confirm as any).mockReturnValue(true);

    const component = render(SwotPostIt, {
      props: {
        item: mockItem,
        category: 'strengths',
        isEditable: true
      }
    });

    let deleteEvent: any = null;
    component.component.$on('delete', (event) => {
      deleteEvent = event.detail;
    });

    const deleteButton = screen.getByTitle('Supprimer');
    await fireEvent.click(deleteButton);

    expect(global.confirm).toHaveBeenCalledWith('Êtes-vous sûr de vouloir supprimer "Force importante" ?');
    expect(deleteEvent).toEqual({ itemId: 'swot-1' });
  });

  it('does not emit delete event when delete is cancelled', async () => {
    (global.confirm as any).mockReturnValue(false);

    const component = render(SwotPostIt, {
      props: {
        item: mockItem,
        category: 'strengths',
        isEditable: true
      }
    });

    let deleteEvent: any = null;
    component.component.$on('delete', (event) => {
      deleteEvent = event.detail;
    });

    const deleteButton = screen.getByTitle('Supprimer');
    await fireEvent.click(deleteButton);

    expect(global.confirm).toHaveBeenCalled();
    expect(deleteEvent).toBeNull();
  });

  it('shows tooltip with truncated content', () => {
    const { container } = render(SwotPostIt, {
      props: {
        item: mockItem,
        category: 'strengths',
        isEditable: true
      }
    });

    const postIt = container.querySelector('.post-it');
    const title = postIt?.getAttribute('title');
    
    expect(title).toContain('Force importante');
    expect(title).toContain('Description détaillée de cette force');
    // Should be truncated at 100 characters
    expect(title?.length).toBeLessThanOrEqual(120); // Title + newlines + truncation
  });

  it('handles keyboard navigation', async () => {
    const component = render(SwotPostIt, {
      props: {
        item: mockItem,
        category: 'strengths',
        isEditable: true
      }
    });

    let updateEvent: any = null;
    component.component.$on('update', (event) => {
      updateEvent = event.detail;
    });

    const postIt = screen.getByText('Force importante').closest('.post-it');
    await fireEvent.keyDown(postIt!, { key: 'Enter' });

    expect(updateEvent).toEqual({ item: mockItem });
  });

  it('truncates long descriptions correctly', () => {
    const longDescription = 'A'.repeat(200);
    const itemWithLongDescription = {
      ...mockItem,
      description: longDescription
    };

    render(SwotPostIt, {
      props: {
        item: itemWithLongDescription,
        category: 'strengths',
        isEditable: true
      }
    });

    // The description should be truncated in the display
    const descriptionElement = screen.getByText(longDescription);
    expect(descriptionElement).toBeInTheDocument();
    expect(descriptionElement).toHaveClass('line-clamp-3');
  });
});