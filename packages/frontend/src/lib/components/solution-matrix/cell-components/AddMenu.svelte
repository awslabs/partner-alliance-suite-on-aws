<script lang="ts">
  import { createEventDispatcher } from "svelte";
  import Icon from "$lib/components/ui/Icon.svelte";
  import { _ } from "$lib/i18n";

  const dispatch = createEventDispatcher<{
    addReference: void;
    addOffering: void;
    addText: void;
    cancel: void;
  }>();
</script>

<div class="flex flex-col gap-2">
  <h4 class="text-sm font-medium text-gray-700 mb-2">
    {$_('common.actions.addElement')} :
  </h4>

  <button
    type="button"
    class="w-full px-3 py-2 text-sm rounded border border-green-300 bg-green-50 text-green-700 hover:bg-green-100 transition-colors flex items-center gap-2"
    on:click={() => dispatch('addReference')}
  >
    <Icon name="users" size="sm" />
    {$_('domains.solutionMatrix.actions.addClientReference')}
  </button>

  <button
    type="button"
    class="w-full px-3 py-2 text-sm rounded border border-purple-300 bg-purple-50 text-purple-700 hover:bg-purple-100 transition-colors flex items-center gap-2"
    on:click={() => dispatch('addOffering')}
  >
    <Icon name="cube" size="sm" />
    {$_('domains.solutionMatrix.actions.addPackagedOffering')}
  </button>

  <button
    type="button"
    class="w-full px-3 py-2 text-sm rounded border border-blue-300 bg-blue-50 text-blue-700 hover:bg-blue-100 transition-colors flex items-center gap-2"
    on:click={() => dispatch('addText')}
  >
    <Icon name="edit" size="sm" />
    {$_('domains.solutionMatrix.actions.addFreeDescription')}
  </button>
</div>

<div class="flex gap-2 justify-end pt-2 border-t border-gray-200">
  <button
    type="button"
    on:click={() => dispatch('cancel')}
    class="px-3 py-1 bg-gray-600 text-white text-sm rounded hover:bg-gray-700 transition-colors"
  >
    {$_('common.actions.close')}
  </button>
</div>