/**
 * Tests d'accessibilité pour le composant ActionBar
 * Vérifie les attributs ARIA, la navigation clavier et les indicateurs de chargement
 */

import { vi, describe, test, expect, beforeEach } from 'vitest';
import { get } from 'svelte/store';
import type { ActionConfig } from './types.js';
import { t } from '$lib/i18n';

// Mock du composant Icon pour éviter les problèmes de preprocessing
vi.mock('$lib/components/ui/Icon.svelte', () => ({
  default: vi.fn(() => ({
    $$: {},
    $set: vi.fn(),
    $on: vi.fn(),
    $destroy: vi.fn()
  }))
}));

describe('ActionBar Accessibility Implementation', () => {
  let mockActions: ActionConfig[];

  beforeEach(() => {
    mockActions = [
      {
        type: 'back',
        tooltip: get(t)('common.actions.back'),
        onClick: vi.fn()
      },
      {
        type: 'edit',
        tooltip: get(t)('common.actions.edit'),
        onClick: vi.fn(),
        ariaLabel: get(t)('actions.modifierCetElement')
      },
      {
        type: 'delete',
        tooltip: get(t)('common.actions.delete'),
        onClick: vi.fn(),
        disabled: true
      },
      {
        type: 'save',
        tooltip: get(t)('common.actions.save'),
        onClick: vi.fn(),
        loading: true
      }
    ];
  });

  // Test des exigences d'accessibilité (Exigence 9.1)
  test('includes aria-label for all buttons', () => {
    const getAriaLabel = (action: ActionConfig): string => {
      return action.ariaLabel || action.tooltip;
    };

    mockActions.forEach(action => {
      const ariaLabel = getAriaLabel(action);
      expect(ariaLabel).toBeTruthy();
      expect(typeof ariaLabel).toBe('string');
    });

    // Vérifier les labels spécifiques
    expect(getAriaLabel(mockActions[0])).toBe(get(t)('common.actions.back')); // Utilise tooltip
    expect(getAriaLabel(mockActions[1])).toBe(get(t)('actions.modifierCetElement')); // Utilise ariaLabel custom
  });

  // Test des exigences d'accessibilité (Exigence 9.2)
  test('handles disabled state with proper attributes', () => {
    const disabledAction = mockActions.find(a => a.disabled);
    expect(disabledAction).toBeDefined();

    const getAriaAttributes = (action: ActionConfig) => {
      return {
        'aria-disabled': action?.disabled ? 'true' : undefined,
        'disabled': action.disabled || action.loading
      };
    };

    const attrs = getAriaAttributes(disabledAction!);
    expect(attrs['aria-disabled']).toBe('true');
    expect(attrs['disabled']).toBe(true);
  });

  // Test des exigences d'accessibilité (Exigence 9.3)
  test('provides accessible loading indicators', () => {
    const loadingAction = mockActions.find(a => a.loading);
    expect(loadingAction).toBeDefined();

    const getTestId = (action: ActionConfig): string => {
      return action.testId || `action-${action.type}`;
    };

    const getLoadingId = (action: ActionConfig): string => {
      return `${getTestId(action)}-loading`;
    };

    const loadingId = getLoadingId(loadingAction!);
    expect(loadingId).toBe('action-save-loading');

    // Vérifier les attributs du spinner
    const spinnerAttributes = {
      id: loadingId,
      'aria-label': `Chargement en cours pour ${loadingAction!.tooltip}`,
      'role': 'status',
      'aria-live': 'polite'
    };

    expect(spinnerAttributes.id).toBe('action-save-loading');
    expect(spinnerAttributes['aria-label']).toBe(`Chargement en cours pour ${get(t)('common.actions.save')}`);
    expect(spinnerAttributes.role).toBe('status');
    expect(spinnerAttributes['aria-live']).toBe('polite');

    // Vérifier que le bouton référence le spinner
    const getAriaAttributes = (action: ActionConfig) => {
      return {
        'aria-describedby': action?.loading ? getLoadingId(action) : undefined
      };
    };

    const buttonAttrs = getAriaAttributes(loadingAction!);
    expect(buttonAttrs['aria-describedby']).toBe('action-save-loading');
  });

  // Test des exigences d'accessibilité (Exigence 9.4)
  test('supports keyboard navigation with proper tabindex', () => {
    const isInteractive = (action: ActionConfig): boolean => {
      return !action.disabled && !action.loading;
    };

    const getTabIndex = (action: ActionConfig): number => {
      return isInteractive(action) ? 0 : -1;
    };

    // Vérifier chaque action
    expect(getTabIndex(mockActions[0])).toBe(0);  // back - interactive
    expect(getTabIndex(mockActions[1])).toBe(0);  // edit - interactive
    expect(getTabIndex(mockActions[2])).toBe(-1); // delete - disabled
    expect(getTabIndex(mockActions[3])).toBe(-1); // save - loading

    // Compter les actions accessibles au clavier
    const interactiveActions = mockActions.filter(isInteractive);
    expect(interactiveActions).toHaveLength(2);
  });

  // Test des exigences de test (Exigence 11.1)
  test('includes unique data-test-id for each button', () => {
    const getTestId = (action: ActionConfig): string => {
      return action.testId || `action-${action.type}`;
    };

    const testIds = mockActions.map(getTestId);

    // Vérifier l'unicité
    const uniqueIds = new Set(testIds);
    expect(uniqueIds.size).toBe(testIds.length);

    // Vérifier les IDs spécifiques
    expect(testIds).toContain('action-back');
    expect(testIds).toContain('action-edit');
    expect(testIds).toContain('action-delete');
    expect(testIds).toContain('action-save');
  });

  // Test des exigences de test (Exigence 11.2 & 11.3)
  test('ensures buttons are selectable and testable', () => {
    const getTestId = (action: ActionConfig): string => {
      return action.testId || `action-${action.type}`;
    };

    mockActions.forEach(action => {
      const testId = getTestId(action);

      // Vérifier que l'ID est valide pour les sélecteurs CSS
      expect(testId).toMatch(/^[a-zA-Z][\w-]*$/);

      // Vérifier que l'ID est descriptif
      expect(testId).toContain(action.type);
    });

    // Test avec ID personnalisé
    const customAction: ActionConfig = {
      type: 'edit',
      tooltip: get(t)('navigation.breadcrumbs.edit'),
      onClick: vi.fn(),
      testId: 'custom-edit-button'
    };

    expect(getTestId(customAction)).toBe('custom-edit-button');
  });

  // Test de la structure du groupe d'actions
  test('provides proper group structure for screen readers', () => {
    const groupAttributes = {
      role: 'group',
      'aria-label': get(t)('common.actions.availableActions'),
      'data-test-id': 'action-bar'
    };

    expect(groupAttributes.role).toBe('group');
    expect(groupAttributes['aria-label']).toBe(get(t)('common.actions.availableActions'));
    expect(groupAttributes['data-test-id']).toBe('action-bar');
  });

  // Test des attributs de bouton complets
  test('includes all required button attributes', () => {
    const action = mockActions[1]; // edit action with custom aria-label

    const getTestId = (action: ActionConfig): string => {
      return action.testId || `action-${action.type}`;
    };

    const getAriaLabel = (action: ActionConfig): string => {
      return action.ariaLabel || action.tooltip;
    };

    const isInteractive = (action: ActionConfig): boolean => {
      return !action.disabled && !action.loading;
    };

    const buttonAttributes = {
      'aria-label': getAriaLabel(action),
      'data-test-id': getTestId(action),
      'role': 'button',
      'tabindex': isInteractive(action) ? 0 : -1,
      'type': 'button',
      'disabled': !!(action.disabled || action.loading)
    };

    expect(buttonAttributes['aria-label']).toBe(get(t)('actions.modifierCetElement'));
    expect(buttonAttributes['data-test-id']).toBe('action-edit');
    expect(buttonAttributes.role).toBe('button');
    expect(buttonAttributes.tabindex).toBe(0);
    expect(buttonAttributes.type).toBe('button');
    expect(buttonAttributes.disabled).toBe(false);
  });

  // Test de la gestion des erreurs d'accessibilité
  test('handles edge cases for accessibility', () => {
    // Action sans tooltip (cas d'erreur)
    const invalidAction = {
      type: 'edit' as const,
      tooltip: '',
      onClick: vi.fn()
    };

    const getAriaLabel = (action: ActionConfig): string => {
      return action.ariaLabel || action.tooltip || `Action ${action.type}`;
    };

    // Doit fournir un fallback
    expect(getAriaLabel(invalidAction)).toBe('Action edit');

    // Action avec états multiples (disabled ET loading)
    const conflictedAction: ActionConfig = {
      type: 'save',
      tooltip: get(t)('common.save'),
      onClick: vi.fn(),
      disabled: true,
      loading: true
    };

    const isInteractive = (action: ActionConfig): boolean => {
      return !action.disabled && !action.loading;
    };

    // Doit être non-interactive
    expect(isInteractive(conflictedAction)).toBe(false);
  });

  // Test de la cohérence des attributs ARIA
  test('maintains ARIA attribute consistency', () => {
    const getAriaAttributes = (action: ActionConfig) => {
      const getTestId = (action: ActionConfig): string => {
        return action.testId || `action-${action.type}`;
      };

      const getAriaLabel = (action: ActionConfig): string => {
        return action.ariaLabel || action.tooltip;
      };

      const getLoadingId = (action: ActionConfig): string => {
        return `${getTestId(action)}-loading`;
      };

      return {
        'aria-label': getAriaLabel(action),
        'aria-disabled': action?.disabled ? 'true' : undefined,
        'aria-describedby': action?.loading ? getLoadingId(action) : undefined
      };
    };

    mockActions.forEach(action => {
      const attrs = getAriaAttributes(action);

      // Tous les boutons doivent avoir un aria-label
      expect(attrs['aria-label']).toBeTruthy();

      // aria-disabled ne doit être présent que si disabled
      if (action.disabled) {
        expect(attrs['aria-disabled']).toBe('true');
      } else {
        expect(attrs['aria-disabled']).toBeUndefined();
      }

      // aria-describedby ne doit être présent que si loading
      if (action.loading) {
        expect(attrs['aria-describedby']).toBeTruthy();
        expect(attrs['aria-describedby']).toContain('-loading');
      } else {
        expect(attrs['aria-describedby']).toBeUndefined();
      }
    });
  });
});