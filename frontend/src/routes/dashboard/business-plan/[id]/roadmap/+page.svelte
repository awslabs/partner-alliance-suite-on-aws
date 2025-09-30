<script lang="ts">
  import { onMount } from "svelte";
  import { page } from "$app/stores";
  import { goto } from "$app/navigation";

  import {
    businessPlanStore,
    currentBusinessPlan,
    isLoading,
    businessPlanError,
  } from "$lib/stores/business-plan";
  import RoadmapView from "$lib/components/roadmap/RoadmapView.svelte";
  import { tabDataManager } from "$lib/services/tab-data-manager.service";
  import Icon from "$lib/components/ui/Icon.svelte";
  import PageHeader from "$lib/components/ui/PageHeader.svelte";
  import { createDetailActions } from "$lib/components/ui/ActionBar/contexts";
  import type { ActionConfig, ExtraActionConfig } from "$lib/components/ui/ActionBar/types";
  import BusinessPlanNavigation from "$lib/components/domains/business-plan/BusinessPlanNavigation.svelte";
  import { logger } from "$lib/utils/logger";
  import { _ } from "$lib/i18n";
  import type { RoadmapConfig } from "$lib/types/solution-matrix";

  // Get the business plan ID from the URL
  $: businessPlanId = $page.params.id;

  // State management
  let roadmap: RoadmapConfig | null = null;
  let roadmapLoading = false;
  let roadmapError: string | null = null;
  let deleteLoading = false;

  // Generate quarter options and years for the roadmap view
  $: quarterOptions = roadmap ? generateQuarterOptions(roadmap.startQuarter, roadmap.endQuarter) : [];
  $: years = roadmap ? generateYears(roadmap.startQuarter, roadmap.endQuarter) : [];
  $: quartersByYear = roadmap ? generateQuartersByYear(roadmap.startQuarter, roadmap.endQuarter) : {};

  onMount(() => {
    if (businessPlanId) {
      businessPlanStore.loadBusinessPlan(businessPlanId);
      loadRoadmapData();
    }
  });

  // Load Roadmap data
  const loadRoadmapData = async () => {
    if (!businessPlanId) return;
    
    roadmapLoading = true;
    roadmapError = null;
    
    try {
      roadmap = await tabDataManager.getRoadmapData(businessPlanId);
    } catch (error) {
      roadmapError = error instanceof Error ? error.message : 'Erreur lors du chargement de la roadmap';
      logger.error('Erreur chargement roadmap:', error);
    } finally {
      roadmapLoading = false;
    }
  };



  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString("fr-FR");
  };

  const handleDelete = async () => {
    if (!$currentBusinessPlan || deleteLoading) return;

    const confirmed = confirm($_("domains.businessPlan.messages.deleteConfirm"));

    if (confirmed) {
      deleteLoading = true;
      try {
        await businessPlanStore.deleteBusinessPlan($currentBusinessPlan.id);
        goto("/dashboard/business-plan");
      } catch (error) {
        logger.error($_("domains.businessPlan.errors.deletingError"), error);
        alert($_("common.messages.deleteError"));
      } finally {
        deleteLoading = false;
      }
    }
  };

  // Action handlers for PageHeader
  const handleBack = () => {
    goto("/dashboard/business-plan");
  };

  const handleEdit = () => {
    if ($currentBusinessPlan) {
      goto(`/dashboard/business-plan/${$currentBusinessPlan.id}/edit`);
    }
  };

  // Fonctions pour les actions roadmap
  const handleCreateRoadmap = () => {
    if (businessPlanId) {
      goto(`/dashboard/matrix/${businessPlanId}/roadmap/create?returnTo=business-plan&tab=roadmap`);
    }
  };

  const handleEditRoadmap = () => {
    if (roadmap && businessPlanId) {
      goto(`/dashboard/business-plan/${businessPlanId}/roadmap/edit?returnTo=business-plan&tab=roadmap`);
    }
  };

  const handleDeleteRoadmap = async () => {
    if (!roadmap) return;
    
    const confirmed = confirm(`Êtes-vous sûr de vouloir supprimer la roadmap ?`);
    if (confirmed) {
      try {
        // TODO: Implement roadmap deletion service
        await loadRoadmapData();
      } catch (error) {
        logger.error('Erreur suppression roadmap:', error);
        alert($_("common.messages.deleteError"));
      }
    }
  };

  // State for export
  let exportLoading = false;

  const handleRoadmapExport = async () => {
    if (!roadmap || exportLoading) return;

    try {
      exportLoading = true;
      logger.info('Début export PPTX roadmap');

      // TODO: Implement roadmap PPTX export service
      // const blob = await RoadmapService.exportToPptx(roadmap);
      
      // Temporary simulation
      await new Promise(resolve => setTimeout(resolve, 2000));
      
      logger.info('Roadmap PPTX export completed');
      alert('Roadmap PPTX export completed (service implementation pending)');

    } catch (error: any) {
      logger.error('Erreur export PPTX roadmap', error);
      alert(`Erreur lors de l'export PPTX : ${error.message || 'Erreur inconnue'}`);
    } finally {
      exportLoading = false;
    }
  };

  // Create actions for PageHeader
  $: headerActions = $currentBusinessPlan
    ? createDetailActions(handleBack, handleEdit, handleDelete, { deleteLoading })
    : [];

  // Roadmap actions
  $: roadmapActions = roadmap ? [
    {
      type: 'delete',
      tooltip: $_('domains.roadmap.actions.deleteRoadmap'),
      onClick: handleDeleteRoadmap,
      ariaLabel: $_('domains.roadmap.actions.deleteRoadmap'),
      testId: 'roadmap-delete-action'
    },
    {
      type: 'edit',
      tooltip: $_('domains.roadmap.actions.editRoadmap'),
      onClick: handleEditRoadmap,
      ariaLabel: $_('domains.roadmap.actions.editRoadmap'),
      testId: 'roadmap-edit-action'
    }
  ] as ActionConfig[] : [];

  // Roadmap extra actions for export
  $: roadmapExtraActions = roadmap ? [
    {
      icon: 'download',
      tooltip: $_("domains.roadmap.actions.exportRoadmap"),
      onClick: handleRoadmapExport,
      loading: exportLoading,
      colorClass: 'text-blue-500',
      hoverClass: 'hover:bg-blue-50 hover:text-blue-600',
      ariaLabel: $_("domains.roadmap.actions.exportRoadmap"),
      testId: 'roadmap-export-action'
    }
  ] as ExtraActionConfig[] : [];

  // Breadcrumb configuration
  $: breadcrumbItems = [
    { label: $_("navigation.breadcrumbs.dashboard"), href: "/dashboard" },
    { label: $_("domains.businessPlan.title"), href: "/dashboard/business-plan" },
    {
      label: $currentBusinessPlan ? $currentBusinessPlan.title : $_("navigation.breadcrumbs.detail"),
      href: $currentBusinessPlan ? `/dashboard/business-plan/${$currentBusinessPlan.id}` : undefined,
    },
    { label: $_("domains.solutionMatrix.roadmap.title") },
  ];

  // Helper functions
  function generateQuarterOptions(startQuarter: string, endQuarter: string): string[] {
    const quarters = [];
    const startYear = parseInt(startQuarter.split(' ')[1]);
    const startQ = parseInt(startQuarter.split(' ')[0].substring(1));
    const endYear = parseInt(endQuarter.split(' ')[1]);
    const endQ = parseInt(endQuarter.split(' ')[0].substring(1));

    for (let year = startYear; year <= endYear; year++) {
      const startQuarterForYear = year === startYear ? startQ : 1;
      const endQuarterForYear = year === endYear ? endQ : 4;
      
      for (let q = startQuarterForYear; q <= endQuarterForYear; q++) {
        quarters.push(`Q${q} ${year}`);
      }
    }
    
    return quarters;
  }

  function generateYears(startQuarter: string, endQuarter: string): string[] {
    const startYear = parseInt(startQuarter.split(' ')[1]);
    const endYear = parseInt(endQuarter.split(' ')[1]);
    const years = [];
    
    for (let year = startYear; year <= endYear; year++) {
      years.push(year.toString());
    }
    
    return years;
  }

  function generateQuartersByYear(startQuarter: string, endQuarter: string): { [year: string]: string[] } {
    const quartersByYear: { [year: string]: string[] } = {};
    const startYear = parseInt(startQuarter.split(' ')[1]);
    const startQ = parseInt(startQuarter.split(' ')[0].substring(1));
    const endYear = parseInt(endQuarter.split(' ')[1]);
    const endQ = parseInt(endQuarter.split(' ')[0].substring(1));

    for (let year = startYear; year <= endYear; year++) {
      const startQuarterForYear = year === startYear ? startQ : 1;
      const endQuarterForYear = year === endYear ? endQ : 4;
      const quartersForYear = [];
      
      for (let q = startQuarterForYear; q <= endQuarterForYear; q++) {
        quartersForYear.push(`Q${q} ${year}`);
      }
      
      quartersByYear[year.toString()] = quartersForYear;
    }
    
    return quartersByYear;
  }
