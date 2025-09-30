<script lang="ts">
  import { onMount } from "svelte";
  import { page } from "$app/stores";
  import { goto } from "$app/navigation";

  import BusinessPlanTabs from "$lib/components/domains/business-plan/BusinessPlanTabs.svelte";
  import { NarrativeBlock } from "$lib/components/narrative";
  import {
    businessPlanStore,
    currentBusinessPlan,
    isLoading,
    businessPlanError,
  } from "$lib/stores/business-plan";
  import {
    tabNavigationStore,
    type TabType,
  } from "$lib/stores/tab-navigation.store";

  import { useTabPersistence, useBreadcrumb } from "$lib/hooks/useNavigation";
  import Icon from "$lib/components/ui/Icon.svelte";
  import PageHeader from "$lib/components/ui/PageHeader.svelte";
  import { createDetailActions } from "$lib/components/ui/ActionBar/contexts";
  import { logger } from "$lib/utils/logger";
  import { _ } from "$lib/i18n";

  // Get the business plan ID from the URL
  $: businessPlanId = $page.params.id;

  // Get the active tab from store, initialize from URL on first load
  $: activeTab = $tabNavigationStore.activeTab;

  // Declare variables first
  let breadcrumbItems: any[] = [];

  // Navigation hooks
  $: ({ navigateToEdit } = useTabPersistence(businessPlanId || ""));
  $: ({ breadcrumbItems } = useBreadcrumb(
    $currentBusinessPlan?.title || "",
    activeTab,
  ));

  // State for action loading
  let deleteLoading: boolean = false;

  onMount(() => {
    if (businessPlanId) {
      // Initialiser le store avec l'onglet depuis l'URL
      const urlTab = ($page.url.searchParams.get("tab") as TabType) || "swot";
      tabNavigationStore.initialize(businessPlanId, urlTab);

      // Charger les données du business plan
      businessPlanStore.loadBusinessPlan(businessPlanId);
    }
  });

  const handleTabChange = (
    event: CustomEvent<{ tab: "swot" | "matrix" | "roadmap" }>,
  ) => {
    const { tab } = event.detail;

    // Mise à jour instantanée via le store - pas de navigation
    tabNavigationStore.setActiveTab(tab);
  };

  const handleCreateSwot = () => {
    if (businessPlanId) {
      navigateToEdit("swot", "swot");
    }
  };

  const handleEditSwot = () => {
    if (businessPlanId) {
      navigateToEdit("swot", "swot");
    }
  };

  const handleCreateMatrix = () => {
    if (businessPlanId) {
      navigateToEdit("matrix", "matrix");
    }
  };

  const handleEditMatrix = () => {
    if (businessPlanId) {
      navigateToEdit("matrix", "matrix");
    }
  };

  const handleCreateRoadmap = () => {
    if (businessPlanId) {
      navigateToEdit("roadmap", "roadmap");
    }
  };

  const handleEditRoadmap = () => {
    if (businessPlanId) {
      navigateToEdit("roadmap", "roadmap");
    }
  };

  // Vérifier si tous les éléments sont complétés pour activer le narrative
  $: canGenerateNarrative =
    $currentBusinessPlan?.hasSwot &&
    $currentBusinessPlan?.hasMatrix &&
    $currentBusinessPlan?.hasRoadmap;

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString("fr-FR");
  };

  const handleDelete = async () => {
    if (!$currentBusinessPlan || deleteLoading) return;

    // Enhanced confirmation dialog as per requirements
    const confirmed = confirm(
      $_("domains.businessPlan.messages.deleteConfirm"),
    );

    if (confirmed) {
      deleteLoading = true;
      try {
        await businessPlanStore.deleteBusinessPlan($currentBusinessPlan.id);
        // Navigate back to list after successful deletion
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

  // Create actions for PageHeader
  $: headerActions = $currentBusinessPlan
    ? createDetailActions(handleBack, handleEdit, handleDelete, {
        deleteLoading,
      })
    : [];
</script>

<svelte:head>
  <title>
    {$currentBusinessPlan
      ? $currentBusinessPlan.title
      : $_("domains.businessPlan.title")} - Partner Alliance Suite on AWS
  </title>
</svelte:head>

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
    <div class="mt-4">
      <button
        class="btn btn-sm btn-outline"
        on:click={() => goto("/dashboard/business-plan")}
        aria-label="Action"
      >
        <Icon name="arrow-left" size="sm" />
        {$_("common.actions.back")}
      </button>
    </div>
  </div>
{:else if $currentBusinessPlan}
  <!-- Header with standardized ActionBar -->
  <PageHeader
    title={$currentBusinessPlan.title}
    subtitle={`Date: ${formatDate($currentBusinessPlan.date)} • Créé le ${formatDate($currentBusinessPlan.createdAt)}`}
    actions={headerActions}
    {breadcrumbItems}
  />

  <main class="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
    <!-- Tabs Section - Style Dashboard Optimisé -->
    <div class="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8">
      <!-- SWOT Card -->
      <div
        class="card bg-base-100 shadow hover:shadow-lg transition-all duration-150 cursor-pointer {activeTab ===
        'swot'
          ? 'ring-2 ring-primary'
          : ''}"
        on:click={() => tabNavigationStore.setActiveTab("swot")}
        on:keydown={(e: any) =>
          (e.key === "Enter" || e.key === " ") &&
          tabNavigationStore.setActiveTab("swot")}
        role="button"
        tabindex="0"
      >
        <div class="card-body py-6">
          <!-- Titre avec icône et coche -->
          <h3 class="card-title text-lg mb-3 flex items-center gap-2">
            <Icon name="swot" size="sm" className="text-primary" />
            Analyse SWOT
            {#if $currentBusinessPlan.hasSwot}
              <Icon name="check-fill" size="sm" className="text-success" />
            {/if}
          </h3>

          <!-- Description -->
          <p class="text-base-content/70 text-sm leading-relaxed">
            Analysez les forces, faiblesses, opportunités et menaces de votre
            projet
          </p>
        </div>
      </div>

      <!-- Matrix Card -->
      <div
        class="card bg-base-100 shadow hover:shadow-lg transition-all duration-150 cursor-pointer {activeTab ===
        'matrix'
          ? 'ring-2 ring-secondary'
          : ''}"
        on:click={() => tabNavigationStore.setActiveTab("matrix")}
        on:keydown={(e: any) =>
          (e.key === "Enter" || e.key === " ") &&
          tabNavigationStore.setActiveTab("matrix")}
        role="button"
        tabindex="0"
      >
        <div class="card-body py-6">
          <!-- Titre avec icône et coche -->
          <h3 class="card-title text-lg mb-3 flex items-center gap-2">
            <Icon name="grid" size="sm" className="text-secondary" />
            Matrice de Solutions
            {#if $currentBusinessPlan.hasMatrix}
              <Icon name="check-fill" size="sm" className="text-success" />
            {/if}
          </h3>

          <!-- Description -->
          <p class="text-base-content/70 text-sm leading-relaxed">
            Définissez votre matrice de solutions et positionnement
            concurrentiel
          </p>
        </div>
      </div>

      <!-- Roadmap Card -->
      <div
        class="card bg-base-100 shadow hover:shadow-lg transition-all duration-150 cursor-pointer {activeTab ===
        'roadmap'
          ? 'ring-2 ring-accent'
          : ''}"
        on:click={() => tabNavigationStore.setActiveTab("roadmap")}
        on:keydown={(e: any) =>
          (e.key === "Enter" || e.key === " ") &&
          tabNavigationStore.setActiveTab("roadmap")}
        role="button"
        tabindex="0"
      >
        <div class="card-body py-6">
          <!-- Titre avec icône et coche -->
          <h3 class="card-title text-lg mb-3 flex items-center gap-2">
            <Icon name="calendar" size="sm" className="text-accent" />
            Roadmap
            {#if $currentBusinessPlan.hasRoadmap}
              <Icon name="check-fill" size="sm" className="text-success" />
            {/if}
          </h3>

          <!-- Description -->
          <p class="text-base-content/70 text-sm leading-relaxed">
            Planifiez votre feuille de route avec les étapes clés et échéances
          </p>
        </div>
      </div>
    </div>

    <!-- Tab Content - Optimisé pour éviter les re-rendus -->
    <div class="mb-8">
      <div class="card bg-base-100 shadow">
        <div class="card-body">
          {#key `${businessPlanId}-${activeTab}`}
            <BusinessPlanTabs
              businessPlan={$currentBusinessPlan}
              on:tabChange={handleTabChange}
              on:createSwot={handleCreateSwot}
              on:editSwot={handleEditSwot}
              on:createMatrix={handleCreateMatrix}
              on:editMatrix={handleEditMatrix}
              on:createRoadmap={handleCreateRoadmap}
              on:editRoadmap={handleEditRoadmap}
            />
          {/key}
        </div>
      </div>
    </div>

    <!-- Narrative Section - Intégration complète du NarrativeBlock -->
    {#if canGenerateNarrative}
      <NarrativeBlock
        sourceType="business-plan"
        sourceId={$currentBusinessPlan.id}
        sourceName={$currentBusinessPlan.title}
        roadmapData={($currentBusinessPlan as any).roadmap || null}
        onNarrativeGenerated={(narrative: any) => {
          logger.debug($_("domains.businessPlan.messages.narrativeGenerated"), {
            narrative,
          });
        }}
      />
    {:else}
      <div class="card bg-base-100 shadow">
        <div class="card-body">
          <div class="flex items-center justify-between mb-4">
            <div>
              <h2 class="text-xl font-semibold flex items-center">
                <Icon name="document" size="md" className="mr-2" />
                Narrative Stratégique
              </h2>
              <p class="text-base-content/70 text-sm mt-1">
                Document de synthèse généré à partir de vos analyses
              </p>
            </div>
          </div>

          <div class="hero min-h-48">
            <div class="hero-content text-center">
              <div class="max-w-md">
                <Icon
                  name="document"
                  size="xl"
                  className="mx-auto text-base-content/30 mb-4"
                />
                <h4 class="text-lg font-bold">Narrative non disponible</h4>
                <div
                  class="alert bg-gray-50 border-gray-200 text-gray-700 mt-4 mb-4"
                >
                  <Icon name="lightbulb" size="sm" />
                  <div class="text-sm">
                    <strong
                      >J'ai besoin de plus de données pour générer un narrative
                      de qualité !</strong
                    >
                    <ul class="list-disc list-inside mt-2">
                      {#if !$currentBusinessPlan?.hasSwot}<li>
                          Analyse SWOT
                        </li>{/if}
                      {#if !$currentBusinessPlan?.hasMatrix}<li>
                          Matrice de Solutions
                        </li>{/if}
                      {#if !$currentBusinessPlan?.hasRoadmap}<li>
                          Roadmap
                        </li>{/if}
                    </ul>
                  </div>
                </div>
                <p class="py-4 text-base-content/70 text-sm">
                  Complétez d'abord tous les éléments requis pour accéder aux
                  fonctionnalités de narrative.
                </p>
              </div>
            </div>
          </div>
        </div>
      </div>
    {/if}
  </main>
{:else}
  <div class="alert alert-warning max-w-2xl mx-auto mt-8">
    <Icon name="error" size="lg" />
    <div>
      <h3 class="font-bold">{$_("common.states.notFound")}</h3>
      <div class="text-xs">
        Le Business Plan demandé n'existe pas ou a été supprimé.
      </div>
    </div>
    <div class="mt-4">
      <button
        class="btn btn-sm btn-outline"
        on:click={() => goto("/dashboard/business-plan")}
        aria-label="Action"
      >
        <Icon name="arrow-left" size="sm" />
        {$_("common.actions.back")}
      </button>
    </div>
  </div>
{/if}
