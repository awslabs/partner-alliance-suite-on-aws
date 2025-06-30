<script lang="ts">
  import { onMount, createEventDispatcher } from 'svelte';
  import { solutionMatrixStore, currentMatrix, isLoading, matrixError, isDirty } from '$lib/stores/solution-matrix';
  import type {
    SolutionMatrix,
    CreateSolutionMatrixRequest,
    UpdateSolutionMatrixRequest,
    CellContent,
    UpdateCellContentRequest
  } from '$lib/types/solution-matrix';
  import MatrixGrid from './MatrixGrid.svelte';
  import LoadingSpinner from '../common/LoadingSpinner.svelte';
  import ErrorAlert from '../common/ErrorAlert.svelte';

  // Props
  export let matrixId: string | null = null;
  export let mode: 'view' | 'edit' | 'create' = 'view';
  export let readonly = false;

  // État local
  let matrix: SolutionMatrix | null = null;
  let editingTitle = false;
  let titleInput = '';

  // Dispatcher pour les événements
  const dispatch = createEventDispatcher<{
    save: SolutionMatrix;
    cancel: void;
    delete: string;
  }>();

  // Réactivité
  $: matrix = $currentMatrix;
  $: canEdit = mode !== 'view' && !readonly;
  $: hasChanges = $isDirty;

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
        verticals: ['Horizontal Dimension 1', 'Horizontal Dimension 2', 'Horizontal Dimension 3'],
        horizontals: ['Vertical Dimension 1', 'Vertical Dimension 2', 'Vertical Dimension 3'],
        cells: Array(3).fill(null).map((_, v) =>
          Array(3).fill(null).map((_, h) => ({
            verticalIndex: v,
            horizontalIndex: h,
            content: {
              customTexts: [],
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

  // Fonctions d'édition du titre
  function startEditingTitle() {
    if (!canEdit || !matrix) return;
    editingTitle = true;
    titleInput = matrix.name;
  }

  function saveTitle() {
    if (!matrix || titleInput.trim() === '') return;
    
    matrix.name = titleInput.trim();
    editingTitle = false;
    solutionMatrixStore.markAsDirty();
  }

  function cancelTitleEdit() {
    editingTitle = false;
    titleInput = matrix?.name || '';
  }


  // Gestion des en-têtes
  function handleHeadersChange(event: CustomEvent<{ verticals: string[]; horizontals: string[] }>) {
    if (!matrix) return;
    
    const { verticals, horizontals } = event.detail;
    const oldVerticalCount = matrix.verticals.length;
    const oldHorizontalCount = matrix.horizontals.length;
    
    matrix.verticals = verticals;
    matrix.horizontals = horizontals;
    
    // Ajuster la grille de cellules
    adjustCellsGrid(oldVerticalCount, oldHorizontalCount, verticals.length, horizontals.length);
    solutionMatrixStore.markAsDirty();
  }

  // Ajuster la grille de cellules lors du changement d'en-têtes
  function adjustCellsGrid(oldV: number, oldH: number, newV: number, newH: number) {
    if (!matrix) return;
    
    const newCells = [];
    
    for (let v = 0; v < newV; v++) {
      const row = [];
      for (let h = 0; h < newH; h++) {
        if (v < oldV && h < oldH && matrix.cells[v] && matrix.cells[v][h]) {
          // Conserver la cellule existante
          row.push(matrix.cells[v][h]);
        } else {
          // Créer une nouvelle cellule vide
          row.push({
            verticalIndex: v,
            horizontalIndex: h,
            content: {
              customTexts: [],
              linkedReferences: [],
              linkedOfferings: [],
              lastUpdated: new Date().toISOString(),
              updatedBy: ''
            }
          });
        }
      }
      newCells.push(row);
    }
    
    matrix.cells = newCells;
  }

  // Gestion des cellules
  function handleCellUpdate(event: CustomEvent<{ verticalIndex: number; horizontalIndex: number; content: CellContent }>) {
    if (!matrix) return;
    
    const { verticalIndex, horizontalIndex, content } = event.detail;
    
    // Mettre à jour localement seulement
    if (matrix.cells[verticalIndex] && matrix.cells[verticalIndex][horizontalIndex]) {
      matrix.cells[verticalIndex][horizontalIndex].content = content;
      solutionMatrixStore.markAsDirty();
    }
    
    // La sauvegarde se fait maintenant uniquement via le bouton "Sauvegarder"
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
    const newCells = matrix.cells.filter((_, i) => i !== index);
    
    matrix.verticals = newVerticals;
    matrix.cells = newCells;
    solutionMatrixStore.markAsDirty();
  }

  function handleRemoveHorizontal(event: CustomEvent<{ index: number }>) {
    if (!matrix || matrix.horizontals.length <= 1) return;
    
    const { index } = event.detail;
    const newHorizontals = matrix.horizontals.filter((_, i) => i !== index);
    const newCells = matrix.cells.map(row => row.filter((_, i) => i !== index));
    
    matrix.horizontals = newHorizontals;
    matrix.cells = newCells;
    solutionMatrixStore.markAsDirty();
  }

  // Ajout de lignes/colonnes à la fin
  function handleAddVertical() {
    if (!matrix) return;
    
    const newVerticals = [...matrix.verticals, `Horizontal Dimension ${matrix.verticals.length + 1}`];
    const newCells = [...matrix.cells];
    
    // Ajouter une nouvelle ligne à la fin
    const newRow = [];
    for (let h = 0; h < matrix.horizontals.length; h++) {
      newRow.push({
        verticalIndex: matrix.verticals.length,
        horizontalIndex: h,
        content: {
          customTexts: [],
          linkedReferences: [],
          linkedOfferings: [],
          lastUpdated: new Date().toISOString(),
          updatedBy: ''
        }
      });
    }
    newCells.push(newRow);
    
    matrix.verticals = newVerticals;
    matrix.cells = newCells;
    solutionMatrixStore.markAsDirty();
  }

  function handleAddHorizontal() {
    if (!matrix) return;
    
    const newHorizontals = [...matrix.horizontals, `Vertical Dimension ${matrix.horizontals.length + 1}`];
    const newCells = matrix.cells.map((row, v) => {
      const newRow = [...row];
      newRow.push({
        verticalIndex: v,
        horizontalIndex: matrix.horizontals.length,
        content: {
          customTexts: [],
          linkedReferences: [],
          linkedOfferings: [],
          lastUpdated: new Date().toISOString(),
          updatedBy: ''
        }
      });
      return newRow;
    });
    
    matrix.horizontals = newHorizontals;
    matrix.cells = newCells;
    solutionMatrixStore.markAsDirty();
  }

  // Sauvegarde
  async function save() {
    if (!matrix) return;
    
    try {
      if (mode === 'create') {
        const createData: CreateSolutionMatrixRequest = {
          name: matrix.name,
          description: matrix.description,
          verticals: matrix.verticals,
          horizontals: matrix.horizontals,
          status: matrix.status
        };
        const savedMatrix = await solutionMatrixStore.createMatrix(createData);
        dispatch('save', savedMatrix);
      } else if (matrixId) {
        const updateData: UpdateSolutionMatrixRequest = {
          name: matrix.name,
          description: matrix.description,
          verticals: matrix.verticals,
          horizontals: matrix.horizontals,
          status: matrix.status,
          cells: matrix.cells
        };
        const savedMatrix = await solutionMatrixStore.updateMatrix(matrixId, updateData);
        dispatch('save', savedMatrix);
      }
    } catch (error) {
      console.error('Erreur lors de la sauvegarde:', error);
    }
  }

  // Annulation
  function cancel() {
    if (matrixId && mode !== 'create') {
      solutionMatrixStore.loadMatrix(matrixId);
    }
    dispatch('cancel');
  }

  // Suppression
  async function deleteMatrix() {
    if (!matrixId || !confirm('Êtes-vous sûr de vouloir supprimer cette matrice ?')) return;
    
    try {
      await solutionMatrixStore.deleteMatrix(matrixId);
      dispatch('delete', matrixId);
    } catch (error) {
      console.error('Erreur lors de la suppression:', error);
    }
  }

  // Gestion des raccourcis clavier
  function handleKeydown(event: KeyboardEvent) {
    if (event.ctrlKey || event.metaKey) {
      if (event.key === 's') {
        event.preventDefault();
        if (canEdit && hasChanges) {
          save();
        }
      } else if (event.key === 'Escape') {
        if (editingTitle) {
          cancelTitleEdit();
        }
      }
    }
  }
</script>

<svelte:window on:keydown={handleKeydown} />

<div class="matrix-editor">
  {#if $isLoading}
    <div class="loading-container">
      <LoadingSpinner />
      <p>Chargement de la matrice...</p>
    </div>
  {:else if $matrixError}
    <ErrorAlert message={$matrixError} on:dismiss={() => solutionMatrixStore.clearError()} />
  {:else if matrix}


    <!-- Grille de la matrice -->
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

    <!-- Indicateur de modifications non sauvegardées -->
    {#if hasChanges}
      <div class="fixed bottom-8 right-8 bg-white px-4 py-3 rounded-lg shadow-lg flex items-center gap-2 text-sm z-50">
        <i class="fas fa-circle text-yellow-500"></i>
        Modifications non sauvegardées
      </div>
    {/if}
  {:else}
    <div class="flex flex-col items-center justify-center h-72 text-center text-gray-500">
      <i class="fas fa-table text-5xl text-gray-400 mb-4"></i>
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

  .matrix-header {
    display: flex;
    justify-content: space-between;
    align-items: flex-start;
    padding: 1rem;
    background: white;
    border-radius: 8px;
    box-shadow: 0 2px 4px rgba(0,0,0,0.1);
  }

  .title-section {
    flex: 1;
  }

  .matrix-title {
    margin: 0 0 0.5rem 0;
    font-size: 1.5rem;
    font-weight: 600;
    cursor: default;
  }

  .matrix-title.editable {
    cursor: pointer;
    padding: 0.25rem;
    border-radius: 4px;
    transition: background-color 0.2s;
  }

  .matrix-title.editable:hover {
    background-color: #f8f9fa;
  }

  .edit-icon {
    opacity: 0;
    margin-left: 0.5rem;
    font-size: 0.8rem;
    transition: opacity 0.2s;
  }

  .matrix-title.editable:hover .edit-icon {
    opacity: 0.6;
  }

  .title-edit {
    display: flex;
    align-items: center;
    gap: 0.5rem;
  }

  .title-input {
    font-size: 1.5rem;
    font-weight: 600;
    border: 2px solid #007bff;
    border-radius: 4px;
    padding: 0.25rem 0.5rem;
    flex: 1;
  }

  .title-actions {
    display: flex;
    gap: 0.25rem;
  }

  .matrix-meta {
    display: flex;
    align-items: center;
    gap: 1rem;
    font-size: 0.875rem;
    color: #6c757d;
  }

  .status {
    padding: 0.25rem 0.5rem;
    border-radius: 12px;
    font-size: 0.75rem;
    font-weight: 500;
    text-transform: uppercase;
  }

  .status-draft {
    background-color: #fff3cd;
    color: #856404;
  }

  .status-active {
    background-color: #d4edda;
    color: #155724;
  }

  .status-archived {
    background-color: #f8d7da;
    color: #721c24;
  }


  .description-section {
    padding: 1rem;
    background: white;
    border-radius: 8px;
    box-shadow: 0 2px 4px rgba(0,0,0,0.1);
  }

  .description {
    cursor: default;
    min-height: 1.5rem;
  }

  .description.editable {
    cursor: pointer;
    padding: 0.5rem;
    border-radius: 4px;
    transition: background-color 0.2s;
  }

  .description.editable:hover {
    background-color: #f8f9fa;
  }

  .description.empty .placeholder {
    color: #6c757d;
    font-style: italic;
  }

  .description-edit {
    display: flex;
    flex-direction: column;
    gap: 0.5rem;
  }

  .description-input {
    border: 2px solid #007bff;
    border-radius: 4px;
    padding: 0.5rem;
    resize: vertical;
    min-height: 80px;
  }

  .description-actions {
    display: flex;
    gap: 0.25rem;
    align-self: flex-end;
  }

  .matrix-grid {
    flex: 1;
    overflow: auto;
    background: white;
    border-radius: 8px;
    box-shadow: 0 2px 4px rgba(0,0,0,0.1);
    padding: 1rem;
  }

  .grid-container {
    display: grid;
    gap: 1px;
    background-color: #dee2e6;
    border: 1px solid #dee2e6;
    border-radius: 4px;
    overflow: hidden;
    min-width: fit-content;
  }

  .grid-corner {
    background-color: #f8f9fa;
    border-right: 1px solid #dee2e6;
    border-bottom: 1px solid #dee2e6;
  }

  .horizontal-header,
  .vertical-header {
    background-color: #f8f9fa;
    padding: 0.75rem;
    font-weight: 600;
    text-align: center;
    border-right: 1px solid #dee2e6;
    border-bottom: 1px solid #dee2e6;
  }

  .vertical-header {
    writing-mode: vertical-rl;
    text-orientation: mixed;
    min-height: 120px;
    display: flex;
    align-items: center;
    justify-content: center;
  }

  .unsaved-indicator {
    position: fixed;
    bottom: 2rem;
    right: 2rem;
    background: white;
    padding: 0.75rem 1rem;
    border-radius: 8px;
    box-shadow: 0 4px 12px rgba(0,0,0,0.15);
    display: flex;
    align-items: center;
    gap: 0.5rem;
    font-size: 0.875rem;
    z-index: 1000;
  }

  .empty-state {
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: center;
    height: 300px;
    text-align: center;
    color: #6c757d;
  }

  .empty-state h3 {
    margin: 1rem 0 0.5rem 0;
  }

  .btn {
    padding: 0.5rem 1rem;
    border: none;
    border-radius: 4px;
    cursor: pointer;
    font-size: 0.875rem;
    font-weight: 500;
    display: inline-flex;
    align-items: center;
    gap: 0.5rem;
    transition: all 0.2s;
  }

  .btn:disabled {
    opacity: 0.6;
    cursor: not-allowed;
  }

  .btn-sm {
    padding: 0.25rem 0.5rem;
    font-size: 0.75rem;
  }

  .btn-primary {
    background-color: #007bff;
    color: white;
  }

  .btn-primary:hover:not(:disabled) {
    background-color: #0056b3;
  }

  .btn-secondary {
    background-color: #6c757d;
    color: white;
  }

  .btn-secondary:hover:not(:disabled) {
    background-color: #545b62;
  }

  .btn-danger {
    background-color: #dc3545;
    color: white;
  }

  .btn-danger:hover:not(:disabled) {
    background-color: #c82333;
  }

  .text-warning {
    color: #ffc107;
  }

  .text-muted {
    color: #6c757d;
  }
</style>