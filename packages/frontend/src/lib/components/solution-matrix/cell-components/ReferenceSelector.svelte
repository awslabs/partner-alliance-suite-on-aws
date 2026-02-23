<script lang="ts">
  import { createEventDispatcher } from "svelte";
  import type { CustomerReference } from "$lib/types/domains.types";
  import Icon from "$lib/components/ui/Icon.svelte";
  import { _ } from '$lib/i18n';

  export let availableReferences: CustomerReference[] = [];
  export let loading = false;
  export let searchQuery = "";

  const dispatch = createEventDispatcher<{
    select: CustomerReference;
    search: string;
    cancel: void;
  }>();

  function handleSearchInput(event: Event) {
    const target = event.target as HTMLInputElement;
    searchQuery = target.value;
    dispatch('search', searchQuery);
  }
</script>

<div class="flex flex-col gap-3">
  <h4 class="text-sm font-medium text-gray-700">
    {$_('domains.solutionMatrix.form.selectClientReference')}
  </h4>

  <div class="relative">
    <input
      type="text"
      value={searchQuery}
      on:input={handleSearchInput}
      placeholder={$_("domains.solutionMatrix.general.rechercherParClientProjetS")}
      class="w-full pl-8 pr-3 py-2 text-sm border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-green-500 focus:border-transparent"
    />
    <Icon
      name="search"
      size="sm"
      className="absolute left-2.5 top-2.5 text-gray-400"
    />
  </div>

  {#if loading}
    <div class="text-center py-4 text-gray-500 text-sm">
      Chargement...
    </div>
  {:else if availableReferences.length > 0}
    <div class="max-h-48 overflow-y-auto space-y-2">
      {#each availableReferences as reference}
        <button
          type="button"
          class="w-full p-3 text-left border border-green-200 rounded-lg hover:bg-green-50 hover:border-green-300 transition-colors"
          on:click={() => dispatch('select', reference)}
        >
          <div class="font-medium text-green-900">
            {reference.clientName}
          </div>
          <div class="text-sm text-green-700">
            {reference.projectName}
          </div>
          <div class="text-xs text-green-600 mt-1">
            {reference.industry} • {reference.region}
          </div>
        </button>
      {/each}
    </div>
  {:else}
    <div class="text-center py-4 text-gray-500 text-sm">
      {searchQuery.trim() !== ""
        ? $_('states.aucuneReferenceTrouvee')
        : $_('common.tapezAuMoins2CaracteresPourRechercher')}
    </div>
  {/if}

  <div class="flex justify-end pt-2 border-t border-gray-200">
    <button
      type="button"
      on:click={() => dispatch('cancel')}
      class="px-3 py-1 bg-gray-600 text-white text-sm rounded hover:bg-gray-700 transition-colors"
    >
      {$_('common.actions.close')}
    </button>
  </div>
</div>