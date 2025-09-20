<script lang="ts">
  import { createEventDispatcher, onMount } from "svelte";
  import type { WorkingBackwardsPostIt } from "$lib/types/domains.types";
  import Icon from "$lib/components/ui/Icon.svelte";
  import { workingBackwardsService } from "$lib/services/working-backwards.service";
  import { logger } from "$lib/utils/logger";
  import { t } from "$lib/i18n";

  // Props
  export let isOpen: boolean = false;
  export let stackParent: WorkingBackwardsPostIt;
  export let stackChildren: WorkingBackwardsPostIt[] = [];
  export let position = { x: 0, y: 0 };
  export let isUnstacking: boolean = false;
  export let isReordering: boolean = false;

  // Events
  const dispatch = createEventDispatcher<{
    close: void;
    unstack: { postItId: string };
    unstackAll: { parentId: string };
    reorder: { parentId: string; newOrder: WorkingBackwardsPostIt[] };
  }>();

  let menuElement: HTMLDivElement;
  let draggedItem: WorkingBackwardsPostIt | null = null;
  let dragOverIndex: number | null = null;

  // Créer la liste complète avec le parent en premier
  $: allPostIts = [
    stackParent,
    ...stackChildren.sort((a, b) => (a.stackOrder || 0) - (b.stackOrder || 0)),
  ];

  // Couleurs basées sur les votes
  function getPostItColor(votes: number): string {
    return workingBackwardsService.getPostItColor(votes);
  }

  // Fermer le menu
  function closeMenu(): void {
    isOpen = false;
    dispatch("close");
  }

  // Dépiler un post-it spécifique
  function unstackPostIt(postItId: string): void {
    logger.debug($t("common.stackmenuUnstackpostitAppelePour"), { postItId });
    dispatch("unstack", { postItId });
    logger.debug("Action performed");
    closeMenu();
  }

  // Dépiler tous les post-its
  function unstackAll(): void {
    logger.debug($t("common.stackmenuUnstackallAppelePourParent"), {
      parentId: stackParent.id,
    });
    dispatch("unstackAll", { parentId: stackParent.id });
    logger.debug("Action performed");
    closeMenu();
  }

  // Gestion du drag & drop
  function handleDragStart(
    event: DragEvent,
    postIt: WorkingBackwardsPostIt,
  ): void {
    draggedItem = postIt;
    if (event.dataTransfer) {
      event.dataTransfer.effectAllowed = "move";
      event.dataTransfer.setData("text/plain", postIt.id);
    }
  }

  function handleDragEnd(): void {
    draggedItem = null;
    dragOverIndex = null;
  }

  function handleDragOver(event: DragEvent, index: number): void {
    event.preventDefault();
    dragOverIndex = index;
    if (event.dataTransfer) {
      event.dataTransfer.dropEffect = "move";
    }
  }

  function handleDragLeave(): void {
    dragOverIndex = null;
  }

  function handleDrop(event: DragEvent, targetIndex: number): void {
    event.preventDefault();

    if (!draggedItem) return;

    const draggedIndex = allPostIts.findIndex((p) => p.id === draggedItem!.id);
    if (draggedIndex === -1 || draggedIndex === targetIndex) return;

    // Créer le nouvel ordre
    const newOrder = [...allPostIts];
    const [removed] = newOrder.splice(draggedIndex, 1);
    newOrder.splice(targetIndex, 0, removed);

    // Mettre à jour les stackOrder et stackParentId
    const updatedPostIts = newOrder.map((postIt, index) => ({
      ...postIt,
      stackOrder: index,
      stackParentId: index === 0 ? undefined : newOrder[0].id, // Le premier devient parent, les autres enfants
      stackChildren: index === 0 ? newOrder.slice(1).map((p) => p.id) : [], // Seul le parent a des enfants
    }));

    logger.debug("Reordering stack:", {
      oldOrder: allPostIts.map((p) => ({
        id: p.id,
        content: p.content,
        order: p.stackOrder,
      })),
      newOrder: updatedPostIts.map((p) => ({
        id: p.id,
        content: p.content,
        order: p.stackOrder,
        isParent: p.stackParentId === null,
      })),
    });

    // Émettre l'événement de réorganisation
    dispatch("reorder", {
      parentId: updatedPostIts[0].id, // Le nouveau parent
      newOrder: updatedPostIts,
    });

    // Reset
    draggedItem = null;
    dragOverIndex = null;
  }

  // Gérer les clics à l'extérieur
  function handleClickOutside(event: MouseEvent): void {
    if (menuElement && !menuElement.contains(event.target as Node)) {
      closeMenu();
    }
  }

  // Gérer la touche Escape
  function handleKeydown(event: KeyboardEvent): void {
    if (event.key === "Escape") {
      closeMenu();
    }
  }

  onMount(() => {
    if (isOpen) {
      document.addEventListener("click", handleClickOutside);
      document.addEventListener("keydown", handleKeydown);

      return () => {
        document.removeEventListener("click", handleClickOutside);
        document.removeEventListener("keydown", handleKeydown);
      };
    }
  });

  // Ajuster la position pour éviter le débordement
  $: adjustedPosition = (() => {
    if (!menuElement) return position;

    const rect = menuElement.getBoundingClientRect();
    const viewportWidth = window.innerWidth;
    const viewportHeight = window.innerHeight;

    let x = position.x;
    let y = position.y;

    // Ajuster horizontalement
    if (x + rect.width > viewportWidth) {
      x = viewportWidth - rect.width - 10;
    }

    // Ajuster verticalement
    if (y + rect.height > viewportHeight) {
      y = viewportHeight - rect.height - 10;
    }

    return { x, y };
  })();
