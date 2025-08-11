# Composant NarrativeBlock

## Vue d'ensemble

Le composant `NarrativeBlock` est un composant Svelte réutilisable conçu pour afficher et gérer les narratives associés aux matrices de solutions et aux CVPs dans l'application AWS Churros Machine.

## Fonctionnalités

- **Affichage de contenu** : Rendu du narrative en mode one-pager avec support Markdown
- **Génération automatique** : Génération de nouveaux narratives via l'API
- **Gestion des versions** : Sélection entre différentes versions du narrative
- **Actions utilisateur** : Modifier, Supprimer, Télécharger DOCX
- **États de chargement** : Gestion des états de chargement et d'erreur
- **Réutilisabilité** : Composant centralisé pour matrices de solutions et CVPs

## Utilisation

```svelte
<script>
  import { NarrativeBlock } from '$lib/components/narrative';
  
  // Pour une matrice de solutions
  const sourceType = 'solution-matrix';
  const sourceId = 'id-de-la-matrice';
  const sourceName = 'Nom de la matrice';
  
  function handleNarrativeGenerated(narrative) {
    console.log('Narrative généré:', narrative);
  }
</script>

<NarrativeBlock 
  {sourceType}
  {sourceId}
  {sourceName}
  onNarrativeGenerated={handleNarrativeGenerated}
/>
```

## Props

| Prop | Type | Défaut | Description |
|------|------|--------|--------------| 
| `sourceType` | `'solution-matrix' \| 'cvp'` | - | Type de source (matrice de solutions ou CVP) |
| `sourceId` | `string` | - | ID de la matrice de solutions ou du CVP |
| `sourceName` | `string` | - | Nom de la source pour l'affichage |
| `onNarrativeGenerated` | `function` | - | Callback appelé après génération d'un narrative |
| `onNarrativeUpdated` | `function` | - | Callback appelé après modification d'un narrative |
| `onNarrativeDeleted` | `function` | - | Callback appelé après suppression d'un narrative |

## Événements

| Événement | Payload | Description |
|-----------|---------|-------------|
| `narrativeGenerated` | `Narrative` | Émis après génération d'un narrative |
| `narrativeUpdated` | `Narrative` | Émis après modification d'un narrative |
| `narrativeDeleted` | `{ sourceId }` | Émis après suppression d'un narrative |

## Types

```typescript
interface Narrative {
  id: string;
  sourceType: 'solution-matrix' | 'cvp';
  sourceId: string;
  content: string;
  version: number;
  createdAt: Date;
  updatedAt: Date;
}
```

## Intégration

### Dans une page de matrice de solutions

```svelte
<script>
  import { NarrativeBlock } from '$lib/components/narrative';
  
  export let solutionMatrix;
</script>

<div class="solution-matrix-details">
  <!-- Autres composants de la page -->
  
  <NarrativeBlock 
    sourceType="solution-matrix"
    sourceId={solutionMatrix.id}
    sourceName={solutionMatrix.name}
  />
</div>
```

### Dans une page de CVP

```svelte
<script>
  import { NarrativeBlock } from '$lib/components/narrative';
  
  export let cvp;
</script>

<div class="cvp-details">
  <!-- Autres composants de la page -->
  
  <NarrativeBlock 
    sourceType="cvp"
    sourceId={cvp.id}
    sourceName={cvp.name}
  />
</div>
```

## Styles

Le composant utilise les classes CSS suivantes :

- `.narrative-block` : Conteneur principal
- `.narrative-content` : Zone de contenu avec rendu Markdown
- `.narrative-actions` : Zone des boutons d'action
- `.narrative-one-pager` : Style spécifique pour l'affichage one-pager

### Variables CSS personnalisables

```css
:root {\n  --narrative-bg-color: white;
  --narrative-border-color: #e5e7eb;
  --narrative-text-color: #374151;
  --narrative-spacing: 1rem;
}
```

## Fonctionnalités avancées

### Rendu Markdown

- Support complet de la syntaxe Markdown
- Styles personnalisés pour les titres, listes, liens
- Préservation de la mise en forme lors de l'export

### Gestion des versions

- Historique des modifications
- Possibilité de revenir à une version antérieure
- Comparaison entre versions

### Export DOCX

- Génération de documents Word formatés
- Préservation de la mise en forme Markdown
- Téléchargement automatique

## Accessibilité

- Navigation au clavier complète
- Support des lecteurs d'écran
- Contrastes de couleurs respectés
- Labels ARIA descriptifs
- Focus visible sur tous les éléments interactifs

## Exemples d'utilisation

### Narrative en lecture seule

```svelte
<NarrativeBlock 
  sourceType="solution-matrix"
  sourceId={matrixId}
  sourceName={matrixName}
  readonly={true}
/>
```

### Avec callbacks personnalisés

```svelte
<NarrativeBlock 
  sourceType="cvp"
  sourceId={cvpId}
  sourceName={cvpName}
  onNarrativeGenerated={handleGeneration}
  onNarrativeUpdated={handleUpdate}
  onNarrativeDeleted={handleDeletion}
/>
```

## Performance

- Lazy loading du contenu Markdown
- Cache des narratives générés
- Optimisation du rendu pour les longs documents
- Debouncing des actions utilisateur

## Notes de développement

- Le composant gère automatiquement les états de chargement
- La validation est effectuée côté client et serveur
- Support de l'internationalisation (i18n)
- Intégration avec le système de notifications

---

*Pour plus d'informations sur l'intégration, consultez la documentation technique du projet.*