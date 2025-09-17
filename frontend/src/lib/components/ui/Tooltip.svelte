<script lang="ts">
  import { createEventDispatcher } from 'svelte';
  import { t } from '$lib/utils/temp-i18n';

  export let content: string = '';
  export let position: 'top' | 'bottom' | 'left' | 'right' = 'top';
  export let disabled: boolean = false;
  export let delay: number = 500; // Délai avant affichage en ms
  export let maxWidth: string = '300px';

  let showTooltip: boolean = false;
  let tooltipElement: HTMLDivElement;
  let timeoutId: number;

  const dispatch = createEventDispatcher<{
    show: void;
    hide: void;
  }>();

  function handleMouseEnter(...args: any[]): any {
    if (disabled || !content.trim()) return;
    
    timeoutId = window.setTimeout(() => {
      showTooltip = true;
      dispatch('show');
    }, delay);
  }

  function handleMouseLeave(...args: any[]): any {
    if (timeoutId) {
      clearTimeout(timeoutId);
    }
    showTooltip = false;
    dispatch('hide');
  }

  function handleFocus(...args: any[]): any {
    if (disabled || !content.trim()) return;
    showTooltip = true;
    dispatch('show');
  }

  function handleBlur(...args: any[]): any {
    showTooltip = false;
    dispatch('hide');
  }

  // Classes Tailwind pour les positions
  const positionClasses = {
    top: 'bottom-full left-1/2 -translate-x-1/2 mb-2',
    bottom: 'top-full left-1/2 -translate-x-1/2 mt-2',
    left: 'right-full top-1/2 -translate-y-1/2 mr-2',
    right: 'left-full top-1/2 -translate-y-1/2 ml-2'
  };

  // Classes Tailwind pour les flèches
  const arrowClasses = {
    top: 'top-full left-1/2 -translate-x-1/2 border-l-transparent border-r-transparent border-b-transparent border-t-gray-800',
    bottom: 'bottom-full left-1/2 -translate-x-1/2 border-l-transparent border-r-transparent border-t-transparent border-b-gray-800',
    left: 'left-full top-1/2 -translate-y-1/2 border-t-transparent border-b-transparent border-r-transparent border-l-gray-800',
    right: 'right-full top-1/2 -translate-y-1/2 border-t-transparent border-b-transparent border-l-transparent border-r-gray-800'
  };


</script>

<div 
  class="relative inline-block"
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
      class="absolute z-50 {positionClasses[position]} pointer-events-none animate-in fade-in-0 zoom-in-95 duration-200"
      style="max-width: {maxWidth}"
    >
      <!-- Contenu du tooltip -->
      <div class="bg-gray-800 text-white text-sm rounded-lg px-3 py-2 shadow-lg">
        <div class="[&_.font-semibold]:font-semibold [&_.text-xs]:text-xs [&_.text-sm]:text-sm [&_.mb-2]:mb-2 [&_.mt-2]:mt-2 [&_.pt-2]:pt-2 [&_.ml-4]:ml-4 [&_.space-y-1>*]:mb-1 [&_.border-t]:border-t [&_.border-t]:border-white/20 [&_.text-gray-500]:text-white/70 [&_.text-gray-600]:text-white/80">
          {@html content}
        </div>
      </div>
      
      <!-- Flèche -->
      <div class="absolute w-0 h-0 border-4 {arrowClasses[position]}"></div>
    </div>
  {/if}
</div>