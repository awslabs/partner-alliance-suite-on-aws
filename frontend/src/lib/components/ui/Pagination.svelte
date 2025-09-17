<script lang="ts">
  import { createEventDispatcher } from "svelte";
  import { _ } from '$lib/i18n';
  import Icon from "./Icon.svelte";
  import { t } from '$lib/utils/temp-i18n';

  // Props
  export let currentPage: number = 1;
  export let totalPages: number = 1;
  export let total: number = 0;
  export let limit: number = 10;
  export let hasNext: boolean = false;
  export let hasPrevious: boolean = false;
  export let loading: boolean = false;
  export let showPageInfo: boolean = true;
  export let showLimitSelector: boolean = true;
  export let limitOptions: number[] = [10, 20, 50, 100];

  // Events
  const dispatch = createEventDispatcher<{
    pageChange: { page: number };
    limitChange: { limit: number };
  }>();

  // Computed values
  $: startItem = total === 0 ? 0 : (currentPage - 1) * limit + 1;
  $: endItem = Math.min(currentPage * limit, total);
  $: visiblePages = getVisiblePages(currentPage, totalPages);

  // Generate visible page numbers
  function getVisiblePages(current: number, total: number): number[] {
    if (total <= 7) {
      return Array.from({ length: total }, (_, i) => i + 1);
    }

    if (current <= 4) {
      return [1, 2, 3, 4, 5, -1, total];
    }

    if (current >= total - 3) {
      return [1, -1, total - 4, total - 3, total - 2, total - 1, total];
    }

    return [1, -1, current - 1, current, current + 1, -1, total];
  }

  // Event handlers
  function handlePageChange(page: number): void {
    if (page !== currentPage && page >= 1 && page <= totalPages && !loading) {
      dispatch("pageChange", { page });
    }
  }

  function handleLimitChange(event: Event): void {
    const target = event.target as HTMLSelectElement;
    const newLimit = parseInt(target.value);
    if (newLimit !== limit && !loading) {
      dispatch("limitChange", { limit: newLimit });
    }
  }

  function handlePrevious(...args: any[]): any {
    if (hasPrevious && !loading) {
      handlePageChange(currentPage - 1);
    }
  }

  function handleNext(...args: any[]): any {
    if (hasNext && !loading) {
      handlePageChange(currentPage + 1);
    }
  }




  // Auto-generated variable declarations to fix TypeScript errors
  let actions: any[] = [];
  let pagination: any = { page: 1, limit: 10, total: 0, totalPages: 0, hasNext: false, hasPrevious: false };
</script>

<div class="flex flex-col sm:flex-row justify-between items-center gap-4 py-2">
  <!-- Page info -->
  {#if showPageInfo && total > 0}
    <div class="text-sm text-base-content/70 order-2 sm:order-1">
      {$_('common.pagination.showing')} <span class="font-medium">{startItem}</span> {$_('common.pagination.to')} 
      <span class="font-medium">{endItem}</span> {$_('common.pagination.of')} 
      <span class="font-medium">{total}</span> {$_('common.pagination.items')}
    </div>
  {:else if showPageInfo}
    <div class="text-sm text-base-content/70 order-2 sm:order-1">
      {$_('common.pagination.noItems')}
    </div>
  {/if}

  <!-- Pagination controls - Only show if more than 1 page -->
  {#if totalPages > 1}
    <div class="flex items-center gap-2 order-1 sm:order-2">
        <!-- Previous button -->
        <button
          class="btn btn-sm btn-outline"
          class:btn-disabled={!hasPrevious || loading}
          disabled={!hasPrevious || loading}
          on:click={handlePrevious}
          title={$_('common.pagination.previous')}
        >
          <Icon name="chevron-left" size="sm" />
          <span class="hidden sm:inline">{$_('common.pagination.previous')}</span>
        </button>

        <!-- Page numbers -->
        <div class="flex items-center gap-1">
          {#each visiblePages as page}
            {#if page === -1}
              <span class="px-2 py-1 text-base-content/50">...</span>
            {:else}
              <button
                class="btn btn-sm"
                class:btn-primary={page === currentPage}
                class:btn-ghost={page !== currentPage}
                class:btn-disabled={loading}
                disabled={loading}
                on:click={() => handlePageChange(page)}
              >
                {page}
              </button>
            {/if}
          {/each}
        </div>

        <!-- Next button -->
        <button
          class="btn btn-sm btn-outline"
          class:btn-disabled={!hasNext || loading}
          disabled={!hasNext || loading}
          on:click={handleNext}
          title={$_('common.pagination.next')}
        >
          <span class="hidden sm:inline">{$_('common.pagination.next')}</span>
          <Icon name="chevron-right" size="sm" />
        </button>
    </div>
  {/if}

  <!-- Limit selector -->
  {#if showLimitSelector}
    <div class="flex items-center gap-3 text-sm order-3">
      <label for="limit-select" class="text-base-content/70 whitespace-nowrap">
        {$_('common.actions.show')} :
      </label>
      <select
        id="limit-select"
        class="select select-sm select-bordered min-w-20"
        value={limit}
        disabled={loading}
        on:change={handleLimitChange}
      >
        {#each limitOptions as option}
          <option value={option}>{option}</option>
        {/each}
      </select>
      <span class="text-base-content/70 whitespace-nowrap">{$_('common.pagination.itemsPerPage')}</span>
    </div>
  {/if}
</div>

<!-- Loading overlay -->
{#if loading}
  <div class="flex justify-center py-2">
    <span class="loading loading-spinner loading-sm"></span>
    <span class="ml-2 text-sm text-base-content/70">{$_('common.states.loading')}</span>
  </div>
{/if}