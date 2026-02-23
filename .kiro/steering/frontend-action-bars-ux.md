---
inclusion: fileMatch
fileMatchPattern: 'frontend/**/*'
---

# UX des Barres d'Actions

## Principes Généraux

### ❌ Interdiction des Modales
- **INTERDIT** : L'utilisation de modales pour les actions est strictement interdite
- **Raison** : Les modales interrompent le flux utilisateur et créent une mauvaise UX
- **Alternative** : Utiliser des actions directes ou des pages dédiées pour les configurations complexes
- **Exception** : Seules les confirmations de suppression (confirm()) sont autorisées

### Positionnement
- **Localisation** : Les actions disponibles dans une page sont positionnées en haut à droite, en face du titre de la page
- **Alignement** : Utiliser `flex items-center justify-between` pour aligner le titre à gauche et les actions à droite

### Structure des Actions
- **Composant** : Utiliser le composant `join` de DaisyUI pour grouper les boutons d'actions
- **Style** : Boutons en mode `btn-ghost` par défaut, sans texte visible, **sans ombres** (shadow-none)
- **Tooltips** : Le texte d'action apparaît uniquement au survol via `tooltip` avec `data-tip`
- **Icônes** : Utiliser le composant Icon centralisé avec des tailles appropriées
- **Couleurs** : Utiliser des couleurs adoucies pour un rendu plus subtil

### Ordre des Actions
Les actions sont ordonnées selon leur portée, de gauche à droite :
1. **Destruction** (rouge) - Actions de suppression
2. **Information/Modification** (neutre/bleu) - Actions de consultation et modification  
3. **Création** (vert/primaire) - Actions de création

### Comportement au Survol
- **État par défaut** : `btn-ghost` avec icône colorée selon le type d'action, sans ombres
- **Au survol** : Le fond prend une couleur adoucie de l'action avec opacité réduite
- **Icône au survol** : L'icône devient blanche (`hover:text-white`)
- **Zone de survol** : Toute la surface du bouton réagit au survol, pas seulement l'icône

## Contextes d'Utilisation

### 1. Contexte Liste
**Actions disponibles :**
- Retour en arrière (navigation)
- Créer un nouvel élément

**Exemple :**
```svelte
<div class="flex items-center justify-between">
  <h1 class="text-3xl font-bold">Liste des éléments</h1>
  <div class="join">
    <div class="tooltip tooltip-bottom" data-tip="Retour">
      <button class="btn btn-ghost join-item hover:bg-gray-100 hover:text-gray-700 shadow-none transition-all duration-200" on:click={goBack}>
        <Icon name="arrow-left" size="sm" className="text-gray-600" />
      </button>
    </div>
    <div class="tooltip tooltip-bottom" data-tip="Créer">
      <button class="btn btn-ghost join-item hover:bg-indigo-50 hover:text-indigo-600 shadow-none transition-all duration-200" on:click={create}>
        <Icon name="plus" size="sm" className="text-indigo-500" />
      </button>
    </div>
  </div>
</div>
```

### 2. Contexte Détails
**Actions disponibles :**
- Retour en arrière
- Modifier l'élément
- Supprimer l'élément

**Exemple :**
```svelte
<div class="flex items-center justify-between">
  <h1 class="text-3xl font-bold">Détails de l'élément</h1>
  <div class="join">
    <div class="tooltip tooltip-bottom" data-tip="Supprimer">
      <button class="btn btn-ghost join-item hover:bg-red-50 hover:text-red-600 shadow-none transition-all duration-200" on:click={deleteItem}>
        <Icon name="trash" size="sm" className="text-red-500" />
      </button>
    </div>
    <div class="tooltip tooltip-bottom" data-tip="Modifier">
      <button class="btn btn-ghost join-item hover:bg-gray-100 hover:text-gray-700 shadow-none transition-all duration-200" on:click={editItem}>
        <Icon name="pencil" size="sm" className="text-gray-600" />
      </button>
    </div>
    <div class="tooltip tooltip-bottom" data-tip="Retour">
      <button class="btn btn-ghost join-item hover:bg-gray-100 hover:text-gray-700 shadow-none transition-all duration-200" on:click={goBack}>
        <Icon name="arrow-left" size="sm" className="text-gray-600" />
      </button>
    </div>
  </div>
</div>
```