</script>

<svelte:head>
  <title>
    Roadmap - {$currentBusinessPlan ? $currentBusinessPlan.title : $_("domains.businessPlan.title")} - Partner Alliance Suite on AWS
  </title>
</svelte:head>

<PageHeader
  title={$currentBusinessPlan ? $currentBusinessPlan.title : $_("domains.businessPlan.title")}
  subtitle={$currentBusinessPlan ? `Roadmap • Date: ${formatDate($currentBusinessPlan.date)}` : undefined}
  actions={roadmapActions}
  extraActions={roadmapExtraActions}
  {breadcrumbItems}
/>

{#if $isLoading}
  <div class="flex flex-col items-center justify-center min-h-96">
    <span class="loading loading-spinner loading-lg"></span>
    <p class="mt-4 text-base-content/70">
      {$_("domains.businessPlan.messages.loadingPlans")}
    </p>
  </div>
{:else if $businessPlanError}
  <div class="alert alert-error max-w-2xl mx-auto mt-8">
    <Icon name="error" size="lg" />
    <div>
      <h3 class="font-bold">{$_("common.messages.serverError")}</h3>
      <div class="text-xs">{$businessPlanError}</div>
    </div>
  </div>
{:else if $currentBusinessPlan}
  <main class="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
    <BusinessPlanNavigation {businessPlanId} activeSection="roadmap" businessPlan={$currentBusinessPlan} />

    <div class="mt-8">
      <div class="card bg-base-100 shadow">
        <div class="card-body">
          {#if roadmapLoading}
            <div class="flex justify-center items-center min-h-64">
              <div class="text-center py-8 text-base-content/70">
                <div class="loading loading-spinner loading-lg mb-4"></div>
                <p>{$_("domains.roadmap.messages.loadingRoadmap")}</p>
              </div>
            </div>
          {:else if roadmapError}
            <div class="alert alert-error">
              <Icon name="error" size="lg" />
              <div>
                <h3 class="font-bold">{$_("domains.solutionMatrix.messages.errorLoading")}</h3>
                <div class="text-xs">{roadmapError}</div>
              </div>
              <button class="btn btn-sm btn-outline" on:click={loadRoadmapData}>{$_("domains.solutionMatrix.actions.retry")}</button>
            </div>
          {:else if roadmap}
            <div class="w-full">
              <div class="flex justify-between items-center mb-4">
                <div>
                  <h3 class="text-lg font-semibold">{$_('domains.solutionMatrix.roadmap.title')}</h3>
                  <p class="text-sm text-base-content/70">
                    {$_("domains.roadmap.title.planificationDesInitiatives")} • {roadmap.startQuarter} - {roadmap.endQuarter}
                  </p>
                </div>
              </div>
              <RoadmapView {roadmap} readonly={true} {quarterOptions} {years} {quartersByYear} />
            </div>
          {:else}
            <div class="hero min-h-64">
              <div class="hero-content text-center">
                <div class="max-w-md">
                  <Icon name="calendar" size="xl" className="mx-auto text-base-content/30 mb-4" />
                  <h4 class="text-lg font-bold">{$_("domains.roadmap.messages.noRoadmap")}</h4>
                  <p class="py-4 text-base-content/70 text-sm">
                    {$_("domains.roadmap.messages.createRoadmapDescription")}
                  </p>
                  <button class="btn btn-primary mt-4" on:click={handleCreateRoadmap}>
                    <Icon name="plus" size="sm" />
                    {$_("domains.roadmap.actions.createRoadmap")}
                  </button>
                </div>
              </div>
            </div>
          {/if}
        </div>
      </div>
    </div>
  </main>
{:else}
  <div class="alert alert-warning max-w-2xl mx-auto mt-8">
    <Icon name="error" size="lg" />
    <div>
      <h3 class="font-bold">{$_("common.states.notFound")}</h3>
      <div class="text-xs">Le Business Plan demandé n'existe pas ou a été supprimé.</div>
    </div>
  </div>
{/if}