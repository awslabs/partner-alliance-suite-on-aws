# Document de Conception

## Vue d'ensemble

Cette conception détaille l'implémentation d'un système standardisé de barres d'actions pour l'application Partner Alliance Suite on AWS. Le système se base sur un composant centralisé `ActionBar` qui garantit la cohérence visuelle et comportementale à travers toute l'application.

## Architecture

### Composants Principaux

```
ActionBar (Composant centralisé)
├── ActionButton (Sous-composant)
├── ActionConfig (Interface de configuration)
└── ActionType (Énumération des types)
```

### Hiérarchie des Composants

```mermaid
graph TD
    A[Page Layout] --> B[Header Section]
    B --> C[Title Area]
    B --> D[ActionBar]
    D --> E[ActionButton 1]
    D --> F[ActionButton 2]
    D --> G[ActionButton N]
    E --> H[Icon Component]
    E --> I[Tooltip]
```

## Composants et Interfaces

### 1. Interface ActionConfig

```typescript
export interface ActionConfig {
  type: ActionType;
  tooltip: string;
  onClick: () => void | Promise<void>;
  disabled?: boolean;
  loading?: boolean;
  testId?: string;
  ariaLabel?: string;
}

export type ActionType = 
  | 'back'
  | 'create' 
  | 'edit'
  | 'delete'
  | 'save'
  | 'cancel'
  | 'info'
  | 'download'
  | 'view';

export interface ActionBarProps {
  actions: ActionConfig[];
  size?: 'sm' | 'md' | 'lg';
  className?: string;
}
```

### 2. Composant ActionBar

```svelte
<!-- ActionBar.svelte -->
<script lang="ts">
  import type { ActionConfig, ActionType } from './types';
  import Icon from '$lib/components/ui/Icon.svelte';
  
  export let actions: ActionConfig[] = [];
  export let size: 'sm' | 'md' | 'lg' = 'md';
  export let className: string = '';

  // Mapping des types vers les configurations
  const actionMappings: Record<ActionType, {
    icon: string;
    colorClass: string;
    hoverClass: string;
  }> = {
    delete: { 
      icon: 'trash', 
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
    download: { 
      icon: 'download', 
      colorClass: 'text-neutral', 
      hoverClass: 'hover:btn-neutral' 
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
    cancel: { 
      icon: 'x', 
      colorClass: 'text-error', 
      hoverClass: 'hover:btn-error' 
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

  // Ordre de priorité pour le tri des actions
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

  // Tri automatique des actions selon l'ordre défini
  $: sortedActions = [...actions].sort((a, b) => 
    actionOrder[a.type] - actionOrder[b.type]
  );

  // Tailles des boutons
  const sizeClasses = {
    sm: 'btn-sm',
    md: 'btn-md', 
    lg: 'btn-lg'
  };

  function getMapping(type: ActionType) {
    return actionMappings[type];
  }

  function handleClick(action: ActionConfig) {
    if (action.disabled || action.loading) return;
    action.onClick();
  }
</script>

<div class="join {className}">
  {#each sortedActions as action (action.type)}
    {@const mapping = getMapping(action.type)}
    <div class="tooltip tooltip-bottom" data-tip={action.tooltip}>
      <button
        class="btn btn-ghost join-item {sizeClasses[size]} {mapping.hoverClass}"
        on:click={() => handleClick(action)}
        disabled={action.disabled || action.loading}
        aria-label={action.ariaLabel || action.tooltip}
        data-test-id={action.testId || `action-${action.type}`}
      >
        {#if action.loading}
          <span class="loading loading-spinner loading-xs"></span>
        {:else}
          <Icon 
            name={mapping.icon} 
            size="sm" 
            className="{mapping.colorClass} hover:text-white" 
          />
        {/if}
      </button>
    </div>
  {/each}
</div>
```

### 3. Composant PageHeader

```svelte
<!-- PageHeader.svelte -->
<script lang="ts">
  import type { ActionConfig } from './ActionBar/types';
  import ActionBar from './ActionBar.svelte';
  import Breadcrumb from '$lib/components/ui/Breadcrumb.svelte';
  
  export let title: string;
  export let subtitle: string = '';
  export let actions: ActionConfig[] = [];
  export let breadcrumbItems: any[] = [];
  export let className: string = '';
</script>

<div class="bg-base-100 shadow {className}">
  <div class="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
    <div class="py-6">
      {#if breadcrumbItems.length > 0}
        <Breadcrumb items={breadcrumbItems} />
      {/if}
      
      <div class="flex items-center justify-between mt-2">
        <div>
          <h1 class="text-3xl font-bold tracking-tight text-gray-900">
            {title}
          </h1>
          {#if subtitle}
            <p class="text-gray-600 mt-2">{subtitle}</p>
          {/if}
        </div>
        
        {#if actions.length > 0}
          <ActionBar {actions} />
        {/if}
      </div>
    </div>
  </div>
</div>
```

