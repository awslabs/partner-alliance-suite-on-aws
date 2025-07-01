<script lang="ts">
  import { onMount } from 'svelte';
  import MatrixList from '$lib/components/solution-matrix/MatrixList.svelte';
  import { 
    solutionMatrixStore, 
    matrices, 
    isLoading, 
    matrixError, 
    matrixPagination 
  } from '$lib/stores/solution-matrix';

  onMount(() => {
    // Charger les matrices avec pagination
    solutionMatrixStore.loadMatrices({ page: 1, limit: 10 });
  });

  const handleRefresh = () => {
    solutionMatrixStore.loadMatrices({ page: 1, limit: 10 });
  };

  const handleDelete = async (event: CustomEvent<{ id: string }>) => {
    const { id } = event.detail;
    try {
      await solutionMatrixStore.deleteMatrix(id);
      // Recharger la liste après suppression
      handleRefresh();
    } catch (error) {
      console.error('Erreur lors de la suppression:', error);
    }
  };

  const handlePageChange = async (event: CustomEvent<{ page: number }>) => {
    const { page } = event.detail;
    await solutionMatrixStore.changePage(page);
  };

  const handleLimitChange = async (event: CustomEvent<{ limit: number }>) => {
    const { limit } = event.detail;
    await solutionMatrixStore.changeLimit(limit);
  };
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
    <h2 class="text-lg text-base-content/70 mt-2">
      Gérez vos matrices de solutions croisant gammes de services (lignes) et groupes de clients (colonnes)
    </h2>
  </div>
</header>

<main>
  <!-- Page Content -->
  <div class="mt-8 w-full">
    <MatrixList
      matrices={$matrices}
      loading={$isLoading}
      error={$matrixError}
      pagination={$matrixPagination}
      on:refresh={handleRefresh}
      on:delete={handleDelete}
      on:pageChange={handlePageChange}
      on:limitChange={handleLimitChange}
    />
  </div>
</main>