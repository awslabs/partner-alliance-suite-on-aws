<script lang="ts">
  import { createEventDispatcher } from 'svelte';
  import type { RoadmapConfig } from '$lib/types/solution-matrix';
  import type { EnrichedError } from '$lib/services/error-handler.service';
  import RoadmapView from '$lib/components/roadmap/RoadmapView.svelte';
  import LoadingSpinner from '$lib/components/ui/LoadingSpinner.svelte';
  import EnhancedErrorAlert from '$lib/components/common/EnhancedErrorAlert.svelte';
  import Icon from '$lib/components/ui/Icon.svelte';
  import ActionBar from '$lib/components/ui/ActionBar/ActionBar.svelte';
  import type { ActionConfig, ExtraActionConfig } from '$lib/components/ui/ActionBar/types';
  import { BusinessPlanService } from '$lib/services/business-plan.service';
  import { _ } from '$lib/i18n';

  // Props
  export let businessPlanId: string;
  export let businessPlanName: string = '';
  export let roadmap: RoadmapConfig | null = null;
  export let loading: boolean = false;
  export let error: EnrichedError | string | undefined = undefined;

  // État pour l'export
  let exportLoading: boolean = false;

  // Events
  const dispatch = createEventDispatcher<{
    edit: { matrixId: string };
    create: void;
    refresh: void;
    retry: void;
    delete: void;
  }>();

  // Generate quarter options and years for the roadmap view
  $: quarterOptions = roadmap ? generateQuarterOptions(roadmap.startQuarter, roadmap.endQuarter) : [];
  $: years = roadmap ? generateYears(roadmap.startQuarter, roadmap.endQuarter) : [];
  $: quartersByYear = roadmap ? generateQuartersByYear(roadmap.startQuarter, roadmap.endQuarter) : {};

  const handleEdit = () => {
    if (roadmap) {
      // For roadmap, we need to find the associated matrix ID
      // This will be handled by the parent component
      dispatch('edit', { matrixId: '' }); // Empty string as placeholder
    }
  };

  const handleCreate = () => {
    dispatch('create');
  };

  const handleRefresh = () => {
    dispatch('refresh');
  };

  const handleRetry = () => {
    dispatch('retry');
  };

  const handleDelete = () => {
    if (roadmap && confirm($_('domains.solutionMatrix.roadmap.actions.confirmDelete'))) {
      dispatch('delete');
    }
  };

  const handleRoadmapExport = async () => {
    if (!roadmap) return;

    exportLoading = true;
    try {
      
      const blob = await BusinessPlanService.exportRoadmapToPptx(
        businessPlanId,
        roadmap,
        businessPlanName || `Business Plan ${businessPlanId}`
      );

      // Créer un lien de téléchargement
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = `roadmap_${businessPlanName || businessPlanId}_${new Date().toISOString().split('T')[0]}.pptx`;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      URL.revokeObjectURL(url);

    } catch (error) {
      console.error('❌ Erreur lors de l\'export roadmap PPTX:', error);
      alert($_("domains.businessPlans.general.erreurLorsDeLExportVeuill"));
    } finally {
      exportLoading = false;
    }
  };

  const handleErrorAction = (event: CustomEvent<{ actionType: string }>) => {
    const { actionType } = event.detail;
    if (actionType === 'créer') {
      handleCreate();
    }
  };

  // Actions supplémentaires pour l'export
  $: extraActions = roadmap ? [
    {
      icon: 'download',
      tooltip: 'Exporter en PPTX',
      onClick: handleRoadmapExport,
      loading: exportLoading,
      colorClass: 'text-blue-500',
      hoverClass: 'hover:bg-blue-50 hover:text-blue-600'
    }
  ] as ExtraActionConfig[] : [];

  // Actions pour la barre d'actions standardisée
  $: actions = roadmap ? [
    {
      type: 'delete',
      tooltip: $_('domains.solutionMatrix.roadmap.actions.deleteRoadmap'),
      onClick: handleDelete,
      ariaLabel: $_('domains.solutionMatrix.roadmap.actions.deleteRoadmap'),
      testId: 'roadmap-delete-action'
    },
    {
      type: 'edit',
      tooltip: $_('domains.solutionMatrix.roadmap.actions.editRoadmap'),
      onClick: handleEdit,
      ariaLabel: $_('domains.solutionMatrix.roadmap.actions.editRoadmap'),
      testId: 'roadmap-edit-action'
    }
  ] as ActionConfig[] : [];

  // Convertir l'erreur string en EnrichedError si nécessaire
  $: enrichedError = typeof error === 'string' 
    ? {
        type: 'UNKNOWN_ERROR' as const,
        message: error,
        originalError: new Error(error),
        context: { businessPlanId, tabType: 'roadmap' as const },
        timestamp: new Date(),
        canRetry: true,
        userMessage: error,
        actionLabel: $_('domains.solutionMatrix.actions.retry')
      }
    : error;

  // Debug logs (commented out for production)

  // Helper functions to generate quarter options and years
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



  export const className: string = '';
</script>

{#if loading}
  <div class="flex justify-center items-center min-h-64">
    <div class="text-center py-8 text-base-content/70">
      <div class="loading loading-spinner loading-lg mb-4"></div>
      <p>Chargement de la roadmap...</p>
    </div>
  </div>
{:else if enrichedError}
  <EnhancedErrorAlert 
    error={enrichedError}
    title={$_('domains.solutionMatrix.roadmap.errors.loadingError')}
    showDetails={true}
    on:retry={handleRetry}
    on:action={handleErrorAction}
    on:dismiss={() => error = undefined}
  />
{:else if roadmap}
  <div class="w-full">
    <div class="flex justify-between items-center mb-4">
      <div>
        <h3 class="text-lg font-semibold">{$_('domains.solutionMatrix.roadmap.title')}</h3>
        <p class="text-sm text-base-content/70">
          Planification des initiatives • {roadmap.startQuarter} - {roadmap.endQuarter}
        </p>
      </div>
      {#if actions.length > 0 || extraActions.length > 0}
        <ActionBar {actions} {extraActions} />
      {/if}
    </div>
    
    <!-- RoadmapView component -->
    <RoadmapView 
      {roadmap} 
      readonly={true} 
      {quarterOptions} 
      {years} 
      {quartersByYear} 
    />
  </div>
{:else}
  <div class="hero min-h-64">
    <div class="hero-content text-center">
      <div class="max-w-md">
        <Icon name="calendar" size="xl" className="mx-auto text-base-content/30 mb-4" />
        <h4 class="text-lg font-bold">Aucune roadmap</h4>
        <p class="py-4 text-base-content/70 text-sm">
          Créez votre roadmap pour planifier les initiatives dans le temps et organiser vos chantiers.
        </p>
        <div class="text-xs text-base-content/50 mt-2">
          <p>💡 Si vous avez des problèmes de chargement, vérifiez que l'API backend est accessible.</p>
        </div>
        <button class="btn btn-primary" on:click={handleCreate} aria-label="Créer une roadmap">
          <Icon name="plus" size="sm" />
          Créer une roadmap
        </button>
      </div>
    </div>
  </div>
{/if}

