<script lang="ts">
  import { onMount } from 'svelte';
  import { solutionMatrixStore, currentMatrix, isLoading, matrixError } from '$lib/stores/solution-matrix';
  import type {
    SolutionMatrix,
    CellContent
  } from '$lib/types/solution-matrix';
  import MatrixGrid from './MatrixGrid.svelte';
  import LoadingSpinner from '../ui/LoadingSpinner.svelte';

  // Props
  export let matrixId: string | null = null;
  export let mode: 'view' | 'edit' | 'create' = 'view';
  export let readonly = false;

  // Réactivité
  $: matrix = $currentMatrix;

  // Charger la matrice au montage
  onMount(async () => {
    if (matrixId && mode !== 'create') {
      try {
        await solutionMatrixStore.loadMatrix(matrixId);
      } catch (error) {
        console.error('Erreur lors du chargement de la matrice:', error);
      }
    } else if (mode === 'create') {
      // Initialiser une nouvelle matrice 3x3
      const newMatrix: SolutionMatrix = {
        id: '',
        version: 1,
        name: 'Nouvelle Matrice',
        description: '',
        verticals: ['Client Group 1', 'Client Group 2', 'Client Group 3'],
        horizontals: ['Service Range 1', 'Service Range 2', 'Service Range 3'],
        cells: Array(3).fill(null).map((_, h) =>
          Array(3).fill(null).map((_, v) => ({
            verticalIndex: v,
            horizontalIndex: h,
            content: {
              customTexts: [{
                id: crypto.randomUUID(),
                text: '',
                createdAt: new Date().toISOString(),
                createdBy: 'system'
              }],
              linkedReferences: [],
              linkedOfferings: [],
              lastUpdated: new Date().toISOString(),
              updatedBy: ''
            }
          }))
        ),
        status: 'draft',
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
        createdBy: '',
        updatedBy: ''
      };
      solutionMatrixStore.setCurrentMatrix(newMatrix);
    }
  });

  // Gestion des cellules
  function handleCellUpdate(event: CustomEvent<{ verticalIndex: number; horizontalIndex: number; content: CellContent }>) {
    if (!matrix) return;

    const { verticalIndex, horizontalIndex, content } = event.detail;
    // Mettre à jour localement seulement
    if (matrix.cells[horizontalIndex] && matrix.cells[horizontalIndex][verticalIndex]) {
      matrix.cells[horizontalIndex][verticalIndex].content = content;
      solutionMatrixStore.markAsDirty();
    }
  }

  // Gestion des en-têtes
  function handleUpdateVerticalHeader(event: CustomEvent<{ index: number; value: string }>) {
    if (!matrix) return;

    const { index, value } = event.detail;
    matrix.verticals[index] = value;
    solutionMatrixStore.markAsDirty();
  }

  function handleUpdateHorizontalHeader(event: CustomEvent<{ index: number; value: string }>) {
    if (!matrix) return;

    const { index, value } = event.detail;
    matrix.horizontals[index] = value;
    solutionMatrixStore.markAsDirty();
  }

  // Suppression de lignes/colonnes
  function handleRemoveVertical(event: CustomEvent<{ index: number }>) {
    if (!matrix || matrix.verticals.length <= 1) return;

    const { index } = event.detail;
    const newVerticals = matrix.verticals.filter((_, i) => i !== index);
    // Supprimer la colonne (verticalIndex) de chaque ligne
    const newCells = matrix.cells.map(row => row.filter((_, i) => i !== index));
    
    matrix.verticals = newVerticals;
    matrix.cells = newCells;
    solutionMatrixStore.markAsDirty();
  }

  function handleRemoveHorizontal(event: CustomEvent<{ index: number }>) {
    if (!matrix || matrix.horizontals.length <= 1) return;

    const { index } = event.detail;
    const newHorizontals = matrix.horizontals.filter((_, i) => i !== index);
    // Supprimer la ligne (horizontalIndex)
    const newCells = matrix.cells.filter((_, i) => i !== index);
    
    matrix.horizontals = newHorizontals;
    matrix.cells = newCells;
    solutionMatrixStore.markAsDirty();
  }

  // Ajout de lignes/colonnes à la fin
  function handleAddVertical() {
    if (!matrix) return;

    const newVerticals = [...matrix.verticals, `Client Group ${matrix.verticals.length + 1}`];
    // Ajouter une nouvelle colonne à chaque ligne existante
    const newCells = matrix.cells.map((row, h) => {
      const newRow = [...row];
      newRow.push({
        verticalIndex: matrix.verticals.length,
        horizontalIndex: h,
        content: {
          customTexts: [{
            id: crypto.randomUUID(),
            text: '',
            createdAt: new Date().toISOString(),
            createdBy: 'system'
          }],
          linkedReferences: [],
          linkedOfferings: [],
          lastUpdated: new Date().toISOString(),
          updatedBy: ''
        }
      });
      return newRow;
    });

    matrix.verticals = newVerticals;
    matrix.cells = newCells;
    solutionMatrixStore.markAsDirty();
  }

  function handleAddHorizontal() {
    if (!matrix) return;

    const newHorizontals = [...matrix.horizontals, `Service Range ${matrix.horizontals.length + 1}`];
    const newCells = [...matrix.cells];

    // Ajouter une nouvelle ligne à la fin
    const newRow = [];
    for (let v = 0; v < matrix.verticals.length; v++) {
      newRow.push({
        verticalIndex: v,
        horizontalIndex: matrix.horizontals.length,
        content: {
          customTexts: [{
            id: crypto.randomUUID(),
            text: '',
            createdAt: new Date().toISOString(),
            createdBy: 'system'
          }],
          linkedReferences: [],
          linkedOfferings: [],
          lastUpdated: new Date().toISOString(),
          updatedBy: ''
        }
      });
    }
    newCells.push(newRow);

    matrix.horizontals = newHorizontals;
    matrix.cells = newCells;
    solutionMatrixStore.markAsDirty();
  }
</script>

<div class="matrix-editor">
  {#if $isLoading}
    <div class="loading-container">
      <LoadingSpinner size="lg" text="Chargement de la matrice..." />
    </div>
  {:else if $matrixError}
    <div class="alert alert-error">
      <span>{$matrixError}</span>
      <button class="btn btn-sm" on:click={() => solutionMatrixStore.clearError()}>
        Fermer
      </button>
    </div>
  {:else if matrix}
    <!-- Grille de la matrice -->
    <div class="card bg-base-100 shadow">
      <div class="card-body p-4">
        <MatrixGrid
          {matrix}
          {readonly}
          on:cellUpdate={handleCellUpdate}
          on:updateVerticalHeader={handleUpdateVerticalHeader}
          on:updateHorizontalHeader={handleUpdateHorizontalHeader}
          on:removeVertical={handleRemoveVertical}
          on:removeHorizontal={handleRemoveHorizontal}
          on:addVertical={handleAddVertical}
          on:addHorizontal={handleAddHorizontal}
        />
      </div>
    </div>
  {:else}
    <div class="flex flex-col items-center justify-center h-72 text-center text-gray-500">
      <div class="text-5xl text-gray-400 mb-4">📊</div>
      <h3 class="text-lg font-medium text-gray-700 mb-2">Aucune matrice sélectionnée</h3>
      <p class="text-gray-600">Sélectionnez une matrice existante ou créez-en une nouvelle.</p>
    </div>
  {/if}
</div>

<style>
  .matrix-editor {
    height: 100%;
    display: flex;
    flex-direction: column;
    gap: 1rem;
  }

  .loading-container {
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: center;
    height: 200px;
    gap: 1rem;
  }
</style>