<script lang="ts">
  import Icon from './Icon.svelte';
  
  export let show: boolean = false;
  export let message: string = "";
  export let onOptimize: (() => void) | null = null;
  export let onDismiss: (() => void) | null = null;
</script>

{#if show}
  <div class="alert alert-warning mb-4" role="alert">
    <Icon name="clock" size="lg" className="shrink-0" />
    <div class="flex-1">
      <h4 class="font-semibold">Performance dégradée détectée</h4>
      <p class="text-sm mt-1">{message}</p>
    </div>
    <div class="flex gap-2">
      {#if onOptimize}
        <button 
          class="btn btn-sm btn-warning"
          on:click={onOptimize}
        >
          <Icon name="zap" size="sm" />
          Optimiser
        </button>
      {/if}
      {#if onDismiss}
        <button 
          class="btn btn-sm btn-ghost"
          on:click={onDismiss}
          aria-label="Fermer"
        >
          <Icon name="x" size="sm" />
        </button>
      {/if}
    </div>
  </div>
{/if}