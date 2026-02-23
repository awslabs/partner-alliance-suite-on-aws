<script lang="ts">
  import { createEventDispatcher } from "svelte";
  import Icon from "./Icon.svelte";
  import { t, _ } from "$lib/i18n";

  // Props
  export let searchValue: string = "";
  export let searchPlaceholder: string = $_("common.placeholders.search");
  export let filters: Array<{
    key: string;
    label: string;
    value: string;
    options: Array<{ value: string; label: string }>;
  }> = [];
  export let loading: boolean = false;
  export let showClearButton: boolean = true;

  // Events
  const dispatch = createEventDispatcher<{
    search: { query: string };
    filterChange: { key: string; value: string };
    clear: void;
  }>();

  // Local state
  let searchInput: HTMLInputElement;
  let searchTimeout: ReturnType<typeof setTimeout>;

  // Handle search with debounce
  function handleSearchInput(event: Event): void {
    const target = event.target as HTMLInputElement;
    const query = target.value;

    // Clear previous timeout
    if (searchTimeout) {
      clearTimeout(searchTimeout);
    }

    // Set new timeout for debounced search
    searchTimeout = setTimeout(() => {
      dispatch("search", { query });
    }, 300);
  }

  // Handle filter change
  function handleFilterChange(key: string, event: Event): void {
    const target = event.target as HTMLSelectElement;
    const value = target.value;
    dispatch("filterChange", { key, value });
  }

  // Handle clear all
  function handleClear(): void {
    searchValue = "";
    if (searchInput) {
      searchInput.value = "";
    }

    // Reset all filters
    filters.forEach((filter) => {
      filter.value = "";
    });

    dispatch("clear");
  }

  // Check if any filters are active
  $: hasActiveFilters = searchValue || filters.some((filter) => filter.value);
</script>

<div class="bg-base-100 border border-base-300 rounded-lg p-4 mb-4">
  <div class="flex flex-col sm:flex-row gap-4 items-start sm:items-center">
    <!-- Search input -->
    <div class="flex-1 min-w-0">
      <div class="relative">
        <div
          class="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none"
        >
          <Icon name="search" size="sm" className="text-base-content/50" />
        </div>
        <input
          bind:this={searchInput}
          type="text"
          class="input input-bordered w-full pl-10 pr-4"
          placeholder={searchPlaceholder}
          value={searchValue}
          disabled={loading}
          on:input={handleSearchInput}
        />
        {#if loading}
          <div class="absolute inset-y-0 right-0 pr-3 flex items-center">
            <span class="loading loading-spinner loading-sm"></span>
          </div>
        {/if}
      </div>
    </div>

    <!-- Filters -->
    {#if filters.length > 0}
      <div class="flex flex-wrap gap-2">
        {#each filters as filter}
          <div class="form-control">
            <label class="label py-0" for="filter-{filter.key}">
              <span class="label-text text-xs">{filter.label}</span>
            </label>
            <select
              id="filter-{filter.key}"
              class="select select-bordered select-sm"
              bind:value={filter.value}
              disabled={loading}
              on:change={(e) => handleFilterChange(filter.key, e)}
            >
              <option value="">Tous</option>
              {#each filter.options as option}
                <option value={option.value}>{option.label}</option>
              {/each}
            </select>
          </div>
        {/each}
      </div>
    {/if}

    <!-- Clear button -->
    {#if showClearButton && hasActiveFilters}
      <button
        aria-label="Action"
        class="btn btn-outline btn-sm"
        disabled={loading}
        on:click={handleClear}
        title={$_("domains.common.general.effacerTousLesFiltres")}
      >
        <Icon name="x" size="sm" />
        Effacer
      </button>
    {/if}
  </div>

  <!-- Active filters summary -->
  {#if hasActiveFilters}
    <div class="mt-3 pt-3 border-t border-base-300">
      <div class="flex flex-wrap gap-2 items-center">
        <span class="text-xs text-base-content/70">Filtres actifs :</span>

        {#if searchValue}
          <div class="badge badge-primary badge-sm gap-1">
            <Icon name="search" size="sm" />
            "{searchValue}"
          </div>
        {/if}

        {#each filters as filter}
          {#if filter.value}
            {@const selectedOption = filter.options.find(
              (opt) => opt.value === filter.value,
            )}
            <div class="badge badge-secondary badge-sm gap-1">
              {filter.label}: {selectedOption?.label || filter.value}
            </div>
          {/if}
        {/each}
      </div>
    </div>
  {/if}
</div>
