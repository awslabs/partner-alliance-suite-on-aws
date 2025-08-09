import { render, fireEvent, screen, waitFor } from '@testing-library/svelte/svelte5';
import { describe, it, expect, vi } from 'vitest';
import SwotItemEditor from './SwotItemEditor.svelte';
import type { SwotItem } from '$lib/types/domains.types';

// Mock Icon component
vi.mock('$lib/components/ui/Icon.svelte', () => ({
  default: vi.fn(() => ({ $$: {} }))
}));

describe.skip('SwotItemEditor', () => {
  const mockItem: SwotItem = {
    id: 'swot-1',
    businessPlanId: 'bp-123',
    category: 'strengths',
    title: 'Force existante',
    description: 'Description de la force existante',
    actionPlan: 'Plan d\'action existant',
    position: { x: 50, y: 50 },
    createdAt: '2024-01-01T00:00:00Z',
    updatedAt: '2024-01-01T00:00:00Z',
    createdBy: 'user-1'
  };

  it('does not render when isOpen is false', () => {
    render(SwotItemEditor, {
      props: {
        item: null,
        category: 'strengths',
        isOpen: false
      }
    });

    expect(screen.queryByText('Créer une force')).not.toBeInTheDocument();
  });

  it('renders create modal when isOpen is true and no item', () => {
    render(SwotItemEditor, {
      props: {
        item: null,
        category: 'strengths',
        isOpen: true
      }
    });

    expect(screen.getByText('Créer une force')).toBeInTheDocument();
    expect(screen.getByText('Ajoutez une nouvelle de cette force')).toBeInTheDocument();
  });

  it('renders edit modal when isOpen is true and item exists', () => {
    render(SwotItemEditor, {
      props: {
        item: mockItem,
        category: 'strengths',
        isOpen: true
      }
    });

    expect(screen.getByText('Modifier une force')).toBeInTheDocument();
    expect(screen.getByText('Modifiez les informations de cette force')).toBeInTheDocument();
  });

  it('shows correct labels and placeholders for strengths category', () => {
    render(SwotItemEditor, {
      props: {
        item: null,
        category: 'strengths',
        isOpen: true
      }
    });

    expect(screen.getByText('Comment accélérer/amplifier cette force ?')).toBeInTheDocument();
    expect(screen.getByPlaceholderText('Décrivez comment vous pouvez tirer parti de cette force...')).toBeInTheDocument();
  });

  it('shows correct labels and placeholders for weaknesses category', () => {
    render(SwotItemEditor, {
      props: {
        item: null,
        category: 'weaknesses',
        isOpen: true
      }
    });

    expect(screen.getByText('Comment adresser/corriger cette faiblesse ?')).toBeInTheDocument();
    expect(screen.getByPlaceholderText('Décrivez comment vous pouvez corriger cette faiblesse...')).toBeInTheDocument();
  });

  it('shows correct labels and placeholders for opportunities category', () => {
    render(SwotItemEditor, {
      props: {
        item: null,
        category: 'opportunities',
        isOpen: true
      }
    });

    expect(screen.getByText('Comment saisir/accélérer cette opportunité ?')).toBeInTheDocument();
    expect(screen.getByPlaceholderText('Décrivez comment vous pouvez saisir cette opportunité...')).toBeInTheDocument();
  });

  it('shows correct labels and placeholders for threats category', () => {
    render(SwotItemEditor, {
      props: {
        item: null,
        category: 'threats',
        isOpen: true
      }
    });

    expect(screen.getByText('Comment mitiger/adresser ce risque ?')).toBeInTheDocument();
    expect(screen.getByPlaceholderText('Décrivez comment vous pouvez mitiger ce risque...')).toBeInTheDocument();
  });

  it('pre-fills form when editing existing item', () => {
    render(SwotItemEditor, {
      props: {
        item: mockItem,
        category: 'strengths',
        isOpen: true
      }
    });

    const titleInput = screen.getByDisplayValue('Force existante');
    const descriptionTextarea = screen.getByDisplayValue('Description de la force existante');
    const actionPlanTextarea = screen.getByDisplayValue('Plan d\'action existant');

    expect(titleInput).toBeInTheDocument();
    expect(descriptionTextarea).toBeInTheDocument();
    expect(actionPlanTextarea).toBeInTheDocument();
  });

  it('validates required fields', async () => {
    render(SwotItemEditor, {
      props: {
        item: null,
        category: 'strengths',
        isOpen: true
      }
    });

    const saveButton = screen.getByText('Créer');
    expect(saveButton).toBeDisabled();

    // Fill title only
    const titleInput = screen.getByPlaceholderText('Titre concis de cette force');
    await fireEvent.input(titleInput, { target: { value: 'Test title' } });

    // Should still be disabled without description
    expect(saveButton).toBeDisabled();

    // Fill description
    const descriptionTextarea = screen.getByPlaceholderText('Décrivez en détail cette force');
    await fireEvent.input(descriptionTextarea, { target: { value: 'Test description' } });

    // Should now be enabled
    await waitFor(() => {
      expect(saveButton).not.toBeDisabled();
    });
  });

  it('shows character counts for all fields', async () => {
    render(SwotItemEditor, {
      props: {
        item: null,
        category: 'strengths',
        isOpen: true
      }
    });

    // Initial counts should be 0
    expect(screen.getByText('0/100 caractères')).toBeInTheDocument();
    expect(screen.getByText('0/500 caractères')).toBeInTheDocument();
    expect(screen.getByText('0/500 caractères (optionnel)')).toBeInTheDocument();

    // Type in title field
    const titleInput = screen.getByPlaceholderText('Titre concis de cette force');
    await fireEvent.input(titleInput, { target: { value: 'Test' } });

    expect(screen.getByText('4/100 caractères')).toBeInTheDocument();
  });

  it('emits save event with correct data when form is submitted', async () => {
    const component = render(SwotItemEditor, {
      props: {
        item: null,
        category: 'strengths',
        isOpen: true
      }
    });

    let saveEvent: any = null;
    component.component.$on('save', (event) => {
      saveEvent = event.detail;
    });

    // Fill form
    const titleInput = screen.getByPlaceholderText('Titre concis de cette force');
    const descriptionTextarea = screen.getByPlaceholderText('Décrivez en détail cette force');
    const actionPlanTextarea = screen.getByPlaceholderText('Décrivez comment vous pouvez tirer parti de cette force...');

    await fireEvent.input(titleInput, { target: { value: 'Test Force' } });
    await fireEvent.input(descriptionTextarea, { target: { value: 'Test Description' } });
    await fireEvent.input(actionPlanTextarea, { target: { value: 'Test Action Plan' } });

    // Submit form
    const saveButton = screen.getByText('Créer');
    await fireEvent.click(saveButton);

    expect(saveEvent).toBeTruthy();
    expect(saveEvent.item.title).toBe('Test Force');
    expect(saveEvent.item.description).toBe('Test Description');
    expect(saveEvent.item.actionPlan).toBe('Test Action Plan');
    expect(saveEvent.item.category).toBe('strengths');
  });

  it('emits save event with updated data when editing existing item', async () => {
    const component = render(SwotItemEditor, {
      props: {
        item: mockItem,
        category: 'strengths',
        isOpen: true
      }
    });

    let saveEvent: any = null;
    component.component.$on('save', (event) => {
      saveEvent = event.detail;
    });

    // Modify title
    const titleInput = screen.getByDisplayValue('Force existante');
    await fireEvent.input(titleInput, { target: { value: 'Force modifiée' } });

    // Submit form
    const saveButton = screen.getByText('Modifier');
    await fireEvent.click(saveButton);

    expect(saveEvent).toBeTruthy();
    expect(saveEvent.item.id).toBe('swot-1');
    expect(saveEvent.item.title).toBe('Force modifiée');
    expect(saveEvent.item.description).toBe('Description de la force existante');
  });

  it('emits cancel event when cancel button is clicked', async () => {
    const component = render(SwotItemEditor, {
      props: {
        item: null,
        category: 'strengths',
        isOpen: true
      }
    });

    let cancelEvent = false;
    component.component.$on('cancel', () => {
      cancelEvent = true;
    });

    const cancelButton = screen.getByText('Annuler');
    await fireEvent.click(cancelButton);

    expect(cancelEvent).toBe(true);
  });

  it('emits cancel event when close button is clicked', async () => {
    const component = render(SwotItemEditor, {
      props: {
        item: null,
        category: 'strengths',
        isOpen: true
      }
    });

    let cancelEvent = false;
    component.component.$on('cancel', () => {
      cancelEvent = true;
    });

    // Find close button (X button)
    const closeButton = screen.getByTitle('Close') || screen.getByRole('button', { name: /close/i });
    await fireEvent.click(closeButton);

    expect(cancelEvent).toBe(true);
  });

  it('handles keyboard shortcuts', async () => {
    const component = render(SwotItemEditor, {
      props: {
        item: null,
        category: 'strengths',
        isOpen: true
      }
    });

    let cancelEvent = false;
    let saveEvent: any = null;

    component.component.$on('cancel', () => {
      cancelEvent = true;
    });

    component.component.$on('save', (event) => {
      saveEvent = event.detail;
    });

    const modal = screen.getByRole('dialog') || document.querySelector('.modal');

    // Test Escape key
    await fireEvent.keyDown(modal!, { key: 'Escape' });
    expect(cancelEvent).toBe(true);

    // Reset and test Ctrl+Enter (need valid form first)
    cancelEvent = false;
    const titleInput = screen.getByPlaceholderText('Titre concis de cette force');
    const descriptionTextarea = screen.getByPlaceholderText('Décrivez en détail cette force');

    await fireEvent.input(titleInput, { target: { value: 'Test' } });
    await fireEvent.input(descriptionTextarea, { target: { value: 'Test desc' } });

    await fireEvent.keyDown(modal!, { key: 'Enter', ctrlKey: true });
    expect(saveEvent).toBeTruthy();
  });

  it('trims whitespace from form inputs', async () => {
    const component = render(SwotItemEditor, {
      props: {
        item: null,
        category: 'strengths',
        isOpen: true
      }
    });

    let saveEvent: any = null;
    component.component.$on('save', (event) => {
      saveEvent = event.detail;
    });

    // Fill form with whitespace
    const titleInput = screen.getByPlaceholderText('Titre concis de cette force');
    const descriptionTextarea = screen.getByPlaceholderText('Décrivez en détail cette force');
    const actionPlanTextarea = screen.getByPlaceholderText('Décrivez comment vous pouvez tirer parti de cette force...');

    await fireEvent.input(titleInput, { target: { value: '  Test Force  ' } });
    await fireEvent.input(descriptionTextarea, { target: { value: '  Test Description  ' } });
    await fireEvent.input(actionPlanTextarea, { target: { value: '  Test Action  ' } });

    // Submit form
    const saveButton = screen.getByText('Créer');
    await fireEvent.click(saveButton);

    expect(saveEvent.item.title).toBe('Test Force');
    expect(saveEvent.item.description).toBe('Test Description');
    expect(saveEvent.item.actionPlan).toBe('Test Action');
  });

  it('shows keyboard shortcuts help', () => {
    render(SwotItemEditor, {
      props: {
        item: null,
        category: 'strengths',
        isOpen: true
      }
    });

    expect(screen.getByText('Raccourcis :')).toBeInTheDocument();
    expect(screen.getByText('Échap')).toBeInTheDocument();
    expect(screen.getByText('Ctrl')).toBeInTheDocument();
    expect(screen.getByText('Entrée')).toBeInTheDocument();
  });
});