<script lang="ts">
  import { onMount } from 'svelte';
  import { page } from '$app/stores';
  import { goto } from '$app/navigation';
  import { solutionMatrixStore, currentMatrix, isLoading, matrixError } from '$lib/stores/solution-matrix';
  import MatrixGrid from '$lib/components/solution-matrix/MatrixGrid.svelte';
  import Icon from '$lib/components/ui/Icon.svelte';

  $: matrixId = $page.params.id;

  onMount(() => {
    if (matrixId) {
      solutionMatrixStore.loadMatrix(matrixId);
    }
  });

  const handleBack = () => {
    goto('/dashboard/matrix');
  };

  const handleEdit = () => {
    if ($currentMatrix) {
      goto(`/dashboard/matrix/${$currentMatrix.id}/edit`);
    }
  };

  const handleDelete = async () => {
    if (!$currentMatrix) return;
    
    if (confirm(`Êtes-vous sûr de vouloir supprimer la matrice "${$currentMatrix.name}" ?`)) {
      try {
        await solutionMatrixStore.deleteMatrix($currentMatrix.id);
        goto('/dashboard/matrix');
      } catch (error) {
        console.error('Erreur lors de la suppression:', error);
      }
    }
  };

  function getStatusLabel(status: string) {
    switch (status) {
      case 'draft': return 'Brouillon';
      case 'active': return 'Actif';
      case 'archived': return 'Archivé';
      default: return status;
    }
  }

  function getStatusClass(status: string) {
    switch (status) {
      case 'draft': return 'badge-warning';
      case 'active': return 'badge-success';
      case 'archived': return 'badge-error';
      default: return 'badge-neutral';
    }
  }
</script>

<svelte:head>
  <title>
    {$currentMatrix
      ? `${$currentMatrix.name} - Matrice de Solutions`
      : 'Matrice de Solutions'} - Churros Machine
  </title>
</svelte:head>

<header class="bg-white shadow-sm">
  <div class="mx-auto max-w-7xl px-4 py-6 sm:px-6 lg:px-8">
    <div class="breadcrumbs text-sm">
      <ul>
        <li><a href="/dashboard">Dashboard</a></li>
        <li><a href="/dashboard/matrix">Matrices de Solutions</a></li>
        <li>
          {$currentMatrix ? $currentMatrix.name : 'Détail'}
        </li>
      </ul>
    </div>
    <h1 class="text-3xl font-bold tracking-tight text-gray-900">
      Détails de la matrice de solutions
    </h1>
    <div class="flex justify-end gap-2">
      <button class="btn btn-outline" on:click={handleBack}>
        <Icon name="back" />
        Retour à la liste
      </button>
      {#if $currentMatrix}
        <a
          href="/dashboard/matrix/{$currentMatrix.id}/edit"
          class="btn btn-primary shadow-none"
        >
          <Icon name="pencil" />
          Modifier
        </a>
      {/if}
    </div>
  </div>
</header>

<main>
  {#if $isLoading}
    <div class="flex flex-col items-center justify-center py-16 gap-4">
      <div class="loading loading-spinner loading-lg"></div>
      <p class="text-lg text-gray-600">Chargement de la matrice...</p>
    </div>
  {:else if $matrixError}
    <div class="max-w-2xl mx-auto mt-8 text-center">
      <div class="alert alert-error">
        <div>
          <h3 class="font-bold">Erreur de chargement</h3>
          <p>{$matrixError}</p>
        </div>
      </div>
      <div class="flex justify-center gap-4 mt-6">
        <button class="btn btn-outline" on:click={handleBack}>
          Retour à la liste
        </button>
        <button
          class="btn btn-primary"
          on:click={() => solutionMatrixStore.loadMatrix(matrixId)}
        >
          Réessayer
        </button>
      </div>
    </div>
  {:else if $currentMatrix}
    <div class="mx-auto max-w-7xl px-4 py-6 sm:px-6 lg:px-8">
      <!-- Informations générales -->
      <div class="card bg-base-100 shadow-xl mb-6">
        <div class="card-body">
          <h2 class="card-title text-xl mb-4">Informations générales</h2>
          
          <div class="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            <div class="space-y-1">
              <span class="text-sm font-medium text-gray-500 uppercase tracking-wide">Nom de la matrice</span>
              <p class="text-base text-gray-900">{$currentMatrix.name}</p>
            </div>
            
            {#if $currentMatrix.description}
              <div class="space-y-1 md:col-span-2">
                <span class="text-sm font-medium text-gray-500 uppercase tracking-wide">Description</span>
                <p class="text-base text-gray-900">{$currentMatrix.description}</p>
              </div>
            {/if}
            
            <div class="space-y-1">
              <span class="text-sm font-medium text-gray-500 uppercase tracking-wide">Statut</span>
              <div class="badge {getStatusClass($currentMatrix.status)} badge-lg">
                {getStatusLabel($currentMatrix.status)}
              </div>
            </div>
            
            <div class="space-y-1">
              <span class="text-sm font-medium text-gray-500 uppercase tracking-wide">Dimensions</span>
              <p class="text-base text-gray-900">{$currentMatrix.verticals.length} × {$currentMatrix.horizontals.length}</p>
            </div>
            
            <div class="space-y-1">
              <span class="text-sm font-medium text-gray-500 uppercase tracking-wide">Créé le</span>
              <p class="text-base text-gray-900">{new Date($currentMatrix.createdAt).toLocaleDateString('fr-FR')}</p>
            </div>
            
            <div class="space-y-1">
              <span class="text-sm font-medium text-gray-500 uppercase tracking-wide">Modifié le</span>
              <p class="text-base text-gray-900">{new Date($currentMatrix.updatedAt).toLocaleDateString('fr-FR')}</p>
            </div>
          </div>
        </div>
      </div>

      <!-- Matrice -->
      <div class="card bg-base-100 shadow-xl">
        <div class="card-body">
          <h2 class="card-title text-xl mb-4">Matrice de solutions</h2>
          <MatrixGrid
            matrix={$currentMatrix}
            readonly={true}
          />
        </div>
      </div>
    </div>
  {:else}
    <div class="flex items-center justify-center min-h-96">
      <div class="text-center max-w-md">
        <div class="w-16 h-16 mx-auto mb-4 text-gray-400">
          <svg fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path
              stroke-linecap="round"
              stroke-linejoin="round"
              stroke-width="2"
              d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z"
            />
          </svg>
        </div>
        <h3 class="text-xl font-semibold text-gray-900 mb-2">Matrice non trouvée</h3>
        <p class="text-gray-600 mb-6">La matrice de solutions demandée n'existe pas ou a été supprimée.</p>
        <button class="btn btn-primary" on:click={handleBack}>
          Retour à la liste
        </button>
      </div>
    </div>
  {/if}
</main>