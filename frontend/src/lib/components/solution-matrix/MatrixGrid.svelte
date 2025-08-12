<script lang="ts">
  import { createEventDispatcher } from 'svelte';
  import type { SolutionMatrix, CellContent } from '$lib/types/solution-matrix';
  import MatrixCell from './MatrixCell.svelte';

  // Props
  export let matrix: SolutionMatrix;
  export let readonly = false;

  // Debug logs (commented out for production)
  // console.log('MatrixGrid: Component loaded with matrix:', matrix);
  // console.log('MatrixGrid: readonly mode:', readonly);
  // console.log('MatrixGrid: verticals length:', matrix?.verticals?.length);
  // console.log('MatrixGrid: horizontals length:', matrix?.horizontals?.length);

  // État local pour l'édition des en-têtes
  let editingVerticalIndex = -1;
  let editingHorizontalIndex = -1;
  let editingValue = '';

  // Dispatcher pour les événements
  const dispatch = createEventDispatcher<{
    cellUpdate: { verticalIndex: number; horizontalIndex: number; content: CellContent };
    updateVerticalHeader: { index: number; value: string };
    updateHorizontalHeader: { index: number; value: string };
    removeVertical: { index: number };
    removeHorizontal: { index: number };
    addVertical: void;
    addHorizontal: void;
  }>();

  // Édition des en-têtes verticaux (gammes de services - lignes)
  function startEditingVertical(index: number) {
    if (readonly) return;
    editingVerticalIndex = index;
    editingValue = matrix.verticals[index];
  }

  function saveVertical() {
    if (editingVerticalIndex === -1 || editingValue.trim() === '') return;
    
    dispatch('updateVerticalHeader', {
      index: editingVerticalIndex,
      value: editingValue.trim()
    });
    
    editingVerticalIndex = -1;
    editingValue = '';
  }

  function cancelVerticalEdit() {
    editingVerticalIndex = -1;
    editingValue = '';
  }

  // Édition des en-têtes horizontaux (groupes de clients - colonnes)
  function startEditingHorizontal(index: number) {
    if (readonly) return;
    editingHorizontalIndex = index;
    editingValue = matrix.horizontals[index];
  }

  function saveHorizontal() {
    if (editingHorizontalIndex === -1 || editingValue.trim() === '') return;
    
    dispatch('updateHorizontalHeader', {
      index: editingHorizontalIndex,
      value: editingValue.trim()
    });
    
    editingHorizontalIndex = -1;
    editingValue = '';
  }

  function cancelHorizontalEdit() {
    editingHorizontalIndex = -1;
    editingValue = '';
  }

  // Suppression
  function removeVertical(index: number) {
    if (readonly || matrix.verticals.length <= 1) return;
    dispatch('removeVertical', { index });
  }

  function removeHorizontal(index: number) {
    if (readonly || matrix.horizontals.length <= 1) return;
    dispatch('removeHorizontal', { index });
  }

  // Ajout
  function addVertical() {
    if (readonly) return;
    dispatch('addVertical');
  }

  function addHorizontal() {
    if (readonly) return;
    dispatch('addHorizontal');
  }

  // Gestion des cellules
  function handleCellUpdate(event: CustomEvent<{ verticalIndex: number; horizontalIndex: number; content: CellContent }>) {
    dispatch('cellUpdate', event.detail);
  }

  // Gestion des raccourcis clavier
  function handleKeydown(event: KeyboardEvent) {
    if (event.key === 'Enter') {
      event.preventDefault();
      if (editingVerticalIndex !== -1) {
        saveVertical();
      } else if (editingHorizontalIndex !== -1) {
        saveHorizontal();
      }
    } else if (event.key === 'Escape') {
      event.preventDefault();
      if (editingVerticalIndex !== -1) {
        cancelVerticalEdit();
      } else if (editingHorizontalIndex !== -1) {
        cancelHorizontalEdit();
      }
    }
  }
</script>

