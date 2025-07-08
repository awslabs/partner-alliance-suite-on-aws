<script lang="ts">
  import { createEventDispatcher } from 'svelte';
  import type { WorkingBackwardsPostIt } from '$lib/types/domains.types';
  import Icon from '$lib/components/ui/Icon.svelte';
  import { workingBackwardsService } from '$lib/services/working-backwards.service';

  // Props
  export let isOpen = false;
  export let stackParent: WorkingBackwardsPostIt;
  export let stackChildren: WorkingBackwardsPostIt[] = [];
  export let isUnstacking = false;
  export let isReordering = false;

  // Events
  const dispatch = createEventDispatcher<{
    close: void;
    reorder: { parentId: string; newOrder: WorkingBackwardsPostIt[] };
    unstack: { postItId: string };
    unstackAll: { parentId: string };
  }>();

  // État local
  let draggedIndex: number | null = null;
  let dragOverIndex: number | null = null;

  // Créer la liste complète avec le parent en premier
  $: allPostIts = [stackParent, ...stackChildren.sort((a, b) => (a.stackOrder || 0) - (b.stackOrder || 0))];

  // Couleurs basées sur les votes
  function getPostItColor(votes: number) {
    return workingBackwardsService.getPostItColor(votes);
  }

  function getPostItTextColor(votes: number) {
    return workingBackwardsService.getPostItTextColor(votes);
  }

  // Fermer le modal
  function closeModal() {
    isOpen = false;
    dispatch('close');
  }

  // Gestion du drag & drop pour réorganiser
  function handleDragStart(event: DragEvent, index: number) {
    if (index === 0) return; // Ne pas permettre de déplacer le parent
    draggedIndex = index;
    event.dataTransfer!.effectAllowed = 'move';
    event.dataTransfer!.setData('text/html', '');
  }

  function handleDragOver(event: DragEvent, index: number) {
    if (draggedIndex === null || index === 0) return; // Ne pas permettre de drop sur le parent
    event.preventDefault();
    dragOverIndex = index;
  }

  function handleDragLeave() {
    dragOverIndex = null;
  }

  function handleDrop(event: DragEvent, dropIndex: number) {
    event.preventDefault();
    
    if (draggedIndex === null || dropIndex === 0 || draggedIndex === dropIndex) {
      draggedIndex = null;
      dragOverIndex = null;
      return;
    }

    // Réorganiser les enfants
    const newChildren = [...stackChildren];
    const draggedItem = newChildren[draggedIndex - 1]; // -1 car le parent n'est pas dans stackChildren
    newChildren.splice(draggedIndex - 1, 1);
    newChildren.splice(dropIndex - 1, 0, draggedItem);

    // Mettre à jour les stackOrder
    const reorderedChildren = newChildren.map((child, index) => ({
      ...child,
      stackOrder: index + 1
    }));

    dispatch('reorder', { 
      parentId: stackParent.id, 
      newOrder: reorderedChildren 
    });

    draggedIndex = null;
    dragOverIndex = null;
  }

  function handleDragEnd() {
    draggedIndex = null;
    dragOverIndex = null;
  }

  // Dépiler un post-it
  function unstackPostIt(postItId: string) {
    dispatch('unstack', { postItId });
  }

  // Dépiler tous les post-its
  function unstackAll() {
    dispatch('unstackAll', { parentId: stackParent.id });
  }

  // Gérer les clics sur le backdrop
  function handleBackdropClick(event: MouseEvent) {
    if (event.target === event.currentTarget) {
      closeModal();
    }
  }
</script>

