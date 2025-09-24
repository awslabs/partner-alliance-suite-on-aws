<script lang="ts">
  import { onMount } from 'svelte';
  import { page } from '$app/stores';
  import { goto } from '$app/navigation';
  import { SolutionMatrixService } from '$lib/services';
  import { logger } from '$lib/utils/logger';
  import type { SolutionMatrix } from '$lib/types/solution-matrix';
  import LoadingSpinner from '$lib/components/ui/LoadingSpinner.svelte';
  import ErrorMessage from '$lib/components/ui/ErrorMessage.svelte';
  import Icon from '$lib/components/ui/Icon.svelte';
  import PageHeader from '$lib/components/ui/PageHeader.svelte';
  import { createMatrixActions } from '$lib/components/ui/ActionBar/contexts.js';
  import MatrixExportButton from '$lib/components/matrix/MatrixExportButton.svelte';
  import { _, translate } from '$lib/i18n';


  // Paramètres
  $: matrixId = $page.params.id;

  // État
  let matrix: SolutionMatrix | null = null;
  let isLoading: boolean = false;
  let error: string | null = null;

  // Charger la matrice
  const loadMatrix = async () => {
    if (!matrixId) return;

    isLoading = true;
    error = null;

    try {
      matrix = await SolutionMatrixService.getById(matrixId);
      logger.info(translate('domains.matriceChargee'), { matrixId });
    } catch (err) {
      logger.error(translate('states.erreurLorsDuChargementDeLaMatrice'), err, { matrixId });
      error = $_('domains.solutionMatrix.messages.loadingError') || translate('domains.impossibleDeChargerLaMatrice');
    } finally {
      isLoading = false;
    }
  };

  // Navigation vers l'édition
  const handleEdit = () => {
    goto(`/dashboard/matrix/${matrixId}/edit`);
  };

  // Navigation vers la roadmap
  const handleRoadmap = () => {
    goto(`/dashboard/matrix/${matrixId}/roadmap`);
  };

  // Navigation de retour
  const handleBack = () => {
    goto('/dashboard/matrix');
  };

  // Suppression de la matrice
  let deleteLoading: boolean = false;
  const handleDelete = async () => {
    if (!matrix || !confirm($_('domains.solutionMatrix.messages.deleteConfirm'))) return;
    
    deleteLoading = true;
    try {
      await SolutionMatrixService.delete(matrix.id);
      logger.info(translate('domains.matriceSupprimee'), { matrixId: matrix.id });
      goto('/dashboard/matrix');
    } catch (err) {
      logger.error(translate('states.erreurLorsDeLaSuppressionDeLaMatrice'), err);
      alert($_('domains.solutionMatrix.messages.deleteError') || 'Erreur lors de la suppression de la matrice');
    } finally {
      deleteLoading = false;
    }
  };

  // Actions pour la barre d'actions
  $: actions = createMatrixActions('detail', {
    onBack: handleBack,
    onEdit: handleEdit,
    onDelete: handleDelete
  }, {
    deleteLoading
  });

  // Gestion des événements d'export
  const handleExportStart = () => {
    logger.info('Début export PPTX matrice', { matrixId });
  };

  const handleExportSuccess = (event: CustomEvent<{ fileName: string }>) => {
    logger.info(translate('domains.exportPptxMatriceReussi'), { matrixId, fileName: event.detail.fileName });
  };

  const handleExportError = (event: CustomEvent<{ error: string }>) => {
    logger.error('Erreur export PPTX matrice', new Error(event.detail.error), { matrixId });
  };

  onMount(() => {
    loadMatrix();
  });

</script>

<svelte:head>
  <title>{matrix?.name || $_('domains.solutionMatrix.title')} - Dashboard</title>
</svelte:head>

