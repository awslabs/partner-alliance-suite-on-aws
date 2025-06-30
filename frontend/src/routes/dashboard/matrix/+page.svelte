<script lang="ts">
  import { onMount } from 'svelte';
  import { page } from '$app/stores';
  import { goto } from '$app/navigation';
  import { solutionMatrixStore, matrices, isLoading } from '$lib/stores/solution-matrix';
  import type { SolutionMatrix } from '$lib/types/solution-matrix';
  import Icon from '$lib/components/ui/Icon.svelte';

  // État local
  let searchQuery = '';
  let statusFilter = '';

  // Charger les matrices au montage
  onMount(() => {
    loadMatrices();
  });

  async function loadMatrices() {
    try {
      await solutionMatrixStore.loadMatrices({
        search: searchQuery || undefined,
        status: statusFilter || undefined
      });
    } catch (error) {
      console.error('Erreur lors du chargement des matrices:', error);
    }
  }

  function handleSearch() {
    loadMatrices();
  }

  function createMatrix() {
    goto('/dashboard/matrix/create');
  }

  function editMatrix(matrix: SolutionMatrix) {
    goto(`/dashboard/matrix/${matrix.id}/edit`);
  }

  function viewMatrix(matrix: SolutionMatrix) {
    goto(`/dashboard/matrix/${matrix.id}`);
  }

  function getStatusBadgeClass(status: string) {
    switch (status) {
      case 'draft': return 'badge-warning';
      case 'active': return 'badge-success';
      case 'archived': return 'badge-error';
      default: return 'badge-neutral';
    }
  }

  function getStatusLabel(status: string) {
    switch (status) {
      case 'draft': return 'Brouillon';
      case 'active': return 'Actif';
      case 'archived': return 'Archivé';
      default: return status;
    }
  }
</script>

<svelte:head>
  <title>Matrices de Solutions - Churros Machine</title>
</svelte:head>

<header class="bg-white shadow-sm">
  <div class="mx-auto max-w-7xl px-4 py-6 sm:px-6 lg:px-8">
    <div class="breadcrumbs text-sm">
      <ul>
        <li><a href="/dashboard">Dashboard</a></li>
        <li>Matrices de Solutions</li>
      </ul>
    </div>
    <h1 class="text-3xl font-bold tracking-tight text-gray-900">
      Matrices de Solutions
    </h1>
    <div class="flex justify-end gap-2">
      <button class="btn btn-primary shadow-none" on:click={createMatrix}>
        <Icon name="plus" />
        Nouvelle Matrice
      </button>
    </div>
  </div>
</header>

<main>
  <div class="mx-auto max-w-7xl px-4 py-6 sm:px-6 lg:px-8">
    <!-- Filtres et recherche -->
    <div class="mb-6 flex flex-col sm:flex-row gap-4">
      <div class="form-control flex-1 max-w-md">
        <div class="input-group">
          <input
            type="text"
            bind:value={searchQuery}
            on:input={handleSearch}
            placeholder="Rechercher une matrice..."
            class="input input-bordered w-full"
          />
          <button class="btn btn-square">
            <Icon name="search" />
          </button>
        </div>
      </div>

      <div class="form-control w-full max-w-xs">
        <select bind:value={statusFilter} on:change={handleSearch} class="select select-bordered">
          <option value="">Tous les statuts</option>
          <option value="draft">Brouillon</option>
          <option value="active">Actif</option>
          <option value="archived">Archivé</option>
        </select>
      </div>
    </div>

    <!-- Liste des matrices -->
    {#if $isLoading}
      <div class="flex flex-col items-center justify-center py-16 gap-4">
        <div class="loading loading-spinner loading-lg"></div>
        <p class="text-lg text-gray-600">Chargement des matrices...</p>
      </div>
    {:else if $matrices.length === 0}
      <div class="flex items-center justify-center min-h-96">
        <div class="text-center max-w-md">
          <div class="w-16 h-16 mx-auto mb-4 text-gray-400">
            <svg fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" 
                    d="M3 7v10a2 2 0 002 2h14a2 2 0 002-2V9a2 2 0 00-2-2H5a2 2 0 00-2-2z" />
              <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" 
                    d="M8 5a2 2 0 012-2h4a2 2 0 012 2v2H8V5z" />
            </svg>
          </div>
          <h3 class="text-xl font-semibold text-gray-900 mb-2">Aucune matrice trouvée</h3>
          <p class="text-gray-600 mb-6">Créez votre première matrice de solutions pour commencer.</p>
          <button class="btn btn-primary" on:click={createMatrix}>
            <Icon name="plus" />
            Créer une matrice
          </button>
        </div>
      </div>
    {:else}
      <div class="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {#each $matrices as matrix}
          <div class="card bg-base-100 shadow-xl hover:shadow-2xl transition-shadow">
            <div class="card-body">
              <div class="flex justify-between items-start mb-4">
                <h2 class="card-title text-lg">{matrix.name}</h2>
                <div class="badge {getStatusBadgeClass(matrix.status)} badge-sm">
                  {getStatusLabel(matrix.status)}
                </div>
              </div>

              {#if matrix.description}
                <p class="text-gray-600 text-sm mb-4 line-clamp-2">{matrix.description}</p>
              {/if}

              <div class="grid grid-cols-2 gap-4 mb-4 text-sm">
                <div class="flex items-center gap-2">
                  <Icon name="arrow-right" className="w-4 h-4" />
                  <span>{matrix.horizontals.length} horizontales</span>
                </div>
                <div class="flex items-center gap-2">
                  <Icon name="arrow-down" className="w-4 h-4" />
                  <span>{matrix.verticals.length} verticales</span>
                </div>
                <div class="flex items-center gap-2 col-span-2">
                  <Icon name="grid" className="w-4 h-4" />
                  <span>{matrix.verticals.length * matrix.horizontals.length} cellules</span>
                </div>
              </div>

              <div class="text-xs text-gray-500 mb-4 pt-4 border-t border-gray-200">
                Modifié le {new Date(matrix.updatedAt).toLocaleDateString('fr-FR')}
              </div>

              <div class="card-actions justify-end">
                <button class="btn btn-outline btn-sm" on:click={() => viewMatrix(matrix)}>
                  <Icon name="eye" />
                  Voir
                </button>
                <button class="btn btn-primary btn-sm" on:click={() => editMatrix(matrix)}>
                  <Icon name="pencil" />
                  Éditer
                </button>
              </div>
            </div>
          </div>
        {/each}
      </div>
    {/if}
  </div>
</main>