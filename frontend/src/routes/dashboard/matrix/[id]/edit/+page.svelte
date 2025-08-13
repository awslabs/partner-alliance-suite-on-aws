<script lang="ts">
  import { onMount } from 'svelte';
  import { page } from '$app/stores';
  import { goto } from '$app/navigation';
  import { solutionMatrixService, navigationContextService } from '$lib/services';
  import { logger } from '$lib/utils/logger';
  import type { SolutionMatrix } from '$lib/types/domains.types';
  import LoadingSpinner from '$lib/components/ui/LoadingSpinner.svelte';
  import ErrorMessage from '$lib/components/ui/ErrorMessage.svelte';
  import Icon from '$lib/components/ui/Icon.svelte';

  // Paramètres
  $: matrixId = $page.params.id;
  $: returnContext = navigationContextService.parseReturnContext($page.url.toString());

  // État
  let matrix: SolutionMatrix | null = null;
  let isLoading = false;
  let error: string | null = null;
  let isSaving = false;

  // Charger la matrice
  const loadMatrix = async () => {
    if (!matrixId) return;

    isLoading = true;
    error = null;

    try {
      matrix = await solutionMatrixService.getById(matrixId);
      logger.info('Matrice chargée pour édition', { matrixId });
    } catch (err) {
      logger.error('Erreur lors du chargement de la matrice', err, { matrixId });
      error = 'Impossible de charger la matrice';
    } finally {
      isLoading = false;
    }
  };

  // Sauvegarder les modifications
  const handleSave = async () => {
    if (!matrix) return;

    isSaving = true;
    try {
      await solutionMatrixService.update(matrix.id, {
        name: matrix.name,
        description: matrix.description,
        verticals: matrix.verticals,
        horizontals: matrix.horizontals,
        cells: matrix.cells,
        status: matrix.status
      });

      logger.info('Matrice sauvegardée', { matrixId: matrix.id });
      
      // Retourner au contexte précédent ou à la liste
      if (returnContext) {
        await navigationContextService.returnToContext(returnContext);
      } else {
        await goto(`/dashboard/matrix/${matrix.id}`);
      }
    } catch (err) {
      logger.error('Erreur lors de la sauvegarde', err, { matrixId: matrix.id });
      error = 'Impossible de sauvegarder la matrice';
    } finally {
      isSaving = false;
    }
  };

  // Annuler les modifications
  const handleCancel = async () => {
    if (returnContext) {
      await navigationContextService.returnToContext(returnContext);
    } else {
      await goto(`/dashboard/matrix/${matrixId}`);
    }
  };

  onMount(() => {
    loadMatrix();
  });
</script>

<svelte:head>
  <title>Édition - {matrix?.name || 'Matrice'} - Dashboard</title>
</svelte:head>

<div class="container mx-auto px-4 py-8">
  {#if isLoading}
    <LoadingSpinner size="lg" text="Chargement de la matrice..." />
  {:else if error}
    <ErrorMessage message={error} />
    <div class="flex gap-2 mt-4">
      <button class="btn btn-outline" on:click={loadMatrix}>
        Réessayer
      </button>
      <button class="btn btn-ghost" on:click={handleCancel}>
        Retour
      </button>
    </div>
  {:else if matrix}
    <div class="flex justify-between items-center mb-6">
      <div>
        <h1 class="text-3xl font-bold text-gray-900">Édition de la matrice</h1>
        <p class="text-gray-600 mt-2">{matrix.name}</p>
      </div>
      <div class="flex gap-2">
        <button 
          class="btn btn-ghost" 
          on:click={handleCancel}
          disabled={isSaving}
        >
          Annuler
        </button>
        <button 
          class="btn btn-primary" 
          on:click={handleSave}
          disabled={isSaving}
        >
          {#if isSaving}
            <span class="loading loading-spinner loading-sm mr-2"></span>
          {:else}
            <Icon name="save" class="w-4 h-4 mr-2" />
          {/if}
          Sauvegarder
        </button>
      </div>
    </div>

    <div class="grid gap-6">
      <!-- Informations générales -->
      <div class="card bg-base-100 shadow-xl">
        <div class="card-body">
          <h2 class="card-title">Informations générales</h2>
          <div class="grid gap-4">
            <div class="form-control">
              <label class="label" for="name">
                <span class="label-text">Nom de la matrice</span>
              </label>
              <input
                id="name"
                type="text"
                class="input input-bordered"
                bind:value={matrix.name}
                placeholder="Nom de la matrice"
              />
            </div>
            <div class="form-control">
              <label class="label" for="description">
                <span class="label-text">Description</span>
              </label>
              <textarea
                id="description"
                class="textarea textarea-bordered"
                bind:value={matrix.description}
                placeholder="Description de la matrice"
                rows="3"
              ></textarea>
            </div>
            <div class="form-control">
              <label class="label" for="status">
                <span class="label-text">Statut</span>
              </label>
              <select id="status" class="select select-bordered" bind:value={matrix.status}>
                <option value="draft">Brouillon</option>
                <option value="review">En révision</option>
                <option value="approved">Approuvé</option>
                <option value="published">Publié</option>
              </select>
            </div>
          </div>
        </div>
      </div>

      <!-- Édition de la matrice -->
      <div class="card bg-base-100 shadow-xl">
        <div class="card-body">
          <h2 class="card-title">Matrice</h2>
          <div class="alert alert-info">
            <Icon name="info" class="w-5 h-5" />
            <span>L'édition complète de la matrice nécessite un composant d'édition avancé. Cette page permet de modifier les informations de base.</span>
          </div>
          
          <!-- Aperçu de la matrice -->
          <div class="overflow-x-auto mt-4">
            <table class="table table-bordered table-sm">
              <thead>
                <tr>
                  <th class="w-32"></th>
                  {#each matrix.verticals as vertical}
                    <th class="text-center text-xs">{vertical}</th>
                  {/each}
                </tr>
              </thead>
              <tbody>
                {#each matrix.horizontals as horizontal, rowIndex}
                  <tr>
                    <th class="text-xs">{horizontal}</th>
                    {#each matrix.verticals as _, colIndex}
                      {@const cell = matrix.cells[rowIndex]?.[colIndex]}
                      <td class="text-center p-1">
                        {#if cell?.content?.customText}
                          <div class="text-xs truncate" title={cell.content.customText}>
                            {cell.content.customText}
                          </div>
                        {/if}
                        {#if cell?.content?.linkedReferences?.length > 0 || cell?.content?.linkedOfferings?.length > 0}
                          <div class="text-xs text-gray-500">
                            {(cell.content.linkedReferences?.length || 0) + (cell.content.linkedOfferings?.length || 0)} lien(s)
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
    </div>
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