{#if isLoading}
  <div class="container mx-auto px-4 py-8">
    <LoadingSpinner size="lg" text={$_('domains.solutionMatrix.messages.loadingMatrix')} />
  </div>
{:else if error}
  <div class="container mx-auto px-4 py-8">
    <ErrorMessage message={error} />
    <div class="mt-4">
      <button class="btn btn-outline" on:click={loadMatrix} aria-label={$_('domains.solutionMatrix.messages.retry')}>
        <Icon name="arrow-clockwise" size="sm" />
        {$_('domains.solutionMatrix.messages.retry')}
      </button>
    </div>
  </div>
{:else if matrix}
  <PageHeader 
    title={matrix.name}
    subtitle={matrix.description}
    {actions}
    breadcrumbItems={[
      { label: $_('navigation.breadcrumbs.dashboard'), href: '/dashboard' },
      { label: $_('domains.solutionMatrix.title'), href: '/dashboard/matrix' },
      { label: matrix.name }
    ]}
  />

  <div class="container mx-auto px-4 py-8">
    <!-- Bouton d'export -->
    <div class="mb-6 flex justify-end">
      <MatrixExportButton 
        {matrix}
        on:exportStart={handleExportStart}
        on:exportSuccess={handleExportSuccess}
        on:exportError={handleExportError}
      />
    </div>

    <div class="grid gap-6">
      <!-- Informations générales -->
      <div class="card bg-base-100 shadow-xl">
        <div class="card-body">
          <h2 class="card-title">{$_('domains.solutionMatrix.detail.information')}</h2>
          <div class="grid grid-cols-2 gap-4">
            <div>
              <span class="font-medium">{$_('domains.solutionMatrix.detail.status')}:</span>
              <span class="badge badge-outline ml-2">{matrix.status}</span>
            </div>
            <div>
              <span class="font-medium">{$_('domains.solutionMatrix.detail.version')}:</span>
              <span class="ml-2">v{matrix.version}</span>
            </div>
          </div>
        </div>
      </div>

      <!-- Matrice -->
      <div class="card bg-base-100 shadow-xl">
        <div class="card-body">
          <h2 class="card-title">{$_('domains.solutionMatrix.detail.matrix')}</h2>
          <div class="overflow-x-auto">
            <table class="table table-bordered">
              <thead>
                <tr>
                  <th></th>
                  {#each matrix.verticals as vertical}
                    <th class="text-center">{vertical}</th>
                  {/each}
                </tr>
              </thead>
              <tbody>
                {#each matrix.horizontals as horizontal, rowIndex}
                  <tr>
                    <th>{horizontal}</th>
                    {#each matrix.verticals as _, colIndex}
                      {@const cell = matrix.cells[rowIndex]?.[colIndex]}
                      <td class="text-center">
                        {#if cell?.content?.customTexts && cell.content.customTexts.length > 0}
                          <div class="text-sm">{cell.content.customTexts[0].text}</div>
                        {/if}
                        {#if cell?.content?.linkedReferences.length > 0}
                          <div class="text-xs text-blue-600">
                            {cell.content.linkedReferences.length} {translate('domains.solutionMatrix.detail.references')}
                          </div>
                        {/if}
                        {#if cell?.content?.linkedOfferings?.length > 0}
                          <div class="text-xs text-green-600">
                            {cell.content.linkedOfferings.length} {translate('domains.solutionMatrix.detail.offerings')}
                          </div>
                        {/if}
                      </td>
                    {/each}
                  </tr>
                {/each}
              </tbody>
            </table>
          </div>
        </div>
      </div>

      <!-- Roadmap (si présente) -->
      {#if matrix.roadmap}
        <div class="card bg-base-100 shadow-xl">
          <div class="card-body">
            <h2 class="card-title">{$_('domains.solutionMatrix.detail.roadmap')}</h2>
            <p class="text-sm text-gray-600">
              {$_('domains.solutionMatrix.detail.period')}: {matrix.roadmap.startQuarter} - {matrix.roadmap.endQuarter}
            </p>
            <div class="mt-4">
              <p class="font-medium">{matrix.roadmap.workstreams.length} {$_('domains.solutionMatrix.detail.workstreams')}</p>
              <div class="mt-2">
                <button 
                  class="btn btn-sm btn-outline" 
                  on:click={handleRoadmap} 
                  aria-label={$_("domains.dashboard.general.voirLaRoadmapComplTe")}
                >
                  <Icon name="calendar" size="sm" />
                  {$_('domains.solutionMatrix.detail.viewFullRoadmap')}
                </button>
              </div>
            </div>
          </div>
        </div>
      {/if}
    </div>
  </div>
{:else}
  <div class="container mx-auto px-4 py-8">
    <div class="text-center py-12">
      <Icon name="grid" size="2xl" className="mx-auto text-gray-400 mb-4" />
      <h3 class="text-lg font-medium text-gray-900 mb-2">{$_('domains.solutionMatrix.messages.matrixNotFound')}</h3>
      <p class="text-gray-500 mb-4">{$_('domains.solutionMatrix.messages.matrixNotFoundDescription')}</p>
      <div class="mt-4">
        <button class="btn btn-outline" on:click={() => goto('/dashboard/matrix')} aria-label="Action">
          <Icon name="arrow-left" size="sm" />
          {$_('domains.solutionMatrix.messages.backToMatrices')}
        </button>
      </div>
    </div>
  </div>
{/if}