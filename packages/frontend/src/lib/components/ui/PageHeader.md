# PageHeader Component

Le composant `PageHeader` fournit une structure standardisée pour les en-têtes de page avec intégration du système ActionBar.

## Fonctionnalités

- ✅ Structure flex avec titre à gauche et actions à droite
- ✅ Intégration du composant Breadcrumb existant
- ✅ Gestion des cas avec et sans sous-titre
- ✅ Intégration complète avec ActionBar
- ✅ Support des classes CSS personnalisées
- ✅ Responsive design avec conteneur max-width

## Interface

```typescript
interface PageHeaderProps {
  title: string;                                          // Titre principal (requis)
  subtitle?: string;                                      // Sous-titre optionnel
  actions?: ActionConfig[];                               // Actions de la barre d'actions
  breadcrumbItems?: Array<{ label: string; href?: string }>; // Éléments du breadcrumb
  className?: string;                                     // Classes CSS additionnelles
}
```

## Utilisation

### Exemple basique
```svelte
<script>
  import PageHeader from '$lib/components/ui/PageHeader.svelte';
</script>

<PageHeader title="Ma Page" />
```

### Avec sous-titre
```svelte
<PageHeader 
  title="Business Plans" 
  subtitle="Gérez vos plans d'affaires" 
/>
```

### Avec breadcrumb
```svelte
<PageHeader 
  title="Détails du Business Plan"
  breadcrumbItems={[
    { label: 'Dashboard', href: '/dashboard' },
    { label: 'Business Plans', href: '/dashboard/business-plan' },
    { label: 'Mon Business Plan' }
  ]}
/>
```

### Avec actions
```svelte
<script>
  import type { ActionConfig } from '$lib/components/ui/ActionBar/types.js';
  
  const actions: ActionConfig[] = [
    {
      type: 'back',
      tooltip: 'Retour à la liste',
      onClick: () => history.back()
    },
    {
      type: 'create',
      tooltip: 'Créer un nouveau business plan',
      onClick: () => goto('/dashboard/business-plan/create')
    }
  ];
</script>

<PageHeader 
  title="Business Plans" 
  {actions}
/>
```

### Exemple complet
```svelte
<PageHeader 
  title="Mon Business Plan"
  subtitle="Créé le 15 janvier 2024"
  breadcrumbItems={[
    { label: 'Dashboard', href: '/dashboard' },
    { label: 'Business Plans', href: '/dashboard/business-plan' },
    { label: 'Mon Business Plan' }
  ]}
  actions={[
    {
      type: 'delete',
      tooltip: 'Supprimer ce business plan',
      onClick: handleDelete
    },
    {
      type: 'edit',
      tooltip: 'Modifier ce business plan',
      onClick: handleEdit
    },
    {
      type: 'back',
      tooltip: 'Retour à la liste',
      onClick: handleBack
    }
  ]}
  className="custom-header-class"
/>
```

## Structure HTML générée

```html
<div class="bg-base-100 shadow custom-header-class">
  <div class="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
    <div class="py-6">
      <!-- Breadcrumb conditionnel -->
      <div class="breadcrumbs text-sm">...</div>
      
      <!-- Structure flex principale -->
      <div class="flex items-center justify-between mt-2">
        <!-- Zone titre et sous-titre -->
        <div>
          <h1 class="text-3xl font-bold tracking-tight text-gray-900">
            Titre de la page
          </h1>
          <p class="text-gray-600 mt-2">Sous-titre optionnel</p>
        </div>
        
        <!-- Zone actions conditionnelle -->
        <div class="join">...</div>
      </div>
    </div>
  </div>
</div>
```

## Contextes d'utilisation

### 1. Pages de liste
```svelte
<PageHeader 
  title="Liste des éléments"
  actions={createListActions(onBack, onCreate)}
/>
```

### 2. Pages de détails
```svelte
<PageHeader 
  title="Détails de l'élément"
  subtitle="Informations détaillées"
  actions={createDetailActions(onBack, onEdit, onDelete)}
/>
```

### 3. Pages d'édition simple
```svelte
<PageHeader 
  title="Modifier l'élément"
  actions={createEditActions(onCancel, onSave, saveLoading)}
/>
```

### 4. Pages d'édition avancée
```svelte
<PageHeader 
  title="Édition avancée"
  subtitle="Sauvegarde automatique activée"
  actions={createAdvancedEditActions(onBack)}
/>
```

## Intégration avec ActionBar

Le composant utilise automatiquement le système ActionBar standardisé :

- **Tri automatique** des actions selon leur type
- **Couleurs cohérentes** selon les conventions UX
- **Tooltips** pour toutes les actions
- **États loading et disabled** supportés
- **Accessibilité** complète avec ARIA

## Responsive Design

- **Mobile** : Stack vertical avec actions en dessous du titre
- **Tablet/Desktop** : Flex horizontal avec titre à gauche, actions à droite
- **Conteneur** : Max-width 7xl avec padding responsive

## Classes CSS

### Classes principales
- `bg-base-100` : Fond de l'en-tête
- `shadow` : Ombre pour délimiter l'en-tête
- `max-w-7xl mx-auto` : Conteneur centré avec largeur maximale
- `px-4 sm:px-6 lg:px-8` : Padding horizontal responsive
- `py-6` : Padding vertical

### Structure flex
- `flex items-center justify-between` : Alignement titre/actions
- `text-3xl font-bold tracking-tight` : Style du titre principal
- `text-gray-600 mt-2` : Style du sous-titre

## Conformité aux exigences

### ✅ Exigence 1.1
Actions positionnées en haut à droite en face du titre

### ✅ Exigence 8.1
Composant centralisé pour améliorer la maintenabilité

### ✅ Exigence 8.2
Support de tous les types d'actions standardisés avec gestion automatique

## Migration

Pour migrer une page existante vers PageHeader :

1. **Remplacer** l'en-tête existant par `<PageHeader>`
2. **Déplacer** le titre dans la prop `title`
3. **Convertir** les boutons d'actions en `ActionConfig[]`
4. **Ajouter** le breadcrumb si nécessaire
5. **Tester** visuellement et fonctionnellement

## Exemples de migration

### Avant
```svelte
<div class="header">
  <h1>Mon Titre</h1>
  <div class="actions">
    <button on:click={goBack}>Retour</button>
    <button on:click={create}>Créer</button>
  </div>
</div>
```

### Après
```svelte
<PageHeader 
  title="Mon Titre"
  actions={[
    { type: 'back', tooltip: 'Retour', onClick: goBack },
    { type: 'create', tooltip: 'Créer', onClick: create }
  ]}
/>
```

Cette implémentation respecte toutes les exigences du système de standardisation des barres d'actions et fournit une base solide pour l'uniformisation des en-têtes de page.