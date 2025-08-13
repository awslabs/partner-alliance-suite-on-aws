<script lang="ts">
  import { onMount } from 'svelte';
  import { goto } from '$app/navigation';
  import type { CVP } from '$lib/types/domains.types';
  import CVPList from "$lib/components/domains/cvp/CVPList.svelte";
  import {
    cvpStore,
    cvpActions
  } from "$lib/stores/cvp";
  import { logger } from "$lib/utils/logger";
  import Icon from "$lib/components/ui/Icon.svelte";

  // Debug pour voir l'état du store
  $: logger.debug("CVP Store state:", {
    items: $cvpStore.items,
    loading: $cvpStore.loading,
    error: $cvpStore.error,
    pagination: $cvpStore.pagination
  });

  onMount(() => {
    logger.debug('CVP Page mounted, loading CVPs...');
    // Forcer le chargement des données
    cvpActions.loadCVPs();
  });

  const handleRefresh = () => {
    logger.debug('CVP Refresh requested');
    cvpActions.loadCVPs();
  };

  const handleEdit = (event: CustomEvent<{ cvp: CVP }>) => {
    const { cvp } = event.detail;
    goto(`/dashboard/cvp/${cvp.id}/edit`);
  };

  const handleView = (event: CustomEvent<{ cvp: CVP }>) => {
    const { cvp } = event.detail;
    goto(`/dashboard/cvp/${cvp.id}`);
  };

  const handleCreate = () => {
    goto('/dashboard/cvp/create');
  };

  const handleDelete = async (event: CustomEvent<{ cvp: CVP }>) => {
    const { cvp } = event.detail;
    logger.debug('CVP Delete requested', { cvpId: cvp.id });
    // Le composant CVPList gère déjà la suppression
  };

  const handlePageChange = async (event: CustomEvent<{ page: number }>) => {
    const { page } = event.detail;
    logger.debug('CVP Page change requested', { page });
    await cvpActions.changePage(page);
  };

  const handleLimitChange = async (event: CustomEvent<{ limit: number }>) => {
    const { limit } = event.detail;
    logger.debug('CVP Limit change requested', { limit });
    await cvpActions.changeLimit(limit);
  };
</script>

<svelte:head>
  <title>CVP - Churros Machine</title>
</svelte:head>

<header class="bg-white shadow-sm">
  <div class="mx-auto max-w-7xl px-4 py-6 sm:px-6 lg:px-8">
    <div class="breadcrumbs text-sm">
      <ul>
        <li><a href="/dashboard">Dashboard</a></li>
        <li><span class="text-gray-500">Plan</span></li>
        <li>CVP</li>
      </ul>
    </div>
    <h1 class="text-3xl font-bold tracking-tight text-gray-900">
      Customer Value Propositions
    </h1>
    <h2 class="text-lg text-base-content/70 mt-2">
      Gérez vos propositions de valeur client et leur impact
    </h2>
  </div>
</header>

<main>
  <div class="mx-auto max-w-7xl px-4 py-6 sm:px-6 lg:px-8">
    <!-- Page Content -->
    <div class="mt-2 w-full">
      <CVPList
        pagination={{
          page: $cvpStore.pagination.page,
          limit: $cvpStore.pagination.limit,
          total: $cvpStore.pagination.total,
          totalPages: $cvpStore.pagination.totalPages,
          hasNext: $cvpStore.pagination.page * $cvpStore.pagination.limit < $cvpStore.pagination.total,
          hasPrevious: $cvpStore.pagination.page > 1
        }}
        on:edit={handleEdit}
        on:view={handleView}
        on:delete={handleDelete}
        on:refresh={handleRefresh}
        on:pageChange={handlePageChange}
        on:limitChange={handleLimitChange}
      />
    </div>
  </div>
</main>