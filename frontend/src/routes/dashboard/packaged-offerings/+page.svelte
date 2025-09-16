<script lang="ts">
  import { onMount, onDestroy } from "svelte";
  import { goto } from "$app/navigation";
  import PackagedOfferingsList from "$lib/components/domains/packaged-offerings/PackagedOfferingsList.svelte";
  import PageHeader from "$lib/components/ui/PageHeader.svelte";
  import { createPackagedOfferingActions } from "$lib/components/ui/ActionBar/contexts.js";
  import {
    packagedOfferings,
    packagedOfferingsLoading,
    packagedOfferingsError,
    packagedOfferingsPagination,
    packagedOfferingsActions
  } from "$lib/stores/packaged-offerings";
  import { logger } from "$lib/utils/logger";
  import { _ } from '$lib/i18n';

  // Variables réactives basées sur le store
  $: items = $packagedOfferings || [];
  $: loading = $packagedOfferingsLoading;
  $: error = $packagedOfferingsError;

  let handleFocus: (() => Promise<void>) | null = null;

  onMount(async () => {
    logger.debug('Chargement des offres packagées depuis l\'API...');
    
    // Charger les offres packagées depuis l'API
    await packagedOfferingsActions.loadPackagedOfferings();
    
    // Charger les statistiques
    await packagedOfferingsActions.loadStats();

    // Rafraîchir automatiquement quand on revient sur la page
    handleFocus = async () => {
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
    await packagedOfferingsActions.refresh();
  };

  const handleDelete = async (event: CustomEvent<{ id: string }>) => {
    const { id } = event.detail;
    await packagedOfferingsActions.deletePackagedOffering(id);
  };

  const handlePageChange = async (event: CustomEvent<{ page: number }>) => {
    const { page } = event.detail;
    await packagedOfferingsActions.changePage(page);
  };

  const handleLimitChange = async (event: CustomEvent<{ limit: number }>) => {
    const { limit } = event.detail;
    await packagedOfferingsActions.changeLimit(limit);
  };

  // Actions pour la barre d'actions standardisée
  const handleBack = () => {
    goto('/dashboard');
  };

  const handleCreate = () => {
    goto('/dashboard/packaged-offerings/create');
  };

  // Configuration des actions pour le contexte liste
  $: actions = createPackagedOfferingActions('list', {
    onBack: handleBack,
    onCreate: handleCreate
  });

  // Configuration du breadcrumb
  $: breadcrumbItems = [
    { label: $_('navigation.breadcrumbs.dashboard'), href: '/dashboard' },
    { label: $_('navigation.portfolio.packagedOfferings') }
  ];
</script>

<svelte:head>
  <title>{$_('domains.packagedOfferings.title')} - Partner Alliance Suite on AWS</title>
</svelte:head>

<PageHeader
  title={$_('domains.packagedOfferings.title')}
  subtitle={$_('domains.packagedOfferings.detail.subtitle')}
  {actions}
  breadcrumbItems={breadcrumbItems}
/>
<main>
  <div class="mx-auto max-w-7xl px-4 py-6 sm:px-6 lg:px-8">
    <div class="mt-2 w-full">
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
  </div>
</main>
