<script lang="ts">
  import { createEventDispatcher, onMount, onDestroy } from "svelte";
  import type { BusinessPlanWithRelations } from "$lib/types/business-plan";
  import type {
    SolutionMatrix,
    RoadmapConfig,
  } from "$lib/types/solution-matrix";
  import type { SwotItem } from "$lib/types/domains.types";
  import Icon from "$lib/components/ui/Icon.svelte";
  import SwotDisplay from "./SwotDisplay.svelte";
  import MatrixTabWrapper from "./MatrixTabWrapper.svelte";
  import RoadmapTabWrapper from "./RoadmapTabWrapper.svelte";
  import { tabDataManager } from "$lib/services/tab-data-manager.service";
  import { NavigationContextService } from "$lib/services/navigation-context.service";
  import { goto } from "$app/navigation";

  // Props
  export let businessPlan: BusinessPlanWithRelations;
  export let activeTab: "swot" | "matrix" | "roadmap" = "swot";

  // Events
  const dispatch = createEventDispatcher<{
    tabChange: { tab: "swot" | "matrix" | "roadmap" };
    createSwot: void;
    editSwot: void;
    deleteSwot: void;
  }>();

  // State for tab data
  interface TabState {
    loading: boolean;
    error?: string;
    data?: any;
  }

  let tabStates: {
    matrix: TabState;
    roadmap: TabState;
    swot: TabState;
  } = {
    matrix: { loading: false },
    roadmap: { loading: false },
    swot: { loading: false },
  };

  // Data storage
  let matrixData: SolutionMatrix | null = null;
  let roadmapData: RoadmapConfig | null = null;
  let swotData: SwotItem[] = [];

  // Debounce timer for rapid tab changes
  let debounceTimer: NodeJS.Timeout | null = null;

  // Helper function to debounce tab data loading
  const debouncedLoadTabData = (
    tabId: "swot" | "matrix" | "roadmap",
    delay: number = 300,
  ) => {
    if (debounceTimer) {
      clearTimeout(debounceTimer);
    }

    debounceTimer = setTimeout(() => {
      loadTabData(tabId);
    }, delay);
  };

  // Check if tab has any data loaded
  const hasTabData = (tabId: "swot" | "matrix" | "roadmap"): boolean => {
    switch (tabId) {
      case "matrix":
        return tabStates.matrix.data !== undefined;
      case "roadmap":
        return tabStates.roadmap.data !== undefined;
      case "swot":
        return tabStates.swot.data !== undefined;
      default:
        return false;
    }
  };

  // Get loading state for a tab
  const isTabLoading = (tabId: "swot" | "matrix" | "roadmap"): boolean => {
    return tabStates[tabId].loading;
  };

  // Get error state for a tab
  const getTabError = (
    tabId: "swot" | "matrix" | "roadmap",
  ): string | undefined => {
    return tabStates[tabId].error;
  };

  const tabs = [
    {
      id: "swot" as const,
      label: "SWOT",
      icon: "swot",
      hasContent: businessPlan.hasSwot,
      description: "Analyse des forces, faiblesses, opportunités et risques",
    },
    {
      id: "matrix" as const,
      label: "Matrice",
      icon: "squares-2x2",
      hasContent: businessPlan.hasMatrix,
      description: "Matrice des solutions croisant gammes et clients",
    },
    {
      id: "roadmap" as const,
      label: "Roadmap",
      icon: "calendar",
      hasContent: businessPlan.hasRoadmap,
      description: "Planification temporelle des initiatives",
    },
  ];

  // Load data when tab changes
  const handleTabClick = async (tabId: "swot" | "matrix" | "roadmap") => {
    dispatch("tabChange", { tab: tabId });

    // Always try to load data when tab is clicked
    await loadTabData(tabId);
  };

  // Load data for a specific tab with lazy loading
  const loadTabData = async (tabId: "swot" | "matrix" | "roadmap") => {
    // Don't reload if data is already loaded and not stale
    if (tabStates[tabId].data !== undefined && !tabStates[tabId].error) {
      return;
    }

    // Set loading state and force reactivity
    tabStates = {
      ...tabStates,
      [tabId]: { ...tabStates[tabId], loading: true, error: undefined },
    };

    try {
      let data;
      switch (tabId) {
        case "matrix":
          data = await tabDataManager.getMatrixData(businessPlan.id);
          matrixData = data;
          break;
        case "roadmap":
          data = await tabDataManager.getRoadmapData(businessPlan.id);
          roadmapData = data;
          break;
        case "swot":
          data = await tabDataManager.getSwotData(businessPlan.id);
          swotData = data;
          break;
      }

      // Update state and force reactivity
      tabStates = {
        ...tabStates,
        [tabId]: { loading: false, data, error: undefined },
      };

      // Force component reactivity by triggering a re-render
      tabStates = tabStates;
    } catch (error) {
      const errorMessage =
        error instanceof Error
          ? error.message
          : "Une erreur inattendue s'est produite";
      console.error(`Error loading ${tabId} data:`, error);

      // Update state and force reactivity
      tabStates = {
        ...tabStates,
        [tabId]: { loading: false, error: errorMessage, data: undefined },
      };
    }
  };

  // Refresh data for a specific tab
  const refreshTabData = async (tabId: "swot" | "matrix" | "roadmap") => {
    // Invalidate cache first
    tabDataManager.invalidateCache(businessPlan.id, tabId);

    // Reset tab state to force reload
    tabStates[tabId] = { loading: false };

    // Clear local data
    switch (tabId) {
      case "matrix":
        matrixData = null;
        break;
      case "roadmap":
        roadmapData = null;
        break;
      case "swot":
        swotData = [];
        break;
    }

    // Reload data
    await loadTabData(tabId);
  };

  // Preload data for non-active tabs in background
  const preloadTabData = async (excludeTab?: "swot" | "matrix" | "roadmap") => {
    const tabsToPreload: ("swot" | "matrix" | "roadmap")[] = [
      "swot",
      "matrix",
      "roadmap",
    ];

    for (const tabId of tabsToPreload) {
      if (tabId === excludeTab) continue;
      if (tabStates[tabId].data !== undefined) continue; // Already loaded

      try {
        // Use the same loadTabData function for consistency
        await loadTabData(tabId);
      } catch (error) {
        // Silently fail preloading - data will be loaded when tab is clicked
        console.warn(`Failed to preload ${tabId} data:`, error);
      }
    }
  };

  // Event handlers for wrapper components
  const handleMatrixCreate = async () => {
    // Create navigation context for matrix creation
    const context = NavigationContextService.createContext(
      businessPlan.id,
      "matrix",
    );
    const createUrl = NavigationContextService.buildCreateUrl(
      "matrix",
      context,
    );

    // Navigate to matrix creation with context
    await goto(createUrl);
  };

  const handleMatrixEdit = async (event: CustomEvent<{ matrixId: string }>) => {
    // Create navigation context for matrix editing
    const context = NavigationContextService.createContext(
      businessPlan.id,
      "matrix",
    );
    const editUrl = NavigationContextService.buildEditUrl(
      "matrix",
      event.detail.matrixId,
      context,
    );

    // Navigate to matrix editing with context
    await goto(editUrl);
  };

  const handleMatrixRefresh = () => {
    refreshTabData("matrix");
  };

  const handleRoadmapCreate = async () => {
    // Create navigation context for roadmap creation
    const context = NavigationContextService.createContext(
      businessPlan.id,
      "roadmap",
    );
    const createUrl = NavigationContextService.buildCreateUrl(
      "roadmap",
      context,
    );

    // Navigate to roadmap creation with context
    await goto(createUrl);
  };

  const handleRoadmapEdit = async () => {
    if (!roadmapData) return;

    // La roadmap est liée à une matrice, il faut trouver l'ID de la matrice
    if (matrixData) {
      const editUrl = `/dashboard/matrix/${matrixData.id}/roadmap/edit?returnTo=business-plan&businessPlanId=${businessPlan.id}&tab=roadmap`;
      await goto(editUrl);
    } else {
      alert('Impossible de modifier la roadmap : matrice non trouvée');
    }
  };

  const handleRoadmapRefresh = () => {
    refreshTabData("roadmap");
  };

  const handleSwotEdit = () => {
    // Pour l'instant, dispatch l'événement comme avant
    // TODO: Créer une vraie page d'édition SWOT si nécessaire
    dispatch("editSwot");
  };

  const handleSwotDelete = () => {
    if (confirm("Êtes-vous sûr de vouloir supprimer cette analyse SWOT ?")) {
      dispatch("deleteSwot");
    }
  };

  const handleMatrixDelete = async (
    event: CustomEvent<{ matrixId: string }>,
  ) => {
    // TODO: Implémenter la suppression de la matrice
    // Après suppression, recharger les données
    await refreshTabData("matrix");
  };

  const handleRoadmapDelete = async () => {
    // TODO: Implémenter la suppression de la roadmap
    // Après suppression, recharger les données
    await refreshTabData("roadmap");
  };

  const handleCreateAction = async (tabId: "swot" | "matrix" | "roadmap") => {
    switch (tabId) {
      case "swot":
        dispatch("createSwot");
        break;
      case "matrix":
        await handleMatrixCreate();
        break;
      case "roadmap":
        await handleRoadmapCreate();
        break;
    }
  };

  const handleEditAction = async (tabId: "swot" | "matrix" | "roadmap") => {
    switch (tabId) {
      case "swot":
        dispatch("editSwot");
        break;
      case "matrix":
        if (matrixData) {
          await handleMatrixEdit({
            detail: { matrixId: matrixData.id },
          } as CustomEvent<{ matrixId: string }>);
        }
        break;
      case "roadmap":
        if (roadmapData) {
          await handleRoadmapEdit();
        }
        break;
    }
  };

  // Preload timer reference
  let preloadTimer: NodeJS.Timeout | null = null;

  // Handle return navigation from edit/create pages
  const handleReturnNavigation = async () => {
    // Check if we're returning from an edit/create page
    const currentUrl = window.location.href;
    const returnContext =
      NavigationContextService.parseReturnContext(currentUrl);

    if (returnContext && returnContext.businessPlanId === businessPlan.id) {
      // We're returning from an edit/create page, refresh the relevant tab data
      await refreshTabData(returnContext.tab);

      // Update active tab if needed
      if (activeTab !== returnContext.tab) {
        dispatch("tabChange", { tab: returnContext.tab });
      }
    }
  };

  // Load initial data when component mounts
  onMount(async () => {

    // Handle return navigation first
    await handleReturnNavigation();

    // Load active tab data first
    await loadTabData(activeTab);

    // Preload other tabs in background after a short delay
    preloadTimer = setTimeout(() => {
      preloadTabData(activeTab);
    }, 1000);
  });

  // Cleanup on component destroy
  onDestroy(() => {
    // Clear any pending timers
    if (debounceTimer) {
      clearTimeout(debounceTimer);
      debounceTimer = null;
    }
    if (preloadTimer) {
      clearTimeout(preloadTimer);
      preloadTimer = null;
    }
  });

  // Load data when activeTab changes (but avoid infinite loops)
  let lastActiveTab = "";
  $: if (activeTab && businessPlan?.id && activeTab !== lastActiveTab) {
    lastActiveTab = activeTab;
    debouncedLoadTabData(activeTab, 100); // Use debounced loading
  }

  // Reactive statement to update tab completion status
  $: {
    // Update business plan completion indicators based on loaded data
    if (matrixData !== undefined) {
      businessPlan.hasMatrix = matrixData !== null;
    }
    if (roadmapData !== undefined) {
      businessPlan.hasRoadmap = roadmapData !== null;
    }
    if (swotData.length > 0) {
      businessPlan.hasSwot = true;
    }
  }
