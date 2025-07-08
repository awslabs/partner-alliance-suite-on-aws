<script lang="ts">
  import { createEventDispatcher } from 'svelte';
  import type { WorkingBackwardsPostIt } from '$lib/types/domains.types';
  import { workingBackwardsService } from '$lib/services/working-backwards.service';
  import Icon from '$lib/components/ui/Icon.svelte';

  // Props
  export let postIt: WorkingBackwardsPostIt;
  export let readonly = false;
  export let selected = false;
  export let draggable = false;
  export let isDropTarget = false;

  // Events
  const dispatch = createEventDispatcher<{
    edit: { postIt: WorkingBackwardsPostIt };
    delete: { postIt: WorkingBackwardsPostIt };
    vote: { postIt: WorkingBackwardsPostIt };
    unvote: { postIt: WorkingBackwardsPostIt };
    select: { postIt: WorkingBackwardsPostIt };
    dragstart: { postIt: WorkingBackwardsPostIt; event: DragEvent };
    dragend: { postIt: WorkingBackwardsPostIt; event: DragEvent };
    droponpostit: { postIt: WorkingBackwardsPostIt; event: DragEvent };
    dragenterpostit: { postIt: WorkingBackwardsPostIt };
    dragleavepostit: { postIt: WorkingBackwardsPostIt };
    managestack: { postIt: WorkingBackwardsPostIt; event?: MouseEvent };
  }>();

  // État local
  let isEditing = false;
  let editContent = postIt.content;

  // Couleurs basées sur les votes
  $: backgroundColor = workingBackwardsService.getPostItColor(postIt.votes);
  $: textColor = workingBackwardsService.getPostItTextColor(postIt.votes);

  // Gestion de l'édition
  function startEdit() {
    if (readonly) return;
    isEditing = true;
    editContent = postIt.content;
  }

  function saveEdit() {
    if (editContent.trim() !== postIt.content) {
      dispatch('edit', { postIt: { ...postIt, content: editContent.trim() } });
    }
    isEditing = false;
  }

  function cancelEdit() {
    isEditing = false;
    editContent = postIt.content;
  }

  function handleKeydown(event: KeyboardEvent) {
    if (event.key === 'Enter' && !event.shiftKey) {
      event.preventDefault();
      saveEdit();
    } else if (event.key === 'Escape') {
      event.preventDefault();
      cancelEdit();
    }
  }

  // Gestion des votes
  function handleVote() {
    if (readonly) return;
    dispatch('vote', { postIt });
  }

  function handleUnvote() {
    if (readonly) return;
    dispatch('unvote', { postIt });
  }

  // Gestion de la sélection
  function handleClick() {
    dispatch('select', { postIt });
  }

  // Gestion du drag & drop
  function handleDragStart(event: DragEvent) {
    if (!draggable) return;
    dispatch('dragstart', { postIt, event });
  }

  function handleDragEnd(event: DragEvent) {
    if (!draggable) return;
    dispatch('dragend', { postIt, event });
  }

  // Gestion du drag & drop pour l'empilement
  function handleDragEnter(event: DragEvent) {
    if (!draggable || readonly) return;
    event.preventDefault();
    dispatch('dragenterpostit', { postIt });
  }

  function handleDragLeave(event: DragEvent) {
    if (!draggable || readonly) return;
    event.preventDefault();
    dispatch('dragleavepostit', { postIt });
  }

  function handleDragOver(event: DragEvent) {
    if (!draggable || readonly) return;
    event.preventDefault();
    event.dataTransfer!.dropEffect = 'move';
  }

  function handleDropOnThis(event: DragEvent) {
    if (!draggable || readonly) return;
    event.preventDefault();
    event.stopPropagation();
    dispatch('droponpostit', { postIt, event });
  }
</script>

<div
  class="post-it relative group cursor-pointer transition-all duration-200 hover:scale-105 hover:shadow-lg {backgroundColor} border-2 rounded-lg p-3 min-h-[120px] max-w-[200px] {selected ? 'ring-2 ring-primary' : ''}"
  class:opacity-75={draggable}
  class:border-green-500={isDropTarget}
  class:border-4={isDropTarget}
  class:bg-green-50={isDropTarget}
  draggable={draggable}
  on:click={handleClick}
  on:dragstart={handleDragStart}
  on:dragend={handleDragEnd}
  on:dragenter={handleDragEnter}
  on:dragleave={handleDragLeave}
  on:dragover={handleDragOver}
  on:drop={handleDropOnThis}
  role="button"
  tabindex="0"
  on:keydown={(e) => e.key === 'Enter' && handleClick()}
