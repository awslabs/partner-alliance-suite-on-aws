<script lang="ts">
  import { onMount } from 'svelte';
  import { page } from '$app/stores';
  import { goto } from '$app/navigation';
  import { solutionMatrixStore, currentMatrix, isLoading, matrixError } from '$lib/stores/solution-matrix';
  import RoadmapView from '$lib/components/roadmap/RoadmapView.svelte';
  import PageHeader from '$lib/components/ui/PageHeader.svelte';
  import Icon from '$lib/components/ui/Icon.svelte';
  import { createRoadmapActions } from '$lib/components/ui/ActionBar/contexts.js';
  import { _, translate, t } from '$lib/i18n';

  $: matrixId = $page.params.id;

  onMount(() => {
    if (matrixId) {
      solutionMatrixStore.loadMatrix(matrixId);
    }
  });

  const handleBack = () => {
    goto(`/dashboard/matrix/${matrixId}`);
  };

  const handleEdit = () => {
    goto(`/dashboard/matrix/${matrixId}/roadmap/edit`);
  };

  const handleCreate = () => {
    goto(`/dashboard/matrix/${matrixId}/roadmap/create`);
  };

  // Declare variables first
  let actions: any[] = [];
  let breadcrumbItems: any[] = [];
  let quarters: string[] = [];
  let roadmap: any = null;

  // Actions pour la barre d'actions
  $: actions = (() => {
    if ($currentMatrix?.roadmap) {
      // Contexte détail avec roadmap existante
      return createRoadmapActions('detail', {
        onBack: handleBack,
        onEdit: handleEdit
      });
    } else {
      // Contexte liste sans roadmap (possibilité de créer)
      return createRoadmapActions('list', {
        onBack: handleBack,
        onCreate: handleCreate
      });
    }
  })();

  // Breadcrumb items
  $: breadcrumbItems = [
    { label: $_('navigation.breadcrumbs.dashboard'), href: '/dashboard' },
    { label: translate('domains.matricesDeSolutions'), href: '/dashboard/matrix' },
    { label: $currentMatrix?.name || translate('navigation.plan.matrix'), href: `/dashboard/matrix/${matrixId}` },
    { label: translate('domains.roadmap') }
  ];

  // Générer les options de trimestres et années pour le composant
  function generateQuarterOptions(roadmap: any): string[] {
    if (!roadmap) return [];
    
    const startYear = parseInt(roadmap.startQuarter.split(' ')[1]);
    const startQ = parseInt(roadmap.startQuarter.split(' ')[0].substring(1));
    const endYear = parseInt(roadmap.endQuarter.split(' ')[1]);
    const endQ = parseInt(roadmap.endQuarter.split(' ')[0].substring(1));
    
    const quarters = [];
    for (let year = startYear; year <= endYear; year++) {
      const startQuarter = year === startYear ? startQ : 1;
      const endQuarter = year === endYear ? endQ : 4;
      
      for (let q = startQuarter; q <= endQuarter; q++) {
        quarters.push(`Q${q} ${year}`);
      }
    }
    
    return quarters;
  }

  function getQuartersByYear(...args: any[]): any {
    const result: { [year: string]: string[] } = {};
    quarters.forEach(quarter => {
      const year = quarter.split(' ')[1];
      if (!result[year]) result[year] = [];
      result[year].push(quarter);
    });
    return result;
  }

  // Convertir la roadmap au format attendu par le composant
  function convertRoadmapData(...args: any[]): any {
    if (!roadmap) return null;
    
    return {
      ...roadmap,
      workstreams: roadmap.workstreams.map((ws: any) => ({
        ...ws,
        activities: ws.activities.map((activity: any) => ({
          ...activity,
          startQuarter: activity.startQuarter || convertDateToQuarter(activity.startDate || ''),
          endQuarter: activity.endQuarter || convertDateToQuarter(activity.endDate || ''),
          status: activity.status || translate('common.planned')
        })),
        milestones: ws.milestones.map((milestone: any) => ({
          ...milestone,
          quarter: milestone.quarter || convertDateToQuarter(milestone.date || ''),
          status: milestone.status || translate('common.planned')
        }))
      }))
    };
  }

  function convertDateToQuarter(dateString: string): string {
    if (!dateString) return 'Q1 2024';
    
    const date = new Date(dateString);
    const year = date.getFullYear();
    const month = date.getMonth() + 1;
    const quarter = Math.ceil(month / 3);
    
    return `Q${quarter} ${year}`;
  }

  $: convertedRoadmap = convertRoadmapData($currentMatrix?.roadmap);
  $: quarterOptions = convertedRoadmap ? generateQuarterOptions(convertedRoadmap) : [];
  $: years = quarterOptions.length > 0 ? [...new Set(quarterOptions.map(q => q.split(' ')[1]))] : [];
  $: quartersByYear = getQuartersByYear(quarterOptions);



  // Auto-generated variable declarations to fix TypeScript errors
  let loading: boolean = false;
  let error: string | null = null;
