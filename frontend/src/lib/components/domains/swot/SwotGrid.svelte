<script lang="ts">
  import { createEventDispatcher } from 'svelte';
  import type { SwotItem, SwotCategory } from '$lib/types/domains.types';
  import SwotPostIt from './SwotPostIt.svelte';
  import SwotExportButton from './SwotExportButton.svelte';
  import Icon from '$lib/components/ui/Icon.svelte';

  // Props
  export const businessPlanId: string = '';
  export let businessPlanTitle: string = '';
  export let swotItems: SwotItem[] = [];
  export let isEditable = true;

  // Events
  const dispatch = createEventDispatcher<{
    itemCreate: { category: SwotCategory; position: { x: number; y: number } };
    itemUpdate: { item: SwotItem };
    itemDelete: { itemId: string };
    exportStart: void;
    exportSuccess: void;
    exportError: { error: string };
  }>();

  // SWOT categories configuration
  const categories = [
    {
      id: 'strengths' as SwotCategory,
      label: 'Forces',
      color: 'bg-green-100 border-green-300',
      hoverColor: 'hover:bg-green-50',
      icon: 'arrow-trending-up',
      description: 'Facteurs internes positifs'
    },
    {
      id: 'weaknesses' as SwotCategory,
      label: 'Faiblesses', 
      color: 'bg-red-100 border-red-300',
      hoverColor: 'hover:bg-red-50',
      icon: 'arrow-trending-down',
      description: 'Facteurs internes négatifs'
    },
    {
      id: 'opportunities' as SwotCategory,
      label: 'Opportunités',
      color: 'bg-blue-100 border-blue-300', 
      hoverColor: 'hover:bg-blue-50',
      icon: 'light-bulb',
      description: 'Facteurs externes positifs'
    },
    {
      id: 'threats' as SwotCategory,
      label: 'Risques',
      color: 'bg-orange-100 border-orange-300',
      hoverColor: 'hover:bg-orange-50', 
      icon: 'exclamation-triangle',
      description: 'Facteurs externes négatifs'
    }
  ];

  // Get items for a specific category
  function getItemsForCategory(category: SwotCategory): SwotItem[] {
    return swotItems.filter(item => item.category === category);
  }

  // Handle click in quadrant to add new item
  function handleQuadrantClick(category: SwotCategory, event: MouseEvent) {
    if (!isEditable) return;
    
    const target = event.currentTarget as HTMLElement;
    const rect = target.getBoundingClientRect();
    const position = {
      x: event.clientX - rect.left,
      y: event.clientY - rect.top
    };
    
    dispatch('itemCreate', { category, position });
  }

  // Handle post-it events
  function handleItemUpdate(event: CustomEvent<{ item: SwotItem }>) {
    dispatch('itemUpdate', event.detail);
  }

  function handleItemDelete(event: CustomEvent<{ itemId: string }>) {
    dispatch('itemDelete', event.detail);
  }
</script>

<div class="swot-grid w-full max-w-6xl mx-auto">
  <!-- Grid Header -->
  <div class="mb-6">
    <div class="flex items-center justify-between mb-2">
      <div class="text-center flex-1">
        <h2 class="text-2xl font-bold text-base-content">Analyse SWOT</h2>
      </div>
      {#if swotItems.length > 0}
        <div class="flex gap-2">
          <SwotExportButton
            {businessPlanId}
            {businessPlanTitle}
            on:exportStart={() => dispatch('exportStart')}
            on:exportSuccess={() => dispatch('exportSuccess')}
            on:exportError={(e) => dispatch('exportError', e.detail)}
          />
        </div>
      {/if}
    </div>
    <div class="text-center">
      <p class="text-base-content/70">Cliquez dans un quadrant pour ajouter un élément</p>
    </div>
  </div>

  <!-- 2x2 Grid -->
  <div class="grid grid-cols-2 gap-4 min-h-[600px]">
    {#each categories as category}
      <div
        class="quadrant relative border-2 rounded-lg p-4 transition-colors duration-200 {category.color} {isEditable ? category.hoverColor + ' cursor-pointer' : ''}"
        on:click={(e) => handleQuadrantClick(category.id, e)}
        role="button"
        tabindex="0"
        on:keydown={(e) => {
          if (e.key === 'Enter' && isEditable) {
            const mouseEvent = new MouseEvent('click', {
              clientX: e.currentTarget.getBoundingClientRect().left + 50,
              clientY: e.currentTarget.getBoundingClientRect().top + 50
            });
            handleQuadrantClick(category.id, mouseEvent);
          }
        }}
      >
        <!-- Quadrant Header -->
        <div class="quadrant-header mb-4 pointer-events-none">
          <div class="flex items-center justify-between">
            <div class="flex items-center gap-2">
              <Icon name={category.icon} size="md" className="text-base-content/80" />
              <h3 class="text-lg font-semibold text-base-content">{category.label}</h3>
            </div>
            <div class="badge badge-ghost badge-sm">
              {getItemsForCategory(category.id).length}
            </div>
          </div>
          <p class="text-sm text-base-content/60 mt-1">{category.description}</p>
        </div>

        <!-- Post-its Container -->
        <div class="post-its-container relative min-h-[400px] pointer-events-none">
          {#each getItemsForCategory(category.id) as item (item.id)}
            <div 
              class="absolute pointer-events-auto"
              style="left: {item.position.x}px; top: {item.position.y}px;"
            >
              <SwotPostIt
                {item}
                category={category.id}
                {isEditable}
                on:update={handleItemUpdate}
                on:delete={handleItemDelete}
              />
            </div>
          {/each}
        </div>

        <!-- Add Item Hint (shown when empty and editable) -->
        {#if isEditable && getItemsForCategory(category.id).length === 0}
          <div class="absolute inset-0 flex items-center justify-center pointer-events-none">
            <div class="text-center text-base-content/40">
              <Icon name="plus" size="xl" className="mx-auto mb-2" />
              <p class="text-sm">Cliquez pour ajouter</p>
            </div>
          </div>
        {/if}
      </div>
    {/each}
  </div>

  <!-- Legend -->
  <div class="mt-6 p-4 bg-base-200 rounded-lg">
    <h4 class="font-semibold mb-2">Légende</h4>
    <div class="grid grid-cols-2 gap-4 text-sm">
      <div>
        <strong>Facteurs internes :</strong> Éléments que vous contrôlez
        <ul class="ml-4 mt-1 space-y-1">
          <li>• <span class="text-green-600">Forces</span> : À amplifier</li>
          <li>• <span class="text-red-600">Faiblesses</span> : À corriger</li>
        </ul>
      </div>
      <div>
        <strong>Facteurs externes :</strong> Éléments de l'environnement
        <ul class="ml-4 mt-1 space-y-1">
          <li>• <span class="text-blue-600">Opportunités</span> : À saisir</li>
          <li>• <span class="text-orange-600">Risques</span> : À mitiger</li>
        </ul>
      </div>
    </div>
  </div>
</div>

<style>
  .quadrant {
    min-height: 300px;
  }
  
  .post-its-container {
    overflow: visible;
  }
</style>