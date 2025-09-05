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

  // Props
  export let businessPlanId: string;
  export let businessPlanName: string = '';
  export let roadmap: RoadmapConfig | null = null;
  export const loading: boolean = false;
  export let error: EnrichedError | string | undefined = undefined;

  // État pour l'export
  let exportLoading = false;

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
    if (roadmap && confirm('Êtes-vous sûr de vouloir supprimer cette roadmap ?')) {
      dispatch('delete');
    }
  };

  const handleRoadmapExport = async () => {
    if (!roadmap) return;

    exportLoading = true;
    try {
      console.log('🚀 Début export roadmap PPTX');
      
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

      console.log('✅ Export roadmap PPTX terminé avec succès');
    } catch (error) {
      console.error('❌ Erreur lors de l\'export roadmap PPTX:', error);
      alert('Erreur lors de l\'export. Veuillez réessayer.');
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
      tooltip: 'Supprimer la roadmap',
      onClick: handleDelete,
      ariaLabel: 'Supprimer la roadmap',
      testId: 'roadmap-delete-action'
    },
    {
      type: 'edit',
      tooltip: 'Modifier la roadmap',
      onClick: handleEdit,
      ariaLabel: 'Modifier la roadmap',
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
        actionLabel: 'Réessayer'
      }
    : error;

  // Debug logs removed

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
</script>

{#if enrichedError}
  <EnhancedErrorAlert 
    error={enrichedError}
    title="Erreur de chargement de la roadmap"
    showDetails={true}
    on:retry={handleRetry}
    on:action={handleErrorAction}
    on:dismiss={() => error = undefined}
  />
{:else if roadmap}
  <div class="w-full">
    <div class="flex justify-between items-center mb-4">
      <div>
        <h4 class="text-lg font-semibold">Roadmap</h4>
        <p class="text-sm text-base-content/70">
          Planification des initiatives • {roadmap.startQuarter} - {roadmap.endQuarter}
        </p>
      </div>
      {#if actions.length > 0 || extraActions.length > 0}
        <ActionBar {actions} {extraActions} />
      {/if}
    </div>
    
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
        <button class="btn btn-primary" on:click={handleCreate}>
          <Icon name="plus" size="sm" />
          Créer une roadmap
        </button>
      </div>
    </div>
  </div>
{/if}

