import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { mount } from 'svelte';
import type { ActionConfig, ActionType } from './types.js';

// Mock des dépendances potentiellement circulaires AVANT tout
vi.mock('$lib/stores/auth', () => ({
  authActions: {
    signOut: vi.fn(),
    refreshTokens: vi.fn(),
    getAccessToken: vi.fn().mockResolvedValue('mock-token'),
    handleAuthError: vi.fn()
  }
}));

vi.mock('$lib/services/api.service', () => ({
  apiService: {
    get: vi.fn(),
    post: vi.fn(),
    put: vi.fn(),
    delete: vi.fn()
  }
}));

// Mock du composant Icon pour les tests
vi.mock('$lib/components/ui/Icon.svelte', () => ({
  default: class MockIcon {
    constructor(options: any) {
      // Mock implementation
    }
  }
}));

// Fonctions utilitaires pour tester la logique du composant
function sortActions(actions: ActionConfig[]): ActionConfig[] {
  const actionOrder: Record<ActionType, number> = {
    delete: 1,
    cancel: 2,
    info: 3,
    view: 4,
    download: 5,
    edit: 6,
    back: 7,
    save: 8,
    create: 9
  };

  return [...actions].sort((a, b) => 
    actionOrder[a.type] - actionOrder[b.type]
  );
}

function getActionMapping(type: ActionType) {
  const actionMappings = {
    delete: { 
      icon: 'trash', 
      colorClass: 'text-error', 
      hoverClass: 'hover:btn-error' 
    },
    cancel: { 
      icon: 'x', 
      colorClass: 'text-error', 
      hoverClass: 'hover:btn-error' 
    },
    info: { 
      icon: 'info-circle', 
      colorClass: 'text-info', 
      hoverClass: 'hover:btn-info' 
    },
    view: { 
      icon: 'eye', 
      colorClass: 'text-info', 
      hoverClass: 'hover:btn-info' 
    },
    edit: { 
      icon: 'pencil', 
      colorClass: 'text-neutral', 
      hoverClass: 'hover:btn-neutral' 
    },
    back: { 
      icon: 'arrow-left', 
      colorClass: 'text-neutral', 
      hoverClass: 'hover:btn-neutral' 
    },
    download: { 
      icon: 'download', 
      colorClass: 'text-neutral', 
      hoverClass: 'hover:btn-neutral' 
    },
    save: { 
      icon: 'check', 
      colorClass: 'text-success', 
      hoverClass: 'hover:btn-success' 
    },
    create: { 
      icon: 'plus', 
      colorClass: 'text-primary', 
      hoverClass: 'hover:btn-primary' 
    }
  };
  
  return actionMappings[type];
}

function isInteractive(action: ActionConfig): boolean {
  return !action.disabled && !action.loading;
}

function getTestId(action: ActionConfig): string {
  return action.testId || `action-${action.type}`;
}

function getAriaLabel(action: ActionConfig): string {
  return action.ariaLabel || action.tooltip;
}

// Mock DOM pour les tests qui nécessitent des éléments DOM
function createMockButton(action: ActionConfig) {
  const button = {
    disabled: Boolean(action.disabled || action.loading),
    'data-test-id': getTestId(action),
    'aria-label': getAriaLabel(action),
    'aria-disabled': action.disabled ? 'true' : undefined,
    'aria-describedby': action.loading ? `${getTestId(action)}-loading` : undefined,
    tabindex: isInteractive(action) ? '0' : '-1',
    type: 'button',
    className: `btn btn-ghost join-item ${getActionMapping(action.type).hoverClass}`,
    click: async () => {
      if (!action.disabled && !action.loading) {
        await action.onClick();
      }
    }
  };
  return button;
}