>
  <!-- Badge de votes -->
  {#if postIt.votes > 0}
    <div class="absolute -top-2 -right-2 bg-red-500 text-white text-xs rounded-full w-6 h-6 flex items-center justify-center font-bold shadow-md">
      {postIt.votes}
    </div>
  {/if}

  <!-- Indicateur de pile (cliquable) -->
  {#if postIt.stackChildren && postIt.stackChildren.length > 0}
    <button
      class="absolute -top-2 -left-2 bg-blue-500 hover:bg-blue-600 text-white text-xs rounded-full w-6 h-6 flex items-center justify-center font-bold shadow-md transition-colors duration-200 z-10"
      on:click|stopPropagation={(e) => dispatch('managestack', { postIt, event: e })}
      title="Gérer la pile ({postIt.stackChildren.length + 1} post-its)"
    >
      {postIt.stackChildren.length + 1}
    </button>
  {/if}

  <!-- Indicateur de drop target pour empilement -->
  {#if isDropTarget}
    <div class="absolute inset-0 border-2 border-dashed border-green-500 rounded-lg bg-green-100 bg-opacity-50 flex items-center justify-center">
      <div class="bg-green-500 text-white px-2 py-1 rounded text-xs font-bold">
        Empiler ici
      </div>
    </div>
  {/if}

  <!-- Contenu du post-it -->
  <div class="flex flex-col h-full {textColor}">
    {#if isEditing}
      <!-- Mode édition -->
      <textarea
        bind:value={editContent}
        on:keydown={handleKeydown}
        on:blur={saveEdit}
        class="w-full h-full resize-none bg-transparent border-none outline-none text-sm placeholder-gray-400"
        placeholder="Tapez votre idée..."
        rows="4"
        autofocus
      ></textarea>
    {:else}
      <!-- Mode lecture -->
      <div class="flex-1 text-sm leading-relaxed whitespace-pre-wrap break-words">
        {postIt.content}
      </div>
    {/if}

    <!-- Actions (visibles au survol ou si sélectionné) -->
    {#if !readonly}
      <div class="flex justify-between items-center mt-2 opacity-0 group-hover:opacity-100 transition-opacity duration-200" class:opacity-100={selected}>
        <!-- Actions de vote -->
        <div class="flex items-center gap-1">
          <button
            class="btn btn-xs btn-ghost text-green-600 hover:bg-green-100"
            on:click|stopPropagation={handleVote}
            title="Voter pour cette idée"
          >
            <Icon name="thumb-up" size="sm" />
          </button>
          {#if postIt.votes > 0}
            <button
              class="btn btn-xs btn-ghost text-red-600 hover:bg-red-100"
              on:click|stopPropagation={handleUnvote}
              title="Retirer un vote"
            >
              <Icon name="thumb-down" size="sm" />
            </button>
          {/if}
        </div>

        <!-- Actions d'édition -->
        <div class="flex items-center gap-1">
          {#if postIt.stackChildren && postIt.stackChildren.length > 0}
            <button
              class="btn btn-xs btn-ghost text-purple-600 hover:bg-purple-100"
              on:click|stopPropagation={(e) => dispatch('managestack', { postIt, event: e })}
              title="Gérer la pile"
            >
              <Icon name="squares-2x2" size="sm" />
            </button>
          {/if}
          <button
            class="btn btn-xs btn-ghost text-blue-600 hover:bg-blue-100"
            on:click|stopPropagation={startEdit}
            title="Modifier"
          >
            <Icon name="pencil" size="sm" />
          </button>
          <button
            class="btn btn-xs btn-ghost text-red-600 hover:bg-red-100"
            on:click|stopPropagation={() => dispatch('delete', { postIt })}
            title="Supprimer"
          >
            <Icon name="trash" size="sm" />
          </button>
        </div>
      </div>
    {/if}
  </div>

  <!-- Indicateur de connexions -->
  {#if (postIt.connectionsRight && postIt.connectionsRight.length > 0) || (postIt.connectionsLeft && postIt.connectionsLeft.length > 0)}
    <div class="absolute bottom-1 left-1 bg-blue-100 text-blue-700 text-xs px-2 py-1 rounded-full flex items-center gap-1">
      <Icon name="link" size="sm" />
      {(postIt.connectionsRight?.length || 0) + (postIt.connectionsLeft?.length || 0)}
    </div>
  {/if}

</div>

<style>
  .post-it {
    /* Effet de post-it avec ombre */
    box-shadow: 
      0 1px 3px rgba(0, 0, 0, 0.12),
      0 1px 2px rgba(0, 0, 0, 0.24);
  }

  .post-it:hover {
    box-shadow: 
      0 3px 6px rgba(0, 0, 0, 0.16),
      0 3px 6px rgba(0, 0, 0, 0.23);
  }

  /* Animation de rotation légère pour l'effet post-it */
  .post-it:nth-child(odd) {
    transform: rotate(-1deg);
  }

  .post-it:nth-child(even) {
    transform: rotate(1deg);
  }

  .post-it:hover {
    transform: rotate(0deg) scale(1.05);
  }
</style>