{#if matrix && matrix.verticals && matrix.horizontals}
<div class="flex-1 bg-white rounded-lg shadow-sm p-4">

  
  <div class="grid gap-px bg-gray-300 border border-gray-300 rounded overflow-hidden w-full"
       style="grid-template-columns: 200px repeat({matrix.verticals.length}, 1fr);">
    
    <!-- Cellule de contrôle en haut à gauche -->
    <div class="bg-gray-100 p-3 flex items-center justify-center gap-3">
      {#if !readonly}
        <button
          on:click={addVertical}
          class="p-2 text-primary hover:bg-primary/10 rounded transition-colors flex items-center justify-center cursor-pointer"
          title="Ajouter une gamme de services (ligne)"
        >
          <!-- Icône pour ajouter une ligne (grille horizontale avec +) -->
          <svg class="w-5 h-5" fill="currentColor" viewBox="0 0 24 24">
            <!-- Grille horizontale -->
            <rect x="2" y="6" width="20" height="2" rx="1"/>
            <rect x="2" y="10" width="20" height="2" rx="1"/>
            <rect x="2" y="14" width="20" height="2" rx="1"/>
            <!-- Signe + au centre -->
            <circle cx="12" cy="12" r="8" fill="white" stroke="currentColor" stroke-width="1"/>
            <path d="M12 8v8M8 12h8" stroke="currentColor" stroke-width="2" stroke-linecap="round"/>
          </svg>
        </button>
        <button
          on:click={addHorizontal}
          class="p-2 text-secondary hover:bg-secondary/10 rounded transition-colors flex items-center justify-center cursor-pointer"
          title="Ajouter un groupe de clients (colonne)"
        >
          <!-- Icône pour ajouter une colonne (grille verticale avec +) -->
          <svg class="w-5 h-5" fill="currentColor" viewBox="0 0 24 24">
            <!-- Grille verticale -->
            <rect x="6" y="2" width="2" height="20" rx="1"/>
            <rect x="10" y="2" width="2" height="20" rx="1"/>
            <rect x="14" y="2" width="2" height="20" rx="1"/>
            <!-- Signe + au centre -->
            <circle cx="12" cy="12" r="8" fill="white" stroke="currentColor" stroke-width="1"/>
            <path d="M12 8v8M8 12h8" stroke="currentColor" stroke-width="2" stroke-linecap="round"/>
          </svg>
        </button>
      {/if}
    </div>
    
    <!-- En-têtes de colonnes (verticals = groupes de clients) -->
    {#each matrix.verticals as header, index}
      <div class="bg-gray-50 p-3 font-semibold text-center group relative">
        {#if editingVerticalIndex === index}
          <div class="flex items-center gap-2">
            <input
              bind:value={editingValue}
              on:keydown={handleKeydown}
              on:blur={saveVertical}
              class="flex-1 px-2 py-1 text-sm border-2 border-blue-500 rounded focus:outline-none"
              placeholder="Nom du groupe de clients"
            />
            <button on:click={saveVertical} class="p-1 text-green-600 hover:bg-green-50 rounded" aria-label="Sauvegarder">
              <svg class="w-3 h-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M5 13l4 4L19 7" />
              </svg>
            </button>
            <button on:click={cancelVerticalEdit} class="p-1 text-gray-600 hover:bg-gray-50 rounded" aria-label="Annuler">
              <svg class="w-3 h-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M6 18L18 6M6 6l12 12" />
              </svg>
            </button>
          </div>
        {:else}
          <div class="flex items-center justify-between">
            <button 
              on:click={() => startEditingVertical(index)}
              class="flex-1 text-left hover:text-blue-600 transition-colors"
            >
              {header}
            </button>
            {#if !readonly}
              <div class="opacity-0 group-hover:opacity-100 transition-opacity flex gap-1">
                <button
                  on:click={() => startEditingVertical(index)}
                  class="p-1 text-gray-500 hover:text-blue-600 hover:bg-blue-50 rounded"
                  title="Modifier"
                  aria-label="Modifier le groupe de clients"
                >
                  <svg class="w-3 h-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z" />
                  </svg>
                </button>
                {#if matrix.verticals.length > 1}
                  <button
                    on:click={() => removeVertical(index)}
                    class="p-1 text-gray-500 hover:text-red-600 hover:bg-red-50 rounded"
                    title="Supprimer"
                    aria-label="Supprimer le groupe de clients"
                  >
                    <svg class="w-3 h-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                    </svg>
                  </button>
                {/if}
              </div>
            {/if}
          </div>
        {/if}
      </div>
    {/each}
    
    <!-- Lignes avec en-têtes de lignes (horizontals = gammes de services) -->
    {#each matrix.horizontals as horizontalHeader, horizontalIndex}
      <!-- En-tête de ligne (vertical = gamme de services) -->
      <div class="bg-gray-50 p-3 font-semibold text-center group relative min-h-[120px] flex items-center justify-center">
        {#if editingHorizontalIndex === horizontalIndex}
          <div class="flex flex-col items-center gap-2 w-full">
            <input
              bind:value={editingValue}
              on:keydown={handleKeydown}
              on:blur={saveHorizontal}
              class="w-full px-2 py-1 text-sm border-2 border-blue-500 rounded focus:outline-none text-center"
              placeholder="Nom de la gamme de services"
            />
            <div class="flex gap-1">
              <button on:click={saveHorizontal} class="p-1 text-green-600 hover:bg-green-50 rounded" aria-label="Sauvegarder">
                <svg class="w-3 h-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M5 13l4 4L19 7" />
                </svg>
              </button>
              <button on:click={cancelHorizontalEdit} class="p-1 text-gray-600 hover:bg-gray-50 rounded" aria-label="Annuler">
                <svg class="w-3 h-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M6 18L18 6M6 6l12 12" />
                </svg>
              </button>
            </div>
          </div>
        {:else}
          <div class="flex flex-col items-center justify-center h-full w-full">
            <button 
              on:click={() => startEditingHorizontal(horizontalIndex)}
              class="text-center hover:text-blue-600 transition-colors mb-2 transform rotate-0"
              style="writing-mode: vertical-rl; text-orientation: mixed;"
            >
              {horizontalHeader}
            </button>
            {#if !readonly}
              <div class="opacity-0 group-hover:opacity-100 transition-opacity flex flex-col gap-1">
                <button
                  on:click={() => startEditingHorizontal(horizontalIndex)}
                  class="p-1 text-gray-500 hover:text-blue-600 hover:bg-blue-50 rounded"
                  title="Modifier"
                  aria-label="Modifier la gamme de services"
                >
                  <svg class="w-3 h-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z" />
                  </svg>
                </button>
                {#if matrix.horizontals.length > 1}
                  <button
                    on:click={() => removeHorizontal(horizontalIndex)}
                    class="p-1 text-gray-500 hover:text-red-600 hover:bg-red-50 rounded"
                    title="Supprimer"
                    aria-label="Supprimer la gamme de services"
                  >
                    <svg class="w-3 h-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                    </svg>
                  </button>
                {/if}
              </div>
            {/if}
          </div>
        {/if}
      </div>
      
      <!-- Cellules de la ligne -->
      {#each matrix.verticals as _, verticalIndex}
        <MatrixCell
          content={matrix.cells[horizontalIndex]?.[verticalIndex]?.content || {
            customTexts: [],
            linkedReferences: [],
            linkedOfferings: [],
            lastUpdated: new Date().toISOString(),
            updatedBy: ''
          }}
          verticalIndex={verticalIndex}
          horizontalIndex={horizontalIndex}
          {readonly}
          on:update={handleCellUpdate}
        />
      {/each}
    {/each}
  </div>
</div>
{:else}
  <div class="flex-1 bg-white rounded-lg shadow-sm p-4">
    <div class="text-center text-gray-500">
      <p>Aucune donnée de matrice disponible</p>
    </div>
  </div>
{/if}