### 3. Contexte Édition Simple
**Actions disponibles :**
- Annuler les modifications
- Sauvegarder les modifications

**Exemple :**
```svelte
<div class="flex items-center justify-between">
  <h1 class="text-3xl font-bold">Modifier l'élément</h1>
  <div class="join">
    <div class="tooltip tooltip-bottom" data-tip="Annuler">
      <button class="btn btn-ghost join-item hover:btn-error" on:click={cancel}>
        <Icon name="x" size="sm" className="text-error hover:text-white" />
      </button>
    </div>
    <div class="tooltip tooltip-bottom" data-tip="Sauvegarder">
      <button class="btn btn-ghost join-item hover:btn-success" on:click={save}>
        <Icon name="check" size="sm" className="text-success hover:text-white" />
      </button>
    </div>
  </div>
</div>
```

### 4. Contexte Édition Avancée
**Actions disponibles :**
- Retour en arrière uniquement (sauvegarde automatique)

**Exemple :**
```svelte
<div class="flex items-center justify-between">
  <h1 class="text-3xl font-bold">Édition avancée</h1>
  <div class="join">
    <div class="tooltip tooltip-bottom" data-tip="Retour">
      <button class="btn btn-ghost join-item hover:btn-neutral" on:click={goBack}>
        <Icon name="arrow-left" size="sm" className="hover:text-white" />
      </button>
    </div>
  </div>
</div>
```

## Composant Centralisé

### Structure du Composant ActionBar
```svelte
<!-- ActionBar.svelte -->
<script lang="ts">
  export let actions: ActionConfig[] = [];
  export let extraActions: ExtraActionConfig[] = [];
  
  interface ActionConfig {
    type: 'back' | 'create' | 'edit' | 'delete' | 'save' | 'cancel' | 'info';
    tooltip: string;
    onClick: () => void;
    disabled?: boolean;
    loading?: boolean;
  }

  interface ExtraActionConfig {
    icon: string;
    tooltip: string;
    onClick: () => void;
    disabled?: boolean;
    loading?: boolean;
    colorClass?: string; // Classes CSS personnalisées pour la couleur
    hoverClass?: string; // Classes CSS personnalisées pour le hover
  }
</script>

<div class="join">
  <!-- Actions supplémentaires personnalisées (à gauche) -->
  {#each extraActions as action}
    <div class="tooltip tooltip-bottom" data-tip={action.tooltip}>
      <button 
        class="btn btn-ghost join-item shadow-none transition-all duration-200 {action.hoverClass || 'hover:bg-blue-50 hover:text-blue-600'}"
        on:click={action.onClick}
        disabled={action.disabled || action.loading}
      >
        {#if action.loading}
          <span class="loading loading-spinner loading-xs"></span>
        {:else}
          <Icon 
            name={action.icon} 
            size="sm" 
            className="{action.colorClass || 'text-blue-500'} hover:text-white" 
          />
        {/if}
      </button>
    </div>
  {/each}

  <!-- Actions standardisées (à droite) -->
  {#each actions as action}
    <div class="tooltip tooltip-bottom" data-tip={action.tooltip}>
      <button 
        class="btn btn-ghost join-item {getHoverClass(action.type)}"
        on:click={action.onClick}
        disabled={action.disabled || action.loading}
      >
        {#if action.loading}
          <span class="loading loading-spinner loading-xs"></span>
        {:else}
          <Icon 
            name={getIconName(action.type)} 
            size="sm" 
            className="{getIconClass(action.type)} hover:text-white" 
          />
        {/if}
      </button>
    </div>
  {/each}
</div>
```