## Modèles de Données

### Contextes d'Actions

```typescript
// Contexte Liste
export const createListActions = (
  onBack: () => void,
  onCreate: () => void
): ActionConfig[] => [
  {
    type: 'back',
    tooltip: 'Retour',
    onClick: onBack
  },
  {
    type: 'create',
    tooltip: 'Créer',
    onClick: onCreate
  }
];

// Contexte Détails
export const createDetailActions = (
  onBack: () => void,
  onEdit: () => void,
  onDelete: () => void,
  deleteLoading: boolean = false
): ActionConfig[] => [
  {
    type: 'delete',
    tooltip: 'Supprimer',
    onClick: onDelete,
    loading: deleteLoading
  },
  {
    type: 'edit',
    tooltip: 'Modifier',
    onClick: onEdit
  },
  {
    type: 'back',
    tooltip: 'Retour',
    onClick: onBack
  }
];

// Contexte Édition Simple
export const createEditActions = (
  onCancel: () => void,
  onSave: () => void,
  saveLoading: boolean = false
): ActionConfig[] => [
  {
    type: 'cancel',
    tooltip: 'Annuler',
    onClick: onCancel
  },
  {
    type: 'save',
    tooltip: 'Sauvegarder',
    onClick: onSave,
    loading: saveLoading
  }
];

// Contexte Édition Avancée
export const createAdvancedEditActions = (
  onBack: () => void
): ActionConfig[] => [
  {
    type: 'back',
    tooltip: 'Retour',
    onClick: onBack
  }
];
```

### Configuration des Sous-composants

```typescript
// Pour les composants avec leurs propres actions (ex: NarrativeBlock)
export interface SubComponentActionConfig extends ActionConfig {
  context: 'component' | 'page';
  priority: number;
}

export const createNarrativeActions = (
  onDelete: () => void,
  onViewPrompt: () => void,
  onDownload: () => void,
  onEdit: () => void,
  states: {
    deleting: boolean;
    loadingPrompt: boolean;
    downloading: boolean;
  }
): ActionConfig[] => [
  {
    type: 'delete',
    tooltip: 'Supprimer le narrative et toutes ses versions',
    onClick: onDelete,
    loading: states.deleting
  },
  {
    type: 'info',
    tooltip: 'Afficher/masquer le prompt utilisé pour la génération',
    onClick: onViewPrompt,
    loading: states.loadingPrompt
  },
  {
    type: 'download',
    tooltip: 'Télécharger au format Word',
    onClick: onDownload,
    loading: states.downloading
  },
  {
    type: 'edit',
    tooltip: 'Modifier le narrative',
    onClick: onEdit
  }
];
```

## Gestion des Erreurs

### États d'Erreur

```typescript
export interface ActionError {
  type: ActionType;
  message: string;
  timestamp: number;
}

export interface ActionBarState {
  errors: ActionError[];
  loadingActions: Set<ActionType>;
}
```

### Gestion des Erreurs dans ActionBar

```svelte
<script lang="ts">
  // ... autres imports
  import { createEventDispatcher } from 'svelte';
  
  const dispatch = createEventDispatcher<{
    error: { type: ActionType; error: Error };
    success: { type: ActionType };
  }>();

  async function handleClick(action: ActionConfig) {
    if (action.disabled || action.loading) return;
    
    try {
      await action.onClick();
      dispatch('success', { type: action.type });
    } catch (error) {
      dispatch('error', { type: action.type, error: error as Error });
    }
  }
</script>
```

## Stratégie de Tests

### Tests Unitaires

