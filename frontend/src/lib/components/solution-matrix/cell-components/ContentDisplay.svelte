<script lang="ts">
  import { createEventDispatcher } from "svelte";
  import type { CellContent, CustomTextItem, LinkedEntity } from "$lib/types/solution-matrix";
  import Icon from "$lib/components/ui/Icon.svelte";
  import { _, translate } from '$lib/i18n';

  export let content: CellContent;
  export let readonly = false;

  const dispatch = createEventDispatcher<{
    editText: CustomTextItem;
    removeText: string;
    removeEntity: { type: 'reference' | 'offering', id: string };
    addContent: void;
  }>();
</script>

<div class="flex-1 p-3 flex flex-col gap-2">
  {#each content?.customTexts || [] as textItem}
    <div class="relative">
      <div
        class="text-sm text-gray-800 whitespace-pre-wrap bg-yellow-100 p-3 rounded-lg border-l-4 border-yellow-400 shadow-sm transform rotate-1 hover:rotate-0 transition-transform"
      >
        <div class="flex items-start gap-2">
          <span class="flex-1 font-medium">{textItem.text}</span>
          {#if !readonly}
            <div class="flex gap-1">
              <button
                class="p-1 text-yellow-700 hover:bg-yellow-200 rounded transition-colors"
                on:click|stopPropagation={() => dispatch('editText', textItem)}
                title={translate('common.actions.edit')}
                aria-label={$_('common.actions.modifierLeTexte')}
              >
                <Icon name="edit" size="xs" />
              </button>
              <button
                class="p-1 text-yellow-700 hover:bg-yellow-200 rounded transition-colors"
                on:click|stopPropagation={() => dispatch('removeText', textItem.id)}
                title={$_('common.actions.delete')}
                aria-label={$_('common.actions.supprimerLeTexte')}
              >
                <Icon name="trash" size="xs" />
              </button>
            </div>
          {/if}
        </div>
      </div>
    </div>
  {/each}

  {#each content?.linkedOfferings || [] as offering}
    <div class="relative">
      <div
        class="text-sm text-purple-900 whitespace-pre-wrap bg-purple-100 p-3 rounded-lg border-l-4 border-purple-400 shadow-sm transform -rotate-1 hover:rotate-0 transition-transform"
      >
        <div class="flex items-start gap-2">
          <Icon
            name="cube"
            size="sm"
            className="text-purple-600 flex-shrink-0 mt-0.5"
          />
          <span class="flex-1 font-medium">{offering.displayName}</span>
          {#if !readonly}
            <button
              class="p-1 text-purple-700 hover:bg-purple-200 rounded transition-colors"
              on:click|stopPropagation={() => dispatch('removeEntity', { type: 'offering', id: offering.id })}
              title={$_('common.actions.delete')}
              aria-label={$_("domains.solutionMatrix.general.supprimerLOffrePackagE")}
            >
              <Icon name="trash" size="xs" />
            </button>
          {/if}
        </div>
      </div>
    </div>
  {/each}

  {#each content?.linkedReferences || [] as reference}
    <div class="relative">
      <div
        class="text-sm text-green-900 whitespace-pre-wrap bg-green-100 p-3 rounded-lg border-l-4 border-green-400 shadow-sm transform rotate-1 hover:rotate-0 transition-transform"
      >
        <div class="flex items-start gap-2">
          <Icon
            name="company"
            size="sm"
            className="text-green-600 flex-shrink-0 mt-0.5"
          />
          <span class="flex-1 font-medium">{reference.displayName}</span>
          {#if !readonly}
            <button
              class="p-1 text-green-700 hover:bg-green-200 rounded transition-colors"
              on:click|stopPropagation={() => dispatch('removeEntity', { type: 'reference', id: reference.id })}
              title={$_('common.actions.delete')}
              aria-label={$_('common.actions.supprimerLaReferenceClient')}
            >
              <Icon name="trash" size="xs" />
            </button>
          {/if}
        </div>
      </div>
    </div>
  {/each}

  {#if !(content?.customTexts?.length > 0 || content?.linkedReferences?.length > 0 || content?.linkedOfferings?.length > 0)}
    <div class="flex-1 flex items-center justify-center text-sm bg-transparent">
      {#if !readonly}
        <span class="text-gray-600 opacity-0 group-hover:opacity-100 transition-opacity duration-200">
          {$_('domains.solutionMatrix.actions.clickToAddContent')}
        </span>
      {/if}
    </div>
  {:else if !readonly}
    <div class="mt-2">
      <button
        type="button"
        class="btn btn-ghost btn-sm shadow-none w-full text-gray-400 flex items-center justify-center gap-2 hover:text-gray-600"
        on:click|stopPropagation={() => dispatch('addContent')}
      >
        <Icon name="plus" size="sm" />
        {$_('common.actions.addElement')}
      </button>
    </div>
  {/if}
</div>