### Actions Supplémentaires (Extra Actions)

Les **actions supplémentaires** permettent d'ajouter des boutons personnalisés spécifiques à certaines pages tout en conservant la cohérence visuelle de la barre d'actions.

#### Caractéristiques
- **Position** : Placées à gauche des actions standardisées
- **Style** : Même apparence que les actions standardisées (btn-ghost, tooltips, hover)
- **Flexibilité** : Icône, couleurs et comportements personnalisables
- **Cohérence** : Respectent les mêmes règles UX que les actions standardisées

#### Cas d'Usage
- **Export/Download** : Boutons d'export PPTX, PDF, CSV, etc.
- **Actions métier** : Boutons spécifiques à un domaine (publier, archiver, etc.)
- **Intégrations** : Boutons vers des services externes
- **Outils** : Actions d'aide, prévisualisation, etc.

#### Exemple d'Utilisation
```svelte
<script>
  const extraActions = [
    {
      icon: 'download',
      tooltip: 'Exporter PPTX',
      onClick: handleExportPPTX,
      loading: exportLoading,
      colorClass: 'text-blue-500',
      hoverClass: 'hover:bg-blue-50 hover:text-blue-600'
    },
    {
      icon: 'share',
      tooltip: 'Partager',
      onClick: handleShare,
      colorClass: 'text-green-500',
      hoverClass: 'hover:bg-green-50 hover:text-green-600'
    }
  ];

  const actions = createDetailActions(handleBack, handleEdit, handleDelete);
</script>

<PageHeader 
  title="Détails de l'élément"
  {actions}
  {extraActions}
  {breadcrumbItems}
/>
```

## Couleurs par Type d'Action

### Mapping des Couleurs
- **Destruction** : `text-error` / `hover:btn-error`
- **Information** : `text-info` / `hover:btn-info`
- **Modification** : `text-neutral` / `hover:btn-neutral`
- **Création** : `text-primary` / `hover:btn-primary`
- **Succès** : `text-success` / `hover:btn-success`
- **Retour** : `text-neutral` / `hover:btn-neutral`

### Icônes par Type d'Action
- **back** : `arrow-left`
- **create** : `plus`
- **edit** : `pencil`
- **delete** : `trash`
- **save** : `check`
- **cancel** : `x`
- **info** : `info-circle`

## États des Boutons

### États Supportés
- **Normal** : État par défaut avec icône colorée
- **Hover** : Fond coloré avec icône blanche
- **Disabled** : Bouton grisé et non cliquable
- **Loading** : Spinner à la place de l'icône

### Accessibilité
- **aria-label** : Toujours inclure pour les boutons sans texte
- **data-test-id** : Pour les tests automatisés
- **disabled** : Gérer l'état désactivé correctement

## Migration

### Étapes de Migration
1. **Identifier** les pages avec des actions non standardisées
2. **Créer** le composant ActionBar centralisé
3. **Remplacer** les implémentations existantes
4. **Tester** visuellement et fonctionnellement
5. **Documenter** les changements

### Pages Prioritaires
- Pages de liste (customer-references, packaged-offerings, etc.)
- Pages de détails avec actions multiples
- Pages d'édition avec sauvegarde manuelle
- Composants avec actions inline (NarrativeBlock, etc.)

## Bonnes Pratiques

### ✅ À Faire
- **Utiliser ActionBar** pour toutes les actions de page
- **Respecter l'ordre** des actions (destruction → modification → création)
- **Inclure les tooltips** pour tous les boutons
- **Gérer les états** loading et disabled
- **Tester l'accessibilité** avec les lecteurs d'écran

### ❌ À Éviter
- **Boutons avec texte** dans les barres d'actions
- **Actions désordonnées** ou incohérentes
- **Styles custom** qui cassent la cohérence
- **Oublier les tooltips** ou l'accessibilité
- **Mélanger les patterns** d'actions sur une même page

Cette standardisation garantit une expérience utilisateur cohérente et prévisible à travers toute l'application.