# ActionBar System

Le système ActionBar fournit une interface standardisée et cohérente pour toutes les actions de page dans l'application Partner Alliance Suite on AWS.

## Vue d'ensemble

Le système ActionBar se compose de plusieurs éléments :

- **ActionBar.svelte** : Composant principal pour afficher les actions
- **PageHeader.svelte** : Composant d'en-tête intégrant ActionBar
- **contexts.ts** : Fonctions utilitaires pour créer des configurations d'actions par contexte
- **types.ts** : Définitions TypeScript pour le système

## Utilisation de base

### Import et utilisation simple

```svelte
<script lang="ts">
  import PageHeader from '$lib/components/ui/PageHeader.svelte';
  import { createListActions } from '$lib/components/ui/ActionBar/contexts';
  
  const handleBack = () => goto('/dashboard');
  const handleCreate = () => goto('/dashboard/items/create');
  
  $: actions = createListActions(handleBack, handleCreate);
</script>

<PageHeader 
  title="Ma Page"
  subtitle="Description de la page"
  {actions}
  breadcrumbItems={[
    { label: 'Dashboard', href: '/dashboard' },
    { label: 'Ma Page' }
  ]}
/>
```

### Utilisation directe d'ActionBar

```svelte
<script lang="ts">
  import ActionBar from '$lib/components/ui/ActionBar/ActionBar.svelte';
  import type { ActionConfig } from '$lib/components/ui/ActionBar/types';
  
  const actions: ActionConfig[] = [
    {
      type: 'delete',
      tooltip: 'Supprimer',
      onClick: handleDelete,
      loading: deleteLoading
    },
    {
      type: 'edit',
      tooltip: 'Modifier',
      onClick: handleEdit
    }
  ];
</script>

<ActionBar {actions} size="md" />
```

## Contextes d'actions

Le système fournit des fonctions utilitaires pour créer des configurations d'actions standardisées :

### Contexte Liste

```typescript
const actions = createListActions(
  () => goto('/dashboard'),      // onBack
  () => goto('/items/create')    // onCreate
);
```

**Actions générées :**
- Retour (navigation)
- Créer un nouvel élément

### Contexte Détails

```typescript
const actions = createDetailActions(
  () => goto('/items'),          // onBack
  () => goto('/items/1/edit'),   // onEdit
  () => deleteItem(),            // onDelete
  { deleteLoading: isDeleting }  // options
);
```

**Actions générées :**
- Supprimer (rouge, à gauche)
- Modifier (neutre, centre)
- Retour (neutre, droite)

### Contexte Édition Simple

```typescript
const actions = createEditActions(
  () => goto('/items/1'),        // onCancel
  () => saveItem(),              // onSave
  { 
    saveLoading: isSaving,
    saveDisabled: !isValid
  }
);
```

**Actions générées :**
- Annuler (rouge, à gauche)
- Sauvegarder (vert, à droite)

### Contexte Édition Avancée

```typescript
const actions = createAdvancedEditActions(
  () => goto('/items/1')         // onBack
);
```

**Actions générées :**
- Retour uniquement (sauvegarde automatique)

## Types d'actions disponibles

| Type | Icône | Couleur | Usage |
|------|-------|---------|-------|
| `delete` | trash | Rouge (error) | Suppression d'éléments |
| `cancel` | x | Rouge (error) | Annulation d'actions |
| `info` | info-circle | Bleu (info) | Affichage d'informations |
| `view` | eye | Bleu (info) | Consultation |
| `edit` | pencil | Neutre | Modification |
| `back` | arrow-left | Neutre | Navigation retour |
| `download` | download | Neutre | Téléchargement |
| `save` | check | Vert (success) | Sauvegarde |
| `create` | plus | Primaire | Création |

## Ordre des actions

Les actions sont automatiquement triées selon cet ordre (gauche → droite) :

1. **Destruction** (delete, cancel)
2. **Information** (info, view, download)
3. **Modification** (edit, back)
4. **Création/Sauvegarde** (save, create)

## États des actions

### États supportés

```typescript
interface ActionConfig {
  type: ActionType;
  tooltip: string;
  onClick: () => void | Promise<void>;
  disabled?: boolean;        // Désactive l'action
  loading?: boolean;         // Affiche un spinner
  ariaLabel?: string;        // Label d'accessibilité
  testId?: string;          // ID pour les tests
}
```

### Exemples d'états

```typescript
// Action en cours de chargement
{
  type: 'save',
  tooltip: 'Sauvegarde...',
  onClick: handleSave,
  loading: true
}

// Action désactivée
{
  type: 'delete',
  tooltip: 'Supprimer (non autorisé)',
  onClick: handleDelete,
  disabled: !canDelete
}
```

## Accessibilité

Le système ActionBar respecte les standards d'accessibilité :

### Attributs ARIA

- `aria-label` : Description de l'action
- `aria-disabled` : État désactivé
- `aria-describedby` : Référence aux indicateurs de chargement
- `role="group"` : Groupement des actions

