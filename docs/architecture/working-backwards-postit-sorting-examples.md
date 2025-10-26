# Exemples d'Utilisation - Tri des Post-its Working Backwards

## Vue d'Ensemble

Ce document présente des exemples concrets d'utilisation du système de tri centralisé des post-its Working Backwards.

## Backend - Services API

### 1. Service Working Backwards Principal

```typescript
// cdk/src/domains/cvp/services/working-backwards.service.ts

import { WorkingBackwardsPostItSortingService } from './working-backwards-postit-sorting.service';

export class WorkingBackwardsService {
  /**
   * Récupérer tous les post-its d'une analyse avec tri cohérent
   */
  async getPostItsByAnalysisId(analysisId: string): Promise<WorkingBackwardsPostIt[]> {
    // 1. Récupérer les données brutes de DynamoDB
    const result = await this.docClient.send(command);
    const rawPostIts = result.Items || [];
    
    // 2. IMPORTANT: Utiliser le service de tri centralisé
    const sortedPostIts = WorkingBackwardsPostItSortingService.getNormalizedSortedPostIts(
      rawPostIts as WorkingBackwardsPostIt[]
    );
    
    return sortedPostIts;
  }
}
```

### 2. Service Export PPTX

```typescript
// cdk/src/domains/cvp/services/working-backwards-pptx.service.ts

import { WorkingBackwardsPostItSortingService } from './working-backwards-postit-sorting.service';

export class WorkingBackwardsPptxService {
  async generatePptx(analysisData, postItsData, options): Promise<Buffer> {
    // IMPORTANT: Utiliser le tri spécialisé pour l'export
    const sortedPostIts = WorkingBackwardsPostItSortingService.getSortedPostItsForExport(postItsData);
    
    // Les post-its sont maintenant triés par position Y dans chaque colonne
    // puis par date de création pour correspondre exactement à l'affichage
    
    return this.createPptxFile(title, analysisData, sortedPostIts, options);
  }
}
```

### 3. Handler Lambda

```typescript
// cdk/src/domains/cvp/handlers/working-backwards-postit.handler.ts

export const getPostItsByAnalysisHandler = async (event: APIGatewayProxyEvent) => {
  const analysisId = event.pathParameters?.analysisId;
  
  try {
    // Le service retourne déjà les post-its triés de manière cohérente
    const postIts = await workingBackwardsService.getPostItsByAnalysisId(analysisId);
    
    return {
      statusCode: 200,
      body: JSON.stringify({
        success: true,
        data: postIts // Déjà triés par date de création
      })
    };
  } catch (error) {
    // Gestion d'erreur...
  }
};
```

## Frontend - Composants et Stores

### 1. Store Working Backwards

```typescript
// frontend/src/lib/stores/working-backwards.ts

import { WorkingBackwardsPostItSortingService } from '$lib/services/working-backwards-postit-sorting.service';

export const workingBackwardsActions = {
  async loadPostItsByAnalysisId(analysisId: string): Promise<void> {
    const response = await workingBackwardsService.getPostItsByAnalysisId(analysisId);
    
    if (response.success && response.data) {
      // IMPORTANT: Utiliser le service de tri centralisé côté frontend aussi
      const sortedPostIts = WorkingBackwardsPostItSortingService.getNormalizedSortedPostIts(response.data);
      
      workingBackwardsStore.update(state => ({
        ...state,
        postIts: sortedPostIts
      }));
    }
  },

  async createPostIt(request: CreateWorkingBackwardsPostItRequest): Promise<WorkingBackwardsPostIt | null> {
    const response = await workingBackwardsService.createPostIt(request);
    
    if (response.success && response.data) {
      workingBackwardsStore.update(state => {
        // Ajouter le nouveau post-it et re-trier
        const updatedPostIts = [...state.postIts, response.data];
        const sortedPostIts = WorkingBackwardsPostItSortingService.getNormalizedSortedPostIts(updatedPostIts);
        
        return {
          ...state,
          postIts: sortedPostIts
        };
      });
    }
  }
};
```

### 2. Composant Colonne Working Backwards

