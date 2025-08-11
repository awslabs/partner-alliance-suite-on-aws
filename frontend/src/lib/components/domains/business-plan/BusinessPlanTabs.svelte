<script lang="ts">
  import { createEventDispatcher, onMount, onDestroy } from "svelte";
  import type { BusinessPlanWithRelations } from "$lib/types/business-plan";
  import type { SolutionMatrix, RoadmapConfig } from "$lib/types/solution-matrix";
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
  export let activeTab: 'swot' | 'matrix' | 'roadmap' = 'swot';

  // Events
  const dispatch = createEventDispatcher<{
    tabChange: { tab: 'swot' | 'matrix' | 'roadmap' };
    createSwot: void;
    editSwot: void;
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
    swot: { loading: false }
  };

  // Data storage
  let matrixData: SolutionMatrix | null = null;
  let roadmapData: RoadmapConfig | null = null;
  let swotData: SwotItem[] = [];

  // Debounce timer for rapid tab changes
  let debounceTimer: NodeJS.Timeout | null = null;

  // Helper function to debounce tab data loading
  const debouncedLoadTabData = (tabId: 'swot' | 'matrix' | 'roadmap', delay: number = 300) => {
    if (debounceTimer) {
      clearTimeout(debounceTimer);
    }
    
    debounceTimer = setTimeout(() => {
      loadTabData(tabId);
    }, delay);
  };

  // Check if tab has any data loaded
  const hasTabData = (tabId: 'swot' | 'matrix' | 'roadmap'): boolean => {
    switch (tabId) {
      case 'matrix':
        return matrixData !== undefined;
      case 'roadmap':
        return roadmapData !== undefined;
      case 'swot':
        return swotData.length > 0 || tabStates.swot.data !== undefined;
      default:
        return false;
    }
  };

  // Get loading state for a tab
  const isTabLoading = (tabId: 'swot' | 'matrix' | 'roadmap'): boolean => {
    return tabStates[tabId].loading;
  };

  // Get error state for a tab
  const getTabError = (tabId: 'swot' | 'matrix' | 'roadmap'): string | undefined => {
    return tabStates[tabId].error;
  };

  const tabs = [
    {
      id: 'swot' as const,
      label: 'SWOT',
      icon: 'chart-bar',
      hasContent: businessPlan.hasSwot,
      description: 'Analyse des forces, faiblesses, opportunités et risques'
    },
    {
      id: 'matrix' as const,
      label: 'Matrice',
      icon: 'table',
      hasContent: businessPlan.hasMatrix,
      description: 'Matrice des solutions croisant gammes et clients'
    },
    {
      id: 'roadmap' as const,
      label: 'Roadmap',
      icon: 'calendar',
      hasContent: businessPlan.hasRoadmap,
      description: 'Planification temporelle des initiatives'
    }
  ];

  // Load data when tab changes
  const handleTabClick = async (tabId: 'swot' | 'matrix' | 'roadmap') => {
    dispatch('tabChange', { tab: tabId });
    
    // Use debounced loading for better performance during rapid tab changes
    if (hasTabData(tabId) && !getTabError(tabId)) {
      // Data already loaded and no error, no need to debounce
      return;
    }
    
    debouncedLoadTabData(tabId, 150);
  };

  // Load data for a specific tab with lazy loading
  const loadTabData = async (tabId: 'swot' | 'matrix' | 'roadmap') => {
    // Don't reload if data is already loaded and not stale
    if (tabStates[tabId].data !== undefined && !tabStates[tabId].error) {
      return;
    }

    // Set loading state
    tabStates[tabId] = { ...tabStates[tabId], loading: true, error: undefined };

    try {
      switch (tabId) {
        case 'matrix':
          matrixData = await tabDataManager.getMatrixData(businessPlan.id);
          tabStates.matrix = { loading: false, data: matrixData };
          break;
        case 'roadmap':
          roadmapData = await tabDataManager.getRoadmapData(businessPlan.id);
          tabStates.roadmap = { loading: false, data: roadmapData };
          break;
        case 'swot':
          swotData = await tabDataManager.getSwotData(businessPlan.id);
          tabStates.swot = { loading: false, data: swotData };
          break;
      }
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : 'Une erreur inattendue s\'est produite';
      tabStates[tabId] = { loading: false, error: errorMessage };
      
      // Log error for debugging
      console.error(`Error loading ${tabId} data for business plan ${businessPlan.id}:`, error);
    }
  };

  // Refresh data for a specific tab
  const refreshTabData = async (tabId: 'swot' | 'matrix' | 'roadmap') => {
    // Invalidate cache first
    tabDataManager.invalidateCache(businessPlan.id, tabId);
    
    // Reset tab state to force reload
    tabStates[tabId] = { loading: false };
    
    // Clear local data
    switch (tabId) {
      case 'matrix':
        matrixData = null;
        break;
      case 'roadmap':
        roadmapData = null;
        break;
      case 'swot':
        swotData = [];
        break;
    }
    
    // Reload data
    await loadTabData(tabId);
  };

  // Preload data for non-active tabs in background
  const preloadTabData = async (excludeTab?: 'swot' | 'matrix' | 'roadmap') => {
    const tabsToPreload: ('swot' | 'matrix' | 'roadmap')[] = ['swot', 'matrix', 'roadmap'];
    
    for (const tabId of tabsToPreload) {
      if (tabId === excludeTab) continue;
      if (tabStates[tabId].data !== undefined) continue; // Already loaded
      
      try {
        // Preload without setting loading state to avoid UI flicker
        switch (tabId) {
          case 'matrix':
            if (!matrixData) {
              matrixData = await tabDataManager.getMatrixData(businessPlan.id);
              tabStates.matrix = { loading: false, data: matrixData };
            }
            break;
          case 'roadmap':
            if (!roadmapData) {
              roadmapData = await tabDataManager.getRoadmapData(businessPlan.id);
              tabStates.roadmap = { loading: false, data: roadmapData };
            }
            break;
          case 'swot':
            if (swotData.length === 0) {
              swotData = await tabDataManager.getSwotData(businessPlan.id);
              tabStates.swot = { loading: false, data: swotData };
            }
            break;
        }
      } catch (error) {
        // Silently fail preloading - data will be loaded when tab is clicked
        console.warn(`Failed to preload ${tabId} data:`, error);
      }
    }
  };

  // Event handlers for wrapper components
  const handleMatrixCreate = async () => {
    // Create navigation context for matrix creation
    const context = NavigationContextService.createContext(businessPlan.id, 'matrix');
    const createUrl = NavigationContextService.buildCreateUrl('matrix', context);
    
    // Navigate to matrix creation with context
    await goto(createUrl);
  };

  const handleMatrixEdit = async (event: CustomEvent<{ matrixId: string }>) => {
    // Create navigation context for matrix editing
    const context = NavigationContextService.createContext(businessPlan.id, 'matrix');
    const editUrl = NavigationContextService.buildEditUrl('matrix', event.detail.matrixId, context);
    
    // Navigate to matrix editing with context
    await goto(editUrl);
  };

  const handleMatrixRefresh = () => {
    refreshTabData('matrix');
  };

  const handleRoadmapCreate = async () => {
    // Create navigation context for roadmap creation
    const context = NavigationContextService.createContext(businessPlan.id, 'roadmap');
    const createUrl = NavigationContextService.buildCreateUrl('roadmap', context);
    
    // Navigate to roadmap creation with context
    await goto(createUrl);
  };

  const handleRoadmapEdit = async (event: CustomEvent<{ matrixId: string }>) => {
    // Create navigation context for roadmap editing
    const context = NavigationContextService.createContext(businessPlan.id, 'roadmap');
    const editUrl = NavigationContextService.buildEditUrl('roadmap', event.detail.matrixId, context);
    
    // Navigate to roadmap editing with context
    await goto(editUrl);
  };

  const handleRoadmapRefresh = () => {
    refreshTabData('roadmap');
  };

  const handleCreateAction = async (tabId: 'swot' | 'matrix' | 'roadmap') => {
    switch (tabId) {
      case 'swot':
        dispatch('createSwot');
        break;
      case 'matrix':
        await handleMatrixCreate();
        break;
      case 'roadmap':
        await handleRoadmapCreate();
        break;
    }
  };

  const handleEditAction = async (tabId: 'swot' | 'matrix' | 'roadmap') => {
    switch (tabId) {
      case 'swot':
        dispatch('editSwot');
        break;
      case 'matrix':
        if (matrixData) {
          await handleMatrixEdit({ detail: { matrixId: matrixData.id } } as CustomEvent<{ matrixId: string }>);
        }
        break;
      case 'roadmap':
        if (matrixData) {
          await handleRoadmapEdit({ detail: { matrixId: matrixData.id } } as CustomEvent<{ matrixId: string }>);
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
    const returnContext = NavigationContextService.parseReturnContext(currentUrl);
    
    if (returnContext && returnContext.businessPlanId === businessPlan.id) {
      // We're returning from an edit/create page, refresh the relevant tab data
      await refreshTabData(returnContext.tab);
      
      // Update active tab if needed
      if (activeTab !== returnContext.tab) {
        dispatch('tabChange', { tab: returnContext.tab });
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
    }, 500);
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

  // Load data when activeTab changes
  $: if (activeTab) {
    loadTabData(activeTab);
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
    <div class="tabs tabs-bordered mb-6">
      {#each tabs as tab}
        <button
          class="tab tab-lg"
          class:tab-active={activeTab === tab.id}
          on:click={() => handleTabClick(tab.id)}
        >
          <Icon name={tab.icon} size="sm" className="mr-2" />
          {tab.label}
          {#if tab.hasContent}
            <div class="badge badge-success badge-sm ml-2">✓</div>
          {:else}
            <div class="badge badge-ghost badge-sm ml-2">○</div>
          {/if}
        </button>
      {/each}
    </div>

    <!-- Tab Content -->
    <div class="tab-content">
      {#each tabs as tab}
        {#if activeTab === tab.id}
          <div class="tab-panel">
            <div class="mb-4">
              <div>
                <h3 class="text-xl font-semibold flex items-center">
                  <Icon name={tab.icon} size="md" className="mr-2" />
                  {tab.label}
                </h3>
                <p class="text-base-content/70 text-sm mt-1">{tab.description}</p>
              </div>
            </div>

            <!-- Content Area -->
            <div class="content-area min-h-64">
              {#if tab.id === 'swot'}
                <!-- SWOT Display - keep existing implementation -->
                <SwotDisplay businessPlanId={businessPlan.id} />
              {:else if tab.id === 'matrix'}
                <!-- Matrix Tab Wrapper -->
                <MatrixTabWrapper
                  businessPlanId={businessPlan.id}
                  matrix={matrixData}
                  loading={tabStates.matrix.loading}
                  error={tabStates.matrix.error}
                  on:create={handleMatrixCreate}
                  on:edit={handleMatrixEdit}
                  on:refresh={handleMatrixRefresh}
                />
              {:else if tab.id === 'roadmap'}
                <!-- Roadmap Tab Wrapper -->
                <RoadmapTabWrapper
                  businessPlanId={businessPlan.id}
                  roadmap={roadmapData}
                  loading={tabStates.roadmap.loading}
                  error={tabStates.roadmap.error}
                  on:create={handleRoadmapCreate}
                  on:edit={handleRoadmapEdit}
                  on:refresh={handleRoadmapRefresh}
                />
              {/if}
            </div>
          </div>
        {/if}
      {/each}
    </div>
  </div>
</div>