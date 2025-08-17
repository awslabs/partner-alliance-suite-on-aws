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

  // Paramètres
  $: matrixId = $page.params.id;

  // État
  let matrix: SolutionMatrix | null = null;
  let isLoading = false;
  let error: string | null = null;

  // Charger la matrice
  const loadMatrix = async () => {
    if (!matrixId) return;

    isLoading = true;
    error = null;

    try {
      matrix = await SolutionMatrixService.getById(matrixId);
      logger.info('Matrice chargée', { matrixId });
    } catch (err) {
      logger.error('Erreur lors du chargement de la matrice', err, { matrixId });
      error = 'Impossible de charger la matrice';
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

  onMount(() => {
    loadMatrix();
  });
</script>

<svelte:head>
  <title>{matrix?.name || 'Matrice'} - Dashboard</title>
</svelte:head>

<div class="container mx-auto px-4 py-8">
  {#if isLoading}
    <LoadingSpinner size="lg" text="Chargement de la matrice..." />
  {:else if error}
    <ErrorMessage message={error} />
    <button class="btn btn-outline mt-4" on:click={loadMatrix}>
      Réessayer
    </button>
  {:else if matrix}
    <div class="flex justify-between items-center mb-6">
      <div>
        <h1 class="text-3xl font-bold text-gray-900">{matrix.name}</h1>
        <p class="text-gray-600 mt-2">{matrix.description}</p>
      </div>
      <div class="flex gap-2">
        <button class="btn btn-outline" on:click={handleEdit}>
          <Icon name="edit" className="w-4 h-4 mr-2" />
          Modifier
        </button>
        {#if matrix.roadmap}
          <button class="btn btn-primary" on:click={handleRoadmap}>
            <Icon name="calendar" className="w-4 h-4 mr-2" />
            Roadmap
          </button>
        {/if}
      </div>
    </div>

    <div class="grid gap-6">
      <!-- Informations générales -->
      <div class="card bg-base-100 shadow-xl">
        <div class="card-body">
          <h2 class="card-title">Informations</h2>
          <div class="grid grid-cols-2 gap-4">
            <div>
              <span class="font-medium">Statut:</span>
              <span class="badge badge-outline ml-2">{matrix.status}</span>
            </div>
            <div>
              <span class="font-medium">Version:</span>
              <span class="ml-2">v{matrix.version}</span>
            </div>
          </div>
        </div>
      </div>

      <!-- Matrice -->
      <div class="card bg-base-100 shadow-xl">
        <div class="card-body">
          <h2 class="card-title">Matrice</h2>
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
                        {#if cell?.content?.linkedReferences?.length > 0}
                          <div class="text-xs text-blue-600">
                            {cell.content.linkedReferences.length} référence(s)
                          </div>
                        {/if}
                        {#if cell?.content?.linkedOfferings?.length > 0}
                          <div class="text-xs text-green-600">
                            {cell.content.linkedOfferings.length} offre(s)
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
            <h2 class="card-title">Roadmap</h2>
            <p class="text-sm text-gray-600">
              Période: {matrix.roadmap.startQuarter} - {matrix.roadmap.endQuarter}
            </p>
            <div class="mt-4">
              <p class="font-medium">{matrix.roadmap.workstreams.length} chantier(s) défini(s)</p>
              <button class="btn btn-sm btn-outline mt-2" on:click={handleRoadmap}>
                Voir la roadmap complète
              </button>
            </div>
          </div>
        </div>
      {/if}
    </div>
  {:else}
    <div class="text-center py-12">
      <Icon name="grid" className="w-16 h-16 mx-auto text-gray-400 mb-4" />
      <h3 class="text-lg font-medium text-gray-900 mb-2">Matrice non trouvée</h3>
      <p class="text-gray-500 mb-4">La matrice demandée n'existe pas ou a été supprimée</p>
      <button class="btn btn-primary" on:click={() => goto('/dashboard/matrix')}>
        Retour aux matrices
      </button>
    </div>
  {/if}
</div>