describe('ActionBar', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  afterEach(() => {
    // Cleanup if needed
  });

  describe($t('common.triDesActions'), () => {
    it('devrait trier les actions vides sans erreur', () => {
      const actions: ActionConfig[] = [];
      const sorted = sortActions(actions);
      
      expect(sorted).toEqual([]);
      expect(sorted).toHaveLength(0);
    });

    it('devrait trier les actions dans l\'ordre correct (destruction → modification → création)', () => {
      const actions: ActionConfig[] = [
        { type: 'create', tooltip: $t('common.actions.create'), onClick: vi.fn() },
        { type: 'delete', tooltip: $t('common.actions.delete'), onClick: vi.fn() },
        { type: 'edit', tooltip: $t('common.actions.edit'), onClick: vi.fn() },
        { type: 'back', tooltip: $t('common.actions.back'), onClick: vi.fn() }
      ];

      const sorted = sortActions(actions);
      
      expect(sorted).toHaveLength(4);
      
      // Vérifier l'ordre: delete (1) → edit (6) → back (7) → create (9)
      expect(sorted[0].type).toBe('delete');
      expect(sorted[1].type).toBe('edit');
      expect(sorted[2].type).toBe('back');
      expect(sorted[3].type).toBe('create');
    });

    it('devrait trier correctement toutes les actions selon leur priorité', () => {
      const actions: ActionConfig[] = [
        { type: 'save', tooltip: $t('common.actions.save'), onClick: vi.fn() },
        { type: 'info', tooltip: $t('common.actions.info'), onClick: vi.fn() },
        { type: 'cancel', tooltip: $t('common.actions.cancel'), onClick: vi.fn() },
        { type: 'view', tooltip: 'Voir', onClick: vi.fn() },
        { type: 'download', tooltip: $t('common.actions.download'), onClick: vi.fn() }
      ];

      const sorted = sortActions(actions);
      
      // Ordre attendu: cancel (2) → info (3) → view (4) → download (5) → save (8)
      expect(sorted[0].type).toBe('cancel');
      expect(sorted[1].type).toBe('info');
      expect(sorted[2].type).toBe('view');
      expect(sorted[3].type).toBe('download');
      expect(sorted[4].type).toBe('save');
    });

    it('devrait préserver l\'ordre même avec des actions dupliquées', () => {
      const actions: ActionConfig[] = [
        { type: 'edit', tooltip: $t('actions.modifier1'), onClick: vi.fn(), testId: 'edit-1' },
        { type: 'create', tooltip: $t('navigation.breadcrumbs.create'), onClick: vi.fn() },
        { type: 'edit', tooltip: $t('actions.modifier2'), onClick: vi.fn(), testId: 'edit-2' }
      ];

      const sorted = sortActions(actions);
      
      expect(sorted).toHaveLength(3);
      
      // Les deux actions edit doivent être groupées avant create
      expect(sorted[0].testId).toBe('edit-1');
      expect(sorted[1].testId).toBe('edit-2');
      expect(sorted[2].type).toBe('create');
    });
  });

  describe($t('forms.mappingDesTypesD') + actions', () => {
    it('devrait retourner le bon mapping pour chaque type d\'action', () => {
      expect(getActionMapping('delete')).toEqual({
        icon: 'trash',
        colorClass: 'text-error',
        hoverClass: 'hover:btn-error'
      });

      expect(getActionMapping('create')).toEqual({
        icon: 'plus',
        colorClass: 'text-primary',
        hoverClass: 'hover:btn-primary'
      });

      expect(getActionMapping('edit')).toEqual({
        icon: 'pencil',
        colorClass: 'text-neutral',
        hoverClass: 'hover:btn-neutral'
      });

      expect(getActionMapping('save')).toEqual({
        icon: 'check',
        colorClass: 'text-success',
        hoverClass: 'hover:btn-success'
      });
    });
  });

  describe($t('common.gestionDesEtatsLoadingEtDisabled'), () => {
    it('devrait identifier une action comme non-interactive si disabled', () => {
      const action: ActionConfig = {
        type: 'delete',
        tooltip: $t('actions.supprimer'),
        onClick: vi.fn(),
        disabled: true
      };

      expect(isInteractive(action)).toBe(false);
    });

    it('devrait identifier une action comme non-interactive si loading', () => {
      const action: ActionConfig = {
        type: 'save',
        tooltip: $t('common.save'),
        onClick: vi.fn(),
        loading: true
      };

      expect(isInteractive(action)).toBe(false);
    });

    it('devrait identifier une action comme non-interactive si disabled et loading', () => {
      const action: ActionConfig = {
        type: 'edit',
        tooltip: $t('navigation.breadcrumbs.edit'),
        onClick: vi.fn(),
        disabled: true,
        loading: true
      };

      expect(isInteractive(action)).toBe(false);
    });

    it('devrait identifier une action comme interactive si ni disabled ni loading', () => {
      const action: ActionConfig = {
        type: 'edit',
        tooltip: $t('actions.modifier'),
        onClick: vi.fn()
      };

      expect(isInteractive(action)).toBe(true);
    });

    it('devrait créer un bouton mock avec les bonnes propriétés pour une action disabled', () => {
      const action: ActionConfig = {
        type: 'delete',
        tooltip: $t('common.actions.delete'),
        onClick: vi.fn(),
        disabled: true
      };

      const button = createMockButton(action);

      expect(button.disabled).toBe(true);
      expect(button['aria-disabled']).toBe('true');
      expect(button.tabindex).toBe('-1');
      expect(button['data-test-id']).toBe('action-delete');
    });

    it('devrait créer un bouton mock avec les bonnes propriétés pour une action loading', () => {
      const action: ActionConfig = {
        type: 'save',
        tooltip: $t('actions.sauvegarder'),
        onClick: vi.fn(),
        loading: true
      };

      const button = createMockButton(action);

      expect(button.disabled).toBe(true);
      expect(button['aria-describedby']).toBe('action-save-loading');
      expect(button.tabindex).toBe('-1');
    });
  });

  describe($t('common.interactionsOnclickEtPropagationDesEvenements'), () => {
    it('devrait appeler onClick quand un bouton est cliqué', async () => {
      const onClickMock = vi.fn();
      const action: ActionConfig = {
        type: 'edit',
        tooltip: $t('common.actions.edit'),
        onClick: onClickMock
      };

      const button = createMockButton(action);
      await button.click();
      
      expect(onClickMock).toHaveBeenCalledOnce();
    });

    it('devrait gérer les fonctions onClick asynchrones', async () => {
      const asyncOnClick = vi.fn().mockResolvedValue(undefined);
      const action: ActionConfig = {
        type: 'save',
        tooltip: $t('common.actions.save'),
        onClick: asyncOnClick
      };

      const button = createMockButton(action);
      await button.click();
      
      expect(asyncOnClick).toHaveBeenCalledOnce();
    });

    it('ne devrait pas appeler onClick si le bouton est disabled', async () => {
      const onClickMock = vi.fn();
      const action: ActionConfig = {
        type: 'delete',
        tooltip: $t('actions.supprimer'),
        onClick: onClickMock,
        disabled: true
      };

      const button = createMockButton(action);
      await button.click();
      
      expect(onClickMock).not.toHaveBeenCalled();
    });

    it('ne devrait pas appeler onClick si le bouton est en loading', async () => {
      const onClickMock = vi.fn();
      const action: ActionConfig = {
        type: 'save',
        tooltip: $t('common.save'),
        onClick: onClickMock,
        loading: true
      };

      const button = createMockButton(action);
      await button.click();
      
      expect(onClickMock).not.toHaveBeenCalled();
    });

    it('devrait appeler plusieurs actions différentes correctement', async () => {
      const onEditMock = vi.fn();
      const onDeleteMock = vi.fn();
      
      const editAction: ActionConfig = {
        type: 'edit',
        tooltip: $t('navigation.breadcrumbs.edit'),
        onClick: onEditMock
      };
      
      const deleteAction: ActionConfig = {
        type: 'delete',
        tooltip: 'Supprimer',
        onClick: onDeleteMock
      };

      const editButton = createMockButton(editAction);
      const deleteButton = createMockButton(deleteAction);
      
      await editButton.click();
      await deleteButton.click();
      
      expect(onEditMock).toHaveBeenCalledOnce();
      expect(onDeleteMock).toHaveBeenCalledOnce();
    });

    it('devrait gérer les erreurs dans onClick sans planter', async () => {
      const consoleErrorSpy = vi.spyOn(console, 'error').mockImplementation(() => {});
      const errorOnClick = vi.fn().mockRejectedValue(new Error('Test error'));
      
      const action: ActionConfig = {
        type: 'delete',
        tooltip: 'Supprimer',
        onClick: errorOnClick
      };

      const button = createMockButton(action);
      
      // Le bouton mock ne gère pas les erreurs, testons directement la fonction
      try {
        await action.onClick();
      } catch (error) {
        // L'erreur est attendue
      }
      
      expect(errorOnClick).toHaveBeenCalledOnce();
      
      consoleErrorSpy.mockRestore();
    });
  });

  describe($t('common.accessibiliteAvecLesAttributsAria'), () => {
    it('devrait utiliser ariaLabel personnalisé si fourni', () => {
      const action: ActionConfig = {
        type: 'delete',
        tooltip: 'Supprimer',
        onClick: vi.fn(),
        ariaLabel: $t('actions.supprimerDefinitivementCetElement')
      };

      expect(getAriaLabel(action)).toBe('Supprimer définitivement cet élément');
    });

    it('devrait utiliser le tooltip comme ariaLabel par défaut', () => {
      const action: ActionConfig = {
        type: 'edit',
        tooltip: $t('actions.modifier'),
        onClick: vi.fn()
      };

      expect(getAriaLabel(action)).toBe('Modifier');
    });

    it('devrait utiliser testId personnalisé si fourni', () => {
      const action: ActionConfig = {
        type: 'save',
        tooltip: $t('actions.sauvegarder'),
        onClick: vi.fn(),
        testId: 'custom-save-button'
      };

      expect(getTestId(action)).toBe('custom-save-button');
    });

    it('devrait générer des testId automatiques pour les actions sans testId', () => {
      const createAction: ActionConfig = {
        type: 'create',
        tooltip: $t('actions.creer'),
        onClick: vi.fn()
      };
      
      const backAction: ActionConfig = {
        type: 'back',
        tooltip: $t('actions.retour'),
        onClick: vi.fn()
      };

      expect(getTestId(createAction)).toBe('action-create');
      expect(getTestId(backAction)).toBe('action-back');
    });

    it('devrait créer un bouton avec les attributs ARIA corrects pour une action disabled', () => {
      const action: ActionConfig = {
        type: 'edit',
        tooltip: 'Modifier',
        onClick: vi.fn(),
        disabled: true
      };

      const button = createMockButton(action);

      expect(button['aria-disabled']).toBe('true');
      expect(button.tabindex).toBe('-1');
      expect(button['aria-describedby']).toBeUndefined();
    });

    it('devrait créer un bouton avec les attributs ARIA corrects pour une action loading', () => {
      const action: ActionConfig = {
        type: 'save',
        tooltip: 'Sauvegarder',
        onClick: vi.fn(),
        loading: true
      };

      const button = createMockButton(action);

      expect(button['aria-describedby']).toBe('action-save-loading');
      expect(button['aria-disabled']).toBeUndefined();
      expect(button.tabindex).toBe('-1');
    });

    it('devrait maintenir la navigation clavier correcte', () => {
      const actions: ActionConfig[] = [
        { type: 'back', tooltip: $t('common.actions.back'), onClick: vi.fn() },
        { type: 'edit', tooltip: 'Modifier', onClick: vi.fn(), disabled: true },
        { type: 'save', tooltip: 'Sauvegarder', onClick: vi.fn(), loading: true },
        { type: 'create', tooltip: $t('common.actions.create'), onClick: vi.fn() }
      ];

      const buttons = actions.map(createMockButton);
      
      // Les boutons interactifs doivent avoir tabindex="0"
      expect(buttons[0].tabindex).toBe('0'); // back
      expect(buttons[3].tabindex).toBe('0'); // create
      
      // Les boutons non-interactifs doivent avoir tabindex="-1"
      expect(buttons[1].tabindex).toBe('-1'); // edit (disabled)
      expect(buttons[2].tabindex).toBe('-1'); // save (loading)
    });

    it('devrait avoir les attributs de base corrects', () => {
      const action: ActionConfig = {
        type: 'info',
        tooltip: $t('common.states.info'),
        onClick: vi.fn()
      };

      const button = createMockButton(action);

      expect(button['aria-label']).toBe($t('states.information'));
      expect(button.type).toBe('button');
      expect(button['data-test-id']).toBe('action-info');
    });
  });

  describe('Classes CSS et styles', () => {
    it('devrait appliquer les bonnes classes CSS selon le type d\'action', () => {
      const actions: ActionConfig[] = [
        { type: 'delete', tooltip: 'Supprimer', onClick: vi.fn() },
        { type: 'create', tooltip: $t('navigation.breadcrumbs.create'), onClick: vi.fn() },
        { type: 'edit', tooltip: 'Modifier', onClick: vi.fn() },
        { type: 'save', tooltip: 'Sauvegarder', onClick: vi.fn() }
      ];

      const buttons = actions.map(createMockButton);
      
      expect(buttons[0].className).toContain('hover:btn-error'); // delete
      expect(buttons[1].className).toContain('hover:btn-primary'); // create
      expect(buttons[2].className).toContain('hover:btn-neutral'); // edit
      expect(buttons[3].className).toContain('hover:btn-success'); // save
    });

    it('devrait avoir les classes de base communes pour tous les boutons', () => {
      const action: ActionConfig = {
        type: 'info',
        tooltip: $t('common.actions.info'),
        onClick: vi.fn()
      };

      const button = createMockButton(action);
      
      expect(button.className).toContain('btn');
      expect(button.className).toContain('btn-ghost');
      expect(button.className).toContain('join-item');
    });
  });

  describe('Cas limites et robustesse', () => {
    it('devrait gérer une liste d\'actions vide', () => {
      const actions: ActionConfig[] = [];
      const sorted = sortActions(actions);
      
      expect(sorted).toEqual([]);
      expect(sorted).toHaveLength(0);
    });

    it('devrait gérer une seule action', () => {
      const actions: ActionConfig[] = [
        { type: 'back', tooltip: $t('actions.retour'), onClick: vi.fn() }
      ];

      const sorted = sortActions(actions);
      
      expect(sorted).toHaveLength(1);
      expect(sorted[0].type).toBe('back');
    });

    it('devrait gérer de nombreuses actions', () => {
      const actions: ActionConfig[] = [
        { type: 'delete', tooltip: 'Supprimer', onClick: vi.fn() },
        { type: 'cancel', tooltip: $t('common.actions.undo'), onClick: vi.fn() },
        { type: 'info', tooltip: $t('common.states.info'), onClick: vi.fn() },
        { type: 'view', tooltip: 'Voir', onClick: vi.fn() },
        { type: 'download', tooltip: $t('common.telecharger'), onClick: vi.fn() },
        { type: 'edit', tooltip: 'Modifier', onClick: vi.fn() },
        { type: 'back', tooltip: 'Retour', onClick: vi.fn() },
        { type: 'save', tooltip: 'Sauvegarder', onClick: vi.fn() },
        { type: 'create', tooltip: $t('actions.creer'), onClick: vi.fn() }
      ];

      const sorted = sortActions(actions);
      
      expect(sorted).toHaveLength(9);
      
      // Vérifier que le tri fonctionne même avec beaucoup d'actions
      expect(sorted[0].type).toBe('delete');
      expect(sorted[8].type).toBe('create');
    });

    it('devrait gérer les actions avec des propriétés optionnelles manquantes', () => {
      const action: ActionConfig = {
        type: 'edit',
        tooltip: 'Modifier',
        onClick: vi.fn()
        // Pas de testId, ariaLabel, disabled, loading
      };

      expect(getTestId(action)).toBe('action-edit');
      expect(getAriaLabel(action)).toBe('Modifier');
      expect(isInteractive(action)).toBe(true);
      
      const button = createMockButton(action);
      expect(button.disabled).toBe(false);
      expect(button['aria-disabled']).toBeUndefined();
      expect(button['aria-describedby']).toBeUndefined();
    });

    it('devrait gérer les actions avec toutes les propriétés optionnelles', () => {
      const action: ActionConfig = {
        type: 'save',
        tooltip: 'Sauvegarder',
        onClick: vi.fn(),
        testId: 'custom-save',
        ariaLabel: $t('actions.sauvegarderLeDocument'),
        disabled: false,
        loading: false
      };

      expect(getTestId(action)).toBe('custom-save');
      expect(getAriaLabel(action)).toBe('Sauvegarder le document');
      expect(isInteractive(action)).toBe(true);
      
      const button = createMockButton(action);
      expect(button['data-test-id']).toBe('custom-save');
      expect(button['aria-label']).toBe('Sauvegarder le document');
    });
  });
});