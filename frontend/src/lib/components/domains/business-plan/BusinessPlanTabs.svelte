<script lang="ts">
  import { createEventDispatcher, onMount, onDestroy } from "svelte";
  import type { BusinessPlanWithRelations } from "$lib/types/business-plan";
  import type {
    SolutionMatrix,
    RoadmapConfig,
  } from "$lib/types/solution-matrix";
  import type { SwotItem } from "$lib/types/domains.types";
  import type { SwotData } from "$lib/types/swot.types";
  import Icon from "$lib/components/ui/Icon.svelte";
  import { SwotEditor } from "$lib/components/swot";
  import MatrixTabWrapper from "./MatrixTabWrapper.svelte";
  import RoadmapTabWrapper from "./RoadmapTabWrapper.svelte";
  import { tabDataManager } from "$lib/services/tab-data-manager.service";
  import { NavigationContextService } from "$lib/services/navigation-context.service";
  // Navigation function
  const goto = (url: string) => {
    if (typeof window !== "undefined") {
      window.location.href = url;
    }
  };
  import ActionBar from "$lib/components/ui/ActionBar/ActionBar.svelte";
  import type { ActionConfig } from "$lib/components/ui/ActionBar/types";
  import { SwotExportService } from "$lib/services/swot-export.service";
  import { logger } from "$lib/utils/logger";
  import { _ } from "$lib/i18n";
  import { t } from "$lib/utils/temp-i18n";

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
  let swotData: SwotData = {
    strengths: [],
    weaknesses: [],
    opportunities: [],
    threats: [],
  };

  // État pour l'export SWOT
  let swotExportLoading: boolean = false;
  let swotItems: SwotItem[] = []; // Stocker les données SWOT originales pour l'export

  // Track if data has been loaded at least once to avoid flicker
  let dataInitialized = {
    matrix: false,
    roadmap: false,
    swot: false,
  };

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
      label: $_("domains.businessPlan.tabs.swot"),
      icon: "swot",
      hasContent: businessPlan.hasSwot,
      description: $_("domains.swot.title"),
    },
    {
      id: "matrix" as const,
      label: $_("domains.businessPlan.tabs.matrix"),
      icon: "grid",
      hasContent: businessPlan.hasMatrix,
      description: $_("domains.solutionMatrix.title"),
    },
    {
      id: "roadmap" as const,
      label: $_("domains.businessPlan.tabs.roadmap"),
      icon: "calendar",
      hasContent: businessPlan.hasRoadmap,
      description: $_("domains.solutionMatrix.roadmap.title"),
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
          const swotResponse = await tabDataManager.getSwotData(
            businessPlan.id,
          );
          // Stocker les données SWOT originales pour l'export
          swotItems = swotResponse.items || [];
          // Convertir les SwotItem de l'API vers le format attendu par SwotEditor
          swotData = {
            strengths: swotResponse.itemsByCategory.strengths.map((item) => ({
              text: item.title,
              actionPlan: item.actionPlan || "",
            })),
            weaknesses: swotResponse.itemsByCategory.weaknesses.map((item) => ({
              text: item.title,
              actionPlan: item.actionPlan || "",
            })),
            opportunities: swotResponse.itemsByCategory.opportunities.map(
              (item) => ({
                text: item.title,
                actionPlan: item.actionPlan || "",
              }),
            ),
            threats: swotResponse.itemsByCategory.threats.map((item) => ({
              text: item.title,
              actionPlan: item.actionPlan || "",
            })),
          };
          data = swotData;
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
        swotData = {
          strengths: [],
          weaknesses: [],
          opportunities: [],
          threats: [],
        };
        swotItems = [];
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

    // La roadmap est liée à une matrice, nous devons trouver l'ID de la matrice
    if (matrixData) {
      // Créer le contexte de navigation pour revenir au business plan
      const context = NavigationContextService.createContext(
        businessPlan.id,
        "roadmap",
      );
      const editUrl = `/dashboard/matrix/${matrixData.id}/roadmap/edit?returnTo=business-plan&businessPlanId=${businessPlan.id}&tab=roadmap`;

      // Naviguer vers l'édition de roadmap avec contexte
      await goto(editUrl);
    } else {
      alert("Impossible de modifier la roadmap : matrice non trouvée");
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
    if (confirm($_("domains.swot.messages.deleteConfirm"))) {
      dispatch("deleteSwot");
    }
  };

  // Fonction d'export PPTX SWOT
  const handleSwotExport = async () => {
    if (!businessPlan || swotExportLoading) return;

    try {
      swotExportLoading = true;
      await SwotExportService.exportToPptx(businessPlan, swotItems, {
        customTitle: businessPlan.title,
        includeActionPlans: true,
      });
      logger.debug(t("domains.exportSwotPptxReussi"));
    } catch (error: any) {
      logger.error("Erreur lors de l'export SWOT PPTX:", error);
      alert("Erreur lors de l'export PPTX: " + error.message);
    } finally {
      swotExportLoading = false;
    }
  };

  // Actions pour la barre d'actions SWOT standardisée
  $: swotActions =
    swotData &&
    (swotData?.strengths.length > 0 ||
      swotData?.weaknesses.length > 0 ||
      swotData?.opportunities.length > 0 ||
      swotData?.threats.length > 0)
      ? ([
          {
            type: "delete",
            tooltip: $_("domains.swot.actions.deleteItem"),
            onClick: handleSwotDelete,
            ariaLabel: $_("domains.swot.actions.deleteItem"),
            testId: "swot-delete-action",
          },
          {
            type: "edit",
            tooltip: $_("domains.swot.actions.editItem"),
            onClick: handleSwotEdit,
            ariaLabel: $_("domains.swot.actions.editItem"),
            testId: "swot-edit-action",
          },
        ] as ActionConfig[])
      : [];

  // Actions supplémentaires pour l'export SWOT
  $: swotExtraActions =
    swotData &&
    (swotData?.strengths.length > 0 ||
      swotData?.weaknesses.length > 0 ||
      swotData?.opportunities.length > 0 ||
      swotData?.threats.length > 0)
      ? [
          {
            icon: "download",
            tooltip: $_("domains.swot.actions.exportSwot"),
            onClick: handleSwotExport,
            loading: swotExportLoading,
            colorClass: "text-blue-500",
            hoverClass: "hover:bg-blue-50 hover:text-blue-600",
            ariaLabel: $_("domains.swot.actions.exportSwot"),
            testId: "swot-export-action",
          },
        ]
      : [];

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
    // SWOT data is now stored directly in businessPlan.swotData
    // hasSwot is determined by the presence of swotData
  }
