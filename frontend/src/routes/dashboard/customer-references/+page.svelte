<script lang="ts">
  import { onMount } from "svelte";
  import { goto } from '$app/navigation';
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
  import { _ } from '$lib/i18n';
  import { t } from '$lib/utils/temp-i18n';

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

  // Declare variables first
  let actions: any[] = [];
  let breadcrumbItems: any[] = [];

  // Configuration des actions pour le contexte liste
  $: actions = createListActions(handleBack, handleCreate);

  // Configuration du breadcrumb
  $: breadcrumbItems = [
    { label: $_('navigation.breadcrumbs.dashboard'), href: '/dashboard' },
    { label: $_('navigation.portfolio.customerReferences') }
  ];



  // Auto-generated variable declarations to fix TypeScript errors
  let loading: boolean = false;
  let error: string | null = null;
  let pagination: any = { page: 1, limit: 10, total: 0, totalPages: 0, hasNext: false, hasPrevious: false };
</script>

<svelte:head>
  <title>{$_('domains.customerReferences.title')} - Partner Alliance Suite on AWS</title>
</svelte:head>

<PageHeader 
  title={$_('domains.customerReferences.title')}
  subtitle={$_('domains.customerReferences.detail.subtitle')}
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
        on:delete={handleDelete}
        on:pageChange={handlePageChange}
        on:limitChange={handleLimitChange}
      />
    </div>
  </div>
</main>
