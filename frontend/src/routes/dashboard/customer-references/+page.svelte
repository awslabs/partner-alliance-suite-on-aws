<script lang="ts">
  import { onMount } from "svelte";
  import { goto } from "$app/navigation";
  import CustomerReferencesList from "$lib/components/domains/customer-references/CustomerReferencesList.svelte";
  import PageHeader from "$lib/components/ui/PageHeader.svelte";
  import { createListActions } from "$lib/components/ui/ActionBar/contexts.js";
  import {
    customerReferences,
    customerReferencesLoading,
    customerReferencesError,
    customerReferencesPagination,
    customerReferencesActions
  } from "$lib/stores/customer-references";
  import { logger } from "$lib/utils/logger";

  // Debug pour voir l'état du store
  $: logger.debug('Customer References Store state', {
    referencesCount: $customerReferences.length,
    loading: $customerReferencesLoading,
    error: $customerReferencesError,
    pagination: $customerReferencesPagination
  });

  onMount(() => {
    logger.debug('Page mounted, loading customer references...');
    // Forcer le chargement des données
    customerReferencesActions.loadCustomerReferences();
  });

  const handleRefresh = () => {
    logger.debug('Refresh requested');
    customerReferencesActions.loadCustomerReferences();
  };

  const handleDelete = async (event: CustomEvent<{ id: string }>) => {
    const { id } = event.detail;
    logger.debug('Delete requested', { referenceId: id });
    await customerReferencesActions.deleteCustomerReference(id);
  };

  const handlePageChange = async (event: CustomEvent<{ page: number }>) => {
    const { page } = event.detail;
    logger.debug('Page change requested', { page });
    await customerReferencesActions.changePage(page);
  };

  const handleLimitChange = async (event: CustomEvent<{ limit: number }>) => {
    const { limit } = event.detail;
    logger.debug('Limit change requested', { limit });
    await customerReferencesActions.changeLimit(limit);
  };

  // Actions pour la barre d'actions standardisée
  const handleBack = () => {
    goto('/dashboard');
  };

  const handleCreate = () => {
    goto('/dashboard/customer-references/create');
  };

  // Configuration des actions pour le contexte liste
  $: actions = createListActions(handleBack, handleCreate);

  // Configuration du breadcrumb
  const breadcrumbItems = [
    { label: 'Dashboard', href: '/dashboard' },
    { label: 'Références Clients' }
  ];
</script>

<svelte:head>
  <title>Références Clients - Churros Machine</title>
</svelte:head>

<PageHeader 
  title="Références clients"
  subtitle="Gérez vos références clients et témoignages de réussite"
  {actions}
  {breadcrumbItems}
/>
<main>
  <div class="mx-auto max-w-7xl px-4 py-6 sm:px-6 lg:px-8">
    <!-- Page Content -->
    <div class="mt-2 w-full">
      <CustomerReferencesList
        customerReferences={$customerReferences}
        loading={$customerReferencesLoading}
        error={$customerReferencesError}
        pagination={$customerReferencesPagination}
        on:refresh={handleRefresh}
        on:delete={handleDelete}
        on:pageChange={handlePageChange}
        on:limitChange={handleLimitChange}
      />
    </div>
  </div>
</main>
