<script lang="ts">
  import { createEventDispatcher } from 'svelte';
  import type { SolutionMatrix } from '$lib/types/solution-matrix';
  import type { EnrichedError } from '$lib/services/error-handler.service';
  import MatrixGrid from '$lib/components/solution-matrix/MatrixGrid.svelte';
  import LoadingSpinner from '$lib/components/ui/LoadingSpinner.svelte';
  import EnhancedErrorAlert from '$lib/components/common/EnhancedErrorAlert.svelte';
  import Icon from '$lib/components/ui/Icon.svelte';
  import ActionBar from '$lib/components/ui/ActionBar/ActionBar.svelte';
  import type { ActionConfig, ExtraActionConfig } from '$lib/components/ui/ActionBar/types';
  import { SolutionMatrixService } from '$lib/services/solution-matrix.service';
  import type { ExportOptions } from '$lib/types/export.types';
  import { logger } from '$lib/utils/logger';
  import { _ } from '$lib/i18n';

  // Props
  export let businessPlanId: string;
  export let matrix: SolutionMatrix | null = null;
  export let loading: boolean = false;
  export let error: EnrichedError | string | undefined = undefined;

  // Events
  const dispatch = createEventDispatcher<{
    edit: { matrixId: string };
    create: void;
    refresh: void;
    retry: void;
    delete: { matrixId: string };
  }>();

  // État pour l'export PPTX
  let exportLoading: boolean = false;

  const handleEdit = () => {
    if (matrix) {
      dispatch('edit', { matrixId: matrix.id });
    }
  };

  const handleCreate = () => {
    dispatch('create');
  };

  const handleRefresh = () => {
    dispatch('refresh');
  };

  const handleDelete = () => {
    if (matrix && confirm(`Êtes-vous sûr de vouloir supprimer la matrice "${matrix.name}" ?`)) {
      dispatch('delete', { matrixId: matrix.id });
    }
  };

  const handleRetry = () => {
    dispatch('retry');
  };

  const handleErrorAction = (event: CustomEvent<{ actionType: string }>) => {
    const { actionType } = event.detail;
    if (actionType === 'créer') {
      handleCreate();
    }
  };

  // Fonction d'export PPTX Matrix
  const handleMatrixExport = async () => {
    if (!matrix || exportLoading) return;

    try {
      exportLoading = true;
      logger.info('Début export PPTX matrice', { matrixId: matrix.id });

      // Options d'export par défaut
      const exportOptions: ExportOptions = {
        includeMatrix: true,
        includeRoadmap: !!matrix.roadmap,
        customTitle: `Matrice de Solutions - ${matrix.name}`
      };

      const blob = await SolutionMatrixService.exportToPptx(matrix.id, exportOptions);
      
      // Générer le nom du fichier
      const timestamp = new Date().toISOString().split('T')[0];
      const sanitizedName = matrix.name.replace(/[^a-zA-Z0-9\-_]/g, '_');
      
      let suffix: string = '';
      if (exportOptions.includeMatrix && exportOptions.includeRoadmap) {
        suffix = '_complet';
      } else if (exportOptions.includeMatrix) {
        suffix = '_matrice';
      } else if (exportOptions.includeRoadmap) {
        suffix = '_roadmap';
      }
      
      const fileName = `${sanitizedName}${suffix}_${timestamp}.pptx`;

      // Télécharger le fichier
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = fileName;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);

      logger.info($_('domains.solutionMatrix.messages.exportSuccess'), { 
        matrixId: matrix.id, 
        fileName,
        fileSize: blob.size 
      });

    } catch (error: any) {
      logger.error('Erreur export PPTX matrice', error, { matrixId: matrix?.id });
      alert(`Erreur lors de l'export PPTX : ${error.message || 'Erreur inconnue'}`);
    } finally {
      exportLoading = false;
    }
  };

  // Actions pour la barre d'actions standardisée
  $: actions = matrix ? [
    {
      type: 'delete',
      tooltip: $_('domains.solutionMatrix.actions.deleteMatrix'),
      onClick: handleDelete,
      ariaLabel: $_('domains.solutionMatrix.actions.deleteMatrix'),
      testId: 'matrix-delete-action'
    },
    {
      type: 'edit',
      tooltip: $_('domains.solutionMatrix.actions.editMatrix'),
      onClick: handleEdit,
      ariaLabel: $_('domains.solutionMatrix.actions.editMatrix'),
      testId: 'matrix-edit-action'
    }
  ] as ActionConfig[] : [];

  // Actions supplémentaires pour l'export Matrix
  $: extraActions = matrix ? [
    {
      icon: 'download',
      tooltip: $_("domains.businessPlans.general.exporterLaMatriceEnPptx"),
      onClick: handleMatrixExport,
      loading: exportLoading,
      colorClass: 'text-blue-500',
      hoverClass: 'hover:bg-blue-50 hover:text-blue-600',
      ariaLabel: $_("domains.businessPlans.general.exporterLaMatriceEnPptx"),
      testId: 'matrix-export-action'
    }
  ] as ExtraActionConfig[] : [];

  // Convertir l'erreur string en EnrichedError si nécessaire
  $: enrichedError = typeof error === 'string' 
    ? {
        type: 'UNKNOWN_ERROR' as const,
        message: error,
        originalError: new Error(error),
        context: { businessPlanId, tabType: 'matrix' as const },
        timestamp: new Date(),
        canRetry: true,
        userMessage: error,
        actionLabel: $_('domains.solutionMatrix.actions.retry')
      }
    : error;

  // Debug logs (commented out for production)




</script>

{#if loading}
  <div class="flex justify-center items-center min-h-64">
    <div class="text-center py-8 text-base-content/70">
      <div class="loading loading-spinner loading-lg mb-4"></div>
      <p></p>
    </div>
  </div>
{:else if enrichedError}
  <EnhancedErrorAlert 
    error={enrichedError}
    title="{$_('domains.solutionMatrix.messages.loadingMatrixError')}"
    showDetails={true}
    on:retry={handleRetry}
    on:action={handleErrorAction}
    on:dismiss={() => error = undefined}
  />
{:else if matrix}
  <div class="w-full">
    <div class="flex justify-between items-center mb-4">
      <div>
        <h4 class="text-lg font-semibold">{matrix.name}</h4>
        {#if matrix.description}
          <p class="text-sm text-base-content/70">{matrix.description}</p>
        {/if}
      </div>
      {#if actions.length > 0 || extraActions.length > 0}
        <ActionBar {actions} {extraActions} />
      {/if}
    </div>
    
    <!-- MatrixGrid component -->
    <MatrixGrid {matrix} readonly={true} />
  </div>
{:else}
  <div class="hero min-h-64">
    <div class="hero-content text-center">
      <div class="max-w-md">
        <Icon name="grid" size="xl" className="mx-auto text-base-content/30 mb-4" />
        <h4 class="text-lg font-bold">Aucune matrice</h4>
        <p class="py-4 text-base-content/70 text-sm">
          Créez votre matrice des solutions pour croiser vos gammes de services avec vos groupes de clients.
        </p>
        <div class="text-xs text-base-content/50 mt-2">
          <p>💡 Si vous avez des problèmes de chargement, vérifiez que l'API backend est accessible.</p>
        </div>
        <button class="btn btn-primary" on:click={handleCreate} aria-label="Créer une matrice">
          <Icon name="plus" size="sm" />
          Créer une matrice
        </button>
      </div>
    </div>
  </div>
{/if}

