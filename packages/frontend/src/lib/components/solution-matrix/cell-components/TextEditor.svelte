<script lang="ts">
  import { createEventDispatcher } from "svelte";
  import { _ } from '$lib/i18n';

  export let text = "";
  export let isEditing = false;

  const dispatch = createEventDispatcher<{
    save: string;
    cancel: void;
  }>();

  function handleKeydown(event: KeyboardEvent) {
    if (event.key === "Enter" && (event.ctrlKey || event.metaKey)) {
      event.preventDefault();
      handleSave();
    } else if (event.key === "Escape") {
      event.preventDefault();
      dispatch('cancel');
    }
  }

  function handleSave() {
    if (text.trim() === "") {
      dispatch('cancel');
      return;
    }
    dispatch('save', text.trim());
  }
</script>

<div class="flex flex-col gap-3">
  <h4 class="text-sm font-medium text-gray-700">
    {isEditing
      ? $_('actions.modifierLaDescription')
      : $_('domains.solutionMatrix.form.nouvelleDescription')}
  </h4>

  <textarea
    bind:value={text}
    on:keydown={handleKeydown}
    on:click|stopPropagation
    placeholder={$_("domains.solutionMatrix.form.dCrivezLLMent")}
    class="p-2 text-sm border border-gray-300 rounded resize-none focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
    rows="4"
  ></textarea>

  <div class="flex gap-2 justify-end">
    <button
      type="button"
      on:click={handleSave}
      class="px-3 py-1 bg-blue-600 text-white text-sm rounded hover:bg-blue-700 transition-colors"
    >
      {isEditing ? $_('common.actions.edit') : $_('domains.solutionMatrix.actions.ajouter')}
    </button>
    <button
      type="button"
      on:click={() => dispatch('cancel')}
      class="px-3 py-1 bg-gray-600 text-white text-sm rounded hover:bg-gray-700 transition-colors"
    >
      {$_('common.actions.cancel')}
    </button>
  </div>
</div>