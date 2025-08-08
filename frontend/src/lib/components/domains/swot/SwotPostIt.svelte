<script lang="ts">
  import { createEventDispatcher } from 'svelte';
  import type { SwotItem, SwotCategory } from '$lib/types/domains.types';
  import Icon from '$lib/components/ui/Icon.svelte';

  // Props
  export let item: SwotItem;
  export let category: SwotCategory;
  export let isEditable = true;

  // Events
  const dispatch = createEventDispatcher<{
    update: { item: SwotItem };
    delete: { itemId: string };
  }>();

  // Category colors and styling
  const categoryStyles = {
    strengths: {
      bg: 'bg-green-200',
      border: 'border-green-400',
      text: 'text-green-900',
      hover: 'hover:bg-green-300'
    },
    weaknesses: {
      bg: 'bg-red-200', 
      border: 'border-red-400',
      text: 'text-red-900',
      hover: 'hover:bg-red-300'
    },
    opportunities: {
      bg: 'bg-blue-200',
      border: 'border-blue-400', 
      text: 'text-blue-900',
      hover: 'hover:bg-blue-300'
    },
    threats: {
      bg: 'bg-orange-200',
      border: 'border-orange-400',
      text: 'text-orange-900', 
      hover: 'hover:bg-orange-300'
    }
  };

  $: style = categoryStyles[category];

  // Tooltip content for hover
  $: tooltipContent = `${item.title}\n\n${item.description.substring(0, 100)}${item.description.length > 100 ? '...' : ''}`;

  // Handle edit click
  function handleEdit() {
    if (!isEditable) return;
    dispatch('update', { item });
  }

  // Handle delete with confirmation
  function handleDelete(event: MouseEvent) {
    event.stopPropagation();
    if (!isEditable) return;
    
    if (confirm(`Êtes-vous sûr de vouloir supprimer "${item.title}" ?`)) {
      dispatch('delete', { itemId: item.id });
    }
  }
</script>

<div
  class="post-it relative group cursor-pointer transition-all duration-200 hover:scale-105 shadow-md hover:shadow-lg odd:rotate-[-1deg] even:rotate-[1deg] hover:rotate-0 {style.bg} {style.border} border-2 rounded-lg p-3 min-h-[120px] max-w-[180px] min-w-[160px] {isEditable ? style.hover : ''}"
  title={tooltipContent}
  on:click={handleEdit}
  role="button"
  tabindex="0"
  on:keydown={(e) => e.key === 'Enter' && handleEdit()}
>
  <!-- Action Plan Indicator -->
  {#if item.actionPlan && item.actionPlan.trim()}
    <div class="absolute -top-2 -right-2 bg-purple-500 text-white text-xs rounded-full w-6 h-6 flex items-center justify-center font-bold shadow-md">
      <Icon name="cog-6-tooth" size="sm" />
    </div>
  {/if}

  <!-- Content -->
  <div class="flex flex-col h-full {style.text}">
    <!-- Title -->
    <div class="font-semibold text-sm leading-tight mb-2 line-clamp-2">
      {item.title}
    </div>

    <!-- Description Preview -->
    <div class="flex-1 text-xs leading-relaxed opacity-80 line-clamp-3">
      {item.description}
    </div>

    <!-- Actions (visible on hover) -->
    {#if isEditable}
      <div class="flex justify-end items-center mt-2 opacity-0 group-hover:opacity-100 transition-opacity duration-200">
        <div class="flex items-center gap-1">
          <button
            class="btn btn-xs btn-ghost {style.text} hover:bg-white/50"
            on:click|stopPropagation={handleEdit}
            title="Modifier"
          >
            <Icon name="pencil" size="sm" />
          </button>
          <button
            class="btn btn-xs btn-ghost text-red-600 hover:bg-red-100"
            on:click={handleDelete}
            title="Supprimer"
          >
            <Icon name="trash" size="sm" />
          </button>
        </div>
      </div>
    {/if}
  </div>
</div>

<style>
  .line-clamp-2 {
    display: -webkit-box;
    -webkit-line-clamp: 2;
    line-clamp: 2;
    -webkit-box-orient: vertical;
    overflow: hidden;
  }
  
  .line-clamp-3 {
    display: -webkit-box;
    -webkit-line-clamp: 3;
    line-clamp: 3;
    -webkit-box-orient: vertical;
    overflow: hidden;
  }
  
  .post-it {
    transform-origin: center;
  }
</style>