<script lang="ts">
  import { onMount } from 'svelte';
  import { goto } from '$app/navigation';
  import type { CVP } from '$lib/types/domains.types';
  import CVPList from "$lib/components/domains/cvp/CVPList.svelte";
  import PageHeader from '$lib/components/ui/PageHeader.svelte';
  import { createListActions } from '$lib/components/ui/ActionBar/contexts';
  import {
    cvpStore,
    cvpActions
  } from "$lib/stores/cvp";
  import { logger } from "$lib/utils/logger";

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

  const handleBack = () => {
    goto('/dashboard');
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

  // Configuration des actions pour le contexte liste
  $: actions = createListActions(handleBack, handleCreate);
</script>

<svelte:head>
  <title>CVP - Partner Alliance Suite on AWS</title>
</svelte:head>

<PageHeader
  title="Customer Value Propositions"
  subtitle="Gérez vos propositions de valeur client et leur impact"
  {actions}
  breadcrumbItems={[
    { label: 'Dashboard', href: '/dashboard' },
    { label: 'CVP' }
  ]}
/>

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

        on:pageChange={handlePageChange}
        on:limitChange={handleLimitChange}
      />
    </div>
  </div>
</main>