</script>

{#if isOpen}
  <div
    bind:this={menuElement}
    class="fixed z-50 bg-white rounded-lg shadow-xl border border-gray-200 min-w-64 max-w-80"
    style="left: {adjustedPosition.x}px; top: {adjustedPosition.y}px;"
    role="menu"
    aria-labelledby="stack-menu"
  >
    <!-- Header -->
    <div class="px-4 py-3 border-b border-gray-100">
      <div class="flex items-center justify-end">
        <button
          aria-label={$t("common.actions.close")}
          class="btn btn-xs btn-ghost"
          on:click={closeMenu}
          title={$t("common.actions.close")}
        >
          <Icon name="x-mark" size="sm" />
        </button>
      </div>
    </div>

    <!-- Liste compacte des post-its -->
    <div class="max-h-64 overflow-y-auto">
      {#each allPostIts as postIt, index (postIt.id)}
        <div
          class="px-4 py-2 border-b border-gray-50 last:border-b-0 transition-colors"
          class:hover:bg-gray-50={draggedItem?.id !== postIt.id &&
            !isReordering}
          class:bg-blue-50={dragOverIndex === index}
          class:opacity-50={draggedItem?.id === postIt.id || isReordering}
          class:pointer-events-none={isReordering || isUnstacking}
          draggable={!isReordering && !isUnstacking}
          role="listitem"
          on:dragstart={(e: any) =>
            !isReordering && !isUnstacking && handleDragStart(e, postIt)}
          on:dragend={handleDragEnd}
          on:dragover={(e: any) =>
            !isReordering && !isUnstacking && handleDragOver(e, index)}
          on:dragleave={handleDragLeave}
          on:drop={(e: any) =>
            !isReordering && !isUnstacking && handleDrop(e, index)}
        >
          <div class="flex items-center gap-3">
            <!-- Poignée de drag (grip handle) -->
            <div
              class="flex-shrink-0 w-4 h-4 flex items-center justify-center text-gray-400 hover:text-gray-600 cursor-grab active:cursor-grabbing"
            >
              <svg
                width="12"
                height="12"
                viewBox="0 0 12 12"
                fill="currentColor"
              >
                <circle cx="2" cy="2" r="1" />
                <circle cx="6" cy="2" r="1" />
                <circle cx="10" cy="2" r="1" />
                <circle cx="2" cy="6" r="1" />
                <circle cx="6" cy="6" r="1" />
                <circle cx="10" cy="6" r="1" />
                <circle cx="2" cy="10" r="1" />
                <circle cx="6" cy="10" r="1" />
                <circle cx="10" cy="10" r="1" />
              </svg>
            </div>

            <!-- Indicateur de position -->
            <div
              class="flex-shrink-0 w-6 h-6 rounded-full flex-items-center justify-center-text-xs-font-bold"
              class:bg-blue-500={index === 0}
              class:text-white={index === 0}
              class:bg-gray-200={index > 0}
              class:text-gray-700={index > 0}
            >
              {index === 0 ? "★" : index}
            </div>

            <!-- Aperçu du post-it -->
            <div class="flex-1 min-w-0">
              <div class="flex items-center gap-2 mb-1">
                {#if index === 0}
                  <span class="text-xs font-medium text-blue-600">
                    Idée principale
                  </span>
                {/if}
                {#if postIt.votes > 0}
                  <span
                    class="text-xs bg-red-100 text-red-700 px-1 py-0.5 rounded"
                  >
                    {postIt.votes}
                  </span>
                {/if}
              </div>
              <p class="text-xs text-gray-900 line-clamp-1">
                {postIt.content}
              </p>
            </div>

            <!-- Action de dépilage -->
            {#if index > 0}
              <button
                aria-label={$t("common.depilerCePostIt")}
                class="btn btn-xs btn-ghost text-orange-600 hover:bg-orange-100"
                disabled={isUnstacking || isReordering}
                on:click={() => unstackPostIt(postIt.id)}
                title={$t("common.depilerCePostIt")}
              >
                {#if isUnstacking}
                  <span class="loading loading-spinner loading-xs"></span>
                {:else}
                  <Icon name="archive-box-arrow-down" size="sm" />
                {/if}
              </button>
            {/if}
          </div>
        </div>
      {/each}
    </div>

    <!-- Actions en bas -->
    <div class="px-4 py-3 border-t border-gray-100">
      <button
        aria-label={$t("common.depilerTousLesPostIts")}
        class="btn btn-xs btn-error w-full"
        disabled={isUnstacking || isReordering}
        on:click={unstackAll}
        title={$t("common.depilerTousLesPostIts")}
      >
        {#if isUnstacking}
          <span class="loading loading-spinner loading-xs"></span>
          Dépilage...
        {:else}
          <Icon name="archive-box-arrow-down" size="sm" />
          Tout dépiler
        {/if}
      </button>
    </div>
  </div>
{/if}
