<script lang="ts">
  import { onMount } from 'svelte';
  import { page } from '$app/stores';
  import { goto } from '$app/navigation';
  import { solutionMatrixService } from '$lib/services';
  import { logger } from '$lib/utils/logger';
  import type { SolutionMatrix } from '$lib/types/domains.types';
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
      matrix = await solutionMatrixService.getById(matrixId);
      logger.info('Matrice chargée pour roadmap', { matrixId });
    } catch (err) {
      logger.error('Erreur lors du chargement de la matrice', err, { matrixId });
      error = 'Impossible de charger la matrice';
    } finally {
      isLoading = false;
    }
  };

  // Navigation vers l'édition de la roadmap
  const handleEdit = () => {
    goto(`/dashboard/matrix/${matrixId}/roadmap/edit`);
  };

  // Navigation vers la création de roadmap
  const handleCreate = () => {
    goto(`/dashboard/matrix/${matrixId}/roadmap/create`);
  };

  onMount(() => {
    loadMatrix();
  });
</script>

<svelte:head>
  <title>Roadmap - {matrix?.name || 'Matrice'} - Dashboard</title>
</svelte:head>

<div class="container mx-auto px-4 py-8">
  {#if isLoading}
    <LoadingSpinner size="lg" text="Chargement de la roadmap..." />
  {:else if error}
    <ErrorMessage message={error} />
    <button class="btn btn-outline mt-4" on:click={loadMatrix}>
      Réessayer
    </button>
  {:else if matrix}
    <div class="flex justify-between items-center mb-6">
      <div>
        <h1 class="text-3xl font-bold text-gray-900">Roadmap</h1>
        <p class="text-gray-600 mt-2">{matrix.name}</p>
      </div>
      <div class="flex gap-2">
        <button class="btn btn-ghost" on:click={() => goto(`/dashboard/matrix/${matrixId}`)}>
          <Icon name="arrow-left" class="w-4 h-4 mr-2" />
          Retour à la matrice
        </button>
        {#if matrix.roadmap}
          <button class="btn btn-outline" on:click={handleEdit}>
            <Icon name="edit" class="w-4 h-4 mr-2" />
            Modifier
          </button>
        {:else}
          <button class="btn btn-primary" on:click={handleCreate}>
            <Icon name="plus" class="w-4 h-4 mr-2" />
            Créer la roadmap
          </button>
        {/if}
      </div>
    </div>

    {#if matrix.roadmap}
      <div class="grid gap-6">
        <!-- Informations générales -->
        <div class="card bg-base-100 shadow-xl">
          <div class="card-body">
            <h2 class="card-title">Période</h2>
            <p class="text-lg">
              <span class="font-medium">{matrix.roadmap.startQuarter}</span>
              <Icon name="arrow-right" class="w-4 h-4 mx-2 inline" />
              <span class="font-medium">{matrix.roadmap.endQuarter}</span>
            </p>
          </div>
        </div>

        <!-- Chantiers -->
        <div class="grid gap-4">
          {#each matrix.roadmap.workstreams as workstream}
            <div class="card bg-base-100 shadow-xl">
              <div class="card-body">
                <div class="flex items-center gap-3 mb-4">
                  <div 
                    class="w-4 h-4 rounded-full" 
                    style="background-color: {workstream.color}"
                  ></div>
                  <h3 class="card-title">{workstream.name}</h3>
                </div>

                <div class="grid md:grid-cols-2 gap-6">
                  <!-- Activités -->
                  <div>
                    <h4 class="font-medium mb-3 flex items-center gap-2">
                      <Icon name="calendar" class="w-4 h-4" />
                      Activités ({workstream.activities.length})
                    </h4>
                    <div class="space-y-2">
                      {#each workstream.activities as activity}
                        <div class="p-3 bg-gray-50 rounded-lg">
                          <div class="font-medium text-sm">{activity.name}</div>
                          <div class="text-xs text-gray-500 mt-1">
                            {activity.startDate} → {activity.endDate}
                          </div>
                        </div>
                      {/each}
                    </div>
                  </div>

                  <!-- Jalons -->
                  <div>
                    <h4 class="font-medium mb-3 flex items-center gap-2">
                      <Icon name="flag" class="w-4 h-4" />
                      Jalons ({workstream.milestones.length})
                    </h4>
                    <div class="space-y-2">
                      {#each workstream.milestones as milestone}
                        <div class="p-3 bg-gray-50 rounded-lg">
                          <div class="font-medium text-sm">{milestone.name}</div>
                          <div class="text-xs text-gray-500 mt-1">
                            {milestone.date}
                          </div>
                          {#if milestone.metric}
                            <div class="text-xs text-blue-600 mt-1">
                              {milestone.metric}
                            </div>
                          {/if}
                        </div>
                      {/each}
                    </div>
                  </div>
                </div>
              </div>
            </div>
          {/each}
        </div>
      </div>
    {:else}
      <div class="text-center py-12">
        <Icon name="calendar" class="w-16 h-16 mx-auto text-gray-400 mb-4" />
        <h3 class="text-lg font-medium text-gray-900 mb-2">Aucune roadmap définie</h3>
        <p class="text-gray-500 mb-4">Créez une roadmap pour planifier la mise en œuvre de cette matrice</p>
        <button class="btn btn-primary" on:click={handleCreate}>
          <Icon name="plus" class="w-4 h-4 mr-2" />
          Créer la roadmap
        </button>
      </div>
    {/if}
  {:else}
    <div class="text-center py-12">
      <Icon name="grid" class="w-16 h-16 mx-auto text-gray-400 mb-4" />
      <h3 class="text-lg font-medium text-gray-900 mb-2">Matrice non trouvée</h3>
      <p class="text-gray-500 mb-4">La matrice demandée n'existe pas ou a été supprimée</p>
      <button class="btn btn-primary" on:click={() => goto('/dashboard/matrix')}>
        Retour aux matrices
      </button>
    </div>
  {/if}
</div>