<script lang="ts">
  import { onMount } from "svelte";
  import { goto } from '$app/navigation';
  import type { APNDesignation } from '$lib/types/domains.types';
  import ApnDesignationsList from "$lib/components/domains/apn-designations/ApnDesignationsList.svelte";
  import PageHeader from '$lib/components/ui/PageHeader.svelte';
  import { createListActions } from '$lib/components/ui/ActionBar/contexts';
  import {
    apnDesignationsStore,
    apnDesignationsActions
  } from "$lib/stores/apn-designations";
  import { logger } from "$lib/utils/logger";
  import { _, t } from '$lib/i18n';

  onMount(async () => {
    logger.debug($_("domains.apnDesignations.general.chargementDesDSignationsAp"));
    
    // Charger les désignations APN depuis l'API
    await apnDesignationsActions.loadApnDesignations();
  });

  // Gestionnaires d'événements
  function handleEdit(event: CustomEvent): void {
    const { designation } = event.detail;
    goto(`/dashboard/apn-designations/${designation.id}/edit`);
  }

  function handleView(event: CustomEvent): void {
    const { designation } = event.detail;
    goto(`/dashboard/apn-designations/${designation.id}`);
  }



  const handleCreate = () => {
    goto('/dashboard/apn-designations/create');
  };

  const handleBack = () => {
    goto('/dashboard');
  };

  // Declare variables first
  let actions: any[] = [];

  // Configuration des actions pour le contexte liste
  $: actions = createListActions(handleBack, handleCreate);

  const handlePageChange = async (event: CustomEvent<{ page: number }>) => {
    const { page } = event.detail;
    logger.debug($_("domains.apnDesignations.general.changementDePageApn"), { page });
    await apnDesignationsActions.changePage(page);
  };

  const handleLimitChange = async (event: CustomEvent<{ limit: number }>) => {
    const { limit } = event.detail;
    logger.debug($_("domains.apnDesignations.general.changementDeLimiteApn"), { limit });
    await apnDesignationsActions.changeLimit(limit);
  };



  // Auto-generated variable declarations to fix TypeScript errors
  let designation: any = null;
  let pagination: any = { page: 1, limit: 10, total: 0, totalPages: 0, hasNext: false, hasPrevious: false };
</script>

<svelte:head>
  <title>{$_('domains.apnDesignations.title')} - Partner Alliance Suite on AWS</title>
  <meta name="description" content={$_('domains.apnDesignations.detail.subtitle')} />
</svelte:head>

<PageHeader
  title={$_('domains.apnDesignations.title')}
  subtitle={$_('domains.apnDesignations.detail.subtitle')}
  {actions}
  breadcrumbItems={[
    { label: $_('navigation.breadcrumbs.dashboard'), href: '/dashboard' },
    { label: $_('domains.apnDesignations.title') }
  ]}
/>
<main>
  <div class="mx-auto max-w-7xl px-4 py-6 sm:px-6 lg:px-8">


    <!-- Liste des désignations -->
    <ApnDesignationsList
      pagination={{
        page: $apnDesignationsStore.pagination.page,
        limit: $apnDesignationsStore.pagination.limit,
        total: $apnDesignationsStore.pagination.total,
        totalPages: $apnDesignationsStore.pagination.totalPages,
        hasNext: $apnDesignationsStore.pagination.page * $apnDesignationsStore.pagination.limit < $apnDesignationsStore.pagination.total,
        hasPrevious: $apnDesignationsStore.pagination.page > 1
      }}
      on:edit={handleEdit}
      on:view={handleView}
      on:pageChange={handlePageChange}
      on:limitChange={handleLimitChange}
    />
  </div>
</main>

