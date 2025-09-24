<script lang="ts">
  import { createEventDispatcher } from "svelte";
  import type { WorkingBackwardsPostIt } from "$lib/types/domains.types";
  import { workingBackwardsService } from "$lib/services/working-backwards.service";
  import Icon from "$lib/components/ui/Icon.svelte";
  import { _, t } from "$lib/i18n";

  // Props
  export let postIt: WorkingBackwardsPostIt;
  export let readonly: boolean = false;
  export let selected: boolean = false;
  export let draggable: boolean = false;
  export let isDropTarget: boolean = false;
  export let showConnectors: boolean = false;
  export let isConnecting: boolean = false;
  export let isConnectionTarget: boolean = false;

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
    startconnection: { postIt: WorkingBackwardsPostIt };
    connect: { postIt: WorkingBackwardsPostIt };
  }>();

  // État local
  let isEditing: boolean = false;
  let editContent = postIt.content;

  // Couleurs basées sur les votes
  $: backgroundColor = workingBackwardsService.getPostItColor(postIt.votes);
  $: textColor = workingBackwardsService.getPostItTextColor(postIt.votes);

  // Gestion de l'édition
  function startEdit(...args: any[]): any {
    if (readonly) return;
    isEditing = true;
    editContent = postIt.content;
  }

  function saveEdit(...args: any[]): any {
    if (editContent.trim() !== postIt.content) {
      dispatch("edit", { postIt: { ...postIt, content: editContent.trim() } });
    }
    isEditing = false;
  }

  function cancelEdit(...args: any[]): any {
    isEditing = false;
    editContent = postIt.content;
  }

  function handleKeydown(event: KeyboardEvent): void {
    if (event.key === "Enter" && !event.shiftKey) {
      event.preventDefault();
      saveEdit();
    } else if (event.key === "Escape") {
      event.preventDefault();
      cancelEdit();
    }
  }

  // Gestion des votes
  function handleVote(): void {
    if (readonly) return;
    dispatch("vote", { postIt });
  }

  function handleUnvote(): void {
    if (readonly) return;
    dispatch("unvote", { postIt });
  }

  // Gestion de la sélection
  function handleClick(): void {
    dispatch("select", { postIt });
  }

  // Gestion du drag & drop
  function handleDragStart(event: DragEvent): void {
    if (!draggable) return;
    dispatch("dragstart", { postIt, event });
  }

  function handleDragEnd(event: DragEvent): void {
    if (!draggable) return;
    dispatch("dragend", { postIt, event });
  }

  // Gestion du drag & drop pour l'empilement
  function handleDragEnter(event: DragEvent): void {
    if (!draggable || readonly) return;
    event.preventDefault();
    dispatch("dragenterpostit", { postIt });
  }

  function handleDragLeave(event: DragEvent): void {
    if (!draggable || readonly) return;
    event.preventDefault();
    dispatch("dragleavepostit", { postIt });
  }

  function handleDragOver(event: DragEvent): void {
    if (!draggable || readonly) return;
    event.preventDefault();
    event.dataTransfer!.dropEffect = "move";
  }

  function handleDropOnThis(event: DragEvent): void {
    if (!draggable || readonly) return;
    event.preventDefault();
    event.stopPropagation();
    dispatch("droponpostit", { postIt, event });
  }

  // Gestion des connexions
  function handleStartConnection(event: MouseEvent): void {
    event.stopPropagation();
    dispatch("startconnection", { postIt });
  }

  function handleConnect(...args: any[]): any {
    if (event) event.stopPropagation();
    dispatch("connect", { postIt });
  }

  // Auto-generated variable declarations to fix TypeScript errors
  let actions: any[] = [];
</script>

<div
  class="relative group cursor-pointer transition-all duration-200 hover:scale-105 shadow-md hover:shadow-lg odd:rotate-[-1deg] even:rotate-[1deg] hover:rotate-0 {backgroundColor} border-2 rounded-lg p-3 min-h-[120px] max-w-[200px] {selected
    ? 'ring-2 ring-primary'
    : ''}"
  class:opacity-75={draggable}
  class:border-green-500={isDropTarget}
  class:border-4={isDropTarget}
  class:bg-green-50={isDropTarget}
  class:border-blue-500={isConnectionTarget}
  class:bg-blue-50={isConnectionTarget}
  class:ring-2={isConnecting}
  class:ring-orange-400={isConnecting}
  data-postit-id={postIt.id}
  {draggable}
  on:click={isConnectionTarget ? handleConnect : handleClick}
  on:dragstart={handleDragStart}
  on:dragend={handleDragEnd}
  on:dragenter={handleDragEnter}
  on:dragleave={handleDragLeave}
  on:dragover={handleDragOver}
  on:drop={handleDropOnThis}
  role="button"
  tabindex="0"
  on:keydown={(e: any) =>
    e.key === "Enter" && (isConnectionTarget ? handleConnect() : handleClick())}
