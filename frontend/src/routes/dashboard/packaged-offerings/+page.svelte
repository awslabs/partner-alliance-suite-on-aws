<script lang="ts">
  import { onMount, onDestroy } from "svelte";
  import PackagedOfferingsList from "$lib/components/domains/packaged-offerings/PackagedOfferingsList.svelte";
  import {
    packagedOfferings,
    packagedOfferingsLoading,
    packagedOfferingsError,
    packagedOfferingsPagination,
    packagedOfferingsActions
  } from "$lib/stores/packaged-offerings";

  // Variables réactives basées sur le store
  $: items = $packagedOfferings || [];
  $: loading = $packagedOfferingsLoading;
  $: error = $packagedOfferingsError;

  let handleFocus: (() => Promise<void>) | null = null;

  onMount(async () => {
    console.log('🚀 Chargement des offres packagées depuis l\'API...');
    
    // Charger les offres packagées depuis l'API
    await packagedOfferingsActions.loadPackagedOfferings();
    
    // Charger les statistiques
    await packagedOfferingsActions.loadStats();

    // Rafraîchir automatiquement quand on revient sur la page
    handleFocus = async () => {
      console.log('🔄 Page refocalisée, rafraîchissement des données...');
      await packagedOfferingsActions.refresh();
    };
    
    window.addEventListener('focus', handleFocus);
  });

  onDestroy(() => {
    // Nettoyer les erreurs au démontage du composant
    packagedOfferingsActions.clearError();
    
    // Nettoyer l'event listener
    if (handleFocus) {
      window.removeEventListener('focus', handleFocus);
    }
  });

  const handleRefresh = async () => {
    console.log('🔄 Actualisation des offres packagées...');
    await packagedOfferingsActions.refresh();
  };

  const handleDelete = async (event: CustomEvent<{ id: string }>) => {
    const { id } = event.detail;
    
    console.log(`🗑️ Suppression de l'offre packagée ${id}...`);
    
    const success = await packagedOfferingsActions.deletePackagedOffering(id);
    
    if (success) {
      console.log(`✅ Offre packagée ${id} supprimée avec succès`);
    } else {
      console.error(`❌ Échec de la suppression de l'offre packagée ${id}`);
    }
  };

  const handlePageChange = async (event: CustomEvent<{ page: number }>) => {
    const { page } = event.detail;
    console.log('📄 Changement de page:', page);
    await packagedOfferingsActions.changePage(page);
  };

  const handleLimitChange = async (event: CustomEvent<{ limit: number }>) => {
    const { limit } = event.detail;
    console.log('📊 Changement de limite:', limit);
    await packagedOfferingsActions.changeLimit(limit);
  };
</script>

<svelte:head>
  <title>Offres Packagées - Churros Machine</title>
</svelte:head>

<header class="bg-white shadow-sm">
  <div class="mx-auto max-w-7xl px-4 py-6 sm:px-6 lg:px-8">
    <div class="breadcrumbs text-sm">
      <ul>
        <li><a href="/dashboard">Dashboard</a></li>
        <li>Offres Packagées</li>
      </ul>
    </div>
    <h1 class="text-3xl font-bold tracking-tight text-gray-900">
      Offres Packagées
    </h1>
    <h2 class="text-lg text-base-content/70 mt-2">
      Gérez vos offres de services standardisées et packages
    </h2>
  </div>
</header>
<main>
  <div class="mt-8 w-full">
    <PackagedOfferingsList
      packagedOfferings={items}
      {loading}
      {error}
      pagination={{
        page: $packagedOfferingsPagination.page,
        limit: $packagedOfferingsPagination.limit,
        total: $packagedOfferingsPagination.total,
        totalPages: $packagedOfferingsPagination.totalPages,
        hasNext: $packagedOfferingsPagination.page * $packagedOfferingsPagination.limit < $packagedOfferingsPagination.total,
        hasPrevious: $packagedOfferingsPagination.page > 1
      }}
      on:refresh={handleRefresh}
      on:delete={handleDelete}
      on:pageChange={handlePageChange}
      on:limitChange={handleLimitChange}
    />
  </div>
</main>
