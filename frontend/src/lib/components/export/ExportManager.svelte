<script lang="ts">
  import { createEventDispatcher } from 'svelte';
  import { get } from 'svelte/store';
  import { currentMatrix } from '$lib/stores/solution-matrix';
  import { ExportService } from '$lib/services/export.service';
  import Icon from '$lib/components/ui/Icon.svelte';
  import type { 
    ExportType, 
    ExportOptions, 
    ExportState, 
    ExportManagerProps,
    ExportEvents 
  } from '$lib/types/export.types';

  // Props
  export let matrixId: string;
  export let availableExports: ExportType[] = [];
  export let className: string = '';

  // État local
  let exportState: ExportState = { status: 'idle' };
  let showDropdown = false;
  let selectedOptions: ExportOptions = {
    includeMatrix: true,
    includeRoadmap: false,
    customTitle: undefined
  };
  let progressInterval: ReturnType<typeof setInterval> | null = null;

  // Dispatcher pour les événements
  const dispatch = createEventDispatcher<ExportEvents>();

  // Exports disponibles par défaut
  const defaultExports: ExportType[] = [
    {
      id: 'pptx-matrix',
      label: 'Matrice seule (PPTX)',
      icon: 'file-powerpoint',
      format: 'pptx',
      enabled: true,
      includeMatrix: true,
      includeRoadmap: false,
      description: 'Exporte uniquement la matrice de solutions'
    },
    {
      id: 'pptx-roadmap',
      label: 'Roadmap seule (PPTX)',
      icon: 'file-powerpoint',
      format: 'pptx',
      enabled: true,
      includeMatrix: false,
      includeRoadmap: true,
      description: 'Exporte uniquement la roadmap'
    },
    {
      id: 'pptx-complete',
      label: 'Matrice + Roadmap (PPTX)',
      icon: 'file-powerpoint',
      format: 'pptx',
      enabled: true,
      includeMatrix: true,
      includeRoadmap: true,
      description: 'Exporte la matrice et la roadmap'
    },
    {
      id: 'pdf-complete',
      label: 'Matrice + Roadmap (PDF)',
      icon: 'file-pdf',
      format: 'pdf',
      enabled: false,
      includeMatrix: true,
      includeRoadmap: true,
      description: 'Disponible prochainement'
    }
  ];

  // Utiliser les exports fournis ou les exports par défaut
  $: exports = availableExports.length > 0 ? availableExports : defaultExports;

  // Vérifier si la roadmap est disponible
  $: hasRoadmap = $currentMatrix?.roadmap != null;

  // Filtrer les exports selon la disponibilité de la roadmap
  $: enabledExports = exports.map(exp => ({
    ...exp,
    enabled: exp.enabled && (!exp.includeRoadmap || hasRoadmap)
  }));

  // Estimation de la taille du fichier
  $: estimatedSize = ExportService.estimateFileSize($currentMatrix || undefined, selectedOptions.includeRoadmap);

  /**
   * Gère le clic sur un type d'export
   */
  async function handleExport(exportType: ExportType) {
    if (!exportType.enabled || exportState.status === 'generating') {
      return;
    }

    // Configurer les options selon le type d'export
    const options: ExportOptions = {
      includeMatrix: exportType.includeMatrix,
      includeRoadmap: exportType.includeRoadmap,
      customTitle: selectedOptions.customTitle
    };

    // Valider les options
    const validationErrors = ExportService.validateExportOptions(options);
    if (validationErrors.length > 0) {
      exportState = {
        status: 'error',
        error: validationErrors.join(', ')
      };
      dispatch('export-error', { 
        error: exportState.error!, 
        format: exportType.format 
      });
      return;
    }

    try {
      // Démarrer l'export
      exportState = { status: 'preparing' };
      dispatch('export-start', { format: exportType.format, options });

      showDropdown = false;

      // Simuler la progression
      exportState = { status: 'generating', progress: 0 };
      
      progressInterval = setInterval(() => {
        if (exportState.progress !== undefined && exportState.progress < 90) {
          exportState.progress += 10;
          dispatch('export-progress', { progress: exportState.progress });
        }
      }, 500);

      // Exporter selon le format
      if (exportType.format === 'pptx') {
        await ExportService.exportToPptx(matrixId, options);
      } else {
        throw new Error(`Format ${exportType.format} non supporté pour le moment`);
      }

      if (progressInterval) {
        clearInterval(progressInterval);
        progressInterval = null;
      }

      // Succès
      const fileName = `${$currentMatrix?.name || 'export'}.${exportType.format}`;
      exportState = { 
        status: 'success', 
        fileName,
        progress: 100 
      };
      
      dispatch('export-success', { 
        fileName, 
        format: exportType.format 
      });

      // Réinitialiser après 3 secondes
      setTimeout(() => {
        exportState = { status: 'idle' };
      }, 3000);

    } catch (error: any) {
      if (progressInterval) {
        clearInterval(progressInterval);
        progressInterval = null;
      }
      
      exportState = {
        status: 'error',
        error: error.message || 'Erreur lors de l\'export'
      };
      
      dispatch('export-error', { 
        error: exportState.error!, 
        format: exportType.format 
      });

      // Réinitialiser après 5 secondes
      setTimeout(() => {
        exportState = { status: 'idle' };
      }, 5000);
    }
  }

  /**
   * Ferme le dropdown quand on clique ailleurs
   */
  function handleClickOutside(event: MouseEvent) {
    const target = event.target as Element;
    if (!target.closest('.export-dropdown')) {
      showDropdown = false;
    }
  }

  /**
   * Obtient l'icône selon le statut
   */
  function getStatusIcon(status: string): string {
    switch (status) {
      case 'preparing':
      case 'generating':
        return 'arrow-path';
      case 'success':
        return 'check-circle';
      case 'error':
        return 'exclamation-triangle';
      default:
        return 'arrow-down-tray';
    }
  }

  /**
   * Obtient la classe CSS selon le statut
   */
  function getStatusClass(status: string): string {
    switch (status) {
      case 'success':
        return 'btn-success';
      case 'error':
        return 'btn-error';
      case 'preparing':
      case 'generating':
        return 'btn-warning';
      default:
        return 'btn-primary';
    }
  }

  /**
   * Obtient le texte du bouton selon le statut
   */
  function getButtonText(status: string): string {
    switch (status) {
      case 'preparing':
        return 'Préparation...';
      case 'generating':
        return 'Génération...';
      case 'success':
        return 'Téléchargé !';
      case 'error':
        return 'Erreur';
      default:
        return 'Exporter';
    }
  }