```svelte
<!-- frontend/src/lib/components/domains/working-backwards/WorkingBackwardsColumn.svelte -->

<script lang="ts">
  import { getColumnPostIts } from '$lib/utils/working-backwards-helpers';
  import type { WorkingBackwardsPostIt } from '$lib/types/domains.types';

  export let question: string;
  export let allPostIts: WorkingBackwardsPostIt[];
  export let questionLabel: string;

  // Utiliser l'utilitaire pour obtenir les post-its de cette colonne triés
  $: columnPostIts = getColumnPostIts(allPostIts, question);
</script>

<div class="working-backwards-column">
  <h3 class="column-title">{questionLabel}</h3>
  
  <div class="post-its-container">
    {#each columnPostIts as postIt (postIt.id)}
      <PostItComponent 
        {postIt}
        on:vote={() => handleVote(postIt.id)}
        on:edit={() => handleEdit(postIt)}
        on:delete={() => handleDelete(postIt.id)}
      />
    {/each}
  </div>
</div>
```

### 3. Composant Post-it avec Couleurs

```svelte
<!-- frontend/src/lib/components/domains/working-backwards/PostItComponent.svelte -->

<script lang="ts">
  import { getPostItColorClasses, formatPostItDate } from '$lib/utils/working-backwards-helpers';
  import type { WorkingBackwardsPostIt } from '$lib/types/domains.types';

  export let postIt: WorkingBackwardsPostIt;

  // Utiliser les utilitaires pour un styling cohérent
  $: colorClasses = getPostItColorClasses(postIt.votes || 0);
  $: formattedDate = formatPostItDate(postIt.createdAt);
</script>

<div class="post-it {colorClasses}" data-post-it-id={postIt.id}>
  <div class="post-it-content">
    {postIt.content}
  </div>
  
  <div class="post-it-meta">
    <span class="votes">👍 {postIt.votes || 0}</span>
    <span class="date">{formattedDate}</span>
  </div>
  
  <div class="post-it-actions">
    <button on:click={() => dispatch('vote')}>Vote</button>
    <button on:click={() => dispatch('edit')}>Edit</button>
    <button on:click={() => dispatch('delete')}>Delete</button>
  </div>
</div>
```

### 4. Page Working Backwards avec Statistiques

```svelte
<!-- frontend/src/routes/dashboard/cvp/[id]/working-backwards/+page.svelte -->

<script lang="ts">
  import { workingBackwardsStore } from '$lib/stores/working-backwards';
  import { getPostItStatsByQuestion, getQuestionLabel } from '$lib/utils/working-backwards-helpers';
  import { WORKING_BACKWARDS_QUESTIONS } from '$lib/types/domains.types';

  // Récupérer les post-its du store (déjà triés)
  $: postIts = $workingBackwardsStore.postIts;
  
  // Calculer les statistiques par question
  $: statsByQuestion = getPostItStatsByQuestion(postIts);
</script>

<div class="working-backwards-page">
  <div class="statistics-panel">
    <h2>Statistiques par Question</h2>
    {#each WORKING_BACKWARDS_QUESTIONS as question}
      {@const stats = statsByQuestion.get(question.value)}
      {@const label = getQuestionLabel(question.value)}
      
      {#if stats}
        <div class="question-stats">
          <h3>{label}</h3>
          <p>Post-its: {stats.count}</p>
          <p>Total votes: {stats.totalVotes}</p>
          <p>Moyenne: {stats.averageVotes}</p>
          {#if stats.mostVoted}
            <p>Plus voté: "{stats.mostVoted.content}" ({stats.mostVoted.votes} votes)</p>
          {/if}
        </div>
      {/if}
    {/each}
  </div>

  <div class="working-backwards-board">
    {#each WORKING_BACKWARDS_QUESTIONS as question}
      <WorkingBackwardsColumn
        question={question.value}
        questionLabel={getQuestionLabel(question.value)}
        allPostIts={postIts}
      />
    {/each}
  </div>
</div>
```

## Cas d'Usage Avancés

### 1. Validation de Connexions

```typescript
// frontend/src/lib/components/domains/working-backwards/ConnectionManager.svelte

<script lang="ts">
  import { canConnectPostIts } from '$lib/utils/working-backwards-helpers';
  import type { WorkingBackwardsPostIt } from '$lib/types/domains.types';

  export let sourcePostIt: WorkingBackwardsPostIt;
  export let allPostIts: WorkingBackwardsPostIt[];

  // Filtrer les post-its qui peuvent être connectés
  $: connectablePostIts = allPostIts.filter(targetPostIt => 
    canConnectPostIts(sourcePostIt, targetPostIt)
  );

  function handleConnect(targetPostIt: WorkingBackwardsPostIt) {
    if (canConnectPostIts(sourcePostIt, targetPostIt)) {
      // Logique de connexion...
      dispatch('connect', { source: sourcePostIt, target: targetPostIt });
    }
  }
</script>

<div class="connection-manager">
  <h3>Connecter à:</h3>
  {#each connectablePostIts as postIt}
    <button on:click={() => handleConnect(postIt)}>
      {postIt.content}
    </button>
  {/each}
</div>
```

