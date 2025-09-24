<script lang="ts">
  import { createEventDispatcher } from 'svelte';
  import type { SolutionMatrix, CellContent } from '$lib/types/solution-matrix';
  import MatrixCell from './MatrixCell.svelte';
  import Icon from '$lib/components/ui/Icon.svelte';

  import { calculateVotingColors } from '$lib/utils/voting-colors';
  import { _, translate } from '$lib/i18n';

  // Props
  export let matrix: SolutionMatrix;
  export let readonly = false;

  // Debug logs (commented out for production)
  // logger.debug("MatrixGrid: Component loaded with matrix:", matrix);
  // logger.debug("MatrixGrid: readonly mode:", readonly);
  // logger.debug("MatrixGrid: verticals length:", matrix?.verticals?.length);
  // logger.debug("MatrixGrid: horizontals length:", matrix?.horizontals?.length);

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
    voteVertical: { index: number };
    voteHorizontal: { index: number };
    resetVotes: void;
    resetVerticalVotes: { index: number };
    resetHorizontalVotes: { index: number };
  }>();

  // Calculer les couleurs de vote
  $: votingColors = calculateVotingColors(matrix?.voting);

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

  // Gestion des votes
  function handleVoteVertical(index: number) {
    if (readonly) return;
    dispatch('voteVertical', { index });
  }

  function handleVoteHorizontal(index: number) {
    if (readonly) return;
    dispatch('voteHorizontal', { index });
  }



  // Gestion des reset individuels
  function handleResetVerticalVotes(index: number) {
    if (readonly) return;
    dispatch('resetVerticalVotes', { index });
  }

  function handleResetHorizontalVotes(index: number) {
    if (readonly) return;
    dispatch('resetHorizontalVotes', { index });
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
<div class="flex-1 bg-white rounded-lg shadow-sm">

  
  <div class="grid border-l border-t border-gray-100 rounded overflow-hidden w-full"
       style="grid-template-columns: 200px repeat({matrix.verticals.length}, 1fr); grid-template-rows: auto repeat({matrix.horizontals.length}, minmax(120px, 1fr));">
    
    <!-- Cellule de contrôle en haut à gauche -->
    <div class="bg-gray-100 p-3 flex flex-col items-center justify-center gap-2 border-r border-b border-gray-100">
      {#if !readonly}
        <div class="flex gap-2">
          <button
            on:click={addVertical}
            class="p-2 text-primary hover:bg-primary/10 rounded transition-colors flex items-center justify-center cursor-pointer"
            title={$_("domains.solutionMatrix.general.ajouterUneGammeDeServices_")}
          >
            <!-- Icône pour ajouter une ligne (grille horizontale avec +) -->
            <Icon name="add-row" size="md" />
          </button>
          <button
            on:click={addHorizontal}
            class="p-2 text-secondary hover:bg-secondary/10 rounded transition-colors flex items-center justify-center cursor-pointer"
            title={$_("domains.solutionMatrix.general.ajouterUnGroupeDeClientsC")}
          >
            <!-- Icône pour ajouter une colonne (grille verticale avec +) -->
            <Icon name="add-row" size="md" />
          </button>
        </div>

      {/if}
    </div>
    
    <!-- En-têtes de colonnes (verticals = groupes de clients) -->
    {#each matrix.verticals as header, index}
      <div class="p-3 font-semibold text-center group relative border-r border-b border-gray-100 {votingColors.getVerticalColor(index) || 'bg-gray-50'}">
        {#if editingVerticalIndex === index}
          <div class="flex items-center gap-2">
            <input
              bind:value={editingValue}
              on:keydown={handleKeydown}
              on:blur={saveVertical}
              class="flex-1 px-2 py-1 text-sm border-2 border-blue-500 rounded focus:outline-none"
              placeholder={translate('forms.nomDuGroupeDeClients')}
            />
            <button on:click={saveVertical} class="p-1 text-green-600 hover:bg-green-50 rounded" aria-label={translate('common.actions.save')}>
              <Icon name="check" size="xs" />
            </button>
            <button on:click={cancelVerticalEdit} class="p-1 text-gray-600 hover:bg-gray-50 rounded" aria-label={translate('common.actions.cancel')}>
              <Icon name="x" size="xs" />
            </button>
          </div>
        {:else}
          <div class="flex flex-col gap-2">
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
                    title={$_('common.actions.edit')}
                    aria-label={$_('actions.modifierLeGroupeDeClients')}
                  >
                    <Icon name="edit" size="xs" />
                  </button>
                  {#if matrix.verticals.length > 1}
                    <button
                      on:click={() => removeVertical(index)}
                      class="p-1 text-gray-500 hover:text-red-600 hover:bg-red-50 rounded"
                      title={$_('common.actions.delete')}
                      aria-label={$_('actions.supprimerLeGroupeDeClients')}
                    >
                      <Icon name="trash" size="xs" />
                    </button>
                  {/if}
                </div>
              {/if}
            </div>
            <!-- Boutons de vote pour la colonne -->
            <div class="flex justify-center items-center gap-1">
              {#if !readonly}
                <button
                  class="flex items-center gap-1 p-1 rounded transition-colors cursor-pointer hover:bg-primary/10 hover:text-primary"
                  on:click={() => handleVoteVertical(index)}
                  title={$_("domains.solutionMatrix.general.voterPourCetteColonne")}
                >
                  <Icon name="thumb-up" size="sm" className="text-primary" />
                  <span class="text-sm font-medium text-primary">{matrix.voting?.verticalVotes[index] || 0}</span>
                </button>
                <button
                  on:click={() => handleResetVerticalVotes(index)}
                  class="p-1 text-gray-300 hover:text-red-400 rounded transition-colors opacity-50 hover:opacity-100"
                  title={$_('common.remettreAZeroLesVotesDeCetteColonne')}
                >
                  <Icon name="x" size="xs" />
                </button>
              {:else}
                <div class="flex items-center gap-1 p-1">
                  <Icon name="thumb-up" size="sm" className="text-gray-400" />
                  <span class="text-sm font-medium text-gray-600">{matrix.voting?.verticalVotes[index] || 0}</span>
                </div>
              {/if}
            </div>
          </div>
        {/if}
      </div>
    {/each}
    
    <!-- Lignes avec en-têtes de lignes (horizontals = gammes de services) -->
    {#each matrix.horizontals as horizontalHeader, horizontalIndex}
      <!-- En-tête de ligne (vertical = gamme de services) -->
      <div class="p-3 font-semibold text-center group relative min-h-[120px] flex items-center justify-center border-r border-b border-gray-100 {votingColors.getHorizontalColor(horizontalIndex) || 'bg-gray-50'}">
        {#if editingHorizontalIndex === horizontalIndex}
          <div class="flex flex-col items-center gap-2 w-full">
            <input
              bind:value={editingValue}
              on:keydown={handleKeydown}
              on:blur={saveHorizontal}
              class="w-full px-2 py-1 text-sm border-2 border-blue-500 rounded focus:outline-none text-center"
              placeholder={$_('forms.nomDeLaGammeDeServices')}
            />
            <div class="flex gap-1">
              <button on:click={saveHorizontal} class="p-1 text-green-600 hover:bg-green-50 rounded" aria-label={$_('common.actions.save')}>
                <Icon name="check" size="xs" />
              </button>
              <button on:click={cancelHorizontalEdit} class="p-1 text-gray-600 hover:bg-gray-50 rounded" aria-label={$_('common.actions.cancel')}>
                <Icon name="x" size="xs" />
              </button>
            </div>
          </div>
        {:else}
          <div class="flex items-center justify-between h-full w-full">
            <div class="flex flex-col items-center justify-center flex-1">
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
                    title={$_('common.actions.edit')}
                    aria-label={$_('actions.modifierLaGammeDeServices')}
                  >
                    <Icon name="edit" size="xs" />
                  </button>
                  {#if matrix.horizontals.length > 1}
                    <button
                      on:click={() => removeHorizontal(horizontalIndex)}
                      class="p-1 text-gray-500 hover:text-red-600 hover:bg-red-50 rounded"
                      title={$_('common.actions.delete')}
                      aria-label={$_('actions.supprimerLaGammeDeServices')}
                    >
                      <Icon name="trash" size="xs" />
                    </button>
                  {/if}
                </div>
              {/if}
            </div>
            <!-- Boutons de vote pour la ligne -->
            <div class="flex items-center justify-center ml-2 gap-1">
              {#if !readonly}
                <button
                  class="flex items-center gap-1 p-1 rounded transition-colors cursor-pointer hover:bg-primary/10 hover:text-primary"
                  on:click={() => handleVoteHorizontal(horizontalIndex)}
                  title={$_("domains.solutionMatrix.general.voterPourCetteLigne")}
                >
                  <Icon name="thumb-up" size="sm" className="text-primary" />
                  <span class="text-sm font-medium text-primary">{matrix.voting?.horizontalVotes[horizontalIndex] || 0}</span>
                </button>
                <button
                  on:click={() => handleResetHorizontalVotes(horizontalIndex)}
                  class="p-1 text-gray-300 hover:text-red-400 rounded transition-colors opacity-50 hover:opacity-100"
                  title={$_('common.remettreAZeroLesVotesDeCetteLigne')}
                >
                  <Icon name="x" size="xs" />
                </button>
              {:else}
                <div class="flex items-center gap-1 p-1">
                  <Icon name="thumb-up" size="sm" className="text-gray-400" />
                  <span class="text-sm font-medium text-gray-600">{matrix.voting?.horizontalVotes[horizontalIndex] || 0}</span>
                </div>
              {/if}
            </div>
          </div>
        {/if}
      </div>
      
      <!-- Cellules de la ligne -->
      {#each matrix.verticals as _, verticalIndex}
        <div class="matrix-grid-cell {votingColors.getCellColor(verticalIndex, horizontalIndex)}">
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
        </div>
      {/each}
    {/each}
  </div>
</div>
{:else}
  <div class="flex-1 bg-white rounded-lg shadow-sm">
    <div class="text-center text-gray-500">
      <p>Aucune donnée de matrice disponible</p>
    </div>
  </div>
{/if}

<style>
  /* Assurer que toutes les cellules d'une ligne ont la même hauteur */
  :global(.matrix-grid-cell) {
    height: 100%;
    min-height: 120px;
    display: flex;
    flex-direction: column;
  }
</style>