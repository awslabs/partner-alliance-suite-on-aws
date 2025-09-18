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
  import { _ } from '$lib/i18n';
  import { $t as t } from '$lib/utils/temp-i18n';

  onMount(() => {
    // Charger les Business Plans avec pagination et completion
    businessPlanStore.loadBusinessPlans({ page: 1, limit: 10, includeCompletion: true });
  });



  const handleDelete = async (event: CustomEvent<{ id: string }>) => {
    const { id } = event.detail;
    try {
      await businessPlanStore.deleteBusinessPlan(id);
      // Recharger la liste après suppression
      businessPlanStore.loadBusinessPlans({ page: 1, limit: 10, includeCompletion: true });
    } catch (error) {
      logger.error(t('states.erreurLorsDeLaSuppression'), error);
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

  // Declare variables first
  let actions: any[] = [];

  // Configuration des actions pour le contexte liste
  $: actions = createListActions(handleBack, handleCreate);



  // Auto-generated variable declarations to fix TypeScript errors
  let loading: boolean = false;
  let error: string | null = null;
  let pagination: any = { page: 1, limit: 10, total: 0, totalPages: 0, hasNext: false, hasPrevious: false };
</script>

<svelte:head>
  <title>{$_('domains.businessPlan.title')} - Partner Alliance Suite on AWS</title>
</svelte:head>

<PageHeader
  title={$_('domains.businessPlan.title')}
  subtitle={t('domains.organisezVosAnalysesStrategiquesParProjetOuPeriodeAvecDesBusinessPlansStructures')}
  {actions}
  breadcrumbItems={[
    { label: $_('navigation.breadcrumbs.dashboard'), href: '/dashboard' },
    { label: $_('navigation.plan.businessPlans') }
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
        on:delete={handleDelete}
        on:pageChange={handlePageChange}
        on:limitChange={handleLimitChange}
      />
    </div>
  </div>
</main>

