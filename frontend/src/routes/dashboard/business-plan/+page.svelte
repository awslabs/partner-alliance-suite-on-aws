<script lang="ts">
  import { onMount } from 'svelte';
  import { goto } from '$app/navigation';
  import BusinessPlanList from '$lib/components/domains/business-plan/BusinessPlanList.svelte';
  import BusinessPlanCreateModal from '$lib/components/domains/business-plan/BusinessPlanCreateModal.svelte';
  import { 
    businessPlanStore, 
    businessPlans, 
    businessPlansWithCompletion,
    isLoading, 
    businessPlanError, 
    businessPlanPagination 
  } from '$lib/stores/business-plan';

  let showCreateModal = false;
  let isCreating = false;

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
      console.error('Erreur lors de la suppression:', error);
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
    showCreateModal = true;
  };

  const handleCreateSubmit = async (event: CustomEvent<{ title: string; date: string }>) => {
    const { title, date } = event.detail;
    isCreating = true;
    
    try {
      const newBusinessPlan = await businessPlanStore.createBusinessPlan({ title, date });
      showCreateModal = false;
      isCreating = false;
      
      // Rediriger vers la page de détails du nouveau Business Plan
      goto(`/dashboard/business-plan/${newBusinessPlan.id}`);
    } catch (error) {
      console.error('Erreur lors de la création:', error);
      isCreating = false;
    }
  };

  const handleCreateCancel = () => {
    showCreateModal = false;
    isCreating = false;
  };
</script>

<svelte:head>
  <title>Business Plans - Churros Machine</title>
</svelte:head>

<header class="bg-white shadow-sm">
  <div class="mx-auto max-w-7xl px-4 py-6 sm:px-6 lg:px-8">
    <div class="breadcrumbs text-sm">
      <ul>
        <li><a href="/dashboard">Dashboard</a></li>
        <li>Business Plans</li>
      </ul>
    </div>
    <h1 class="text-3xl font-bold tracking-tight text-gray-900">
      Business Plans
    </h1>
    <h2 class="text-lg text-base-content/70 mt-2">
      Organisez vos analyses stratégiques par projet ou période avec des Business Plans structurés
    </h2>
  </div>
</header>

<main>
  <!-- Page Content -->
  <div class="mt-8 w-full">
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
      on:create={handleCreate}
    />
  </div>
</main>

<!-- Modal de création -->
<BusinessPlanCreateModal
  show={showCreateModal}
  loading={isCreating}
  on:create={handleCreateSubmit}
  on:cancel={handleCreateCancel}
/>