```typescript
// ActionBar.test.ts
import { render, fireEvent } from '@testing-library/svelte';
import ActionBar from './ActionBar.svelte';

describe('ActionBar', () => {
  test('renders actions in correct order', () => {
    const actions = [
      { type: 'create', tooltip: 'Créer', onClick: vi.fn() },
      { type: 'delete', tooltip: 'Supprimer', onClick: vi.fn() }
    ];
    
    const { container } = render(ActionBar, { actions });
    const buttons = container.querySelectorAll('button');
    
    // Delete should come first, create last
    expect(buttons[0]).toHaveAttribute('data-test-id', 'action-delete');
    expect(buttons[1]).toHaveAttribute('data-test-id', 'action-create');
  });

  test('handles loading state correctly', () => {
    const actions = [
      { type: 'save', tooltip: 'Sauvegarder', onClick: vi.fn(), loading: true }
    ];
    
    const { container } = render(ActionBar, { actions });
    const spinner = container.querySelector('.loading-spinner');
    
    expect(spinner).toBeInTheDocument();
  });

  test('calls onClick when button is clicked', async () => {
    const onClick = vi.fn();
    const actions = [
      { type: 'edit', tooltip: 'Modifier', onClick }
    ];
    
    const { getByTestId } = render(ActionBar, { actions });
    await fireEvent.click(getByTestId('action-edit'));
    
    expect(onClick).toHaveBeenCalledOnce();
  });
});
```

### Tests d'Intégration

```typescript
// PageHeader.test.ts
describe('PageHeader with ActionBar', () => {
  test('integrates correctly with ActionBar', () => {
    const actions = [
      { type: 'back', tooltip: 'Retour', onClick: vi.fn() },
      { type: 'create', tooltip: 'Créer', onClick: vi.fn() }
    ];
    
    const { getByText, getByTestId } = render(PageHeader, {
      title: 'Test Page',
      actions
    });
    
    expect(getByText('Test Page')).toBeInTheDocument();
    expect(getByTestId('action-back')).toBeInTheDocument();
    expect(getByTestId('action-create')).toBeInTheDocument();
  });
});
```

## Accessibilité

### Conformité WCAG

1. **Contraste** : Toutes les couleurs respectent un ratio de contraste minimum de 4.5:1
2. **Navigation clavier** : Tous les boutons sont accessibles via Tab/Shift+Tab
3. **Lecteurs d'écran** : `aria-label` et `role` appropriés
4. **États** : Gestion des états `disabled`, `loading` avec attributs ARIA

### Implémentation Accessible

```svelte
<button
  class="btn btn-ghost join-item {mapping.hoverClass}"
  on:click={() => handleClick(action)}
  disabled={action.disabled || action.loading}
  aria-label={action.ariaLabel || action.tooltip}
  aria-describedby={action.loading ? `${action.type}-loading` : undefined}
  data-test-id={action.testId || `action-${action.type}`}
  role="button"
  tabindex={action.disabled ? -1 : 0}
>
  {#if action.loading}
    <span 
      class="loading loading-spinner loading-xs"
      id="{action.type}-loading"
      aria-label="Chargement en cours"
      role="status"
    ></span>
  {:else}
    <Icon 
      name={mapping.icon} 
      size="sm" 
      className="{mapping.colorClass} hover:text-white"
      aria-hidden="true"
    />
  {/if}
</button>
```

## Performance

### Optimisations

1. **Tri des actions** : Calculé une seule fois via `$:` réactif
2. **Mapping des configurations** : Objet statique pour éviter les recalculs
3. **Event handlers** : Utilisation de fonctions inline optimisées
4. **Lazy loading** : Import dynamique pour les actions complexes

### Métriques de Performance

- **Temps de rendu initial** : < 16ms
- **Temps de réponse au clic** : < 100ms
- **Taille du bundle** : < 5KB (gzippé)

## Migration

### Stratégie de Migration

1. **Phase 1** : Créer les composants ActionBar et PageHeader
2. **Phase 2** : Migrer les pages principales (dashboard, listes)
3. **Phase 3** : Migrer les composants avec actions inline
4. **Phase 4** : Nettoyer l'ancien code et optimiser

### Outils de Migration

```typescript
// Migration helper pour convertir les anciennes implémentations
export function migrateToActionBar(
  oldButtons: Array<{
    text: string;
    onClick: () => void;
    type: 'primary' | 'secondary' | 'danger';
  }>
): ActionConfig[] {
  const typeMapping = {
    danger: 'delete' as ActionType,
    primary: 'create' as ActionType,
    secondary: 'edit' as ActionType
  };

  return oldButtons.map(button => ({
    type: typeMapping[button.type],
    tooltip: button.text,
    onClick: button.onClick
  }));
}
```

Cette conception garantit une implémentation cohérente, maintenable et accessible du système de barres d'actions à travers toute l'application.