</script>

<svelte:window on:click={handleClickOutside} />

<div class="relative {className}">
  <div class="dropdown dropdown-end export-dropdown">
    <button class="btn {getStatusClass(exportState.status)} gap-2 {exportState.status === 'generating' ? 'pointer-events-none' : ''}"
            class:loading={exportState.status === 'preparing' || exportState.status === 'generating'}
            on:click={() => showDropdown = !showDropdown}
            disabled={exportState.status === 'generating'}>
      
      {#if exportState.status === 'preparing' || exportState.status === 'generating'}
        <span class="loading loading-spinner loading-sm"></span>
      {:else}
        <Icon name={getStatusIcon(exportState.status)} size="sm" />
      {/if}
      
      <span>{getButtonText(exportState.status)}</span>
      
      {#if exportState.status === 'idle'}
        <Icon name="chevron-down" size="sm" />
      {/if}
    </button>

    {#if showDropdown && exportState.status === 'idle'}
      <ul class="dropdown-content z-[1] menu p-2 shadow bg-base-100 rounded-box w-80">
        <li class="menu-title">
          <span>Options d'export</span>
        </li>
        
        {#each enabledExports as exportType}
          <li>
            <button
              class="flex items-start gap-3 p-3 hover:bg-base-200 disabled:opacity-50 disabled:cursor-not-allowed disabled:hover:bg-transparent"
              on:click={() => handleExport(exportType)}
              disabled={!exportType.enabled}
            >
              <div class="flex-shrink-0 mt-1">
                <Icon name={exportType.icon} size="sm" />
              </div>
              <div class="flex-1 text-left">
                <div class="font-medium">{exportType.label}</div>
                {#if exportType.description}
                  <div class="text-xs opacity-70 mt-1">{exportType.description}</div>
                {/if}
              </div>
              {#if !exportType.enabled}
                <div class="badge badge-ghost badge-sm">Bientôt</div>
              {/if}
            </button>
          </li>
        {/each}

        <div class="divider my-2"></div>
        
        <li class="menu-title">
          <span>Informations</span>
        </li>
        <li>
          <div class="flex justify-between items-center p-2 text-sm">
            <span>Taille estimée :</span>
            <span class="font-mono">{estimatedSize} MB</span>
          </div>
        </li>
      </ul>
    {/if}
  </div>

  <!-- Barre de progression -->
  {#if exportState.status === 'generating' && exportState.progress !== undefined}
    <div class="mt-2">
      <div class="flex justify-between text-sm mb-1">
        <span>Génération en cours...</span>
        <span>{exportState.progress}%</span>
      </div>
      <progress class="progress progress-primary w-full" value={exportState.progress} max="100"></progress>
    </div>
  {/if}

  <!-- Message d'erreur -->
  {#if exportState.status === 'error' && exportState.error}
    <div class="alert alert-error mt-2">
      <Icon name="exclamation-triangle" size="sm" />
      <span class="text-sm">{exportState.error}</span>
    </div>
  {/if}
</div>

<style>
  /* Styles minimaux - utilisation maximale de Tailwind et DaisyUI */
  .dropdown-content {
    max-height: 400px;
    overflow-y: auto;
  }
</style>