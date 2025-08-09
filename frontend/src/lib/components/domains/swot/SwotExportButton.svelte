<script lang="ts">
  import { createEventDispatcher } from 'svelte';
  import Icon from '$lib/components/ui/Icon.svelte';
  import { SwotService } from '$lib/services/swot.service';
  import { downloadFile } from '$lib/utils/download.utils';

  // Props
  export let businessPlanId: string;
  export let businessPlanTitle: string = '';
  export let disabled = false;
  export let size: 'sm' | 'md' | 'lg' = 'sm';

  // State
  let isExporting = false;
  let exportError: string | null = null;

  // Events
  const dispatch = createEventDispatcher<{
    exportStart: void;
    exportSuccess: void;
    exportError: { error: string };
  }>();

  // Handle export
  async function handleExport() {
    if (!businessPlanId || isExporting) return;

    isExporting = true;
    exportError = null;
    dispatch('exportStart');

    try {
      // Call the export service
      const blob = await SwotService.exportToPowerPoint(businessPlanId);
      
      // Generate filename
      const filename = generateFileName(businessPlanTitle);
      
      // Download the file
      downloadFile(blob, filename);
      
      dispatch('exportSuccess');
    } catch (error) {
      console.error('Erreur lors de l\'export PowerPoint:', error);
      exportError = 'Impossible d\'exporter la présentation PowerPoint';
      dispatch('exportError', { error: exportError });
    } finally {
      isExporting = false;
    }
  }

  // Generate filename for the PowerPoint export
  function generateFileName(title: string): string {
    const cleanTitle = title
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .replace(/[^a-zA-Z0-9\s]/g, '')
      .replace(/\s+/g, '_')
      .toLowerCase();
    
    const date = new Date().toISOString().split('T')[0];
    return `swot_${cleanTitle}_${date}.pptx`;
  }

  // Button classes based on size
  $: buttonClasses = `btn btn-outline ${size === 'sm' ? 'btn-sm' : size === 'lg' ? 'btn-lg' : ''}`;
</script>

<div class="swot-export-button">
  <button
    class={buttonClasses}
    on:click={handleExport}
    disabled={disabled || isExporting || !businessPlanId}
    title="Exporter l'analyse SWOT en PowerPoint"
  >
    {#if isExporting}
      <span class="loading loading-spinner loading-sm"></span>
      Export en cours...
    {:else}
      <Icon name="arrow-down-tray" size="sm" />
      Exporter PowerPoint
    {/if}
  </button>

  {#if exportError}
    <div class="alert alert-error mt-2 text-sm">
      <Icon name="exclamation-triangle" size="sm" />
      <span>{exportError}</span>
      <button
        class="btn btn-ghost btn-xs"
        on:click={() => exportError = null}
        title="Fermer"
      >
        <Icon name="x-mark" size="sm" />
      </button>
    </div>
  {/if}
</div>

<style>
  .swot-export-button {
    position: relative;
  }
</style>