{#if isOpen}
  <!-- Backdrop -->
  <div 
    class="fixed inset-0 bg-black bg-opacity-50 z-50 flex items-center justify-center p-4"
    on:click={handleBackdropClick}
    role="dialog"
    aria-modal="true"
    aria-labelledby="stack-modal-title"
  >
    <!-- Modal -->
    <div class="bg-white rounded-lg shadow-xl max-w-2xl w-full max-h-[80vh] overflow-hidden">
      <!-- Header -->
      <div class="flex items-center justify-between p-6 border-b">
        <h2 id="stack-modal-title" class="text-xl font-semibold text-gray-900">
          Gestion de la pile ({allPostIts.length} post-its)
        </h2>
        <button
          class="btn btn-sm btn-ghost"
          on:click={closeModal}
          title="Fermer"
        >
          <Icon name="x-mark" size="sm" />
        </button>
      </div>

      <!-- Actions -->
      <div class="px-6 py-4 bg-gray-50 border-b">
        <div class="flex items-center justify-between">
          <div class="text-sm text-gray-600">
            Glissez-déposez pour réorganiser (sauf l'idée principale)
          </div>
          <button
            class="btn btn-sm btn-error"
            on:click={unstackAll}
            title="Dépiler tous les post-its"
          >
            <Icon name="archive-box-x-mark" size="sm" />
            Tout dépiler
          </button>
        </div>
      </div>

      <!-- Liste des post-its -->
      <div class="p-6 overflow-y-auto max-h-96">
        <div class="space-y-3">
          {#each allPostIts as postIt, index (postIt.id)}
            <div
              class="flex items-center gap-4 p-4 border rounded-lg transition-all duration-200"
              class:bg-blue-50={index === 0}
              class:border-blue-200={index === 0}
              class:bg-gray-50={dragOverIndex === index && draggedIndex !== null}
              class:opacity-50={draggedIndex === index}
              draggable={index > 0}
              on:dragstart={(e) => handleDragStart(e, index)}
              on:dragover={(e) => handleDragOver(e, index)}
              on:dragleave={handleDragLeave}
              on:drop={(e) => handleDrop(e, index)}
              on:dragend={handleDragEnd}
            >
              <!-- Indicateur de position -->
              <div class="flex-shrink-0 w-8 h-8 rounded-full flex items-center justify-center text-sm font-bold"
                   class:bg-blue-500={index === 0}
                   class:text-white={index === 0}
                   class:bg-gray-200={index > 0}
                   class:text-gray-700={index > 0}
              >
                {index === 0 ? '👑' : index}
              </div>

              <!-- Aperçu du post-it -->
              <div class="flex-1 min-w-0">
                <div class="flex items-center gap-2 mb-2">
                  <div class="w-4 h-4 rounded {getPostItColor(postIt.votes)} border"></div>
                  {#if index === 0}
                    <span class="text-xs font-semibold text-blue-600 bg-blue-100 px-2 py-1 rounded">
                      IDÉE PRINCIPALE
                    </span>
                  {/if}
                  {#if postIt.votes > 0}
                    <span class="text-xs bg-red-100 text-red-700 px-2 py-1 rounded">
                      {postIt.votes} vote{postIt.votes > 1 ? 's' : ''}
                    </span>
                  {/if}
                </div>
                <p class="text-sm text-gray-900 line-clamp-2">
                  {postIt.content}
                </p>
              </div>

              <!-- Actions -->
              <div class="flex-shrink-0 flex items-center gap-2">
                {#if index > 0}
                  <!-- Poignée de drag -->
                  <div class="cursor-move text-gray-400 hover:text-gray-600" title="Glisser pour réorganiser">
                    <Icon name="arrows-up-down" size="sm" />
                  </div>
                  
                  <!-- Bouton dépiler -->
                  <button
                    class="btn btn-xs btn-ghost text-orange-600 hover:bg-orange-100"
                    on:click={() => unstackPostIt(postIt.id)}
                    title="Dépiler ce post-it"
                  >
                    <Icon name="archive-box-arrow-down" size="sm" />
                  </button>
                {/if}
              </div>
            </div>
          {/each}
        </div>
      </div>

      <!-- Footer -->
      <div class="px-6 py-4 bg-gray-50 border-t">
        <div class="flex justify-end">
          <button
            class="btn btn-primary"
            on:click={closeModal}
          >
            Fermer
          </button>
        </div>
      </div>
    </div>
  </div>
{/if}

<style>
  .line-clamp-2 {
    display: -webkit-box;
    -webkit-line-clamp: 2;
    -webkit-box-orient: vertical;
    overflow: hidden;
  }
</style>