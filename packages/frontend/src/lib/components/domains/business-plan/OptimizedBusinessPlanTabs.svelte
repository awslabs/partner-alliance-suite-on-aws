<script lang="ts">
  import { createEventDispatcher, onMount, onDestroy } from "svelte";
  import type { BusinessPlanWithRelations } from "$lib/types/business-plan";
  import type { SolutionMatrix, RoadmapConfig } from "$lib/types/solution-matrix";
  import type { SwotItem } from "$lib/types/domains.types";
  import Icon from "$lib/components/ui/Icon.svelte";
  import MatrixTabWrapper from "./MatrixTabWrapper.svelte";
  import RoadmapTabWrapper from "./RoadmapTabWrapper.svelte";
  import SwotTabWrapper from "./SwotTabWrapper.svelte";
  import EnhancedLoadingSpinner from "$lib/components/common/EnhancedLoadingSpinner.svelte";
  import TabTransition from "$lib/components/common/TabTransition.svelte";
  import { tabDataManager } from "$lib/services/tab-data-manager.service";
  import { NavigationContextService } from "$lib/services/navigation-context.service";
  import { useTabPerformance } from "$lib/hooks/useTabPerformance";
  import { useErrorHandler } from "$lib/hooks/useErrorHandler";
  import { goto } from '$app/navigation';
  import { _ } from '$lib/i18n';

  // Props
  export let businessPlan: BusinessPlanWithRelations;
  export let activeTab: 'swot' | 'matrix' | 'roadmap' = 'swot';

  // Events
  const dispatch = createEventDispatcher<{
    tabChange: { tab: 'swot' | 'matrix' | 'roadmap' };
    createSwot: void;
    editSwot: void;
  }>();

  // Hooks pour les performances et la gestion d'erreurs
  const {
    state: performanceState,
    debouncedTabChange,
    measureOperation,
    preloadTab,
    smartPreload,
    startTabTransition,
    completeTabTransition,
    updateLoadingProgress,
    isTabPreloaded,
    memoize
  } = useTabPerformance({
    businessPlanId: businessPlan.id,
    debounceDelay: 200,
    enablePreloading: true,
    enableMemoization: true,
    performanceTarget: 2000
  });

  const { handleError } = useErrorHandler({
    businessPlanId: businessPlan.id,
    onRetrySuccess: () => {
    }
  });

  // État des données des onglets
  interface TabData {
    matrix: SolutionMatrix | undefined;
    roadmap: RoadmapConfig | undefined;
    swot: SwotItem[];
  }

  let tabData: TabData = {
    matrix: undefined,
    roadmap: undefined,
    swot: []
  };

  let previousTab = activeTab;
  let isInitialized: boolean = false;

  // Configuration des onglets
  const tabs = [
    {
      id: 'swot' as const,
      label: $_('domains.swot.title'),
      icon: 'chart-bar',
      hasContent: businessPlan.hasSwot,
      description: $_('domains.common.descriptions.swotAnalysis')
    },
    {
      id: 'matrix' as const,
      label: $_('domains.solutionMatrix.title'),
      icon: 'table',
      hasContent: businessPlan.hasMatrix,
      description: $_('domains.common.descriptions.solutionMatrix')
    },
    {
      id: 'roadmap' as const,
      label: $_('domains.solutionMatrix.detail.roadmap'),
      icon: 'calendar',
      hasContent: businessPlan.hasRoadmap,
      description: $_('domains.common.descriptions.roadmapPlanning')
    }
  ];

  // Fonctions de chargement memoizées
  const memoizedLoadMatrix = memoize(
    async () => tabDataManager.getMatrixData(businessPlan.id),
    () => `matrix-${businessPlan.id}`
  );

  const memoizedLoadRoadmap = memoize(
    async () => tabDataManager.getRoadmapData(businessPlan.id),
    () => `roadmap-${businessPlan.id}`
  );

  const memoizedLoadSwot = memoize(
    async () => tabDataManager.getSwotData(businessPlan.id),
    () => `swot-${businessPlan.id}`
  );

  // Fonctions de chargement pour chaque onglet
  const loadFunctions = {
    matrix: memoizedLoadMatrix,
    roadmap: memoizedLoadRoadmap,
    swot: memoizedLoadSwot
  };

  /**
   * Charge les données d'un onglet avec mesure de performance
   */
  async function loadTabData(tabId: 'swot' | 'matrix' | 'roadmap'): Promise<void> {
    try {
      switch (tabId) {
        case 'matrix':
          const matrixData = await measureOperation(`load-${tabId}`, loadFunctions.matrix);
          tabData.matrix = matrixData || undefined;
          break;
        case 'roadmap':
          const roadmapData = await measureOperation(`load-${tabId}`, loadFunctions.roadmap);
          tabData.roadmap = roadmapData || undefined;
          break;
        case 'swot':
          const swotData = await measureOperation(`load-${tabId}`, loadFunctions.swot);
          tabData.swot = swotData?.items || [];
          break;
      }
      
      // Déclencher la réactivité
      tabData = { ...tabData };
      
    } catch (error) {
      await handleError(error, () => loadTabData(tabId), {
        operation: `load-${tabId}`,
        tabType: tabId
      });
    }
  }

  /**
   * Gère le changement d'onglet avec optimisations
   */
  function handleTabClick(newTabId: 'swot' | 'matrix' | 'roadmap'): void {
    if (newTabId === activeTab) return;

    // Utiliser le debounce pour cette transition spécifique
    const debouncedChange = debouncedTabChange(newTabId, async (tabId: string) => {
      const typedTabId = tabId as 'swot' | 'matrix' | 'roadmap';
      
      // Démarrer la transition
      startTabTransition(activeTab, typedTabId);
      previousTab = activeTab;
      activeTab = typedTabId;

      // Émettre l'événement de changement
      dispatch('tabChange', { tab: typedTabId });

      // Charger les données si nécessaire
      if (!isTabPreloaded(typedTabId) && !hasTabData(typedTabId)) {
        await loadTabData(typedTabId);
      }
    });
    
    // Exécuter le changement debounced
    debouncedChange();

    // Terminer la transition
    completeTabTransition();

    // Preload les onglets adjacents
    preloadAdjacentTabs(activeTab);
  };

  /**
   * Preload les onglets adjacents à l'onglet actuel
   */
  async function preloadAdjacentTabs(currentTabId: string): Promise<void> {
    const tabIds = tabs.map(t => t.id);
    const currentIndex = tabIds.indexOf(currentTabId as any);
    
    const adjacentTabs = [
      tabIds[currentIndex - 1],
      tabIds[currentIndex + 1]
    ].filter(Boolean);

    for (const tabId of adjacentTabs) {
      if (!hasTabData(tabId as any)) {
        await preloadTab(
          tabId,
          loadFunctions[tabId as keyof typeof loadFunctions]
        );
      }
    }
  }

  /**
   * Vérifie si un onglet a des données chargées
   */
  function hasTabData(tabId: 'swot' | 'matrix' | 'roadmap'): boolean {
    switch (tabId) {
      case 'matrix':
        return tabData.matrix !== undefined;
      case 'roadmap':
        return tabData.roadmap !== undefined;
      case 'swot':
        return tabData.swot.length > 0;
      default:
        return false;
    }
  }

  /**
   * Gère les actions de création/édition
   */
  async function handleMatrixEdit(event: CustomEvent<{ matrixId: string }>): Promise<void> {
    const { matrixId } = event.detail;
    const context = NavigationContextService.createContext(businessPlan.id, 'matrix');
    const editUrl = NavigationContextService.buildEditUrl('matrix', matrixId, context);
    await goto(editUrl);
  }

  async function handleMatrixCreate(): Promise<void> {
    const context = NavigationContextService.createContext(businessPlan.id, 'matrix');
    const createUrl = NavigationContextService.buildCreateUrl('matrix', context);
    await goto(createUrl);
  }

  async function handleRoadmapEdit(): Promise<void> {
    // Navigation vers l'édition de roadmap
  }

  async function handleRoadmapCreate(): Promise<void> {
    // Navigation vers la création de roadmap
  }

  async function handleSwotEdit(): Promise<void> {
    dispatch('editSwot');
  }

  async function handleSwotCreate(): Promise<void> {
    dispatch('createSwot');
  }

  /**
   * Rafraîchit les données d'un onglet
   */
  async function refreshTabData(tabId: 'swot' | 'matrix' | 'roadmap'): Promise<void> {
    // Réinitialiser les données pour forcer le rechargement
    switch (tabId) {
      case 'matrix':
        tabData.matrix = undefined;
        break;
      case 'roadmap':
        tabData.roadmap = undefined;
        break;
      case 'swot':
        tabData.swot = [];
        break;
    }
    
    tabData = { ...tabData };
    await loadTabData(tabId);
  }

  // Initialisation
  onMount(async () => {
    // Charger les données de l'onglet actuel
    await loadTabData(activeTab);
    
    // Démarrer le preload intelligent
    const availableTabs = tabs.map(t => t.id);
    await smartPreload(activeTab, availableTabs, loadFunctions);
    
    isInitialized = true;
  });

  // Nettoyage
  onDestroy(() => {
    // Le nettoyage est géré automatiquement par les hooks
  });

  // Réactivité pour les changements d'onglet externes
  $: if (isInitialized && activeTab !== previousTab) {
    handleTabClick(activeTab);
  }




