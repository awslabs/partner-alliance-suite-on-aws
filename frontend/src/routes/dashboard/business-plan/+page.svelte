<script lang="ts">
  import { onMount } from 'svelte';
  import { goto } from '$app/navigation';
  import BusinessPlanList from '$lib/components/domains/business-plan/BusinessPlanList.svelte';
  import PageHeader from '$lib/components/ui/PageHeader.svelte';
  import { createListActions } from '$lib/components/ui/ActionBar/contexts';
  import { 
    businessPlanStore, 
    businessPlans, 
    businessPlansWithCompletion,
    isLoading, 
    businessPlanError, 
    businessPlanPagination 
  } from '$lib/stores/business-plan';
  import { logger } from "$lib/utils/logger";

  onMount(() => {
    // Charger les Business Plans avec pagination et completion
    businessPlanStore.loadBusinessPlans({ page: 1, limit: 10, includeCompletion: true });
  });

  const handleRefresh = () => {
    businessPlanStore.loadBusinessPlans({ page: 1, limit: 10, includeCompletion: true });
  };

  const handleDelete = async (event: CustomEvent<{ id: string }>) => {
    const { id } = event.detail;
    try {
      await businessPlanStore.deleteBusinessPlan(id);
      // Recharger la liste après suppression
      handleRefresh();
    } catch (error) {
      logger.error("Erreur lors de la suppression:", error);
    }
  };

  const handlePageChange = async (event: CustomEvent<{ page: number }>) => {
    const { page } = event.detail;
    await businessPlanStore.loadBusinessPlans({
      page,
      limit: $businessPlanPagination.limit,
      includeCompletion: true
    });
  };

  const handleLimitChange = async (event: CustomEvent<{ limit: number }>) => {
    const { limit } = event.detail;
    await businessPlanStore.loadBusinessPlans({
      page: 1,
      limit,
      includeCompletion: true
    });
  };

  const handleSearch = async (event: CustomEvent<{ query: string }>) => {
    const { query } = event.detail;
    await businessPlanStore.loadBusinessPlans({ 
      page: 1, 
      limit: $businessPlanPagination.limit,
      search: query 
    });
  };

  const handleCreate = () => {
    goto('/dashboard/business-plan/create');
  };

  const handleBack = () => {
    goto('/dashboard');
  };

  // Configuration des actions pour le contexte liste
  $: actions = createListActions(handleBack, handleCreate);
</script>

<svelte:head>
  <title>Business Plans - Churros Machine</title>
</svelte:head>

<PageHeader
  title="Business Plans"
  subtitle="Organisez vos analyses stratégiques par projet ou période avec des Business Plans structurés"
  {actions}
  breadcrumbItems={[
    { label: 'Dashboard', href: '/dashboard' },
    { label: 'Business Plans' }
  ]}
/>

<main>
  <div class="mx-auto max-w-7xl px-4 py-6 sm:px-6 lg:px-8">
    <!-- Page Content -->
    <div class="mt-2 w-full">
      <BusinessPlanList
        businessPlans={$businessPlans}
        businessPlansWithCompletion={$businessPlansWithCompletion}
        showCompletion={true}
        loading={$isLoading}
        error={$businessPlanError}
        pagination={$businessPlanPagination}
        on:refresh={handleRefresh}
        on:delete={handleDelete}
        on:pageChange={handlePageChange}
        on:limitChange={handleLimitChange}
      />
    </div>
  </div>
</main>