</script>

<svelte:head>
  <title>
    Roadmap - {$currentMatrix?.name || translate('domains.matrice')} - Partner Alliance Suite on AWS
  </title>
</svelte:head>

<PageHeader 
  title={$_("domains.dashboard.general.roadmapCurrentmatrixName")}
  {actions}
  {breadcrumbItems}
/>

<main>
  {#if $isLoading}
    <div class="flex flex-col items-center justify-center py-16 gap-4">
      <div class="loading loading-spinner loading-lg"></div>
      <p class="text-lg text-gray-600">Chargement de la roadmap...</p>
    </div>
  {:else if $matrixError}
    <div class="max-w-2xl mx-auto mt-8 text-center">
      <div class="alert alert-error">
        <div>
          <h3 class="font-bold">Erreur de chargement</h3>
          <p>{$matrixError}</p>
        </div>
      </div>
      <div class="flex justify-center gap-4 mt-6">
        <button class="btn btn-outline" on:click={handleBack} aria-label="Retour à la matrice">
          <Icon name="arrow-left" size="sm" />
          Retour à la matrice
        </button>
        <button class="btn btn-outline" on:click={() => solutionMatrixStore.loadMatrix(matrixId)} aria-label="Réessayer">
          <Icon name="arrow-clockwise" size="sm" />
          Réessayer
        </button>
      </div>
    </div>
  {:else if $currentMatrix?.roadmap}
    <div class="mx-auto max-w-7xl px-4 py-6 sm:px-6 lg:px-8">
      <!-- Informations de la roadmap -->
      <div class="card bg-base-100 shadow-xl mb-6">
        <div class="card-body">
          <h2 class="card-title text-xl mb-4">Informations de la roadmap</h2>
          <div class="grid grid-cols-1 md:grid-cols-3 gap-6">
            <div class="space-y-1">
              <span class="text-sm font-medium text-gray-500 uppercase tracking-wide">Période</span>
              <p class="text-base text-gray-900">
                {$currentMatrix.roadmap.startQuarter} - {$currentMatrix.roadmap.endQuarter}
              </p>
            </div>

            <div class="space-y-1">
              <span class="text-sm font-medium text-gray-500 uppercase tracking-wide">Nombre de chantiers</span>
              <p class="text-base text-gray-900">{$currentMatrix.roadmap.workstreams.length}</p>
            </div>

            <div class="space-y-1">
              <span class="text-sm font-medium text-gray-500 uppercase tracking-wide">Dernière modification</span>
              <p class="text-base text-gray-900">
                {new Date($currentMatrix.roadmap.updatedAt).toLocaleDateString('fr-FR')}
              </p>
            </div>
          </div>
        </div>
      </div>

      <!-- Grille de roadmap -->
      <div class="card bg-base-100 shadow-xl">
        <div class="card-body">
          <h2 class="card-title text-xl mb-4">{translate('domains.roadmap')}</h2>
          {#if convertedRoadmap}
            <RoadmapView
              roadmap={convertedRoadmap}
              readonly={true}
              {quarterOptions}
              {years}
              {quartersByYear}
            />
          {/if}
        </div>
      </div>
    </div>
  {:else}
    <div class="flex items-center justify-center min-h-96">
      <div class="text-center max-w-md">
        <div class="w-16 h-16 mx-auto mb-4 text-gray-400">
          <svg fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path
              stroke-linecap="round"
              stroke-linejoin="round"
              stroke-width="2"
              d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z"
            />
          </svg>
        </div>
        <h3 class="text-xl font-semibold text-gray-900 mb-2">Aucune roadmap</h3>
        <p class="text-gray-600 mb-6">Cette matrice n'a pas encore de roadmap associée.</p>
        <div class="mt-4">
          <button class="btn btn-primary" on:click={handleCreate} aria-label="Créer une roadmap">
            <Icon name="plus" size="sm" />
            Créer une roadmap
          </button>
        </div>
      </div>
    </div>
  {/if}
</main>