### Navigation clavier

- **Tab/Shift+Tab** : Navigation entre les actions
- **Enter/Space** : Activation des actions
- **Échap** : Sortie du focus (selon le contexte)

### Lecteurs d'écran

- Tooltips accessibles via `aria-label`
- États de chargement annoncés
- Groupement logique des actions

## Tests

### Tests unitaires

```typescript
// ActionBar.test.ts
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
});
```

### Tests d'accessibilité

```typescript
// ActionBar.accessibility.test.ts
test('provides proper ARIA attributes', () => {
  const actions = [
    { 
      type: 'save', 
      tooltip: 'Sauvegarder', 
      onClick: vi.fn(),
      ariaLabel: 'Sauvegarder les modifications'
    }
  ];
  
  const { getByRole } = render(ActionBar, { actions });
  const button = getByRole('button', { name: 'Sauvegarder les modifications' });
  
  expect(button).toHaveAttribute('aria-label', 'Sauvegarder les modifications');
});
```

## Bonnes pratiques

### ✅ À faire

- Utiliser les fonctions de contexte (`createListActions`, etc.)
- Fournir des tooltips descriptifs
- Gérer les états de chargement
- Inclure des `ariaLabel` pour l'accessibilité
- Tester les interactions utilisateur

### ❌ À éviter

- Créer des configurations d'actions manuellement
- Mélanger différents patterns d'actions sur une page
- Oublier la gestion des états loading/disabled
- Ignorer l'accessibilité
- Utiliser des couleurs ou icônes non standardisées

## Migration depuis l'ancien système

### Avant (ancien système)

```svelte
<div class="flex justify-end gap-2">
  <button class="btn btn-outline" on:click={goBack}>
    <Icon name="arrow-left" />
    Retour
  </button>
  <button class="btn btn-primary" on:click={create}>
    <Icon name="plus" />
    Créer
  </button>
</div>
```

### Après (ActionBar)

```svelte
<script>
  import PageHeader from '$lib/components/ui/PageHeader.svelte';
  import { createListActions } from '$lib/components/ui/ActionBar/contexts';
  
  $: actions = createListActions(goBack, create);
</script>

<PageHeader 
  title="Ma Page"
  {actions}
/>
```

## Personnalisation

### Tailles disponibles

```svelte
<ActionBar {actions} size="sm" />   <!-- Petite -->
<ActionBar {actions} size="md" />   <!-- Moyenne (défaut) -->
<ActionBar {actions} size="lg" />   <!-- Grande -->
```

### Classes CSS personnalisées

```svelte
<ActionBar 
  {actions} 
  className="my-custom-class" 
/>
```

## Nettoyage et Maintenance

### Pages migrées

Les pages suivantes ont été entièrement migrées vers le système ActionBar :

- **Business Plans** : Liste, détails, édition, SWOT
- **Références Clients** : Liste, détails, édition
- **Offres Packagées** : Liste, détails, édition, création
- **Matrices de Solution** : Liste, détails, édition
- **Roadmaps** : Liste, détails, édition, création

### Nettoyage effectué

1. **Boutons d'erreur standardisés** : Tous les états d'erreur utilisent maintenant des boutons cohérents avec icônes
2. **Imports optimisés** : Suppression des imports inutiles liés aux anciens patterns
3. **Data-test-id automatiques** : Tous les boutons ActionBar génèrent automatiquement leurs IDs de test
4. **Styles cohérents** : Remplacement des `btn-primary` par `btn-outline` dans les états d'erreur

### Procédures de nettoyage

Pour nettoyer une page lors de la migration :

1. **Remplacer les boutons manuels** par ActionBar/PageHeader
2. **Supprimer les imports inutiles** (anciens composants de boutons)
3. **Standardiser les états d'erreur** avec icônes et styles cohérents
4. **Vérifier les data-test-id** (automatiques avec ActionBar)

## Dépannage

### Action non affichée

1. Vérifier que le type d'action est valide
2. S'assurer que `onClick` est défini
3. Vérifier que l'action n'est pas `disabled`

### Ordre incorrect

L'ordre est automatique selon le type d'action. Pour un ordre personnalisé, utiliser ActionBar directement avec une configuration manuelle.

### Problèmes d'accessibilité

1. Toujours fournir un `tooltip` descriptif
2. Utiliser `ariaLabel` pour plus de contexte
3. Tester avec un lecteur d'écran
4. Vérifier la navigation clavier

### États d'erreur non cohérents

Les états d'erreur doivent utiliser :
- `btn-outline` au lieu de `btn-primary`
- Icônes appropriées (`arrow-left`, `arrow-clockwise`)
- Structure avec `div` wrapper pour l'espacement

## Exemples complets

Voir les fichiers d'exemple dans le répertoire :
- `ActionBar.example.svelte` : Exemples d'utilisation
- Tests unitaires pour plus d'exemples d'implémentation