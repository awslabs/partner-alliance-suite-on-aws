# 🎯 Intégration SWOT + Narratives

## Vue d'ensemble

J'ai adapté avec succès la logique des narratives des matrices au composant SWOT, en reprenant toutes les fonctionnalités existantes et en les adaptant au contexte SWOT.

## 🔧 Modifications Techniques

### 1. Types étendus (`shared-types.ts`)
```typescript
// Ajout du type 'swot' aux sources de narratives
export type NarrativeSource = 'solution-matrix' | 'cvp' | 'swot';

// Extension de l'interface Narrative
export interface Narrative {
  // ... autres champs
  swotId?: string;           // ID du SWOT associé (optionnel)
}

// Extension de GenerateNarrativeRequest
export interface GenerateNarrativeRequest {
  // ... autres champs
  swotId?: string;           // ID du SWOT (mutuellement exclusif)
  modelId?: string;          // ID du modèle IA à utiliser
}
```

### 2. Service Narrative étendu (`narrative.service.ts`)
```typescript
// Nouvelle méthode pour les narratives SWOT
async getNarrativesForSwot(swotId: string): Promise<NarrativeListResponse>

// Logique de génération adaptée
async generateNarrative(request: GenerateNarrativeRequest): Promise<NarrativeResponse>

// Contenu spécialisé pour SWOT
private generateMockContent(request: GenerateNarrativeRequest): string
```

### 3. SwotEditor enrichi (`SwotEditor.svelte`)
```typescript
// Nouvelles props
export let businessPlanId: string | null = null;
export let businessPlanTitle: string = '';

// Nouvel événement
dispatch('narrativeGenerated', narrative);

// État pour l'affichage des narratives
let showNarratives = false;

// Validation intelligente
$: canGenerateNarrative = swot && Object.values(swot).some(category => 
  category.some(item => item.text.trim() !== '')
);
```

### 4. NarrativeBlock compatible
```typescript
// Support du type 'swot'
export let sourceType: 'solution-matrix' | 'cvp' | 'swot';

// Logique adaptée pour swotId
...(sourceType === 'solution-matrix' ? { solutionMatrixId: sourceId } : 
    sourceType === 'cvp' ? { cvpId: sourceId } : { swotId: sourceId })
```

## 🎨 Fonctionnalités Héritées des Matrices

### ✅ Sélection de modèles IA
- Dropdown avec modèles Bedrock disponibles
- Sélection automatique du modèle par défaut
- Désactivation pendant la génération

### ✅ Génération et régénération
- Bouton "Générer" avec indicateur de chargement
- Bouton "Régénérer" pour les versions suivantes
- Validation que le SWOT contient du contenu

### ✅ Gestion des versions
- Navigation entre versions (précédent/suivant)
- Sélecteur de version avec compteur
- Tri par version décroissante (plus récente en premier)

### ✅ Actions sur narratives
- **Modifier** : Navigation vers page d'édition
- **Supprimer** : Suppression avec confirmation
- **Télécharger DOCX** : Export au format Word
- **Afficher prompt** : Visualisation du prompt utilisé

### ✅ Affichage one-pager
- Rendu Markdown sécurisé avec DOMPurify
- Numérotation des lignes style Word
- Format A4 avec marges étroites
- Liens partageables vers lignes spécifiques

### ✅ Raccourcis clavier
- **Alt+E** : Modifier le narrative
- **Alt+D** : Télécharger DOCX
- **Escape** : Fermer les modales

## 🎯 UX Spécifique au SWOT

### Interface utilisateur
```svelte
<!-- Bouton contextuel avec badge IA -->
<button
  class="btn btn-outline"
  on:click={toggleNarratives}
  disabled={!canGenerateNarrative}
>
  <Icon name={showNarratives ? "eye-slash" : "document-text"} />
  {showNarratives ? 'Masquer' : 'Narratives'}
  {#if canGenerateNarrative}
    <span class="badge badge-primary badge-sm ml-1">IA</span>
  {/if}
</button>
```

### Validation intelligente
- Bouton désactivé si SWOT vide
- Tooltip explicatif
- Vérification que au moins un élément SWOT contient du texte

### Affichage conditionnel
- Section narratives masquée par défaut
- Affichage uniquement si SWOT contient du contenu
- Séparation visuelle avec bordure

## 📝 Contenu Généré Spécialisé

Le service génère un contenu adapté au contexte SWOT :

```markdown
# Narrative basé sur l'Analyse SWOT

## Synthèse Stratégique
Cette analyse SWOT révèle les éléments clés de notre positionnement...

### Forces Identifiées
Nos principales forces constituent les fondations...

### Faiblesses à Adresser  
Les faiblesses identifiées nécessitent une attention...

### Opportunités à Saisir
Le marché présente des opportunités...

### Menaces à Anticiper
Les menaces identifiées requièrent une surveillance...

## Recommandations Stratégiques
Basé sur cette analyse, nous recommandons...
```

## 🚀 Utilisation

### 1. Dans une page de business plan
```svelte
<SwotEditor
  bind:swotData={swot}
  businessPlanId={businessPlan.id}
  businessPlanTitle={businessPlan.title}
  on:save={handleSwotSave}
  on:narrativeGenerated={handleNarrativeGenerated}
/>
```

### 2. Workflow utilisateur
1. Remplir au moins un élément dans l'analyse SWOT
2. Cliquer sur le bouton "Narratives" (badge IA visible)
3. La section narratives s'affiche avec le NarrativeBlock
4. Sélectionner un modèle IA dans le dropdown
5. Cliquer "Générer" pour créer le narrative spécialisé SWOT
6. Utiliser toutes les fonctionnalités héritées des matrices

## 📁 Fichiers Créés/Modifiés

### Modifiés
- `shared-types.ts` - Types étendus pour SWOT
- `frontend/src/lib/components/swot/SwotEditor.svelte` - Interface enrichie
- `frontend/src/lib/services/narrative.service.ts` - Support SWOT
- `frontend/src/lib/components/narrative/NarrativeBlock.svelte` - Type 'swot'

### Créés
- `frontend/test-swot-narratives.html` - Documentation interactive
- `frontend/example-swot-integration.svelte` - Exemple d'utilisation
- `test-swot-simple.ps1` - Script de validation
- `SWOT_NARRATIVES_INTEGRATION.md` - Cette documentation

## ✨ Résultat

L'intégration est complète et reprend fidèlement toute la logique des matrices :
- **Même UX** : Sélection de modèles, génération, versions, actions
- **Même fonctionnalités** : Export DOCX, one-pager, raccourcis
- **Contenu adapté** : Template spécialisé pour l'analyse SWOT
- **Validation intelligente** : Activation conditionnelle basée sur le contenu SWOT

La fonctionnalité est prête à être utilisée et offre la même expérience riche que celle des matrices, adaptée au contexte SWOT.