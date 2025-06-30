<script lang="ts">
  import { onMount } from "svelte";

  // Pour l'instant, on simule des données vides en attendant le data model
  let offerItems: any[] = [];
  let loading = false;
  let error: string | null = null;

  onMount(() => {
    console.log('Offer page mounted');
    // TODO: Charger les données offer quand le data model sera prêt
  });

  const handleRefresh = () => {
    console.log('Refresh offers requested');
    // TODO: Implémenter le refresh
  };

  const handleCreate = () => {
    console.log('Create offer requested');
    // TODO: Navigation vers la page de création
  };
</script>

<svelte:head>
  <title>Offre - Churros Machine</title>
</svelte:head>

<header class="bg-white shadow-sm">
  <div class="mx-auto max-w-7xl px-4 py-6 sm:px-6 lg:px-8">
    <div class="breadcrumbs text-sm">
      <ul>
        <li><a href="/dashboard">Dashboard</a></li>
        <li><a href="#" class="text-gray-500">Design</a></li>
        <li>Offre</li>
      </ul>
    </div>
    <h1 class="text-3xl font-bold tracking-tight text-gray-900">
      Offre
    </h1>
    <h2 class="text-lg text-base-content/70 mt-2">
      Gestion des offres et propositions commerciales
    </h2>
  </div>
</header>

<main>
  <div class="mx-auto max-w-7xl px-4 py-6 sm:px-6 lg:px-8">
    <!-- Actions Bar -->
    <div class="mb-6 flex items-center justify-between">
      <div class="flex items-center gap-4">
        <button 
          class="btn btn-primary"
          on:click={handleCreate}
        >
          <svg class="w-4 h-4 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 4v16m8-8H4" />
          </svg>
          Nouvelle offre
        </button>
        <button 
          class="btn btn-outline"
          on:click={handleRefresh}
          disabled={loading}
        >
          <svg class="w-4 h-4 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" />
          </svg>
          Actualiser
        </button>
      </div>
    </div>

    <!-- Content Area -->
    <div class="bg-white shadow-sm rounded-lg">
      {#if loading}
        <div class="flex items-center justify-center p-12">
          <div class="loading loading-spinner loading-lg"></div>
          <span class="ml-3 text-gray-600">Chargement des offres...</span>
        </div>
      {:else if error}
        <div class="p-6">
          <div class="alert alert-error">
            <svg class="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 8v4m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
            </svg>
            <div>
              <h3 class="font-bold">Erreur de chargement</h3>
              <div class="text-xs">{error}</div>
            </div>
          </div>
        </div>
      {:else if offerItems.length === 0}
        <!-- Empty State -->
        <div class="text-center py-12">
          <svg class="mx-auto h-12 w-12 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
          </svg>
          <h3 class="mt-2 text-sm font-semibold text-gray-900">Aucune offre</h3>
          <p class="mt-1 text-sm text-gray-500">
            Commencez par créer votre première offre commerciale.
          </p>
          <div class="mt-6">
            <button 
              class="btn btn-primary"
              on:click={handleCreate}
            >
              <svg class="w-4 h-4 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 4v16m8-8H4" />
              </svg>
              Créer une offre
            </button>
          </div>
        </div>
      {:else}
        <!-- TODO: Liste des offres -->
        <div class="p-6">
          <p class="text-gray-500">Liste des offres (à implémenter avec le data model)</p>
        </div>
      {/if}
    </div>

    <!-- Info Card -->
    <div class="mt-6 bg-green-50 border border-green-200 rounded-lg p-4">
      <div class="flex">
        <div class="flex-shrink-0">
          <svg class="h-5 w-5 text-green-400" fill="currentColor" viewBox="0 0 20 20">
            <path fill-rule="evenodd" d="M18 10a8 8 0 11-16 0 8 8 0 0116 0zm-7-4a1 1 0 11-2 0 1 1 0 012 0zM9 9a1 1 0 000 2v3a1 1 0 001 1h1a1 1 0 100-2v-3a1 1 0 00-1-1H9z" clip-rule="evenodd" />
          </svg>
        </div>
        <div class="ml-3">
          <h3 class="text-sm font-medium text-green-800">
            À propos des Offres
          </h3>
          <div class="mt-2 text-sm text-green-700">
            <p>
              La section Offer vous permet de gérer vos propositions commerciales et offres de services. 
              Structurez vos offres, définissez les prix et suivez leur évolution pour optimiser votre stratégie commerciale.
            </p>
          </div>
        </div>
      </div>
    </div>

    <!-- Quick Stats Cards -->
    <div class="mt-6 grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">
      <div class="bg-white overflow-hidden shadow rounded-lg">
        <div class="p-5">
          <div class="flex items-center">
            <div class="flex-shrink-0">
              <svg class="h-6 w-6 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
              </svg>
            </div>
            <div class="ml-5 w-0 flex-1">
              <dl>
                <dt class="text-sm font-medium text-gray-500 truncate">Total Offres</dt>
                <dd class="text-lg font-medium text-gray-900">0</dd>
              </dl>
            </div>
          </div>
        </div>
      </div>

      <div class="bg-white overflow-hidden shadow rounded-lg">
        <div class="p-5">
          <div class="flex items-center">
            <div class="flex-shrink-0">
              <svg class="h-6 w-6 text-green-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
              </svg>
            </div>
            <div class="ml-5 w-0 flex-1">
              <dl>
                <dt class="text-sm font-medium text-gray-500 truncate">Acceptées</dt>
                <dd class="text-lg font-medium text-gray-900">0</dd>
              </dl>
            </div>
          </div>
        </div>
      </div>

      <div class="bg-white overflow-hidden shadow rounded-lg">
        <div class="p-5">
          <div class="flex items-center">
            <div class="flex-shrink-0">
              <svg class="h-6 w-6 text-yellow-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
              </svg>
            </div>
            <div class="ml-5 w-0 flex-1">
              <dl>
                <dt class="text-sm font-medium text-gray-500 truncate">En attente</dt>
                <dd class="text-lg font-medium text-gray-900">0</dd>
              </dl>
            </div>
          </div>
        </div>
      </div>

      <div class="bg-white overflow-hidden shadow rounded-lg">
        <div class="p-5">
          <div class="flex items-center">
            <div class="flex-shrink-0">
              <svg class="h-6 w-6 text-blue-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 8c-1.657 0-3 .895-3 2s1.343 2 3 2 3 .895 3 2-1.343 2-3 2m0-8c1.11 0 2.08.402 2.599 1M12 8V7m0 1v8m0 0v1m0-1c-1.11 0-2.08-.402-2.599-1" />
              </svg>
            </div>
            <div class="ml-5 w-0 flex-1">
              <dl>
                <dt class="text-sm font-medium text-gray-500 truncate">Valeur totale</dt>
                <dd class="text-lg font-medium text-gray-900">€0</dd>
              </dl>
            </div>
          </div>
        </div>
      </div>
    </div>
  </div>
</main>