>
  <!-- Badge de votes -->
  {#if postIt.votes > 0}
    <div
      class="absolute -top-2 -right-2 bg-red-500 text-white text-xs rounded-full w-6 h-6 flex-items-center justify-center-font-bold-shadow-md"
    >
      {postIt.votes}
    </div>
  {/if}

  <!-- Indicateur de pile -->
  {#if postIt.stackChildren && postIt.stackChildren.length > 0}
    {#if readonly}
      <!-- Mode lecture seule : indicateur non cliquable -->
      <div
        class="absolute -top-2 -left-2 bg-blue-500 text-white text-xs rounded-full w-6 h-6 flex items-center justify-center font-bold shadow-md z-10"
        title={$_("domains.workingBackwards.general.pileDePostitStackchildrenL")}
      >
        {postIt.stackChildren.length + 1}
      </div>
    {:else}
      <!-- Mode édition : indicateur cliquable -->
      <button
        aria-label="Action"
        class={$t(
          "common.absoluteTop2Left2BgBlue500HoverBgBlue600TextWhiteTextXsRoundedFullW6H6FlexItemsCenterJustifyCenterFontBoldShadowMdTransitionColorsDuration200Z10",
        )}
        on:click|stopPropagation={(e: any) =>
          dispatch("managestack", { postIt, event: e })}
        title={$t("common.gererLaPilePostitStackchildrenLength1PostIts")}
      >
        {postIt.stackChildren.length + 1}
      </button>
    {/if}
  {/if}

  <!-- Indicateur de drop target pour empilement -->
  {#if isDropTarget}
    <div
      class="absolute inset-0 border-2 border-dashed border-green-500 rounded-lg bg-green-100 bg-opacity-50 flex items-center justify-center"
    >
      <div class="bg-green-500 text-white px-2 py-1 rounded text-xs font-bold">
        Empiler ici
      </div>
    </div>
  {/if}

  <!-- Connecteur droit (visible uniquement au survol du post-it) -->
  {#if showConnectors && !readonly}
    <button
      class="absolute top-1/2 -right-2 transform -translate-y-1/2 w-4 h-4 bg-orange-500 hover:bg-orange-600 border-2 border-white rounded-sm shadow-md transition-all duration-200 hover:scale-110 z-10 opacity-0 group-hover:opacity-100"
      on:click={handleStartConnection}
      title={$t("actions.creerUneLiaison")}
      aria-label={$t("actions.creerUneLiaison")}
    >
      <div class="w-full h-full-flex items-center-justify-center">
        <div class="w-1 h-1 bg-white rounded-full"></div>
      </div>
    </button>
  {/if}

  <!-- Indicateur de connexion target -->
  {#if isConnectionTarget}
    <div
      class="absolute inset-0 border-2 border-dashed border-blue-500 rounded-lg bg-blue-100 bg-opacity-50 flex items-center justify-center"
    >
      <div class="bg-blue-500 text-white px-2 py-1 rounded text-xs font-bold">
        Cliquer pour lier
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
        placeholder={$t("common.tapezVotreIdee")}
        rows="4"
      ></textarea>
    {:else}
      <!-- Mode lecture -->
      <div
        class="flex-1 text-sm-leading-relaxed whitespace-pre-wrap-break-words"
      >
        {postIt.content}
      </div>
    {/if}

    <!-- Actions (visibles au survol ou si sélectionné) -->
    {#if !readonly}
      <div
        class="flex justify-between items-center mt-2 opacity-0 group-hover:opacity-100 transition-opacity duration-200"
        class:opacity-100={selected}
      >
        <!-- Actions de vote -->
        <div class="flex items-center gap-1">
          <button
            aria-label="Action"
            class="btn btn-xs btn-ghost text-green-600 hover:bg-green-100"
            on:click|stopPropagation={handleVote}
            title={$t("common.voterPourCetteIdee")}
          >
            <Icon name="thumb-up" size="sm" />
          </button>
          {#if postIt.votes > 0}
            <button
              aria-label="Action"
              class="btn btn-xs btn-ghost text-red-600 hover:bg-red-100"
              on:click|stopPropagation={handleUnvote}
              title={$_("domains.workingBackwards.general.retirerUnVote")}
            >
              <Icon name="thumb-down" size="sm" />
            </button>
          {/if}
        </div>

        <!-- Actions d'édition -->
        <div class="flex items-center gap-1">
          {#if postIt.stackChildren && postIt.stackChildren.length > 0}
            <button
              aria-label="Action"
              class="btn btn-xs btn-ghost text-purple-600 hover:bg-purple-100"
              on:click|stopPropagation={(e: any) =>
                dispatch("managestack", { postIt, event: e })}
              title={$t("common.gererLaPile")}
            >
              <Icon name="grid" size="sm" />
            </button>
          {/if}
          <button
            aria-label="Action"
            class="btn btn-xs btn-ghost text-blue-600 hover:bg-blue-100"
            on:click|stopPropagation={startEdit}
            title={$t("common.actions.edit")}
          >
            <Icon name="edit" size="sm" />
          </button>
          <button
            aria-label="Action"
            class="btn btn-xs btn-ghost text-red-600 hover:bg-red-100"
            on:click|stopPropagation={() => dispatch("delete", { postIt })}
            title={$t("common.actions.delete")}
          >
            <Icon name="trash" size="sm" />
          </button>
        </div>
      </div>
    {/if}
  </div>
</div>
