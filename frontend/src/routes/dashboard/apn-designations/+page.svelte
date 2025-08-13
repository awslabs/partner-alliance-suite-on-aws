<script lang="ts">
  import { onMount } from "svelte";
  import { goto } from '$app/navigation';
  import type { APNDesignation } from '$lib/types/domains.types';
  import ApnDesignationsList from "$lib/components/domains/apn-designations/ApnDesignationsList.svelte";
  import {
    apnDesignationsStore,
    apnDesignationsActions
  } from "$lib/stores/apn-designations";
  import { logger } from "$lib/utils/logger";

  onMount(async () => {
    logger.debug('Chargement des désignations APN depuis l\'API...');
    
    // Charger les désignations APN depuis l'API
    await apnDesignationsActions.loadApnDesignations();
  });

  // Gestionnaires d'événements
  function handleEdit(event: CustomEvent<{ designation: APNDesignation }>) {
    const { designation } = event.detail;
    goto(`/dashboard/apn-designations/${designation.id}/edit`);
  }

  function handleView(event: CustomEvent<{ designation: APNDesignation }>) {
    const { designation } = event.detail;
    goto(`/dashboard/apn-designations/${designation.id}`);
  }

  function handleRefresh() {
    apnDesignationsActions.loadApnDesignations();
  }

  function handleCreate() {
    goto('/dashboard/apn-designations/create');
  }

  const handlePageChange = async (event: CustomEvent<{ page: number }>) => {
    const { page } = event.detail;
    logger.debug('Changement de page APN', { page });
    await apnDesignationsActions.changePage(page);
  };

  const handleLimitChange = async (event: CustomEvent<{ limit: number }>) => {
    const { limit } = event.detail;
    logger.debug('Changement de limite APN', { limit });
    await apnDesignationsActions.changeLimit(limit);
  };
</script>

<svelte:head>
  <title>Désignations APN - Churros Machine</title>
  <meta name="description" content="Gérez vos désignations AWS Partner Network et certifications" />
</svelte:head>

<header class="bg-white shadow-sm">
  <div class="mx-auto max-w-7xl px-4 py-6 sm:px-6 lg:px-8">
    <div class="breadcrumbs text-sm">
      <ul>
        <li><a href="/dashboard">Dashboard</a></li>
        <li>Désignations APN</li>
      </ul>
    </div>
    <h1 class="text-3xl font-bold tracking-tight text-gray-900">
      Désignations APN
    </h1>
    <h2 class="text-lg text-base-content/70 mt-2">
      Gérez vos certifications et désignations AWS Partner Network
    </h2>
  </div>
</header>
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
      on:refresh={handleRefresh}
      on:pageChange={handlePageChange}
      on:limitChange={handleLimitChange}
    />
  </div>
</main>

