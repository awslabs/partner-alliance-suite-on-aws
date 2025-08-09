<script lang="ts">
  import { createEventDispatcher } from 'svelte';

  export let content: string = '';
  export let position: 'top' | 'bottom' | 'left' | 'right' = 'top';
  export let disabled: boolean = false;
  export let delay: number = 500; // Délai avant affichage en ms
  export let maxWidth: string = '300px';

  let showTooltip = false;
  let tooltipElement: HTMLDivElement;
  let timeoutId: number;

  const dispatch = createEventDispatcher<{
    show: void;
    hide: void;
  }>();

  function handleMouseEnter() {
    if (disabled || !content.trim()) return;
    
    timeoutId = window.setTimeout(() => {
      showTooltip = true;
      dispatch('show');
    }, delay);
  }

  function handleMouseLeave() {
    if (timeoutId) {
      clearTimeout(timeoutId);
    }
    showTooltip = false;
    dispatch('hide');
  }

  function handleFocus() {
    if (disabled || !content.trim()) return;
    showTooltip = true;
    dispatch('show');
  }

  function handleBlur() {
    showTooltip = false;
    dispatch('hide');
  }

  // Classes CSS pour les positions
  const positionClasses = {
    top: 'bottom-full left-1/2 transform -translate-x-1/2 mb-2',
    bottom: 'top-full left-1/2 transform -translate-x-1/2 mt-2',
    left: 'right-full top-1/2 transform -translate-y-1/2 mr-2',
    right: 'left-full top-1/2 transform -translate-y-1/2 ml-2'
  };

  // Classes CSS pour les flèches
  const arrowClasses = {
    top: 'top-full left-1/2 transform -translate-x-1/2 border-l-transparent border-r-transparent border-b-transparent border-t-gray-800',
    bottom: 'bottom-full left-1/2 transform -translate-x-1/2 border-l-transparent border-r-transparent border-t-transparent border-b-gray-800',
    left: 'left-full top-1/2 transform -translate-y-1/2 border-t-transparent border-b-transparent border-r-transparent border-l-gray-800',
    right: 'right-full top-1/2 transform -translate-y-1/2 border-t-transparent border-b-transparent border-l-transparent border-r-gray-800'
  };
</script>

<div 
  class="tooltip-container relative inline-block"
  on:mouseenter={handleMouseEnter}
  on:mouseleave={handleMouseLeave}
  on:focus={handleFocus}
  on:blur={handleBlur}
  role="tooltip"
>
  <!-- Contenu du slot (élément qui déclenche le tooltip) -->
  <slot />

  <!-- Tooltip -->
  {#if showTooltip && content.trim()}
    <div
      bind:this={tooltipElement}
      class="tooltip absolute z-50 {positionClasses[position]} pointer-events-none"
      style="max-width: {maxWidth}"
    >
      <!-- Contenu du tooltip -->
      <div class="bg-gray-800 text-white text-sm rounded-lg px-3 py-2 shadow-lg">
        {@html content}
      </div>
      
      <!-- Flèche -->
      <div class="tooltip-arrow absolute w-0 h-0 border-4 {arrowClasses[position]}"></div>
    </div>
  {/if}
</div>

<style>
  .tooltip-container {
    display: inline-block;
  }

  .tooltip {
    animation: fadeIn 0.2s ease-in-out;
  }

  @keyframes fadeIn {
    from {
      opacity: 0;
      transform: translateY(-5px);
    }
    to {
      opacity: 1;
      transform: translateY(0);
    }
  }

  /* Styles pour le contenu HTML dans le tooltip */
  :global(.tooltip .font-semibold) {
    font-weight: 600;
  }

  :global(.tooltip .text-xs) {
    font-size: 0.75rem;
  }

  :global(.tooltip .text-sm) {
    font-size: 0.875rem;
  }

  :global(.tooltip .mb-2) {
    margin-bottom: 0.5rem;
  }

  :global(.tooltip .mt-2) {
    margin-top: 0.5rem;
  }

  :global(.tooltip .pt-2) {
    padding-top: 0.5rem;
  }

  :global(.tooltip .ml-4) {
    margin-left: 1rem;
  }

  :global(.tooltip .space-y-1 > *) {
    margin-bottom: 0.25rem;
  }

  :global(.tooltip .border-t) {
    border-top: 1px solid rgba(255, 255, 255, 0.2);
  }

  :global(.tooltip .text-gray-500) {
    color: rgba(255, 255, 255, 0.7);
  }

  :global(.tooltip .text-gray-600) {
    color: rgba(255, 255, 255, 0.8);
  }
</style>