</script>

{#if activeTab === "swot"}
  <!-- SWOT avec en-tête -->
  {#if swotData && (swotData?.strengths.length > 0 || swotData?.weaknesses.length > 0 || swotData?.opportunities.length > 0 || swotData?.threats.length > 0)}
    <div class="w-full">
      <div class="flex justify-between items-center mb-4">
        <div>
          <h4 class="text-lg font-semibold">{$_("domains.swot.title")}</h4>
          <p class="text-sm text-base-content/70">
            {$_("domains.swot.categories.strengths")}, {$_(
              "domains.swot.categories.weaknesses",
            )}, {$_("domains.swot.categories.opportunities")} et {$_(
              "domains.swot.categories.threats",
            )}
          </p>
        </div>
        {#if swotActions.length > 0 || swotExtraActions.length > 0}
          <ActionBar actions={swotActions} extraActions={swotExtraActions} />
        {/if}
      </div>
      <SwotEditor {swotData} readonly={true} />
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
          <h4 class="text-lg font-bold">
            {$_("domains.swot.messages.noItems")}
          </h4>
          <p class="py-4 text-base-content/70 text-sm">
            Créez votre analyse SWOT pour identifier les forces, faiblesses,
            opportunités et menaces.
          </p>
          <button
            class="btn btn-primary"
            on:click={() => dispatch("createSwot")}
            aria-label={$_("domains.swot.create")}
          >
            <Icon name="plus" size="sm" />
            {$_("domains.swot.create")}
          </button>
        </div>
      </div>
    </div>
  {/if}
{:else if activeTab === "matrix"}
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
{:else if activeTab === "roadmap"}
  <!-- Utilisation du composant RoadmapTabWrapper existant -->
  <RoadmapTabWrapper
    businessPlanId={businessPlan.id}
    businessPlanName={businessPlan.title}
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