</script>

<div class="business-plan-tabs">
  <!-- Navigation des onglets -->
  <div class="tabs tabs-bordered mb-6">
    {#each tabs as tab}
      <button 
        class="tab tab-lg relative"
        class:tab-active={activeTab === tab.id}
        on:click={() => handleTabClick(tab.id)}
        disabled={$performanceState.isLoading}
        title={tab.description}
        aria-label="Onglet {tab.label}"
      >
        <Icon name={tab.icon} size="sm" className="mr-2" />
        {tab.label}
        
        {#if tab.hasContent}
          <div class="badge badge-success badge-xs ml-2"></div>
        {/if}
        
        {#if isTabPreloaded(tab.id)}
          <div class="badge badge-info badge-xs ml-1" title={$_('domains.common.descriptions.preloaded')}>⚡</div>
        {/if}

        {#if $performanceState.isLoading && activeTab === tab.id}
          <div class="absolute top-1/2 right-2 -translate-y-1/2">
            <span class="loading loading-spinner loading-xs"></span>
          </div>
        {/if}
      </button>
    {/each}
  </div>

  <!-- Indicateur de performance -->
  {#if $performanceState.isLoading}
    <div class="mb-4">
      <EnhancedLoadingSpinner
        size="md"
        text="Chargement de l'onglet {activeTab}..."
        showProgress={$performanceState.loadingProgress > 0}
        progress={$performanceState.loadingProgress}
        showEstimatedTime={$performanceState.estimatedTime > 0}
        estimatedTime={Math.ceil($performanceState.estimatedTime / 1000)}
        variant="pulse"
        color="primary"
      />
    </div>
  {/if}

  <!-- Contenu des onglets avec transitions -->
  <TabTransition
    {activeTab}
    {previousTab}
    transitionType="slide"
    duration={300}
    on:transitionStart={(e: any) => startTabTransition(e.detail.from, e.detail.to)}
    on:transitionEnd={() => completeTabTransition()}
  >
    {#if activeTab === 'swot'}
      <SwotTabWrapper
        businessPlanId={businessPlan.id}
        swotItems={tabData.swot}
        loading={$performanceState.isLoading}
        on:edit={handleSwotEdit}
        on:create={handleSwotCreate}
        on:refresh={() => refreshTabData('swot')}
        on:retry={() => refreshTabData('swot')}
      />
    {:else if activeTab === 'matrix'}
      <MatrixTabWrapper
        businessPlanId={businessPlan.id}
        matrix={tabData.matrix}
        loading={$performanceState.isLoading}
        on:edit={handleMatrixEdit}
        on:create={handleMatrixCreate}
        on:refresh={() => refreshTabData('matrix')}
        on:retry={() => refreshTabData('matrix')}
      />
    {:else if activeTab === 'roadmap'}
      <RoadmapTabWrapper
        businessPlanId={businessPlan.id}
        businessPlanName={businessPlan.title}
        roadmap={tabData.roadmap}
        loading={$performanceState.isLoading}
        on:edit={handleRoadmapEdit}
        on:create={handleRoadmapCreate}
        on:refresh={() => refreshTabData('roadmap')}
        on:retry={() => refreshTabData('roadmap')}
      />
    {/if}
  </TabTransition>

  <!-- Métriques de performance (en mode développement) -->
  {#if (import.meta as any)?.env.DEV}
    <div class="mt-8 p-4 bg-base-200 rounded-lg text-xs">
      <h4 class="font-semibold mb-2">Métriques de performance</h4>
      <div class="grid grid-cols-2 gap-2">
        <div>Temps moyen: {$performanceState.currentMetrics?.averageLoadTime.toFixed(0) || 0}ms</div>
        <div>Opérations: {Object.keys($performanceState.currentMetrics).length}</div>
        <div>Preload: {Object.values($performanceState.preloadStatus).filter(s => s === 'loaded').length} onglets</div>
        <div>Performance: {$performanceState.currentMetrics.averageLoadTime < 2000 ? '✅' : '⚠️'}</div>
      </div>
    </div>
  {/if}
</div>

<style>
  .business-plan-tabs {
    width: 100%;
    min-height: 400px;
    contain: layout style paint;
  }

  .tab {
    will-change: background-color, color;
    transition: all 0.2s ease;
  }

  /* Support pour les animations réduites */
  @media (prefers-reduced-motion: reduce) {
    .tab {
      transition: none;
    }
  }
</style>