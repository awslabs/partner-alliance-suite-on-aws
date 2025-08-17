<script lang="ts">
  import { onMount } from 'svelte';
  import { page } from '$app/stores';
  import { goto } from '$app/navigation';
  import { solutionMatrixStore, currentMatrix, isLoading, matrixError } from '$lib/stores/solution-matrix';
  import { SolutionMatrixService } from '$lib/services/solution-matrix.service';
  import { BusinessPlanService } from '$lib/services/business-plan.service';
  import Icon from '$lib/components/ui/Icon.svelte';
  import RoadmapView from '$lib/components/roadmap/RoadmapView.svelte';
  import type { RoadmapConfig } from '$lib/types/solution-matrix';

  $: matrixId = $page.params.id;

  // États de l'édition
  let roadmapData: RoadmapConfig | null = null;
  let businessPlanName: string = 'Business Plan';
  let isModified = false;
  let isSaving = false;
  let saveError: string | null = null;

  // Réactif : charger le nom du BP quand les paramètres changent
  $: {
    const returnTo = $page.url.searchParams.get('returnTo');
    const businessPlanId = $page.url.searchParams.get('businessPlanId');
    
    if (returnTo === 'business-plan' && businessPlanId && businessPlanName === 'Business Plan') {
      loadBusinessPlanName(businessPlanId);
    }
  }

  onMount(() => {
    if (matrixId) {
      solutionMatrixStore.loadMatrix(matrixId);
    }
  });

  // Initialiser les données de roadmap
  $: if ($currentMatrix && !roadmapData) {
    if ($currentMatrix.roadmap) {
      // Roadmap existante - la copier
      roadmapData = { ...$currentMatrix.roadmap };
    } else {
      // Nouvelle roadmap - créer une structure par défaut
      roadmapData = {
        startQuarter: 'Q1 2024',
        endQuarter: 'Q4 2024',
        workstreams: [],
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
        createdBy: 'current-user',
        updatedBy: 'current-user'
      };
      isModified = true;
    }
  }

  // Générer les options de trimestres
  function generateQuarterOptions(): string[] {
    if (!roadmapData) return [];

    const startYear = parseInt(roadmapData.startQuarter.split(' ')[1]);
    const startQ = parseInt(roadmapData.startQuarter.split(' ')[0].substring(1));
    const endYear = parseInt(roadmapData.endQuarter.split(' ')[1]);
    const endQ = parseInt(roadmapData.endQuarter.split(' ')[0].substring(1));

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

  $: quarterOptions = roadmapData ? generateQuarterOptions() : [];
  $: years = quarterOptions.length > 0 ? [...new Set(quarterOptions.map(q => q.split(' ')[1]))] : [];
  
  // Grouper les trimestres par année pour l'affichage
  const getQuartersByYear = (quarters: string[]) => {
    if (!roadmapData || quarters.length === 0) return {};
    const result: { [year: string]: string[] } = {};
    quarters.forEach(quarter => {
      const year = quarter.split(' ')[1];
      if (!result[year]) result[year] = [];
      result[year].push(quarter);
    });
    return result;
  };

  $: quartersByYear = getQuartersByYear(quarterOptions);

  // Générer les options de trimestres disponibles pour les sélecteurs
  function generateAvailableQuarters(): string[] {
    const quarters = [];
    const currentYear = new Date().getFullYear();
    
    // Générer 3 années : année courante - 1, courante, courante + 2
    for (let year = currentYear - 1; year <= currentYear + 2; year++) {
      for (let q = 1; q <= 4; q++) {
        quarters.push(`Q${q} ${year}`);
      }
    }
    
    return quarters;
  }

  // Fonction pour comparer deux trimestres
  function isQuarterBefore(quarter1: string, quarter2: string): boolean {
    const [q1, year1] = quarter1.split(' ');
    const [q2, year2] = quarter2.split(' ');
    
    const year1Num = parseInt(year1);
    const year2Num = parseInt(year2);
    const q1Num = parseInt(q1.replace('Q', ''));
    const q2Num = parseInt(q2.replace('Q', ''));
    
    if (year1Num < year2Num) return true;
    if (year1Num > year2Num) return false;
    return q1Num < q2Num;
  }

  // Calculer la durée en trimestres
  function getQuarterDuration(startQuarter: string, endQuarter: string): number {
    const [startQ, startYear] = startQuarter.split(' ');
    const [endQ, endYear] = endQuarter.split(' ');
    
    const startYearNum = parseInt(startYear);
    const endYearNum = parseInt(endYear);
    const startQNum = parseInt(startQ.replace('Q', ''));
    const endQNum = parseInt(endQ.replace('Q', ''));
    
    return (endYearNum - startYearNum) * 4 + (endQNum - startQNum) + 1;
  }

  // Options disponibles pour les sélecteurs
  $: allAvailableQuarters = generateAvailableQuarters();
  $: availableStartQuarters = allAvailableQuarters;
  $: availableEndQuarters = roadmapData && roadmapData.startQuarter ? 
    allAvailableQuarters.filter(quarter => !isQuarterBefore(quarter, roadmapData!.startQuarter)) : 
    allAvailableQuarters;

  // Sauvegarde
  async function saveRoadmap() {
    if (!roadmapData || !matrixId) return;

    isSaving = true;
    saveError = null;

    try {
      const updateData = {
        startQuarter: roadmapData.startQuarter,
        endQuarter: roadmapData.endQuarter,
        workstreams: roadmapData.workstreams as any // Cast temporaire pour compatibilité
      };

      if ($currentMatrix?.roadmap) {
        // Mise à jour d'une roadmap existante
        await SolutionMatrixService.updateRoadmap(matrixId, updateData);
      } else {
        // Création d'une nouvelle roadmap
        await SolutionMatrixService.createRoadmap(matrixId, updateData);
      }
      
      await solutionMatrixStore.loadMatrix(matrixId);
      isModified = false;
      
      // Retourner au contexte précédent
      handleCancel();
    } catch (error) {
      console.error('Erreur lors de la sauvegarde:', error);
      saveError = 'Erreur lors de la sauvegarde de la roadmap';
    } finally {
      isSaving = false;
    }
  }

  function handleCancel() {
    if (isModified && !confirm('Vous avez des modifications non sauvegardées. Êtes-vous sûr de vouloir quitter ?')) {
      return;
    }

    // Vérifier les paramètres de retour
    const returnTo = $page.url.searchParams.get('returnTo');
    const businessPlanId = $page.url.searchParams.get('businessPlanId');
    const tab = $page.url.searchParams.get('tab');

    if (returnTo === 'business-plan' && businessPlanId) {
      goto(`/dashboard/business-plan/${businessPlanId}?tab=${tab || 'roadmap'}`);
    } else {
      goto(`/dashboard/matrix/${matrixId}`);
    }
  }

  async function loadBusinessPlanName(businessPlanId: string) {
    try {
      const businessPlan = await BusinessPlanService.getById(businessPlanId);
      businessPlanName = businessPlan.title || 'Business Plan';
    } catch (err) {
      console.error('Erreur lors du chargement du Business Plan pour roadmap:', err);
      businessPlanName = 'Business Plan';
    }
  }
</script>

<svelte:head>
  <title>
    {$currentMatrix ? `Édition Roadmap - ${$currentMatrix.name}` : 'Édition Roadmap'} - Churros Machine
  </title>
</svelte:head>

<header class="bg-white shadow-sm">
  <div class="mx-auto max-w-7xl px-4 py-6 sm:px-6 lg:px-8">
    <div class="breadcrumbs text-sm">
      <ul>
        <li><a href="/dashboard">Dashboard</a></li>
        {#if $page.url.searchParams.get('returnTo') === 'business-plan' && $page.url.searchParams.get('businessPlanId')}
          <li><a href="/dashboard/business-plan">Business Plans</a></li>
          <li><a href="/dashboard/business-plan/{$page.url.searchParams.get('businessPlanId')}">{businessPlanName}</a></li>
          <li><a href="/dashboard/business-plan/{$page.url.searchParams.get('businessPlanId')}?tab=roadmap">Roadmap</a></li>
        {:else}
          <li><a href="/dashboard/matrix">Matrices de Solutions</a></li>
          {#if $currentMatrix}
            <li><a href="/dashboard/matrix/{$currentMatrix.id}">{$currentMatrix.name}</a></li>
          {/if}
        {/if}
        <li>Édition</li>
      </ul>
    </div>
    <div class="flex justify-between items-center">
      <h1 class="text-3xl font-bold tracking-tight text-gray-900">
        Édition de la roadmap
      </h1>
      <div class="flex gap-2">
        <button class="btn btn-outline" on:click={handleCancel}>
          <Icon name="arrow-left" className="w-4 h-4" />
          Annuler
        </button>
        <button
          class="btn btn-primary"
          on:click={saveRoadmap}
          disabled={!isModified || isSaving}
        >
          {#if isSaving}
            <span class="loading loading-spinner loading-sm"></span>
          {:else}
            <Icon name="save" className="w-4 h-4" />
          {/if}
          Sauvegarder
        </button>
      </div>
    </div>
  </div>
</header>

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
    </div>
  {:else if roadmapData}
    <div class="mx-auto max-w-7xl px-4 py-6 sm:px-6 lg:px-8">
      {#if saveError}
        <div class="alert alert-error mb-6">
          <Icon name="alert-triangle" className="w-5 h-5" />
          <span>{saveError}</span>
        </div>
      {/if}

      <!-- Configuration de base -->
      <div class="card bg-base-100 shadow mb-6">
        <div class="card-body">
          <h2 class="card-title">Configuration de la roadmap</h2>
          <div class="grid grid-cols-2 gap-4">
            <div class="form-control">
              <label class="label" for="startQuarter">
                <span class="label-text">Trimestre de début</span>
              </label>
              <select
                id="startQuarter"
                class="select select-bordered w-full"
                bind:value={roadmapData.startQuarter}
                on:change={() => {
                  isModified = true;
                  // Vérifier que le trimestre de fin n'est pas avant le début
                  if (roadmapData && roadmapData.endQuarter && roadmapData.startQuarter && 
                      isQuarterBefore(roadmapData.endQuarter, roadmapData.startQuarter)) {
                    roadmapData.endQuarter = roadmapData.startQuarter;
                  }
                }}
              >
                {#each availableStartQuarters as quarter}
                  <option value={quarter}>{quarter}</option>
                {/each}
              </select>
            </div>
            <div class="form-control">
              <label class="label" for="endQuarter">
                <span class="label-text">Trimestre de fin</span>
              </label>
              <select
                id="endQuarter"
                class="select select-bordered w-full"
                bind:value={roadmapData.endQuarter}
                on:change={() => isModified = true}
              >
                {#each availableEndQuarters as quarter}
                  <option value={quarter}>{quarter}</option>
                {/each}
              </select>
            </div>
          </div>
          {#if roadmapData.startQuarter && roadmapData.endQuarter}
            <div class="text-sm text-gray-500 mt-2">
              Période sélectionnée : {roadmapData.startQuarter} → {roadmapData.endQuarter}
              ({getQuarterDuration(roadmapData.startQuarter, roadmapData.endQuarter)} trimestres)
            </div>
          {/if}
        </div>
      </div>

      <!-- Roadmap View -->
      <div class="card bg-base-100 shadow">
        <div class="card-body">
          <RoadmapView
            roadmap={roadmapData}
            readonly={false}
            {quarterOptions}
            {years}
            {quartersByYear}
          />
        </div>
      </div>
    </div>
  {/if}
</main>