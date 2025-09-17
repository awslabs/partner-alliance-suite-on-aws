<script lang="ts">
  import { createEventDispatcher } from "svelte";
  import type { PackagedOffering } from "$lib/types/domains.types";

  export let availableOfferings: PackagedOffering[] = [];
  export let loading = false;

  const dispatch = createEventDispatcher<{
    select: PackagedOffering;
    cancel: void;
  }>();
</script>

<div class="flex flex-col gap-3">
  <h4 class="text-sm font-medium text-gray-700">
    Sélectionner une offre packagée :
  </h4>

  {#if loading}
    <div class="text-center py-4 text-gray-500 text-sm">
      Chargement...
    </div>
  {:else if availableOfferings.length > 0}
    <div class="max-h-48 overflow-y-auto space-y-2">
      {#each availableOfferings as offering}
        <button
          type="button"
          class="w-full p-3 text-left border border-purple-200 rounded-lg hover:bg-purple-50 hover:border-purple-300 transition-colors"
          on:click={() => dispatch('select', offering)}
        >
          <div class="font-medium text-purple-900">{offering.name}</div>
          <div class="text-xs text-purple-600">
            {offering.description}
          </div>
        </button>
      {/each}
    </div>
  {:else}
    <div class="text-center py-4 text-gray-500 text-sm">
      Aucune offre disponible
    </div>
  {/if}

  <div class="flex justify-end pt-2 border-t border-gray-200">
    <button
      type="button"
      on:click={() => dispatch('cancel')}
      class="px-3 py-1 bg-gray-600 text-white text-sm rounded hover:bg-gray-700 transition-colors"
    >
      Fermer
    </button>
  </div>
</div>