</script>

<div class="card bg-base-100 shadow">
  <div class="card-body">
    <!-- Tabs Navigation -->
    <div class="bg-base-200 rounded-lg p-1 mb-6">
      <div class="flex gap-1">
        {#each tabs as tab}
          <button
            class="flex-1 flex items-center justify-center gap-3 px-4 py-3 rounded-md font-medium transition-all duration-200 relative"
            class:bg-white={activeTab === tab.id}
            class:shadow-sm={activeTab === tab.id}
            class:text-primary={activeTab === tab.id}
            class:font-semibold={activeTab === tab.id}
            class:text-base-content={activeTab !== tab.id}
            class:hover:bg-base-100={activeTab !== tab.id}
            on:click={() => handleTabClick(tab.id)}
          >
            <!-- Icône avec indicateur intégré -->
            <div class="relative flex-shrink-0">
              <Icon name={tab.icon} size="xl" />
              {#if tab.hasContent}
                <div
                  class="absolute -bottom-1 -right-1 w-4 h-4 bg-success rounded-full flex items-center justify-center border-2 border-white"
                >
                  <Icon name="check" size="sm" className="text-white w-2 h-2" />
                </div>
              {:else}
                <div
                  class="absolute -bottom-1 -right-1 w-4 h-4 bg-base-300 rounded-full flex items-center justify-center border-2 border-white"
                >
                  <Icon name="plus" size="sm" className="text-white w-2 h-2" />
                </div>
              {/if}
            </div>
            <span class="text-sm">{tab.label}</span>
          </button>
        {/each}
      </div>
    </div>

    <!-- Tab Content -->
    <div class="w-full">
      {#each tabs as tab}
        {#if activeTab === tab.id}
          <div class="w-full">
            <!-- Content Area -->
            {#if tab.id === "swot"}
              <!-- SWOT avec en-tête -->
              {#if businessPlan.hasSwot}
                <div class="w-full">
                  <div class="flex justify-between items-center mb-4">
                    <div>
                      <h4 class="text-lg font-semibold">Analyse SWOT</h4>
                      <p class="text-sm text-base-content/70">
                        Forces, Faiblesses, Opportunités et Menaces
                      </p>
                    </div>
                    <div class="flex gap-2">
                      <button
                        class="btn btn-error btn-outline btn-sm"
                        on:click={handleSwotDelete}
                      >
                        <Icon name="trash" size="sm" />
                        Supprimer
                      </button>
                      <button
                        class="btn btn-outline btn-sm"
                        on:click={handleSwotEdit}
                      >
                        <Icon name="pencil" size="sm" />
                        Modifier
                      </button>
                    </div>
                  </div>
                  <SwotDisplay businessPlanId={businessPlan.id} swotItems={swotData} />
                </div>
              {:else}
                <div class="hero min-h-64">
                  <div class="hero-content text-center">
                    <div class="max-w-md">
                      <Icon
                        name="swot"
                        size="xl"
                        className="mx-auto text-base-content/30 mb-4"
                      />
                      <h4 class="text-lg font-bold">Aucune analyse SWOT</h4>
                      <p class="py-4 text-base-content/70 text-sm">
                        Créez votre analyse SWOT pour identifier les forces,
                        faiblesses, opportunités et menaces.
                      </p>
                      <button
                        class="btn btn-primary"
                        on:click={() => dispatch("createSwot")}
                      >
                        <Icon name="plus" size="sm" />
                        Créer une analyse SWOT
                      </button>
                    </div>
                  </div>
                </div>
              {/if}
            {:else if tab.id === "matrix"}
              <!-- Utilisation du composant MatrixTabWrapper existant -->
              <MatrixTabWrapper
                businessPlanId={businessPlan.id}
                matrix={matrixData}
                loading={tabStates.matrix.loading}
                error={tabStates.matrix.error}
                on:edit={handleMatrixEdit}
                on:create={handleMatrixCreate}
                on:refresh={handleMatrixRefresh}
                on:retry={() => refreshTabData("matrix")}
                on:delete={handleMatrixDelete}
              />
            {:else if tab.id === "roadmap"}
              <!-- Utilisation du composant RoadmapTabWrapper existant -->
              <RoadmapTabWrapper
                businessPlanId={businessPlan.id}
                roadmap={roadmapData}
                loading={tabStates.roadmap.loading}
                error={tabStates.roadmap.error}
                on:edit={handleRoadmapEdit}
                on:create={handleRoadmapCreate}
                on:refresh={handleRoadmapRefresh}
                on:retry={() => refreshTabData("roadmap")}
                on:delete={handleRoadmapDelete}
              />
            {/if}
          </div>
        {/if}
      {/each}
    </div>
  </div>
</div>