### 2. Export avec Options

```typescript
// frontend/src/lib/services/working-backwards-export.service.ts

import { WorkingBackwardsPostItSortingService } from './working-backwards-postit-sorting.service';

export class WorkingBackwardsExportService {
  static async exportToPptx(cvpId: string, options?: ExportOptions) {
    // Récupérer les données depuis le store
    const analysis = get(workingBackwardsStore).currentAnalysis;
    const postIts = get(workingBackwardsStore).postIts;

    if (!analysis || !postIts.length) {
      throw new Error('Aucune donnée à exporter');
    }

    // Les post-its sont déjà triés par le store, mais on peut appliquer
    // un tri spécifique pour l'export si nécessaire
    const exportPostIts = options?.sortByPosition 
      ? WorkingBackwardsPostItSortingService.getSortedPostItsForDisplay(postIts)
      : postIts;

    // Appel API pour générer le PPTX
    const response = await apiService.postDownloadFile('/working-backwards-export/pptx', {
      analysisData: analysis,
      postItsData: exportPostIts,
      options
    });

    // Téléchargement automatique...
  }
}
```

### 3. Tests d'Intégration

```typescript
// frontend/src/test/integration/working-backwards-flow.test.ts

import { describe, it, expect, beforeEach } from 'vitest';
import { workingBackwardsActions } from '$lib/stores/working-backwards';
import { WorkingBackwardsPostItSortingService } from '$lib/services/working-backwards-postit-sorting.service';

describe('Working Backwards Integration Flow', () => {
  it('should maintain consistent order throughout the flow', async () => {
    // 1. Charger les post-its
    await workingBackwardsActions.loadPostItsByAnalysisId('test-analysis');
    
    // 2. Vérifier l'ordre dans le store
    const storePostIts = get(workingBackwardsStore).postIts;
    expect(storePostIts).toHaveLength(3);
    
    // 3. Vérifier que l'ordre correspond au service de tri
    const expectedOrder = WorkingBackwardsPostItSortingService.getNormalizedSortedPostIts(mockPostIts);
    expect(storePostIts.map(p => p.id)).toEqual(expectedOrder.map(p => p.id));
    
    // 4. Créer un nouveau post-it
    const newPostIt = await workingBackwardsActions.createPostIt({
      analysisId: 'test-analysis',
      content: 'Nouveau post-it',
      question: 'customer',
      position: { x: 100, y: 400 }
    });
    
    // 5. Vérifier que l'ordre est maintenu après ajout
    const updatedPostIts = get(workingBackwardsStore).postIts;
    expect(updatedPostIts).toHaveLength(4);
    
    // Le nouveau post-it doit être à la bonne position selon sa date de création
    const customerPostIts = updatedPostIts.filter(p => p.question === 'customer');
    expect(customerPostIts[customerPostIts.length - 1].id).toBe(newPostIt.id);
  });
});
```

## Bonnes Pratiques

### ✅ À Faire

1. **Toujours utiliser les services centralisés**
```typescript
// ✅ CORRECT
const sortedPostIts = WorkingBackwardsPostItSortingService.getNormalizedSortedPostIts(rawPostIts);

// ❌ INCORRECT
const sortedPostIts = rawPostIts.sort((a, b) => new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime());
```

2. **Utiliser les utilitaires pour l'affichage**
```typescript
// ✅ CORRECT
import { getColumnPostIts, getPostItColorClasses } from '$lib/utils/working-backwards-helpers';

// ❌ INCORRECT
const customerPostIts = allPostIts.filter(p => p.question === 'customer').sort(...);
```

3. **Valider les données avant utilisation**
```typescript
// ✅ CORRECT
import { isValidPostIt } from '$lib/utils/working-backwards-helpers';

if (isValidPostIt(postIt)) {
  // Utiliser le post-it
}
```

### ❌ À Éviter

1. **Tri direct dans les composants**
2. **Logique de tri dupliquée**
3. **Oubli de la normalisation des données**
4. **Modification directe des arrays du store**

Cette architecture garantit une expérience utilisateur cohérente et prévisible dans tous les contextes d'utilisation des post-its Working Backwards.