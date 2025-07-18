# Composant NarrativeBlock

Ce composant permet d'afficher et de gérer les narratives associés aux matrices de solutions et aux CVPs.

## Fonctionnalités

- Affichage du narrative en mode one-pager avec rendu Markdown
- Génération d'un nouveau narrative via l'API
- Sélection entre différentes versions du narrative
- Boutons d'action : Modifier, Supprimer, Télécharger DOCX
- Gestion des états de chargement et des erreurs
- Composant centralisé et réutilisable pour les matrices de solutions et les CVPs

## Utilisation

```svelte
<script>
  import { NarrativeBlock } from '$lib/components/narrative';
  
  // Pour une matrice de solutions
  const sourceType = 'solution-matrix';
  const sourceId = 'id-de-la-matrice';
  const sourceName = 'Nom de la matrice';
  
  // Pour un CVP
  // const sourceType = 'cvp';
  // const sourceId = 'id-du-cvp';
  // const sourceName = 'Nom du CVP';
  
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

| Prop | Type | Description |
|------|------|-------------|
| `sourceType` | `'solution-matrix' \| 'cvp'` | Type de source (matrice de solutions ou CVP) |
| `sourceId` | `string` | ID de la matrice de solutions ou du CVP |
| `sourceName` | `string` | Nom de la source pour l'affichage |
| `onNarrativeGenerated` | `(narrative: Narrative) => void` | Callback appelé après génération d'un narrative |
| `onNarrativeUpdated` | `(narrative: Narrative) => void` | Callback appelé après modification d'un narrative |
| `onNarrativeDeleted` | `() => void` | Callback appelé après suppression d'un narrative |

## Intégration

### Dans une page de détails de matrice de solutions

```svelte
<script>
  import { NarrativeBlock } from '$lib/components/narrative';
  
  export let solutionMatrix;
</script>

<div class="solution-matrix-details">
  <!-- Autres composants de la page de détails -->
  
  <NarrativeBlock 
    sourceType="solution-matrix"
    sourceId={solutionMatrix.id}
    sourceName={solutionMatrix.name}
  />
</div>
```

### Dans une page de détails de CVP

```svelte
<script>
  import { NarrativeBlock } from '$lib/components/narrative';
  
  export let cvp;
</script>

<div class="cvp-details">
  <!-- Autres composants de la page de détails -->
  
  <NarrativeBlock 
    sourceType="cvp"
    sourceId={cvp.id}
    sourceName={cvp.name}
  />
</div>
```

## Styles

Le composant utilise les classes Tailwind CSS et DaisyUI pour le style. Les styles spécifiques pour le rendu Markdown sont définis dans le composant lui-même.